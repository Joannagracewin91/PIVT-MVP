/**
 * Enterprise Role-Based Access Control (RBAC) Module
 * 
 * Provides fine-grained access control for enterprise applications.
 * Supports resource-level permissions, deal-specific access, and audit trails.
 */

import { supabase } from '@/lib/supabase';
import { getCurrentUser, Permission, UserRole, hasPermission } from './auth';

// ============================================================================
// TYPES
// ============================================================================

export interface ResourceAccess {
  resourceType: ResourceType;
  resourceId: string;
  permissions: ResourcePermission[];
  grantedBy: string;
  grantedAt: Date;
  expiresAt?: Date;
  conditions?: AccessCondition[];
}

export type ResourceType = 
  | 'deal'
  | 'stakeholder'
  | 'document'
  | 'payment'
  | 'waterfall'
  | 'report'
  | 'organization';

export type ResourcePermission =
  | 'view'
  | 'edit'
  | 'delete'
  | 'approve'
  | 'execute'
  | 'share'
  | 'export';

export interface AccessCondition {
  type: 'time_range' | 'ip_whitelist' | 'deal_status' | 'amount_limit';
  value: unknown;
}

export interface AccessCheckResult {
  allowed: boolean;
  reason?: string;
  requiredPermissions?: Permission[];
  missingPermissions?: Permission[];
}

export interface DealAccess {
  dealId: string;
  userId: string;
  role: DealRole;
  permissions: ResourcePermission[];
  assignedAt: Date;
  assignedBy: string;
}

export type DealRole =
  | 'deal_owner'
  | 'deal_manager'
  | 'deal_participant'
  | 'deal_viewer'
  | 'external_party';

// ============================================================================
// CONSTANTS
// ============================================================================

// Deal role permissions mapping
const DEAL_ROLE_PERMISSIONS: Record<DealRole, ResourcePermission[]> = {
  deal_owner: ['view', 'edit', 'delete', 'approve', 'execute', 'share', 'export'],
  deal_manager: ['view', 'edit', 'approve', 'share', 'export'],
  deal_participant: ['view', 'edit', 'export'],
  deal_viewer: ['view', 'export'],
  external_party: ['view'],
};

// Resource type to permission mapping
const RESOURCE_PERMISSION_MAP: Record<ResourceType, Permission[]> = {
  deal: ['deal:read', 'deal:update', 'deal:delete', 'deal:approve'],
  stakeholder: ['stakeholder:read', 'stakeholder:update', 'stakeholder:delete', 'stakeholder:verify'],
  document: ['document:read', 'document:upload', 'document:delete', 'document:verify'],
  payment: ['payment:read', 'payment:create', 'payment:approve', 'payment:execute'],
  waterfall: ['waterfall:calculate', 'waterfall:approve'],
  report: ['audit:read', 'audit:export'],
  organization: ['settings:read', 'settings:update', 'users:manage'],
};

// ============================================================================
// ACCESS CONTROL FUNCTIONS
// ============================================================================

/**
 * Check if user can access a specific resource
 */
export async function canAccessResource(
  resourceType: ResourceType,
  resourceId: string,
  requiredPermission: ResourcePermission
): Promise<AccessCheckResult> {
  const user = getCurrentUser();
  
  if (!user) {
    return {
      allowed: false,
      reason: 'User not authenticated',
    };
  }

  // Super admins have full access
  if (user.role === 'super_admin') {
    return { allowed: true };
  }

  // Check global permissions first
  const globalPermissions = RESOURCE_PERMISSION_MAP[resourceType];
  const hasGlobalAccess = globalPermissions.some(p => hasPermission(p));

  if (!hasGlobalAccess) {
    return {
      allowed: false,
      reason: 'Insufficient global permissions',
      requiredPermissions: globalPermissions,
      missingPermissions: globalPermissions.filter(p => !hasPermission(p)),
    };
  }

  // Check resource-specific access
  const resourceAccess = await getResourceAccess(user.id, resourceType, resourceId);
  
  if (!resourceAccess) {
    // Check if user has organization-wide access
    const orgAccess = await checkOrganizationAccess(user.organizationId, resourceType, resourceId);
    if (!orgAccess) {
      return {
        allowed: false,
        reason: 'No access to this specific resource',
      };
    }
  }

  // Check if specific permission is granted
  if (resourceAccess && !resourceAccess.permissions.includes(requiredPermission)) {
    return {
      allowed: false,
      reason: `Missing '${requiredPermission}' permission for this resource`,
    };
  }

  // Check access conditions
  if (resourceAccess?.conditions) {
    const conditionResult = evaluateConditions(resourceAccess.conditions);
    if (!conditionResult.passed) {
      return {
        allowed: false,
        reason: conditionResult.reason,
      };
    }
  }

  // Check expiration
  if (resourceAccess?.expiresAt && new Date(resourceAccess.expiresAt) < new Date()) {
    return {
      allowed: false,
      reason: 'Access has expired',
    };
  }

  return { allowed: true };
}

/**
 * Check if user can access a deal
 */
export async function canAccessDeal(
  dealId: string,
  requiredPermission: ResourcePermission
): Promise<AccessCheckResult> {
  const user = getCurrentUser();
  
  if (!user) {
    return {
      allowed: false,
      reason: 'User not authenticated',
    };
  }

  // Super admins have full access
  if (user.role === 'super_admin') {
    return { allowed: true };
  }

  // Get deal access for user
  const dealAccess = await getDealAccess(dealId, user.id);
  
  if (!dealAccess) {
    // Check organization-level access
    const orgAccess = await checkOrganizationDealAccess(user.organizationId, dealId);
    if (!orgAccess) {
      return {
        allowed: false,
        reason: 'No access to this deal',
      };
    }
    return { allowed: true };
  }

  // Check if deal role grants required permission
  const rolePermissions = DEAL_ROLE_PERMISSIONS[dealAccess.role];
  if (!rolePermissions.includes(requiredPermission)) {
    return {
      allowed: false,
      reason: `Your deal role '${dealAccess.role}' does not have '${requiredPermission}' permission`,
    };
  }

  return { allowed: true };
}

/**
 * Grant access to a resource
 */
export async function grantResourceAccess(
  userId: string,
  resourceType: ResourceType,
  resourceId: string,
  permissions: ResourcePermission[],
  options?: {
    expiresAt?: Date;
    conditions?: AccessCondition[];
  }
): Promise<{ success: boolean; error?: string }> {
  const currentUser = getCurrentUser();
  
  if (!currentUser) {
    return { success: false, error: 'Not authenticated' };
  }

  // Check if current user can grant access
  const canGrant = await canGrantAccess(currentUser.id, resourceType, resourceId);
  if (!canGrant) {
    return { success: false, error: 'Insufficient permissions to grant access' };
  }

  try {
    const { error } = await supabase.from('resource_access').insert({
      user_id: userId,
      resource_type: resourceType,
      resource_id: resourceId,
      permissions,
      granted_by: currentUser.id,
      granted_at: new Date().toISOString(),
      expires_at: options?.expiresAt?.toISOString(),
      conditions: options?.conditions,
    });

    if (error) throw error;

    // Log access grant
    await logAccessChange('GRANT', {
      userId,
      resourceType,
      resourceId,
      permissions,
      grantedBy: currentUser.id,
    });

    return { success: true };
  } catch (err) {
    console.error('Failed to grant access:', err);
    return { success: false, error: 'Failed to grant access' };
  }
}

/**
 * Revoke access to a resource
 */
export async function revokeResourceAccess(
  userId: string,
  resourceType: ResourceType,
  resourceId: string
): Promise<{ success: boolean; error?: string }> {
  const currentUser = getCurrentUser();
  
  if (!currentUser) {
    return { success: false, error: 'Not authenticated' };
  }

  // Check if current user can revoke access
  const canRevoke = await canGrantAccess(currentUser.id, resourceType, resourceId);
  if (!canRevoke) {
    return { success: false, error: 'Insufficient permissions to revoke access' };
  }

  try {
    const { error } = await supabase
      .from('resource_access')
      .delete()
      .eq('user_id', userId)
      .eq('resource_type', resourceType)
      .eq('resource_id', resourceId);

    if (error) throw error;

    // Log access revocation
    await logAccessChange('REVOKE', {
      userId,
      resourceType,
      resourceId,
      revokedBy: currentUser.id,
    });

    return { success: true };
  } catch (err) {
    console.error('Failed to revoke access:', err);
    return { success: false, error: 'Failed to revoke access' };
  }
}

/**
 * Assign deal role to user
 */
export async function assignDealRole(
  dealId: string,
  userId: string,
  role: DealRole
): Promise<{ success: boolean; error?: string }> {
  const currentUser = getCurrentUser();
  
  if (!currentUser) {
    return { success: false, error: 'Not authenticated' };
  }

  // Check if current user can assign roles
  const canAssign = await canAccessDeal(dealId, 'share');
  if (!canAssign.allowed) {
    return { success: false, error: canAssign.reason };
  }

  try {
    const { error } = await supabase.from('deal_access').upsert({
      deal_id: dealId,
      user_id: userId,
      role,
      permissions: DEAL_ROLE_PERMISSIONS[role],
      assigned_by: currentUser.id,
      assigned_at: new Date().toISOString(),
    });

    if (error) throw error;

    // Log role assignment
    await logAccessChange('ASSIGN_DEAL_ROLE', {
      dealId,
      userId,
      role,
      assignedBy: currentUser.id,
    });

    return { success: true };
  } catch (err) {
    console.error('Failed to assign deal role:', err);
    return { success: false, error: 'Failed to assign deal role' };
  }
}

/**
 * Get all users with access to a deal
 */
export async function getDealAccessList(dealId: string): Promise<DealAccess[]> {
  try {
    const { data, error } = await supabase
      .from('deal_access')
      .select('*')
      .eq('deal_id', dealId);

    if (error) throw error;

    return (data || []).map(row => ({
      dealId: row.deal_id,
      userId: row.user_id,
      role: row.role as DealRole,
      permissions: row.permissions as ResourcePermission[],
      assignedAt: new Date(row.assigned_at),
      assignedBy: row.assigned_by,
    }));
  } catch (err) {
    console.error('Failed to get deal access list:', err);
    return [];
  }
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

async function getResourceAccess(
  userId: string,
  resourceType: ResourceType,
  resourceId: string
): Promise<ResourceAccess | null> {
  try {
    const { data, error } = await supabase
      .from('resource_access')
      .select('*')
      .eq('user_id', userId)
      .eq('resource_type', resourceType)
      .eq('resource_id', resourceId)
      .single();

    if (error || !data) return null;

    return {
      resourceType: data.resource_type,
      resourceId: data.resource_id,
      permissions: data.permissions,
      grantedBy: data.granted_by,
      grantedAt: new Date(data.granted_at),
      expiresAt: data.expires_at ? new Date(data.expires_at) : undefined,
      conditions: data.conditions,
    };
  } catch {
    return null;
  }
}

async function getDealAccess(dealId: string, userId: string): Promise<DealAccess | null> {
  try {
    const { data, error } = await supabase
      .from('deal_access')
      .select('*')
      .eq('deal_id', dealId)
      .eq('user_id', userId)
      .single();

    if (error || !data) return null;

    return {
      dealId: data.deal_id,
      userId: data.user_id,
      role: data.role as DealRole,
      permissions: data.permissions as ResourcePermission[],
      assignedAt: new Date(data.assigned_at),
      assignedBy: data.assigned_by,
    };
  } catch {
    return null;
  }
}

async function checkOrganizationAccess(
  organizationId: string,
  resourceType: ResourceType,
  resourceId: string
): Promise<boolean> {
  try {
    // Check if resource belongs to user's organization
    const { data, error } = await supabase
      .from(resourceType + 's')
      .select('organization_id')
      .eq('id', resourceId)
      .single();

    if (error || !data) return false;

    return data.organization_id === organizationId;
  } catch {
    return false;
  }
}

async function checkOrganizationDealAccess(
  organizationId: string,
  dealId: string
): Promise<boolean> {
  try {
    const { data, error } = await supabase
      .from('deals')
      .select('organization_id')
      .eq('id', dealId)
      .single();

    if (error || !data) return false;

    return data.organization_id === organizationId;
  } catch {
    return false;
  }
}

async function canGrantAccess(
  userId: string,
  resourceType: ResourceType,
  resourceId: string
): Promise<boolean> {
  const user = getCurrentUser();
  if (!user) return false;

  // Super admins and org admins can always grant access
  if (user.role === 'super_admin' || user.role === 'org_admin') {
    return true;
  }

  // Check if user has 'share' permission on the resource
  const access = await getResourceAccess(userId, resourceType, resourceId);
  return access?.permissions.includes('share') || false;
}

function evaluateConditions(conditions: AccessCondition[]): { passed: boolean; reason?: string } {
  for (const condition of conditions) {
    switch (condition.type) {
      case 'time_range': {
        const { start, end } = condition.value as { start: string; end: string };
        const now = new Date();
        if (now < new Date(start) || now > new Date(end)) {
          return { passed: false, reason: 'Access not allowed at this time' };
        }
        break;
      }
      case 'amount_limit': {
        // Would need context about the operation amount
        break;
      }
      // Add more condition types as needed
    }
  }
  return { passed: true };
}

async function logAccessChange(
  action: string,
  details: Record<string, unknown>
): Promise<void> {
  try {
    await supabase.from('access_audit_log').insert({
      action,
      details,
      timestamp: new Date().toISOString(),
      user_id: getCurrentUser()?.id,
    });
  } catch (err) {
    console.error('Failed to log access change:', err);
  }
}

// ============================================================================
// REACT HOOKS
// ============================================================================

/**
 * Hook to check resource access
 */
export function useResourceAccess(
  resourceType: ResourceType,
  resourceId: string,
  permission: ResourcePermission
) {
  // This would be implemented as a React hook
  // For now, return a placeholder
  return {
    loading: false,
    allowed: true,
    error: null,
  };
}

/**
 * Hook to check deal access
 */
export function useDealAccess(dealId: string, permission: ResourcePermission) {
  // This would be implemented as a React hook
  return {
    loading: false,
    allowed: true,
    error: null,
  };
}
