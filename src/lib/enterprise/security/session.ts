/**
 * Enterprise Session Management Module
 * 
 * Secure session handling with:
 * - Session persistence and recovery
 * - Concurrent session management
 * - Session activity tracking
 * - Automatic session cleanup
 */

import { supabase } from '@/lib/supabase';
import { getCurrentUser, AuthUser } from './auth';
import { logAuditEvent } from './audit';

// ============================================================================
// TYPES
// ============================================================================

export interface Session {
  id: string;
  userId: string;
  deviceId: string;
  deviceInfo: DeviceInfo;
  createdAt: Date;
  lastActiveAt: Date;
  expiresAt: Date;
  ipAddress: string;
  isActive: boolean;
  metadata: Record<string, unknown>;
}

export interface DeviceInfo {
  browser: string;
  browserVersion: string;
  os: string;
  osVersion: string;
  deviceType: 'desktop' | 'mobile' | 'tablet' | 'unknown';
  isTrusted: boolean;
}

export interface SessionActivity {
  sessionId: string;
  timestamp: Date;
  action: string;
  path: string;
  duration?: number;
}

export interface SessionConfig {
  maxConcurrentSessions: number;
  sessionTimeout: number; // minutes
  inactivityTimeout: number; // minutes
  rememberMeDuration: number; // days
  requireReauthForSensitive: boolean;
  trustedDeviceExpiry: number; // days
}

// ============================================================================
// CONSTANTS
// ============================================================================

const DEFAULT_CONFIG: SessionConfig = {
  maxConcurrentSessions: 5,
  sessionTimeout: 480, // 8 hours
  inactivityTimeout: 30, // 30 minutes
  rememberMeDuration: 30, // 30 days
  requireReauthForSensitive: true,
  trustedDeviceExpiry: 90, // 90 days
};

const SESSION_STORAGE_KEY = 'pivt_session';
const DEVICE_ID_KEY = 'pivt_device_id';
const ACTIVITY_BUFFER_SIZE = 100;

// ============================================================================
// SESSION STATE
// ============================================================================

let currentSession: Session | null = null;
let activityBuffer: SessionActivity[] = [];
let activityFlushInterval: NodeJS.Timeout | null = null;
let inactivityTimer: NodeJS.Timeout | null = null;
let config: SessionConfig = DEFAULT_CONFIG;

// ============================================================================
// SESSION MANAGEMENT
// ============================================================================

/**
 * Initialize session management
 */
export async function initializeSessionManagement(
  customConfig?: Partial<SessionConfig>
): Promise<void> {
  config = { ...DEFAULT_CONFIG, ...customConfig };

  // Restore session from storage
  await restoreSession();

  // Start activity tracking
  startActivityTracking();

  // Start inactivity monitoring
  startInactivityMonitoring();

  // Flush activity buffer periodically
  activityFlushInterval = setInterval(flushActivityBuffer, 60000); // Every minute
}

/**
 * Create a new session
 */
export async function createSession(
  user: AuthUser,
  rememberMe: boolean = false
): Promise<Session> {
  const deviceId = getOrCreateDeviceId();
  const deviceInfo = getDeviceInfo();
  
  const sessionDuration = rememberMe
    ? config.rememberMeDuration * 24 * 60 * 60 * 1000
    : config.sessionTimeout * 60 * 1000;

  const session: Session = {
    id: generateSessionId(),
    userId: user.id,
    deviceId,
    deviceInfo,
    createdAt: new Date(),
    lastActiveAt: new Date(),
    expiresAt: new Date(Date.now() + sessionDuration),
    ipAddress: await getClientIP(),
    isActive: true,
    metadata: {
      rememberMe,
      userAgent: navigator.userAgent,
    },
  };

  // Check concurrent session limit
  await enforceSessionLimit(user.id);

  // Store session in database
  await supabase.from('sessions').insert({
    id: session.id,
    user_id: session.userId,
    device_id: session.deviceId,
    device_info: session.deviceInfo,
    created_at: session.createdAt.toISOString(),
    last_active_at: session.lastActiveAt.toISOString(),
    expires_at: session.expiresAt.toISOString(),
    ip_address: session.ipAddress,
    is_active: session.isActive,
    metadata: session.metadata,
  });

  // Store session locally
  currentSession = session;
  persistSession(session);

  // Log session creation
  await logAuditEvent('AUTH_LOGIN', 'Session created', {
    resourceType: 'session',
    resourceId: session.id,
    metadata: {
      deviceId,
      deviceType: deviceInfo.deviceType,
      rememberMe,
    },
  });

  return session;
}

/**
 * End current session
 */
export async function endSession(): Promise<void> {
  if (!currentSession) return;

  try {
    // Update session in database
    await supabase
      .from('sessions')
      .update({
        is_active: false,
        ended_at: new Date().toISOString(),
      })
      .eq('id', currentSession.id);

    // Flush remaining activity
    await flushActivityBuffer();

    // Log session end
    await logAuditEvent('AUTH_LOGOUT', 'Session ended', {
      resourceType: 'session',
      resourceId: currentSession.id,
    });
  } finally {
    // Clear local session
    currentSession = null;
    clearPersistedSession();
    stopActivityTracking();
  }
}

/**
 * End all sessions for a user (except current)
 */
export async function endAllOtherSessions(): Promise<number> {
  const user = getCurrentUser();
  if (!user || !currentSession) return 0;

  const { data, error } = await supabase
    .from('sessions')
    .update({
      is_active: false,
      ended_at: new Date().toISOString(),
    })
    .eq('user_id', user.id)
    .eq('is_active', true)
    .neq('id', currentSession.id)
    .select('id');

  if (error) {
    console.error('Failed to end other sessions:', error);
    return 0;
  }

  const count = data?.length || 0;

  if (count > 0) {
    await logAuditEvent('AUTH_LOGOUT', `Ended ${count} other sessions`, {
      metadata: { sessionCount: count },
    });
  }

  return count;
}

/**
 * Get all active sessions for current user
 */
export async function getActiveSessions(): Promise<Session[]> {
  const user = getCurrentUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from('sessions')
    .select('*')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .order('last_active_at', { ascending: false });

  if (error) {
    console.error('Failed to get active sessions:', error);
    return [];
  }

  return (data || []).map(row => ({
    id: row.id,
    userId: row.user_id,
    deviceId: row.device_id,
    deviceInfo: row.device_info,
    createdAt: new Date(row.created_at),
    lastActiveAt: new Date(row.last_active_at),
    expiresAt: new Date(row.expires_at),
    ipAddress: row.ip_address,
    isActive: row.is_active,
    metadata: row.metadata || {},
  }));
}

/**
 * Terminate a specific session
 */
export async function terminateSession(sessionId: string): Promise<boolean> {
  const user = getCurrentUser();
  if (!user) return false;

  const { error } = await supabase
    .from('sessions')
    .update({
      is_active: false,
      ended_at: new Date().toISOString(),
    })
    .eq('id', sessionId)
    .eq('user_id', user.id);

  if (error) {
    console.error('Failed to terminate session:', error);
    return false;
  }

  await logAuditEvent('AUTH_LOGOUT', 'Session terminated remotely', {
    resourceType: 'session',
    resourceId: sessionId,
  });

  return true;
}

/**
 * Update session activity
 */
export function recordActivity(action: string, path: string): void {
  if (!currentSession) return;

  const activity: SessionActivity = {
    sessionId: currentSession.id,
    timestamp: new Date(),
    action,
    path,
  };

  activityBuffer.push(activity);

  // Update last active time
  currentSession.lastActiveAt = new Date();

  // Reset inactivity timer
  resetInactivityTimer();

  // Flush if buffer is full
  if (activityBuffer.length >= ACTIVITY_BUFFER_SIZE) {
    flushActivityBuffer();
  }
}

/**
 * Check if current session is valid
 */
export function isSessionValid(): boolean {
  if (!currentSession) return false;
  if (!currentSession.isActive) return false;
  if (new Date() > currentSession.expiresAt) return false;
  return true;
}

/**
 * Get current session
 */
export function getCurrentSession(): Session | null {
  return currentSession;
}

/**
 * Check if re-authentication is required for sensitive operations
 */
export async function requiresReauth(): Promise<boolean> {
  if (!config.requireReauthForSensitive) return false;
  if (!currentSession) return true;

  // Require reauth if session is older than 1 hour
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  return currentSession.lastActiveAt < oneHourAgo;
}

// ============================================================================
// DEVICE MANAGEMENT
// ============================================================================

/**
 * Get or create device ID
 */
function getOrCreateDeviceId(): string {
  if (typeof localStorage === 'undefined') {
    return generateDeviceId();
  }

  let deviceId = localStorage.getItem(DEVICE_ID_KEY);
  if (!deviceId) {
    deviceId = generateDeviceId();
    localStorage.setItem(DEVICE_ID_KEY, deviceId);
  }
  return deviceId;
}

/**
 * Generate a unique device ID
 */
function generateDeviceId(): string {
  return `dev_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
}

/**
 * Get device information
 */
function getDeviceInfo(): DeviceInfo {
  if (typeof navigator === 'undefined') {
    return {
      browser: 'unknown',
      browserVersion: 'unknown',
      os: 'unknown',
      osVersion: 'unknown',
      deviceType: 'unknown',
      isTrusted: false,
    };
  }

  const ua = navigator.userAgent;
  
  // Parse browser
  let browser = 'unknown';
  let browserVersion = 'unknown';
  if (ua.includes('Chrome')) {
    browser = 'Chrome';
    browserVersion = ua.match(/Chrome\/(\d+)/)?.[1] || 'unknown';
  } else if (ua.includes('Firefox')) {
    browser = 'Firefox';
    browserVersion = ua.match(/Firefox\/(\d+)/)?.[1] || 'unknown';
  } else if (ua.includes('Safari')) {
    browser = 'Safari';
    browserVersion = ua.match(/Version\/(\d+)/)?.[1] || 'unknown';
  } else if (ua.includes('Edge')) {
    browser = 'Edge';
    browserVersion = ua.match(/Edge\/(\d+)/)?.[1] || 'unknown';
  }

  // Parse OS
  let os = 'unknown';
  let osVersion = 'unknown';
  if (ua.includes('Windows')) {
    os = 'Windows';
    osVersion = ua.match(/Windows NT (\d+\.\d+)/)?.[1] || 'unknown';
  } else if (ua.includes('Mac OS')) {
    os = 'macOS';
    osVersion = ua.match(/Mac OS X (\d+[._]\d+)/)?.[1]?.replace('_', '.') || 'unknown';
  } else if (ua.includes('Linux')) {
    os = 'Linux';
  } else if (ua.includes('Android')) {
    os = 'Android';
    osVersion = ua.match(/Android (\d+)/)?.[1] || 'unknown';
  } else if (ua.includes('iOS')) {
    os = 'iOS';
    osVersion = ua.match(/OS (\d+)/)?.[1] || 'unknown';
  }

  // Determine device type
  let deviceType: DeviceInfo['deviceType'] = 'desktop';
  if (/Mobile|Android|iPhone/.test(ua)) {
    deviceType = 'mobile';
  } else if (/iPad|Tablet/.test(ua)) {
    deviceType = 'tablet';
  }

  return {
    browser,
    browserVersion,
    os,
    osVersion,
    deviceType,
    isTrusted: false, // Would be set based on trusted device list
  };
}

/**
 * Mark current device as trusted
 */
export async function trustCurrentDevice(): Promise<void> {
  if (!currentSession) return;

  const { error } = await supabase.from('trusted_devices').upsert({
    device_id: currentSession.deviceId,
    user_id: currentSession.userId,
    device_info: currentSession.deviceInfo,
    trusted_at: new Date().toISOString(),
    expires_at: new Date(Date.now() + config.trustedDeviceExpiry * 24 * 60 * 60 * 1000).toISOString(),
  });

  if (error) {
    console.error('Failed to trust device:', error);
    return;
  }

  currentSession.deviceInfo.isTrusted = true;
}

/**
 * Check if current device is trusted
 */
export async function isDeviceTrusted(): Promise<boolean> {
  if (!currentSession) return false;

  const { data, error } = await supabase
    .from('trusted_devices')
    .select('expires_at')
    .eq('device_id', currentSession.deviceId)
    .eq('user_id', currentSession.userId)
    .single();

  if (error || !data) return false;

  return new Date(data.expires_at) > new Date();
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

function generateSessionId(): string {
  return `sess_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
}

async function getClientIP(): Promise<string> {
  // In a real implementation, this would be obtained from the server
  return 'client';
}

async function restoreSession(): Promise<void> {
  if (typeof localStorage === 'undefined') return;

  const stored = localStorage.getItem(SESSION_STORAGE_KEY);
  if (!stored) return;

  try {
    const session = JSON.parse(stored) as Session;
    session.createdAt = new Date(session.createdAt);
    session.lastActiveAt = new Date(session.lastActiveAt);
    session.expiresAt = new Date(session.expiresAt);

    // Validate session is still active
    if (new Date() > session.expiresAt) {
      clearPersistedSession();
      return;
    }

    // Verify session exists in database
    const { data, error } = await supabase
      .from('sessions')
      .select('is_active')
      .eq('id', session.id)
      .single();

    if (error || !data?.is_active) {
      clearPersistedSession();
      return;
    }

    currentSession = session;
  } catch {
    clearPersistedSession();
  }
}

function persistSession(session: Session): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
}

function clearPersistedSession(): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.removeItem(SESSION_STORAGE_KEY);
}

async function enforceSessionLimit(userId: string): Promise<void> {
  const { data } = await supabase
    .from('sessions')
    .select('id, created_at')
    .eq('user_id', userId)
    .eq('is_active', true)
    .order('created_at', { ascending: true });

  if (!data || data.length < config.maxConcurrentSessions) return;

  // Terminate oldest sessions to make room
  const sessionsToTerminate = data.slice(0, data.length - config.maxConcurrentSessions + 1);
  
  for (const session of sessionsToTerminate) {
    await supabase
      .from('sessions')
      .update({
        is_active: false,
        ended_at: new Date().toISOString(),
      })
      .eq('id', session.id);
  }
}

function startActivityTracking(): void {
  if (typeof window === 'undefined') return;

  // Track page visibility changes
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      recordActivity('page_visible', window.location.pathname);
    } else {
      recordActivity('page_hidden', window.location.pathname);
    }
  });

  // Track navigation
  window.addEventListener('popstate', () => {
    recordActivity('navigation', window.location.pathname);
  });
}

function stopActivityTracking(): void {
  if (activityFlushInterval) {
    clearInterval(activityFlushInterval);
    activityFlushInterval = null;
  }
  if (inactivityTimer) {
    clearTimeout(inactivityTimer);
    inactivityTimer = null;
  }
}

async function flushActivityBuffer(): Promise<void> {
  if (activityBuffer.length === 0) return;

  const activities = [...activityBuffer];
  activityBuffer = [];

  try {
    await supabase.from('session_activity').insert(
      activities.map(a => ({
        session_id: a.sessionId,
        timestamp: a.timestamp.toISOString(),
        action: a.action,
        path: a.path,
        duration: a.duration,
      }))
    );

    // Update session last active time
    if (currentSession) {
      await supabase
        .from('sessions')
        .update({ last_active_at: new Date().toISOString() })
        .eq('id', currentSession.id);
    }
  } catch (err) {
    console.error('Failed to flush activity buffer:', err);
    // Re-add activities to buffer for retry
    activityBuffer = [...activities, ...activityBuffer];
  }
}

function startInactivityMonitoring(): void {
  resetInactivityTimer();
}

function resetInactivityTimer(): void {
  if (inactivityTimer) {
    clearTimeout(inactivityTimer);
  }

  inactivityTimer = setTimeout(async () => {
    if (currentSession) {
      await logAuditEvent('AUTH_SESSION_EXPIRED', 'Session expired due to inactivity', {
        resourceType: 'session',
        resourceId: currentSession.id,
      });
      await endSession();
    }
  }, config.inactivityTimeout * 60 * 1000);
}
