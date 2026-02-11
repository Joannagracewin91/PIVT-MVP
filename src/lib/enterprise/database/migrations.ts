/**
 * Enterprise Migration Management
 * 
 * Database migration utilities for:
 * - Version tracking
 * - Safe migrations
 * - Rollback support
 * - Data migrations
 */

import { logger } from '../monitoring/logger';
import { metrics } from '../monitoring/metrics';

// ============================================================================
// TYPES
// ============================================================================

export interface Migration {
  version: string;
  name: string;
  up: (supabase: any) => Promise<void>;
  down: (supabase: any) => Promise<void>;
  description?: string;
  breaking?: boolean;
}

export interface MigrationRecord {
  version: string;
  name: string;
  applied_at: string;
  checksum: string;
  execution_time_ms: number;
}

export interface MigrationStatus {
  version: string;
  name: string;
  applied: boolean;
  appliedAt?: string;
}

export interface MigrationResult {
  success: boolean;
  version: string;
  name: string;
  duration: number;
  error?: string;
}

// ============================================================================
// MIGRATION MANAGER
// ============================================================================

export class MigrationManager {
  private supabase: any;
  private migrations: Migration[] = [];
  private tableName = '_migrations';

  constructor(supabaseClient: any) {
    this.supabase = supabaseClient;
  }

  register(migration: Migration): void {
    this.migrations.push(migration);
    this.migrations.sort((a, b) => a.version.localeCompare(b.version));
  }

  registerMany(migrations: Migration[]): void {
    migrations.forEach(m => this.register(m));
  }

  async initialize(): Promise<void> {
    // Create migrations table if not exists
    const { error } = await this.supabase.rpc('create_migrations_table_if_not_exists');
    
    if (error) {
      // Table might already exist or RPC not available, try direct creation
      logger.debug('Migrations table initialization', { error: error.message });
    }
  }

  async getAppliedMigrations(): Promise<MigrationRecord[]> {
    const { data, error } = await this.supabase
      .from(this.tableName)
      .select('*')
      .order('version', { ascending: true });

    if (error) {
      // Table might not exist yet
      return [];
    }

    return data || [];
  }

  async getPendingMigrations(): Promise<Migration[]> {
    const applied = await this.getAppliedMigrations();
    const appliedVersions = new Set(applied.map(m => m.version));

    return this.migrations.filter(m => !appliedVersions.has(m.version));
  }

  async getStatus(): Promise<MigrationStatus[]> {
    const applied = await this.getAppliedMigrations();
    const appliedMap = new Map(applied.map(m => [m.version, m]));

    return this.migrations.map(m => ({
      version: m.version,
      name: m.name,
      applied: appliedMap.has(m.version),
      appliedAt: appliedMap.get(m.version)?.applied_at,
    }));
  }

  async migrateUp(targetVersion?: string): Promise<MigrationResult[]> {
    const results: MigrationResult[] = [];
    const pending = await this.getPendingMigrations();

    const toApply = targetVersion
      ? pending.filter(m => m.version <= targetVersion)
      : pending;

    for (const migration of toApply) {
      const result = await this.applyMigration(migration);
      results.push(result);

      if (!result.success) {
        logger.error('Migration failed, stopping', { version: migration.version });
        break;
      }
    }

    return results;
  }

  async migrateDown(targetVersion: string): Promise<MigrationResult[]> {
    const results: MigrationResult[] = [];
    const applied = await this.getAppliedMigrations();

    const toRevert = applied
      .filter(m => m.version > targetVersion)
      .reverse();

    for (const record of toRevert) {
      const migration = this.migrations.find(m => m.version === record.version);
      if (!migration) {
        logger.warn('Migration not found for rollback', { version: record.version });
        continue;
      }

      const result = await this.revertMigration(migration);
      results.push(result);

      if (!result.success) {
        logger.error('Rollback failed, stopping', { version: migration.version });
        break;
      }
    }

    return results;
  }

  async rollbackLast(): Promise<MigrationResult | null> {
    const applied = await this.getAppliedMigrations();
    if (applied.length === 0) {
      return null;
    }

    const lastApplied = applied[applied.length - 1];
    const migration = this.migrations.find(m => m.version === lastApplied.version);

    if (!migration) {
      throw new Error(`Migration not found: ${lastApplied.version}`);
    }

    return this.revertMigration(migration);
  }

  private async applyMigration(migration: Migration): Promise<MigrationResult> {
    const startTime = Date.now();

    logger.info('Applying migration', {
      version: migration.version,
      name: migration.name,
    });

    try {
      await migration.up(this.supabase);

      const duration = Date.now() - startTime;

      // Record migration
      await this.supabase.from(this.tableName).insert({
        version: migration.version,
        name: migration.name,
        applied_at: new Date().toISOString(),
        checksum: this.calculateChecksum(migration),
        execution_time_ms: duration,
      });

      metrics.increment('migrations_applied');
      metrics.recordHistogram('migration_duration_ms', duration);

      logger.info('Migration applied successfully', {
        version: migration.version,
        duration,
      });

      return {
        success: true,
        version: migration.version,
        name: migration.name,
        duration,
      };
    } catch (error) {
      const duration = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      metrics.increment('migrations_failed');

      logger.error('Migration failed', {
        version: migration.version,
        error: errorMessage,
      });

      return {
        success: false,
        version: migration.version,
        name: migration.name,
        duration,
        error: errorMessage,
      };
    }
  }

  private async revertMigration(migration: Migration): Promise<MigrationResult> {
    const startTime = Date.now();

    logger.info('Reverting migration', {
      version: migration.version,
      name: migration.name,
    });

    try {
      await migration.down(this.supabase);

      const duration = Date.now() - startTime;

      // Remove migration record
      await this.supabase
        .from(this.tableName)
        .delete()
        .eq('version', migration.version);

      metrics.increment('migrations_reverted');

      logger.info('Migration reverted successfully', {
        version: migration.version,
        duration,
      });

      return {
        success: true,
        version: migration.version,
        name: migration.name,
        duration,
      };
    } catch (error) {
      const duration = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      metrics.increment('migrations_revert_failed');

      logger.error('Migration revert failed', {
        version: migration.version,
        error: errorMessage,
      });

      return {
        success: false,
        version: migration.version,
        name: migration.name,
        duration,
        error: errorMessage,
      };
    }
  }

  private calculateChecksum(migration: Migration): string {
    const content = migration.up.toString() + migration.down.toString();
    let hash = 0;
    for (let i = 0; i < content.length; i++) {
      const char = content.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return hash.toString(16);
  }
}

// ============================================================================
// MIGRATION BUILDER
// ============================================================================

export class MigrationBuilder {
  private version: string;
  private name: string;
  private upFn?: (supabase: any) => Promise<void>;
  private downFn?: (supabase: any) => Promise<void>;
  private desc?: string;
  private isBreaking = false;

  constructor(version: string, name: string) {
    this.version = version;
    this.name = name;
  }

  up(fn: (supabase: any) => Promise<void>): this {
    this.upFn = fn;
    return this;
  }

  down(fn: (supabase: any) => Promise<void>): this {
    this.downFn = fn;
    return this;
  }

  description(desc: string): this {
    this.desc = desc;
    return this;
  }

  breaking(): this {
    this.isBreaking = true;
    return this;
  }

  build(): Migration {
    if (!this.upFn) {
      throw new Error('Migration must have an up function');
    }
    if (!this.downFn) {
      throw new Error('Migration must have a down function');
    }

    return {
      version: this.version,
      name: this.name,
      up: this.upFn,
      down: this.downFn,
      description: this.desc,
      breaking: this.isBreaking,
    };
  }
}

export function createMigration(version: string, name: string): MigrationBuilder {
  return new MigrationBuilder(version, name);
}

// ============================================================================
// DATA MIGRATION HELPERS
// ============================================================================

export class DataMigrationHelper {
  private supabase: any;
  private batchSize: number;

  constructor(supabaseClient: any, batchSize: number = 1000) {
    this.supabase = supabaseClient;
    this.batchSize = batchSize;
  }

  async transformTable<T extends { id: string }>(
    tableName: string,
    transform: (row: T) => Partial<T> | null
  ): Promise<{ processed: number; updated: number; errors: number }> {
    let processed = 0;
    let updated = 0;
    let errors = 0;
    let lastId: string | null = null;

    while (true) {
      let query = this.supabase
        .from(tableName)
        .select('*')
        .order('id')
        .limit(this.batchSize);

      if (lastId) {
        query = query.gt('id', lastId);
      }

      const { data, error } = await query;

      if (error) {
        throw error;
      }

      if (!data || data.length === 0) {
        break;
      }

      for (const row of data) {
        processed++;
        lastId = row.id;

        try {
          const transformed = transform(row);
          if (transformed) {
            await this.supabase
              .from(tableName)
              .update(transformed)
              .eq('id', row.id);
            updated++;
          }
        } catch (e) {
          errors++;
          logger.error('Data migration error', {
            table: tableName,
            id: row.id,
            error: e instanceof Error ? e.message : 'Unknown error',
          });
        }
      }

      logger.debug('Data migration progress', {
        table: tableName,
        processed,
        updated,
        errors,
      });
    }

    return { processed, updated, errors };
  }

  async copyTable(
    sourceTable: string,
    targetTable: string,
    transform?: (row: any) => any
  ): Promise<number> {
    let copied = 0;
    let lastId: string | null = null;

    while (true) {
      let query = this.supabase
        .from(sourceTable)
        .select('*')
        .order('id')
        .limit(this.batchSize);

      if (lastId) {
        query = query.gt('id', lastId);
      }

      const { data, error } = await query;

      if (error) {
        throw error;
      }

      if (!data || data.length === 0) {
        break;
      }

      const transformed = transform ? data.map(transform) : data;
      lastId = data[data.length - 1].id;

      await this.supabase.from(targetTable).insert(transformed);
      copied += data.length;
    }

    return copied;
  }

  async deleteWhere(
    tableName: string,
    condition: (row: any) => boolean
  ): Promise<number> {
    let deleted = 0;
    let lastId: string | null = null;

    while (true) {
      let query = this.supabase
        .from(tableName)
        .select('id')
        .order('id')
        .limit(this.batchSize);

      if (lastId) {
        query = query.gt('id', lastId);
      }

      const { data, error } = await query;

      if (error) {
        throw error;
      }

      if (!data || data.length === 0) {
        break;
      }

      const toDelete = data.filter(condition).map((r: any) => r.id);
      lastId = data[data.length - 1].id;

      if (toDelete.length > 0) {
        await this.supabase
          .from(tableName)
          .delete()
          .in('id', toDelete);
        deleted += toDelete.length;
      }
    }

    return deleted;
  }
}

// ============================================================================
// HOOKS
// ============================================================================

import { useState, useCallback, useEffect } from 'react';

export function useMigrations(supabaseClient: any) {
  const [manager] = useState(() => new MigrationManager(supabaseClient));
  const [status, setStatus] = useState<MigrationStatus[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const refreshStatus = useCallback(async () => {
    setIsLoading(true);
    try {
      const newStatus = await manager.getStatus();
      setStatus(newStatus);
    } finally {
      setIsLoading(false);
    }
  }, [manager]);

  useEffect(() => {
    refreshStatus();
  }, [refreshStatus]);

  const migrateUp = useCallback(async (targetVersion?: string) => {
    const results = await manager.migrateUp(targetVersion);
    await refreshStatus();
    return results;
  }, [manager, refreshStatus]);

  const migrateDown = useCallback(async (targetVersion: string) => {
    const results = await manager.migrateDown(targetVersion);
    await refreshStatus();
    return results;
  }, [manager, refreshStatus]);

  const rollbackLast = useCallback(async () => {
    const result = await manager.rollbackLast();
    await refreshStatus();
    return result;
  }, [manager, refreshStatus]);

  return {
    status,
    isLoading,
    migrateUp,
    migrateDown,
    rollbackLast,
    refreshStatus,
    register: (migration: Migration) => manager.register(migration),
  };
}
