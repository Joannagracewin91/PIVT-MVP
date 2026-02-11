/**
 * Enterprise API Batch Processing
 * 
 * Request batching utilities for:
 * - Automatic request batching
 * - Parallel execution
 * - Rate limiting
 * - Queue management
 */

import { metrics } from '../monitoring/metrics';
import { logger } from '../monitoring/logger';

// ============================================================================
// TYPES
// ============================================================================

export interface BatchRequest<T = unknown> {
  id: string;
  operation: () => Promise<T>;
  priority?: number;
  timeout?: number;
}

export interface BatchResult<T = unknown> {
  id: string;
  success: boolean;
  data?: T;
  error?: Error;
  duration: number;
}

export interface BatchConfig {
  maxBatchSize: number;
  maxConcurrent: number;
  batchDelay: number;
  timeout: number;
  retryFailed: boolean;
  maxRetries: number;
}

// ============================================================================
// REQUEST BATCHER
// ============================================================================

export class RequestBatcher<T = unknown> {
  private config: BatchConfig;
  private queue: BatchRequest<T>[] = [];
  private processing = false;
  private batchTimeout?: NodeJS.Timeout;

  constructor(config: Partial<BatchConfig> = {}) {
    this.config = {
      maxBatchSize: config.maxBatchSize ?? 10,
      maxConcurrent: config.maxConcurrent ?? 5,
      batchDelay: config.batchDelay ?? 50,
      timeout: config.timeout ?? 30000,
      retryFailed: config.retryFailed ?? true,
      maxRetries: config.maxRetries ?? 2,
    };
  }

  add(operation: () => Promise<T>, options?: { priority?: number; timeout?: number }): Promise<T> {
    return new Promise((resolve, reject) => {
      const id = this.generateId();

      const request: BatchRequest<T> = {
        id,
        operation: async () => {
          try {
            const result = await operation();
            resolve(result);
            return result;
          } catch (error) {
            reject(error);
            throw error;
          }
        },
        priority: options?.priority ?? 0,
        timeout: options?.timeout ?? this.config.timeout,
      };

      this.queue.push(request);
      this.sortQueue();
      this.scheduleBatch();
    });
  }

  async flush(): Promise<BatchResult<T>[]> {
    if (this.batchTimeout) {
      clearTimeout(this.batchTimeout);
      this.batchTimeout = undefined;
    }

    return this.processBatch();
  }

  getQueueSize(): number {
    return this.queue.length;
  }

  clear(): void {
    this.queue = [];
    if (this.batchTimeout) {
      clearTimeout(this.batchTimeout);
      this.batchTimeout = undefined;
    }
  }

  private scheduleBatch(): void {
    if (this.batchTimeout || this.processing) {
      return;
    }

    if (this.queue.length >= this.config.maxBatchSize) {
      this.processBatch();
      return;
    }

    this.batchTimeout = setTimeout(() => {
      this.batchTimeout = undefined;
      this.processBatch();
    }, this.config.batchDelay);
  }

  private async processBatch(): Promise<BatchResult<T>[]> {
    if (this.processing || this.queue.length === 0) {
      return [];
    }

    this.processing = true;
    const batch = this.queue.splice(0, this.config.maxBatchSize);
    const results: BatchResult<T>[] = [];

    metrics.increment('batch_requests_started');

    try {
      // Process in chunks based on max concurrent
      for (let i = 0; i < batch.length; i += this.config.maxConcurrent) {
        const chunk = batch.slice(i, i + this.config.maxConcurrent);
        const chunkResults = await Promise.all(
          chunk.map(request => this.executeRequest(request))
        );
        results.push(...chunkResults);
      }

      const successCount = results.filter(r => r.success).length;
      const failCount = results.filter(r => !r.success).length;

      metrics.increment('batch_requests_completed');
      metrics.setGauge('batch_success_count', successCount);
      metrics.setGauge('batch_fail_count', failCount);

      logger.debug('Batch processed', {
        total: batch.length,
        success: successCount,
        failed: failCount,
      });
    } finally {
      this.processing = false;

      // Process remaining queue
      if (this.queue.length > 0) {
        this.scheduleBatch();
      }
    }

    return results;
  }

  private async executeRequest(request: BatchRequest<T>): Promise<BatchResult<T>> {
    const startTime = performance.now();

    try {
      const data = await Promise.race([
        request.operation(),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Request timeout')), request.timeout)
        ),
      ]);

      return {
        id: request.id,
        success: true,
        data,
        duration: performance.now() - startTime,
      };
    } catch (error) {
      return {
        id: request.id,
        success: false,
        error: error instanceof Error ? error : new Error(String(error)),
        duration: performance.now() - startTime,
      };
    }
  }

  private sortQueue(): void {
    this.queue.sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));
  }

  private generateId(): string {
    return `batch_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
  }
}

// ============================================================================
// DATALOADER PATTERN
// ============================================================================

export class DataLoader<K, V> {
  private batchFn: (keys: K[]) => Promise<Map<K, V>>;
  private cache: Map<K, Promise<V>> = new Map();
  private queue: Map<K, { resolve: (value: V) => void; reject: (error: Error) => void }[]> = new Map();
  private batchTimeout?: NodeJS.Timeout;
  private batchDelay: number;
  private maxBatchSize: number;

  constructor(
    batchFn: (keys: K[]) => Promise<Map<K, V>>,
    options?: { batchDelay?: number; maxBatchSize?: number; cache?: boolean }
  ) {
    this.batchFn = batchFn;
    this.batchDelay = options?.batchDelay ?? 10;
    this.maxBatchSize = options?.maxBatchSize ?? 100;
  }

  async load(key: K): Promise<V> {
    // Check cache
    const cached = this.cache.get(key);
    if (cached) {
      return cached;
    }

    // Create promise for this key
    const promise = new Promise<V>((resolve, reject) => {
      const callbacks = this.queue.get(key) || [];
      callbacks.push({ resolve, reject });
      this.queue.set(key, callbacks);
    });

    this.cache.set(key, promise);
    this.scheduleBatch();

    return promise;
  }

  async loadMany(keys: K[]): Promise<Map<K, V>> {
    const results = new Map<K, V>();
    const promises = keys.map(async key => {
      const value = await this.load(key);
      results.set(key, value);
    });
    await Promise.all(promises);
    return results;
  }

  prime(key: K, value: V): void {
    this.cache.set(key, Promise.resolve(value));
  }

  clear(key?: K): void {
    if (key) {
      this.cache.delete(key);
    } else {
      this.cache.clear();
    }
  }

  private scheduleBatch(): void {
    if (this.batchTimeout) {
      return;
    }

    if (this.queue.size >= this.maxBatchSize) {
      this.executeBatch();
      return;
    }

    this.batchTimeout = setTimeout(() => {
      this.batchTimeout = undefined;
      this.executeBatch();
    }, this.batchDelay);
  }

  private async executeBatch(): Promise<void> {
    const keys = Array.from(this.queue.keys());
    const callbacks = new Map(this.queue);
    this.queue.clear();

    if (keys.length === 0) {
      return;
    }

    try {
      const results = await this.batchFn(keys);

      for (const key of keys) {
        const value = results.get(key);
        const keyCallbacks = callbacks.get(key) || [];

        if (value !== undefined) {
          keyCallbacks.forEach(cb => cb.resolve(value));
        } else {
          const error = new Error(`No value for key: ${String(key)}`);
          keyCallbacks.forEach(cb => cb.reject(error));
        }
      }
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      for (const key of keys) {
        const keyCallbacks = callbacks.get(key) || [];
        keyCallbacks.forEach(cb => cb.reject(err));
        this.cache.delete(key);
      }
    }
  }
}

// ============================================================================
// PARALLEL EXECUTOR
// ============================================================================

export class ParallelExecutor {
  private maxConcurrent: number;
  private running = 0;
  private queue: Array<{
    fn: () => Promise<unknown>;
    resolve: (value: unknown) => void;
    reject: (error: Error) => void;
  }> = [];

  constructor(maxConcurrent: number = 5) {
    this.maxConcurrent = maxConcurrent;
  }

  async execute<T>(fn: () => Promise<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      this.queue.push({
        fn: fn as () => Promise<unknown>,
        resolve: resolve as (value: unknown) => void,
        reject,
      });
      this.processQueue();
    });
  }

  async executeAll<T>(fns: Array<() => Promise<T>>): Promise<T[]> {
    return Promise.all(fns.map(fn => this.execute(fn)));
  }

  async map<T, R>(items: T[], fn: (item: T, index: number) => Promise<R>): Promise<R[]> {
    return this.executeAll(items.map((item, index) => () => fn(item, index)));
  }

  private async processQueue(): Promise<void> {
    while (this.running < this.maxConcurrent && this.queue.length > 0) {
      const task = this.queue.shift()!;
      this.running++;

      task.fn()
        .then(result => {
          task.resolve(result);
        })
        .catch(error => {
          task.reject(error instanceof Error ? error : new Error(String(error)));
        })
        .finally(() => {
          this.running--;
          this.processQueue();
        });
    }
  }

  getRunning(): number {
    return this.running;
  }

  getQueueSize(): number {
    return this.queue.length;
  }
}

// ============================================================================
// RATE LIMITED EXECUTOR
// ============================================================================

export class RateLimitedExecutor {
  private maxRequests: number;
  private windowMs: number;
  private requests: number[] = [];
  private queue: Array<{
    fn: () => Promise<unknown>;
    resolve: (value: unknown) => void;
    reject: (error: Error) => void;
  }> = [];
  private processing = false;

  constructor(maxRequests: number = 100, windowMs: number = 60000) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
  }

  async execute<T>(fn: () => Promise<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      this.queue.push({
        fn: fn as () => Promise<unknown>,
        resolve: resolve as (value: unknown) => void,
        reject,
      });
      this.processQueue();
    });
  }

  private async processQueue(): Promise<void> {
    if (this.processing) {
      return;
    }

    this.processing = true;

    while (this.queue.length > 0) {
      // Clean old requests
      const now = Date.now();
      this.requests = this.requests.filter(t => now - t < this.windowMs);

      // Check rate limit
      if (this.requests.length >= this.maxRequests) {
        const oldestRequest = this.requests[0];
        const waitTime = this.windowMs - (now - oldestRequest);
        await new Promise(resolve => setTimeout(resolve, waitTime));
        continue;
      }

      // Execute request
      const task = this.queue.shift()!;
      this.requests.push(Date.now());

      try {
        const result = await task.fn();
        task.resolve(result);
      } catch (error) {
        task.reject(error instanceof Error ? error : new Error(String(error)));
      }
    }

    this.processing = false;
  }

  getRemainingRequests(): number {
    const now = Date.now();
    const recentRequests = this.requests.filter(t => now - t < this.windowMs);
    return Math.max(0, this.maxRequests - recentRequests.length);
  }

  getQueueSize(): number {
    return this.queue.length;
  }
}

// ============================================================================
// BULK OPERATION HELPER
// ============================================================================

export async function bulkOperation<T, R>(
  items: T[],
  operation: (item: T) => Promise<R>,
  options?: {
    batchSize?: number;
    maxConcurrent?: number;
    onProgress?: (completed: number, total: number) => void;
    onError?: (item: T, error: Error) => void;
  }
): Promise<{ results: R[]; errors: Array<{ item: T; error: Error }> }> {
  const batchSize = options?.batchSize ?? 100;
  const maxConcurrent = options?.maxConcurrent ?? 10;
  const executor = new ParallelExecutor(maxConcurrent);

  const results: R[] = [];
  const errors: Array<{ item: T; error: Error }> = [];
  let completed = 0;

  // Process in batches
  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize);

    const batchResults = await executor.map(batch, async (item) => {
      try {
        const result = await operation(item);
        return { success: true as const, item, result };
      } catch (error) {
        const err = error instanceof Error ? error : new Error(String(error));
        options?.onError?.(item, err);
        return { success: false as const, item, error: err };
      }
    });

    for (const result of batchResults) {
      completed++;
      if (result.success) {
        results.push(result.result);
      } else {
        errors.push({ item: result.item, error: result.error });
      }
    }

    options?.onProgress?.(completed, items.length);
  }

  return { results, errors };
}
