/**
 * Enterprise Data Access Layer
 * 
 * Data access patterns for:
 * - Repository pattern
 * - Specification pattern
 * - Caching integration
 * - Optimistic locking
 */

import { metrics } from '../monitoring/metrics';
import { logger } from '../monitoring/logger';
import { CacheManager } from '../performance/cache';
import { QueryBuilder, SupabaseQueryExecutor, QueryResult } from './queryBuilder';

// ============================================================================
// TYPES
// ============================================================================

export interface Entity {
  id: string;
  created_at?: string;
  updated_at?: string;
  version?: number;
}

export interface RepositoryOptions {
  cache?: boolean;
  cacheTTL?: number;
  softDelete?: boolean;
  optimisticLocking?: boolean;
}

export interface Specification<T> {
  isSatisfiedBy(entity: T): boolean;
  toQuery(builder: QueryBuilder<T>): QueryBuilder<T>;
}

// ============================================================================
// BASE REPOSITORY
// ============================================================================

export abstract class BaseRepository<T extends Entity> {
  protected supabase: any;
  protected tableName: string;
  protected options: RepositoryOptions;
  protected cache?: CacheManager;
  protected executor: SupabaseQueryExecutor<T>;

  constructor(
    supabaseClient: any,
    tableName: string,
    options: RepositoryOptions = {}
  ) {
    this.supabase = supabaseClient;
    this.tableName = tableName;
    this.options = {
      cache: options.cache ?? false,
      cacheTTL: options.cacheTTL ?? 300000, // 5 minutes
      softDelete: options.softDelete ?? false,
      optimisticLocking: options.optimisticLocking ?? false,
    };
    this.executor = new SupabaseQueryExecutor<T>(supabaseClient);

    if (this.options.cache) {
      this.cache = new CacheManager({
        maxSize: 1000,
        defaultTTL: this.options.cacheTTL!,
      });
    }
  }

  // Find by ID
  async findById(id: string): Promise<T | null> {
    const cacheKey = `${this.tableName}:${id}`;

    // Check cache
    if (this.cache) {
      const cached = await this.cache.get<T>(cacheKey);
      if (cached) {
        metrics.increment('repository_cache_hits');
        return cached;
      }
      metrics.increment('repository_cache_misses');
    }

    const { data, error } = await this.supabase
      .from(this.tableName)
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return null;
      }
      throw error;
    }

    // Update cache
    if (this.cache && data) {
      await this.cache.set(cacheKey, data);
    }

    return data;
  }

  // Find all
  async findAll(): Promise<T[]> {
    const builder = new QueryBuilder<T>(this.tableName);

    if (this.options.softDelete) {
      builder.whereNull('deleted_at');
    }

    const result = await this.executor.execute(builder);
    return result.data;
  }

  // Find by specification
  async findBySpec(spec: Specification<T>): Promise<T[]> {
    let builder = new QueryBuilder<T>(this.tableName);

    if (this.options.softDelete) {
      builder.whereNull('deleted_at');
    }

    builder = spec.toQuery(builder);
    const result = await this.executor.execute(builder);
    return result.data;
  }

  // Find with pagination
  async findPaginated(
    page: number,
    pageSize: number,
    spec?: Specification<T>
  ): Promise<QueryResult<T>> {
    let builder = new QueryBuilder<T>(this.tableName);

    if (this.options.softDelete) {
      builder.whereNull('deleted_at');
    }

    if (spec) {
      builder = spec.toQuery(builder);
    }

    builder.page(page, pageSize).withCount();

    return this.executor.execute(builder);
  }

  // Create
  async create(entity: Omit<T, 'id' | 'created_at' | 'updated_at'>): Promise<T> {
    const now = new Date().toISOString();
    const data = {
      ...entity,
      created_at: now,
      updated_at: now,
      version: this.options.optimisticLocking ? 1 : undefined,
    };

    const { data: result, error } = await this.supabase
      .from(this.tableName)
      .insert(data)
      .select()
      .single();

    if (error) {
      throw error;
    }

    // Update cache
    if (this.cache) {
      await this.cache.set(`${this.tableName}:${result.id}`, result);
    }

    metrics.increment('repository_creates');
    logger.debug('Entity created', { table: this.tableName, id: result.id });

    return result;
  }

  // Update
  async update(id: string, entity: Partial<T>): Promise<T> {
    const now = new Date().toISOString();
    const data: Record<string, unknown> = {
      ...entity,
      updated_at: now,
    };

    let query = this.supabase
      .from(this.tableName)
      .update(data)
      .eq('id', id);

    // Optimistic locking
    if (this.options.optimisticLocking && 'version' in entity) {
      const currentVersion = (entity as any).version;
      query = query.eq('version', currentVersion);
      data.version = currentVersion + 1;
    }

    const { data: result, error } = await query.select().single();

    if (error) {
      if (error.code === 'PGRST116') {
        throw new Error('Concurrent modification detected');
      }
      throw error;
    }

    // Update cache
    if (this.cache) {
      await this.cache.set(`${this.tableName}:${id}`, result);
    }

    metrics.increment('repository_updates');
    logger.debug('Entity updated', { table: this.tableName, id });

    return result;
  }

  // Delete
  async delete(id: string): Promise<void> {
    if (this.options.softDelete) {
      await this.supabase
        .from(this.tableName)
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', id);
    } else {
      const { error } = await this.supabase
        .from(this.tableName)
        .delete()
        .eq('id', id);

      if (error) {
        throw error;
      }
    }

    // Invalidate cache
    if (this.cache) {
      await this.cache.delete(`${this.tableName}:${id}`);
    }

    metrics.increment('repository_deletes');
    logger.debug('Entity deleted', { table: this.tableName, id });
  }

  // Bulk create
  async bulkCreate(entities: Array<Omit<T, 'id' | 'created_at' | 'updated_at'>>): Promise<T[]> {
    const now = new Date().toISOString();
    const data = entities.map(entity => ({
      ...entity,
      created_at: now,
      updated_at: now,
      version: this.options.optimisticLocking ? 1 : undefined,
    }));

    const { data: results, error } = await this.supabase
      .from(this.tableName)
      .insert(data)
      .select();

    if (error) {
      throw error;
    }

    // Update cache
    if (this.cache) {
      for (const result of results) {
        await this.cache.set(`${this.tableName}:${result.id}`, result);
      }
    }

    metrics.increment('repository_bulk_creates', entities.length);
    logger.debug('Bulk entities created', { table: this.tableName, count: entities.length });

    return results;
  }

  // Count
  async count(spec?: Specification<T>): Promise<number> {
    let builder = new QueryBuilder<T>(this.tableName);

    if (this.options.softDelete) {
      builder.whereNull('deleted_at');
    }

    if (spec) {
      builder = spec.toQuery(builder);
    }

    return this.executor.count(builder);
  }

  // Exists
  async exists(id: string): Promise<boolean> {
    const entity = await this.findById(id);
    return entity !== null;
  }

  // Clear cache
  async clearCache(): Promise<void> {
    if (this.cache) {
      this.cache.clear();
    }
  }
}

// ============================================================================
// SPECIFICATION IMPLEMENTATIONS
// ============================================================================

export class AndSpecification<T> implements Specification<T> {
  constructor(private specs: Specification<T>[]) {}

  isSatisfiedBy(entity: T): boolean {
    return this.specs.every(spec => spec.isSatisfiedBy(entity));
  }

  toQuery(builder: QueryBuilder<T>): QueryBuilder<T> {
    return this.specs.reduce((b, spec) => spec.toQuery(b), builder);
  }
}

export class OrSpecification<T> implements Specification<T> {
  constructor(private specs: Specification<T>[]) {}

  isSatisfiedBy(entity: T): boolean {
    return this.specs.some(spec => spec.isSatisfiedBy(entity));
  }

  toQuery(builder: QueryBuilder<T>): QueryBuilder<T> {
    // Note: OR queries require special handling in Supabase
    // This is a simplified implementation
    return builder;
  }
}

export class NotSpecification<T> implements Specification<T> {
  constructor(private spec: Specification<T>) {}

  isSatisfiedBy(entity: T): boolean {
    return !this.spec.isSatisfiedBy(entity);
  }

  toQuery(builder: QueryBuilder<T>): QueryBuilder<T> {
    // Note: NOT queries require special handling
    return builder;
  }
}

// ============================================================================
// DOMAIN-SPECIFIC REPOSITORIES
// ============================================================================

export class DealRepository extends BaseRepository<any> {
  constructor(supabaseClient: any) {
    super(supabaseClient, 'deals', {
      cache: true,
      cacheTTL: 60000,
      softDelete: false,
      optimisticLocking: true,
    });
  }

  async findByOrganization(orgId: string): Promise<any[]> {
    const builder = new QueryBuilder<any>(this.tableName)
      .where('organization_id', orgId)
      .orderByDesc('updated_at');

    const result = await this.executor.execute(builder);
    return result.data;
  }

  async findActiveDeals(orgId: string): Promise<any[]> {
    const builder = new QueryBuilder<any>(this.tableName)
      .where('organization_id', orgId)
      .where('status', 'active')
      .orderByDesc('updated_at');

    const result = await this.executor.execute(builder);
    return result.data;
  }

  async findByStatus(status: string): Promise<any[]> {
    const builder = new QueryBuilder<any>(this.tableName)
      .where('status', status)
      .orderByDesc('created_at');

    const result = await this.executor.execute(builder);
    return result.data;
  }
}

export class StakeholderRepository extends BaseRepository<any> {
  constructor(supabaseClient: any) {
    super(supabaseClient, 'stakeholders', {
      cache: true,
      cacheTTL: 30000,
      softDelete: false,
      optimisticLocking: false,
    });
  }

  async findByDeal(dealId: string): Promise<any[]> {
    const builder = new QueryBuilder<any>(this.tableName)
      .where('deal_id', dealId)
      .orderBy('name');

    const result = await this.executor.execute(builder);
    return result.data;
  }

  async findVerifiedByDeal(dealId: string): Promise<any[]> {
    const builder = new QueryBuilder<any>(this.tableName)
      .where('deal_id', dealId)
      .where('kyc_status', 'verified')
      .orderByDesc('ownership_percentage');

    const result = await this.executor.execute(builder);
    return result.data;
  }

  async findByEmail(email: string): Promise<any | null> {
    const builder = new QueryBuilder<any>(this.tableName)
      .where('email', email.toLowerCase())
      .limit(1);

    const result = await this.executor.first(builder);
    return result;
  }
}

export class PaymentRepository extends BaseRepository<any> {
  constructor(supabaseClient: any) {
    super(supabaseClient, 'payments', {
      cache: false,
      softDelete: false,
      optimisticLocking: true,
    });
  }

  async findByDeal(dealId: string): Promise<any[]> {
    const builder = new QueryBuilder<any>(this.tableName)
      .where('deal_id', dealId)
      .orderByDesc('created_at');

    const result = await this.executor.execute(builder);
    return result.data;
  }

  async findPendingByDeal(dealId: string): Promise<any[]> {
    const builder = new QueryBuilder<any>(this.tableName)
      .where('deal_id', dealId)
      .where('status', 'pending')
      .orderBy('scheduled_date');

    const result = await this.executor.execute(builder);
    return result.data;
  }

  async findByStakeholder(stakeholderId: string): Promise<any[]> {
    const builder = new QueryBuilder<any>(this.tableName)
      .where('stakeholder_id', stakeholderId)
      .orderByDesc('created_at');

    const result = await this.executor.execute(builder);
    return result.data;
  }
}

// ============================================================================
// REPOSITORY FACTORY
// ============================================================================

export class RepositoryFactory {
  private supabase: any;
  private repositories: Map<string, BaseRepository<any>> = new Map();

  constructor(supabaseClient: any) {
    this.supabase = supabaseClient;
  }

  getDealRepository(): DealRepository {
    if (!this.repositories.has('deals')) {
      this.repositories.set('deals', new DealRepository(this.supabase));
    }
    return this.repositories.get('deals') as DealRepository;
  }

  getStakeholderRepository(): StakeholderRepository {
    if (!this.repositories.has('stakeholders')) {
      this.repositories.set('stakeholders', new StakeholderRepository(this.supabase));
    }
    return this.repositories.get('stakeholders') as StakeholderRepository;
  }

  getPaymentRepository(): PaymentRepository {
    if (!this.repositories.has('payments')) {
      this.repositories.set('payments', new PaymentRepository(this.supabase));
    }
    return this.repositories.get('payments') as PaymentRepository;
  }

  clearAllCaches(): void {
    for (const repo of this.repositories.values()) {
      repo.clearCache();
    }
  }
}

// ============================================================================
// HOOKS
// ============================================================================

import { useMemo } from 'react';

export function useRepositories(supabaseClient: any) {
  const factory = useMemo(() => new RepositoryFactory(supabaseClient), [supabaseClient]);

  return {
    deals: factory.getDealRepository(),
    stakeholders: factory.getStakeholderRepository(),
    payments: factory.getPaymentRepository(),
    clearAllCaches: () => factory.clearAllCaches(),
  };
}
