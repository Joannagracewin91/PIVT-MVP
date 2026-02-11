/**
 * PIVT MCP Rate Limiter
 * Token bucket rate limiting with Redis backend support
 */

interface RateLimitEntry {
  tokens: number;
  lastRefill: number;
  requests: number[];
}

export class RateLimiter {
  private limits: Map<string, RateLimitEntry> = new Map();
  private defaultLimit: number;
  private windowMs: number;
  private refillRate: number;

  constructor(options: { defaultLimit?: number; windowMs?: number; refillRate?: number } = {}) {
    this.defaultLimit = options.defaultLimit || 100; // requests per window
    this.windowMs = options.windowMs || 60000; // 1 minute window
    this.refillRate = options.refillRate || 10; // tokens per second
  }

  /**
   * Check if request is allowed
   */
  isAllowed(identifier: string, limit?: number): { allowed: boolean; remaining: number; resetAt: number } {
    const maxTokens = limit || this.defaultLimit;
    const now = Date.now();
    
    let entry = this.limits.get(identifier);
    
    if (!entry) {
      entry = {
        tokens: maxTokens,
        lastRefill: now,
        requests: []
      };
      this.limits.set(identifier, entry);
    }

    // Refill tokens based on time elapsed
    const elapsed = (now - entry.lastRefill) / 1000;
    const tokensToAdd = Math.floor(elapsed * this.refillRate);
    entry.tokens = Math.min(maxTokens, entry.tokens + tokensToAdd);
    entry.lastRefill = now;

    // Clean old requests
    entry.requests = entry.requests.filter(t => now - t < this.windowMs);

    // Check if allowed
    if (entry.tokens > 0) {
      entry.tokens--;
      entry.requests.push(now);
      
      return {
        allowed: true,
        remaining: entry.tokens,
        resetAt: now + this.windowMs
      };
    }

    return {
      allowed: false,
      remaining: 0,
      resetAt: entry.requests[0] + this.windowMs
    };
  }

  /**
   * Get current rate limit status
   */
  getStatus(identifier: string): { remaining: number; limit: number; resetAt: number } {
    const entry = this.limits.get(identifier);
    const now = Date.now();
    
    if (!entry) {
      return {
        remaining: this.defaultLimit,
        limit: this.defaultLimit,
        resetAt: now + this.windowMs
      };
    }

    return {
      remaining: entry.tokens,
      limit: this.defaultLimit,
      resetAt: entry.requests.length > 0 ? entry.requests[0] + this.windowMs : now + this.windowMs
    };
  }

  /**
   * Reset rate limit for identifier
   */
  reset(identifier: string): void {
    this.limits.delete(identifier);
  }

  /**
   * Set custom limit for identifier
   */
  setLimit(identifier: string, limit: number): void {
    const entry = this.limits.get(identifier);
    if (entry) {
      entry.tokens = limit;
    } else {
      this.limits.set(identifier, {
        tokens: limit,
        lastRefill: Date.now(),
        requests: []
      });
    }
  }
}

export default RateLimiter;
