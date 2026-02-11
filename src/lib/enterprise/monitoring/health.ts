/**
 * Enterprise Health Check System
 * 
 * Comprehensive health monitoring for:
 * - Service availability
 * - Database connectivity
 * - External dependencies
 * - System resources
 */

import { supabase } from '@/lib/supabase';
import { logger } from './logger';
import { metrics } from './metrics';

// ============================================================================
// TYPES
// ============================================================================

export type HealthStatus = 'healthy' | 'degraded' | 'unhealthy';

export interface HealthCheck {
  name: string;
  description: string;
  check: () => Promise<HealthCheckResult>;
  timeout: number;
  critical: boolean;
}

export interface HealthCheckResult {
  status: HealthStatus;
  message?: string;
  latencyMs?: number;
  details?: Record<string, unknown>;
}

export interface SystemHealth {
  status: HealthStatus;
  timestamp: string;
  uptime: number;
  version: string;
  checks: Record<string, HealthCheckResult>;
  metrics: {
    memory?: MemoryMetrics;
    performance?: PerformanceMetrics;
  };
}

export interface MemoryMetrics {
  usedJSHeapSize?: number;
  totalJSHeapSize?: number;
  jsHeapSizeLimit?: number;
  usagePercent?: number;
}

export interface PerformanceMetrics {
  navigationStart?: number;
  domContentLoaded?: number;
  loadComplete?: number;
  firstPaint?: number;
  firstContentfulPaint?: number;
}

// ============================================================================
// HEALTH CHECK REGISTRY
// ============================================================================

class HealthCheckRegistry {
  private checks: Map<string, HealthCheck> = new Map();
  private lastResults: Map<string, HealthCheckResult> = new Map();
  private startTime: number = Date.now();
  private checkInterval: NodeJS.Timeout | null = null;

  constructor() {
    this.registerDefaultChecks();
  }

  /**
   * Register a health check
   */
  register(check: HealthCheck): void {
    this.checks.set(check.name, check);
  }

  /**
   * Unregister a health check
   */
  unregister(name: string): void {
    this.checks.delete(name);
    this.lastResults.delete(name);
  }

  /**
   * Run a specific health check
   */
  async runCheck(name: string): Promise<HealthCheckResult> {
    const check = this.checks.get(name);
    if (!check) {
      return { status: 'unhealthy', message: `Check ${name} not found` };
    }

    const startTime = performance.now();

    try {
      const result = await Promise.race([
        check.check(),
        new Promise<HealthCheckResult>((_, reject) =>
          setTimeout(() => reject(new Error('Timeout')), check.timeout)
        ),
      ]);

      result.latencyMs = performance.now() - startTime;
      this.lastResults.set(name, result);

      // Record metrics
      metrics.recordHistogram('health_check_duration_ms', result.latencyMs, { check: name });
      metrics.setGauge('health_check_status', result.status === 'healthy' ? 1 : 0, { check: name });

      return result;
    } catch (error) {
      const result: HealthCheckResult = {
        status: 'unhealthy',
        message: error instanceof Error ? error.message : 'Unknown error',
        latencyMs: performance.now() - startTime,
      };

      this.lastResults.set(name, result);
      metrics.setGauge('health_check_status', 0, { check: name });

      return result;
    }
  }

  /**
   * Run all health checks
   */
  async runAllChecks(): Promise<Record<string, HealthCheckResult>> {
    const results: Record<string, HealthCheckResult> = {};

    await Promise.all(
      Array.from(this.checks.keys()).map(async (name) => {
        results[name] = await this.runCheck(name);
      })
    );

    return results;
  }

  /**
   * Get overall system health
   */
  async getSystemHealth(): Promise<SystemHealth> {
    const checks = await this.runAllChecks();
    const status = this.calculateOverallStatus(checks);

    return {
      status,
      timestamp: new Date().toISOString(),
      uptime: Date.now() - this.startTime,
      version: process.env.VITE_APP_VERSION || '1.0.0',
      checks,
      metrics: {
        memory: this.getMemoryMetrics(),
        performance: this.getPerformanceMetrics(),
      },
    };
  }

  /**
   * Get last check results
   */
  getLastResults(): Record<string, HealthCheckResult> {
    const results: Record<string, HealthCheckResult> = {};
    for (const [name, result] of this.lastResults) {
      results[name] = result;
    }
    return results;
  }

  /**
   * Start periodic health checks
   */
  startPeriodicChecks(intervalMs: number = 60000): void {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
    }

    this.checkInterval = setInterval(async () => {
      const health = await this.getSystemHealth();
      
      if (health.status !== 'healthy') {
        logger.warn('System health degraded', { health });
      }

      // Update gauge
      metrics.setGauge(
        'system_health_status',
        health.status === 'healthy' ? 1 : health.status === 'degraded' ? 0.5 : 0
      );
    }, intervalMs);
  }

  /**
   * Stop periodic health checks
   */
  stopPeriodicChecks(): void {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
  }

  // ============================================================================
  // PRIVATE METHODS
  // ============================================================================

  private calculateOverallStatus(checks: Record<string, HealthCheckResult>): HealthStatus {
    let hasUnhealthy = false;
    let hasDegraded = false;

    for (const [name, result] of Object.entries(checks)) {
      const check = this.checks.get(name);
      
      if (result.status === 'unhealthy') {
        if (check?.critical) {
          return 'unhealthy';
        }
        hasUnhealthy = true;
      } else if (result.status === 'degraded') {
        hasDegraded = true;
      }
    }

    if (hasUnhealthy || hasDegraded) {
      return 'degraded';
    }

    return 'healthy';
  }

  private getMemoryMetrics(): MemoryMetrics | undefined {
    if (typeof performance !== 'undefined' && (performance as any).memory) {
      const memory = (performance as any).memory;
      return {
        usedJSHeapSize: memory.usedJSHeapSize,
        totalJSHeapSize: memory.totalJSHeapSize,
        jsHeapSizeLimit: memory.jsHeapSizeLimit,
        usagePercent: (memory.usedJSHeapSize / memory.jsHeapSizeLimit) * 100,
      };
    }
    return undefined;
  }

  private getPerformanceMetrics(): PerformanceMetrics | undefined {
    if (typeof performance !== 'undefined' && performance.timing) {
      const timing = performance.timing;
      const entries = performance.getEntriesByType('paint');
      
      const firstPaint = entries.find(e => e.name === 'first-paint');
      const firstContentfulPaint = entries.find(e => e.name === 'first-contentful-paint');

      return {
        navigationStart: timing.navigationStart,
        domContentLoaded: timing.domContentLoadedEventEnd - timing.navigationStart,
        loadComplete: timing.loadEventEnd - timing.navigationStart,
        firstPaint: firstPaint?.startTime,
        firstContentfulPaint: firstContentfulPaint?.startTime,
      };
    }
    return undefined;
  }

  private registerDefaultChecks(): void {
    // Database connectivity check
    this.register({
      name: 'database',
      description: 'Supabase database connectivity',
      timeout: 5000,
      critical: true,
      check: async () => {
        try {
          const start = performance.now();
          const { error } = await supabase.from('deals').select('id').limit(1);
          const latency = performance.now() - start;

          if (error) {
            return {
              status: 'unhealthy',
              message: error.message,
              latencyMs: latency,
            };
          }

          return {
            status: latency > 1000 ? 'degraded' : 'healthy',
            message: latency > 1000 ? 'High latency' : 'Connected',
            latencyMs: latency,
          };
        } catch (error) {
          return {
            status: 'unhealthy',
            message: error instanceof Error ? error.message : 'Connection failed',
          };
        }
      },
    });

    // Authentication service check
    this.register({
      name: 'auth',
      description: 'Supabase authentication service',
      timeout: 5000,
      critical: true,
      check: async () => {
        try {
          const start = performance.now();
          const { error } = await supabase.auth.getSession();
          const latency = performance.now() - start;

          if (error) {
            return {
              status: 'degraded',
              message: error.message,
              latencyMs: latency,
            };
          }

          return {
            status: 'healthy',
            message: 'Auth service available',
            latencyMs: latency,
          };
        } catch (error) {
          return {
            status: 'unhealthy',
            message: error instanceof Error ? error.message : 'Auth check failed',
          };
        }
      },
    });

    // Storage service check
    this.register({
      name: 'storage',
      description: 'Supabase storage service',
      timeout: 5000,
      critical: false,
      check: async () => {
        try {
          const start = performance.now();
          const { error } = await supabase.storage.listBuckets();
          const latency = performance.now() - start;

          if (error) {
            return {
              status: 'degraded',
              message: error.message,
              latencyMs: latency,
            };
          }

          return {
            status: 'healthy',
            message: 'Storage available',
            latencyMs: latency,
          };
        } catch (error) {
          return {
            status: 'degraded',
            message: error instanceof Error ? error.message : 'Storage check failed',
          };
        }
      },
    });

    // Memory check
    this.register({
      name: 'memory',
      description: 'Browser memory usage',
      timeout: 1000,
      critical: false,
      check: async () => {
        const memoryMetrics = this.getMemoryMetrics();
        
        if (!memoryMetrics) {
          return {
            status: 'healthy',
            message: 'Memory metrics not available',
          };
        }

        const usagePercent = memoryMetrics.usagePercent || 0;

        if (usagePercent > 90) {
          return {
            status: 'unhealthy',
            message: `Memory usage critical: ${usagePercent.toFixed(1)}%`,
            details: memoryMetrics,
          };
        }

        if (usagePercent > 70) {
          return {
            status: 'degraded',
            message: `Memory usage high: ${usagePercent.toFixed(1)}%`,
            details: memoryMetrics,
          };
        }

        return {
          status: 'healthy',
          message: `Memory usage: ${usagePercent.toFixed(1)}%`,
          details: memoryMetrics,
        };
      },
    });

    // Network connectivity check
    this.register({
      name: 'network',
      description: 'Network connectivity',
      timeout: 5000,
      critical: true,
      check: async () => {
        if (typeof navigator !== 'undefined' && !navigator.onLine) {
          return {
            status: 'unhealthy',
            message: 'Device is offline',
          };
        }

        try {
          const start = performance.now();
          const response = await fetch('/api/health', { method: 'HEAD' }).catch(() => null);
          const latency = performance.now() - start;

          if (!response) {
            // Fallback: try to reach Supabase
            const { error } = await supabase.auth.getSession();
            if (error) {
              return {
                status: 'degraded',
                message: 'Limited connectivity',
                latencyMs: latency,
              };
            }
          }

          return {
            status: 'healthy',
            message: 'Network available',
            latencyMs: latency,
          };
        } catch {
          return {
            status: 'degraded',
            message: 'Network check inconclusive',
          };
        }
      },
    });

    // Local storage check
    this.register({
      name: 'localStorage',
      description: 'Local storage availability',
      timeout: 1000,
      critical: false,
      check: async () => {
        try {
          const testKey = '__health_check_test__';
          localStorage.setItem(testKey, 'test');
          localStorage.removeItem(testKey);

          return {
            status: 'healthy',
            message: 'Local storage available',
          };
        } catch {
          return {
            status: 'degraded',
            message: 'Local storage unavailable',
          };
        }
      },
    });
  }
}

// ============================================================================
// SINGLETON INSTANCE
// ============================================================================

export const healthChecks = new HealthCheckRegistry();

// ============================================================================
// CONVENIENCE FUNCTIONS
// ============================================================================

export async function checkHealth(): Promise<SystemHealth> {
  return healthChecks.getSystemHealth();
}

export async function isHealthy(): Promise<boolean> {
  const health = await healthChecks.getSystemHealth();
  return health.status === 'healthy';
}

export async function isDegraded(): Promise<boolean> {
  const health = await healthChecks.getSystemHealth();
  return health.status === 'degraded';
}

// ============================================================================
// REACT HOOK
// ============================================================================

import { useState, useEffect, useCallback } from 'react';

export function useHealth(pollInterval?: number) {
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const refresh = useCallback(async () => {
    try {
      setIsLoading(true);
      const result = await healthChecks.getSystemHealth();
      setHealth(result);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Health check failed'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();

    if (pollInterval) {
      const interval = setInterval(refresh, pollInterval);
      return () => clearInterval(interval);
    }
  }, [refresh, pollInterval]);

  return {
    health,
    isLoading,
    error,
    refresh,
    isHealthy: health?.status === 'healthy',
    isDegraded: health?.status === 'degraded',
    isUnhealthy: health?.status === 'unhealthy',
  };
}

// ============================================================================
// HEALTH CHECK COMPONENT
// ============================================================================

export function getHealthStatusColor(status: HealthStatus): string {
  switch (status) {
    case 'healthy':
      return 'green';
    case 'degraded':
      return 'yellow';
    case 'unhealthy':
      return 'red';
    default:
      return 'gray';
  }
}

export function getHealthStatusIcon(status: HealthStatus): string {
  switch (status) {
    case 'healthy':
      return '✓';
    case 'degraded':
      return '⚠';
    case 'unhealthy':
      return '✗';
    default:
      return '?';
  }
}
