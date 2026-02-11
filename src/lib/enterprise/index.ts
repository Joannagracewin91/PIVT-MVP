/**
 * PIVT Enterprise Module
 * 
 * Comprehensive enterprise-grade infrastructure for:
 * - Security (Authentication, Authorization, Audit Logging)
 * - Error Handling (Resilience, Circuit Breakers, Recovery)
 * - Data Validation (Schemas, Business Rules, Integrity)
 * - Monitoring (Logging, Metrics, Health Checks, Alerts)
 * - Performance (Caching, Lazy Loading, Virtualization)
 * - Testing (Mock Factories, Test Utilities, E2E Framework)
 * - Code Quality (Type Utilities, Design Patterns, Guards)
 * - Database (Query Builder, Connection Pool, Transactions)
 * - API (Client, Batching, Interceptors, React Hooks)
 */

// ============================================================================
// SECURITY
// ============================================================================

export * from './security';
export * from './security/auth';
export * from './security/rbac';
export * from './security/audit';
export * from './security/session';
export * from './security/rateLimit';
export * from './security/sanitization';

// ============================================================================
// ERROR HANDLING
// ============================================================================

export * from './errors';
export * from './errors/types';
export * from './errors/handlers';
export * from './errors/boundaries';
export * from './errors/retry';
export * from './errors/circuitBreaker';
export * from './errors/recovery';

// ============================================================================
// VALIDATION
// ============================================================================

export * from './validation';
export * from './validation/schemas';
export * from './validation/validators';
export * from './validation/rules';
export * from './validation/integrity';
export * from './validation/hooks';

// ============================================================================
// MONITORING
// ============================================================================

export * from './monitoring';
export * from './monitoring/logger';
export * from './monitoring/metrics';
export * from './monitoring/health';
export * from './monitoring/alerts';
export * from './monitoring/analytics';
export * from './monitoring/tracing';

// ============================================================================
// PERFORMANCE
// ============================================================================

export * from './performance';
export * from './performance/cache';
export * from './performance/lazyLoad';
export * from './performance/prefetch';
export * from './performance/virtualization';
export * from './performance/optimization';

// ============================================================================
// TESTING
// ============================================================================

export * from './testing';
export * from './testing/mockFactories';
export * from './testing/testUtils';
export * from './testing/integrationHelpers';
export * from './testing/e2eFramework';
export * from './testing/assertions';

// ============================================================================
// CODE QUALITY
// ============================================================================

export * from './quality';
export * from './quality/types';
export * from './quality/patterns';
export * from './quality/guards';
export * from './quality/utils';

// ============================================================================
// DATABASE
// ============================================================================

export * from './database';
export * from './database/queryBuilder';
export * from './database/connectionPool';
export * from './database/transactions';
export * from './database/dataAccess';
export * from './database/migrations';

// ============================================================================
// API
// ============================================================================

export * from './api';
export * from './api/client';
export * from './api/batch';
export * from './api/interceptors';
export * from './api/hooks';

// ============================================================================
// VERSION INFO
// ============================================================================

export const ENTERPRISE_VERSION = '1.0.0';
export const ENTERPRISE_BUILD_DATE = new Date().toISOString();

export interface EnterpriseInfo {
  version: string;
  buildDate: string;
  modules: string[];
}

export function getEnterpriseInfo(): EnterpriseInfo {
  return {
    version: ENTERPRISE_VERSION,
    buildDate: ENTERPRISE_BUILD_DATE,
    modules: [
      'security',
      'errors',
      'validation',
      'monitoring',
      'performance',
      'testing',
      'quality',
      'database',
      'api',
    ],
  };
}
