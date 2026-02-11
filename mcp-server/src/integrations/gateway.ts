/**
 * PIVT Integration Gateway
 * Unified API gateway with circuit breaker, retry, rate limiting, and caching
 */

// Crypto available for future use if needed

// Circuit Breaker States
enum CircuitState {
  CLOSED = 'CLOSED',
  OPEN = 'OPEN',
  HALF_OPEN = 'HALF_OPEN'
}

interface CircuitBreakerConfig {
  failureThreshold: number;
  resetTimeout: number;
  halfOpenRequests: number;
}

interface RetryConfig {
  maxRetries: number;
  baseDelay: number;
  maxDelay: number;
  exponentialBase: number;
  retryableErrors: string[];
}

interface RateLimitConfig {
  requests: number;
  windowMs: number;
}

interface CacheConfig {
  ttlMs: number;
  maxSize: number;
}

interface IntegrationConfig {
  name: string;
  baseUrl: string;
  apiKey?: string;
  apiSecret?: string;
  timeout: number;
  circuitBreaker: CircuitBreakerConfig;
  retry: RetryConfig;
  rateLimit: RateLimitConfig;
  cache?: CacheConfig;
}

// Circuit Breaker implementation
class CircuitBreaker {
  private state: CircuitState = CircuitState.CLOSED;
  private failures: number = 0;
  private lastFailure: number = 0;
  private halfOpenAttempts: number = 0;

  constructor(private config: CircuitBreakerConfig) {}

  async execute<T>(fn: () => Promise<T>): Promise<T> {
    if (this.state === CircuitState.OPEN) {
      if (Date.now() - this.lastFailure > this.config.resetTimeout) {
        this.state = CircuitState.HALF_OPEN;
        this.halfOpenAttempts = 0;
      } else {
        throw new Error('Circuit breaker is OPEN');
      }
    }

    try {
      const result = await fn();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }

  private onSuccess(): void {
    this.failures = 0;
    this.state = CircuitState.CLOSED;
  }

  private onFailure(): void {
    this.failures++;
    this.lastFailure = Date.now();

    if (this.state === CircuitState.HALF_OPEN) {
      this.halfOpenAttempts++;
      if (this.halfOpenAttempts >= this.config.halfOpenRequests) {
        this.state = CircuitState.OPEN;
      }
    } else if (this.failures >= this.config.failureThreshold) {
      this.state = CircuitState.OPEN;
    }
  }

  getState(): CircuitState {
    return this.state;
  }
}

// Rate Limiter implementation
class RateLimiter {
  private requests: number[] = [];

  constructor(private config: RateLimitConfig) {}

  async acquire(): Promise<boolean> {
    const now = Date.now();
    this.requests = this.requests.filter(t => now - t < this.config.windowMs);

    if (this.requests.length >= this.config.requests) {
      const oldestRequest = this.requests[0];
      const waitTime = this.config.windowMs - (now - oldestRequest);
      throw new Error(`Rate limit exceeded. Retry after ${waitTime}ms`);
    }

    this.requests.push(now);
    return true;
  }
}

// Cache implementation
class Cache<T> {
  private cache: Map<string, { value: T; expiry: number }> = new Map();

  constructor(private config: CacheConfig) {}

  get(key: string): T | undefined {
    const entry = this.cache.get(key);
    if (!entry) return undefined;
    if (Date.now() > entry.expiry) {
      this.cache.delete(key);
      return undefined;
    }
    return entry.value;
  }

  set(key: string, value: T): void {
    if (this.cache.size >= this.config.maxSize) {
      const firstKey = this.cache.keys().next().value;
      if (firstKey) this.cache.delete(firstKey);
    }
    this.cache.set(key, { value, expiry: Date.now() + this.config.ttlMs });
  }

  clear(): void {
    this.cache.clear();
  }
}

// Main Integration Gateway
export class IntegrationGateway {
  private circuitBreakers: Map<string, CircuitBreaker> = new Map();
  private rateLimiters: Map<string, RateLimiter> = new Map();
  private caches: Map<string, Cache<any>> = new Map();
  private configs: Map<string, IntegrationConfig> = new Map();

  constructor() {
    this.initializeIntegrations();
  }

  private initializeIntegrations(): void {
    // DocuSign
    this.registerIntegration({
      name: 'docusign',
      baseUrl: 'https://na4.docusign.net/restapi/v2.1',
      apiKey: process.env.DOCUSIGN_INTEGRATION_KEY,
      timeout: 30000,
      circuitBreaker: { failureThreshold: 5, resetTimeout: 60000, halfOpenRequests: 3 },
      retry: { maxRetries: 3, baseDelay: 1000, maxDelay: 10000, exponentialBase: 2, retryableErrors: ['ECONNRESET', 'ETIMEDOUT', '503'] },
      rateLimit: { requests: 1000, windowMs: 3600000 },
      cache: { ttlMs: 300000, maxSize: 1000 }
    });

    // Modern Treasury
    this.registerIntegration({
      name: 'modern_treasury',
      baseUrl: 'https://app.moderntreasury.com/api',
      apiKey: process.env.MODERN_TREASURY_API_KEY,
      apiSecret: process.env.MODERN_TREASURY_API_SECRET,
      timeout: 30000,
      circuitBreaker: { failureThreshold: 3, resetTimeout: 30000, halfOpenRequests: 2 },
      retry: { maxRetries: 3, baseDelay: 2000, maxDelay: 15000, exponentialBase: 2, retryableErrors: ['ECONNRESET', 'ETIMEDOUT', '503', '429'] },
      rateLimit: { requests: 100, windowMs: 60000 }
    });

    // SVB Banking
    this.registerIntegration({
      name: 'svb',
      baseUrl: 'https://api.svb.com/v1',
      apiKey: process.env.SVB_API_KEY,
      timeout: 30000,
      circuitBreaker: { failureThreshold: 3, resetTimeout: 60000, halfOpenRequests: 2 },
      retry: { maxRetries: 3, baseDelay: 2000, maxDelay: 20000, exponentialBase: 2, retryableErrors: ['ECONNRESET', 'ETIMEDOUT', '503'] },
      rateLimit: { requests: 50, windowMs: 60000 }
    });

    // Persona KYC
    this.registerIntegration({
      name: 'persona',
      baseUrl: 'https://withpersona.com/api/v1',
      apiKey: process.env.PERSONA_API_KEY,
      timeout: 60000,
      circuitBreaker: { failureThreshold: 5, resetTimeout: 30000, halfOpenRequests: 3 },
      retry: { maxRetries: 3, baseDelay: 1000, maxDelay: 10000, exponentialBase: 2, retryableErrors: ['ECONNRESET', 'ETIMEDOUT', '503'] },
      rateLimit: { requests: 500, windowMs: 60000 },
      cache: { ttlMs: 600000, maxSize: 500 }
    });

    // Middesk Business Verification
    this.registerIntegration({
      name: 'middesk',
      baseUrl: 'https://api.middesk.com/v1',
      apiKey: process.env.MIDDESK_API_KEY,
      timeout: 60000,
      circuitBreaker: { failureThreshold: 5, resetTimeout: 30000, halfOpenRequests: 3 },
      retry: { maxRetries: 3, baseDelay: 1000, maxDelay: 10000, exponentialBase: 2, retryableErrors: ['ECONNRESET', 'ETIMEDOUT', '503'] },
      rateLimit: { requests: 200, windowMs: 60000 },
      cache: { ttlMs: 3600000, maxSize: 200 }
    });

    // OpenAI
    this.registerIntegration({
      name: 'openai',
      baseUrl: 'https://api.openai.com/v1',
      apiKey: process.env.OPENAI_API_KEY,
      timeout: 120000,
      circuitBreaker: { failureThreshold: 5, resetTimeout: 30000, halfOpenRequests: 3 },
      retry: { maxRetries: 3, baseDelay: 1000, maxDelay: 30000, exponentialBase: 2, retryableErrors: ['ECONNRESET', 'ETIMEDOUT', '503', '429'] },
      rateLimit: { requests: 500, windowMs: 60000 }
    });

    // Anthropic Claude
    this.registerIntegration({
      name: 'anthropic',
      baseUrl: 'https://api.anthropic.com/v1',
      apiKey: process.env.ANTHROPIC_API_KEY,
      timeout: 120000,
      circuitBreaker: { failureThreshold: 5, resetTimeout: 30000, halfOpenRequests: 3 },
      retry: { maxRetries: 3, baseDelay: 1000, maxDelay: 30000, exponentialBase: 2, retryableErrors: ['ECONNRESET', 'ETIMEDOUT', '503', '429'] },
      rateLimit: { requests: 500, windowMs: 60000 }
    });

    // Avalara Tax
    this.registerIntegration({
      name: 'avalara',
      baseUrl: 'https://rest.avatax.com/api/v2',
      apiKey: process.env.AVALARA_API_KEY,
      apiSecret: process.env.AVALARA_API_SECRET,
      timeout: 30000,
      circuitBreaker: { failureThreshold: 5, resetTimeout: 30000, halfOpenRequests: 3 },
      retry: { maxRetries: 3, baseDelay: 1000, maxDelay: 10000, exponentialBase: 2, retryableErrors: ['ECONNRESET', 'ETIMEDOUT', '503'] },
      rateLimit: { requests: 300, windowMs: 60000 },
      cache: { ttlMs: 86400000, maxSize: 1000 }
    });

    // PitchBook
    this.registerIntegration({
      name: 'pitchbook',
      baseUrl: 'https://api.pitchbook.com/v1',
      apiKey: process.env.PITCHBOOK_API_KEY,
      timeout: 30000,
      circuitBreaker: { failureThreshold: 5, resetTimeout: 60000, halfOpenRequests: 3 },
      retry: { maxRetries: 3, baseDelay: 1000, maxDelay: 10000, exponentialBase: 2, retryableErrors: ['ECONNRESET', 'ETIMEDOUT', '503'] },
      rateLimit: { requests: 100, windowMs: 60000 },
      cache: { ttlMs: 3600000, maxSize: 500 }
    });

    // Carta
    this.registerIntegration({
      name: 'carta',
      baseUrl: 'https://api.carta.com/v1',
      apiKey: process.env.CARTA_API_KEY,
      timeout: 30000,
      circuitBreaker: { failureThreshold: 5, resetTimeout: 30000, halfOpenRequests: 3 },
      retry: { maxRetries: 3, baseDelay: 1000, maxDelay: 10000, exponentialBase: 2, retryableErrors: ['ECONNRESET', 'ETIMEDOUT', '503'] },
      rateLimit: { requests: 200, windowMs: 60000 },
      cache: { ttlMs: 300000, maxSize: 100 }
    });

    // SendGrid
    this.registerIntegration({
      name: 'sendgrid',
      baseUrl: 'https://api.sendgrid.com/v3',
      apiKey: process.env.SENDGRID_API_KEY,
      timeout: 30000,
      circuitBreaker: { failureThreshold: 5, resetTimeout: 30000, halfOpenRequests: 3 },
      retry: { maxRetries: 3, baseDelay: 1000, maxDelay: 10000, exponentialBase: 2, retryableErrors: ['ECONNRESET', 'ETIMEDOUT', '503'] },
      rateLimit: { requests: 100, windowMs: 1000 }
    });

    // Twilio
    this.registerIntegration({
      name: 'twilio',
      baseUrl: 'https://api.twilio.com/2010-04-01',
      apiKey: process.env.TWILIO_ACCOUNT_SID,
      apiSecret: process.env.TWILIO_AUTH_TOKEN,
      timeout: 30000,
      circuitBreaker: { failureThreshold: 5, resetTimeout: 30000, halfOpenRequests: 3 },
      retry: { maxRetries: 3, baseDelay: 1000, maxDelay: 10000, exponentialBase: 2, retryableErrors: ['ECONNRESET', 'ETIMEDOUT', '503'] },
      rateLimit: { requests: 100, windowMs: 1000 }
    });

    // Plaid
    this.registerIntegration({
      name: 'plaid',
      baseUrl: 'https://production.plaid.com',
      apiKey: process.env.PLAID_CLIENT_ID,
      apiSecret: process.env.PLAID_SECRET,
      timeout: 30000,
      circuitBreaker: { failureThreshold: 5, resetTimeout: 30000, halfOpenRequests: 3 },
      retry: { maxRetries: 3, baseDelay: 1000, maxDelay: 10000, exponentialBase: 2, retryableErrors: ['ECONNRESET', 'ETIMEDOUT', '503'] },
      rateLimit: { requests: 100, windowMs: 60000 }
    });
  }

  private registerIntegration(config: IntegrationConfig): void {
    this.configs.set(config.name, config);
    this.circuitBreakers.set(config.name, new CircuitBreaker(config.circuitBreaker));
    this.rateLimiters.set(config.name, new RateLimiter(config.rateLimit));
    if (config.cache) {
      this.caches.set(config.name, new Cache(config.cache));
    }
  }

  async request<T>(
    integration: string,
    method: string,
    path: string,
    options: {
      body?: any;
      headers?: Record<string, string>;
      cacheKey?: string;
      skipCache?: boolean;
    } = {}
  ): Promise<T> {
    const config = this.configs.get(integration);
    if (!config) throw new Error(`Unknown integration: ${integration}`);

    const circuitBreaker = this.circuitBreakers.get(integration)!;
    const rateLimiter = this.rateLimiters.get(integration)!;
    const cache = this.caches.get(integration);

    // Check cache first
    if (cache && options.cacheKey && !options.skipCache && method === 'GET') {
      const cached = cache.get(options.cacheKey);
      if (cached) return cached as T;
    }

    // Rate limiting
    await rateLimiter.acquire();

    // Execute with circuit breaker and retry
    const result = await circuitBreaker.execute(async () => {
      return this.executeWithRetry<T>(config, method, path, options);
    });

    // Cache result
    if (cache && options.cacheKey && method === 'GET') {
      cache.set(options.cacheKey, result);
    }

    return result;
  }

  private async executeWithRetry<T>(
    config: IntegrationConfig,
    method: string,
    path: string,
    options: { body?: any; headers?: Record<string, string> }
  ): Promise<T> {
    let lastError: Error | null = null;
    let delay = config.retry.baseDelay;

    for (let attempt = 0; attempt <= config.retry.maxRetries; attempt++) {
      try {
        const url = `${config.baseUrl}${path}`;
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          ...this.getAuthHeaders(config),
          ...options.headers
        };

        const response = await fetch(url, {
          method,
          headers,
          body: options.body ? JSON.stringify(options.body) : undefined,
          signal: AbortSignal.timeout(config.timeout)
        });

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`${response.status}: ${errorText}`);
        }

        return await response.json() as T;
      } catch (error: any) {
        lastError = error;
        
        const isRetryable = config.retry.retryableErrors.some(e => 
          error.message?.includes(e) || error.code === e
        );

        if (!isRetryable || attempt === config.retry.maxRetries) {
          throw error;
        }

        await this.sleep(delay);
        delay = Math.min(delay * config.retry.exponentialBase, config.retry.maxDelay);
      }
    }

    throw lastError;
  }

  private getAuthHeaders(config: IntegrationConfig): Record<string, string> {
    const headers: Record<string, string> = {};

    switch (config.name) {
      case 'docusign':
        headers['Authorization'] = `Bearer ${config.apiKey}`;
        break;
      case 'modern_treasury':
      case 'svb':
        const auth = Buffer.from(`${config.apiKey}:${config.apiSecret}`).toString('base64');
        headers['Authorization'] = `Basic ${auth}`;
        break;
      case 'persona':
      case 'middesk':
      case 'pitchbook':
      case 'carta':
        headers['Authorization'] = `Bearer ${config.apiKey}`;
        break;
      case 'openai':
        headers['Authorization'] = `Bearer ${config.apiKey}`;
        break;
      case 'anthropic':
        headers['x-api-key'] = config.apiKey || '';
        headers['anthropic-version'] = '2024-01-01';
        break;
      case 'avalara':
        const avalaraAuth = Buffer.from(`${config.apiKey}:${config.apiSecret}`).toString('base64');
        headers['Authorization'] = `Basic ${avalaraAuth}`;
        break;
      case 'sendgrid':
        headers['Authorization'] = `Bearer ${config.apiKey}`;
        break;
      case 'twilio':
        const twilioAuth = Buffer.from(`${config.apiKey}:${config.apiSecret}`).toString('base64');
        headers['Authorization'] = `Basic ${twilioAuth}`;
        break;
      case 'plaid':
        // Plaid uses body params for auth
        break;
    }

    return headers;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  getStatus(): Record<string, { state: string; rateLimit: string }> {
    const status: Record<string, { state: string; rateLimit: string }> = {};
    
    for (const [name, cb] of this.circuitBreakers) {
      status[name] = {
        state: cb.getState(),
        rateLimit: 'OK'
      };
    }

    return status;
  }
}

// Export singleton
export const gateway = new IntegrationGateway();
