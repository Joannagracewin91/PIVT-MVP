/**
 * Enterprise Connection Pool Management
 * 
 * Connection pooling utilities for:
 * - Connection lifecycle management
 * - Health monitoring
 * - Load balancing
 * - Failover handling
 */

import { metrics } from '../monitoring/metrics';
import { logger } from '../monitoring/logger';

// ============================================================================
// TYPES
// ============================================================================

export interface ConnectionConfig {
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
  ssl?: boolean;
  connectionTimeout?: number;
  idleTimeout?: number;
  maxRetries?: number;
}

export interface PoolConfig {
  minConnections: number;
  maxConnections: number;
  acquireTimeout: number;
  idleTimeout: number;
  reapInterval: number;
  healthCheckInterval: number;
}

export interface Connection {
  id: string;
  createdAt: Date;
  lastUsedAt: Date;
  isHealthy: boolean;
  inUse: boolean;
  useCount: number;
}

export interface PoolStats {
  totalConnections: number;
  availableConnections: number;
  inUseConnections: number;
  waitingRequests: number;
  healthyConnections: number;
  unhealthyConnections: number;
}

// ============================================================================
// CONNECTION POOL
// ============================================================================

export class ConnectionPool {
  private config: PoolConfig;
  private connections: Map<string, Connection> = new Map();
  private available: string[] = [];
  private waiting: Array<{
    resolve: (connectionId: string) => void;
    reject: (error: Error) => void;
    timeout: NodeJS.Timeout;
  }> = [];
  private healthCheckInterval?: NodeJS.Timeout;
  private reapInterval?: NodeJS.Timeout;
  private isShuttingDown = false;

  constructor(config: Partial<PoolConfig> = {}) {
    this.config = {
      minConnections: config.minConnections ?? 2,
      maxConnections: config.maxConnections ?? 10,
      acquireTimeout: config.acquireTimeout ?? 30000,
      idleTimeout: config.idleTimeout ?? 60000,
      reapInterval: config.reapInterval ?? 30000,
      healthCheckInterval: config.healthCheckInterval ?? 60000,
    };
  }

  async initialize(): Promise<void> {
    logger.info('Initializing connection pool', {
      minConnections: this.config.minConnections,
      maxConnections: this.config.maxConnections,
    });

    // Create minimum connections
    for (let i = 0; i < this.config.minConnections; i++) {
      await this.createConnection();
    }

    // Start health check interval
    this.healthCheckInterval = setInterval(
      () => this.performHealthCheck(),
      this.config.healthCheckInterval
    );

    // Start reap interval for idle connections
    this.reapInterval = setInterval(
      () => this.reapIdleConnections(),
      this.config.reapInterval
    );

    logger.info('Connection pool initialized', {
      connections: this.connections.size,
    });
  }

  async acquire(): Promise<string> {
    if (this.isShuttingDown) {
      throw new Error('Connection pool is shutting down');
    }

    // Try to get an available connection
    while (this.available.length > 0) {
      const connectionId = this.available.pop()!;
      const connection = this.connections.get(connectionId);

      if (connection && connection.isHealthy) {
        connection.inUse = true;
        connection.lastUsedAt = new Date();
        connection.useCount++;

        metrics.setGauge('pool_in_use', this.getInUseCount());
        metrics.setGauge('pool_available', this.available.length);

        return connectionId;
      }

      // Remove unhealthy connection
      if (connection) {
        this.connections.delete(connectionId);
      }
    }

    // Try to create a new connection if under max
    if (this.connections.size < this.config.maxConnections) {
      const connectionId = await this.createConnection();
      const connection = this.connections.get(connectionId)!;
      connection.inUse = true;
      connection.lastUsedAt = new Date();
      connection.useCount++;

      metrics.setGauge('pool_in_use', this.getInUseCount());

      return connectionId;
    }

    // Wait for a connection to become available
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        const index = this.waiting.findIndex(w => w.resolve === resolve);
        if (index !== -1) {
          this.waiting.splice(index, 1);
        }
        metrics.increment('pool_acquire_timeouts');
        reject(new Error('Connection acquire timeout'));
      }, this.config.acquireTimeout);

      this.waiting.push({ resolve, reject, timeout });
      metrics.setGauge('pool_waiting', this.waiting.length);
    });
  }

  release(connectionId: string): void {
    const connection = this.connections.get(connectionId);

    if (!connection) {
      logger.warn('Attempted to release unknown connection', { connectionId });
      return;
    }

    connection.inUse = false;
    connection.lastUsedAt = new Date();

    // Check if there are waiting requests
    if (this.waiting.length > 0) {
      const waiter = this.waiting.shift()!;
      clearTimeout(waiter.timeout);

      connection.inUse = true;
      connection.useCount++;

      metrics.setGauge('pool_waiting', this.waiting.length);
      waiter.resolve(connectionId);
      return;
    }

    // Return to available pool
    this.available.push(connectionId);

    metrics.setGauge('pool_in_use', this.getInUseCount());
    metrics.setGauge('pool_available', this.available.length);
  }

  async withConnection<T>(fn: (connectionId: string) => Promise<T>): Promise<T> {
    const connectionId = await this.acquire();
    try {
      return await fn(connectionId);
    } finally {
      this.release(connectionId);
    }
  }

  getStats(): PoolStats {
    const healthyCount = Array.from(this.connections.values())
      .filter(c => c.isHealthy).length;

    return {
      totalConnections: this.connections.size,
      availableConnections: this.available.length,
      inUseConnections: this.getInUseCount(),
      waitingRequests: this.waiting.length,
      healthyConnections: healthyCount,
      unhealthyConnections: this.connections.size - healthyCount,
    };
  }

  async shutdown(): Promise<void> {
    logger.info('Shutting down connection pool');
    this.isShuttingDown = true;

    // Clear intervals
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
    }
    if (this.reapInterval) {
      clearInterval(this.reapInterval);
    }

    // Reject all waiting requests
    for (const waiter of this.waiting) {
      clearTimeout(waiter.timeout);
      waiter.reject(new Error('Connection pool is shutting down'));
    }
    this.waiting = [];

    // Wait for in-use connections to be released (with timeout)
    const timeout = Date.now() + 30000;
    while (this.getInUseCount() > 0 && Date.now() < timeout) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    // Close all connections
    this.connections.clear();
    this.available = [];

    logger.info('Connection pool shut down');
  }

  private async createConnection(): Promise<string> {
    const connectionId = `conn_${Date.now()}_${Math.random().toString(36).slice(2)}`;

    const connection: Connection = {
      id: connectionId,
      createdAt: new Date(),
      lastUsedAt: new Date(),
      isHealthy: true,
      inUse: false,
      useCount: 0,
    };

    this.connections.set(connectionId, connection);
    this.available.push(connectionId);

    metrics.increment('pool_connections_created');
    metrics.setGauge('pool_total', this.connections.size);

    logger.debug('Created new connection', { connectionId });

    return connectionId;
  }

  private async performHealthCheck(): Promise<void> {
    const unhealthyIds: string[] = [];

    for (const [id, connection] of this.connections) {
      if (!connection.inUse) {
        // Simulate health check
        const isHealthy = Math.random() > 0.01; // 99% healthy
        connection.isHealthy = isHealthy;

        if (!isHealthy) {
          unhealthyIds.push(id);
        }
      }
    }

    // Remove unhealthy connections
    for (const id of unhealthyIds) {
      this.connections.delete(id);
      const availableIndex = this.available.indexOf(id);
      if (availableIndex !== -1) {
        this.available.splice(availableIndex, 1);
      }
      metrics.increment('pool_connections_removed');
    }

    // Ensure minimum connections
    while (this.connections.size < this.config.minConnections) {
      await this.createConnection();
    }

    metrics.setGauge('pool_total', this.connections.size);
    metrics.setGauge('pool_available', this.available.length);
  }

  private reapIdleConnections(): void {
    const now = Date.now();
    const toRemove: string[] = [];

    for (const [id, connection] of this.connections) {
      if (
        !connection.inUse &&
        now - connection.lastUsedAt.getTime() > this.config.idleTimeout &&
        this.connections.size > this.config.minConnections
      ) {
        toRemove.push(id);
      }
    }

    for (const id of toRemove) {
      this.connections.delete(id);
      const availableIndex = this.available.indexOf(id);
      if (availableIndex !== -1) {
        this.available.splice(availableIndex, 1);
      }
      metrics.increment('pool_connections_reaped');
    }

    if (toRemove.length > 0) {
      logger.debug('Reaped idle connections', { count: toRemove.length });
      metrics.setGauge('pool_total', this.connections.size);
      metrics.setGauge('pool_available', this.available.length);
    }
  }

  private getInUseCount(): number {
    return Array.from(this.connections.values()).filter(c => c.inUse).length;
  }
}

// ============================================================================
// SINGLETON POOL INSTANCE
// ============================================================================

let poolInstance: ConnectionPool | null = null;

export function getConnectionPool(config?: Partial<PoolConfig>): ConnectionPool {
  if (!poolInstance) {
    poolInstance = new ConnectionPool(config);
  }
  return poolInstance;
}

export async function initializePool(config?: Partial<PoolConfig>): Promise<ConnectionPool> {
  const pool = getConnectionPool(config);
  await pool.initialize();
  return pool;
}

export async function shutdownPool(): Promise<void> {
  if (poolInstance) {
    await poolInstance.shutdown();
    poolInstance = null;
  }
}

// ============================================================================
// CONNECTION POOL HOOKS
// ============================================================================

import { useState, useEffect, useCallback } from 'react';

export function useConnectionPool() {
  const [stats, setStats] = useState<PoolStats | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    const pool = getConnectionPool();
    
    const updateStats = () => {
      setStats(pool.getStats());
    };

    // Initial stats
    updateStats();
    setIsInitialized(true);

    // Update stats periodically
    const interval = setInterval(updateStats, 5000);

    return () => clearInterval(interval);
  }, []);

  const acquire = useCallback(async () => {
    const pool = getConnectionPool();
    return pool.acquire();
  }, []);

  const release = useCallback((connectionId: string) => {
    const pool = getConnectionPool();
    pool.release(connectionId);
  }, []);

  const withConnection = useCallback(async <T>(fn: (connectionId: string) => Promise<T>): Promise<T> => {
    const pool = getConnectionPool();
    return pool.withConnection(fn);
  }, []);

  return {
    stats,
    isInitialized,
    acquire,
    release,
    withConnection,
  };
}
