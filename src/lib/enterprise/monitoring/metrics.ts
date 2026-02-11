/**
 * Enterprise Metrics Collection System
 * 
 * Comprehensive metrics collection for:
 * - Performance monitoring
 * - Business metrics
 * - System health
 * - User analytics
 */

// ============================================================================
// TYPES
// ============================================================================

export type MetricType = 'counter' | 'gauge' | 'histogram' | 'timer';

export interface Metric {
  name: string;
  type: MetricType;
  value: number;
  labels: Record<string, string>;
  timestamp: number;
  unit?: string;
}

export interface MetricDefinition {
  name: string;
  type: MetricType;
  description: string;
  unit?: string;
  labels?: string[];
}

export interface HistogramBuckets {
  buckets: number[];
  counts: number[];
  sum: number;
  count: number;
}

export interface TimerResult {
  durationMs: number;
  startTime: number;
  endTime: number;
}

export interface MetricsSnapshot {
  timestamp: number;
  metrics: Metric[];
  aggregations: Record<string, AggregatedMetric>;
}

export interface AggregatedMetric {
  name: string;
  count: number;
  sum: number;
  min: number;
  max: number;
  avg: number;
  p50: number;
  p95: number;
  p99: number;
}

// ============================================================================
// METRICS COLLECTOR CLASS
// ============================================================================

class MetricsCollector {
  private metrics: Map<string, Metric[]> = new Map();
  private definitions: Map<string, MetricDefinition> = new Map();
  private histograms: Map<string, HistogramBuckets> = new Map();
  private gauges: Map<string, number> = new Map();
  private counters: Map<string, number> = new Map();
  private timers: Map<string, number[]> = new Map();
  private retentionMs: number = 3600000; // 1 hour
  private cleanupInterval: NodeJS.Timeout | null = null;

  constructor() {
    this.startCleanup();
    this.registerDefaultMetrics();
  }

  // ============================================================================
  // METRIC REGISTRATION
  // ============================================================================

  /**
   * Register a metric definition
   */
  register(definition: MetricDefinition): void {
    this.definitions.set(definition.name, definition);
  }

  // ============================================================================
  // COUNTER OPERATIONS
  // ============================================================================

  /**
   * Increment a counter
   */
  increment(name: string, value: number = 1, labels: Record<string, string> = {}): void {
    const key = this.getKey(name, labels);
    const current = this.counters.get(key) || 0;
    this.counters.set(key, current + value);
    this.recordMetric(name, 'counter', current + value, labels);
  }

  /**
   * Get counter value
   */
  getCounter(name: string, labels: Record<string, string> = {}): number {
    const key = this.getKey(name, labels);
    return this.counters.get(key) || 0;
  }

  // ============================================================================
  // GAUGE OPERATIONS
  // ============================================================================

  /**
   * Set a gauge value
   */
  setGauge(name: string, value: number, labels: Record<string, string> = {}): void {
    const key = this.getKey(name, labels);
    this.gauges.set(key, value);
    this.recordMetric(name, 'gauge', value, labels);
  }

  /**
   * Get gauge value
   */
  getGauge(name: string, labels: Record<string, string> = {}): number {
    const key = this.getKey(name, labels);
    return this.gauges.get(key) || 0;
  }

  /**
   * Increment gauge
   */
  incrementGauge(name: string, value: number = 1, labels: Record<string, string> = {}): void {
    const key = this.getKey(name, labels);
    const current = this.gauges.get(key) || 0;
    this.gauges.set(key, current + value);
    this.recordMetric(name, 'gauge', current + value, labels);
  }

  /**
   * Decrement gauge
   */
  decrementGauge(name: string, value: number = 1, labels: Record<string, string> = {}): void {
    const key = this.getKey(name, labels);
    const current = this.gauges.get(key) || 0;
    this.gauges.set(key, current - value);
    this.recordMetric(name, 'gauge', current - value, labels);
  }

  // ============================================================================
  // HISTOGRAM OPERATIONS
  // ============================================================================

  /**
   * Record a histogram value
   */
  recordHistogram(
    name: string,
    value: number,
    labels: Record<string, string> = {},
    buckets: number[] = [10, 50, 100, 250, 500, 1000, 2500, 5000, 10000]
  ): void {
    const key = this.getKey(name, labels);
    
    let histogram = this.histograms.get(key);
    if (!histogram) {
      histogram = {
        buckets,
        counts: new Array(buckets.length + 1).fill(0),
        sum: 0,
        count: 0,
      };
      this.histograms.set(key, histogram);
    }

    // Find bucket
    let bucketIndex = buckets.length;
    for (let i = 0; i < buckets.length; i++) {
      if (value <= buckets[i]) {
        bucketIndex = i;
        break;
      }
    }

    histogram.counts[bucketIndex]++;
    histogram.sum += value;
    histogram.count++;

    this.recordMetric(name, 'histogram', value, labels);
  }

  /**
   * Get histogram data
   */
  getHistogram(name: string, labels: Record<string, string> = {}): HistogramBuckets | null {
    const key = this.getKey(name, labels);
    return this.histograms.get(key) || null;
  }

  // ============================================================================
  // TIMER OPERATIONS
  // ============================================================================

  /**
   * Start a timer
   */
  startTimer(name: string): () => TimerResult {
    const startTime = performance.now();
    
    return () => {
      const endTime = performance.now();
      const durationMs = endTime - startTime;
      
      // Record as histogram
      this.recordHistogram(name, durationMs);
      
      // Store timer value
      const key = this.getKey(name, {});
      const timers = this.timers.get(key) || [];
      timers.push(durationMs);
      if (timers.length > 1000) timers.shift(); // Keep last 1000
      this.timers.set(key, timers);

      return { durationMs, startTime, endTime };
    };
  }

  /**
   * Time an async operation
   */
  async timeAsync<T>(
    name: string,
    operation: () => Promise<T>,
    labels: Record<string, string> = {}
  ): Promise<T> {
    const endTimer = this.startTimer(name);
    try {
      const result = await operation();
      const { durationMs } = endTimer();
      this.recordMetric(name, 'timer', durationMs, { ...labels, status: 'success' });
      return result;
    } catch (error) {
      const { durationMs } = endTimer();
      this.recordMetric(name, 'timer', durationMs, { ...labels, status: 'error' });
      throw error;
    }
  }

  /**
   * Time a sync operation
   */
  timeSync<T>(
    name: string,
    operation: () => T,
    labels: Record<string, string> = {}
  ): T {
    const endTimer = this.startTimer(name);
    try {
      const result = operation();
      const { durationMs } = endTimer();
      this.recordMetric(name, 'timer', durationMs, { ...labels, status: 'success' });
      return result;
    } catch (error) {
      const { durationMs } = endTimer();
      this.recordMetric(name, 'timer', durationMs, { ...labels, status: 'error' });
      throw error;
    }
  }

  // ============================================================================
  // AGGREGATION
  // ============================================================================

  /**
   * Get aggregated metrics for a name
   */
  getAggregated(name: string): AggregatedMetric | null {
    const metrics = this.metrics.get(name);
    if (!metrics || metrics.length === 0) return null;

    const values = metrics.map(m => m.value).sort((a, b) => a - b);
    const count = values.length;
    const sum = values.reduce((a, b) => a + b, 0);

    return {
      name,
      count,
      sum,
      min: values[0],
      max: values[count - 1],
      avg: sum / count,
      p50: this.percentile(values, 50),
      p95: this.percentile(values, 95),
      p99: this.percentile(values, 99),
    };
  }

  /**
   * Get all aggregated metrics
   */
  getAllAggregated(): Record<string, AggregatedMetric> {
    const result: Record<string, AggregatedMetric> = {};
    
    for (const name of this.metrics.keys()) {
      const aggregated = this.getAggregated(name);
      if (aggregated) {
        result[name] = aggregated;
      }
    }

    return result;
  }

  // ============================================================================
  // SNAPSHOT
  // ============================================================================

  /**
   * Get a snapshot of all metrics
   */
  getSnapshot(): MetricsSnapshot {
    const allMetrics: Metric[] = [];
    
    for (const metrics of this.metrics.values()) {
      allMetrics.push(...metrics);
    }

    return {
      timestamp: Date.now(),
      metrics: allMetrics,
      aggregations: this.getAllAggregated(),
    };
  }

  /**
   * Export metrics in Prometheus format
   */
  exportPrometheus(): string {
    const lines: string[] = [];

    for (const [name, definition] of this.definitions) {
      lines.push(`# HELP ${name} ${definition.description}`);
      lines.push(`# TYPE ${name} ${definition.type}`);
    }

    // Export counters
    for (const [key, value] of this.counters) {
      const { name, labels } = this.parseKey(key);
      const labelStr = this.formatLabels(labels);
      lines.push(`${name}${labelStr} ${value}`);
    }

    // Export gauges
    for (const [key, value] of this.gauges) {
      const { name, labels } = this.parseKey(key);
      const labelStr = this.formatLabels(labels);
      lines.push(`${name}${labelStr} ${value}`);
    }

    // Export histograms
    for (const [key, histogram] of this.histograms) {
      const { name, labels } = this.parseKey(key);
      const labelStr = this.formatLabels(labels);
      
      let cumulative = 0;
      for (let i = 0; i < histogram.buckets.length; i++) {
        cumulative += histogram.counts[i];
        lines.push(`${name}_bucket${labelStr.replace('}', `,le="${histogram.buckets[i]}"}`)} ${cumulative}`);
      }
      cumulative += histogram.counts[histogram.buckets.length];
      lines.push(`${name}_bucket${labelStr.replace('}', ',le="+Inf"}')} ${cumulative}`);
      lines.push(`${name}_sum${labelStr} ${histogram.sum}`);
      lines.push(`${name}_count${labelStr} ${histogram.count}`);
    }

    return lines.join('\n');
  }

  // ============================================================================
  // CLEANUP
  // ============================================================================

  /**
   * Clear all metrics
   */
  clear(): void {
    this.metrics.clear();
    this.counters.clear();
    this.gauges.clear();
    this.histograms.clear();
    this.timers.clear();
  }

  /**
   * Set retention period
   */
  setRetention(ms: number): void {
    this.retentionMs = ms;
  }

  // ============================================================================
  // PRIVATE METHODS
  // ============================================================================

  private recordMetric(
    name: string,
    type: MetricType,
    value: number,
    labels: Record<string, string>
  ): void {
    const metric: Metric = {
      name,
      type,
      value,
      labels,
      timestamp: Date.now(),
    };

    const existing = this.metrics.get(name) || [];
    existing.push(metric);
    this.metrics.set(name, existing);
  }

  private getKey(name: string, labels: Record<string, string>): string {
    const sortedLabels = Object.keys(labels)
      .sort()
      .map(k => `${k}=${labels[k]}`)
      .join(',');
    return sortedLabels ? `${name}{${sortedLabels}}` : name;
  }

  private parseKey(key: string): { name: string; labels: Record<string, string> } {
    const match = key.match(/^([^{]+)(?:\{(.+)\})?$/);
    if (!match) return { name: key, labels: {} };

    const name = match[1];
    const labels: Record<string, string> = {};

    if (match[2]) {
      match[2].split(',').forEach(pair => {
        const [k, v] = pair.split('=');
        if (k && v) labels[k] = v;
      });
    }

    return { name, labels };
  }

  private formatLabels(labels: Record<string, string>): string {
    const pairs = Object.entries(labels).map(([k, v]) => `${k}="${v}"`);
    return pairs.length > 0 ? `{${pairs.join(',')}}` : '';
  }

  private percentile(sortedValues: number[], p: number): number {
    const index = Math.ceil((p / 100) * sortedValues.length) - 1;
    return sortedValues[Math.max(0, index)];
  }

  private startCleanup(): void {
    this.cleanupInterval = setInterval(() => {
      const cutoff = Date.now() - this.retentionMs;
      
      for (const [name, metrics] of this.metrics) {
        const filtered = metrics.filter(m => m.timestamp > cutoff);
        if (filtered.length > 0) {
          this.metrics.set(name, filtered);
        } else {
          this.metrics.delete(name);
        }
      }
    }, 60000); // Cleanup every minute
  }

  private registerDefaultMetrics(): void {
    // HTTP metrics
    this.register({
      name: 'http_requests_total',
      type: 'counter',
      description: 'Total number of HTTP requests',
      labels: ['method', 'path', 'status'],
    });

    this.register({
      name: 'http_request_duration_ms',
      type: 'histogram',
      description: 'HTTP request duration in milliseconds',
      unit: 'ms',
      labels: ['method', 'path'],
    });

    // Database metrics
    this.register({
      name: 'db_queries_total',
      type: 'counter',
      description: 'Total number of database queries',
      labels: ['operation', 'table'],
    });

    this.register({
      name: 'db_query_duration_ms',
      type: 'histogram',
      description: 'Database query duration in milliseconds',
      unit: 'ms',
      labels: ['operation', 'table'],
    });

    // Business metrics
    this.register({
      name: 'deals_created_total',
      type: 'counter',
      description: 'Total number of deals created',
    });

    this.register({
      name: 'stakeholders_created_total',
      type: 'counter',
      description: 'Total number of stakeholders created',
    });

    this.register({
      name: 'payments_processed_total',
      type: 'counter',
      description: 'Total number of payments processed',
      labels: ['status'],
    });

    this.register({
      name: 'waterfall_calculations_total',
      type: 'counter',
      description: 'Total number of waterfall calculations',
    });

    this.register({
      name: 'waterfall_calculation_duration_ms',
      type: 'histogram',
      description: 'Waterfall calculation duration in milliseconds',
      unit: 'ms',
    });

    // System metrics
    this.register({
      name: 'active_users',
      type: 'gauge',
      description: 'Number of active users',
    });

    this.register({
      name: 'active_deals',
      type: 'gauge',
      description: 'Number of active deals',
    });

    this.register({
      name: 'memory_usage_bytes',
      type: 'gauge',
      description: 'Memory usage in bytes',
      unit: 'bytes',
    });
  }
}

// ============================================================================
// SINGLETON INSTANCE
// ============================================================================

export const metrics = new MetricsCollector();

// ============================================================================
// CONVENIENCE FUNCTIONS
// ============================================================================

export const recordMetric = {
  counter: (name: string, value?: number, labels?: Record<string, string>) => 
    metrics.increment(name, value, labels),
  gauge: (name: string, value: number, labels?: Record<string, string>) => 
    metrics.setGauge(name, value, labels),
  histogram: (name: string, value: number, labels?: Record<string, string>) => 
    metrics.recordHistogram(name, value, labels),
  timer: (name: string) => metrics.startTimer(name),
};

// ============================================================================
// REACT HOOK
// ============================================================================

import { useEffect, useRef } from 'react';

export function useMetrics(componentName: string) {
  const renderCount = useRef(0);
  const mountTime = useRef(Date.now());

  useEffect(() => {
    renderCount.current++;
    metrics.increment('component_renders_total', 1, { component: componentName });
  });

  useEffect(() => {
    metrics.increment('component_mounts_total', 1, { component: componentName });
    
    return () => {
      const lifetime = Date.now() - mountTime.current;
      metrics.recordHistogram('component_lifetime_ms', lifetime, { component: componentName });
    };
  }, [componentName]);

  return {
    trackAction: (action: string) => 
      metrics.increment('user_actions_total', 1, { component: componentName, action }),
    trackTiming: (operation: string) => 
      metrics.startTimer(`${componentName}_${operation}_duration_ms`),
    trackError: () => 
      metrics.increment('component_errors_total', 1, { component: componentName }),
  };
}
