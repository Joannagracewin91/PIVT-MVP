/**
 * Enterprise Distributed Tracing Module
 * 
 * Request tracing and performance monitoring for:
 * - End-to-end request tracking
 * - Performance bottleneck identification
 * - Error correlation
 * - Service dependency mapping
 */

import { logger } from './logger';
import { metrics } from './metrics';

// ============================================================================
// TYPES
// ============================================================================

export interface Span {
  traceId: string;
  spanId: string;
  parentSpanId?: string;
  name: string;
  service: string;
  operation: string;
  startTime: number;
  endTime?: number;
  duration?: number;
  status: SpanStatus;
  tags: Record<string, string>;
  logs: SpanLog[];
  error?: SpanError;
}

export type SpanStatus = 'ok' | 'error' | 'timeout';

export interface SpanLog {
  timestamp: number;
  message: string;
  level: 'debug' | 'info' | 'warn' | 'error';
  fields?: Record<string, unknown>;
}

export interface SpanError {
  name: string;
  message: string;
  stack?: string;
}

export interface Trace {
  traceId: string;
  rootSpan: Span;
  spans: Span[];
  startTime: number;
  endTime?: number;
  duration?: number;
  status: SpanStatus;
}

export interface TracingConfig {
  enabled: boolean;
  serviceName: string;
  sampleRate: number;
  maxSpansPerTrace: number;
  maxTracesInMemory: number;
  propagateHeaders: boolean;
}

// ============================================================================
// DEFAULT CONFIGURATION
// ============================================================================

const DEFAULT_CONFIG: TracingConfig = {
  enabled: true,
  serviceName: 'pivt-frontend',
  sampleRate: 1.0,
  maxSpansPerTrace: 100,
  maxTracesInMemory: 1000,
  propagateHeaders: true,
};

// ============================================================================
// TRACING CLASS
// ============================================================================

class Tracer {
  private config: TracingConfig;
  private traces: Map<string, Trace> = new Map();
  private activeSpans: Map<string, Span> = new Map();
  private currentTraceId: string | null = null;
  private currentSpanId: string | null = null;

  constructor(config: Partial<TracingConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  // ============================================================================
  // CONFIGURATION
  // ============================================================================

  setConfig(config: Partial<TracingConfig>): void {
    this.config = { ...this.config, ...config };
  }

  // ============================================================================
  // TRACE OPERATIONS
  // ============================================================================

  /**
   * Start a new trace
   */
  startTrace(name: string, tags?: Record<string, string>): Span {
    if (!this.config.enabled || !this.shouldSample()) {
      return this.createNoopSpan();
    }

    const traceId = this.generateId();
    const spanId = this.generateId();

    const span: Span = {
      traceId,
      spanId,
      name,
      service: this.config.serviceName,
      operation: name,
      startTime: performance.now(),
      status: 'ok',
      tags: tags || {},
      logs: [],
    };

    const trace: Trace = {
      traceId,
      rootSpan: span,
      spans: [span],
      startTime: Date.now(),
      status: 'ok',
    };

    this.traces.set(traceId, trace);
    this.activeSpans.set(spanId, span);
    this.currentTraceId = traceId;
    this.currentSpanId = spanId;

    return span;
  }

  /**
   * Start a child span
   */
  startSpan(name: string, tags?: Record<string, string>): Span {
    if (!this.config.enabled || !this.currentTraceId) {
      return this.createNoopSpan();
    }

    const trace = this.traces.get(this.currentTraceId);
    if (!trace || trace.spans.length >= this.config.maxSpansPerTrace) {
      return this.createNoopSpan();
    }

    const spanId = this.generateId();
    const span: Span = {
      traceId: this.currentTraceId,
      spanId,
      parentSpanId: this.currentSpanId || undefined,
      name,
      service: this.config.serviceName,
      operation: name,
      startTime: performance.now(),
      status: 'ok',
      tags: tags || {},
      logs: [],
    };

    trace.spans.push(span);
    this.activeSpans.set(spanId, span);

    const previousSpanId = this.currentSpanId;
    this.currentSpanId = spanId;

    // Return a span with end function that restores parent
    return {
      ...span,
      end: () => {
        this.endSpan(spanId);
        this.currentSpanId = previousSpanId;
      },
    } as Span;
  }

  /**
   * End a span
   */
  endSpan(spanId: string, status?: SpanStatus): void {
    const span = this.activeSpans.get(spanId);
    if (!span) return;

    span.endTime = performance.now();
    span.duration = span.endTime - span.startTime;
    if (status) span.status = status;

    this.activeSpans.delete(spanId);

    // Record metrics
    metrics.recordHistogram('span_duration_ms', span.duration, {
      operation: span.operation,
      status: span.status,
    });

    // If this is the root span, end the trace
    const trace = this.traces.get(span.traceId);
    if (trace && trace.rootSpan.spanId === spanId) {
      this.endTrace(span.traceId);
    }
  }

  /**
   * End a trace
   */
  endTrace(traceId: string): void {
    const trace = this.traces.get(traceId);
    if (!trace) return;

    trace.endTime = Date.now();
    trace.duration = trace.endTime - trace.startTime;

    // Determine overall status
    const hasError = trace.spans.some(s => s.status === 'error');
    trace.status = hasError ? 'error' : 'ok';

    // Log trace completion
    logger.debug('Trace completed', {
      traceId,
      duration: trace.duration,
      spanCount: trace.spans.length,
      status: trace.status,
    });

    // Record metrics
    metrics.recordHistogram('trace_duration_ms', trace.duration, {
      status: trace.status,
    });
    metrics.increment('traces_completed_total', 1, { status: trace.status });

    // Cleanup
    if (this.currentTraceId === traceId) {
      this.currentTraceId = null;
      this.currentSpanId = null;
    }

    // Limit traces in memory
    if (this.traces.size > this.config.maxTracesInMemory) {
      const oldestTraceId = this.traces.keys().next().value;
      if (oldestTraceId) {
        this.traces.delete(oldestTraceId);
      }
    }
  }

  // ============================================================================
  // SPAN OPERATIONS
  // ============================================================================

  /**
   * Add a tag to the current span
   */
  setTag(key: string, value: string): void {
    if (!this.currentSpanId) return;
    const span = this.activeSpans.get(this.currentSpanId);
    if (span) {
      span.tags[key] = value;
    }
  }

  /**
   * Add a log to the current span
   */
  log(message: string, level: SpanLog['level'] = 'info', fields?: Record<string, unknown>): void {
    if (!this.currentSpanId) return;
    const span = this.activeSpans.get(this.currentSpanId);
    if (span) {
      span.logs.push({
        timestamp: performance.now(),
        message,
        level,
        fields,
      });
    }
  }

  /**
   * Record an error on the current span
   */
  recordError(error: Error): void {
    if (!this.currentSpanId) return;
    const span = this.activeSpans.get(this.currentSpanId);
    if (span) {
      span.status = 'error';
      span.error = {
        name: error.name,
        message: error.message,
        stack: error.stack,
      };
      span.logs.push({
        timestamp: performance.now(),
        message: `Error: ${error.message}`,
        level: 'error',
      });
    }
  }

  // ============================================================================
  // CONTEXT PROPAGATION
  // ============================================================================

  /**
   * Get trace context headers for propagation
   */
  getTraceHeaders(): Record<string, string> {
    if (!this.config.propagateHeaders || !this.currentTraceId) {
      return {};
    }

    return {
      'x-trace-id': this.currentTraceId,
      'x-span-id': this.currentSpanId || '',
      'x-parent-span-id': this.activeSpans.get(this.currentSpanId || '')?.parentSpanId || '',
    };
  }

  /**
   * Extract trace context from headers
   */
  extractTraceContext(headers: Record<string, string>): {
    traceId?: string;
    spanId?: string;
    parentSpanId?: string;
  } {
    return {
      traceId: headers['x-trace-id'],
      spanId: headers['x-span-id'],
      parentSpanId: headers['x-parent-span-id'],
    };
  }

  /**
   * Continue a trace from external context
   */
  continueTrace(traceId: string, parentSpanId?: string): Span {
    if (!this.config.enabled) {
      return this.createNoopSpan();
    }

    this.currentTraceId = traceId;

    const spanId = this.generateId();
    const span: Span = {
      traceId,
      spanId,
      parentSpanId,
      name: 'continued',
      service: this.config.serviceName,
      operation: 'continued',
      startTime: performance.now(),
      status: 'ok',
      tags: {},
      logs: [],
    };

    let trace = this.traces.get(traceId);
    if (!trace) {
      trace = {
        traceId,
        rootSpan: span,
        spans: [],
        startTime: Date.now(),
        status: 'ok',
      };
      this.traces.set(traceId, trace);
    }

    trace.spans.push(span);
    this.activeSpans.set(spanId, span);
    this.currentSpanId = spanId;

    return span;
  }

  // ============================================================================
  // QUERY OPERATIONS
  // ============================================================================

  /**
   * Get a trace by ID
   */
  getTrace(traceId: string): Trace | null {
    return this.traces.get(traceId) || null;
  }

  /**
   * Get all traces
   */
  getAllTraces(): Trace[] {
    return Array.from(this.traces.values());
  }

  /**
   * Get current trace ID
   */
  getCurrentTraceId(): string | null {
    return this.currentTraceId;
  }

  /**
   * Get current span ID
   */
  getCurrentSpanId(): string | null {
    return this.currentSpanId;
  }

  // ============================================================================
  // HELPER METHODS
  // ============================================================================

  /**
   * Wrap an async function with tracing
   */
  async traceAsync<T>(
    name: string,
    fn: () => Promise<T>,
    tags?: Record<string, string>
  ): Promise<T> {
    const span = this.startSpan(name, tags);
    try {
      const result = await fn();
      this.endSpan(span.spanId, 'ok');
      return result;
    } catch (error) {
      if (error instanceof Error) {
        this.recordError(error);
      }
      this.endSpan(span.spanId, 'error');
      throw error;
    }
  }

  /**
   * Wrap a sync function with tracing
   */
  traceSync<T>(
    name: string,
    fn: () => T,
    tags?: Record<string, string>
  ): T {
    const span = this.startSpan(name, tags);
    try {
      const result = fn();
      this.endSpan(span.spanId, 'ok');
      return result;
    } catch (error) {
      if (error instanceof Error) {
        this.recordError(error);
      }
      this.endSpan(span.spanId, 'error');
      throw error;
    }
  }

  // ============================================================================
  // PRIVATE METHODS
  // ============================================================================

  private generateId(): string {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 11)}`;
  }

  private shouldSample(): boolean {
    return Math.random() < this.config.sampleRate;
  }

  private createNoopSpan(): Span {
    return {
      traceId: '',
      spanId: '',
      name: 'noop',
      service: '',
      operation: 'noop',
      startTime: 0,
      status: 'ok',
      tags: {},
      logs: [],
    };
  }
}

// ============================================================================
// SINGLETON INSTANCE
// ============================================================================

export const tracer = new Tracer();

// ============================================================================
// CONVENIENCE FUNCTIONS
// ============================================================================

export function startTrace(name: string, tags?: Record<string, string>): Span {
  return tracer.startTrace(name, tags);
}

export function startSpan(name: string, tags?: Record<string, string>): Span {
  return tracer.startSpan(name, tags);
}

export function endSpan(spanId: string, status?: SpanStatus): void {
  tracer.endSpan(spanId, status);
}

export async function traceAsync<T>(
  name: string,
  fn: () => Promise<T>,
  tags?: Record<string, string>
): Promise<T> {
  return tracer.traceAsync(name, fn, tags);
}

export function traceSync<T>(
  name: string,
  fn: () => T,
  tags?: Record<string, string>
): T {
  return tracer.traceSync(name, fn, tags);
}

// ============================================================================
// REACT HOOK
// ============================================================================

import { useEffect, useRef, useCallback } from 'react';

export function useTracing(componentName: string) {
  const spanRef = useRef<Span | null>(null);

  useEffect(() => {
    spanRef.current = tracer.startSpan(`render_${componentName}`, {
      component: componentName,
    });

    return () => {
      if (spanRef.current) {
        tracer.endSpan(spanRef.current.spanId);
      }
    };
  }, [componentName]);

  const traceAction = useCallback(
    async <T>(name: string, fn: () => Promise<T>): Promise<T> => {
      return tracer.traceAsync(`${componentName}_${name}`, fn, {
        component: componentName,
      });
    },
    [componentName]
  );

  const setTag = useCallback((key: string, value: string) => {
    tracer.setTag(key, value);
  }, []);

  const log = useCallback((message: string, level?: SpanLog['level']) => {
    tracer.log(message, level);
  }, []);

  return {
    traceAction,
    setTag,
    log,
    traceId: tracer.getCurrentTraceId(),
    spanId: tracer.getCurrentSpanId(),
  };
}

// ============================================================================
// FETCH WRAPPER WITH TRACING
// ============================================================================

export async function tracedFetch(
  url: string,
  options?: RequestInit
): Promise<Response> {
  const span = tracer.startSpan('http_request', {
    url,
    method: options?.method || 'GET',
  });

  try {
    // Add trace headers
    const headers = new Headers(options?.headers);
    const traceHeaders = tracer.getTraceHeaders();
    Object.entries(traceHeaders).forEach(([key, value]) => {
      headers.set(key, value);
    });

    const response = await fetch(url, {
      ...options,
      headers,
    });

    tracer.setTag('status', response.status.toString());
    tracer.endSpan(span.spanId, response.ok ? 'ok' : 'error');

    return response;
  } catch (error) {
    if (error instanceof Error) {
      tracer.recordError(error);
    }
    tracer.endSpan(span.spanId, 'error');
    throw error;
  }
}
