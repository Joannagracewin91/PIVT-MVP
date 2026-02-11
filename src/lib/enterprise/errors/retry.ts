/**
 * Enterprise Retry Logic
 * 
 * Sophisticated retry mechanisms with:
 * - Exponential backoff
 * - Jitter
 * - Conditional retry
 * - Timeout handling
 */

import { isRetryableError, TimeoutError, RateLimitError } from './types';
import { handleError } from './handlers';

// ============================================================================
// TYPES
// ============================================================================

export interface RetryConfig {
  maxAttempts: number;
  initialDelayMs: number;
  maxDelayMs: number;
  backoffMultiplier: number;
  jitterFactor: number;
  timeoutMs?: number;
  retryCondition?: (error: unknown, attempt: number) => boolean;
  onRetry?: (error: unknown, attempt: number, delayMs: number) => void;
  onSuccess?: (result: unknown, attempts: number) => void;
  onFailure?: (error: unknown, attempts: number) => void;
}

export interface RetryResult<T> {
  success: boolean;
  result?: T;
  error?: unknown;
  attempts: number;
  totalTimeMs: number;
}

// ============================================================================
// DEFAULT CONFIGURATION
// ============================================================================

const DEFAULT_CONFIG: RetryConfig = {
  maxAttempts: 3,
  initialDelayMs: 1000,
  maxDelayMs: 30000,
  backoffMultiplier: 2,
  jitterFactor: 0.1,
  timeoutMs: 30000,
};

// ============================================================================
// RETRY FUNCTIONS
// ============================================================================

/**
 * Execute a function with retry logic
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  config: Partial<RetryConfig> = {}
): Promise<RetryResult<T>> {
  const mergedConfig = { ...DEFAULT_CONFIG, ...config };
  const startTime = Date.now();
  let lastError: unknown;

  for (let attempt = 1; attempt <= mergedConfig.maxAttempts; attempt++) {
    try {
      // Execute with timeout if configured
      const result = mergedConfig.timeoutMs
        ? await withTimeout(fn(), mergedConfig.timeoutMs)
        : await fn();

      // Success
      if (mergedConfig.onSuccess) {
        mergedConfig.onSuccess(result, attempt);
      }

      return {
        success: true,
        result,
        attempts: attempt,
        totalTimeMs: Date.now() - startTime,
      };
    } catch (error) {
      lastError = error;

      // Check if we should retry
      const shouldRetry = shouldRetryError(error, attempt, mergedConfig);

      if (!shouldRetry || attempt === mergedConfig.maxAttempts) {
        // No more retries
        if (mergedConfig.onFailure) {
          mergedConfig.onFailure(error, attempt);
        }

        return {
          success: false,
          error,
          attempts: attempt,
          totalTimeMs: Date.now() - startTime,
        };
      }

      // Calculate delay with exponential backoff and jitter
      const delay = calculateDelay(attempt, mergedConfig);

      // Notify about retry
      if (mergedConfig.onRetry) {
        mergedConfig.onRetry(error, attempt, delay);
      }

      // Wait before retrying
      await sleep(delay);
    }
  }

  return {
    success: false,
    error: lastError,
    attempts: mergedConfig.maxAttempts,
    totalTimeMs: Date.now() - startTime,
  };
}

/**
 * Execute a function with retry, returning the result or throwing
 */
export async function retryAsync<T>(
  fn: () => Promise<T>,
  config: Partial<RetryConfig> = {}
): Promise<T> {
  const result = await withRetry(fn, config);

  if (!result.success) {
    throw result.error;
  }

  return result.result as T;
}

/**
 * Create a retryable version of a function
 */
export function makeRetryable<T extends (...args: unknown[]) => Promise<unknown>>(
  fn: T,
  config: Partial<RetryConfig> = {}
): T {
  return (async (...args: Parameters<T>) => {
    return retryAsync(() => fn(...args), config);
  }) as T;
}

/**
 * Retry with custom backoff strategy
 */
export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  delays: number[]
): Promise<RetryResult<T>> {
  const startTime = Date.now();
  let lastError: unknown;

  for (let attempt = 0; attempt <= delays.length; attempt++) {
    try {
      const result = await fn();
      return {
        success: true,
        result,
        attempts: attempt + 1,
        totalTimeMs: Date.now() - startTime,
      };
    } catch (error) {
      lastError = error;

      if (attempt < delays.length) {
        await sleep(delays[attempt]);
      }
    }
  }

  return {
    success: false,
    error: lastError,
    attempts: delays.length + 1,
    totalTimeMs: Date.now() - startTime,
  };
}

/**
 * Retry until a condition is met
 */
export async function retryUntil<T>(
  fn: () => Promise<T>,
  condition: (result: T) => boolean,
  config: Partial<RetryConfig> & { pollIntervalMs?: number } = {}
): Promise<RetryResult<T>> {
  const mergedConfig = {
    ...DEFAULT_CONFIG,
    pollIntervalMs: 1000,
    ...config,
  };
  const startTime = Date.now();

  for (let attempt = 1; attempt <= mergedConfig.maxAttempts; attempt++) {
    try {
      const result = await fn();

      if (condition(result)) {
        return {
          success: true,
          result,
          attempts: attempt,
          totalTimeMs: Date.now() - startTime,
        };
      }

      // Condition not met, wait and retry
      if (attempt < mergedConfig.maxAttempts) {
        await sleep(mergedConfig.pollIntervalMs);
      }
    } catch (error) {
      if (attempt === mergedConfig.maxAttempts) {
        return {
          success: false,
          error,
          attempts: attempt,
          totalTimeMs: Date.now() - startTime,
        };
      }
      await sleep(mergedConfig.pollIntervalMs);
    }
  }

  return {
    success: false,
    error: new Error('Condition not met within retry limit'),
    attempts: mergedConfig.maxAttempts,
    totalTimeMs: Date.now() - startTime,
  };
}

// ============================================================================
// SPECIALIZED RETRY FUNCTIONS
// ============================================================================

/**
 * Retry for API calls with rate limit handling
 */
export async function retryApiCall<T>(
  fn: () => Promise<T>,
  config: Partial<RetryConfig> = {}
): Promise<T> {
  return retryAsync(fn, {
    ...config,
    retryCondition: (error, attempt) => {
      // Always retry rate limit errors
      if (error instanceof RateLimitError) {
        return true;
      }
      // Use default retry logic for other errors
      return isRetryableError(error);
    },
    onRetry: (error, attempt, delay) => {
      if (error instanceof RateLimitError) {
        console.log(`Rate limited. Retrying in ${error.retryAfter}s (attempt ${attempt})`);
      } else {
        console.log(`API call failed. Retrying in ${delay}ms (attempt ${attempt})`);
      }
    },
  });
}

/**
 * Retry for database operations
 */
export async function retryDatabaseOperation<T>(
  fn: () => Promise<T>,
  config: Partial<RetryConfig> = {}
): Promise<T> {
  return retryAsync(fn, {
    maxAttempts: 3,
    initialDelayMs: 500,
    maxDelayMs: 5000,
    ...config,
    retryCondition: (error) => {
      // Retry on connection errors, deadlocks, etc.
      const errorMessage = error instanceof Error ? error.message.toLowerCase() : '';
      return (
        errorMessage.includes('connection') ||
        errorMessage.includes('deadlock') ||
        errorMessage.includes('timeout') ||
        errorMessage.includes('temporarily unavailable')
      );
    },
  });
}

/**
 * Retry for external service calls
 */
export async function retryExternalService<T>(
  serviceName: string,
  fn: () => Promise<T>,
  config: Partial<RetryConfig> = {}
): Promise<T> {
  return retryAsync(fn, {
    maxAttempts: 3,
    initialDelayMs: 2000,
    maxDelayMs: 30000,
    ...config,
    onRetry: (error, attempt, delay) => {
      console.warn(
        `External service ${serviceName} failed (attempt ${attempt}). Retrying in ${delay}ms`,
        error
      );
    },
    onFailure: (error, attempts) => {
      handleError(error, {
        component: 'ExternalService',
        action: serviceName,
        metadata: { attempts },
      });
    },
  });
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

function shouldRetryError(
  error: unknown,
  attempt: number,
  config: RetryConfig
): boolean {
  // Check custom retry condition first
  if (config.retryCondition) {
    return config.retryCondition(error, attempt);
  }

  // Default: retry if error is retryable
  return isRetryableError(error);
}

function calculateDelay(attempt: number, config: RetryConfig): number {
  // Handle rate limit errors specially
  if (attempt === 1) {
    // Check if we have rate limit info
    // This would be set by the error handler
  }

  // Exponential backoff
  let delay = config.initialDelayMs * Math.pow(config.backoffMultiplier, attempt - 1);

  // Apply max delay cap
  delay = Math.min(delay, config.maxDelayMs);

  // Add jitter to prevent thundering herd
  const jitter = delay * config.jitterFactor * (Math.random() * 2 - 1);
  delay = Math.max(0, delay + jitter);

  return Math.round(delay);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timeoutId: NodeJS.Timeout;

  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(new TimeoutError('Operation', timeoutMs));
    }, timeoutMs);
  });

  try {
    const result = await Promise.race([promise, timeoutPromise]);
    clearTimeout(timeoutId!);
    return result;
  } catch (error) {
    clearTimeout(timeoutId!);
    throw error;
  }
}

// ============================================================================
// RETRY QUEUE
// ============================================================================

interface QueuedOperation<T> {
  id: string;
  fn: () => Promise<T>;
  config: Partial<RetryConfig>;
  resolve: (value: T) => void;
  reject: (error: unknown) => void;
  attempts: number;
  lastAttempt: number;
}

class RetryQueue {
  private queue: Map<string, QueuedOperation<unknown>> = new Map();
  private processing = false;
  private processInterval: NodeJS.Timeout | null = null;

  constructor(private checkIntervalMs: number = 1000) {}

  start(): void {
    if (this.processInterval) return;
    this.processInterval = setInterval(() => this.processQueue(), this.checkIntervalMs);
  }

  stop(): void {
    if (this.processInterval) {
      clearInterval(this.processInterval);
      this.processInterval = null;
    }
  }

  add<T>(
    id: string,
    fn: () => Promise<T>,
    config: Partial<RetryConfig> = {}
  ): Promise<T> {
    return new Promise((resolve, reject) => {
      this.queue.set(id, {
        id,
        fn,
        config,
        resolve: resolve as (value: unknown) => void,
        reject,
        attempts: 0,
        lastAttempt: 0,
      });
    });
  }

  remove(id: string): void {
    this.queue.delete(id);
  }

  private async processQueue(): Promise<void> {
    if (this.processing) return;
    this.processing = true;

    const now = Date.now();
    const mergedConfig = DEFAULT_CONFIG;

    for (const [id, operation] of this.queue.entries()) {
      const config = { ...mergedConfig, ...operation.config };
      const delay = calculateDelay(operation.attempts + 1, config);

      // Check if enough time has passed since last attempt
      if (now - operation.lastAttempt < delay) {
        continue;
      }

      try {
        const result = await operation.fn();
        operation.resolve(result);
        this.queue.delete(id);
      } catch (error) {
        operation.attempts++;
        operation.lastAttempt = now;

        if (operation.attempts >= config.maxAttempts) {
          operation.reject(error);
          this.queue.delete(id);
        }
      }
    }

    this.processing = false;
  }
}

export const retryQueue = new RetryQueue();
