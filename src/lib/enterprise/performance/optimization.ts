/**
 * Enterprise Optimization Utilities
 * 
 * Performance optimization helpers for:
 * - Debouncing and throttling
 * - Memoization
 * - Request batching
 * - Resource pooling
 */

import { metrics } from '../monitoring/metrics';

// ============================================================================
// DEBOUNCE
// ============================================================================

export function debounce<T extends (...args: unknown[]) => unknown>(
  fn: T,
  delay: number,
  options: {
    leading?: boolean;
    trailing?: boolean;
    maxWait?: number;
  } = {}
): T & { cancel: () => void; flush: () => void } {
  const { leading = false, trailing = true, maxWait } = options;

  let timeoutId: NodeJS.Timeout | null = null;
  let maxTimeoutId: NodeJS.Timeout | null = null;
  let lastArgs: Parameters<T> | null = null;
  let lastCallTime: number | null = null;
  let result: ReturnType<T>;

  const invokeFunc = () => {
    if (lastArgs) {
      result = fn(...lastArgs) as ReturnType<T>;
      lastArgs = null;
    }
  };

  const startTimer = (pendingFunc: () => void, wait: number) => {
    return setTimeout(pendingFunc, wait);
  };

  const cancelTimer = (id: NodeJS.Timeout | null) => {
    if (id) clearTimeout(id);
  };

  const debounced = function (this: unknown, ...args: Parameters<T>) {
    const time = Date.now();
    const isInvoking = shouldInvoke(time);

    lastArgs = args;
    lastCallTime = time;

    if (isInvoking) {
      if (!timeoutId && leading) {
        invokeFunc();
      }
    }

    cancelTimer(timeoutId);
    timeoutId = startTimer(() => {
      if (trailing && lastArgs) {
        invokeFunc();
      }
      timeoutId = null;
      maxTimeoutId = null;
    }, delay);

    if (maxWait && !maxTimeoutId) {
      maxTimeoutId = startTimer(() => {
        cancelTimer(timeoutId);
        if (lastArgs) {
          invokeFunc();
        }
        timeoutId = null;
        maxTimeoutId = null;
      }, maxWait);
    }

    return result;
  } as T & { cancel: () => void; flush: () => void };

  const shouldInvoke = (time: number) => {
    return lastCallTime === null || time - lastCallTime >= delay;
  };

  debounced.cancel = () => {
    cancelTimer(timeoutId);
    cancelTimer(maxTimeoutId);
    timeoutId = null;
    maxTimeoutId = null;
    lastArgs = null;
    lastCallTime = null;
  };

  debounced.flush = () => {
    if (timeoutId) {
      invokeFunc();
      debounced.cancel();
    }
  };

  return debounced;
}

// ============================================================================
// THROTTLE
// ============================================================================

export function throttle<T extends (...args: unknown[]) => unknown>(
  fn: T,
  limit: number,
  options: {
    leading?: boolean;
    trailing?: boolean;
  } = {}
): T & { cancel: () => void } {
  const { leading = true, trailing = true } = options;

  let lastCallTime: number | null = null;
  let timeoutId: NodeJS.Timeout | null = null;
  let lastArgs: Parameters<T> | null = null;

  const throttled = function (this: unknown, ...args: Parameters<T>) {
    const now = Date.now();

    if (!lastCallTime && !leading) {
      lastCallTime = now;
    }

    const remaining = limit - (now - (lastCallTime || 0));

    if (remaining <= 0 || remaining > limit) {
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
      lastCallTime = now;
      fn.apply(this, args);
    } else if (!timeoutId && trailing) {
      lastArgs = args;
      timeoutId = setTimeout(() => {
        lastCallTime = leading ? Date.now() : null;
        timeoutId = null;
        if (lastArgs) {
          fn.apply(this, lastArgs);
          lastArgs = null;
        }
      }, remaining);
    }
  } as T & { cancel: () => void };

  throttled.cancel = () => {
    if (timeoutId) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
    lastCallTime = null;
    lastArgs = null;
  };

  return throttled;
}

// ============================================================================
// MEMOIZATION
// ============================================================================

export function memoize<T extends (...args: unknown[]) => unknown>(
  fn: T,
  options: {
    maxSize?: number;
    ttl?: number;
    keyGenerator?: (...args: Parameters<T>) => string;
  } = {}
): T & { clear: () => void; size: () => number } {
  const { maxSize = 100, ttl, keyGenerator = (...args) => JSON.stringify(args) } = options;

  const cache = new Map<string, { value: ReturnType<T>; timestamp: number }>();

  const memoized = function (this: unknown, ...args: Parameters<T>): ReturnType<T> {
    const key = keyGenerator(...args);
    const cached = cache.get(key);

    if (cached) {
      if (!ttl || Date.now() - cached.timestamp < ttl) {
        metrics.increment('memoize_hits');
        return cached.value;
      }
      cache.delete(key);
    }

    metrics.increment('memoize_misses');
    const result = fn.apply(this, args) as ReturnType<T>;

    if (cache.size >= maxSize) {
      const firstKey = cache.keys().next().value;
      if (firstKey) cache.delete(firstKey);
    }

    cache.set(key, { value: result, timestamp: Date.now() });
    return result;
  } as T & { clear: () => void; size: () => number };

  memoized.clear = () => cache.clear();
  memoized.size = () => cache.size;

  return memoized;
}

// ============================================================================
// REQUEST BATCHING
// ============================================================================

export class RequestBatcher<TInput, TOutput> {
  private queue: Array<{
    input: TInput;
    resolve: (value: TOutput) => void;
    reject: (error: Error) => void;
  }> = [];
  private timeoutId: NodeJS.Timeout | null = null;
  private batchFn: (inputs: TInput[]) => Promise<TOutput[]>;
  private maxBatchSize: number;
  private maxWaitMs: number;

  constructor(
    batchFn: (inputs: TInput[]) => Promise<TOutput[]>,
    options: { maxBatchSize?: number; maxWaitMs?: number } = {}
  ) {
    this.batchFn = batchFn;
    this.maxBatchSize = options.maxBatchSize || 50;
    this.maxWaitMs = options.maxWaitMs || 10;
  }

  async add(input: TInput): Promise<TOutput> {
    return new Promise((resolve, reject) => {
      this.queue.push({ input, resolve, reject });

      if (this.queue.length >= this.maxBatchSize) {
        this.flush();
      } else if (!this.timeoutId) {
        this.timeoutId = setTimeout(() => this.flush(), this.maxWaitMs);
      }
    });
  }

  private async flush(): Promise<void> {
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }

    if (this.queue.length === 0) return;

    const batch = this.queue.splice(0, this.maxBatchSize);
    const inputs = batch.map(item => item.input);

    try {
      const startTime = performance.now();
      const results = await this.batchFn(inputs);
      const duration = performance.now() - startTime;

      metrics.recordHistogram('batch_request_duration_ms', duration);
      metrics.increment('batch_requests_total');
      metrics.recordHistogram('batch_size', batch.length);

      batch.forEach((item, index) => {
        item.resolve(results[index]);
      });
    } catch (error) {
      batch.forEach(item => {
        item.reject(error instanceof Error ? error : new Error('Batch request failed'));
      });
    }
  }
}

// ============================================================================
// RESOURCE POOL
// ============================================================================

export class ResourcePool<T> {
  private available: T[] = [];
  private inUse: Set<T> = new Set();
  private waiting: Array<(resource: T) => void> = [];
  private factory: () => T | Promise<T>;
  private destroyer?: (resource: T) => void;
  private maxSize: number;
  private minSize: number;

  constructor(
    factory: () => T | Promise<T>,
    options: {
      maxSize?: number;
      minSize?: number;
      destroyer?: (resource: T) => void;
    } = {}
  ) {
    this.factory = factory;
    this.maxSize = options.maxSize || 10;
    this.minSize = options.minSize || 2;
    this.destroyer = options.destroyer;

    this.initialize();
  }

  private async initialize(): Promise<void> {
    for (let i = 0; i < this.minSize; i++) {
      const resource = await this.factory();
      this.available.push(resource);
    }
  }

  async acquire(): Promise<T> {
    if (this.available.length > 0) {
      const resource = this.available.pop()!;
      this.inUse.add(resource);
      metrics.setGauge('pool_in_use', this.inUse.size);
      return resource;
    }

    if (this.inUse.size < this.maxSize) {
      const resource = await this.factory();
      this.inUse.add(resource);
      metrics.setGauge('pool_in_use', this.inUse.size);
      return resource;
    }

    return new Promise((resolve) => {
      this.waiting.push(resolve);
    });
  }

  release(resource: T): void {
    if (!this.inUse.has(resource)) return;

    this.inUse.delete(resource);

    if (this.waiting.length > 0) {
      const resolve = this.waiting.shift()!;
      this.inUse.add(resource);
      resolve(resource);
    } else {
      this.available.push(resource);
    }

    metrics.setGauge('pool_in_use', this.inUse.size);
    metrics.setGauge('pool_available', this.available.length);
  }

  async withResource<R>(fn: (resource: T) => Promise<R>): Promise<R> {
    const resource = await this.acquire();
    try {
      return await fn(resource);
    } finally {
      this.release(resource);
    }
  }

  drain(): void {
    if (this.destroyer) {
      this.available.forEach(this.destroyer);
      this.inUse.forEach(this.destroyer);
    }
    this.available = [];
    this.inUse.clear();
    this.waiting = [];
  }

  get stats() {
    return {
      available: this.available.length,
      inUse: this.inUse.size,
      waiting: this.waiting.length,
      total: this.available.length + this.inUse.size,
    };
  }
}

// ============================================================================
// RAF SCHEDULER
// ============================================================================

export class RAFScheduler {
  private queue: Array<() => void> = [];
  private frameId: number | null = null;

  schedule(callback: () => void): void {
    this.queue.push(callback);

    if (!this.frameId) {
      this.frameId = requestAnimationFrame(() => this.flush());
    }
  }

  private flush(): void {
    const callbacks = this.queue.splice(0);
    this.frameId = null;

    callbacks.forEach(callback => {
      try {
        callback();
      } catch (error) {
        console.error('RAF callback error:', error);
      }
    });
  }

  cancel(): void {
    if (this.frameId) {
      cancelAnimationFrame(this.frameId);
      this.frameId = null;
    }
    this.queue = [];
  }
}

export const rafScheduler = new RAFScheduler();

// ============================================================================
// IDLE SCHEDULER
// ============================================================================

export class IdleScheduler {
  private queue: Array<{ callback: () => void; priority: number }> = [];
  private idleId: number | null = null;
  private timeout: number;

  constructor(timeout: number = 2000) {
    this.timeout = timeout;
  }

  schedule(callback: () => void, priority: number = 0): void {
    this.queue.push({ callback, priority });
    this.queue.sort((a, b) => b.priority - a.priority);

    if (!this.idleId && typeof requestIdleCallback !== 'undefined') {
      this.idleId = requestIdleCallback(
        (deadline) => this.flush(deadline),
        { timeout: this.timeout }
      );
    }
  }

  private flush(deadline: IdleDeadline): void {
    this.idleId = null;

    while (this.queue.length > 0 && deadline.timeRemaining() > 0) {
      const item = this.queue.shift();
      if (item) {
        try {
          item.callback();
        } catch (error) {
          console.error('Idle callback error:', error);
        }
      }
    }

    if (this.queue.length > 0) {
      this.idleId = requestIdleCallback(
        (deadline) => this.flush(deadline),
        { timeout: this.timeout }
      );
    }
  }

  cancel(): void {
    if (this.idleId && typeof cancelIdleCallback !== 'undefined') {
      cancelIdleCallback(this.idleId);
      this.idleId = null;
    }
    this.queue = [];
  }
}

export const idleScheduler = new IdleScheduler();

// ============================================================================
// REACT HOOKS
// ============================================================================

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';

export function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}

export function useThrottle<T>(value: T, limit: number): T {
  const [throttledValue, setThrottledValue] = useState(value);
  const lastRan = useRef(Date.now());

  useEffect(() => {
    const handler = setTimeout(() => {
      if (Date.now() - lastRan.current >= limit) {
        setThrottledValue(value);
        lastRan.current = Date.now();
      }
    }, limit - (Date.now() - lastRan.current));

    return () => clearTimeout(handler);
  }, [value, limit]);

  return throttledValue;
}

export function useDebouncedCallback<T extends (...args: unknown[]) => unknown>(
  callback: T,
  delay: number,
  deps: unknown[] = []
): T {
  const callbackRef = useRef(callback);
  callbackRef.current = callback;

  return useMemo(
    () => debounce((...args: Parameters<T>) => callbackRef.current(...args), delay) as T,
    [delay, ...deps]
  );
}

export function useThrottledCallback<T extends (...args: unknown[]) => unknown>(
  callback: T,
  limit: number,
  deps: unknown[] = []
): T {
  const callbackRef = useRef(callback);
  callbackRef.current = callback;

  return useMemo(
    () => throttle((...args: Parameters<T>) => callbackRef.current(...args), limit) as T,
    [limit, ...deps]
  );
}
