/**
 * Enterprise Integration Test Helpers
 * 
 * Utilities for integration testing:
 * - API mocking
 * - Database seeding
 * - State management
 * - Service mocking
 */

import { factories, MockDealScenario } from './mockFactories';

// ============================================================================
// TYPES
// ============================================================================

export interface IntegrationTestContext {
  scenario: MockDealScenario;
  apiMocks: Map<string, jest.Mock>;
  cleanup: () => void;
}

export interface ApiMockConfig {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path: string;
  response: unknown;
  status?: number;
  delay?: number;
  headers?: Record<string, string>;
}

export interface DatabaseSeedConfig {
  deals?: number;
  stakeholdersPerDeal?: number;
  documents?: number;
  users?: number;
}

// ============================================================================
// API MOCKING
// ============================================================================

class ApiMocker {
  private mocks: Map<string, ApiMockConfig[]> = new Map();
  private originalFetch: typeof fetch;
  private requestLog: Array<{ method: string; url: string; body?: unknown }> = [];

  constructor() {
    this.originalFetch = global.fetch;
  }

  mock(config: ApiMockConfig): void {
    const key = `${config.method}:${config.path}`;
    const existing = this.mocks.get(key) || [];
    existing.push(config);
    this.mocks.set(key, existing);
  }

  mockMany(configs: ApiMockConfig[]): void {
    configs.forEach(config => this.mock(config));
  }

  start(): void {
    global.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const url = input.toString();
      const method = init?.method || 'GET';

      // Log request
      this.requestLog.push({
        method,
        url,
        body: init?.body ? JSON.parse(init.body as string) : undefined,
      });

      // Find matching mock
      for (const [key, configs] of this.mocks) {
        const [mockMethod, mockPath] = key.split(':');
        if (method === mockMethod && url.includes(mockPath)) {
          const config = configs[0];
          
          if (config.delay) {
            await new Promise(resolve => setTimeout(resolve, config.delay));
          }

          return new Response(JSON.stringify(config.response), {
            status: config.status || 200,
            headers: {
              'Content-Type': 'application/json',
              ...config.headers,
            },
          });
        }
      }

      // No mock found, return 404
      return new Response(JSON.stringify({ error: 'Not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    };
  }

  stop(): void {
    global.fetch = this.originalFetch;
  }

  reset(): void {
    this.mocks.clear();
    this.requestLog = [];
  }

  getRequestLog(): Array<{ method: string; url: string; body?: unknown }> {
    return [...this.requestLog];
  }

  wasCalledWith(method: string, path: string): boolean {
    return this.requestLog.some(
      req => req.method === method && req.url.includes(path)
    );
  }

  getCallCount(method: string, path: string): number {
    return this.requestLog.filter(
      req => req.method === method && req.url.includes(path)
    ).length;
  }
}

export const apiMocker = new ApiMocker();

// ============================================================================
// SUPABASE MOCKING
// ============================================================================

export function createSupabaseMock() {
  const data: Record<string, unknown[]> = {};

  const createQueryBuilder = (table: string) => {
    let query: unknown[] = data[table] || [];
    let selectFields: string[] = [];
    let filters: Array<{ field: string; op: string; value: unknown }> = [];
    let orderField: string | null = null;
    let orderAsc = true;
    let limitCount: number | null = null;
    let singleResult = false;

    const builder = {
      select: (fields: string = '*') => {
        selectFields = fields === '*' ? [] : fields.split(',').map(f => f.trim());
        return builder;
      },
      insert: (rows: unknown | unknown[]) => {
        const newRows = Array.isArray(rows) ? rows : [rows];
        data[table] = [...(data[table] || []), ...newRows];
        return builder;
      },
      update: (updates: Record<string, unknown>) => {
        data[table] = (data[table] || []).map((row: any) => {
          const matches = filters.every(f => row[f.field] === f.value);
          return matches ? { ...row, ...updates } : row;
        });
        return builder;
      },
      delete: () => {
        data[table] = (data[table] || []).filter((row: any) => {
          return !filters.every(f => row[f.field] === f.value);
        });
        return builder;
      },
      eq: (field: string, value: unknown) => {
        filters.push({ field, op: 'eq', value });
        return builder;
      },
      neq: (field: string, value: unknown) => {
        filters.push({ field, op: 'neq', value });
        return builder;
      },
      gt: (field: string, value: unknown) => {
        filters.push({ field, op: 'gt', value });
        return builder;
      },
      gte: (field: string, value: unknown) => {
        filters.push({ field, op: 'gte', value });
        return builder;
      },
      lt: (field: string, value: unknown) => {
        filters.push({ field, op: 'lt', value });
        return builder;
      },
      lte: (field: string, value: unknown) => {
        filters.push({ field, op: 'lte', value });
        return builder;
      },
      in: (field: string, values: unknown[]) => {
        filters.push({ field, op: 'in', value: values });
        return builder;
      },
      order: (field: string, options?: { ascending?: boolean }) => {
        orderField = field;
        orderAsc = options?.ascending ?? true;
        return builder;
      },
      limit: (count: number) => {
        limitCount = count;
        return builder;
      },
      single: () => {
        singleResult = true;
        return builder;
      },
      then: (resolve: (result: { data: unknown; error: null }) => void) => {
        let result = [...query];

        // Apply filters
        filters.forEach(f => {
          result = result.filter((row: any) => {
            switch (f.op) {
              case 'eq': return row[f.field] === f.value;
              case 'neq': return row[f.field] !== f.value;
              case 'gt': return row[f.field] > f.value;
              case 'gte': return row[f.field] >= f.value;
              case 'lt': return row[f.field] < f.value;
              case 'lte': return row[f.field] <= f.value;
              case 'in': return (f.value as unknown[]).includes(row[f.field]);
              default: return true;
            }
          });
        });

        // Apply ordering
        if (orderField) {
          result.sort((a: any, b: any) => {
            const aVal = a[orderField!];
            const bVal = b[orderField!];
            const cmp = aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
            return orderAsc ? cmp : -cmp;
          });
        }

        // Apply limit
        if (limitCount !== null) {
          result = result.slice(0, limitCount);
        }

        // Apply select fields
        if (selectFields.length > 0) {
          result = result.map((row: any) => {
            const selected: Record<string, unknown> = {};
            selectFields.forEach(f => {
              selected[f] = row[f];
            });
            return selected;
          });
        }

        const finalData = singleResult ? result[0] || null : result;
        resolve({ data: finalData, error: null });
      },
    };

    return builder;
  };

  return {
    from: (table: string) => createQueryBuilder(table),
    auth: {
      getSession: jest.fn().mockResolvedValue({ data: { session: null }, error: null }),
      getUser: jest.fn().mockResolvedValue({ data: { user: null }, error: null }),
      signInWithPassword: jest.fn().mockResolvedValue({ data: { user: null }, error: null }),
      signOut: jest.fn().mockResolvedValue({ error: null }),
      onAuthStateChange: jest.fn().mockReturnValue({ data: { subscription: { unsubscribe: jest.fn() } } }),
    },
    storage: {
      from: (bucket: string) => ({
        upload: jest.fn().mockResolvedValue({ data: { path: 'test-path' }, error: null }),
        download: jest.fn().mockResolvedValue({ data: new Blob(), error: null }),
        remove: jest.fn().mockResolvedValue({ data: null, error: null }),
        getPublicUrl: jest.fn().mockReturnValue({ data: { publicUrl: 'https://example.com/file' } }),
      }),
      listBuckets: jest.fn().mockResolvedValue({ data: [], error: null }),
    },
    functions: {
      invoke: jest.fn().mockResolvedValue({ data: null, error: null }),
    },
    _data: data,
    _seed: (table: string, rows: unknown[]) => {
      data[table] = rows;
    },
    _clear: () => {
      Object.keys(data).forEach(key => delete data[key]);
    },
  };
}

// ============================================================================
// DATABASE SEEDING
// ============================================================================

export function seedDatabase(
  supabaseMock: ReturnType<typeof createSupabaseMock>,
  config: DatabaseSeedConfig = {}
): MockDealScenario[] {
  const {
    deals = 5,
    stakeholdersPerDeal = 20,
    documents = 3,
    users = 5,
  } = config;

  const scenarios: MockDealScenario[] = [];

  // Create users
  const mockUsers = Array.from({ length: users }, (_, i) =>
    factories.user({ sequence: i + 1 })
  );
  supabaseMock._seed('users', mockUsers);

  // Create deals with stakeholders
  for (let i = 0; i < deals; i++) {
    const scenario = factories.scenario({
      stakeholderCount: stakeholdersPerDeal,
      documentCount: documents,
    });
    scenarios.push(scenario);
  }

  // Seed all data
  supabaseMock._seed('deals', scenarios.map(s => s.deal));
  supabaseMock._seed('stakeholders', scenarios.flatMap(s => s.stakeholders));
  supabaseMock._seed('waterfalls', scenarios.map(s => s.waterfall));
  supabaseMock._seed('documents', scenarios.flatMap(s => s.documents));
  supabaseMock._seed('payments', scenarios.flatMap(s => s.payments));

  return scenarios;
}

// ============================================================================
// INTEGRATION TEST SETUP
// ============================================================================

export function setupIntegrationTest(config?: DatabaseSeedConfig): IntegrationTestContext {
  const supabaseMock = createSupabaseMock();
  const scenarios = seedDatabase(supabaseMock, config);
  const apiMocks = new Map<string, jest.Mock>();

  // Mock Supabase import
  jest.mock('@/lib/supabase', () => ({
    supabase: supabaseMock,
  }));

  // Start API mocker
  apiMocker.start();

  // Setup common API mocks
  apiMocker.mockMany([
    {
      method: 'GET',
      path: '/api/health',
      response: { status: 'healthy' },
    },
    {
      method: 'POST',
      path: '/api/analytics',
      response: { success: true },
    },
  ]);

  const cleanup = () => {
    apiMocker.stop();
    apiMocker.reset();
    supabaseMock._clear();
    jest.clearAllMocks();
  };

  return {
    scenario: scenarios[0],
    apiMocks,
    cleanup,
  };
}

// ============================================================================
// STATE MANAGEMENT HELPERS
// ============================================================================

export function createMockStore<T extends Record<string, unknown>>(
  initialState: T
): {
  getState: () => T;
  setState: (partial: Partial<T>) => void;
  subscribe: (listener: (state: T) => void) => () => void;
  reset: () => void;
} {
  let state = { ...initialState };
  const listeners = new Set<(state: T) => void>();

  return {
    getState: () => state,
    setState: (partial: Partial<T>) => {
      state = { ...state, ...partial };
      listeners.forEach(listener => listener(state));
    },
    subscribe: (listener: (state: T) => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    reset: () => {
      state = { ...initialState };
      listeners.forEach(listener => listener(state));
    },
  };
}

// ============================================================================
// SERVICE MOCKING
// ============================================================================

export function mockService<T extends Record<string, (...args: unknown[]) => unknown>>(
  service: T
): { [K in keyof T]: jest.Mock } {
  const mocked = {} as { [K in keyof T]: jest.Mock };

  for (const key of Object.keys(service) as Array<keyof T>) {
    mocked[key] = jest.fn();
  }

  return mocked;
}

// ============================================================================
// EVENT SIMULATION
// ============================================================================

export function simulateNetworkError(): void {
  apiMocker.mock({
    method: 'GET',
    path: '/',
    response: { error: 'Network error' },
    status: 500,
  });
}

export function simulateSlowNetwork(delayMs: number = 3000): void {
  apiMocker.mock({
    method: 'GET',
    path: '/',
    response: {},
    delay: delayMs,
  });
}

export function simulateOffline(): void {
  Object.defineProperty(navigator, 'onLine', {
    value: false,
    writable: true,
  });
  window.dispatchEvent(new Event('offline'));
}

export function simulateOnline(): void {
  Object.defineProperty(navigator, 'onLine', {
    value: true,
    writable: true,
  });
  window.dispatchEvent(new Event('online'));
}

// ============================================================================
// ASSERTION HELPERS
// ============================================================================

export function expectApiCall(method: string, path: string): void {
  expect(apiMocker.wasCalledWith(method, path)).toBe(true);
}

export function expectApiCallCount(method: string, path: string, count: number): void {
  expect(apiMocker.getCallCount(method, path)).toBe(count);
}

export function expectNoApiCall(method: string, path: string): void {
  expect(apiMocker.wasCalledWith(method, path)).toBe(false);
}
