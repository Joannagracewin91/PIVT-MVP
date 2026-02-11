/**
 * Enterprise API Client
 * 
 * Robust API client with:
 * - Automatic retries
 * - Request/response interceptors
 * - Caching
 * - Error transformation
 */

import { metrics } from '../monitoring/metrics';
import { logger } from '../monitoring/logger';
import { CacheManager } from '../performance/cache';

// ============================================================================
// TYPES
// ============================================================================

export interface RequestConfig {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  url: string;
  data?: unknown;
  params?: Record<string, string | number | boolean>;
  headers?: Record<string, string>;
  timeout?: number;
  cache?: boolean;
  cacheTTL?: number;
  retry?: boolean;
  maxRetries?: number;
  retryDelay?: number;
}

export interface ApiResponse<T = unknown> {
  data: T;
  status: number;
  headers: Record<string, string>;
  cached: boolean;
  duration: number;
}

export interface ApiError {
  message: string;
  code: string;
  status: number;
  details?: unknown;
  requestId?: string;
}

export type RequestInterceptor = (config: RequestConfig) => RequestConfig | Promise<RequestConfig>;
export type ResponseInterceptor<T = unknown> = (response: ApiResponse<T>) => ApiResponse<T> | Promise<ApiResponse<T>>;
export type ErrorInterceptor = (error: ApiError) => ApiError | Promise<ApiError>;

export interface ApiClientConfig {
  baseURL: string;
  timeout: number;
  defaultHeaders: Record<string, string>;
  cache: boolean;
  cacheTTL: number;
  retry: boolean;
  maxRetries: number;
  retryDelay: number;
}

// ============================================================================
// API CLIENT
// ============================================================================

export class ApiClient {
  private config: ApiClientConfig;
  private cache: CacheManager;
  private requestInterceptors: RequestInterceptor[] = [];
  private responseInterceptors: ResponseInterceptor[] = [];
  private errorInterceptors: ErrorInterceptor[] = [];
  private pendingRequests: Map<string, Promise<ApiResponse>> = new Map();

  constructor(config: Partial<ApiClientConfig> = {}) {
    this.config = {
      baseURL: config.baseURL ?? '',
      timeout: config.timeout ?? 30000,
      defaultHeaders: config.defaultHeaders ?? {
        'Content-Type': 'application/json',
      },
      cache: config.cache ?? true,
      cacheTTL: config.cacheTTL ?? 60000,
      retry: config.retry ?? true,
      maxRetries: config.maxRetries ?? 3,
      retryDelay: config.retryDelay ?? 1000,
    };

    this.cache = new CacheManager({
      maxSize: 500,
      defaultTTL: this.config.cacheTTL,
    });
  }

  // Interceptor registration
  addRequestInterceptor(interceptor: RequestInterceptor): () => void {
    this.requestInterceptors.push(interceptor);
    return () => {
      const index = this.requestInterceptors.indexOf(interceptor);
      if (index !== -1) {
        this.requestInterceptors.splice(index, 1);
      }
    };
  }

  addResponseInterceptor(interceptor: ResponseInterceptor): () => void {
    this.responseInterceptors.push(interceptor);
    return () => {
      const index = this.responseInterceptors.indexOf(interceptor);
      if (index !== -1) {
        this.responseInterceptors.splice(index, 1);
      }
    };
  }

  addErrorInterceptor(interceptor: ErrorInterceptor): () => void {
    this.errorInterceptors.push(interceptor);
    return () => {
      const index = this.errorInterceptors.indexOf(interceptor);
      if (index !== -1) {
        this.errorInterceptors.splice(index, 1);
      }
    };
  }

  // HTTP methods
  async get<T>(url: string, config?: Partial<RequestConfig>): Promise<ApiResponse<T>> {
    return this.request<T>({ ...config, method: 'GET', url });
  }

  async post<T>(url: string, data?: unknown, config?: Partial<RequestConfig>): Promise<ApiResponse<T>> {
    return this.request<T>({ ...config, method: 'POST', url, data });
  }

  async put<T>(url: string, data?: unknown, config?: Partial<RequestConfig>): Promise<ApiResponse<T>> {
    return this.request<T>({ ...config, method: 'PUT', url, data });
  }

  async patch<T>(url: string, data?: unknown, config?: Partial<RequestConfig>): Promise<ApiResponse<T>> {
    return this.request<T>({ ...config, method: 'PATCH', url, data });
  }

  async delete<T>(url: string, config?: Partial<RequestConfig>): Promise<ApiResponse<T>> {
    return this.request<T>({ ...config, method: 'DELETE', url });
  }

  // Main request method
  async request<T>(config: RequestConfig): Promise<ApiResponse<T>> {
    const startTime = performance.now();
    const requestId = this.generateRequestId();

    // Apply request interceptors
    let finalConfig = { ...config };
    for (const interceptor of this.requestInterceptors) {
      finalConfig = await interceptor(finalConfig);
    }

    // Build full URL
    const fullURL = this.buildURL(finalConfig.url, finalConfig.params);
    const cacheKey = this.getCacheKey(finalConfig.method, fullURL, finalConfig.data);

    // Check cache for GET requests
    if (finalConfig.method === 'GET' && (finalConfig.cache ?? this.config.cache)) {
      const cached = await this.cache.get<ApiResponse<T>>(cacheKey);
      if (cached) {
        metrics.increment('api_cache_hits');
        return { ...cached, cached: true };
      }
      metrics.increment('api_cache_misses');
    }

    // Deduplicate identical concurrent requests
    if (finalConfig.method === 'GET' && this.pendingRequests.has(cacheKey)) {
      return this.pendingRequests.get(cacheKey) as Promise<ApiResponse<T>>;
    }

    const requestPromise = this.executeRequest<T>(finalConfig, fullURL, requestId, startTime);

    if (finalConfig.method === 'GET') {
      this.pendingRequests.set(cacheKey, requestPromise);
      requestPromise.finally(() => {
        this.pendingRequests.delete(cacheKey);
      });
    }

    return requestPromise;
  }

  private async executeRequest<T>(
    config: RequestConfig,
    fullURL: string,
    requestId: string,
    startTime: number
  ): Promise<ApiResponse<T>> {
    const maxRetries = config.retry ?? this.config.retry
      ? config.maxRetries ?? this.config.maxRetries
      : 0;

    let lastError: ApiError | undefined;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const response = await this.fetchWithTimeout(config, fullURL, requestId);
        const duration = performance.now() - startTime;

        // Parse response
        const data = await this.parseResponse<T>(response);

        // Build response object
        let apiResponse: ApiResponse<T> = {
          data,
          status: response.status,
          headers: this.parseHeaders(response.headers),
          cached: false,
          duration,
        };

        // Apply response interceptors
        for (const interceptor of this.responseInterceptors) {
          apiResponse = await interceptor(apiResponse) as ApiResponse<T>;
        }

        // Cache successful GET responses
        if (config.method === 'GET' && (config.cache ?? this.config.cache)) {
          const cacheTTL = config.cacheTTL ?? this.config.cacheTTL;
          await this.cache.set(
            this.getCacheKey(config.method, fullURL, config.data),
            apiResponse,
            cacheTTL
          );
        }

        // Record metrics
        metrics.increment('api_requests_total');
        metrics.recordHistogram('api_request_duration_ms', duration);

        return apiResponse;
      } catch (error) {
        lastError = this.transformError(error, requestId);

        // Apply error interceptors
        for (const interceptor of this.errorInterceptors) {
          lastError = await interceptor(lastError);
        }

        // Check if retryable
        if (!this.isRetryable(lastError) || attempt >= maxRetries) {
          metrics.increment('api_requests_failed');
          throw lastError;
        }

        // Exponential backoff
        const delay = (config.retryDelay ?? this.config.retryDelay) * Math.pow(2, attempt);
        await new Promise(resolve => setTimeout(resolve, delay));

        metrics.increment('api_requests_retried');
        logger.warn('Retrying API request', {
          url: fullURL,
          attempt: attempt + 1,
          maxRetries,
        });
      }
    }

    throw lastError;
  }

  private async fetchWithTimeout(
    config: RequestConfig,
    url: string,
    requestId: string
  ): Promise<Response> {
    const timeout = config.timeout ?? this.config.timeout;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
      const response = await fetch(url, {
        method: config.method,
        headers: {
          ...this.config.defaultHeaders,
          ...config.headers,
          'X-Request-ID': requestId,
        },
        body: config.data ? JSON.stringify(config.data) : undefined,
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      return response;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  private async parseResponse<T>(response: Response): Promise<T> {
    const contentType = response.headers.get('content-type');

    if (contentType?.includes('application/json')) {
      return response.json();
    }

    if (contentType?.includes('text/')) {
      return response.text() as unknown as T;
    }

    return response.blob() as unknown as T;
  }

  private parseHeaders(headers: Headers): Record<string, string> {
    const result: Record<string, string> = {};
    headers.forEach((value, key) => {
      result[key] = value;
    });
    return result;
  }

  private buildURL(path: string, params?: Record<string, string | number | boolean>): string {
    const base = path.startsWith('http') ? path : `${this.config.baseURL}${path}`;

    if (!params || Object.keys(params).length === 0) {
      return base;
    }

    const searchParams = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      searchParams.append(key, String(value));
    }

    return `${base}?${searchParams.toString()}`;
  }

  private getCacheKey(method: string, url: string, data?: unknown): string {
    const dataHash = data ? JSON.stringify(data) : '';
    return `${method}:${url}:${dataHash}`;
  }

  private generateRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
  }

  private transformError(error: unknown, requestId: string): ApiError {
    if (error instanceof Error) {
      if (error.name === 'AbortError') {
        return {
          message: 'Request timeout',
          code: 'TIMEOUT',
          status: 408,
          requestId,
        };
      }

      return {
        message: error.message,
        code: 'REQUEST_FAILED',
        status: 0,
        requestId,
      };
    }

    return {
      message: 'Unknown error',
      code: 'UNKNOWN',
      status: 0,
      requestId,
    };
  }

  private isRetryable(error: ApiError): boolean {
    const retryableCodes = ['TIMEOUT', 'NETWORK_ERROR'];
    const retryableStatuses = [408, 429, 500, 502, 503, 504];

    return (
      retryableCodes.includes(error.code) ||
      retryableStatuses.includes(error.status)
    );
  }

  // Cache management
  clearCache(): void {
    this.cache.clear();
  }

  invalidateCache(pattern: string): void {
    // Simple pattern matching for cache invalidation
    this.cache.clear(); // Simplified - would need more sophisticated implementation
  }
}

// ============================================================================
// SINGLETON INSTANCE
// ============================================================================

let apiClientInstance: ApiClient | null = null;

export function getApiClient(config?: Partial<ApiClientConfig>): ApiClient {
  if (!apiClientInstance) {
    apiClientInstance = new ApiClient(config);
  }
  return apiClientInstance;
}

export function resetApiClient(): void {
  apiClientInstance = null;
}

// ============================================================================
// SUPABASE API CLIENT
// ============================================================================

export class SupabaseApiClient {
  private supabase: any;
  private cache: CacheManager;

  constructor(supabaseClient: any) {
    this.supabase = supabaseClient;
    this.cache = new CacheManager({
      maxSize: 500,
      defaultTTL: 60000,
    });
  }

  async invokeFunction<T>(
    functionName: string,
    payload?: unknown,
    options?: {
      cache?: boolean;
      cacheTTL?: number;
      retry?: boolean;
      maxRetries?: number;
    }
  ): Promise<T> {
    const startTime = performance.now();
    const cacheKey = `fn:${functionName}:${JSON.stringify(payload)}`;

    // Check cache
    if (options?.cache) {
      const cached = await this.cache.get<T>(cacheKey);
      if (cached) {
        metrics.increment('edge_function_cache_hits');
        return cached;
      }
    }

    const maxRetries = options?.retry ? (options.maxRetries ?? 3) : 0;
    let lastError: Error | undefined;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const { data, error } = await this.supabase.functions.invoke(functionName, {
          body: payload,
        });

        if (error) {
          throw error;
        }

        const duration = performance.now() - startTime;
        metrics.increment('edge_function_calls');
        metrics.recordHistogram('edge_function_duration_ms', duration);

        // Cache result
        if (options?.cache) {
          await this.cache.set(cacheKey, data, options.cacheTTL);
        }

        return data as T;
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));

        if (attempt < maxRetries) {
          const delay = 1000 * Math.pow(2, attempt);
          await new Promise(resolve => setTimeout(resolve, delay));
          metrics.increment('edge_function_retries');
        }
      }
    }

    metrics.increment('edge_function_errors');
    throw lastError;
  }

  clearCache(): void {
    this.cache.clear();
  }
}
