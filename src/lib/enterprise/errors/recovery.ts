/**
 * Enterprise Error Recovery Module
 * 
 * Automatic error recovery strategies including:
 * - State recovery
 * - Data recovery
 * - Session recovery
 * - Graceful degradation
 */

import { PIVTError, isPIVTError, NetworkError, DatabaseError } from './types';
import { handleError } from './handlers';

// ============================================================================
// TYPES
// ============================================================================

export interface RecoveryStrategy {
  name: string;
  canRecover: (error: unknown) => boolean;
  recover: (error: unknown, context?: RecoveryContext) => Promise<RecoveryResult>;
  priority: number;
}

export interface RecoveryContext {
  component?: string;
  action?: string;
  state?: unknown;
  retryCount?: number;
  metadata?: Record<string, unknown>;
}

export interface RecoveryResult {
  recovered: boolean;
  action: RecoveryAction;
  message?: string;
  newState?: unknown;
}

export type RecoveryAction =
  | 'retry'
  | 'fallback'
  | 'refresh'
  | 'reload'
  | 'logout'
  | 'degrade'
  | 'skip'
  | 'fail';

export interface GracefulDegradationConfig {
  feature: string;
  fallbackBehavior: () => unknown;
  isAvailable: () => boolean;
  onDegrade?: () => void;
  onRestore?: () => void;
}

// ============================================================================
// RECOVERY STRATEGIES
// ============================================================================

const recoveryStrategies: RecoveryStrategy[] = [];

/**
 * Register a recovery strategy
 */
export function registerRecoveryStrategy(strategy: RecoveryStrategy): void {
  recoveryStrategies.push(strategy);
  // Sort by priority (higher first)
  recoveryStrategies.sort((a, b) => b.priority - a.priority);
}

/**
 * Attempt to recover from an error
 */
export async function attemptRecovery(
  error: unknown,
  context?: RecoveryContext
): Promise<RecoveryResult> {
  for (const strategy of recoveryStrategies) {
    if (strategy.canRecover(error)) {
      try {
        const result = await strategy.recover(error, context);
        if (result.recovered) {
          console.log(`[Recovery] ${strategy.name} successfully recovered from error`);
          return result;
        }
      } catch (recoveryError) {
        console.error(`[Recovery] ${strategy.name} failed:`, recoveryError);
      }
    }
  }

  return {
    recovered: false,
    action: 'fail',
    message: 'No recovery strategy could handle this error',
  };
}

// ============================================================================
// BUILT-IN RECOVERY STRATEGIES
// ============================================================================

// Network error recovery
registerRecoveryStrategy({
  name: 'NetworkRecovery',
  priority: 100,
  canRecover: (error) => error instanceof NetworkError,
  recover: async (error, context) => {
    // Check if we're online
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return {
        recovered: false,
        action: 'degrade' as RecoveryAction,
        message: 'Device is offline. Switching to offline mode.',
      };
    }

    // Check retry count
    const retryCount = context?.retryCount || 0;
    if (retryCount < 3) {
      return {
        recovered: true,
        action: 'retry' as RecoveryAction,
        message: 'Network error. Retrying...',
      };
    }

    return {
      recovered: false,
      action: 'degrade' as RecoveryAction,
      message: 'Network unavailable. Using cached data.',
    };
  },
});

// Authentication error recovery
registerRecoveryStrategy({
  name: 'AuthRecovery',
  priority: 90,
  canRecover: (error) => {
    if (isPIVTError(error)) {
      return error.code === 'AUTH_ERROR' || error.statusCode === 401;
    }
    return false;
  },
  recover: async () => {
    // Try to refresh the session
    try {
      // This would call the actual session refresh logic
      // const refreshed = await refreshSession();
      // if (refreshed) {
      //   return { recovered: true, action: 'retry', message: 'Session refreshed' };
      // }
    } catch {
      // Session refresh failed
    }

    return {
      recovered: false,
      action: 'logout' as RecoveryAction,
      message: 'Session expired. Please log in again.',
    };
  },
});

// Database error recovery
registerRecoveryStrategy({
  name: 'DatabaseRecovery',
  priority: 80,
  canRecover: (error) => error instanceof DatabaseError,
  recover: async (error, context) => {
    const dbError = error as DatabaseError;

    if (dbError.isRetryable) {
      const retryCount = context?.retryCount || 0;
      if (retryCount < 3) {
        return {
          recovered: true,
          action: 'retry' as RecoveryAction,
          message: 'Database error. Retrying...',
        };
      }
    }

    return {
      recovered: false,
      action: 'fail' as RecoveryAction,
      message: 'Database operation failed. Please try again later.',
    };
  },
});

// State corruption recovery
registerRecoveryStrategy({
  name: 'StateRecovery',
  priority: 70,
  canRecover: (error) => {
    if (error instanceof Error) {
      return (
        error.message.includes('state') ||
        error.message.includes('undefined') ||
        error.message.includes('null')
      );
    }
    return false;
  },
  recover: async () => {
    // Clear corrupted state and reload
    try {
      // Clear local storage state
      if (typeof localStorage !== 'undefined') {
        const keysToPreserve = ['auth_token', 'user_preferences'];
        const preservedData: Record<string, string> = {};

        keysToPreserve.forEach((key) => {
          const value = localStorage.getItem(key);
          if (value) preservedData[key] = value;
        });

        localStorage.clear();

        Object.entries(preservedData).forEach(([key, value]) => {
          localStorage.setItem(key, value);
        });
      }

      return {
        recovered: true,
        action: 'reload' as RecoveryAction,
        message: 'State recovered. Reloading application...',
      };
    } catch {
      return {
        recovered: false,
        action: 'reload' as RecoveryAction,
        message: 'Please refresh the page.',
      };
    }
  },
});

// ============================================================================
// GRACEFUL DEGRADATION
// ============================================================================

const degradedFeatures: Map<string, GracefulDegradationConfig> = new Map();

/**
 * Register a feature for graceful degradation
 */
export function registerDegradableFeature(config: GracefulDegradationConfig): void {
  degradedFeatures.set(config.feature, config);
}

/**
 * Check if a feature is available
 */
export function isFeatureAvailable(feature: string): boolean {
  const config = degradedFeatures.get(feature);
  if (!config) return true;
  return config.isAvailable();
}

/**
 * Get fallback behavior for a degraded feature
 */
export function getFeatureFallback<T>(feature: string): T | null {
  const config = degradedFeatures.get(feature);
  if (!config) return null;
  return config.fallbackBehavior() as T;
}

/**
 * Degrade a feature
 */
export function degradeFeature(feature: string): void {
  const config = degradedFeatures.get(feature);
  if (config?.onDegrade) {
    config.onDegrade();
  }
  console.warn(`[Degradation] Feature '${feature}' has been degraded`);
}

/**
 * Restore a degraded feature
 */
export function restoreFeature(feature: string): void {
  const config = degradedFeatures.get(feature);
  if (config?.onRestore) {
    config.onRestore();
  }
  console.log(`[Degradation] Feature '${feature}' has been restored`);
}

// ============================================================================
// STATE RECOVERY
// ============================================================================

interface StateSnapshot {
  timestamp: number;
  state: unknown;
  component: string;
}

const stateSnapshots: Map<string, StateSnapshot[]> = new Map();
const MAX_SNAPSHOTS = 10;

/**
 * Save a state snapshot for recovery
 */
export function saveStateSnapshot(component: string, state: unknown): void {
  const snapshots = stateSnapshots.get(component) || [];
  
  snapshots.push({
    timestamp: Date.now(),
    state: JSON.parse(JSON.stringify(state)), // Deep clone
    component,
  });

  // Keep only the last N snapshots
  if (snapshots.length > MAX_SNAPSHOTS) {
    snapshots.shift();
  }

  stateSnapshots.set(component, snapshots);
}

/**
 * Recover the last valid state
 */
export function recoverState<T>(component: string): T | null {
  const snapshots = stateSnapshots.get(component);
  if (!snapshots || snapshots.length === 0) return null;

  // Return the most recent snapshot
  const lastSnapshot = snapshots[snapshots.length - 1];
  return lastSnapshot.state as T;
}

/**
 * Recover state from a specific point in time
 */
export function recoverStateAt<T>(component: string, timestamp: number): T | null {
  const snapshots = stateSnapshots.get(component);
  if (!snapshots) return null;

  // Find the closest snapshot before the given timestamp
  const validSnapshots = snapshots.filter((s) => s.timestamp <= timestamp);
  if (validSnapshots.length === 0) return null;

  return validSnapshots[validSnapshots.length - 1].state as T;
}

/**
 * Clear state snapshots for a component
 */
export function clearStateSnapshots(component: string): void {
  stateSnapshots.delete(component);
}

// ============================================================================
// OFFLINE SUPPORT
// ============================================================================

interface OfflineOperation {
  id: string;
  operation: string;
  data: unknown;
  timestamp: number;
  retries: number;
}

const offlineQueue: OfflineOperation[] = [];
let isProcessingOfflineQueue = false;

/**
 * Queue an operation for offline execution
 */
export function queueOfflineOperation(
  operation: string,
  data: unknown
): string {
  const id = `offline_${Date.now()}_${Math.random().toString(36).slice(2)}`;
  
  offlineQueue.push({
    id,
    operation,
    data,
    timestamp: Date.now(),
    retries: 0,
  });

  // Persist to localStorage
  saveOfflineQueue();

  return id;
}

/**
 * Process offline queue when online
 */
export async function processOfflineQueue(
  processor: (operation: OfflineOperation) => Promise<boolean>
): Promise<{ processed: number; failed: number }> {
  if (isProcessingOfflineQueue) {
    return { processed: 0, failed: 0 };
  }

  isProcessingOfflineQueue = true;
  let processed = 0;
  let failed = 0;

  const toProcess = [...offlineQueue];

  for (const operation of toProcess) {
    try {
      const success = await processor(operation);
      if (success) {
        // Remove from queue
        const index = offlineQueue.findIndex((op) => op.id === operation.id);
        if (index !== -1) {
          offlineQueue.splice(index, 1);
        }
        processed++;
      } else {
        operation.retries++;
        failed++;
      }
    } catch (error) {
      operation.retries++;
      failed++;
      handleError(error, {
        component: 'OfflineQueue',
        action: operation.operation,
      });
    }
  }

  saveOfflineQueue();
  isProcessingOfflineQueue = false;

  return { processed, failed };
}

/**
 * Get pending offline operations
 */
export function getOfflineQueue(): OfflineOperation[] {
  return [...offlineQueue];
}

/**
 * Clear offline queue
 */
export function clearOfflineQueue(): void {
  offlineQueue.length = 0;
  saveOfflineQueue();
}

function saveOfflineQueue(): void {
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem('pivt_offline_queue', JSON.stringify(offlineQueue));
  }
}

function loadOfflineQueue(): void {
  if (typeof localStorage !== 'undefined') {
    const saved = localStorage.getItem('pivt_offline_queue');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        offlineQueue.push(...parsed);
      } catch {
        // Invalid data, ignore
      }
    }
  }
}

// Load offline queue on module initialization
loadOfflineQueue();

// ============================================================================
// ONLINE/OFFLINE DETECTION
// ============================================================================

let isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
const onlineListeners: ((online: boolean) => void)[] = [];

/**
 * Check if the application is online
 */
export function checkOnline(): boolean {
  return isOnline;
}

/**
 * Subscribe to online/offline changes
 */
export function onOnlineChange(callback: (online: boolean) => void): () => void {
  onlineListeners.push(callback);
  return () => {
    const index = onlineListeners.indexOf(callback);
    if (index !== -1) {
      onlineListeners.splice(index, 1);
    }
  };
}

// Set up online/offline listeners
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    isOnline = true;
    onlineListeners.forEach((cb) => cb(true));
    console.log('[Recovery] Application is back online');
  });

  window.addEventListener('offline', () => {
    isOnline = false;
    onlineListeners.forEach((cb) => cb(false));
    console.log('[Recovery] Application is offline');
  });
}
