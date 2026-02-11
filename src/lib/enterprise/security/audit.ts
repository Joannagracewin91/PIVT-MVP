/**
 * Enterprise Audit Logging Module
 * 
 * Comprehensive audit trail for all system operations.
 * Supports compliance requirements (SOC 2, SOX, GDPR).
 */

import { supabase } from '@/lib/supabase';
import { getCurrentUser } from './auth';

// ============================================================================
// TYPES
// ============================================================================

export interface AuditEntry {
  id: string;
  timestamp: Date;
  eventType: AuditEventType;
  category: AuditCategory;
  severity: AuditSeverity;
  userId: string;
  userEmail: string;
  userRole: string;
  organizationId: string;
  resourceType?: string;
  resourceId?: string;
  action: string;
  description: string;
  metadata: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  sessionId?: string;
  correlationId?: string;
  previousValue?: unknown;
  newValue?: unknown;
  success: boolean;
  errorMessage?: string;
}

export type AuditEventType =
  // Authentication events
  | 'AUTH_LOGIN'
  | 'AUTH_LOGOUT'
  | 'AUTH_FAILED'
  | 'AUTH_MFA_ENABLED'
  | 'AUTH_MFA_DISABLED'
  | 'AUTH_PASSWORD_CHANGE'
  | 'AUTH_PASSWORD_RESET'
  | 'AUTH_SESSION_EXPIRED'
  // Deal events
  | 'DEAL_CREATE'
  | 'DEAL_UPDATE'
  | 'DEAL_DELETE'
  | 'DEAL_STATUS_CHANGE'
  | 'DEAL_CLOSE'
  | 'DEAL_ACCESS_GRANT'
  | 'DEAL_ACCESS_REVOKE'
  // Stakeholder events
  | 'STAKEHOLDER_CREATE'
  | 'STAKEHOLDER_UPDATE'
  | 'STAKEHOLDER_DELETE'
  | 'STAKEHOLDER_VERIFY'
  | 'STAKEHOLDER_KYC_COMPLETE'
  | 'STAKEHOLDER_BANK_CONNECT'
  // Payment events
  | 'PAYMENT_CREATE'
  | 'PAYMENT_APPROVE'
  | 'PAYMENT_REJECT'
  | 'PAYMENT_EXECUTE'
  | 'PAYMENT_COMPLETE'
  | 'PAYMENT_FAIL'
  | 'PAYMENT_REVERSE'
  // Document events
  | 'DOCUMENT_UPLOAD'
  | 'DOCUMENT_VIEW'
  | 'DOCUMENT_DOWNLOAD'
  | 'DOCUMENT_DELETE'
  | 'DOCUMENT_VERIFY'
  | 'DOCUMENT_EXTRACT'
  // Waterfall events
  | 'WATERFALL_CALCULATE'
  | 'WATERFALL_APPROVE'
  | 'WATERFALL_MODIFY'
  // Data events
  | 'DATA_EXPORT'
  | 'DATA_IMPORT'
  | 'DATA_BULK_UPDATE'
  | 'DATA_PURGE'
  // System events
  | 'SYSTEM_CONFIG_CHANGE'
  | 'SYSTEM_INTEGRATION_CONNECT'
  | 'SYSTEM_INTEGRATION_DISCONNECT'
  | 'SYSTEM_ERROR'
  // Security events
  | 'SECURITY_PERMISSION_CHANGE'
  | 'SECURITY_ROLE_CHANGE'
  | 'SECURITY_SUSPICIOUS_ACTIVITY'
  | 'SECURITY_RATE_LIMIT_EXCEEDED';

export type AuditCategory =
  | 'authentication'
  | 'authorization'
  | 'deal_management'
  | 'stakeholder_management'
  | 'payment_processing'
  | 'document_management'
  | 'waterfall_calculation'
  | 'data_operations'
  | 'system_administration'
  | 'security';

export type AuditSeverity = 'info' | 'warning' | 'error' | 'critical';

export interface AuditQuery {
  startDate?: Date;
  endDate?: Date;
  eventTypes?: AuditEventType[];
  categories?: AuditCategory[];
  severities?: AuditSeverity[];
  userId?: string;
  organizationId?: string;
  resourceType?: string;
  resourceId?: string;
  searchTerm?: string;
  limit?: number;
  offset?: number;
}

export interface AuditQueryResult {
  entries: AuditEntry[];
  total: number;
  hasMore: boolean;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const EVENT_CATEGORY_MAP: Record<AuditEventType, AuditCategory> = {
  AUTH_LOGIN: 'authentication',
  AUTH_LOGOUT: 'authentication',
  AUTH_FAILED: 'authentication',
  AUTH_MFA_ENABLED: 'authentication',
  AUTH_MFA_DISABLED: 'authentication',
  AUTH_PASSWORD_CHANGE: 'authentication',
  AUTH_PASSWORD_RESET: 'authentication',
  AUTH_SESSION_EXPIRED: 'authentication',
  DEAL_CREATE: 'deal_management',
  DEAL_UPDATE: 'deal_management',
  DEAL_DELETE: 'deal_management',
  DEAL_STATUS_CHANGE: 'deal_management',
  DEAL_CLOSE: 'deal_management',
  DEAL_ACCESS_GRANT: 'authorization',
  DEAL_ACCESS_REVOKE: 'authorization',
  STAKEHOLDER_CREATE: 'stakeholder_management',
  STAKEHOLDER_UPDATE: 'stakeholder_management',
  STAKEHOLDER_DELETE: 'stakeholder_management',
  STAKEHOLDER_VERIFY: 'stakeholder_management',
  STAKEHOLDER_KYC_COMPLETE: 'stakeholder_management',
  STAKEHOLDER_BANK_CONNECT: 'stakeholder_management',
  PAYMENT_CREATE: 'payment_processing',
  PAYMENT_APPROVE: 'payment_processing',
  PAYMENT_REJECT: 'payment_processing',
  PAYMENT_EXECUTE: 'payment_processing',
  PAYMENT_COMPLETE: 'payment_processing',
  PAYMENT_FAIL: 'payment_processing',
  PAYMENT_REVERSE: 'payment_processing',
  DOCUMENT_UPLOAD: 'document_management',
  DOCUMENT_VIEW: 'document_management',
  DOCUMENT_DOWNLOAD: 'document_management',
  DOCUMENT_DELETE: 'document_management',
  DOCUMENT_VERIFY: 'document_management',
  DOCUMENT_EXTRACT: 'document_management',
  WATERFALL_CALCULATE: 'waterfall_calculation',
  WATERFALL_APPROVE: 'waterfall_calculation',
  WATERFALL_MODIFY: 'waterfall_calculation',
  DATA_EXPORT: 'data_operations',
  DATA_IMPORT: 'data_operations',
  DATA_BULK_UPDATE: 'data_operations',
  DATA_PURGE: 'data_operations',
  SYSTEM_CONFIG_CHANGE: 'system_administration',
  SYSTEM_INTEGRATION_CONNECT: 'system_administration',
  SYSTEM_INTEGRATION_DISCONNECT: 'system_administration',
  SYSTEM_ERROR: 'system_administration',
  SECURITY_PERMISSION_CHANGE: 'security',
  SECURITY_ROLE_CHANGE: 'security',
  SECURITY_SUSPICIOUS_ACTIVITY: 'security',
  SECURITY_RATE_LIMIT_EXCEEDED: 'security',
};

const EVENT_SEVERITY_MAP: Record<AuditEventType, AuditSeverity> = {
  AUTH_LOGIN: 'info',
  AUTH_LOGOUT: 'info',
  AUTH_FAILED: 'warning',
  AUTH_MFA_ENABLED: 'info',
  AUTH_MFA_DISABLED: 'warning',
  AUTH_PASSWORD_CHANGE: 'info',
  AUTH_PASSWORD_RESET: 'warning',
  AUTH_SESSION_EXPIRED: 'info',
  DEAL_CREATE: 'info',
  DEAL_UPDATE: 'info',
  DEAL_DELETE: 'warning',
  DEAL_STATUS_CHANGE: 'info',
  DEAL_CLOSE: 'info',
  DEAL_ACCESS_GRANT: 'info',
  DEAL_ACCESS_REVOKE: 'warning',
  STAKEHOLDER_CREATE: 'info',
  STAKEHOLDER_UPDATE: 'info',
  STAKEHOLDER_DELETE: 'warning',
  STAKEHOLDER_VERIFY: 'info',
  STAKEHOLDER_KYC_COMPLETE: 'info',
  STAKEHOLDER_BANK_CONNECT: 'info',
  PAYMENT_CREATE: 'info',
  PAYMENT_APPROVE: 'info',
  PAYMENT_REJECT: 'warning',
  PAYMENT_EXECUTE: 'info',
  PAYMENT_COMPLETE: 'info',
  PAYMENT_FAIL: 'error',
  PAYMENT_REVERSE: 'warning',
  DOCUMENT_UPLOAD: 'info',
  DOCUMENT_VIEW: 'info',
  DOCUMENT_DOWNLOAD: 'info',
  DOCUMENT_DELETE: 'warning',
  DOCUMENT_VERIFY: 'info',
  DOCUMENT_EXTRACT: 'info',
  WATERFALL_CALCULATE: 'info',
  WATERFALL_APPROVE: 'info',
  WATERFALL_MODIFY: 'warning',
  DATA_EXPORT: 'info',
  DATA_IMPORT: 'info',
  DATA_BULK_UPDATE: 'warning',
  DATA_PURGE: 'critical',
  SYSTEM_CONFIG_CHANGE: 'warning',
  SYSTEM_INTEGRATION_CONNECT: 'info',
  SYSTEM_INTEGRATION_DISCONNECT: 'warning',
  SYSTEM_ERROR: 'error',
  SECURITY_PERMISSION_CHANGE: 'warning',
  SECURITY_ROLE_CHANGE: 'warning',
  SECURITY_SUSPICIOUS_ACTIVITY: 'critical',
  SECURITY_RATE_LIMIT_EXCEEDED: 'warning',
};

// ============================================================================
// AUDIT LOGGER
// ============================================================================

let correlationId: string | null = null;
let sessionId: string | null = null;

/**
 * Set correlation ID for request tracing
 */
export function setCorrelationId(id: string): void {
  correlationId = id;
}

/**
 * Set session ID for session tracking
 */
export function setSessionId(id: string): void {
  sessionId = id;
}

/**
 * Generate a new correlation ID
 */
export function generateCorrelationId(): string {
  return `corr_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
}

/**
 * Log an audit event
 */
export async function logAuditEvent(
  eventType: AuditEventType,
  action: string,
  options?: {
    resourceType?: string;
    resourceId?: string;
    description?: string;
    metadata?: Record<string, unknown>;
    previousValue?: unknown;
    newValue?: unknown;
    success?: boolean;
    errorMessage?: string;
  }
): Promise<void> {
  const user = getCurrentUser();
  
  const entry: Partial<AuditEntry> = {
    timestamp: new Date(),
    eventType,
    category: EVENT_CATEGORY_MAP[eventType],
    severity: options?.success === false ? 'error' : EVENT_SEVERITY_MAP[eventType],
    userId: user?.id || 'system',
    userEmail: user?.email || 'system',
    userRole: user?.role || 'system',
    organizationId: user?.organizationId || '',
    resourceType: options?.resourceType,
    resourceId: options?.resourceId,
    action,
    description: options?.description || generateDescription(eventType, action),
    metadata: options?.metadata || {},
    correlationId: correlationId || undefined,
    sessionId: sessionId || undefined,
    previousValue: options?.previousValue,
    newValue: options?.newValue,
    success: options?.success !== false,
    errorMessage: options?.errorMessage,
    ipAddress: getClientIP(),
    userAgent: getClientUserAgent(),
  };

  try {
    await supabase.from('audit_log').insert(entry);
  } catch (err) {
    // Fallback to console logging if database insert fails
    console.error('Failed to write audit log:', err);
    console.log('AUDIT:', JSON.stringify(entry));
  }

  // For critical events, also send to external monitoring
  if (entry.severity === 'critical') {
    await notifyCriticalEvent(entry as AuditEntry);
  }
}

/**
 * Log a deal event
 */
export async function logDealEvent(
  eventType: Extract<AuditEventType, `DEAL_${string}`>,
  dealId: string,
  dealName: string,
  options?: {
    previousValue?: unknown;
    newValue?: unknown;
    metadata?: Record<string, unknown>;
  }
): Promise<void> {
  await logAuditEvent(eventType, `${eventType} for deal "${dealName}"`, {
    resourceType: 'deal',
    resourceId: dealId,
    metadata: { dealName, ...options?.metadata },
    previousValue: options?.previousValue,
    newValue: options?.newValue,
  });
}

/**
 * Log a stakeholder event
 */
export async function logStakeholderEvent(
  eventType: Extract<AuditEventType, `STAKEHOLDER_${string}`>,
  stakeholderId: string,
  stakeholderName: string,
  dealId?: string,
  options?: {
    previousValue?: unknown;
    newValue?: unknown;
    metadata?: Record<string, unknown>;
  }
): Promise<void> {
  await logAuditEvent(eventType, `${eventType} for stakeholder "${stakeholderName}"`, {
    resourceType: 'stakeholder',
    resourceId: stakeholderId,
    metadata: { stakeholderName, dealId, ...options?.metadata },
    previousValue: options?.previousValue,
    newValue: options?.newValue,
  });
}

/**
 * Log a payment event
 */
export async function logPaymentEvent(
  eventType: Extract<AuditEventType, `PAYMENT_${string}`>,
  paymentId: string,
  amount: number,
  recipientName: string,
  options?: {
    dealId?: string;
    previousValue?: unknown;
    newValue?: unknown;
    metadata?: Record<string, unknown>;
    success?: boolean;
    errorMessage?: string;
  }
): Promise<void> {
  await logAuditEvent(eventType, `${eventType} for $${amount.toLocaleString()} to "${recipientName}"`, {
    resourceType: 'payment',
    resourceId: paymentId,
    metadata: { amount, recipientName, dealId: options?.dealId, ...options?.metadata },
    previousValue: options?.previousValue,
    newValue: options?.newValue,
    success: options?.success,
    errorMessage: options?.errorMessage,
  });
}

/**
 * Log a document event
 */
export async function logDocumentEvent(
  eventType: Extract<AuditEventType, `DOCUMENT_${string}`>,
  documentId: string,
  documentName: string,
  options?: {
    dealId?: string;
    metadata?: Record<string, unknown>;
  }
): Promise<void> {
  await logAuditEvent(eventType, `${eventType} for document "${documentName}"`, {
    resourceType: 'document',
    resourceId: documentId,
    metadata: { documentName, dealId: options?.dealId, ...options?.metadata },
  });
}

/**
 * Log a security event
 */
export async function logSecurityEvent(
  eventType: Extract<AuditEventType, `SECURITY_${string}`>,
  description: string,
  metadata?: Record<string, unknown>
): Promise<void> {
  await logAuditEvent(eventType, description, {
    metadata,
    description,
  });
}

// ============================================================================
// AUDIT QUERY
// ============================================================================

/**
 * Query audit log entries
 */
export async function queryAuditLog(query: AuditQuery): Promise<AuditQueryResult> {
  try {
    let dbQuery = supabase
      .from('audit_log')
      .select('*', { count: 'exact' });

    // Apply filters
    if (query.startDate) {
      dbQuery = dbQuery.gte('timestamp', query.startDate.toISOString());
    }
    if (query.endDate) {
      dbQuery = dbQuery.lte('timestamp', query.endDate.toISOString());
    }
    if (query.eventTypes?.length) {
      dbQuery = dbQuery.in('event_type', query.eventTypes);
    }
    if (query.categories?.length) {
      dbQuery = dbQuery.in('category', query.categories);
    }
    if (query.severities?.length) {
      dbQuery = dbQuery.in('severity', query.severities);
    }
    if (query.userId) {
      dbQuery = dbQuery.eq('user_id', query.userId);
    }
    if (query.organizationId) {
      dbQuery = dbQuery.eq('organization_id', query.organizationId);
    }
    if (query.resourceType) {
      dbQuery = dbQuery.eq('resource_type', query.resourceType);
    }
    if (query.resourceId) {
      dbQuery = dbQuery.eq('resource_id', query.resourceId);
    }
    if (query.searchTerm) {
      dbQuery = dbQuery.or(`action.ilike.%${query.searchTerm}%,description.ilike.%${query.searchTerm}%`);
    }

    // Apply pagination
    const limit = query.limit || 50;
    const offset = query.offset || 0;
    dbQuery = dbQuery
      .order('timestamp', { ascending: false })
      .range(offset, offset + limit - 1);

    const { data, error, count } = await dbQuery;

    if (error) throw error;

    const entries: AuditEntry[] = (data || []).map(row => ({
      id: row.id,
      timestamp: new Date(row.timestamp),
      eventType: row.event_type,
      category: row.category,
      severity: row.severity,
      userId: row.user_id,
      userEmail: row.user_email,
      userRole: row.user_role,
      organizationId: row.organization_id,
      resourceType: row.resource_type,
      resourceId: row.resource_id,
      action: row.action,
      description: row.description,
      metadata: row.metadata || {},
      ipAddress: row.ip_address,
      userAgent: row.user_agent,
      sessionId: row.session_id,
      correlationId: row.correlation_id,
      previousValue: row.previous_value,
      newValue: row.new_value,
      success: row.success,
      errorMessage: row.error_message,
    }));

    return {
      entries,
      total: count || 0,
      hasMore: (count || 0) > offset + limit,
    };
  } catch (err) {
    console.error('Failed to query audit log:', err);
    return { entries: [], total: 0, hasMore: false };
  }
}

/**
 * Export audit log to CSV
 */
export async function exportAuditLog(query: AuditQuery): Promise<string> {
  const result = await queryAuditLog({ ...query, limit: 10000 });
  
  const headers = [
    'Timestamp',
    'Event Type',
    'Category',
    'Severity',
    'User Email',
    'User Role',
    'Action',
    'Description',
    'Resource Type',
    'Resource ID',
    'Success',
    'Error Message',
  ];

  const rows = result.entries.map(entry => [
    entry.timestamp.toISOString(),
    entry.eventType,
    entry.category,
    entry.severity,
    entry.userEmail,
    entry.userRole,
    entry.action,
    entry.description,
    entry.resourceType || '',
    entry.resourceId || '',
    entry.success ? 'Yes' : 'No',
    entry.errorMessage || '',
  ]);

  const csv = [
    headers.join(','),
    ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')),
  ].join('\n');

  return csv;
}

/**
 * Get audit summary statistics
 */
export async function getAuditSummary(
  organizationId: string,
  days: number = 30
): Promise<{
  totalEvents: number;
  eventsByCategory: Record<AuditCategory, number>;
  eventsBySeverity: Record<AuditSeverity, number>;
  topUsers: { userId: string; userEmail: string; count: number }[];
  recentCritical: AuditEntry[];
}> {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const result = await queryAuditLog({
    organizationId,
    startDate,
    limit: 10000,
  });

  const eventsByCategory: Record<AuditCategory, number> = {
    authentication: 0,
    authorization: 0,
    deal_management: 0,
    stakeholder_management: 0,
    payment_processing: 0,
    document_management: 0,
    waterfall_calculation: 0,
    data_operations: 0,
    system_administration: 0,
    security: 0,
  };

  const eventsBySeverity: Record<AuditSeverity, number> = {
    info: 0,
    warning: 0,
    error: 0,
    critical: 0,
  };

  const userCounts: Map<string, { userId: string; userEmail: string; count: number }> = new Map();

  result.entries.forEach(entry => {
    eventsByCategory[entry.category]++;
    eventsBySeverity[entry.severity]++;

    const existing = userCounts.get(entry.userId);
    if (existing) {
      existing.count++;
    } else {
      userCounts.set(entry.userId, {
        userId: entry.userId,
        userEmail: entry.userEmail,
        count: 1,
      });
    }
  });

  const topUsers = Array.from(userCounts.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  const recentCritical = result.entries
    .filter(e => e.severity === 'critical')
    .slice(0, 10);

  return {
    totalEvents: result.total,
    eventsByCategory,
    eventsBySeverity,
    topUsers,
    recentCritical,
  };
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

function generateDescription(eventType: AuditEventType, action: string): string {
  return `${eventType.replace(/_/g, ' ').toLowerCase()}: ${action}`;
}

function getClientIP(): string {
  // In a real implementation, this would be set by the server
  return 'client';
}

function getClientUserAgent(): string {
  if (typeof navigator !== 'undefined') {
    return navigator.userAgent;
  }
  return 'unknown';
}

async function notifyCriticalEvent(entry: AuditEntry): Promise<void> {
  // Send to external monitoring/alerting system
  console.warn('CRITICAL AUDIT EVENT:', entry);
  
  // Could integrate with:
  // - PagerDuty
  // - Slack
  // - Email alerts
  // - Sentry
}

// ============================================================================
// AUDIT DECORATORS (for use with functions)
// ============================================================================

/**
 * Create an audited version of a function
 */
export function withAudit<T extends (...args: unknown[]) => Promise<unknown>>(
  fn: T,
  eventType: AuditEventType,
  options?: {
    getResourceId?: (...args: Parameters<T>) => string;
    getResourceType?: () => string;
    getDescription?: (...args: Parameters<T>) => string;
  }
): T {
  return (async (...args: Parameters<T>) => {
    const startTime = Date.now();
    let success = true;
    let errorMessage: string | undefined;
    let result: unknown;

    try {
      result = await fn(...args);
      return result;
    } catch (err) {
      success = false;
      errorMessage = err instanceof Error ? err.message : 'Unknown error';
      throw err;
    } finally {
      await logAuditEvent(eventType, options?.getDescription?.(...args) || eventType, {
        resourceId: options?.getResourceId?.(...args),
        resourceType: options?.getResourceType?.(),
        success,
        errorMessage,
        metadata: {
          duration: Date.now() - startTime,
          args: args.map(arg => typeof arg === 'object' ? '[object]' : arg),
        },
      });
    }
  }) as T;
}
