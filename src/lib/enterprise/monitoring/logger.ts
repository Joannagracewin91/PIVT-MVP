/**
 * Enterprise Structured Logging System
 * 
 * Production-grade logging with:
 * - Log levels
 * - Structured JSON output
 * - Context propagation
 * - Log aggregation support
 * - Sensitive data masking
 */

// ============================================================================
// TYPES
// ============================================================================

export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'fatal';

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  context?: LogContext;
  metadata?: Record<string, unknown>;
  error?: ErrorInfo;
  trace?: TraceInfo;
}

export interface LogContext {
  requestId?: string;
  userId?: string;
  sessionId?: string;
  dealId?: string;
  organizationId?: string;
  component?: string;
  action?: string;
}

export interface ErrorInfo {
  name: string;
  message: string;
  stack?: string;
  code?: string;
}

export interface TraceInfo {
  traceId: string;
  spanId: string;
  parentSpanId?: string;
}

export interface LoggerConfig {
  level: LogLevel;
  enableConsole: boolean;
  enableRemote: boolean;
  remoteEndpoint?: string;
  batchSize: number;
  flushInterval: number;
  sensitiveFields: string[];
  maxLogSize: number;
}

export interface LogTransport {
  name: string;
  log: (entry: LogEntry) => void | Promise<void>;
}

// ============================================================================
// DEFAULT CONFIGURATION
// ============================================================================

const DEFAULT_CONFIG: LoggerConfig = {
  level: 'info',
  enableConsole: true,
  enableRemote: false,
  batchSize: 100,
  flushInterval: 5000,
  sensitiveFields: [
    'password',
    'token',
    'secret',
    'apiKey',
    'api_key',
    'authorization',
    'ssn',
    'taxId',
    'tax_id',
    'accountNumber',
    'account_number',
    'routingNumber',
    'routing_number',
    'creditCard',
    'credit_card',
  ],
  maxLogSize: 10000,
};

// ============================================================================
// LOG LEVEL HIERARCHY
// ============================================================================

const LOG_LEVELS: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
  fatal: 4,
};

// ============================================================================
// LOGGER CLASS
// ============================================================================

class Logger {
  private config: LoggerConfig;
  private context: LogContext = {};
  private transports: LogTransport[] = [];
  private buffer: LogEntry[] = [];
  private flushTimer: NodeJS.Timeout | null = null;

  constructor(config: Partial<LoggerConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.setupDefaultTransports();
    this.startFlushTimer();
  }

  // ============================================================================
  // CONFIGURATION
  // ============================================================================

  setConfig(config: Partial<LoggerConfig>): void {
    this.config = { ...this.config, ...config };
  }

  setLevel(level: LogLevel): void {
    this.config.level = level;
  }

  setContext(context: LogContext): void {
    this.context = { ...this.context, ...context };
  }

  clearContext(): void {
    this.context = {};
  }

  addTransport(transport: LogTransport): void {
    this.transports.push(transport);
  }

  removeTransport(name: string): void {
    this.transports = this.transports.filter(t => t.name !== name);
  }

  // ============================================================================
  // LOGGING METHODS
  // ============================================================================

  debug(message: string, metadata?: Record<string, unknown>): void {
    this.log('debug', message, metadata);
  }

  info(message: string, metadata?: Record<string, unknown>): void {
    this.log('info', message, metadata);
  }

  warn(message: string, metadata?: Record<string, unknown>): void {
    this.log('warn', message, metadata);
  }

  error(message: string, error?: Error | unknown, metadata?: Record<string, unknown>): void {
    const errorInfo = this.formatError(error);
    this.log('error', message, { ...metadata, error: errorInfo });
  }

  fatal(message: string, error?: Error | unknown, metadata?: Record<string, unknown>): void {
    const errorInfo = this.formatError(error);
    this.log('fatal', message, { ...metadata, error: errorInfo });
    this.flush(); // Immediately flush on fatal
  }

  // ============================================================================
  // SPECIALIZED LOGGING
  // ============================================================================

  /**
   * Log an API request
   */
  logRequest(
    method: string,
    url: string,
    metadata?: Record<string, unknown>
  ): void {
    this.info(`API Request: ${method} ${url}`, {
      type: 'request',
      method,
      url,
      ...metadata,
    });
  }

  /**
   * Log an API response
   */
  logResponse(
    method: string,
    url: string,
    status: number,
    durationMs: number,
    metadata?: Record<string, unknown>
  ): void {
    const level = status >= 500 ? 'error' : status >= 400 ? 'warn' : 'info';
    this.log(level, `API Response: ${method} ${url} - ${status}`, {
      type: 'response',
      method,
      url,
      status,
      durationMs,
      ...metadata,
    });
  }

  /**
   * Log a database query
   */
  logQuery(
    operation: string,
    table: string,
    durationMs: number,
    metadata?: Record<string, unknown>
  ): void {
    this.debug(`DB Query: ${operation} on ${table}`, {
      type: 'query',
      operation,
      table,
      durationMs,
      ...metadata,
    });
  }

  /**
   * Log a user action
   */
  logUserAction(
    action: string,
    userId: string,
    metadata?: Record<string, unknown>
  ): void {
    this.info(`User Action: ${action}`, {
      type: 'user_action',
      action,
      userId,
      ...metadata,
    });
  }

  /**
   * Log a business event
   */
  logBusinessEvent(
    event: string,
    metadata?: Record<string, unknown>
  ): void {
    this.info(`Business Event: ${event}`, {
      type: 'business_event',
      event,
      ...metadata,
    });
  }

  /**
   * Log a security event
   */
  logSecurityEvent(
    event: string,
    severity: 'low' | 'medium' | 'high' | 'critical',
    metadata?: Record<string, unknown>
  ): void {
    const level = severity === 'critical' ? 'fatal' : severity === 'high' ? 'error' : 'warn';
    this.log(level, `Security Event: ${event}`, {
      type: 'security_event',
      event,
      severity,
      ...metadata,
    });
  }

  /**
   * Log performance metrics
   */
  logPerformance(
    operation: string,
    durationMs: number,
    metadata?: Record<string, unknown>
  ): void {
    const level = durationMs > 5000 ? 'warn' : 'debug';
    this.log(level, `Performance: ${operation} took ${durationMs}ms`, {
      type: 'performance',
      operation,
      durationMs,
      ...metadata,
    });
  }

  // ============================================================================
  // CHILD LOGGER
  // ============================================================================

  /**
   * Create a child logger with additional context
   */
  child(context: LogContext): Logger {
    const childLogger = new Logger(this.config);
    childLogger.setContext({ ...this.context, ...context });
    childLogger.transports = this.transports;
    return childLogger;
  }

  // ============================================================================
  // INTERNAL METHODS
  // ============================================================================

  private log(level: LogLevel, message: string, metadata?: Record<string, unknown>): void {
    // Check if this level should be logged
    if (LOG_LEVELS[level] < LOG_LEVELS[this.config.level]) {
      return;
    }

    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message: this.truncateMessage(message),
      context: this.context,
      metadata: this.maskSensitiveData(metadata),
    };

    // Add to buffer
    this.buffer.push(entry);

    // Send to transports
    this.transports.forEach(transport => {
      try {
        transport.log(entry);
      } catch (error) {
        console.error(`Logger transport ${transport.name} failed:`, error);
      }
    });

    // Flush if buffer is full
    if (this.buffer.length >= this.config.batchSize) {
      this.flush();
    }
  }

  private formatError(error: Error | unknown): ErrorInfo | undefined {
    if (!error) return undefined;

    if (error instanceof Error) {
      return {
        name: error.name,
        message: error.message,
        stack: error.stack,
        code: (error as any).code,
      };
    }

    return {
      name: 'Unknown',
      message: String(error),
    };
  }

  private maskSensitiveData(data?: Record<string, unknown>): Record<string, unknown> | undefined {
    if (!data) return undefined;

    const masked = { ...data };

    const maskValue = (obj: Record<string, unknown>, path: string[] = []): void => {
      for (const key of Object.keys(obj)) {
        const value = obj[key];
        const currentPath = [...path, key];
        const fullPath = currentPath.join('.').toLowerCase();

        // Check if this field should be masked
        const shouldMask = this.config.sensitiveFields.some(
          field => fullPath.includes(field.toLowerCase()) || key.toLowerCase().includes(field.toLowerCase())
        );

        if (shouldMask && typeof value === 'string') {
          obj[key] = this.maskString(value);
        } else if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
          maskValue(value as Record<string, unknown>, currentPath);
        }
      }
    };

    maskValue(masked);
    return masked;
  }

  private maskString(value: string): string {
    if (value.length <= 4) {
      return '****';
    }
    return value.slice(0, 2) + '*'.repeat(value.length - 4) + value.slice(-2);
  }

  private truncateMessage(message: string): string {
    if (message.length > this.config.maxLogSize) {
      return message.slice(0, this.config.maxLogSize) + '... [truncated]';
    }
    return message;
  }

  private setupDefaultTransports(): void {
    // Console transport
    if (this.config.enableConsole) {
      this.addTransport({
        name: 'console',
        log: (entry) => {
          const color = this.getLogColor(entry.level);
          const prefix = `[${entry.timestamp}] [${entry.level.toUpperCase()}]`;
          
          if (entry.level === 'error' || entry.level === 'fatal') {
            console.error(color, prefix, entry.message, entry.metadata || '');
          } else if (entry.level === 'warn') {
            console.warn(color, prefix, entry.message, entry.metadata || '');
          } else if (entry.level === 'debug') {
            console.debug(color, prefix, entry.message, entry.metadata || '');
          } else {
            console.log(color, prefix, entry.message, entry.metadata || '');
          }
        },
      });
    }

    // Remote transport (if configured)
    if (this.config.enableRemote && this.config.remoteEndpoint) {
      this.addTransport({
        name: 'remote',
        log: async (entry) => {
          try {
            await fetch(this.config.remoteEndpoint!, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(entry),
            });
          } catch {
            // Silently fail for remote logging
          }
        },
      });
    }
  }

  private getLogColor(level: LogLevel): string {
    switch (level) {
      case 'debug': return '\x1b[36m'; // Cyan
      case 'info': return '\x1b[32m'; // Green
      case 'warn': return '\x1b[33m'; // Yellow
      case 'error': return '\x1b[31m'; // Red
      case 'fatal': return '\x1b[35m'; // Magenta
      default: return '\x1b[0m'; // Reset
    }
  }

  private startFlushTimer(): void {
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
    }

    this.flushTimer = setInterval(() => {
      this.flush();
    }, this.config.flushInterval);
  }

  /**
   * Flush buffered logs
   */
  flush(): void {
    if (this.buffer.length === 0) return;

    // In a real implementation, this would send to a log aggregation service
    const logs = [...this.buffer];
    this.buffer = [];

    // Store in localStorage for debugging (limited)
    if (typeof localStorage !== 'undefined') {
      try {
        const existingLogs = JSON.parse(localStorage.getItem('pivt_logs') || '[]');
        const allLogs = [...existingLogs, ...logs].slice(-1000); // Keep last 1000
        localStorage.setItem('pivt_logs', JSON.stringify(allLogs));
      } catch {
        // Storage full or unavailable
      }
    }
  }

  /**
   * Get buffered logs
   */
  getBuffer(): LogEntry[] {
    return [...this.buffer];
  }

  /**
   * Get stored logs from localStorage
   */
  getStoredLogs(): LogEntry[] {
    if (typeof localStorage !== 'undefined') {
      try {
        return JSON.parse(localStorage.getItem('pivt_logs') || '[]');
      } catch {
        return [];
      }
    }
    return [];
  }

  /**
   * Clear stored logs
   */
  clearStoredLogs(): void {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem('pivt_logs');
    }
  }
}

// ============================================================================
// SINGLETON INSTANCE
// ============================================================================

export const logger = new Logger();

// ============================================================================
// CONVENIENCE FUNCTIONS
// ============================================================================

export const log = {
  debug: (message: string, metadata?: Record<string, unknown>) => logger.debug(message, metadata),
  info: (message: string, metadata?: Record<string, unknown>) => logger.info(message, metadata),
  warn: (message: string, metadata?: Record<string, unknown>) => logger.warn(message, metadata),
  error: (message: string, error?: Error | unknown, metadata?: Record<string, unknown>) => 
    logger.error(message, error, metadata),
  fatal: (message: string, error?: Error | unknown, metadata?: Record<string, unknown>) => 
    logger.fatal(message, error, metadata),
};

// ============================================================================
// REACT HOOK
// ============================================================================

import { useCallback, useMemo } from 'react';

export function useLogger(component: string) {
  const componentLogger = useMemo(
    () => logger.child({ component }),
    [component]
  );

  const debug = useCallback(
    (message: string, metadata?: Record<string, unknown>) => 
      componentLogger.debug(message, metadata),
    [componentLogger]
  );

  const info = useCallback(
    (message: string, metadata?: Record<string, unknown>) => 
      componentLogger.info(message, metadata),
    [componentLogger]
  );

  const warn = useCallback(
    (message: string, metadata?: Record<string, unknown>) => 
      componentLogger.warn(message, metadata),
    [componentLogger]
  );

  const error = useCallback(
    (message: string, err?: Error | unknown, metadata?: Record<string, unknown>) => 
      componentLogger.error(message, err, metadata),
    [componentLogger]
  );

  return { debug, info, warn, error, logger: componentLogger };
}
