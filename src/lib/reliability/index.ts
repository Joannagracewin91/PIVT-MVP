/**
 * PIVT Reliability Utilities
 * Error handling, retry logic, and system hardening
 */

import React from 'react';

// Retry configuration
interface RetryConfig {
  maxAttempts: number;
  baseDelay: number;
  maxDelay: number;
  backoffMultiplier: number;
}

const defaultRetryConfig: RetryConfig = {
  maxAttempts: 3,
  baseDelay: 1000,
  maxDelay: 10000,
  backoffMultiplier: 2,
};

// Retry with exponential backoff
export async function withRetry<T>(
  fn: () => Promise<T>,
  config: Partial<RetryConfig> = {}
): Promise<T> {
  const { maxAttempts, baseDelay, maxDelay, backoffMultiplier } = {
    ...defaultRetryConfig,
    ...config,
  };

  let lastError: Error | undefined;
  
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      
      if (attempt === maxAttempts) {
        break;
      }
      
      const delay = Math.min(
        baseDelay * Math.pow(backoffMultiplier, attempt - 1),
        maxDelay
      );
      
      console.warn(`Attempt ${attempt} failed, retrying in ${delay}ms...`, lastError.message);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  throw lastError;
}

// Timeout wrapper
export async function withTimeout<T>(
  fn: () => Promise<T>,
  timeoutMs: number,
  errorMessage = 'Operation timed out'
): Promise<T> {
  return Promise.race([
    fn(),
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error(errorMessage)), timeoutMs)
    ),
  ]);
}

// Circuit breaker state
interface CircuitBreakerState {
  failures: number;
  lastFailure: number;
  state: 'closed' | 'open' | 'half-open';
}

const circuitBreakers = new Map<string, CircuitBreakerState>();

// Circuit breaker pattern
export async function withCircuitBreaker<T>(
  key: string,
  fn: () => Promise<T>,
  options: {
    failureThreshold?: number;
    resetTimeout?: number;
  } = {}
): Promise<T> {
  const { failureThreshold = 5, resetTimeout = 30000 } = options;
  
  let state = circuitBreakers.get(key) || {
    failures: 0,
    lastFailure: 0,
    state: 'closed' as const,
  };
  
  // Check if circuit should be reset
  if (state.state === 'open' && Date.now() - state.lastFailure > resetTimeout) {
    state.state = 'half-open';
  }
  
  // If circuit is open, fail fast
  if (state.state === 'open') {
    throw new Error(`Circuit breaker open for ${key}`);
  }
  
  try {
    const result = await fn();
    
    // Success - reset failures
    state.failures = 0;
    state.state = 'closed';
    circuitBreakers.set(key, state);
    
    return result;
  } catch (error) {
    state.failures++;
    state.lastFailure = Date.now();
    
    if (state.failures >= failureThreshold) {
      state.state = 'open';
    }
    
    circuitBreakers.set(key, state);
    throw error;
  }
}

// Debounce function
export function debounce<T extends (...args: any[]) => any>(
  fn: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: NodeJS.Timeout | undefined;
  
  return (...args: Parameters<T>) => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
    timeoutId = setTimeout(() => fn(...args), delay);
  };
}

// Throttle function
export function throttle<T extends (...args: any[]) => any>(
  fn: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle = false;
  
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      fn(...args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
}

// Safe JSON parse
export function safeJsonParse<T>(json: string, fallback: T): T {
  try {
    return JSON.parse(json) as T;
  } catch {
    return fallback;
  }
}

// Safe async operation
export async function safeAsync<T>(
  fn: () => Promise<T>,
  fallback: T
): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    console.error('Safe async operation failed:', error);
    return fallback;
  }
}

// Validation helpers
export const validators = {
  isNonEmptyString: (value: unknown): value is string =>
    typeof value === 'string' && value.trim().length > 0,
  
  isPositiveNumber: (value: unknown): value is number =>
    typeof value === 'number' && value > 0 && !isNaN(value),
  
  isValidEmail: (value: unknown): value is string =>
    typeof value === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
  
  isValidPhone: (value: unknown): value is string =>
    typeof value === 'string' && /^\+?[\d\s\-()]{10,}$/.test(value),
  
  isValidDate: (value: unknown): value is Date =>
    value instanceof Date && !isNaN(value.getTime()),
  
  isValidUUID: (value: unknown): value is string =>
    typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value),
};

// Data sanitization
export const sanitizers = {
  trimString: (value: string): string => value.trim(),
  
  normalizeWhitespace: (value: string): string =>
    value.replace(/\s+/g, ' ').trim(),
  
  removeNonNumeric: (value: string): string =>
    value.replace(/[^\d]/g, ''),
  
  escapeHtml: (value: string): string =>
    value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;'),
  
  normalizeEmail: (value: string): string =>
    value.toLowerCase().trim(),
  
  normalizePhone: (value: string): string =>
    value.replace(/[^\d+]/g, ''),
};

// Performance monitoring
interface PerformanceMetric {
  name: string;
  duration: number;
  timestamp: number;
  metadata?: Record<string, any>;
}

const performanceMetrics: PerformanceMetric[] = [];

export function measurePerformance<T>(
  name: string,
  fn: () => T,
  metadata?: Record<string, any>
): T {
  const start = performance.now();
  const result = fn();
  const duration = performance.now() - start;
  
  performanceMetrics.push({
    name,
    duration,
    timestamp: Date.now(),
    metadata,
  });
  
  // Keep only last 100 metrics
  if (performanceMetrics.length > 100) {
    performanceMetrics.shift();
  }
  
  if (duration > 1000) {
    console.warn(`Slow operation: ${name} took ${duration.toFixed(2)}ms`);
  }
  
  return result;
}

export async function measurePerformanceAsync<T>(
  name: string,
  fn: () => Promise<T>,
  metadata?: Record<string, any>
): Promise<T> {
  const start = performance.now();
  const result = await fn();
  const duration = performance.now() - start;
  
  performanceMetrics.push({
    name,
    duration,
    timestamp: Date.now(),
    metadata,
  });
  
  if (performanceMetrics.length > 100) {
    performanceMetrics.shift();
  }
  
  if (duration > 1000) {
    console.warn(`Slow operation: ${name} took ${duration.toFixed(2)}ms`);
  }
  
  return result;
}

export function getPerformanceMetrics(): PerformanceMetric[] {
  return [...performanceMetrics];
}

// Error logging
interface ErrorLog {
  message: string;
  stack?: string;
  context?: Record<string, any>;
  timestamp: number;
}

const errorLogs: ErrorLog[] = [];

export function logError(
  error: Error | string,
  context?: Record<string, any>
): void {
  const errorLog: ErrorLog = {
    message: error instanceof Error ? error.message : error,
    stack: error instanceof Error ? error.stack : undefined,
    context,
    timestamp: Date.now(),
  };
  
  errorLogs.push(errorLog);
  
  // Keep only last 50 errors
  if (errorLogs.length > 50) {
    errorLogs.shift();
  }
  
  console.error('Error logged:', errorLog);
}

export function getErrorLogs(): ErrorLog[] {
  return [...errorLogs];
}

// Health check
export interface HealthStatus {
  healthy: boolean;
  checks: {
    name: string;
    status: 'pass' | 'fail' | 'warn';
    message?: string;
  }[];
  timestamp: number;
}

export function checkHealth(): HealthStatus {
  const checks: HealthStatus['checks'] = [];
  
  // Check error rate
  const recentErrors = errorLogs.filter(
    e => Date.now() - e.timestamp < 60000
  ).length;
  checks.push({
    name: 'error_rate',
    status: recentErrors > 10 ? 'fail' : recentErrors > 5 ? 'warn' : 'pass',
    message: `${recentErrors} errors in last minute`,
  });
  
  // Check performance
  const recentMetrics = performanceMetrics.filter(
    m => Date.now() - m.timestamp < 60000
  );
  const avgDuration = recentMetrics.length > 0
    ? recentMetrics.reduce((sum, m) => sum + m.duration, 0) / recentMetrics.length
    : 0;
  checks.push({
    name: 'performance',
    status: avgDuration > 2000 ? 'fail' : avgDuration > 1000 ? 'warn' : 'pass',
    message: `Avg operation time: ${avgDuration.toFixed(0)}ms`,
  });
  
  // Check memory (if available)
  if (typeof window !== 'undefined' && (performance as any).memory) {
    const memory = (performance as any).memory;
    const usedPercent = (memory.usedJSHeapSize / memory.jsHeapSizeLimit) * 100;
    checks.push({
      name: 'memory',
      status: usedPercent > 90 ? 'fail' : usedPercent > 70 ? 'warn' : 'pass',
      message: `${usedPercent.toFixed(1)}% heap used`,
    });
  }
  
  // Check circuit breakers
  const openCircuits = Array.from(circuitBreakers.entries())
    .filter(([_, state]) => state.state === 'open');
  checks.push({
    name: 'circuit_breakers',
    status: openCircuits.length > 0 ? 'fail' : 'pass',
    message: openCircuits.length > 0
      ? `Open circuits: ${openCircuits.map(([k]) => k).join(', ')}`
      : 'All circuits closed',
  });
  
  return {
    healthy: checks.every(c => c.status !== 'fail'),
    checks,
    timestamp: Date.now(),
  };
}

export default {
  withRetry,
  withTimeout,
  withCircuitBreaker,
  debounce,
  throttle,
  safeJsonParse,
  safeAsync,
  validators,
  sanitizers,
  measurePerformance,
  measurePerformanceAsync,
  getPerformanceMetrics,
  logError,
  getErrorLogs,
  checkHealth,
};
