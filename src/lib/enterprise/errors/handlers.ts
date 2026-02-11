/**
 * Enterprise Error Handlers
 * 
 * Centralized error handling with logging, reporting, and user-friendly messages.
 */

import { PIVTError, isPIVTError, isOperationalError } from './types';

// ============================================================================
// TYPES
// ============================================================================

export interface ErrorHandlerConfig {
  logErrors: boolean;
  reportErrors: boolean;
  showUserFriendlyMessages: boolean;
  onError?: (error: Error, context?: ErrorContext) => void;
  onCriticalError?: (error: Error, context?: ErrorContext) => void;
}

export interface ErrorContext {
  component?: string;
  action?: string;
  userId?: string;
  dealId?: string;
  correlationId?: string;
  metadata?: Record<string, unknown>;
}

export interface UserFriendlyError {
  title: string;
  message: string;
  actionable: boolean;
  actions?: ErrorAction[];
  supportCode?: string;
}

export interface ErrorAction {
  label: string;
  action: 'retry' | 'refresh' | 'contact_support' | 'navigate' | 'dismiss';
  payload?: unknown;
}

// ============================================================================
// CONFIGURATION
// ============================================================================

let config: ErrorHandlerConfig = {
  logErrors: true,
  reportErrors: true,
  showUserFriendlyMessages: true,
};

export function configureErrorHandler(newConfig: Partial<ErrorHandlerConfig>): void {
  config = { ...config, ...newConfig };
}

// ============================================================================
// ERROR HANDLER
// ============================================================================

/**
 * Main error handler
 */
export function handleError(
  error: unknown,
  context?: ErrorContext
): UserFriendlyError {
  const normalizedError = normalizeError(error);
  const correlationId = context?.correlationId || generateCorrelationId();

  // Log the error
  if (config.logErrors) {
    logError(normalizedError, { ...context, correlationId });
  }

  // Report to error tracking service
  if (config.reportErrors && !isOperationalError(normalizedError)) {
    reportError(normalizedError, { ...context, correlationId });
  }

  // Call custom error handler
  if (config.onError) {
    config.onError(normalizedError, { ...context, correlationId });
  }

  // Check for critical errors
  if (!isOperationalError(normalizedError)) {
    if (config.onCriticalError) {
      config.onCriticalError(normalizedError, { ...context, correlationId });
    }
  }

  // Generate user-friendly error
  return config.showUserFriendlyMessages
    ? generateUserFriendlyError(normalizedError, correlationId)
    : {
        title: 'Error',
        message: normalizedError.message,
        actionable: false,
        supportCode: correlationId,
      };
}

/**
 * Handle async errors
 */
export async function handleAsyncError<T>(
  promise: Promise<T>,
  context?: ErrorContext
): Promise<[T, null] | [null, UserFriendlyError]> {
  try {
    const result = await promise;
    return [result, null];
  } catch (error) {
    const userError = handleError(error, context);
    return [null, userError];
  }
}

/**
 * Create an error handler for a specific context
 */
export function createContextualErrorHandler(defaultContext: ErrorContext) {
  return (error: unknown, additionalContext?: Partial<ErrorContext>) => {
    return handleError(error, { ...defaultContext, ...additionalContext });
  };
}

// ============================================================================
// ERROR NORMALIZATION
// ============================================================================

/**
 * Normalize any error to a PIVTError
 */
export function normalizeError(error: unknown): PIVTError {
  if (isPIVTError(error)) {
    return error;
  }

  if (error instanceof Error) {
    return new PIVTError(error.message, {
      code: 'UNKNOWN_ERROR',
      statusCode: 500,
      isOperational: false,
      cause: error,
    });
  }

  if (typeof error === 'string') {
    return new PIVTError(error, {
      code: 'UNKNOWN_ERROR',
      statusCode: 500,
      isOperational: false,
    });
  }

  if (error && typeof error === 'object') {
    const errorObj = error as Record<string, unknown>;
    return new PIVTError(
      (errorObj.message as string) || 'An unknown error occurred',
      {
        code: (errorObj.code as string) || 'UNKNOWN_ERROR',
        statusCode: (errorObj.statusCode as number) || 500,
        isOperational: false,
        context: errorObj,
      }
    );
  }

  return new PIVTError('An unknown error occurred', {
    code: 'UNKNOWN_ERROR',
    statusCode: 500,
    isOperational: false,
  });
}

// ============================================================================
// USER-FRIENDLY ERROR GENERATION
// ============================================================================

const ERROR_MESSAGES: Record<string, { title: string; message: string; actions?: ErrorAction[] }> = {
  AUTH_ERROR: {
    title: 'Authentication Required',
    message: 'Please sign in to continue.',
    actions: [{ label: 'Sign In', action: 'navigate', payload: '/login' }],
  },
  AUTHORIZATION_ERROR: {
    title: 'Access Denied',
    message: 'You do not have permission to perform this action.',
    actions: [{ label: 'Go Back', action: 'navigate', payload: -1 }],
  },
  VALIDATION_ERROR: {
    title: 'Invalid Input',
    message: 'Please check your input and try again.',
    actions: [{ label: 'Dismiss', action: 'dismiss' }],
  },
  NOT_FOUND: {
    title: 'Not Found',
    message: 'The requested resource could not be found.',
    actions: [{ label: 'Go Home', action: 'navigate', payload: '/' }],
  },
  CONFLICT: {
    title: 'Conflict',
    message: 'This action conflicts with existing data.',
    actions: [{ label: 'Refresh', action: 'refresh' }],
  },
  RATE_LIMIT_EXCEEDED: {
    title: 'Too Many Requests',
    message: 'Please wait a moment before trying again.',
    actions: [{ label: 'Retry', action: 'retry' }],
  },
  EXTERNAL_SERVICE_ERROR: {
    title: 'Service Unavailable',
    message: 'An external service is temporarily unavailable. Please try again.',
    actions: [{ label: 'Retry', action: 'retry' }],
  },
  DATABASE_ERROR: {
    title: 'Database Error',
    message: 'A database error occurred. Please try again.',
    actions: [{ label: 'Retry', action: 'retry' }],
  },
  BUSINESS_ERROR: {
    title: 'Operation Failed',
    message: 'The operation could not be completed.',
    actions: [{ label: 'Dismiss', action: 'dismiss' }],
  },
  PAYMENT_ERROR: {
    title: 'Payment Error',
    message: 'There was an issue processing the payment.',
    actions: [{ label: 'Contact Support', action: 'contact_support' }],
  },
  DOCUMENT_PROCESSING_ERROR: {
    title: 'Document Processing Error',
    message: 'There was an issue processing the document.',
    actions: [{ label: 'Retry', action: 'retry' }],
  },
  WATERFALL_ERROR: {
    title: 'Waterfall Calculation Error',
    message: 'There was an issue calculating the waterfall distribution.',
    actions: [{ label: 'Review Data', action: 'dismiss' }],
  },
  NETWORK_ERROR: {
    title: 'Connection Error',
    message: 'Unable to connect to the server. Please check your internet connection.',
    actions: [{ label: 'Retry', action: 'retry' }],
  },
  TIMEOUT: {
    title: 'Request Timeout',
    message: 'The request took too long to complete. Please try again.',
    actions: [{ label: 'Retry', action: 'retry' }],
  },
  CONFIGURATION_ERROR: {
    title: 'Configuration Error',
    message: 'There is a system configuration issue. Please contact support.',
    actions: [{ label: 'Contact Support', action: 'contact_support' }],
  },
  UNKNOWN_ERROR: {
    title: 'Unexpected Error',
    message: 'An unexpected error occurred. Please try again or contact support.',
    actions: [
      { label: 'Retry', action: 'retry' },
      { label: 'Contact Support', action: 'contact_support' },
    ],
  },
};

function generateUserFriendlyError(error: PIVTError, correlationId: string): UserFriendlyError {
  const template = ERROR_MESSAGES[error.code] || ERROR_MESSAGES.UNKNOWN_ERROR;

  // Customize message based on error context
  let message = template.message;
  
  if (error.code === 'VALIDATION_ERROR' && error.context.fields) {
    const fields = error.context.fields as Record<string, string[]>;
    const fieldErrors = Object.entries(fields)
      .map(([field, errors]) => `${field}: ${errors.join(', ')}`)
      .join('; ');
    message = `${template.message} ${fieldErrors}`;
  }

  if (error.code === 'NOT_FOUND' && error.context.resourceType) {
    message = `The ${error.context.resourceType} could not be found.`;
  }

  if (error.code === 'RATE_LIMIT_EXCEEDED' && error.context.retryAfter) {
    message = `Please wait ${error.context.retryAfter} seconds before trying again.`;
  }

  return {
    title: template.title,
    message,
    actionable: (template.actions?.length || 0) > 0,
    actions: template.actions,
    supportCode: correlationId,
  };
}

// ============================================================================
// ERROR LOGGING
// ============================================================================

function logError(error: PIVTError, context: ErrorContext): void {
  const logData = {
    timestamp: new Date().toISOString(),
    error: error.toJSON(),
    context,
    isOperational: error.isOperational,
  };

  if (error.isOperational) {
    console.warn('[PIVT Error]', logData);
  } else {
    console.error('[PIVT Critical Error]', logData);
  }
}

// ============================================================================
// ERROR REPORTING
// ============================================================================

async function reportError(error: PIVTError, context: ErrorContext): Promise<void> {
  // In production, this would send to Sentry, DataDog, etc.
  try {
    // Example: Send to error tracking service
    const errorReport = {
      error: error.toJSON(),
      context,
      environment: process.env.NODE_ENV,
      timestamp: new Date().toISOString(),
    };

    // Log for now - in production, send to error tracking service
    console.error('[Error Report]', JSON.stringify(errorReport, null, 2));

    // Could integrate with:
    // - Sentry.captureException(error)
    // - DataDog.logError(error)
    // - Custom error tracking endpoint
  } catch (reportingError) {
    console.error('Failed to report error:', reportingError);
  }
}

// ============================================================================
// UTILITIES
// ============================================================================

function generateCorrelationId(): string {
  return `err_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Wrap a function with error handling
 */
export function withErrorHandling<T extends (...args: unknown[]) => unknown>(
  fn: T,
  context?: ErrorContext
): T {
  return ((...args: Parameters<T>) => {
    try {
      const result = fn(...args);
      if (result instanceof Promise) {
        return result.catch((error) => {
          handleError(error, context);
          throw error;
        });
      }
      return result;
    } catch (error) {
      handleError(error, context);
      throw error;
    }
  }) as T;
}

/**
 * Create a safe version of a function that returns null on error
 */
export function safeExecute<T extends (...args: unknown[]) => unknown>(
  fn: T,
  context?: ErrorContext
): (...args: Parameters<T>) => ReturnType<T> | null {
  return (...args: Parameters<T>) => {
    try {
      const result = fn(...args);
      if (result instanceof Promise) {
        return result.catch((error) => {
          handleError(error, context);
          return null;
        }) as ReturnType<T>;
      }
      return result as ReturnType<T>;
    } catch (error) {
      handleError(error, context);
      return null;
    }
  };
}

/**
 * Assert a condition and throw if false
 */
export function assertCondition(
  condition: boolean,
  message: string,
  errorType: string = 'ASSERTION_FAILED'
): asserts condition {
  if (!condition) {
    throw new PIVTError(message, {
      code: errorType,
      statusCode: 500,
      isOperational: false,
    });
  }
}

/**
 * Assert a value is not null/undefined
 */
export function assertDefined<T>(
  value: T | null | undefined,
  name: string
): asserts value is T {
  if (value === null || value === undefined) {
    throw new PIVTError(`${name} is required but was ${value}`, {
      code: 'ASSERTION_FAILED',
      statusCode: 500,
      isOperational: false,
    });
  }
}
