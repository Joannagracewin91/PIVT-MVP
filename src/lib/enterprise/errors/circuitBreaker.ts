/**
 * Enterprise Circuit Breaker Pattern
 * 
 * Prevents cascade failures by stopping requests to failing services.
 * Implements the circuit breaker pattern with:
 * - Closed state: Normal operation
 * - Open state: Fail fast
 * - Half-open state: Test recovery
 */

import { ExternalServiceError } from './types';
import { handleError } from './handlers';

// ============================================================================
// TYPES
// ============================================================================

export type CircuitState = 'closed' | 'open' | 'half-open';

export interface CircuitBreakerConfig {
  name: string;
  failureThreshold: number;
  successThreshold: number;
  timeout: number; // Time in ms before attempting recovery
  monitoringWindow: number; // Time window for counting failures
  onStateChange?: (from: CircuitState, to: CircuitState) => void;
  onFailure?: (error: unknown) => void;
  onSuccess?: () => void;
  fallback?: <T>() => T | Promise<T>;
}

export interface CircuitBreakerStats {
  state: CircuitState;
  failures: number;
  successes: number;
  lastFailure: Date | null;
  lastSuccess: Date | null;
  lastStateChange: Date;
  totalRequests: number;
  failedRequests: number;
}

// ============================================================================
// DEFAULT CONFIGURATION
// ============================================================================

const DEFAULT_CONFIG: Omit<CircuitBreakerConfig, 'name'> = {
  failureThreshold: 5,
  successThreshold: 3,
  timeout: 30000, // 30 seconds
  monitoringWindow: 60000, // 1 minute
};

// ============================================================================
// CIRCUIT BREAKER CLASS
// ============================================================================

export class CircuitBreaker {
  private state: CircuitState = 'closed';
  private failures: number = 0;
  private successes: number = 0;
  private lastFailure: Date | null = null;
  private lastSuccess: Date | null = null;
  private lastStateChange: Date = new Date();
  private totalRequests: number = 0;
  private failedRequests: number = 0;
  private failureTimestamps: number[] = [];
  private config: CircuitBreakerConfig;

  constructor(config: Partial<CircuitBreakerConfig> & { name: string }) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Execute a function through the circuit breaker
   */
  async execute<T>(fn: () => Promise<T>): Promise<T> {
    this.totalRequests++;

    // Check if circuit is open
    if (this.state === 'open') {
      // Check if timeout has passed
      if (this.shouldAttemptReset()) {
        this.transitionTo('half-open');
      } else {
        // Fail fast
        this.failedRequests++;
        const error = new ExternalServiceError(
          this.config.name,
          'Circuit breaker is open',
          { isRetryable: false }
        );

        if (this.config.fallback) {
          return this.config.fallback<T>();
        }

        throw error;
      }
    }

    try {
      const result = await fn();
      this.recordSuccess();
      return result;
    } catch (error) {
      this.recordFailure(error);
      throw error;
    }
  }

  /**
   * Get current circuit breaker stats
   */
  getStats(): CircuitBreakerStats {
    return {
      state: this.state,
      failures: this.failures,
      successes: this.successes,
      lastFailure: this.lastFailure,
      lastSuccess: this.lastSuccess,
      lastStateChange: this.lastStateChange,
      totalRequests: this.totalRequests,
      failedRequests: this.failedRequests,
    };
  }

  /**
   * Manually reset the circuit breaker
   */
  reset(): void {
    this.transitionTo('closed');
    this.failures = 0;
    this.successes = 0;
    this.failureTimestamps = [];
  }

  /**
   * Force the circuit breaker open
   */
  trip(): void {
    this.transitionTo('open');
  }

  /**
   * Check if the circuit breaker is healthy
   */
  isHealthy(): boolean {
    return this.state === 'closed';
  }

  // ============================================================================
  // PRIVATE METHODS
  // ============================================================================

  private recordSuccess(): void {
    this.successes++;
    this.lastSuccess = new Date();

    if (this.config.onSuccess) {
      this.config.onSuccess();
    }

    if (this.state === 'half-open') {
      if (this.successes >= this.config.successThreshold) {
        this.transitionTo('closed');
        this.failures = 0;
        this.failureTimestamps = [];
      }
    } else if (this.state === 'closed') {
      // Reset failure count on success in closed state
      this.failures = 0;
    }
  }

  private recordFailure(error: unknown): void {
    this.failures++;
    this.failedRequests++;
    this.lastFailure = new Date();
    this.failureTimestamps.push(Date.now());

    // Clean up old failure timestamps
    this.cleanupFailureTimestamps();

    if (this.config.onFailure) {
      this.config.onFailure(error);
    }

    // Log the failure
    handleError(error, {
      component: 'CircuitBreaker',
      action: this.config.name,
      metadata: {
        state: this.state,
        failures: this.failures,
        threshold: this.config.failureThreshold,
      },
    });

    if (this.state === 'half-open') {
      // Any failure in half-open state trips the circuit
      this.transitionTo('open');
      this.successes = 0;
    } else if (this.state === 'closed') {
      // Check if we've exceeded the failure threshold
      if (this.getRecentFailures() >= this.config.failureThreshold) {
        this.transitionTo('open');
        this.successes = 0;
      }
    }
  }

  private transitionTo(newState: CircuitState): void {
    if (this.state === newState) return;

    const oldState = this.state;
    this.state = newState;
    this.lastStateChange = new Date();

    console.log(
      `[CircuitBreaker:${this.config.name}] State transition: ${oldState} -> ${newState}`
    );

    if (this.config.onStateChange) {
      this.config.onStateChange(oldState, newState);
    }
  }

  private shouldAttemptReset(): boolean {
    const timeSinceLastStateChange = Date.now() - this.lastStateChange.getTime();
    return timeSinceLastStateChange >= this.config.timeout;
  }

  private getRecentFailures(): number {
    this.cleanupFailureTimestamps();
    return this.failureTimestamps.length;
  }

  private cleanupFailureTimestamps(): void {
    const cutoff = Date.now() - this.config.monitoringWindow;
    this.failureTimestamps = this.failureTimestamps.filter((ts) => ts > cutoff);
  }
}

// ============================================================================
// CIRCUIT BREAKER REGISTRY
// ============================================================================

class CircuitBreakerRegistry {
  private breakers: Map<string, CircuitBreaker> = new Map();

  /**
   * Get or create a circuit breaker
   */
  get(
    name: string,
    config?: Partial<Omit<CircuitBreakerConfig, 'name'>>
  ): CircuitBreaker {
    if (!this.breakers.has(name)) {
      this.breakers.set(name, new CircuitBreaker({ name, ...config }));
    }
    return this.breakers.get(name)!;
  }

  /**
   * Get all circuit breakers
   */
  getAll(): Map<string, CircuitBreaker> {
    return this.breakers;
  }

  /**
   * Get stats for all circuit breakers
   */
  getAllStats(): Record<string, CircuitBreakerStats> {
    const stats: Record<string, CircuitBreakerStats> = {};
    for (const [name, breaker] of this.breakers) {
      stats[name] = breaker.getStats();
    }
    return stats;
  }

  /**
   * Reset all circuit breakers
   */
  resetAll(): void {
    for (const breaker of this.breakers.values()) {
      breaker.reset();
    }
  }

  /**
   * Check if all circuit breakers are healthy
   */
  isHealthy(): boolean {
    for (const breaker of this.breakers.values()) {
      if (!breaker.isHealthy()) {
        return false;
      }
    }
    return true;
  }

  /**
   * Get unhealthy circuit breakers
   */
  getUnhealthy(): string[] {
    const unhealthy: string[] = [];
    for (const [name, breaker] of this.breakers) {
      if (!breaker.isHealthy()) {
        unhealthy.push(name);
      }
    }
    return unhealthy;
  }
}

export const circuitBreakerRegistry = new CircuitBreakerRegistry();

// ============================================================================
// CONVENIENCE FUNCTIONS
// ============================================================================

/**
 * Execute a function with circuit breaker protection
 */
export async function withCircuitBreaker<T>(
  name: string,
  fn: () => Promise<T>,
  config?: Partial<Omit<CircuitBreakerConfig, 'name'>>
): Promise<T> {
  const breaker = circuitBreakerRegistry.get(name, config);
  return breaker.execute(fn);
}

/**
 * Create a circuit-breaker-protected version of a function
 */
export function protectWithCircuitBreaker<T extends (...args: unknown[]) => Promise<unknown>>(
  name: string,
  fn: T,
  config?: Partial<Omit<CircuitBreakerConfig, 'name'>>
): T {
  const breaker = circuitBreakerRegistry.get(name, config);
  return (async (...args: Parameters<T>) => {
    return breaker.execute(() => fn(...args));
  }) as T;
}

// ============================================================================
// PRE-CONFIGURED CIRCUIT BREAKERS
// ============================================================================

/**
 * Circuit breaker for Supabase operations
 */
export const supabaseCircuitBreaker = circuitBreakerRegistry.get('supabase', {
  failureThreshold: 5,
  successThreshold: 2,
  timeout: 30000,
  monitoringWindow: 60000,
});

/**
 * Circuit breaker for AI/LLM operations
 */
export const aiCircuitBreaker = circuitBreakerRegistry.get('ai', {
  failureThreshold: 3,
  successThreshold: 2,
  timeout: 60000,
  monitoringWindow: 120000,
});

/**
 * Circuit breaker for payment operations
 */
export const paymentCircuitBreaker = circuitBreakerRegistry.get('payment', {
  failureThreshold: 2,
  successThreshold: 3,
  timeout: 120000,
  monitoringWindow: 300000,
});

/**
 * Circuit breaker for document processing
 */
export const documentCircuitBreaker = circuitBreakerRegistry.get('document', {
  failureThreshold: 5,
  successThreshold: 2,
  timeout: 30000,
  monitoringWindow: 60000,
});

/**
 * Circuit breaker for external APIs
 */
export const externalApiCircuitBreaker = circuitBreakerRegistry.get('externalApi', {
  failureThreshold: 5,
  successThreshold: 3,
  timeout: 60000,
  monitoringWindow: 120000,
});
