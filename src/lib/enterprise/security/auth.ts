/**
 * Enterprise Authentication Module
 * 
 * Provides secure authentication utilities including:
 * - Token validation and refresh
 * - Multi-factor authentication support
 * - Session token management
 * - Authentication state management
 */

import { supabase } from '@/lib/supabase';

// ============================================================================
// TYPES
// ============================================================================

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
  permissions: Permission[];
  organizationId: string;
  mfaEnabled: boolean;
  lastLogin: Date;
  sessionExpiry: Date;
}

export type UserRole = 
  | 'super_admin'
  | 'org_admin'
  | 'deal_lead'
  | 'deal_manager'
  | 'analyst'
  | 'viewer'
  | 'external_counsel'
  | 'stakeholder';

export type Permission =
  | 'deal:create'
  | 'deal:read'
  | 'deal:update'
  | 'deal:delete'
  | 'deal:approve'
  | 'stakeholder:create'
  | 'stakeholder:read'
  | 'stakeholder:update'
  | 'stakeholder:delete'
  | 'stakeholder:verify'
  | 'payment:create'
  | 'payment:read'
  | 'payment:approve'
  | 'payment:execute'
  | 'document:upload'
  | 'document:read'
  | 'document:delete'
  | 'document:verify'
  | 'waterfall:calculate'
  | 'waterfall:approve'
  | 'audit:read'
  | 'audit:export'
  | 'settings:read'
  | 'settings:update'
  | 'users:manage'
  | 'api:access';

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  user: AuthUser;
}

export interface AuthResult {
  success: boolean;
  session?: AuthSession;
  error?: AuthError;
  requiresMFA?: boolean;
  mfaChallenge?: string;
}

export interface AuthError {
  code: AuthErrorCode;
  message: string;
  details?: Record<string, unknown>;
}

export type AuthErrorCode =
  | 'INVALID_CREDENTIALS'
  | 'ACCOUNT_LOCKED'
  | 'SESSION_EXPIRED'
  | 'TOKEN_INVALID'
  | 'MFA_REQUIRED'
  | 'MFA_INVALID'
  | 'PERMISSION_DENIED'
  | 'RATE_LIMITED'
  | 'NETWORK_ERROR'
  | 'UNKNOWN_ERROR';

// ============================================================================
// CONSTANTS
// ============================================================================

const SESSION_DURATION_MS = 8 * 60 * 60 * 1000; // 8 hours
const REFRESH_THRESHOLD_MS = 30 * 60 * 1000; // 30 minutes before expiry
const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes

// Role hierarchy for permission inheritance
const ROLE_HIERARCHY: Record<UserRole, number> = {
  super_admin: 100,
  org_admin: 90,
  deal_lead: 70,
  deal_manager: 60,
  analyst: 40,
  viewer: 20,
  external_counsel: 30,
  stakeholder: 10,
};

// Default permissions by role
const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  super_admin: [
    'deal:create', 'deal:read', 'deal:update', 'deal:delete', 'deal:approve',
    'stakeholder:create', 'stakeholder:read', 'stakeholder:update', 'stakeholder:delete', 'stakeholder:verify',
    'payment:create', 'payment:read', 'payment:approve', 'payment:execute',
    'document:upload', 'document:read', 'document:delete', 'document:verify',
    'waterfall:calculate', 'waterfall:approve',
    'audit:read', 'audit:export',
    'settings:read', 'settings:update',
    'users:manage', 'api:access',
  ],
  org_admin: [
    'deal:create', 'deal:read', 'deal:update', 'deal:approve',
    'stakeholder:create', 'stakeholder:read', 'stakeholder:update', 'stakeholder:verify',
    'payment:create', 'payment:read', 'payment:approve',
    'document:upload', 'document:read', 'document:verify',
    'waterfall:calculate', 'waterfall:approve',
    'audit:read', 'audit:export',
    'settings:read', 'settings:update',
    'users:manage', 'api:access',
  ],
  deal_lead: [
    'deal:create', 'deal:read', 'deal:update', 'deal:approve',
    'stakeholder:create', 'stakeholder:read', 'stakeholder:update', 'stakeholder:verify',
    'payment:create', 'payment:read', 'payment:approve',
    'document:upload', 'document:read', 'document:verify',
    'waterfall:calculate', 'waterfall:approve',
    'audit:read',
    'api:access',
  ],
  deal_manager: [
    'deal:read', 'deal:update',
    'stakeholder:create', 'stakeholder:read', 'stakeholder:update',
    'payment:create', 'payment:read',
    'document:upload', 'document:read',
    'waterfall:calculate',
    'audit:read',
    'api:access',
  ],
  analyst: [
    'deal:read',
    'stakeholder:read',
    'payment:read',
    'document:read',
    'waterfall:calculate',
    'audit:read',
  ],
  viewer: [
    'deal:read',
    'stakeholder:read',
    'payment:read',
    'document:read',
  ],
  external_counsel: [
    'deal:read',
    'stakeholder:read',
    'document:upload', 'document:read',
    'audit:read',
  ],
  stakeholder: [
    'stakeholder:read',
    'document:read',
  ],
};

// ============================================================================
// AUTH STATE
// ============================================================================

let currentSession: AuthSession | null = null;
let loginAttempts: Map<string, { count: number; lastAttempt: number }> = new Map();

// ============================================================================
// AUTHENTICATION FUNCTIONS
// ============================================================================

/**
 * Authenticate user with email and password
 */
export async function authenticate(
  email: string,
  password: string
): Promise<AuthResult> {
  try {
    // Check rate limiting
    const rateLimitResult = checkLoginRateLimit(email);
    if (!rateLimitResult.allowed) {
      return {
        success: false,
        error: {
          code: 'RATE_LIMITED',
          message: `Account locked. Try again in ${Math.ceil(rateLimitResult.retryAfter / 60000)} minutes.`,
        },
      };
    }

    // Attempt authentication
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      recordFailedLogin(email);
      return {
        success: false,
        error: {
          code: 'INVALID_CREDENTIALS',
          message: 'Invalid email or password',
        },
      };
    }

    if (!data.user || !data.session) {
      return {
        success: false,
        error: {
          code: 'UNKNOWN_ERROR',
          message: 'Authentication failed',
        },
      };
    }

    // Clear failed login attempts
    loginAttempts.delete(email);

    // Build auth user
    const authUser = await buildAuthUser(data.user.id, data.user.email || email);

    // Check if MFA is required
    if (authUser.mfaEnabled) {
      return {
        success: false,
        requiresMFA: true,
        mfaChallenge: generateMFAChallenge(data.user.id),
      };
    }

    // Create session
    const session: AuthSession = {
      accessToken: data.session.access_token,
      refreshToken: data.session.refresh_token,
      expiresAt: Date.now() + SESSION_DURATION_MS,
      user: authUser,
    };

    currentSession = session;

    // Log successful authentication
    await logAuthEvent('LOGIN_SUCCESS', authUser.id, { email });

    return { success: true, session };
  } catch (err) {
    console.error('Authentication error:', err);
    return {
      success: false,
      error: {
        code: 'NETWORK_ERROR',
        message: 'Unable to connect to authentication service',
      },
    };
  }
}

/**
 * Verify MFA code
 */
export async function verifyMFA(
  userId: string,
  code: string,
  challenge: string
): Promise<AuthResult> {
  try {
    // Verify the MFA code (implementation depends on MFA provider)
    const isValid = await verifyMFACode(userId, code, challenge);

    if (!isValid) {
      await logAuthEvent('MFA_FAILED', userId, { challenge });
      return {
        success: false,
        error: {
          code: 'MFA_INVALID',
          message: 'Invalid verification code',
        },
      };
    }

    // Get current session data
    const { data } = await supabase.auth.getSession();
    if (!data.session) {
      return {
        success: false,
        error: {
          code: 'SESSION_EXPIRED',
          message: 'Session expired. Please log in again.',
        },
      };
    }

    const authUser = await buildAuthUser(userId, data.session.user.email || '');

    const session: AuthSession = {
      accessToken: data.session.access_token,
      refreshToken: data.session.refresh_token,
      expiresAt: Date.now() + SESSION_DURATION_MS,
      user: authUser,
    };

    currentSession = session;

    await logAuthEvent('MFA_SUCCESS', userId, {});

    return { success: true, session };
  } catch (err) {
    console.error('MFA verification error:', err);
    return {
      success: false,
      error: {
        code: 'UNKNOWN_ERROR',
        message: 'MFA verification failed',
      },
    };
  }
}

/**
 * Refresh authentication session
 */
export async function refreshSession(): Promise<AuthResult> {
  try {
    const { data, error } = await supabase.auth.refreshSession();

    if (error || !data.session) {
      currentSession = null;
      return {
        success: false,
        error: {
          code: 'SESSION_EXPIRED',
          message: 'Session expired. Please log in again.',
        },
      };
    }

    const authUser = await buildAuthUser(
      data.user?.id || '',
      data.user?.email || ''
    );

    const session: AuthSession = {
      accessToken: data.session.access_token,
      refreshToken: data.session.refresh_token,
      expiresAt: Date.now() + SESSION_DURATION_MS,
      user: authUser,
    };

    currentSession = session;

    return { success: true, session };
  } catch (err) {
    console.error('Session refresh error:', err);
    return {
      success: false,
      error: {
        code: 'NETWORK_ERROR',
        message: 'Unable to refresh session',
      },
    };
  }
}

/**
 * Sign out and clear session
 */
export async function signOut(): Promise<void> {
  try {
    if (currentSession) {
      await logAuthEvent('LOGOUT', currentSession.user.id, {});
    }
    await supabase.auth.signOut();
  } finally {
    currentSession = null;
  }
}

/**
 * Get current session
 */
export function getCurrentSession(): AuthSession | null {
  // Check if session needs refresh
  if (currentSession && shouldRefreshSession(currentSession)) {
    refreshSession().catch(console.error);
  }
  return currentSession;
}

/**
 * Check if user is authenticated
 */
export function isAuthenticated(): boolean {
  return currentSession !== null && currentSession.expiresAt > Date.now();
}

/**
 * Get current user
 */
export function getCurrentUser(): AuthUser | null {
  return currentSession?.user || null;
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

async function buildAuthUser(userId: string, email: string): Promise<AuthUser> {
  // Fetch user profile and permissions from database
  const { data: profile } = await supabase
    .from('user_profiles')
    .select('role, organization_id, mfa_enabled')
    .eq('user_id', userId)
    .single();

  const role: UserRole = (profile?.role as UserRole) || 'viewer';
  const permissions = ROLE_PERMISSIONS[role] || [];

  return {
    id: userId,
    email,
    role,
    permissions,
    organizationId: profile?.organization_id || '',
    mfaEnabled: profile?.mfa_enabled || false,
    lastLogin: new Date(),
    sessionExpiry: new Date(Date.now() + SESSION_DURATION_MS),
  };
}

function checkLoginRateLimit(email: string): { allowed: boolean; retryAfter: number } {
  const attempts = loginAttempts.get(email);
  
  if (!attempts) {
    return { allowed: true, retryAfter: 0 };
  }

  // Check if lockout period has passed
  if (attempts.count >= MAX_LOGIN_ATTEMPTS) {
    const lockoutEnd = attempts.lastAttempt + LOCKOUT_DURATION_MS;
    if (Date.now() < lockoutEnd) {
      return { allowed: false, retryAfter: lockoutEnd - Date.now() };
    }
    // Reset after lockout
    loginAttempts.delete(email);
  }

  return { allowed: true, retryAfter: 0 };
}

function recordFailedLogin(email: string): void {
  const attempts = loginAttempts.get(email) || { count: 0, lastAttempt: 0 };
  loginAttempts.set(email, {
    count: attempts.count + 1,
    lastAttempt: Date.now(),
  });
}

function shouldRefreshSession(session: AuthSession): boolean {
  return session.expiresAt - Date.now() < REFRESH_THRESHOLD_MS;
}

function generateMFAChallenge(userId: string): string {
  // Generate a unique challenge for MFA verification
  return `mfa_${userId}_${Date.now()}_${Math.random().toString(36).slice(2)}`;
}

async function verifyMFACode(
  userId: string,
  code: string,
  challenge: string
): Promise<boolean> {
  // Implementation depends on MFA provider (TOTP, SMS, etc.)
  // This is a placeholder - integrate with actual MFA service
  console.log('Verifying MFA:', { userId, code, challenge });
  return code.length === 6 && /^\d+$/.test(code);
}

async function logAuthEvent(
  event: string,
  userId: string,
  metadata: Record<string, unknown>
): Promise<void> {
  try {
    await supabase.from('auth_audit_log').insert({
      event_type: event,
      user_id: userId,
      metadata,
      ip_address: 'client', // Would be set server-side
      user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown',
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('Failed to log auth event:', err);
  }
}

// ============================================================================
// PERMISSION CHECKING
// ============================================================================

/**
 * Check if current user has a specific permission
 */
export function hasPermission(permission: Permission): boolean {
  const user = getCurrentUser();
  if (!user) return false;
  return user.permissions.includes(permission);
}

/**
 * Check if current user has all specified permissions
 */
export function hasAllPermissions(permissions: Permission[]): boolean {
  const user = getCurrentUser();
  if (!user) return false;
  return permissions.every(p => user.permissions.includes(p));
}

/**
 * Check if current user has any of the specified permissions
 */
export function hasAnyPermission(permissions: Permission[]): boolean {
  const user = getCurrentUser();
  if (!user) return false;
  return permissions.some(p => user.permissions.includes(p));
}

/**
 * Check if current user's role is at least the specified level
 */
export function hasRoleLevel(minRole: UserRole): boolean {
  const user = getCurrentUser();
  if (!user) return false;
  return ROLE_HIERARCHY[user.role] >= ROLE_HIERARCHY[minRole];
}

/**
 * Get permissions for a role
 */
export function getPermissionsForRole(role: UserRole): Permission[] {
  return ROLE_PERMISSIONS[role] || [];
}
