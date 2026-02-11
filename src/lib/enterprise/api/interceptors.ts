/**
 * Enterprise API Interceptors
 * 
 * Pre-built interceptors for:
 * - Authentication
 * - Logging
 * - Error transformation
 * - Metrics
 */

import { RequestConfig, ApiResponse, ApiError, RequestInterceptor, ResponseInterceptor, ErrorInterceptor } from './client';
import { logger } from '../monitoring/logger';
import { metrics } from '../monitoring/metrics';

// ============================================================================
// AUTHENTICATION INTERCEPTORS
// ============================================================================

export function createAuthInterceptor(getToken: () => string | null): RequestInterceptor {
  return (config: RequestConfig): RequestConfig => {
    const token = getToken();
    if (token) {
      return {
        ...config,
        headers: {
          ...config.headers,
          Authorization: `Bearer ${token}`,
        },
      };
    }
    return config;
  };
}

export function createApiKeyInterceptor(apiKey: string, headerName: string = 'X-API-Key'): RequestInterceptor {
  return (config: RequestConfig): RequestConfig => {
    return {
      ...config,
      headers: {
        ...config.headers,
        [headerName]: apiKey,
      },
    };
  };
}

// ============================================================================
// LOGGING INTERCEPTORS
// ============================================================================

export function createRequestLoggingInterceptor(): RequestInterceptor {
  return (config: RequestConfig): RequestConfig => {
    logger.debug('API Request', {
      method: config.method,
      url: config.url,
      params: config.params,
      hasBody: !!config.data,
    });
    return config;
  };
}

export function createResponseLoggingInterceptor(): ResponseInterceptor {
  return (response: ApiResponse): ApiResponse => {
    logger.debug('API Response', {
      status: response.status,
      duration: response.duration,
      cached: response.cached,
    });
    return response;
  };
}

export function createErrorLoggingInterceptor(): ErrorInterceptor {
  return (error: ApiError): ApiError => {
    logger.error('API Error', {
      code: error.code,
      status: error.status,
      message: error.message,
      requestId: error.requestId,
    });
    return error;
  };
}

// ============================================================================
// METRICS INTERCEPTORS
// ============================================================================

export function createMetricsInterceptor(): ResponseInterceptor {
  return (response: ApiResponse): ApiResponse => {
    metrics.increment(`api_status_${response.status}`);
    metrics.recordHistogram('api_response_time', response.duration);
    
    if (response.cached) {
      metrics.increment('api_cache_hits');
    }
    
    return response;
  };
}

export function createErrorMetricsInterceptor(): ErrorInterceptor {
  return (error: ApiError): ApiError => {
    metrics.increment('api_errors_total');
    metrics.increment(`api_error_${error.code}`);
    
    if (error.status >= 500) {
      metrics.increment('api_server_errors');
    } else if (error.status >= 400) {
      metrics.increment('api_client_errors');
    }
    
    return error;
  };
}

// ============================================================================
// TRANSFORMATION INTERCEPTORS
// ============================================================================

export function createCamelCaseInterceptor(): ResponseInterceptor {
  const toCamelCase = (str: string): string => {
    return str.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
  };

  const transformKeys = (obj: unknown): unknown => {
    if (Array.isArray(obj)) {
      return obj.map(transformKeys);
    }
    if (obj !== null && typeof obj === 'object') {
      return Object.entries(obj).reduce((acc, [key, value]) => {
        acc[toCamelCase(key)] = transformKeys(value);
        return acc;
      }, {} as Record<string, unknown>);
    }
    return obj;
  };

  return (response: ApiResponse): ApiResponse => {
    return {
      ...response,
      data: transformKeys(response.data),
    };
  };
}

export function createSnakeCaseInterceptor(): RequestInterceptor {
  const toSnakeCase = (str: string): string => {
    return str.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
  };

  const transformKeys = (obj: unknown): unknown => {
    if (Array.isArray(obj)) {
      return obj.map(transformKeys);
    }
    if (obj !== null && typeof obj === 'object') {
      return Object.entries(obj).reduce((acc, [key, value]) => {
        acc[toSnakeCase(key)] = transformKeys(value);
        return acc;
      }, {} as Record<string, unknown>);
    }
    return obj;
  };

  return (config: RequestConfig): RequestConfig => {
    if (config.data) {
      return {
        ...config,
        data: transformKeys(config.data),
      };
    }
    return config;
  };
}

// ============================================================================
// ERROR TRANSFORMATION INTERCEPTORS
// ============================================================================

export function createUserFriendlyErrorInterceptor(): ErrorInterceptor {
  const errorMessages: Record<string, string> = {
    TIMEOUT: 'The request took too long. Please try again.',
    NETWORK_ERROR: 'Unable to connect to the server. Please check your internet connection.',
    UNAUTHORIZED: 'Your session has expired. Please log in again.',
    FORBIDDEN: 'You do not have permission to perform this action.',
    NOT_FOUND: 'The requested resource was not found.',
    VALIDATION_ERROR: 'Please check your input and try again.',
    SERVER_ERROR: 'Something went wrong on our end. Please try again later.',
    RATE_LIMITED: 'Too many requests. Please wait a moment and try again.',
  };

  return (error: ApiError): ApiError => {
    const friendlyMessage = errorMessages[error.code] || error.message;
    
    return {
      ...error,
      message: friendlyMessage,
      details: {
        originalMessage: error.message,
        ...((error.details as object) || {}),
      },
    };
  };
}

export function createRetryableErrorInterceptor(): ErrorInterceptor {
  const retryableCodes = ['TIMEOUT', 'NETWORK_ERROR', 'SERVER_ERROR'];
  const retryableStatuses = [408, 429, 500, 502, 503, 504];

  return (error: ApiError): ApiError => {
    const isRetryable = 
      retryableCodes.includes(error.code) ||
      retryableStatuses.includes(error.status);

    return {
      ...error,
      details: {
        ...((error.details as object) || {}),
        retryable: isRetryable,
      },
    };
  };
}

// ============================================================================
// SECURITY INTERCEPTORS
// ============================================================================

export function createCSRFInterceptor(getToken: () => string): RequestInterceptor {
  return (config: RequestConfig): RequestConfig => {
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(config.method)) {
      return {
        ...config,
        headers: {
          ...config.headers,
          'X-CSRF-Token': getToken(),
        },
      };
    }
    return config;
  };
}

export function createSanitizationInterceptor(): RequestInterceptor {
  const sanitize = (value: unknown): unknown => {
    if (typeof value === 'string') {
      // Basic XSS prevention
      return value
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#x27;');
    }
    if (Array.isArray(value)) {
      return value.map(sanitize);
    }
    if (value !== null && typeof value === 'object') {
      return Object.entries(value).reduce((acc, [key, val]) => {
        acc[key] = sanitize(val);
        return acc;
      }, {} as Record<string, unknown>);
    }
    return value;
  };

  return (config: RequestConfig): RequestConfig => {
    if (config.data) {
      return {
        ...config,
        data: sanitize(config.data),
      };
    }
    return config;
  };
}

// ============================================================================
// CACHING INTERCEPTORS
// ============================================================================

export function createConditionalCacheInterceptor(
  shouldCache: (config: RequestConfig) => boolean
): RequestInterceptor {
  return (config: RequestConfig): RequestConfig => {
    return {
      ...config,
      cache: shouldCache(config),
    };
  };
}

export function createCacheControlInterceptor(): ResponseInterceptor {
  return (response: ApiResponse): ApiResponse => {
    const cacheControl = response.headers['cache-control'];
    
    if (cacheControl) {
      const maxAgeMatch = cacheControl.match(/max-age=(\d+)/);
      if (maxAgeMatch) {
        const maxAge = parseInt(maxAgeMatch[1], 10) * 1000;
        return {
          ...response,
          // This would be used by the cache layer
        };
      }
    }
    
    return response;
  };
}

// ============================================================================
// INTERCEPTOR CHAIN BUILDER
// ============================================================================

export class InterceptorChainBuilder {
  private requestInterceptors: RequestInterceptor[] = [];
  private responseInterceptors: ResponseInterceptor[] = [];
  private errorInterceptors: ErrorInterceptor[] = [];

  addRequest(interceptor: RequestInterceptor): this {
    this.requestInterceptors.push(interceptor);
    return this;
  }

  addResponse(interceptor: ResponseInterceptor): this {
    this.responseInterceptors.push(interceptor);
    return this;
  }

  addError(interceptor: ErrorInterceptor): this {
    this.errorInterceptors.push(interceptor);
    return this;
  }

  // Pre-built chains
  withAuth(getToken: () => string | null): this {
    return this.addRequest(createAuthInterceptor(getToken));
  }

  withLogging(): this {
    return this
      .addRequest(createRequestLoggingInterceptor())
      .addResponse(createResponseLoggingInterceptor())
      .addError(createErrorLoggingInterceptor());
  }

  withMetrics(): this {
    return this
      .addResponse(createMetricsInterceptor())
      .addError(createErrorMetricsInterceptor());
  }

  withCamelCase(): this {
    return this
      .addRequest(createSnakeCaseInterceptor())
      .addResponse(createCamelCaseInterceptor());
  }

  withUserFriendlyErrors(): this {
    return this.addError(createUserFriendlyErrorInterceptor());
  }

  build(): {
    requestInterceptors: RequestInterceptor[];
    responseInterceptors: ResponseInterceptor[];
    errorInterceptors: ErrorInterceptor[];
  } {
    return {
      requestInterceptors: this.requestInterceptors,
      responseInterceptors: this.responseInterceptors,
      errorInterceptors: this.errorInterceptors,
    };
  }
}

export function createInterceptorChain(): InterceptorChainBuilder {
  return new InterceptorChainBuilder();
}

// ============================================================================
// DEFAULT INTERCEPTOR SETUP
// ============================================================================

export function setupDefaultInterceptors(
  client: { 
    addRequestInterceptor: (i: RequestInterceptor) => void;
    addResponseInterceptor: (i: ResponseInterceptor) => void;
    addErrorInterceptor: (i: ErrorInterceptor) => void;
  },
  options?: {
    getToken?: () => string | null;
    logging?: boolean;
    metrics?: boolean;
    camelCase?: boolean;
    userFriendlyErrors?: boolean;
  }
): void {
  const builder = createInterceptorChain();

  if (options?.getToken) {
    builder.withAuth(options.getToken);
  }

  if (options?.logging !== false) {
    builder.withLogging();
  }

  if (options?.metrics !== false) {
    builder.withMetrics();
  }

  if (options?.camelCase) {
    builder.withCamelCase();
  }

  if (options?.userFriendlyErrors !== false) {
    builder.withUserFriendlyErrors();
  }

  const { requestInterceptors, responseInterceptors, errorInterceptors } = builder.build();

  requestInterceptors.forEach(i => client.addRequestInterceptor(i));
  responseInterceptors.forEach(i => client.addResponseInterceptor(i));
  errorInterceptors.forEach(i => client.addErrorInterceptor(i));
}
