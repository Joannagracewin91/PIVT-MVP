/**
 * Enterprise Caching System
 * 
 * Multi-layer caching with:
 * - Memory cache (L1)
 * - IndexedDB cache (L2)
 * - Cache invalidation strategies
 * - TTL management
 */

import { logger } from '../monitoring/logger';
import { metrics } from '../monitoring/metrics';

// ============================================================================
// TYPES
// ============================================================================

export interface CacheEntry<T> {
  key: string;
  value: T;
  createdAt: number;
  expiresAt: number;
  accessCount: number;
  lastAccess: number;
  size: number;
  tags: string[];
}

export interface CacheConfig {
  maxSize: number;
  defaultTTL: number;
  cleanupInterval: number;
  enableL2: boolean;
  l2DatabaseName: string;
  evictionPolicy: 'lru' | 'lfu' | 'fifo';
}

export interface CacheStats {
  hits: number;
  misses: number;
  hitRate: number;
  size: number;
  entryCount: number;
  evictions: number;
}

// ============================================================================
// DEFAULT CONFIGURATION
// ============================================================================

const DEFAULT_CONFIG: CacheConfig = {
  maxSize: 50 * 1024 * 1024, // 50MB
  defaultTTL: 300000, // 5 minutes
  cleanupInterval: 60000, // 1 minute
  enableL2: true,
  l2DatabaseName: 'pivt_cache',
  evictionPolicy: 'lru',
};

// ============================================================================
// CACHE CLASS
// ============================================================================

class Cache {
  private config: CacheConfig;
  private l1Cache: Map<string, CacheEntry<unknown>> = new Map();
  private stats: CacheStats = {
    hits: 0,
    misses: 0,
    hitRate: 0,
    size: 0,
    entryCount: 0,
    evictions: 0,
  };
  private cleanupTimer: NodeJS.Timeout | null = null;
  private l2DB: IDBDatabase | null = null;

  constructor(config: Partial<CacheConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.startCleanup();
    if (this.config.enableL2) {
      this.initL2Cache();
    }
  }

  // ============================================================================
  // BASIC OPERATIONS
  // ============================================================================

  async get<T>(key: string): Promise<T | null> {
    const l1Entry = this.l1Cache.get(key) as CacheEntry<T> | undefined;
    
    if (l1Entry) {
      if (this.isExpired(l1Entry)) {
        this.delete(key);
        this.recordMiss();
        return null;
      }
      
      l1Entry.accessCount++;
      l1Entry.lastAccess = Date.now();
      this.recordHit();
      return l1Entry.value;
    }

    if (this.config.enableL2) {
      const l2Value = await this.getFromL2<T>(key);
      if (l2Value !== null) {
        await this.set(key, l2Value, { skipL2: true });
        this.recordHit();
        return l2Value;
      }
    }

    this.recordMiss();
    return null;
  }

  async set<T>(
    key: string,
    value: T,
    options: {
      ttl?: number;
      tags?: string[];
      skipL2?: boolean;
    } = {}
  ): Promise<void> {
    const { ttl = this.config.defaultTTL, tags = [], skipL2 = false } = options;
    const size = this.estimateSize(value);

    while (this.stats.size + size > this.config.maxSize) {
      this.evictOne();
    }

    const entry: CacheEntry<T> = {
      key,
      value,
      createdAt: Date.now(),
      expiresAt: Date.now() + ttl,
      accessCount: 1,
      lastAccess: Date.now(),
      size,
      tags,
    };

    this.l1Cache.set(key, entry);
    this.stats.size += size;
    this.stats.entryCount = this.l1Cache.size;

    if (this.config.enableL2 && !skipL2) {
      await this.setToL2(key, entry);
    }
  }

  delete(key: string): boolean {
    const entry = this.l1Cache.get(key);
    if (entry) {
      this.stats.size -= entry.size;
      this.l1Cache.delete(key);
      this.stats.entryCount = this.l1Cache.size;
      
      if (this.config.enableL2) {
        this.deleteFromL2(key);
      }
      
      return true;
    }
    return false;
  }

  has(key: string): boolean {
    const entry = this.l1Cache.get(key);
    if (!entry) return false;
    if (this.isExpired(entry)) {
      this.delete(key);
      return false;
    }
    return true;
  }

  clear(): void {
    this.l1Cache.clear();
    this.stats.size = 0;
    this.stats.entryCount = 0;
    
    if (this.config.enableL2) {
      this.clearL2();
    }
  }

  // ============================================================================
  // BATCH OPERATIONS
  // ============================================================================

  async getMany<T>(keys: string[]): Promise<Map<string, T>> {
    const results = new Map<string, T>();
    
    await Promise.all(
      keys.map(async (key) => {
        const value = await this.get<T>(key);
        if (value !== null) {
          results.set(key, value);
        }
      })
    );

    return results;
  }

  async setMany<T>(
    entries: Array<{ key: string; value: T; ttl?: number; tags?: string[] }>
  ): Promise<void> {
    await Promise.all(
      entries.map(({ key, value, ttl, tags }) =>
        this.set(key, value, { ttl, tags })
      )
    );
  }

  deleteMany(keys: string[]): number {
    let deleted = 0;
    for (const key of keys) {
      if (this.delete(key)) {
        deleted++;
      }
    }
    return deleted;
  }

  // ============================================================================
  // TAG-BASED OPERATIONS
  // ============================================================================

  deleteByTag(tag: string): number {
    let deleted = 0;
    
    for (const [key, entry] of this.l1Cache) {
      if (entry.tags.includes(tag)) {
        this.delete(key);
        deleted++;
      }
    }

    return deleted;
  }

  getByTag<T>(tag: string): Map<string, T> {
    const results = new Map<string, T>();
    
    for (const [key, entry] of this.l1Cache) {
      if (entry.tags.includes(tag) && !this.isExpired(entry)) {
        results.set(key, entry.value as T);
      }
    }

    return results;
  }

  // ============================================================================
  // CACHE-ASIDE PATTERN
  // ============================================================================

  async getOrSet<T>(
    key: string,
    factory: () => Promise<T>,
    options: { ttl?: number; tags?: string[] } = {}
  ): Promise<T> {
    const cached = await this.get<T>(key);
    if (cached !== null) {
      return cached;
    }

    const value = await factory();
    await this.set(key, value, options);
    return value;
  }

  // ============================================================================
  // MEMOIZATION
  // ============================================================================

  memoize<T extends (...args: unknown[]) => Promise<unknown>>(
    fn: T,
    options: {
      keyGenerator?: (...args: Parameters<T>) => string;
      ttl?: number;
      tags?: string[];
    } = {}
  ): T {
    const {
      keyGenerator = (...args) => JSON.stringify(args),
      ttl,
      tags,
    } = options;

    return (async (...args: Parameters<T>) => {
      const key = `memo:${fn.name}:${keyGenerator(...args)}`;
      return this.getOrSet(key, () => fn(...args) as Promise<unknown>, { ttl, tags });
    }) as T;
  }

  // ============================================================================
  // STATS
  // ============================================================================

  getStats(): CacheStats {
    return {
      ...this.stats,
      hitRate: this.stats.hits + this.stats.misses > 0
        ? this.stats.hits / (this.stats.hits + this.stats.misses)
        : 0,
    };
  }

  resetStats(): void {
    this.stats.hits = 0;
    this.stats.misses = 0;
    this.stats.evictions = 0;
  }

  // ============================================================================
  // PRIVATE METHODS
  // ============================================================================

  private isExpired(entry: CacheEntry<unknown>): boolean {
    return Date.now() > entry.expiresAt;
  }

  private estimateSize(value: unknown): number {
    try {
      return JSON.stringify(value).length * 2;
    } catch {
      return 1024;
    }
  }

  private evictOne(): void {
    let keyToEvict: string | null = null;

    switch (this.config.evictionPolicy) {
      case 'lru':
        keyToEvict = this.findLRU();
        break;
      case 'lfu':
        keyToEvict = this.findLFU();
        break;
      case 'fifo':
        keyToEvict = this.findFIFO();
        break;
    }

    if (keyToEvict) {
      this.delete(keyToEvict);
      this.stats.evictions++;
    }
  }

  private findLRU(): string | null {
    let oldest: { key: string; time: number } | null = null;
    
    for (const [key, entry] of this.l1Cache) {
      if (!oldest || entry.lastAccess < oldest.time) {
        oldest = { key, time: entry.lastAccess };
      }
    }

    return oldest?.key || null;
  }

  private findLFU(): string | null {
    let leastUsed: { key: string; count: number } | null = null;
    
    for (const [key, entry] of this.l1Cache) {
      if (!leastUsed || entry.accessCount < leastUsed.count) {
        leastUsed = { key, count: entry.accessCount };
      }
    }

    return leastUsed?.key || null;
  }

  private findFIFO(): string | null {
    let oldest: { key: string; time: number } | null = null;
    
    for (const [key, entry] of this.l1Cache) {
      if (!oldest || entry.createdAt < oldest.time) {
        oldest = { key, time: entry.createdAt };
      }
    }

    return oldest?.key || null;
  }

  private recordHit(): void {
    this.stats.hits++;
    metrics.increment('cache_hits_total');
  }

  private recordMiss(): void {
    this.stats.misses++;
    metrics.increment('cache_misses_total');
  }

  private startCleanup(): void {
    this.cleanupTimer = setInterval(() => {
      for (const [key, entry] of this.l1Cache) {
        if (this.isExpired(entry)) {
          this.delete(key);
        }
      }
    }, this.config.cleanupInterval);
  }

  // ============================================================================
  // L2 CACHE (INDEXEDDB)
  // ============================================================================

  private async initL2Cache(): Promise<void> {
    if (typeof indexedDB === 'undefined') {
      this.config.enableL2 = false;
      return;
    }

    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.config.l2DatabaseName, 1);

      request.onerror = () => {
        logger.warn('Failed to open L2 cache database');
        this.config.enableL2 = false;
        resolve();
      };

      request.onsuccess = () => {
        this.l2DB = request.result;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains('cache')) {
          db.createObjectStore('cache', { keyPath: 'key' });
        }
      };
    });
  }

  private async getFromL2<T>(key: string): Promise<T | null> {
    if (!this.l2DB) return null;

    return new Promise((resolve) => {
      const transaction = this.l2DB!.transaction(['cache'], 'readonly');
      const store = transaction.objectStore('cache');
      const request = store.get(key);

      request.onsuccess = () => {
        const entry = request.result as CacheEntry<T> | undefined;
        if (entry && !this.isExpired(entry)) {
          resolve(entry.value);
        } else {
          resolve(null);
        }
      };

      request.onerror = () => resolve(null);
    });
  }

  private async setToL2<T>(key: string, entry: CacheEntry<T>): Promise<void> {
    if (!this.l2DB) return;

    return new Promise((resolve) => {
      const transaction = this.l2DB!.transaction(['cache'], 'readwrite');
      const store = transaction.objectStore('cache');
      store.put(entry);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => resolve();
    });
  }

  private async deleteFromL2(key: string): Promise<void> {
    if (!this.l2DB) return;

    return new Promise((resolve) => {
      const transaction = this.l2DB!.transaction(['cache'], 'readwrite');
      const store = transaction.objectStore('cache');
      store.delete(key);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => resolve();
    });
  }

  private async clearL2(): Promise<void> {
    if (!this.l2DB) return;

    return new Promise((resolve) => {
      const transaction = this.l2DB!.transaction(['cache'], 'readwrite');
      const store = transaction.objectStore('cache');
      store.clear();
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => resolve();
    });
  }
}

// ============================================================================
// SINGLETON INSTANCES
// ============================================================================

export const cache = new Cache();

export const queryCache = new Cache({
  maxSize: 20 * 1024 * 1024,
  defaultTTL: 60000,
  evictionPolicy: 'lru',
});

export const documentCache = new Cache({
  maxSize: 100 * 1024 * 1024,
  defaultTTL: 3600000,
  evictionPolicy: 'lfu',
});

// ============================================================================
// REACT HOOK
// ============================================================================

import { useState, useEffect, useCallback } from 'react';

export function useCache<T>(
  key: string,
  fetcher: () => Promise<T>,
  options: { ttl?: number; tags?: string[]; enabled?: boolean } = {}
) {
  const { ttl, tags, enabled = true } = options;
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const refresh = useCallback(async () => {
    if (!enabled) return;
    
    setIsLoading(true);
    setError(null);

    try {
      const cached = await cache.get<T>(key);
      if (cached !== null) {
        setData(cached);
        setIsLoading(false);
        return;
      }

      const freshData = await fetcher();
      await cache.set(key, freshData, { ttl, tags });
      setData(freshData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch'));
    } finally {
      setIsLoading(false);
    }
  }, [key, fetcher, ttl, tags, enabled]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const invalidate = useCallback(() => {
    cache.delete(key);
    refresh();
  }, [key, refresh]);

  return { data, isLoading, error, refresh, invalidate };
}
