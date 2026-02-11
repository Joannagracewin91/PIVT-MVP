/**
 * Enterprise Analytics Module
 * 
 * Business intelligence and analytics for:
 * - User behavior tracking
 * - Feature usage
 * - Business metrics
 * - Conversion funnels
 */

import { logger } from './logger';
import { metrics } from './metrics';

// ============================================================================
// TYPES
// ============================================================================

export interface AnalyticsEvent {
  name: string;
  category: EventCategory;
  properties: Record<string, unknown>;
  timestamp: Date;
  userId?: string;
  sessionId?: string;
  dealId?: string;
}

export type EventCategory =
  | 'page_view'
  | 'user_action'
  | 'feature_usage'
  | 'business_event'
  | 'error'
  | 'performance';

export interface UserSession {
  id: string;
  userId?: string;
  startTime: Date;
  lastActivity: Date;
  pageViews: number;
  events: number;
  referrer?: string;
  userAgent?: string;
}

export interface FunnelStep {
  name: string;
  event: string;
  properties?: Record<string, unknown>;
}

export interface FunnelResult {
  name: string;
  steps: Array<{
    name: string;
    count: number;
    conversionRate: number;
    dropoffRate: number;
  }>;
  overallConversionRate: number;
}

export interface AnalyticsConfig {
  enabled: boolean;
  sampleRate: number;
  sessionTimeoutMs: number;
  maxEventsPerSession: number;
  excludePatterns: string[];
}

// ============================================================================
// DEFAULT CONFIGURATION
// ============================================================================

const DEFAULT_CONFIG: AnalyticsConfig = {
  enabled: true,
  sampleRate: 1.0, // 100%
  sessionTimeoutMs: 1800000, // 30 minutes
  maxEventsPerSession: 1000,
  excludePatterns: ['/health', '/api/health'],
};

// ============================================================================
// ANALYTICS CLASS
// ============================================================================

class Analytics {
  private config: AnalyticsConfig;
  private events: AnalyticsEvent[] = [];
  private sessions: Map<string, UserSession> = new Map();
  private currentSession: UserSession | null = null;
  private funnels: Map<string, FunnelStep[]> = new Map();
  private userProperties: Record<string, unknown> = {};

  constructor(config: Partial<AnalyticsConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.initSession();
  }

  // ============================================================================
  // CONFIGURATION
  // ============================================================================

  setConfig(config: Partial<AnalyticsConfig>): void {
    this.config = { ...this.config, ...config };
  }

  setEnabled(enabled: boolean): void {
    this.config.enabled = enabled;
  }

  // ============================================================================
  // USER IDENTIFICATION
  // ============================================================================

  /**
   * Identify a user
   */
  identify(userId: string, properties?: Record<string, unknown>): void {
    if (!this.config.enabled) return;

    this.userProperties = { ...this.userProperties, ...properties };
    
    if (this.currentSession) {
      this.currentSession.userId = userId;
    }

    this.track('user_identified', 'user_action', {
      userId,
      ...properties,
    });

    logger.info('User identified', { userId });
  }

  /**
   * Set user properties
   */
  setUserProperties(properties: Record<string, unknown>): void {
    this.userProperties = { ...this.userProperties, ...properties };
  }

  /**
   * Clear user identification
   */
  reset(): void {
    this.userProperties = {};
    this.currentSession = null;
    this.initSession();
  }

  // ============================================================================
  // EVENT TRACKING
  // ============================================================================

  /**
   * Track an event
   */
  track(
    name: string,
    category: EventCategory,
    properties: Record<string, unknown> = {}
  ): void {
    if (!this.config.enabled) return;
    if (!this.shouldSample()) return;
    if (this.isExcluded(name)) return;

    this.updateSession();

    const event: AnalyticsEvent = {
      name,
      category,
      properties: {
        ...properties,
        ...this.userProperties,
      },
      timestamp: new Date(),
      userId: this.currentSession?.userId,
      sessionId: this.currentSession?.id,
    };

    this.events.push(event);
    
    if (this.currentSession) {
      this.currentSession.events++;
    }

    // Record metric
    metrics.increment('analytics_events_total', 1, { category, event: name });

    // Limit events in memory
    if (this.events.length > 10000) {
      this.events = this.events.slice(-5000);
    }
  }

  /**
   * Track a page view
   */
  pageView(path: string, properties?: Record<string, unknown>): void {
    this.track('page_view', 'page_view', {
      path,
      title: typeof document !== 'undefined' ? document.title : undefined,
      referrer: typeof document !== 'undefined' ? document.referrer : undefined,
      ...properties,
    });

    if (this.currentSession) {
      this.currentSession.pageViews++;
    }
  }

  /**
   * Track a user action
   */
  action(action: string, properties?: Record<string, unknown>): void {
    this.track(action, 'user_action', properties);
  }

  /**
   * Track feature usage
   */
  featureUsed(feature: string, properties?: Record<string, unknown>): void {
    this.track(`feature_${feature}`, 'feature_usage', {
      feature,
      ...properties,
    });
  }

  /**
   * Track a business event
   */
  businessEvent(event: string, properties?: Record<string, unknown>): void {
    this.track(event, 'business_event', properties);
  }

  /**
   * Track an error
   */
  error(error: Error | string, properties?: Record<string, unknown>): void {
    const errorInfo = error instanceof Error
      ? { name: error.name, message: error.message, stack: error.stack }
      : { message: error };

    this.track('error', 'error', {
      ...errorInfo,
      ...properties,
    });
  }

  /**
   * Track performance
   */
  performance(metric: string, value: number, properties?: Record<string, unknown>): void {
    this.track(`performance_${metric}`, 'performance', {
      metric,
      value,
      ...properties,
    });
  }

  // ============================================================================
  // TIMING
  // ============================================================================

  /**
   * Start a timing measurement
   */
  startTiming(name: string): () => void {
    const startTime = performance.now();
    
    return () => {
      const duration = performance.now() - startTime;
      this.performance(name, duration);
    };
  }

  /**
   * Time an async operation
   */
  async timeAsync<T>(
    name: string,
    operation: () => Promise<T>
  ): Promise<T> {
    const endTiming = this.startTiming(name);
    try {
      const result = await operation();
      endTiming();
      return result;
    } catch (error) {
      endTiming();
      throw error;
    }
  }

  // ============================================================================
  // FUNNELS
  // ============================================================================

  /**
   * Define a funnel
   */
  defineFunnel(name: string, steps: FunnelStep[]): void {
    this.funnels.set(name, steps);
  }

  /**
   * Analyze a funnel
   */
  analyzeFunnel(name: string, timeRangeMs?: number): FunnelResult | null {
    const steps = this.funnels.get(name);
    if (!steps) return null;

    const cutoff = timeRangeMs ? Date.now() - timeRangeMs : 0;
    const relevantEvents = this.events.filter(
      e => e.timestamp.getTime() > cutoff
    );

    const stepCounts: number[] = [];
    let previousUsers = new Set<string>();

    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      const matchingEvents = relevantEvents.filter(e => {
        if (e.name !== step.event) return false;
        if (step.properties) {
          for (const [key, value] of Object.entries(step.properties)) {
            if (e.properties[key] !== value) return false;
          }
        }
        return true;
      });

      const users = new Set(
        matchingEvents
          .map(e => e.userId || e.sessionId)
          .filter((id): id is string => !!id)
      );

      if (i === 0) {
        stepCounts.push(users.size);
        previousUsers = users;
      } else {
        // Only count users who completed previous step
        const convertedUsers = new Set(
          [...users].filter(u => previousUsers.has(u))
        );
        stepCounts.push(convertedUsers.size);
        previousUsers = convertedUsers;
      }
    }

    const result: FunnelResult = {
      name,
      steps: steps.map((step, i) => ({
        name: step.name,
        count: stepCounts[i],
        conversionRate: i === 0 ? 100 : (stepCounts[i] / stepCounts[0]) * 100,
        dropoffRate: i === 0 ? 0 : ((stepCounts[i - 1] - stepCounts[i]) / stepCounts[i - 1]) * 100,
      })),
      overallConversionRate: stepCounts.length > 0
        ? (stepCounts[stepCounts.length - 1] / stepCounts[0]) * 100
        : 0,
    };

    return result;
  }

  // ============================================================================
  // REPORTING
  // ============================================================================

  /**
   * Get events by category
   */
  getEventsByCategory(category: EventCategory, limit?: number): AnalyticsEvent[] {
    const filtered = this.events.filter(e => e.category === category);
    return limit ? filtered.slice(-limit) : filtered;
  }

  /**
   * Get event counts by name
   */
  getEventCounts(timeRangeMs?: number): Record<string, number> {
    const cutoff = timeRangeMs ? Date.now() - timeRangeMs : 0;
    const counts: Record<string, number> = {};

    for (const event of this.events) {
      if (event.timestamp.getTime() > cutoff) {
        counts[event.name] = (counts[event.name] || 0) + 1;
      }
    }

    return counts;
  }

  /**
   * Get session statistics
   */
  getSessionStats(): {
    totalSessions: number;
    activeSessions: number;
    avgPageViews: number;
    avgEvents: number;
    avgDuration: number;
  } {
    const sessions = Array.from(this.sessions.values());
    const activeCutoff = Date.now() - this.config.sessionTimeoutMs;
    const activeSessions = sessions.filter(
      s => s.lastActivity.getTime() > activeCutoff
    );

    const totalPageViews = sessions.reduce((sum, s) => sum + s.pageViews, 0);
    const totalEvents = sessions.reduce((sum, s) => sum + s.events, 0);
    const totalDuration = sessions.reduce(
      (sum, s) => sum + (s.lastActivity.getTime() - s.startTime.getTime()),
      0
    );

    return {
      totalSessions: sessions.length,
      activeSessions: activeSessions.length,
      avgPageViews: sessions.length > 0 ? totalPageViews / sessions.length : 0,
      avgEvents: sessions.length > 0 ? totalEvents / sessions.length : 0,
      avgDuration: sessions.length > 0 ? totalDuration / sessions.length : 0,
    };
  }

  /**
   * Export analytics data
   */
  export(): {
    events: AnalyticsEvent[];
    sessions: UserSession[];
    funnels: Record<string, FunnelStep[]>;
  } {
    return {
      events: [...this.events],
      sessions: Array.from(this.sessions.values()),
      funnels: Object.fromEntries(this.funnels),
    };
  }

  // ============================================================================
  // PRIVATE METHODS
  // ============================================================================

  private initSession(): void {
    const sessionId = `session_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    
    this.currentSession = {
      id: sessionId,
      startTime: new Date(),
      lastActivity: new Date(),
      pageViews: 0,
      events: 0,
      referrer: typeof document !== 'undefined' ? document.referrer : undefined,
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
    };

    this.sessions.set(sessionId, this.currentSession);
  }

  private updateSession(): void {
    if (!this.currentSession) {
      this.initSession();
      return;
    }

    const now = Date.now();
    const lastActivity = this.currentSession.lastActivity.getTime();

    // Check if session has timed out
    if (now - lastActivity > this.config.sessionTimeoutMs) {
      this.initSession();
      return;
    }

    this.currentSession.lastActivity = new Date();
  }

  private shouldSample(): boolean {
    return Math.random() < this.config.sampleRate;
  }

  private isExcluded(name: string): boolean {
    return this.config.excludePatterns.some(pattern => {
      if (pattern.includes('*')) {
        const regex = new RegExp(pattern.replace(/\*/g, '.*'));
        return regex.test(name);
      }
      return name === pattern;
    });
  }
}

// ============================================================================
// SINGLETON INSTANCE
// ============================================================================

export const analytics = new Analytics();

// ============================================================================
// CONVENIENCE FUNCTIONS
// ============================================================================

export const track = {
  pageView: (path: string, properties?: Record<string, unknown>) =>
    analytics.pageView(path, properties),
  action: (action: string, properties?: Record<string, unknown>) =>
    analytics.action(action, properties),
  feature: (feature: string, properties?: Record<string, unknown>) =>
    analytics.featureUsed(feature, properties),
  business: (event: string, properties?: Record<string, unknown>) =>
    analytics.businessEvent(event, properties),
  error: (error: Error | string, properties?: Record<string, unknown>) =>
    analytics.error(error, properties),
  performance: (metric: string, value: number, properties?: Record<string, unknown>) =>
    analytics.performance(metric, value, properties),
};

// ============================================================================
// REACT HOOK
// ============================================================================

import { useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';

export function useAnalytics() {
  const location = useLocation();

  // Track page views
  useEffect(() => {
    analytics.pageView(location.pathname);
  }, [location.pathname]);

  const trackAction = useCallback((action: string, properties?: Record<string, unknown>) => {
    analytics.action(action, properties);
  }, []);

  const trackFeature = useCallback((feature: string, properties?: Record<string, unknown>) => {
    analytics.featureUsed(feature, properties);
  }, []);

  const trackBusiness = useCallback((event: string, properties?: Record<string, unknown>) => {
    analytics.businessEvent(event, properties);
  }, []);

  const trackError = useCallback((error: Error | string, properties?: Record<string, unknown>) => {
    analytics.error(error, properties);
  }, []);

  const startTiming = useCallback((name: string) => {
    return analytics.startTiming(name);
  }, []);

  return {
    trackAction,
    trackFeature,
    trackBusiness,
    trackError,
    startTiming,
  };
}

// ============================================================================
// PREDEFINED FUNNELS
// ============================================================================

// Deal creation funnel
analytics.defineFunnel('deal_creation', [
  { name: 'Start', event: 'deal_creation_started' },
  { name: 'Basic Info', event: 'deal_basic_info_completed' },
  { name: 'Stakeholders', event: 'deal_stakeholders_added' },
  { name: 'Waterfall', event: 'deal_waterfall_configured' },
  { name: 'Complete', event: 'deal_created' },
]);

// Stakeholder onboarding funnel
analytics.defineFunnel('stakeholder_onboarding', [
  { name: 'Invited', event: 'stakeholder_invited' },
  { name: 'Registered', event: 'stakeholder_registered' },
  { name: 'KYC Started', event: 'stakeholder_kyc_started' },
  { name: 'KYC Completed', event: 'stakeholder_kyc_completed' },
  { name: 'Bank Added', event: 'stakeholder_bank_added' },
]);

// Payment funnel
analytics.defineFunnel('payment_processing', [
  { name: 'Initiated', event: 'payment_initiated' },
  { name: 'Approved', event: 'payment_approved' },
  { name: 'Processing', event: 'payment_processing' },
  { name: 'Completed', event: 'payment_completed' },
]);
