/**
 * Enterprise Data Integrity Module
 * 
 * Ensures data consistency and integrity across the application.
 * Includes checksums, change tracking, and conflict resolution.
 */

import { supabase } from '@/lib/supabase';
import { logAuditEvent } from '../security/audit';

// ============================================================================
// TYPES
// ============================================================================

export interface IntegrityCheck {
  id: string;
  name: string;
  description: string;
  check: () => Promise<IntegrityCheckResult>;
  fix?: () => Promise<IntegrityFixResult>;
  severity: 'critical' | 'high' | 'medium' | 'low';
}

export interface IntegrityCheckResult {
  passed: boolean;
  issues: IntegrityIssue[];
  metadata?: Record<string, unknown>;
}

export interface IntegrityIssue {
  type: string;
  description: string;
  affectedRecords: string[];
  suggestedFix?: string;
}

export interface IntegrityFixResult {
  success: boolean;
  fixedCount: number;
  failedCount: number;
  errors: string[];
}

export interface ChangeRecord {
  id: string;
  entityType: string;
  entityId: string;
  operation: 'create' | 'update' | 'delete';
  previousValue: unknown;
  newValue: unknown;
  changedBy: string;
  changedAt: Date;
  checksum: string;
}

export interface ConflictResolution {
  strategy: 'last_write_wins' | 'first_write_wins' | 'merge' | 'manual';
  resolver?: (local: unknown, remote: unknown) => unknown;
}

// ============================================================================
// CHECKSUM UTILITIES
// ============================================================================

/**
 * Calculate checksum for an object
 */
export function calculateChecksum(data: unknown): string {
  const str = JSON.stringify(data, Object.keys(data as object).sort());
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash).toString(16).padStart(8, '0');
}

/**
 * Verify data integrity using checksum
 */
export function verifyChecksum(data: unknown, expectedChecksum: string): boolean {
  const actualChecksum = calculateChecksum(data);
  return actualChecksum === expectedChecksum;
}

/**
 * Add checksum to data
 */
export function addChecksum<T extends object>(data: T): T & { _checksum: string } {
  const checksum = calculateChecksum(data);
  return { ...data, _checksum: checksum };
}

/**
 * Verify and strip checksum from data
 */
export function verifyAndStripChecksum<T extends { _checksum?: string }>(
  data: T
): { valid: boolean; data: Omit<T, '_checksum'> } {
  const { _checksum, ...rest } = data;
  
  if (!_checksum) {
    return { valid: true, data: rest as Omit<T, '_checksum'> };
  }
  
  const valid = verifyChecksum(rest, _checksum);
  return { valid, data: rest as Omit<T, '_checksum'> };
}

// ============================================================================
// CHANGE TRACKING
// ============================================================================

const changeHistory: Map<string, ChangeRecord[]> = new Map();
const MAX_HISTORY_PER_ENTITY = 100;

/**
 * Track a change to an entity
 */
export function trackChange(
  entityType: string,
  entityId: string,
  operation: ChangeRecord['operation'],
  previousValue: unknown,
  newValue: unknown,
  changedBy: string
): ChangeRecord {
  const record: ChangeRecord = {
    id: `change_${Date.now()}_${Math.random().toString(36).slice(2)}`,
    entityType,
    entityId,
    operation,
    previousValue,
    newValue,
    changedBy,
    changedAt: new Date(),
    checksum: calculateChecksum(newValue),
  };

  const key = `${entityType}:${entityId}`;
  const history = changeHistory.get(key) || [];
  history.push(record);

  // Limit history size
  if (history.length > MAX_HISTORY_PER_ENTITY) {
    history.shift();
  }

  changeHistory.set(key, history);

  return record;
}

/**
 * Get change history for an entity
 */
export function getChangeHistory(
  entityType: string,
  entityId: string
): ChangeRecord[] {
  const key = `${entityType}:${entityId}`;
  return changeHistory.get(key) || [];
}

/**
 * Get the previous value of an entity
 */
export function getPreviousValue(
  entityType: string,
  entityId: string
): unknown | null {
  const history = getChangeHistory(entityType, entityId);
  if (history.length < 2) return null;
  return history[history.length - 2].newValue;
}

/**
 * Revert to a previous version
 */
export function revertToVersion(
  entityType: string,
  entityId: string,
  changeId: string
): unknown | null {
  const history = getChangeHistory(entityType, entityId);
  const targetChange = history.find(c => c.id === changeId);
  
  if (!targetChange) return null;
  
  return targetChange.newValue;
}

// ============================================================================
// CONFLICT RESOLUTION
// ============================================================================

/**
 * Detect conflicts between local and remote data
 */
export function detectConflict(
  local: { _checksum?: string; updatedAt?: Date },
  remote: { _checksum?: string; updatedAt?: Date }
): boolean {
  // If checksums match, no conflict
  if (local._checksum && remote._checksum && local._checksum === remote._checksum) {
    return false;
  }

  // If remote is newer, there's a conflict
  if (local.updatedAt && remote.updatedAt) {
    return new Date(remote.updatedAt) > new Date(local.updatedAt);
  }

  // Default to conflict if we can't determine
  return true;
}

/**
 * Resolve a conflict between local and remote data
 */
export function resolveConflict<T>(
  local: T,
  remote: T,
  resolution: ConflictResolution
): T {
  switch (resolution.strategy) {
    case 'last_write_wins':
      return remote;
    
    case 'first_write_wins':
      return local;
    
    case 'merge':
      if (resolution.resolver) {
        return resolution.resolver(local, remote) as T;
      }
      // Default merge: prefer remote for conflicts
      return { ...local, ...remote };
    
    case 'manual':
      throw new Error('Manual conflict resolution required');
    
    default:
      return remote;
  }
}

/**
 * Deep merge two objects
 */
export function deepMerge<T extends object>(local: T, remote: T): T {
  const result = { ...local };

  for (const key of Object.keys(remote) as (keyof T)[]) {
    const localValue = local[key];
    const remoteValue = remote[key];

    if (
      typeof localValue === 'object' &&
      localValue !== null &&
      typeof remoteValue === 'object' &&
      remoteValue !== null &&
      !Array.isArray(localValue) &&
      !Array.isArray(remoteValue)
    ) {
      result[key] = deepMerge(
        localValue as object,
        remoteValue as object
      ) as T[keyof T];
    } else if (remoteValue !== undefined) {
      result[key] = remoteValue;
    }
  }

  return result;
}

// ============================================================================
// INTEGRITY CHECKS
// ============================================================================

const integrityChecks: Map<string, IntegrityCheck> = new Map();

/**
 * Register an integrity check
 */
export function registerIntegrityCheck(check: IntegrityCheck): void {
  integrityChecks.set(check.id, check);
}

/**
 * Run all integrity checks
 */
export async function runAllIntegrityChecks(): Promise<{
  passed: boolean;
  results: Map<string, IntegrityCheckResult>;
}> {
  const results = new Map<string, IntegrityCheckResult>();
  let allPassed = true;

  for (const [id, check] of integrityChecks) {
    try {
      const result = await check.check();
      results.set(id, result);
      
      if (!result.passed) {
        allPassed = false;
        
        // Log integrity issue
        await logAuditEvent('SYSTEM_ERROR', `Integrity check failed: ${check.name}`, {
          metadata: {
            checkId: id,
            issues: result.issues,
          },
        });
      }
    } catch (error) {
      results.set(id, {
        passed: false,
        issues: [{
          type: 'check_error',
          description: `Check failed with error: ${error}`,
          affectedRecords: [],
        }],
      });
      allPassed = false;
    }
  }

  return { passed: allPassed, results };
}

/**
 * Run a specific integrity check
 */
export async function runIntegrityCheck(
  checkId: string
): Promise<IntegrityCheckResult | null> {
  const check = integrityChecks.get(checkId);
  if (!check) return null;
  
  return check.check();
}

/**
 * Fix integrity issues
 */
export async function fixIntegrityIssues(
  checkId: string
): Promise<IntegrityFixResult | null> {
  const check = integrityChecks.get(checkId);
  if (!check || !check.fix) return null;
  
  return check.fix();
}

// ============================================================================
// BUILT-IN INTEGRITY CHECKS
// ============================================================================

// Check ownership totals
registerIntegrityCheck({
  id: 'ownership_totals',
  name: 'Stakeholder Ownership Totals',
  description: 'Verify that stakeholder ownership totals 100% per deal',
  severity: 'critical',
  check: async () => {
    const issues: IntegrityIssue[] = [];

    try {
      const { data: deals } = await supabase
        .from('deals')
        .select('id, name');

      if (!deals) {
        return { passed: true, issues: [] };
      }

      for (const deal of deals) {
        const { data: stakeholders } = await supabase
          .from('stakeholders')
          .select('id, name, ownership_percentage')
          .eq('deal_id', deal.id);

        if (!stakeholders) continue;

        const total = stakeholders.reduce(
          (sum, s) => sum + (s.ownership_percentage || 0),
          0
        );

        if (Math.abs(total - 100) > 0.01) {
          issues.push({
            type: 'ownership_mismatch',
            description: `Deal "${deal.name}" has ${total.toFixed(4)}% total ownership`,
            affectedRecords: [deal.id],
            suggestedFix: 'Adjust stakeholder ownership percentages to total 100%',
          });
        }
      }
    } catch (error) {
      issues.push({
        type: 'check_error',
        description: `Failed to check ownership totals: ${error}`,
        affectedRecords: [],
      });
    }

    return {
      passed: issues.length === 0,
      issues,
    };
  },
});

// Check orphaned records
registerIntegrityCheck({
  id: 'orphaned_stakeholders',
  name: 'Orphaned Stakeholders',
  description: 'Find stakeholders without a valid deal',
  severity: 'high',
  check: async () => {
    const issues: IntegrityIssue[] = [];

    try {
      const { data: stakeholders } = await supabase
        .from('stakeholders')
        .select('id, name, deal_id');

      const { data: deals } = await supabase
        .from('deals')
        .select('id');

      if (!stakeholders || !deals) {
        return { passed: true, issues: [] };
      }

      const dealIds = new Set(deals.map(d => d.id));
      const orphaned = stakeholders.filter(s => !dealIds.has(s.deal_id));

      if (orphaned.length > 0) {
        issues.push({
          type: 'orphaned_records',
          description: `Found ${orphaned.length} stakeholders without valid deals`,
          affectedRecords: orphaned.map(s => s.id),
          suggestedFix: 'Delete orphaned stakeholders or reassign to valid deals',
        });
      }
    } catch (error) {
      issues.push({
        type: 'check_error',
        description: `Failed to check orphaned stakeholders: ${error}`,
        affectedRecords: [],
      });
    }

    return {
      passed: issues.length === 0,
      issues,
    };
  },
});

// Check payment totals
registerIntegrityCheck({
  id: 'payment_totals',
  name: 'Payment Totals Match Consideration',
  description: 'Verify that completed payments match deal consideration',
  severity: 'critical',
  check: async () => {
    const issues: IntegrityIssue[] = [];

    try {
      const { data: deals } = await supabase
        .from('deals')
        .select('id, name, total_consideration')
        .eq('status', 'closed');

      if (!deals) {
        return { passed: true, issues: [] };
      }

      for (const deal of deals) {
        const { data: payments } = await supabase
          .from('payments')
          .select('id, amount')
          .eq('deal_id', deal.id)
          .eq('status', 'completed');

        if (!payments) continue;

        const total = payments.reduce((sum, p) => sum + (p.amount || 0), 0);

        if (Math.abs(total - deal.total_consideration) > 0.01) {
          issues.push({
            type: 'payment_mismatch',
            description: `Deal "${deal.name}" has $${total.toLocaleString()} in payments but $${deal.total_consideration.toLocaleString()} consideration`,
            affectedRecords: [deal.id],
            suggestedFix: 'Review and reconcile payment records',
          });
        }
      }
    } catch (error) {
      issues.push({
        type: 'check_error',
        description: `Failed to check payment totals: ${error}`,
        affectedRecords: [],
      });
    }

    return {
      passed: issues.length === 0,
      issues,
    };
  },
});

// Check duplicate stakeholders
registerIntegrityCheck({
  id: 'duplicate_stakeholders',
  name: 'Duplicate Stakeholders',
  description: 'Find potential duplicate stakeholders within deals',
  severity: 'medium',
  check: async () => {
    const issues: IntegrityIssue[] = [];

    try {
      const { data: deals } = await supabase
        .from('deals')
        .select('id, name');

      if (!deals) {
        return { passed: true, issues: [] };
      }

      for (const deal of deals) {
        const { data: stakeholders } = await supabase
          .from('stakeholders')
          .select('id, name, email, tax_id')
          .eq('deal_id', deal.id);

        if (!stakeholders) continue;

        // Check for duplicate emails
        const emails = new Map<string, string[]>();
        stakeholders.forEach(s => {
          if (s.email) {
            const key = s.email.toLowerCase();
            if (!emails.has(key)) emails.set(key, []);
            emails.get(key)!.push(s.id);
          }
        });

        for (const [email, ids] of emails) {
          if (ids.length > 1) {
            issues.push({
              type: 'duplicate_email',
              description: `Deal "${deal.name}" has ${ids.length} stakeholders with email ${email}`,
              affectedRecords: ids,
              suggestedFix: 'Merge duplicate stakeholder records',
            });
          }
        }

        // Check for duplicate tax IDs
        const taxIds = new Map<string, string[]>();
        stakeholders.forEach(s => {
          if (s.tax_id) {
            if (!taxIds.has(s.tax_id)) taxIds.set(s.tax_id, []);
            taxIds.get(s.tax_id)!.push(s.id);
          }
        });

        for (const [taxId, ids] of taxIds) {
          if (ids.length > 1) {
            issues.push({
              type: 'duplicate_tax_id',
              description: `Deal "${deal.name}" has ${ids.length} stakeholders with tax ID ${taxId}`,
              affectedRecords: ids,
              suggestedFix: 'Merge duplicate stakeholder records',
            });
          }
        }
      }
    } catch (error) {
      issues.push({
        type: 'check_error',
        description: `Failed to check duplicate stakeholders: ${error}`,
        affectedRecords: [],
      });
    }

    return {
      passed: issues.length === 0,
      issues,
    };
  },
});

// ============================================================================
// TRANSACTION SUPPORT
// ============================================================================

/**
 * Execute operations in a transaction-like manner
 */
export async function withTransaction<T>(
  operations: () => Promise<T>,
  rollback: () => Promise<void>
): Promise<T> {
  try {
    return await operations();
  } catch (error) {
    await rollback();
    throw error;
  }
}

/**
 * Create a savepoint for rollback
 */
export function createSavepoint<T>(data: T): { data: T; restore: () => T } {
  const snapshot = JSON.parse(JSON.stringify(data));
  return {
    data: snapshot,
    restore: () => JSON.parse(JSON.stringify(snapshot)),
  };
}
