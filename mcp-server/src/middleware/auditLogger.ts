/**
 * PIVT MCP Audit Logger
 * Comprehensive audit logging for compliance and security
 */

import { v4 as uuidv4 } from 'uuid';

interface AuditEntry {
  id: string;
  timestamp: string;
  action: string;
  entityType: string;
  entityId: string;
  userId: string;
  organizationId: string;
  dealId?: string;
  details: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  result: 'success' | 'failure';
  errorMessage?: string;
  duration?: number;
}

export class AuditLogger {
  private entries: AuditEntry[] = [];
  private maxEntries: number;

  constructor(options: { maxEntries?: number } = {}) {
    this.maxEntries = options.maxEntries || 100000;
  }

  /**
   * Log an audit entry
   */
  log(entry: Omit<AuditEntry, 'id' | 'timestamp'>): AuditEntry {
    const auditEntry: AuditEntry = {
      id: uuidv4(),
      timestamp: new Date().toISOString(),
      ...entry
    };

    this.entries.push(auditEntry);

    // Trim old entries if over limit
    if (this.entries.length > this.maxEntries) {
      this.entries = this.entries.slice(-this.maxEntries);
    }

    // In production, this would also write to database/external logging service
    console.error(`[AUDIT] ${auditEntry.action} ${auditEntry.entityType}:${auditEntry.entityId} by ${auditEntry.userId} - ${auditEntry.result}`);

    return auditEntry;
  }

  /**
   * Log tool call
   */
  logToolCall(
    toolName: string,
    args: Record<string, any>,
    userId: string,
    organizationId: string,
    result: 'success' | 'failure',
    duration: number,
    errorMessage?: string
  ): AuditEntry {
    return this.log({
      action: 'tool_call',
      entityType: 'tool',
      entityId: toolName,
      userId,
      organizationId,
      dealId: args.dealId,
      details: {
        arguments: this.sanitizeArgs(args),
        toolName
      },
      result,
      duration,
      errorMessage
    });
  }

  /**
   * Log resource access
   */
  logResourceAccess(
    uri: string,
    userId: string,
    organizationId: string,
    result: 'success' | 'failure'
  ): AuditEntry {
    return this.log({
      action: 'resource_read',
      entityType: 'resource',
      entityId: uri,
      userId,
      organizationId,
      details: { uri },
      result
    });
  }

  /**
   * Log authentication event
   */
  logAuth(
    event: 'login' | 'logout' | 'token_refresh' | 'api_key_used',
    userId: string,
    organizationId: string,
    result: 'success' | 'failure',
    details?: Record<string, any>
  ): AuditEntry {
    return this.log({
      action: `auth_${event}`,
      entityType: 'auth',
      entityId: userId,
      userId,
      organizationId,
      details: details || {},
      result
    });
  }

  /**
   * Log sensitive data access
   */
  logSensitiveAccess(
    dataType: 'wire_instructions' | 'tax_id' | 'bank_account',
    entityId: string,
    userId: string,
    organizationId: string,
    dealId: string,
    action: 'view' | 'decrypt' | 'export'
  ): AuditEntry {
    return this.log({
      action: `sensitive_${action}`,
      entityType: dataType,
      entityId,
      userId,
      organizationId,
      dealId,
      details: { dataType, action },
      result: 'success'
    });
  }

  /**
   * Query audit log
   */
  query(filters: {
    dealId?: string;
    userId?: string;
    organizationId?: string;
    action?: string;
    entityType?: string;
    startDate?: string;
    endDate?: string;
    limit?: number;
  }): AuditEntry[] {
    let results = [...this.entries];

    if (filters.dealId) {
      results = results.filter(e => e.dealId === filters.dealId);
    }
    if (filters.userId) {
      results = results.filter(e => e.userId === filters.userId);
    }
    if (filters.organizationId) {
      results = results.filter(e => e.organizationId === filters.organizationId);
    }
    if (filters.action) {
      results = results.filter(e => e.action === filters.action);
    }
    if (filters.entityType) {
      results = results.filter(e => e.entityType === filters.entityType);
    }
    if (filters.startDate) {
      results = results.filter(e => e.timestamp >= filters.startDate!);
    }
    if (filters.endDate) {
      results = results.filter(e => e.timestamp <= filters.endDate!);
    }

    // Sort by timestamp descending
    results.sort((a, b) => b.timestamp.localeCompare(a.timestamp));

    // Apply limit
    if (filters.limit) {
      results = results.slice(0, filters.limit);
    }

    return results;
  }

  /**
   * Export audit log for compliance
   */
  export(filters: {
    dealId?: string;
    startDate?: string;
    endDate?: string;
  }): { entries: AuditEntry[]; exportedAt: string; hash: string } {
    const entries = this.query(filters);
    const exportedAt = new Date().toISOString();
    
    // Generate hash for tamper detection
    const crypto = require('crypto');
    const hash = crypto
      .createHash('sha256')
      .update(JSON.stringify(entries) + exportedAt)
      .digest('hex');

    return {
      entries,
      exportedAt,
      hash
    };
  }

  /**
   * Sanitize arguments to remove sensitive data
   */
  private sanitizeArgs(args: Record<string, any>): Record<string, any> {
    const sanitized = { ...args };
    
    // Remove sensitive fields
    const sensitiveFields = ['content', 'password', 'apiKey', 'token', 'accountNumber', 'routingNumber', 'taxId'];
    
    for (const field of sensitiveFields) {
      if (sanitized[field]) {
        sanitized[field] = '[REDACTED]';
      }
    }

    return sanitized;
  }

  /**
   * Get statistics
   */
  getStats(): {
    totalEntries: number;
    entriesByAction: Record<string, number>;
    entriesByResult: Record<string, number>;
    recentActivity: AuditEntry[];
  } {
    const entriesByAction: Record<string, number> = {};
    const entriesByResult: Record<string, number> = { success: 0, failure: 0 };

    for (const entry of this.entries) {
      entriesByAction[entry.action] = (entriesByAction[entry.action] || 0) + 1;
      entriesByResult[entry.result]++;
    }

    return {
      totalEntries: this.entries.length,
      entriesByAction,
      entriesByResult,
      recentActivity: this.entries.slice(-10).reverse()
    };
  }
}

export default AuditLogger;
