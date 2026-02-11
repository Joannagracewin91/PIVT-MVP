/**
 * Resilience & Retry Logic
 * Ensures operations complete reliably with fallbacks
 */

export interface RetryConfig {
  maxAttempts: number;
  initialDelayMs: number;
  maxDelayMs: number;
  backoffMultiplier: number;
  shouldRetry?: (error: any, attempt: number) => boolean;
}

export interface CircuitBreakerConfig {
  failureThreshold: number;
  successThreshold: number;
  timeout: number;
}

// ============================================================================
// RETRY LOGIC
// ============================================================================

const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxAttempts: 3,
  initialDelayMs: 100,
  maxDelayMs: 5000,
  backoffMultiplier: 2,
  shouldRetry: (error) => {
    // Don't retry client errors (4xx)
    if (error?.status >= 400 && error?.status < 500) {
      return false;
    }
    // Retry server errors and network errors
    return true;
  }
};

/**
 * Retry an async operation with exponential backoff
 */
export async function withRetry<T>(
  operation: () => Promise<T>,
  config: Partial<RetryConfig> = {}
): Promise<T> {
  const finalConfig = { ...DEFAULT_RETRY_CONFIG, ...config };
  let lastError: any;

  for (let attempt = 1; attempt <= finalConfig.maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;

      // Check if we should retry
      if (finalConfig.shouldRetry && !finalConfig.shouldRetry(error, attempt)) {
        throw error;
      }

      // Don't wait after last attempt
      if (attempt < finalConfig.maxAttempts) {
        const delayMs = Math.min(
          finalConfig.initialDelayMs * Math.pow(finalConfig.backoffMultiplier, attempt - 1),
          finalConfig.maxDelayMs
        );

        console.warn(
          `Attempt ${attempt} failed, retrying in ${delayMs}ms:`,
          error instanceof Error ? error.message : error
        );

        await new Promise(resolve => setTimeout(resolve, delayMs));
      }
    }
  }

  throw new Error(
    `Operation failed after ${finalConfig.maxAttempts} attempts: ${
      lastError instanceof Error ? lastError.message : String(lastError)
    }`
  );
}

/**
 * Retry a sync operation
 */
export function withRetrySynced<T>(
  operation: () => T,
  config: Partial<RetryConfig> = {}
): T {
  const finalConfig = { ...DEFAULT_RETRY_CONFIG, ...config };
  let lastError: any;

  for (let attempt = 1; attempt <= finalConfig.maxAttempts; attempt++) {
    try {
      return operation();
    } catch (error) {
      lastError = error;

      if (finalConfig.shouldRetry && !finalConfig.shouldRetry(error, attempt)) {
        throw error;
      }

      if (attempt < finalConfig.maxAttempts) {
        const delayMs = Math.min(
          finalConfig.initialDelayMs * Math.pow(finalConfig.backoffMultiplier, attempt - 1),
          finalConfig.maxDelayMs
        );

        console.warn(
          `Sync attempt ${attempt} failed, retrying in ${delayMs}ms:`,
          error instanceof Error ? error.message : error
        );

        // Blocking sleep for sync retry
        const start = Date.now();
        while (Date.now() - start < delayMs) {
          // Busy wait (not ideal, but necessary for sync)
        }
      }
    }
  }

  throw lastError;
}

// ============================================================================
// CIRCUIT BREAKER
// ============================================================================

interface CircuitBreakerState {
  state: 'closed' | 'open' | 'half-open';
  failureCount: number;
  successCount: number;
  lastFailureTime?: number;
  nextRetryTime?: number;
}

class CircuitBreaker {
  private state: CircuitBreakerState = {
    state: 'closed',
    failureCount: 0,
    successCount: 0
  };

  private config: CircuitBreakerConfig;

  constructor(config: Partial<CircuitBreakerConfig> = {}) {
    this.config = {
      failureThreshold: 5,
      successThreshold: 2,
      timeout: 60000, // 1 minute
      ...config
    };
  }

  /**
   * Execute operation with circuit breaker protection
   */
  async execute<T>(operation: () => Promise<T>): Promise<T> {
    // Check if circuit should be reset
    if (this.state.state === 'open') {
      if (
        this.state.nextRetryTime &&
        Date.now() >= this.state.nextRetryTime
      ) {
        this.state.state = 'half-open';
        this.state.successCount = 0;
        console.log('Circuit breaker: Entering half-open state');
      } else {
        throw new Error('Circuit breaker is open');
      }
    }

    try {
      const result = await operation();

      // Record success
      this.recordSuccess();

      return result;
    } catch (error) {
      // Record failure
      this.recordFailure();

      throw error;
    }
  }

  private recordSuccess(): void {
    if (this.state.state === 'half-open') {
      this.state.successCount++;

      if (this.state.successCount >= this.config.successThreshold) {
        this.state.state = 'closed';
        this.state.failureCount = 0;
        this.state.successCount = 0;
        console.log('Circuit breaker: Closed');
      }
    } else if (this.state.state === 'closed') {
      this.state.failureCount = 0;
    }
  }

  private recordFailure(): void {
    this.state.failureCount++;
    this.state.lastFailureTime = Date.now();

    if (this.state.state === 'half-open') {
      this.state.state = 'open';
      this.state.nextRetryTime = Date.now() + this.config.timeout;
      console.log('Circuit breaker: Reopened (failure in half-open)');
    } else if (
      this.state.state === 'closed' &&
      this.state.failureCount >= this.config.failureThreshold
    ) {
      this.state.state = 'open';
      this.state.nextRetryTime = Date.now() + this.config.timeout;
      console.log('Circuit breaker: Opened (failure threshold exceeded)');
    }
  }

  getState(): CircuitBreakerState {
    return { ...this.state };
  }

  reset(): void {
    this.state = {
      state: 'closed',
      failureCount: 0,
      successCount: 0
    };
    console.log('Circuit breaker: Reset');
  }
}

// ============================================================================
// TIMEOUT WRAPPER
// ============================================================================

/**
 * Execute operation with timeout
 */
export async function withTimeout<T>(
  operation: () => Promise<T>,
  timeoutMs: number
): Promise<T> {
  return Promise.race([
    operation(),
    new Promise<T>((_, reject) =>
      setTimeout(
        () => reject(new Error(`Operation timeout after ${timeoutMs}ms`)),
        timeoutMs
      )
    )
  ]);
}

// ============================================================================
// FALLBACK/DEFAULT VALUE
// ============================================================================

/**
 * Execute operation with fallback value
 */
export async function withFallback<T>(
  operation: () => Promise<T>,
  fallback: T
): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    console.warn('Operation failed, using fallback:', error);
    return fallback;
  }
}

/**
 * Execute operation with fallback function
 */
export async function withFallbackFn<T>(
  operation: () => Promise<T>,
  fallback: () => Promise<T>
): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    console.warn('Operation failed, executing fallback:', error);
    return fallback();
  }
}

// ============================================================================
// BATCH RESILIENCE
// ============================================================================

/**
 * Execute multiple operations, collecting both successes and failures
 */
export async function executeWithResilience<T>(
  operations: Array<{ id: string; operation: () => Promise<T> }>,
  config: Partial<RetryConfig> = {}
): Promise<{
  successful: Array<{ id: string; result: T }>;
  failed: Array<{ id: string; error: Error }>;
}> {
  const successful: Array<{ id: string; result: T }> = [];
  const failed: Array<{ id: string; error: Error }> = [];

  for (const { id, operation } of operations) {
    try {
      const result = await withRetry(operation, config);
      successful.push({ id, result });
    } catch (error) {
      failed.push({
        id,
        error: error instanceof Error ? error : new Error(String(error))
      });
    }
  }

  return { successful, failed };
}

// ============================================================================
// HEALTH CHECK
// ============================================================================

export interface HealthCheckConfig {
  checks: Array<{
    name: string;
    fn: () => Promise<boolean>;
    timeout?: number;
  }>;
}

export async function performHealthCheck(
  config: HealthCheckConfig
): Promise<{
  healthy: boolean;
  results: Array<{ name: string; status: 'ok' | 'failed'; error?: string }>;
}> {
  const results = [];
  let anyFailed = false;

  for (const check of config.checks) {
    try {
      const result = await withTimeout(
        () => check.fn(),
        check.timeout || 5000
      );

      if (result) {
        results.push({ name: check.name, status: 'ok' });
      } else {
        results.push({ name: check.name, status: 'failed', error: 'Check returned false' });
        anyFailed = true;
      }
    } catch (error) {
      results.push({
        name: check.name,
        status: 'failed',
        error: error instanceof Error ? error.message : String(error)
      });
      anyFailed = true;
    }
  }

  return {
    healthy: !anyFailed,
    results
  };
}

export { CircuitBreaker };
export default {
  withRetry,
  withRetrySynced,
  withTimeout,
  withFallback,
  withFallbackFn,
  executeWithResilience,
  performHealthCheck,
  CircuitBreaker
};
