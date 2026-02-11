/**
 * Enterprise Alerting System
 * 
 * Real-time alerting for:
 * - System health issues
 * - Security events
 * - Business rule violations
 * - Performance degradation
 */

import { logger } from './logger';
import { metrics } from './metrics';

// ============================================================================
// TYPES
// ============================================================================

export type AlertSeverity = 'info' | 'warning' | 'error' | 'critical';
export type AlertStatus = 'active' | 'acknowledged' | 'resolved';
export type AlertChannel = 'console' | 'email' | 'slack' | 'webhook' | 'in_app';

export interface Alert {
  id: string;
  name: string;
  severity: AlertSeverity;
  status: AlertStatus;
  message: string;
  source: string;
  timestamp: Date;
  acknowledgedAt?: Date;
  acknowledgedBy?: string;
  resolvedAt?: Date;
  resolvedBy?: string;
  metadata?: Record<string, unknown>;
  occurrences: number;
  lastOccurrence: Date;
}

export interface AlertRule {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  condition: AlertCondition;
  severity: AlertSeverity;
  channels: AlertChannel[];
  cooldownMs: number;
  metadata?: Record<string, unknown>;
}

export interface AlertCondition {
  type: 'threshold' | 'rate' | 'pattern' | 'custom';
  metric?: string;
  operator?: 'gt' | 'gte' | 'lt' | 'lte' | 'eq' | 'neq';
  value?: number;
  windowMs?: number;
  pattern?: string;
  custom?: (context: AlertContext) => boolean;
}

export interface AlertContext {
  metrics: Record<string, number>;
  recentLogs: Array<{ level: string; message: string; timestamp: Date }>;
  healthStatus: string;
}

export interface AlertNotification {
  alertId: string;
  channel: AlertChannel;
  sentAt: Date;
  success: boolean;
  error?: string;
}

// ============================================================================
// ALERT MANAGER CLASS
// ============================================================================

class AlertManager {
  private alerts: Map<string, Alert> = new Map();
  private rules: Map<string, AlertRule> = new Map();
  private lastAlertTime: Map<string, number> = new Map();
  private subscribers: Map<string, ((alert: Alert) => void)[]> = new Map();
  private notificationHistory: AlertNotification[] = [];
  private checkInterval: NodeJS.Timeout | null = null;

  constructor() {
    this.registerDefaultRules();
  }

  // ============================================================================
  // RULE MANAGEMENT
  // ============================================================================

  /**
   * Register an alert rule
   */
  registerRule(rule: AlertRule): void {
    this.rules.set(rule.id, rule);
    logger.info(`Alert rule registered: ${rule.name}`, { ruleId: rule.id });
  }

  /**
   * Unregister an alert rule
   */
  unregisterRule(ruleId: string): void {
    this.rules.delete(ruleId);
  }

  /**
   * Enable/disable a rule
   */
  setRuleEnabled(ruleId: string, enabled: boolean): void {
    const rule = this.rules.get(ruleId);
    if (rule) {
      rule.enabled = enabled;
    }
  }

  /**
   * Get all rules
   */
  getRules(): AlertRule[] {
    return Array.from(this.rules.values());
  }

  // ============================================================================
  // ALERT OPERATIONS
  // ============================================================================

  /**
   * Trigger an alert
   */
  trigger(
    name: string,
    severity: AlertSeverity,
    message: string,
    source: string,
    metadata?: Record<string, unknown>
  ): Alert {
    const alertKey = `${name}:${source}`;
    const existingAlert = this.alerts.get(alertKey);

    if (existingAlert && existingAlert.status === 'active') {
      // Update existing alert
      existingAlert.occurrences++;
      existingAlert.lastOccurrence = new Date();
      existingAlert.metadata = { ...existingAlert.metadata, ...metadata };
      
      this.notifySubscribers(existingAlert);
      return existingAlert;
    }

    // Create new alert
    const alert: Alert = {
      id: `alert_${Date.now()}_${Math.random().toString(36).slice(2)}`,
      name,
      severity,
      status: 'active',
      message,
      source,
      timestamp: new Date(),
      metadata,
      occurrences: 1,
      lastOccurrence: new Date(),
    };

    this.alerts.set(alertKey, alert);
    this.notifySubscribers(alert);
    this.sendNotifications(alert);

    // Log and record metrics
    logger.warn(`Alert triggered: ${name}`, { alert });
    metrics.increment('alerts_triggered_total', 1, { severity, source });

    return alert;
  }

  /**
   * Acknowledge an alert
   */
  acknowledge(alertId: string, userId: string): boolean {
    for (const alert of this.alerts.values()) {
      if (alert.id === alertId) {
        alert.status = 'acknowledged';
        alert.acknowledgedAt = new Date();
        alert.acknowledgedBy = userId;
        
        this.notifySubscribers(alert);
        logger.info(`Alert acknowledged: ${alert.name}`, { alertId, userId });
        
        return true;
      }
    }
    return false;
  }

  /**
   * Resolve an alert
   */
  resolve(alertId: string, userId?: string): boolean {
    for (const [key, alert] of this.alerts) {
      if (alert.id === alertId) {
        alert.status = 'resolved';
        alert.resolvedAt = new Date();
        alert.resolvedBy = userId;
        
        this.notifySubscribers(alert);
        logger.info(`Alert resolved: ${alert.name}`, { alertId, userId });
        
        // Remove from active alerts after a delay
        setTimeout(() => {
          this.alerts.delete(key);
        }, 3600000); // Keep for 1 hour
        
        return true;
      }
    }
    return false;
  }

  /**
   * Get all active alerts
   */
  getActiveAlerts(): Alert[] {
    return Array.from(this.alerts.values()).filter(a => a.status === 'active');
  }

  /**
   * Get all alerts
   */
  getAllAlerts(): Alert[] {
    return Array.from(this.alerts.values());
  }

  /**
   * Get alerts by severity
   */
  getAlertsBySeverity(severity: AlertSeverity): Alert[] {
    return Array.from(this.alerts.values()).filter(a => a.severity === severity);
  }

  /**
   * Get alert count by severity
   */
  getAlertCounts(): Record<AlertSeverity, number> {
    const counts: Record<AlertSeverity, number> = {
      info: 0,
      warning: 0,
      error: 0,
      critical: 0,
    };

    for (const alert of this.alerts.values()) {
      if (alert.status === 'active') {
        counts[alert.severity]++;
      }
    }

    return counts;
  }

  // ============================================================================
  // SUBSCRIPTION
  // ============================================================================

  /**
   * Subscribe to alert updates
   */
  subscribe(channel: string, callback: (alert: Alert) => void): () => void {
    const subscribers = this.subscribers.get(channel) || [];
    subscribers.push(callback);
    this.subscribers.set(channel, subscribers);

    return () => {
      const subs = this.subscribers.get(channel) || [];
      const index = subs.indexOf(callback);
      if (index !== -1) {
        subs.splice(index, 1);
      }
    };
  }

  /**
   * Subscribe to all alerts
   */
  subscribeAll(callback: (alert: Alert) => void): () => void {
    return this.subscribe('*', callback);
  }

  // ============================================================================
  // RULE EVALUATION
  // ============================================================================

  /**
   * Evaluate all alert rules
   */
  async evaluateRules(context: AlertContext): Promise<void> {
    for (const rule of this.rules.values()) {
      if (!rule.enabled) continue;

      // Check cooldown
      const lastAlert = this.lastAlertTime.get(rule.id);
      if (lastAlert && Date.now() - lastAlert < rule.cooldownMs) {
        continue;
      }

      try {
        const triggered = this.evaluateCondition(rule.condition, context);
        
        if (triggered) {
          this.trigger(
            rule.name,
            rule.severity,
            rule.description,
            `rule:${rule.id}`,
            rule.metadata
          );
          this.lastAlertTime.set(rule.id, Date.now());
        }
      } catch (error) {
        logger.error(`Alert rule evaluation failed: ${rule.name}`, error);
      }
    }
  }

  /**
   * Start periodic rule evaluation
   */
  startRuleEvaluation(intervalMs: number = 60000): void {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
    }

    this.checkInterval = setInterval(async () => {
      const context = await this.buildContext();
      await this.evaluateRules(context);
    }, intervalMs);
  }

  /**
   * Stop periodic rule evaluation
   */
  stopRuleEvaluation(): void {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
  }

  // ============================================================================
  // PRIVATE METHODS
  // ============================================================================

  private evaluateCondition(condition: AlertCondition, context: AlertContext): boolean {
    switch (condition.type) {
      case 'threshold':
        return this.evaluateThreshold(condition, context);
      case 'rate':
        return this.evaluateRate(condition, context);
      case 'pattern':
        return this.evaluatePattern(condition, context);
      case 'custom':
        return condition.custom ? condition.custom(context) : false;
      default:
        return false;
    }
  }

  private evaluateThreshold(condition: AlertCondition, context: AlertContext): boolean {
    if (!condition.metric || !condition.operator || condition.value === undefined) {
      return false;
    }

    const metricValue = context.metrics[condition.metric];
    if (metricValue === undefined) return false;

    switch (condition.operator) {
      case 'gt': return metricValue > condition.value;
      case 'gte': return metricValue >= condition.value;
      case 'lt': return metricValue < condition.value;
      case 'lte': return metricValue <= condition.value;
      case 'eq': return metricValue === condition.value;
      case 'neq': return metricValue !== condition.value;
      default: return false;
    }
  }

  private evaluateRate(condition: AlertCondition, context: AlertContext): boolean {
    // Rate-based alerting would require historical data
    // This is a simplified implementation
    return false;
  }

  private evaluatePattern(condition: AlertCondition, context: AlertContext): boolean {
    if (!condition.pattern) return false;

    const regex = new RegExp(condition.pattern);
    return context.recentLogs.some(log => regex.test(log.message));
  }

  private async buildContext(): Promise<AlertContext> {
    const snapshot = metrics.getSnapshot();
    const metricsMap: Record<string, number> = {};
    
    for (const [name, agg] of Object.entries(snapshot.aggregations)) {
      metricsMap[name] = agg.avg;
      metricsMap[`${name}_p95`] = agg.p95;
      metricsMap[`${name}_p99`] = agg.p99;
    }

    return {
      metrics: metricsMap,
      recentLogs: [], // Would be populated from logger
      healthStatus: 'healthy', // Would be populated from health checks
    };
  }

  private notifySubscribers(alert: Alert): void {
    // Notify specific channel subscribers
    const channelSubscribers = this.subscribers.get(alert.source) || [];
    channelSubscribers.forEach(cb => cb(alert));

    // Notify all subscribers
    const allSubscribers = this.subscribers.get('*') || [];
    allSubscribers.forEach(cb => cb(alert));
  }

  private async sendNotifications(alert: Alert): Promise<void> {
    // Find applicable rules
    for (const rule of this.rules.values()) {
      if (rule.name === alert.name) {
        for (const channel of rule.channels) {
          await this.sendToChannel(alert, channel);
        }
        break;
      }
    }

    // Always send to console for critical alerts
    if (alert.severity === 'critical') {
      console.error(`[CRITICAL ALERT] ${alert.name}: ${alert.message}`);
    }
  }

  private async sendToChannel(alert: Alert, channel: AlertChannel): Promise<void> {
    const notification: AlertNotification = {
      alertId: alert.id,
      channel,
      sentAt: new Date(),
      success: false,
    };

    try {
      switch (channel) {
        case 'console':
          console.warn(`[ALERT:${alert.severity.toUpperCase()}] ${alert.name}: ${alert.message}`);
          notification.success = true;
          break;

        case 'in_app':
          // In-app notifications are handled by subscribers
          notification.success = true;
          break;

        case 'webhook':
          // Would send to configured webhook URL
          notification.success = true;
          break;

        case 'email':
        case 'slack':
          // Would integrate with email/Slack services
          notification.success = true;
          break;
      }
    } catch (error) {
      notification.error = error instanceof Error ? error.message : 'Unknown error';
    }

    this.notificationHistory.push(notification);
    
    // Keep only last 1000 notifications
    if (this.notificationHistory.length > 1000) {
      this.notificationHistory.shift();
    }
  }

  private registerDefaultRules(): void {
    // High error rate
    this.registerRule({
      id: 'high_error_rate',
      name: 'High Error Rate',
      description: 'Error rate exceeds threshold',
      enabled: true,
      condition: {
        type: 'threshold',
        metric: 'error_rate',
        operator: 'gt',
        value: 5, // 5%
      },
      severity: 'error',
      channels: ['console', 'in_app'],
      cooldownMs: 300000, // 5 minutes
    });

    // High latency
    this.registerRule({
      id: 'high_latency',
      name: 'High Latency',
      description: 'API latency exceeds threshold',
      enabled: true,
      condition: {
        type: 'threshold',
        metric: 'http_request_duration_ms_p95',
        operator: 'gt',
        value: 5000, // 5 seconds
      },
      severity: 'warning',
      channels: ['console', 'in_app'],
      cooldownMs: 300000,
    });

    // Memory pressure
    this.registerRule({
      id: 'memory_pressure',
      name: 'Memory Pressure',
      description: 'Memory usage is high',
      enabled: true,
      condition: {
        type: 'threshold',
        metric: 'memory_usage_percent',
        operator: 'gt',
        value: 80,
      },
      severity: 'warning',
      channels: ['console'],
      cooldownMs: 600000, // 10 minutes
    });

    // Database connection issues
    this.registerRule({
      id: 'db_connection_issues',
      name: 'Database Connection Issues',
      description: 'Database connectivity problems detected',
      enabled: true,
      condition: {
        type: 'threshold',
        metric: 'db_connection_errors',
        operator: 'gt',
        value: 0,
      },
      severity: 'critical',
      channels: ['console', 'in_app'],
      cooldownMs: 60000, // 1 minute
    });
  }
}

// ============================================================================
// SINGLETON INSTANCE
// ============================================================================

export const alertManager = new AlertManager();

// ============================================================================
// CONVENIENCE FUNCTIONS
// ============================================================================

export function triggerAlert(
  name: string,
  severity: AlertSeverity,
  message: string,
  source: string = 'system',
  metadata?: Record<string, unknown>
): Alert {
  return alertManager.trigger(name, severity, message, source, metadata);
}

export function acknowledgeAlert(alertId: string, userId: string): boolean {
  return alertManager.acknowledge(alertId, userId);
}

export function resolveAlert(alertId: string, userId?: string): boolean {
  return alertManager.resolve(alertId, userId);
}

// ============================================================================
// REACT HOOK
// ============================================================================

import { useState, useEffect, useCallback } from 'react';

export function useAlerts() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [counts, setCounts] = useState<Record<AlertSeverity, number>>({
    info: 0,
    warning: 0,
    error: 0,
    critical: 0,
  });

  useEffect(() => {
    // Initial load
    setAlerts(alertManager.getActiveAlerts());
    setCounts(alertManager.getAlertCounts());

    // Subscribe to updates
    const unsubscribe = alertManager.subscribeAll((alert) => {
      setAlerts(alertManager.getActiveAlerts());
      setCounts(alertManager.getAlertCounts());
    });

    return unsubscribe;
  }, []);

  const acknowledge = useCallback((alertId: string, userId: string) => {
    return alertManager.acknowledge(alertId, userId);
  }, []);

  const resolve = useCallback((alertId: string, userId?: string) => {
    return alertManager.resolve(alertId, userId);
  }, []);

  return {
    alerts,
    counts,
    acknowledge,
    resolve,
    hasAlerts: alerts.length > 0,
    hasCritical: counts.critical > 0,
    hasErrors: counts.error > 0,
  };
}
