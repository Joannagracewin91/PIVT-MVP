/**
 * Enterprise Query Builder
 * 
 * Type-safe query building with:
 * - Fluent API
 * - Query optimization
 * - Pagination support
 * - Filtering and sorting
 */

import { metrics } from '../monitoring/metrics';

// ============================================================================
// TYPES
// ============================================================================

export type OrderDirection = 'asc' | 'desc';
export type FilterOperator = 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'in' | 'like' | 'ilike' | 'is' | 'contains' | 'overlaps';

export interface QueryFilter {
  field: string;
  operator: FilterOperator;
  value: unknown;
}

export interface QueryOrder {
  field: string;
  direction: OrderDirection;
  nullsFirst?: boolean;
}

export interface QueryPagination {
  page: number;
  pageSize: number;
}

export interface QueryOptions {
  filters: QueryFilter[];
  orders: QueryOrder[];
  pagination?: QueryPagination;
  select?: string[];
  relations?: string[];
  distinct?: boolean;
  count?: boolean;
}

export interface QueryResult<T> {
  data: T[];
  total?: number;
  page?: number;
  pageSize?: number;
  totalPages?: number;
  hasMore?: boolean;
}

// ============================================================================
// QUERY BUILDER
// ============================================================================

export class QueryBuilder<T> {
  private table: string;
  private options: QueryOptions = {
    filters: [],
    orders: [],
  };

  constructor(table: string) {
    this.table = table;
  }

  // Select specific fields
  select(...fields: (keyof T | string)[]): this {
    this.options.select = fields as string[];
    return this;
  }

  // Include related data
  include(...relations: string[]): this {
    this.options.relations = relations;
    return this;
  }

  // Filter methods
  where(field: keyof T | string, value: unknown): this {
    this.options.filters.push({ field: field as string, operator: 'eq', value });
    return this;
  }

  whereNot(field: keyof T | string, value: unknown): this {
    this.options.filters.push({ field: field as string, operator: 'neq', value });
    return this;
  }

  whereGt(field: keyof T | string, value: unknown): this {
    this.options.filters.push({ field: field as string, operator: 'gt', value });
    return this;
  }

  whereGte(field: keyof T | string, value: unknown): this {
    this.options.filters.push({ field: field as string, operator: 'gte', value });
    return this;
  }

  whereLt(field: keyof T | string, value: unknown): this {
    this.options.filters.push({ field: field as string, operator: 'lt', value });
    return this;
  }

  whereLte(field: keyof T | string, value: unknown): this {
    this.options.filters.push({ field: field as string, operator: 'lte', value });
    return this;
  }

  whereIn(field: keyof T | string, values: unknown[]): this {
    this.options.filters.push({ field: field as string, operator: 'in', value: values });
    return this;
  }

  whereLike(field: keyof T | string, pattern: string): this {
    this.options.filters.push({ field: field as string, operator: 'like', value: pattern });
    return this;
  }

  whereILike(field: keyof T | string, pattern: string): this {
    this.options.filters.push({ field: field as string, operator: 'ilike', value: pattern });
    return this;
  }

  whereNull(field: keyof T | string): this {
    this.options.filters.push({ field: field as string, operator: 'is', value: null });
    return this;
  }

  whereNotNull(field: keyof T | string): this {
    this.options.filters.push({ field: field as string, operator: 'neq', value: null });
    return this;
  }

  whereContains(field: keyof T | string, value: unknown): this {
    this.options.filters.push({ field: field as string, operator: 'contains', value });
    return this;
  }

  // Ordering
  orderBy(field: keyof T | string, direction: OrderDirection = 'asc'): this {
    this.options.orders.push({ field: field as string, direction });
    return this;
  }

  orderByDesc(field: keyof T | string): this {
    return this.orderBy(field, 'desc');
  }

  orderByNullsFirst(field: keyof T | string, direction: OrderDirection = 'asc'): this {
    this.options.orders.push({ field: field as string, direction, nullsFirst: true });
    return this;
  }

  // Pagination
  page(page: number, pageSize: number = 20): this {
    this.options.pagination = { page, pageSize };
    return this;
  }

  limit(count: number): this {
    this.options.pagination = { page: 1, pageSize: count };
    return this;
  }

  offset(count: number): this {
    const pageSize = this.options.pagination?.pageSize || 20;
    this.options.pagination = { page: Math.floor(count / pageSize) + 1, pageSize };
    return this;
  }

  // Distinct
  distinct(): this {
    this.options.distinct = true;
    return this;
  }

  // Count
  withCount(): this {
    this.options.count = true;
    return this;
  }

  // Build query options
  build(): QueryOptions {
    return { ...this.options };
  }

  // Get table name
  getTable(): string {
    return this.table;
  }

  // Clone builder
  clone(): QueryBuilder<T> {
    const cloned = new QueryBuilder<T>(this.table);
    cloned.options = {
      filters: [...this.options.filters],
      orders: [...this.options.orders],
      pagination: this.options.pagination ? { ...this.options.pagination } : undefined,
      select: this.options.select ? [...this.options.select] : undefined,
      relations: this.options.relations ? [...this.options.relations] : undefined,
      distinct: this.options.distinct,
      count: this.options.count,
    };
    return cloned;
  }

  // Reset builder
  reset(): this {
    this.options = { filters: [], orders: [] };
    return this;
  }
}

// ============================================================================
// SUPABASE QUERY EXECUTOR
// ============================================================================

export class SupabaseQueryExecutor<T> {
  private supabase: any;

  constructor(supabaseClient: any) {
    this.supabase = supabaseClient;
  }

  async execute(builder: QueryBuilder<T>): Promise<QueryResult<T>> {
    const startTime = performance.now();
    const options = builder.build();
    const table = builder.getTable();

    try {
      let query = this.supabase.from(table);

      // Select
      if (options.select && options.select.length > 0) {
        query = query.select(options.select.join(', '));
      } else {
        query = query.select('*');
      }

      // Relations
      if (options.relations && options.relations.length > 0) {
        const selectWithRelations = options.select
          ? `${options.select.join(', ')}, ${options.relations.join(', ')}`
          : `*, ${options.relations.join(', ')}`;
        query = this.supabase.from(table).select(selectWithRelations);
      }

      // Filters
      for (const filter of options.filters) {
        query = this.applyFilter(query, filter);
      }

      // Ordering
      for (const order of options.orders) {
        query = query.order(order.field, {
          ascending: order.direction === 'asc',
          nullsFirst: order.nullsFirst,
        });
      }

      // Pagination
      if (options.pagination) {
        const { page, pageSize } = options.pagination;
        const from = (page - 1) * pageSize;
        const to = from + pageSize - 1;
        query = query.range(from, to);
      }

      // Execute
      const { data, error, count } = await query;

      if (error) {
        throw error;
      }

      const duration = performance.now() - startTime;
      metrics.recordHistogram('db_query_duration_ms', duration);
      metrics.increment('db_queries_total');

      const result: QueryResult<T> = {
        data: data || [],
      };

      if (options.pagination) {
        result.page = options.pagination.page;
        result.pageSize = options.pagination.pageSize;
        if (count !== null) {
          result.total = count;
          result.totalPages = Math.ceil(count / options.pagination.pageSize);
          result.hasMore = options.pagination.page < result.totalPages;
        }
      }

      return result;
    } catch (error) {
      metrics.increment('db_query_errors');
      throw error;
    }
  }

  private applyFilter(query: any, filter: QueryFilter): any {
    const { field, operator, value } = filter;

    switch (operator) {
      case 'eq':
        return query.eq(field, value);
      case 'neq':
        return query.neq(field, value);
      case 'gt':
        return query.gt(field, value);
      case 'gte':
        return query.gte(field, value);
      case 'lt':
        return query.lt(field, value);
      case 'lte':
        return query.lte(field, value);
      case 'in':
        return query.in(field, value);
      case 'like':
        return query.like(field, value);
      case 'ilike':
        return query.ilike(field, value);
      case 'is':
        return query.is(field, value);
      case 'contains':
        return query.contains(field, value);
      case 'overlaps':
        return query.overlaps(field, value);
      default:
        return query;
    }
  }

  async count(builder: QueryBuilder<T>): Promise<number> {
    const options = builder.build();
    const table = builder.getTable();

    let query = this.supabase.from(table).select('*', { count: 'exact', head: true });

    for (const filter of options.filters) {
      query = this.applyFilter(query, filter);
    }

    const { count, error } = await query;

    if (error) {
      throw error;
    }

    return count || 0;
  }

  async exists(builder: QueryBuilder<T>): Promise<boolean> {
    const count = await this.count(builder);
    return count > 0;
  }

  async first(builder: QueryBuilder<T>): Promise<T | null> {
    const result = await this.execute(builder.limit(1));
    return result.data[0] || null;
  }
}

// ============================================================================
// QUERY HELPERS
// ============================================================================

export function query<T>(table: string): QueryBuilder<T> {
  return new QueryBuilder<T>(table);
}

// Pre-built queries for common patterns
export const queries = {
  deals: () => query<any>('deals'),
  stakeholders: () => query<any>('stakeholders'),
  waterfalls: () => query<any>('waterfalls'),
  documents: () => query<any>('documents'),
  payments: () => query<any>('payments'),
  users: () => query<any>('users'),
  organizations: () => query<any>('organizations'),
  auditLogs: () => query<any>('audit_logs'),
};

// Common query patterns
export const commonQueries = {
  activeDealsByOrg: (orgId: string) =>
    queries.deals()
      .where('organization_id', orgId)
      .where('status', 'active')
      .orderByDesc('updated_at'),

  stakeholdersByDeal: (dealId: string) =>
    queries.stakeholders()
      .where('deal_id', dealId)
      .orderBy('name'),

  verifiedStakeholders: (dealId: string) =>
    queries.stakeholders()
      .where('deal_id', dealId)
      .where('kyc_status', 'verified')
      .orderBy('ownership_percentage', 'desc'),

  pendingPayments: (dealId: string) =>
    queries.payments()
      .where('deal_id', dealId)
      .where('status', 'pending')
      .orderBy('created_at'),

  recentDocuments: (dealId: string, limit: number = 10) =>
    queries.documents()
      .where('deal_id', dealId)
      .orderByDesc('created_at')
      .limit(limit),

  auditLogsByEntity: (entityType: string, entityId: string) =>
    queries.auditLogs()
      .where('entity_type', entityType)
      .where('entity_id', entityId)
      .orderByDesc('created_at'),
};

// ============================================================================
// BATCH QUERY EXECUTOR
// ============================================================================

export class BatchQueryExecutor {
  private supabase: any;
  private queries: Array<{ builder: QueryBuilder<any>; key: string }> = [];

  constructor(supabaseClient: any) {
    this.supabase = supabaseClient;
  }

  add<T>(key: string, builder: QueryBuilder<T>): this {
    this.queries.push({ builder, key });
    return this;
  }

  async execute(): Promise<Record<string, QueryResult<any>>> {
    const executor = new SupabaseQueryExecutor(this.supabase);
    const results: Record<string, QueryResult<any>> = {};

    // Execute queries in parallel
    const promises = this.queries.map(async ({ builder, key }) => {
      const result = await executor.execute(builder);
      return { key, result };
    });

    const resolved = await Promise.all(promises);

    for (const { key, result } of resolved) {
      results[key] = result;
    }

    return results;
  }

  clear(): this {
    this.queries = [];
    return this;
  }
}

export function batchQuery(supabaseClient: any): BatchQueryExecutor {
  return new BatchQueryExecutor(supabaseClient);
}
