/**
 * Enterprise Data Prefetching System
 * 
 * Intelligent prefetching with:
 * - Predictive prefetching
 * - Priority queuing
 * - Network-aware loading
 * - Background data sync
 */

import { cache } from './cache';
import { logger } from '../monitoring/logger';
import { metrics } from '../monitoring/metrics';

// ============================================================================
// TYPES
// ============================================================================

export type PrefetchPriority = 'high' | 'medium' | 'low';

export interface PrefetchTask {
  id: string;
  key: string;
  fetcher: () => Promise<unknown>;
  priority: PrefetchPriority;
  ttl?: number;
  tags?: string[];
  createdAt: number;
  status: 'pending' | 'loading' | 'completed' | 'failed';
  error?: Error;
}

export interface PrefetchConfig {
  maxConcurrent: number;
  idleTimeout: number;
  networkAware: boolean;
  saveData: boolean;
  minBandwidth: number;
}

export interface PrefetchStats {
  totalTasks: number;
  completedTasks: number;
  failedTasks: number;
  pendingTasks: number;
  avgLoadTime: number;
}

// ============================================================================
// DEFAULT CONFIGURATION
// ============================================================================

const DEFAULT_CONFIG: PrefetchConfig = {
  maxConcurrent: 3,
  idleTimeout: 2000,
  networkAware: true,
  saveData: false,
  minBandwidth: 1,
};

// ============================================================================
// PREFETCH MANAGER CLASS
// ============================================================================

class PrefetchManager {
  private config: PrefetchConfig;
  private queue: PrefetchTask[] = [];
  private activeTasks: Map<string, PrefetchTask> = new Map();
  private completedTasks: Map<string, PrefetchTask> = new Map();
  private idleCallback: number | null = null;
  private loadTimes: number[] = [];

  constructor(config: Partial<PrefetchConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  // ============================================================================
  // CONFIGURATION
  // ============================================================================

  setConfig(config: Partial<PrefetchConfig>): void {
    this.config = { ...this.config, ...config };
  }

  // ============================================================================
  // PREFETCH OPERATIONS
  // ============================================================================

  prefetch<T>(
    key: string,
    fetcher: () => Promise<T>,
    options: {
      priority?: PrefetchPriority;
      ttl?: number;
      tags?: string[];
    } = {}
  ): void {
    const { priority = 'medium', ttl, tags } = options;

    if (this.hasTask(key)) return;

    const task: PrefetchTask = {
      id: `prefetch_${Date.now()}_${Math.random().toString(36).slice(2)}`,
      key,
      fetcher,
      priority,
      ttl,
      tags,
      createdAt: Date.now(),
      status: 'pending',
    };

    this.addToQueue(task);
    this.scheduleProcessing();
  }

  prefetchMany<T>(
    tasks: Array<{
      key: string;
      fetcher: () => Promise<T>;
      priority?: PrefetchPriority;
      ttl?: number;
      tags?: string[];
    }>
  ): void {
    for (const task of tasks) {
      this.prefetch(task.key, task.fetcher, {
        priority: task.priority,
        ttl: task.ttl,
        tags: task.tags,
      });
    }
  }

  cancel(key: string): boolean {
    const index = this.queue.findIndex(t => t.key === key);
    if (index !== -1) {
      this.queue.splice(index, 1);
      return true;
    }
    return false;
  }

  cancelAll(): void {
    this.queue = [];
    if (this.idleCallback !== null) {
      cancelIdleCallback(this.idleCallback);
      this.idleCallback = null;
    }
  }

  // ============================================================================
  // PREDICTIVE PREFETCHING
  // ============================================================================

  prefetchForRoute(route: string): void {
    const predictions = this.predictDataNeeds(route);
    this.prefetchMany(predictions);
  }

  private predictDataNeeds(route: string): Array<{
    key: string;
    fetcher: () => Promise<unknown>;
    priority: PrefetchPriority;
  }> {
    const predictions: Array<{
      key: string;
      fetcher: () => Promise<unknown>;
      priority: PrefetchPriority;
    }> = [];

    if (route.includes('/deals')) {
      predictions.push({
        key: 'deals_list',
        fetcher: () => this.fetchDeals(),
        priority: 'high',
      });
    }

    if (route.includes('/stakeholders')) {
      predictions.push({
        key: 'stakeholders_list',
        fetcher: () => this.fetchStakeholders(),
        priority: 'high',
      });
    }

    if (route.includes('/waterfall')) {
      predictions.push({
        key: 'waterfall_templates',
        fetcher: () => this.fetchWaterfallTemplates(),
        priority: 'medium',
      });
    }

    return predictions;
  }

  private async fetchDeals(): Promise<unknown> {
    const { supabase } = await import('@/lib/supabase');
    const { data } = await supabase.from('deals').select('*').limit(50);
    return data;
  }

  private async fetchStakeholders(): Promise<unknown> {
    const { supabase } = await import('@/lib/supabase');
    const { data } = await supabase.from('stakeholders').select('*').limit(100);
    return data;
  }

  private async fetchWaterfallTemplates(): Promise<unknown> {
    const { supabase } = await import('@/lib/supabase');
    const { data } = await supabase.from('waterfall_templates').select('*');
    return data;
  }

  // ============================================================================
  // QUEUE MANAGEMENT
  // ============================================================================

  private addToQueue(task: PrefetchTask): void {
    const priorityOrder: Record<PrefetchPriority, number> = {
      high: 0,
      medium: 1,
      low: 2,
    };

    let insertIndex = this.queue.length;
    for (let i = 0; i < this.queue.length; i++) {
      if (priorityOrder[task.priority] < priorityOrder[this.queue[i].priority]) {
        insertIndex = i;
        break;
      }
    }

    this.queue.splice(insertIndex, 0, task);
  }

  private hasTask(key: string): boolean {
    return (
      this.queue.some(t => t.key === key) ||
      this.activeTasks.has(key) ||
      this.completedTasks.has(key)
    );
  }

  // ============================================================================
  // PROCESSING
  // ============================================================================

  private scheduleProcessing(): void {
    if (this.idleCallback !== null) return;

    if (typeof requestIdleCallback !== 'undefined') {
      this.idleCallback = requestIdleCallback(
        () => this.processQueue(),
        { timeout: this.config.idleTimeout }
      );
    } else {
      setTimeout(() => this.processQueue(), 0);
    }
  }

  private async processQueue(): Promise<void> {
    this.idleCallback = null;

    if (!this.shouldPrefetch()) {
      logger.debug('Prefetch skipped due to network conditions');
      return;
    }

    while (
      this.queue.length > 0 &&
      this.activeTasks.size < this.config.maxConcurrent
    ) {
      const task = this.queue.shift();
      if (task) {
        this.executeTask(task);
      }
    }

    if (this.queue.length > 0) {
      this.scheduleProcessing();
    }
  }

  private async executeTask(task: PrefetchTask): Promise<void> {
    task.status = 'loading';
    this.activeTasks.set(task.key, task);

    const startTime = performance.now();

    try {
      const data = await task.fetcher();
      const loadTime = performance.now() - startTime;

      await cache.set(task.key, data, {
        ttl: task.ttl,
        tags: task.tags,
      });

      task.status = 'completed';
      this.loadTimes.push(loadTime);
      
      if (this.loadTimes.length > 100) {
        this.loadTimes.shift();
      }

      metrics.recordHistogram('prefetch_load_time_ms', loadTime);
      metrics.increment('prefetch_completed_total');
      
      logger.debug('Prefetch completed', { key: task.key, loadTime });
    } catch (error) {
      task.status = 'failed';
      task.error = error instanceof Error ? error : new Error('Unknown error');
      
      metrics.increment('prefetch_failed_total');
      logger.warn('Prefetch failed', { key: task.key, error });
    } finally {
      this.activeTasks.delete(task.key);
      this.completedTasks.set(task.key, task);

      if (this.completedTasks.size > 1000) {
        const oldest = this.completedTasks.keys().next().value;
        if (oldest) this.completedTasks.delete(oldest);
      }
    }
  }

  // ============================================================================
  // NETWORK AWARENESS
  // ============================================================================

  private shouldPrefetch(): boolean {
    if (!this.config.networkAware) return true;

    if (typeof navigator !== 'undefined') {
      const connection = (navigator as any).connection;
      
      if (connection) {
        if (connection.saveData && !this.config.saveData) {
          return false;
        }

        if (connection.effectiveType === '2g' || connection.effectiveType === 'slow-2g') {
          return false;
        }

        if (connection.downlink && connection.downlink < this.config.minBandwidth) {
          return false;
        }
      }
    }

    return true;
  }

  // ============================================================================
  // STATS
  // ============================================================================

  getStats(): PrefetchStats {
    const avgLoadTime = this.loadTimes.length > 0
      ? this.loadTimes.reduce((a, b) => a + b, 0) / this.loadTimes.length
      : 0;

    return {
      totalTasks: this.completedTasks.size + this.activeTasks.size + this.queue.length,
      completedTasks: Array.from(this.completedTasks.values()).filter(t => t.status === 'completed').length,
      failedTasks: Array.from(this.completedTasks.values()).filter(t => t.status === 'failed').length,
      pendingTasks: this.queue.length + this.activeTasks.size,
      avgLoadTime,
    };
  }
}

// ============================================================================
// SINGLETON INSTANCE
// ============================================================================

export const prefetchManager = new PrefetchManager();

// ============================================================================
// CONVENIENCE FUNCTIONS
// ============================================================================

export function prefetch<T>(
  key: string,
  fetcher: () => Promise<T>,
  options?: { priority?: PrefetchPriority; ttl?: number; tags?: string[] }
): void {
  prefetchManager.prefetch(key, fetcher, options);
}

export function prefetchRoute(route: string): void {
  prefetchManager.prefetchForRoute(route);
}

// ============================================================================
// REACT HOOKS
// ============================================================================

import { useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';

export function usePrefetch() {
  const location = useLocation();

  useEffect(() => {
    prefetchManager.prefetchForRoute(location.pathname);
  }, [location.pathname]);

  const prefetchData = useCallback(<T>(
    key: string,
    fetcher: () => Promise<T>,
    options?: { priority?: PrefetchPriority; ttl?: number }
  ) => {
    prefetchManager.prefetch(key, fetcher, options);
  }, []);

  return { prefetchData };
}

export function usePrefetchOnHover<T>(
  key: string,
  fetcher: () => Promise<T>,
  options?: { priority?: PrefetchPriority; ttl?: number }
) {
  const prefetched = { current: false };

  const onMouseEnter = useCallback(() => {
    if (!prefetched.current) {
      prefetched.current = true;
      prefetchManager.prefetch(key, fetcher, options);
    }
  }, [key, fetcher, options]);

  return { onMouseEnter };
}

// ============================================================================
// LINK PREFETCHING
// ============================================================================

export function PrefetchLink({
  to,
  children,
  prefetchData,
  ...props
}: {
  to: string;
  children: React.ReactNode;
  prefetchData?: Array<{ key: string; fetcher: () => Promise<unknown> }>;
} & React.AnchorHTMLAttributes<HTMLAnchorElement>): JSX.Element {
  const handleMouseEnter = () => {
    prefetchManager.prefetchForRoute(to);
    
    if (prefetchData) {
      prefetchManager.prefetchMany(prefetchData);
    }
  };

  return (
    <a href={to} onMouseEnter={handleMouseEnter} {...props}>
      {children}
    </a>
  );
}
