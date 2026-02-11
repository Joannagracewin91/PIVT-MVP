/**
 * Enterprise Error Types
 * 
 * Standardized error types for consistent error handling across the application.
 */

// ============================================================================
// BASE ERROR CLASS
// ============================================================================

export class PIVTError extends Error {
  public readonly code: string;
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly context: Record<string, unknown>;
  public readonly timestamp: Date;
  public readonly correlationId?: string;

  constructor(
    message: string,
    options: {
      code: string;
      statusCode?: number;
      isOperational?: boolean;
      context?: Record<string, unknown>;
      correlationId?: string;
      cause?: Error;
    }
  ) {
    super(message);
    this.name = 'PIVTError';
    this.code = options.code;
    this.statusCode = options.statusCode || 500;
    this.isOperational = options.isOperational ?? true;
    this.context = options.context || {};
    this.timestamp = new Date();
    this.correlationId = options.correlationId;
    
    if (options.cause) {
      this.cause = options.cause;
    }

    // Capture stack trace
    Error.captureStackTrace(this, this.constructor);
  }

  toJSON() {
    return {
      name: this.name,
      message: this.message,
      code: this.code,
      statusCode: this.statusCode,
      context: this.context,
      timestamp: this.timestamp.toISOString(),
      correlationId: this.correlationId,
      stack: this.stack,
    };
  }
}

// ============================================================================
// SPECIFIC ERROR TYPES
// ============================================================================

/**
 * Authentication errors
 */
export class AuthenticationError extends PIVTError {
  constructor(
    message: string,
    options?: {
      code?: string;
      context?: Record<string, unknown>;
      correlationId?: string;
    }
  ) {
    super(message, {
      code: options?.code || 'AUTH_ERROR',
      statusCode: 401,
      isOperational: true,
      context: options?.context,
      correlationId: options?.correlationId,
    });
    this.name = 'AuthenticationError';
  }
}

/**
 * Authorization errors
 */
export class AuthorizationError extends PIVTError {
  constructor(
    message: string,
    options?: {
      code?: string;
      requiredPermission?: string;
      context?: Record<string, unknown>;
      correlationId?: string;
    }
  ) {
    super(message, {
      code: options?.code || 'AUTHORIZATION_ERROR',
      statusCode: 403,
      isOperational: true,
      context: {
        requiredPermission: options?.requiredPermission,
        ...options?.context,
      },
      correlationId: options?.correlationId,
    });
    this.name = 'AuthorizationError';
  }
}

/**
 * Validation errors
 */
export class ValidationError extends PIVTError {
  public readonly fields: Record<string, string[]>;

  constructor(
    message: string,
    fields: Record<string, string[]>,
    options?: {
      context?: Record<string, unknown>;
      correlationId?: string;
    }
  ) {
    super(message, {
      code: 'VALIDATION_ERROR',
      statusCode: 400,
      isOperational: true,
      context: { fields, ...options?.context },
      correlationId: options?.correlationId,
    });
    this.name = 'ValidationError';
    this.fields = fields;
  }
}

/**
 * Not found errors
 */
export class NotFoundError extends PIVTError {
  constructor(
    resourceType: string,
    resourceId: string,
    options?: {
      context?: Record<string, unknown>;
      correlationId?: string;
    }
  ) {
    super(`${resourceType} with ID '${resourceId}' not found`, {
      code: 'NOT_FOUND',
      statusCode: 404,
      isOperational: true,
      context: { resourceType, resourceId, ...options?.context },
      correlationId: options?.correlationId,
    });
    this.name = 'NotFoundError';
  }
}

/**
 * Conflict errors (e.g., duplicate entries)
 */
export class ConflictError extends PIVTError {
  constructor(
    message: string,
    options?: {
      code?: string;
      context?: Record<string, unknown>;
      correlationId?: string;
    }
  ) {
    super(message, {
      code: options?.code || 'CONFLICT',
      statusCode: 409,
      isOperational: true,
      context: options?.context,
      correlationId: options?.correlationId,
    });
    this.name = 'ConflictError';
  }
}

/**
 * Rate limit errors
 */
export class RateLimitError extends PIVTError {
  public readonly retryAfter: number;

  constructor(
    retryAfter: number,
    options?: {
      context?: Record<string, unknown>;
      correlationId?: string;
    }
  ) {
    super(`Rate limit exceeded. Retry after ${retryAfter} seconds`, {
      code: 'RATE_LIMIT_EXCEEDED',
      statusCode: 429,
      isOperational: true,
      context: { retryAfter, ...options?.context },
      correlationId: options?.correlationId,
    });
    this.name = 'RateLimitError';
    this.retryAfter = retryAfter;
  }
}

/**
 * External service errors
 */
export class ExternalServiceError extends PIVTError {
  public readonly serviceName: string;
  public readonly isRetryable: boolean;

  constructor(
    serviceName: string,
    message: string,
    options?: {
      isRetryable?: boolean;
      statusCode?: number;
      context?: Record<string, unknown>;
      correlationId?: string;
      cause?: Error;
    }
  ) {
    super(`External service error (${serviceName}): ${message}`, {
      code: 'EXTERNAL_SERVICE_ERROR',
      statusCode: options?.statusCode || 502,
      isOperational: true,
      context: { serviceName, ...options?.context },
      correlationId: options?.correlationId,
      cause: options?.cause,
    });
    this.name = 'ExternalServiceError';
    this.serviceName = serviceName;
    this.isRetryable = options?.isRetryable ?? true;
  }
}

/**
 * Database errors
 */
export class DatabaseError extends PIVTError {
  public readonly isRetryable: boolean;

  constructor(
    message: string,
    options?: {
      code?: string;
      isRetryable?: boolean;
      context?: Record<string, unknown>;
      correlationId?: string;
      cause?: Error;
    }
  ) {
    super(message, {
      code: options?.code || 'DATABASE_ERROR',
      statusCode: 500,
      isOperational: true,
      context: options?.context,
      correlationId: options?.correlationId,
      cause: options?.cause,
    });
    this.name = 'DatabaseError';
    this.isRetryable = options?.isRetryable ?? false;
  }
}

/**
 * Business logic errors
 */
export class BusinessError extends PIVTError {
  constructor(
    message: string,
    options?: {
      code?: string;
      context?: Record<string, unknown>;
      correlationId?: string;
    }
  ) {
    super(message, {
      code: options?.code || 'BUSINESS_ERROR',
      statusCode: 422,
      isOperational: true,
      context: options?.context,
      correlationId: options?.correlationId,
    });
    this.name = 'BusinessError';
  }
}

/**
 * Payment errors
 */
export class PaymentError extends PIVTError {
  public readonly paymentId?: string;
  public readonly isRetryable: boolean;

  constructor(
    message: string,
    options?: {
      code?: string;
      paymentId?: string;
      isRetryable?: boolean;
      context?: Record<string, unknown>;
      correlationId?: string;
      cause?: Error;
    }
  ) {
    super(message, {
      code: options?.code || 'PAYMENT_ERROR',
      statusCode: 402,
      isOperational: true,
      context: { paymentId: options?.paymentId, ...options?.context },
      correlationId: options?.correlationId,
      cause: options?.cause,
    });
    this.name = 'PaymentError';
    this.paymentId = options?.paymentId;
    this.isRetryable = options?.isRetryable ?? false;
  }
}

/**
 * Document processing errors
 */
export class DocumentProcessingError extends PIVTError {
  public readonly documentId?: string;
  public readonly stage: string;

  constructor(
    message: string,
    stage: string,
    options?: {
      documentId?: string;
      context?: Record<string, unknown>;
      correlationId?: string;
      cause?: Error;
    }
  ) {
    super(message, {
      code: 'DOCUMENT_PROCESSING_ERROR',
      statusCode: 422,
      isOperational: true,
      context: { documentId: options?.documentId, stage, ...options?.context },
      correlationId: options?.correlationId,
      cause: options?.cause,
    });
    this.name = 'DocumentProcessingError';
    this.documentId = options?.documentId;
    this.stage = stage;
  }
}

/**
 * Waterfall calculation errors
 */
export class WaterfallError extends PIVTError {
  public readonly dealId?: string;

  constructor(
    message: string,
    options?: {
      code?: string;
      dealId?: string;
      context?: Record<string, unknown>;
      correlationId?: string;
    }
  ) {
    super(message, {
      code: options?.code || 'WATERFALL_ERROR',
      statusCode: 422,
      isOperational: true,
      context: { dealId: options?.dealId, ...options?.context },
      correlationId: options?.correlationId,
    });
    this.name = 'WaterfallError';
    this.dealId = options?.dealId;
  }
}

/**
 * Network errors
 */
export class NetworkError extends PIVTError {
  public readonly isRetryable: boolean;

  constructor(
    message: string,
    options?: {
      isRetryable?: boolean;
      context?: Record<string, unknown>;
      correlationId?: string;
      cause?: Error;
    }
  ) {
    super(message, {
      code: 'NETWORK_ERROR',
      statusCode: 503,
      isOperational: true,
      context: options?.context,
      correlationId: options?.correlationId,
      cause: options?.cause,
    });
    this.name = 'NetworkError';
    this.isRetryable = options?.isRetryable ?? true;
  }
}

/**
 * Timeout errors
 */
export class TimeoutError extends PIVTError {
  public readonly timeoutMs: number;

  constructor(
    operation: string,
    timeoutMs: number,
    options?: {
      context?: Record<string, unknown>;
      correlationId?: string;
    }
  ) {
    super(`Operation '${operation}' timed out after ${timeoutMs}ms`, {
      code: 'TIMEOUT',
      statusCode: 504,
      isOperational: true,
      context: { operation, timeoutMs, ...options?.context },
      correlationId: options?.correlationId,
    });
    this.name = 'TimeoutError';
    this.timeoutMs = timeoutMs;
  }
}

/**
 * Configuration errors
 */
export class ConfigurationError extends PIVTError {
  constructor(
    message: string,
    options?: {
      context?: Record<string, unknown>;
      correlationId?: string;
    }
  ) {
    super(message, {
      code: 'CONFIGURATION_ERROR',
      statusCode: 500,
      isOperational: false, // Configuration errors are not operational
      context: options?.context,
      correlationId: options?.correlationId,
    });
    this.name = 'ConfigurationError';
  }
}

// ============================================================================
// ERROR TYPE GUARDS
// ============================================================================

export function isPIVTError(error: unknown): error is PIVTError {
  return error instanceof PIVTError;
}

export function isOperationalError(error: unknown): boolean {
  if (isPIVTError(error)) {
    return error.isOperational;
  }
  return false;
}

export function isRetryableError(error: unknown): boolean {
  if (error instanceof ExternalServiceError) {
    return error.isRetryable;
  }
  if (error instanceof DatabaseError) {
    return error.isRetryable;
  }
  if (error instanceof NetworkError) {
    return error.isRetryable;
  }
  if (error instanceof PaymentError) {
    return error.isRetryable;
  }
  if (error instanceof RateLimitError) {
    return true;
  }
  if (error instanceof TimeoutError) {
    return true;
  }
  return false;
}

// ============================================================================
// ERROR FACTORY
// ============================================================================

export function createError(
  type: string,
  message: string,
  options?: Record<string, unknown>
): PIVTError {
  switch (type) {
    case 'authentication':
      return new AuthenticationError(message, options);
    case 'authorization':
      return new AuthorizationError(message, options);
    case 'validation':
      return new ValidationError(message, (options?.fields as Record<string, string[]>) || {}, options);
    case 'notFound':
      return new NotFoundError(
        (options?.resourceType as string) || 'Resource',
        (options?.resourceId as string) || 'unknown',
        options
      );
    case 'conflict':
      return new ConflictError(message, options);
    case 'rateLimit':
      return new RateLimitError((options?.retryAfter as number) || 60, options);
    case 'externalService':
      return new ExternalServiceError(
        (options?.serviceName as string) || 'Unknown',
        message,
        options as Parameters<typeof ExternalServiceError>[2]
      );
    case 'database':
      return new DatabaseError(message, options as Parameters<typeof DatabaseError>[1]);
    case 'business':
      return new BusinessError(message, options);
    case 'payment':
      return new PaymentError(message, options as Parameters<typeof PaymentError>[1]);
    case 'network':
      return new NetworkError(message, options as Parameters<typeof NetworkError>[1]);
    case 'timeout':
      return new TimeoutError(
        (options?.operation as string) || 'Unknown',
        (options?.timeoutMs as number) || 30000,
        options
      );
    default:
      return new PIVTError(message, {
        code: type.toUpperCase(),
        ...options,
      } as Parameters<typeof PIVTError>[1]);
  }
}
