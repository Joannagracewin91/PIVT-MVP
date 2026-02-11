/**
 * Platform Health Monitoring & Diagnostics
 * Tracks system health and alerts on issues
 */

export interface HealthMetrics {
  timestamp: Date;
  memoryUsage: number;
  activeRequests: number;
  errorRate: number;
  averageResponseTime: number;
  status: 'healthy' | 'degraded' | 'critical';
}

export interface SystemAlert {
  id: string;
  severity: 'info' | 'warning' | 'error' | 'critical';
  message: string;
  timestamp: Date;
  context?: Record<string, any>;
}

// ============================================================================
// MONITORING
// ============================================================================

class HealthMonitor {
  private metrics: HealthMetrics[] = [];
  private alerts: SystemAlert[] = [];
  private requestTimings: number[] = [];
  private errorCount = 0;
  private requestCount = 0;

  /**
   * Record request
   */
  recordRequest(durationMs: number, success: boolean) {
    this.requestCount++;
    this.requestTimings.push(durationMs);

    if (!success) {
      this.errorCount++;
    }

    // Keep only last 100 requests
    if (this.requestTimings.length > 100) {
      this.requestTimings.shift();
    }
  }

  /**
   * Create alert
   */
  createAlert(message: string, severity: SystemAlert['severity'], context?: Record<string, any>) {
    const alert: SystemAlert = {
      id: `alert-${Date.now()}`,
      severity,
      message,
      timestamp: new Date(),
      context
    };

    this.alerts.push(alert);

    // Keep last 100 alerts
    if (this.alerts.length > 100) {
      this.alerts.shift();
    }

    // Log based on severity
    if (severity === 'critical' || severity === 'error') {
      console.error(`[${severity.toUpperCase()}] ${message}`, context);
    } else {
      console.warn(`[${severity.toUpperCase()}] ${message}`, context);
    }

    return alert;
  }

  /**
   * Get current health
   */
  getHealth(): HealthMetrics {
    const avgResponseTime = this.requestTimings.length > 0
      ? this.requestTimings.reduce((a, b) => a + b, 0) / this.requestTimings.length
      : 0;

    const errorRate = this.requestCount > 0
      ? (this.errorCount / this.requestCount) * 100
      : 0;

    let status: HealthMetrics['status'] = 'healthy';
    if (errorRate > 20) {
      status = 'critical';
    } else if (errorRate > 10 || avgResponseTime > 5000) {
      status = 'degraded';
    }

    const health: HealthMetrics = {
      timestamp: new Date(),
      memoryUsage: process.memoryUsage().heapUsed / 1024 / 1024, // MB
      activeRequests: this.requestCount,
      errorRate,
      averageResponseTime: avgResponseTime,
      status
    };

    this.metrics.push(health);

    // Keep last 1000 metrics
    if (this.metrics.length > 1000) {
      this.metrics.shift();
    }

    return health;
  }

  /**
   * Get metrics history
   */
  getMetricsHistory(minutes: number = 60): HealthMetrics[] {
    const cutoff = Date.now() - (minutes * 60 * 1000);
    return this.metrics.filter(m => m.timestamp.getTime() > cutoff);
  }

  /**
   * Get recent alerts
   */
  getAlerts(limit: number = 20): SystemAlert[] {
    return this.alerts.slice(-limit);
  }

  /**
   * Get critical alerts
   */
  getCriticalAlerts(): SystemAlert[] {
    return this.alerts.filter(a => a.severity === 'critical' || a.severity === 'error');
  }

  /**
   * Reset metrics
   */
  reset() {
    this.metrics = [];
    this.alerts = [];
    this.requestTimings = [];
    this.errorCount = 0;
    this.requestCount = 0;
  }
}

// ============================================================================
// DIAGNOSTICS
// ============================================================================

export interface DiagnosticsReport {
  timestamp: Date;
  health: HealthMetrics;
  recentAlerts: SystemAlert[];
  recommendations: string[];
  summary: string;
}

class Diagnostics {
  private monitor: HealthMonitor;

  constructor(monitor: HealthMonitor) {
    this.monitor = monitor;
  }

  /**
   * Generate diagnostics report
   */
  generateReport(): DiagnosticsReport {
    const health = this.monitor.getHealth();
    const recentAlerts = this.monitor.getAlerts(10);
    const recommendations: string[] = [];
    let summary = 'System is healthy';

    // Generate recommendations
    if (health.status === 'critical') {
      summary = 'CRITICAL: Immediate action required';
      recommendations.push('Check error logs for details');
      recommendations.push('Consider restarting affected services');
      recommendations.push('Check database connectivity');
      recommendations.push('Verify API rate limits');
    } else if (health.status === 'degraded') {
      summary = 'DEGRADED: Performance issues detected';

      if (health.errorRate > 10) {
        recommendations.push('Error rate is elevated - review error logs');
      }

      if (health.averageResponseTime > 3000) {
        recommendations.push('Slow response times - check database performance');
      }

      if (health.memoryUsage > 500) {
        recommendations.push('High memory usage - consider scaling up');
      }
    }

    if (recentAlerts.some(a => a.severity === 'error' || a.severity === 'critical')) {
      recommendations.push('Review recent alerts in monitoring dashboard');
    }

    return {
      timestamp: new Date(),
      health,
      recentAlerts,
      recommendations,
      summary
    };
  }

  /**
   * Check dependencies
   */
  async checkDependencies(): Promise<{
    database: boolean;
    cache: boolean;
    externalAPIs: boolean;
    storage: boolean;
  }> {
    // These should be implemented based on your infrastructure
    return {
      database: true,
      cache: true,
      externalAPIs: true,
      storage: true
    };
  }

  /**
   * Get system status
   */
  getSystemStatus(): {
    status: 'operational' | 'degraded' | 'down';
    uptime: number; // ms
    version: string;
    environment: string;
  } {
    return {
      status: this.monitor.getHealth().status === 'critical' ? 'down' : this.monitor.getHealth().status === 'degraded' ? 'degraded' : 'operational',
      uptime: Date.now(), // Would be actual uptime in production
      version: '1.0.0',
      environment: process.env.NODE_ENV || 'development'
    };
  }
}

// ============================================================================
// GLOBAL INSTANCES
// ============================================================================

export const healthMonitor = new HealthMonitor();
export const diagnostics = new Diagnostics(healthMonitor);

// ============================================================================
// MIDDLEWARE/HOOKS FOR MONITORING
// ============================================================================

/**
 * Wrap API call for monitoring
 */
export async function monitoredFetch<T>(
  url: string,
  options?: RequestInit
): Promise<T> {
  const startTime = Date.now();

  try {
    const response = await fetch(url, options);
    const duration = Date.now() - startTime;

    if (!response.ok) {
      healthMonitor.recordRequest(duration, false);
      healthMonitor.createAlert(
        `API request failed: ${url}`,
        'warning',
        { status: response.status }
      );
    } else {
      healthMonitor.recordRequest(duration, true);
    }

    if (duration > 3000) {
      healthMonitor.createAlert(
        `Slow API response: ${url}`,
        'warning',
        { duration }
      );
    }

    return response.json();
  } catch (error) {
    const duration = Date.now() - startTime;
    healthMonitor.recordRequest(duration, false);
    healthMonitor.createAlert(
      `API request error: ${url}`,
      'error',
      { error: error instanceof Error ? error.message : String(error) }
    );
    throw error;
  }
}

/**
 * React hook for monitoring
 */
export function useHealthMonitoring() {
  return {
    health: healthMonitor.getHealth(),
    alerts: healthMonitor.getAlerts(),
    report: diagnostics.generateReport()
  };
}

export { HealthMonitor, Diagnostics };
export default {
  healthMonitor,
  diagnostics,
  monitoredFetch,
  useHealthMonitoring
};
