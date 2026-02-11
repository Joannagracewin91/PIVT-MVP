/**
 * Enterprise Rate Limiting Module
 * 
 * Client-side rate limiting with:
 * - Token bucket algorithm
 * - Per-endpoint limits
 * - User-based quotas
 * - Graceful degradation
 */

import { logSecurityEvent } from './audit';

// ============================================================================
// TYPES
// ============================================================================

export interface RateLimitConfig {
  endpoint: string;
  maxRequests: number;
  windowMs: number;
  burstLimit?: number;
  skipSuccessfulRequests?: boolean;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: Date;
  retryAfter?: number;
}

export interface RateLimitBucket {
  tokens: number;
  lastRefill: number;
  requests: number[];
}

// ============================================================================
// CONSTANTS
// ============================================================================

const DEFAULT_LIMITS: Record<string, RateLimitConfig> = {
  // Authentication endpoints
  'auth/login': { endpoint: 'auth/login', maxRequests: 5, windowMs: 60000 },
  'auth/register': { endpoint: 'auth/register', maxRequests: 3, windowMs: 300000 },
  'auth/reset-password': { endpoint: 'auth/reset-password', maxRequests: 3, windowMs: 300000 },
  
  // API endpoints
  'api/deals': { endpoint: 'api/deals', maxRequests: 100, windowMs: 60000, burstLimit: 20 },
  'api/stakeholders': { endpoint: 'api/stakeholders', maxRequests: 200, windowMs: 60000, burstLimit: 50 },
  'api/payments': { endpoint: 'api/payments', maxRequests: 50, windowMs: 60000, burstLimit: 10 },
  'api/documents': { endpoint: 'api/documents', maxRequests: 100, windowMs: 60000, burstLimit: 20 },
  'api/waterfall': { endpoint: 'api/waterfall', maxRequests: 30, windowMs: 60000, burstLimit: 5 },
  
  // Export endpoints
  'api/export': { endpoint: 'api/export', maxRequests: 10, windowMs: 300000 },
  
  // AI/Processing endpoints
  'api/ai': { endpoint: 'api/ai', maxRequests: 20, windowMs: 60000, burstLimit: 5 },
  'api/ocr': { endpoint: 'api/ocr', maxRequests: 30, windowMs: 60000, burstLimit: 10 },
  
  // Default for unspecified endpoints
  'default': { endpoint: 'default', maxRequests: 100, windowMs: 60000, burstLimit: 20 },
};

// ============================================================================
// RATE LIMITER STATE
// ============================================================================

const buckets: Map<string, RateLimitBucket> = new Map();
const userQuotas: Map<string, { used: number; resetAt: number }> = new Map();

// Daily quota per user (can be customized per plan)
const DAILY_QUOTA = 10000;

// ============================================================================
// RATE LIMITING FUNCTIONS
// ============================================================================

/**
 * Check if a request is allowed under rate limits
 */
export function checkRateLimit(
  endpoint: string,
  userId?: string
): RateLimitResult {
  const config = getConfigForEndpoint(endpoint);
  const bucketKey = userId ? `${endpoint}:${userId}` : endpoint;
  
  // Get or create bucket
  let bucket = buckets.get(bucketKey);
  if (!bucket) {
    bucket = {
      tokens: config.maxRequests,
      lastRefill: Date.now(),
      requests: [],
    };
    buckets.set(bucketKey, bucket);
  }

  // Refill tokens based on time passed
  const now = Date.now();
  const timePassed = now - bucket.lastRefill;
  const refillAmount = Math.floor(timePassed / config.windowMs) * config.maxRequests;
  
  if (refillAmount > 0) {
    bucket.tokens = Math.min(config.maxRequests, bucket.tokens + refillAmount);
    bucket.lastRefill = now;
    // Clean up old requests
    bucket.requests = bucket.requests.filter(t => t > now - config.windowMs);
  }

  // Check burst limit
  if (config.burstLimit) {
    const recentRequests = bucket.requests.filter(t => t > now - 1000).length;
    if (recentRequests >= config.burstLimit) {
      return {
        allowed: false,
        remaining: 0,
        resetAt: new Date(now + 1000),
        retryAfter: 1000,
      };
    }
  }

  // Check if request is allowed
  if (bucket.tokens <= 0) {
    const resetAt = new Date(bucket.lastRefill + config.windowMs);
    const retryAfter = resetAt.getTime() - now;

    // Log rate limit exceeded
    logSecurityEvent('SECURITY_RATE_LIMIT_EXCEEDED', `Rate limit exceeded for ${endpoint}`, {
      endpoint,
      userId,
      remaining: 0,
      resetAt: resetAt.toISOString(),
    });

    return {
      allowed: false,
      remaining: 0,
      resetAt,
      retryAfter,
    };
  }

  // Check user daily quota
  if (userId) {
    const quotaResult = checkUserQuota(userId);
    if (!quotaResult.allowed) {
      return quotaResult;
    }
  }

  // Consume token
  bucket.tokens--;
  bucket.requests.push(now);

  // Update user quota
  if (userId) {
    consumeUserQuota(userId);
  }

  return {
    allowed: true,
    remaining: bucket.tokens,
    resetAt: new Date(bucket.lastRefill + config.windowMs),
  };
}

/**
 * Check user's daily quota
 */
function checkUserQuota(userId: string): RateLimitResult {
  const now = Date.now();
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const resetAt = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000);

  let quota = userQuotas.get(userId);
  
  // Reset quota if it's a new day
  if (!quota || quota.resetAt < now) {
    quota = { used: 0, resetAt: resetAt.getTime() };
    userQuotas.set(userId, quota);
  }

  if (quota.used >= DAILY_QUOTA) {
    return {
      allowed: false,
      remaining: 0,
      resetAt,
      retryAfter: resetAt.getTime() - now,
    };
  }

  return {
    allowed: true,
    remaining: DAILY_QUOTA - quota.used,
    resetAt,
  };
}

/**
 * Consume one unit from user's quota
 */
function consumeUserQuota(userId: string): void {
  const quota = userQuotas.get(userId);
  if (quota) {
    quota.used++;
  }
}

/**
 * Get rate limit configuration for an endpoint
 */
function getConfigForEndpoint(endpoint: string): RateLimitConfig {
  // Try exact match first
  if (DEFAULT_LIMITS[endpoint]) {
    return DEFAULT_LIMITS[endpoint];
  }

  // Try prefix match
  for (const [key, config] of Object.entries(DEFAULT_LIMITS)) {
    if (endpoint.startsWith(key)) {
      return config;
    }
  }

  // Return default
  return DEFAULT_LIMITS['default'];
}

/**
 * Get current rate limit status for an endpoint
 */
export function getRateLimitStatus(
  endpoint: string,
  userId?: string
): {
  remaining: number;
  total: number;
  resetAt: Date;
  quotaRemaining?: number;
  quotaTotal?: number;
} {
  const config = getConfigForEndpoint(endpoint);
  const bucketKey = userId ? `${endpoint}:${userId}` : endpoint;
  const bucket = buckets.get(bucketKey);

  const now = Date.now();
  let remaining = config.maxRequests;
  let resetAt = new Date(now + config.windowMs);

  if (bucket) {
    remaining = bucket.tokens;
    resetAt = new Date(bucket.lastRefill + config.windowMs);
  }

  const result: ReturnType<typeof getRateLimitStatus> = {
    remaining,
    total: config.maxRequests,
    resetAt,
  };

  if (userId) {
    const quota = userQuotas.get(userId);
    result.quotaRemaining = quota ? DAILY_QUOTA - quota.used : DAILY_QUOTA;
    result.quotaTotal = DAILY_QUOTA;
  }

  return result;
}

/**
 * Reset rate limit for an endpoint (admin function)
 */
export function resetRateLimit(endpoint: string, userId?: string): void {
  const bucketKey = userId ? `${endpoint}:${userId}` : endpoint;
  buckets.delete(bucketKey);
}

/**
 * Reset all rate limits (admin function)
 */
export function resetAllRateLimits(): void {
  buckets.clear();
  userQuotas.clear();
}

// ============================================================================
// RATE LIMITED FETCH WRAPPER
// ============================================================================

/**
 * Wrapper for fetch that respects rate limits
 */
export async function rateLimitedFetch(
  url: string,
  options?: RequestInit & { userId?: string }
): Promise<Response> {
  // Extract endpoint from URL
  const endpoint = new URL(url, window.location.origin).pathname;
  
  // Check rate limit
  const result = checkRateLimit(endpoint, options?.userId);
  
  if (!result.allowed) {
    // Return a rate limit response
    return new Response(
      JSON.stringify({
        error: 'Rate limit exceeded',
        retryAfter: result.retryAfter,
        resetAt: result.resetAt.toISOString(),
      }),
      {
        status: 429,
        headers: {
          'Content-Type': 'application/json',
          'Retry-After': String(Math.ceil((result.retryAfter || 0) / 1000)),
          'X-RateLimit-Remaining': '0',
          'X-RateLimit-Reset': result.resetAt.toISOString(),
        },
      }
    );
  }

  // Add rate limit headers to request
  const headers = new Headers(options?.headers);
  headers.set('X-RateLimit-Remaining', String(result.remaining));

  // Make the actual request
  const response = await fetch(url, { ...options, headers });

  return response;
}

// ============================================================================
// REACT HOOK
// ============================================================================

/**
 * Hook to check rate limit status
 */
export function useRateLimitStatus(endpoint: string, userId?: string) {
  // This would be implemented as a React hook with state
  // For now, return a placeholder
  return {
    remaining: 100,
    total: 100,
    resetAt: new Date(Date.now() + 60000),
    isLimited: false,
  };
}

// ============================================================================
// CLEANUP
// ============================================================================

// Periodically clean up old buckets
setInterval(() => {
  const now = Date.now();
  const maxAge = 24 * 60 * 60 * 1000; // 24 hours

  for (const [key, bucket] of buckets.entries()) {
    if (now - bucket.lastRefill > maxAge) {
      buckets.delete(key);
    }
  }
}, 60 * 60 * 1000); // Every hour
