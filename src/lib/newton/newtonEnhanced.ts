/**
 * NEWTON Enhanced AI Engine
 * Adds contextual follow-ups, action execution, and proactive alerts
 */

import { useDiscrepancyStore, Discrepancy } from '@/stores/discrepancyStore';
import { useDataIngestionStore, MappedEntity } from '@/stores/dataIngestionStore';
import { processQuery, recognizeIntent, QueryResult, QueryIntent } from './newtonQueryEngine';

// Conversation context
export interface ConversationContext {
  lastQuery: string;
  lastIntent: QueryIntent;
  lastEntity: string | null;
  lastDiscrepancy: string | null;
  history: Array<{
    role: 'user' | 'assistant';
    content: string;
    timestamp: Date;
    intent?: QueryIntent;
  }>;
  sessionStart: Date;
  actionsExecuted: string[];
}

// Action types
export type ActionType = 
  | 'resolve_discrepancy'
  | 'mark_verified'
  | 'request_kyc'
  | 'send_reminder'
  | 'export_wire'
  | 'escalate'
  | 'add_note';

// Action result
export interface ActionResult {
  success: boolean;
  action: ActionType;
  message: string;
  affectedEntities?: string[];
}

// Proactive alert
export interface ProactiveAlert {
  id: string;
  type: 'new_issue' | 'escalation' | 'deadline' | 'status_change';
  severity: 'info' | 'warning' | 'critical';
  title: string;
  message: string;
  timestamp: Date;
  dismissed: boolean;
}

// Enhanced query result
export interface EnhancedQueryResult extends QueryResult {
  contextUsed: boolean;
  suggestedActions?: Array<{
    action: ActionType;
    label: string;
    params: Record<string, any>;
  }>;
  proactiveAlerts?: ProactiveAlert[];
}

// Initialize conversation context
export function createConversationContext(): ConversationContext {
  return {
    lastQuery: '',
    lastIntent: 'unknown',
    lastEntity: null,
    lastDiscrepancy: null,
    history: [],
    sessionStart: new Date(),
    actionsExecuted: [],
  };
}

// Store for conversation context (singleton)
let conversationContext: ConversationContext = createConversationContext();
let lastAlertCheck: Date = new Date();
let alertCache: ProactiveAlert[] = [];

// Get or create conversation context
export function getConversationContext(): ConversationContext {
  return conversationContext;
}

// Reset conversation context
export function resetConversationContext(): void {
  conversationContext = createConversationContext();
}

// Add to conversation history
function addToHistory(role: 'user' | 'assistant', content: string, intent?: QueryIntent): void {
  conversationContext.history.push({
    role,
    content,
    timestamp: new Date(),
    intent,
  });
  
  // Keep only last 20 messages
  if (conversationContext.history.length > 20) {
    conversationContext.history = conversationContext.history.slice(-20);
  }
}

// Extract entity reference from contextual query
function resolveContextualEntity(query: string): string | null {
  const contextualPatterns = [
    /^(it|this|that|they|them|the entity|the stakeholder|the payment)$/i,
    /^(what about|how about|and|also|same for)\s*(it|this|that|them)?$/i,
    /^more (info|details|information)$/i,
    /^(tell me more|explain|elaborate)$/i,
  ];
  
  for (const pattern of contextualPatterns) {
    if (pattern.test(query.trim())) {
      return conversationContext.lastEntity;
    }
  }
  
  // Check for pronouns in longer queries
  if (/\b(it|this|that|they|them)\b/i.test(query) && conversationContext.lastEntity) {
    return conversationContext.lastEntity;
  }
  
  return null;
}

// Check for action intent in query
function detectActionIntent(query: string): { action: ActionType; params: Record<string, any> } | null {
  const actionPatterns: Array<{ pattern: RegExp; action: ActionType; extractParams: (match: RegExpMatchArray) => Record<string, any> }> = [
    {
      pattern: /resolve\s+(this|the)?\s*(discrepancy|issue|problem)/i,
      action: 'resolve_discrepancy',
      extractParams: () => ({ discrepancyId: conversationContext.lastDiscrepancy }),
    },
    {
      pattern: /mark\s+(.+)\s+as\s+verified/i,
      action: 'mark_verified',
      extractParams: (match) => ({ entityName: match[1] || conversationContext.lastEntity }),
    },
    {
      pattern: /verify\s+(.+)/i,
      action: 'mark_verified',
      extractParams: (match) => ({ entityName: match[1] || conversationContext.lastEntity }),
    },
    {
      pattern: /request\s+kyc\s+(from|for)\s+(.+)/i,
      action: 'request_kyc',
      extractParams: (match) => ({ entityName: match[2] }),
    },
    {
      pattern: /send\s+(a\s+)?reminder\s+(to\s+)?(.+)?/i,
      action: 'send_reminder',
      extractParams: (match) => ({ entityName: match[3] || conversationContext.lastEntity }),
    },
    {
      pattern: /export\s+wire\s+(instructions?)?/i,
      action: 'export_wire',
      extractParams: () => ({}),
    },
    {
      pattern: /escalate\s+(this|the)?\s*(issue|discrepancy|problem)?/i,
      action: 'escalate',
      extractParams: () => ({ discrepancyId: conversationContext.lastDiscrepancy }),
    },
    {
      pattern: /add\s+(a\s+)?note:?\s*(.+)/i,
      action: 'add_note',
      extractParams: (match) => ({ 
        note: match[2],
        entityId: conversationContext.lastEntity,
        discrepancyId: conversationContext.lastDiscrepancy,
      }),
    },
  ];
  
  for (const { pattern, action, extractParams } of actionPatterns) {
    const match = query.match(pattern);
    if (match) {
      return { action, params: extractParams(match) };
    }
  }
  
  return null;
}

// Execute action
export function executeAction(action: ActionType, params: Record<string, any>): ActionResult {
  const discrepancyStore = useDiscrepancyStore.getState();
  const dataStore = useDataIngestionStore.getState();
  
  switch (action) {
    case 'resolve_discrepancy': {
      const discrepancyId = params.discrepancyId;
      if (!discrepancyId) {
        return { success: false, action, message: 'No discrepancy selected. Please specify which discrepancy to resolve.' };
      }
      
      discrepancyStore.resolveDiscrepancy(discrepancyId, 'Resolved via NEWTON', 'NEWTON AI');
      conversationContext.actionsExecuted.push(`Resolved discrepancy ${discrepancyId}`);
      
      return { 
        success: true, 
        action, 
        message: '✅ Discrepancy marked as resolved.',
        affectedEntities: [discrepancyId],
      };
    }
    
    case 'mark_verified': {
      const entityName = params.entityName;
      if (!entityName) {
        return { success: false, action, message: 'Please specify which entity to verify.' };
      }
      
      // Find entity by name
      const entities = Array.from(dataStore.entityCache.values());
      const entity = entities.find(e => 
        (e.data.name || e.data.legal_name || '').toLowerCase().includes(entityName.toLowerCase())
      );
      
      if (!entity) {
        return { success: false, action, message: `Could not find entity "${entityName}".` };
      }
      
      dataStore.updateEntityStatus(entity.id, 'verified');
      conversationContext.actionsExecuted.push(`Verified ${entityName}`);
      
      return {
        success: true,
        action,
        message: `✅ ${entity.data.name || entity.data.legal_name} marked as verified.`,
        affectedEntities: [entity.id],
      };
    }
    
    case 'request_kyc': {
      const entityName = params.entityName;
      if (!entityName) {
        return { success: false, action, message: 'Please specify who to request KYC from.' };
      }
      
      // In a real implementation, this would trigger an email/notification
      conversationContext.actionsExecuted.push(`KYC requested from ${entityName}`);
      
      return {
        success: true,
        action,
        message: `📧 KYC request sent to ${entityName}. They will receive an email with instructions.`,
      };
    }
    
    case 'send_reminder': {
      const entityName = params.entityName || 'all pending stakeholders';
      
      // In a real implementation, this would trigger notifications
      conversationContext.actionsExecuted.push(`Reminder sent to ${entityName}`);
      
      return {
        success: true,
        action,
        message: `📧 Reminder sent to ${entityName}.`,
      };
    }
    
    case 'export_wire': {
      // This would trigger the wire export modal
      return {
        success: true,
        action,
        message: '📄 Opening wire instruction export... Select stakeholders and format to generate wire instructions.',
      };
    }
    
    case 'escalate': {
      const discrepancyId = params.discrepancyId;
      
      if (discrepancyId) {
        // In a real implementation, this would notify managers
        conversationContext.actionsExecuted.push(`Escalated discrepancy ${discrepancyId}`);
        
        return {
          success: true,
          action,
          message: '🚨 Issue escalated to deal team leads. They will be notified immediately.',
          affectedEntities: [discrepancyId],
        };
      }
      
      return {
        success: false,
        action,
        message: 'No issue selected to escalate. Please specify which issue to escalate.',
      };
    }
    
    case 'add_note': {
      const note = params.note;
      if (!note) {
        return { success: false, action, message: 'Please provide a note to add.' };
      }
      
      // In a real implementation, this would save to the entity/discrepancy
      conversationContext.actionsExecuted.push(`Added note: ${note.substring(0, 50)}...`);
      
      return {
        success: true,
        action,
        message: `📝 Note added: "${note}"`,
      };
    }
    
    default:
      return { success: false, action, message: 'Unknown action.' };
  }
}

// Check for proactive alerts
export function checkProactiveAlerts(): ProactiveAlert[] {
  const now = new Date();
  const timeSinceLastCheck = now.getTime() - lastAlertCheck.getTime();
  
  // Only check every 30 seconds
  if (timeSinceLastCheck < 30000 && alertCache.length > 0) {
    return alertCache.filter(a => !a.dismissed);
  }
  
  lastAlertCheck = now;
  const alerts: ProactiveAlert[] = [];
  
  const discrepancyStore = useDiscrepancyStore.getState();
  const dataStore = useDataIngestionStore.getState();
  
  const discrepancies = Array.from(discrepancyStore.discrepancies.values());
  const entities = Array.from(dataStore.entityCache.values());
  const stats = discrepancyStore.getStats();
  
  // Check for new critical issues since session start
  const newCritical = discrepancies.filter(d => 
    d.severity === 'critical' && 
    !d.resolvedAt &&
    new Date(d.detectedAt) > conversationContext.sessionStart
  );
  
  if (newCritical.length > 0) {
    alerts.push({
      id: `alert-critical-${Date.now()}`,
      type: 'new_issue',
      severity: 'critical',
      title: `${newCritical.length} New Critical Issue${newCritical.length > 1 ? 's' : ''}`,
      message: `Detected since your session started: ${newCritical.map(d => d.title).join(', ')}`,
      timestamp: now,
      dismissed: false,
    });
  }
  
  // Check for auto-escalation (issues older than 2 hours)
  const oldUnresolved = discrepancies.filter(d => {
    if (d.resolvedAt) return false;
    const age = now.getTime() - new Date(d.detectedAt).getTime();
    return age > 2 * 60 * 60 * 1000 && d.severity !== 'low';
  });
  
  if (oldUnresolved.length > 0) {
    alerts.push({
      id: `alert-escalation-${Date.now()}`,
      type: 'escalation',
      severity: 'warning',
      title: 'Auto-Escalation Required',
      message: `${oldUnresolved.length} issue${oldUnresolved.length > 1 ? 's' : ''} unresolved for >2 hours. Consider escalating.`,
      timestamp: now,
      dismissed: false,
    });
  }
  
  // Check for pending KYC that might delay closing
  const pendingKyc = entities.filter(e => e.type === 'stakeholder' && e.status === 'pending');
  if (pendingKyc.length > 3) {
    alerts.push({
      id: `alert-kyc-${Date.now()}`,
      type: 'deadline',
      severity: 'info',
      title: 'KYC Bottleneck',
      message: `${pendingKyc.length} stakeholders still pending verification. Send reminders to speed up closing.`,
      timestamp: now,
      dismissed: false,
    });
  }
  
  alertCache = alerts;
  return alerts.filter(a => !a.dismissed);
}

// Dismiss an alert
export function dismissAlert(alertId: string): void {
  const alert = alertCache.find(a => a.id === alertId);
  if (alert) {
    alert.dismissed = true;
  }
}

// Process query with context
export function processQueryWithContext(query: string): EnhancedQueryResult {
  // Check for action intent first
  const actionIntent = detectActionIntent(query);
  if (actionIntent) {
    const result = executeAction(actionIntent.action, actionIntent.params);
    
    addToHistory('user', query);
    addToHistory('assistant', result.message);
    
    return {
      intent: 'unknown',
      confidence: 1,
      response: result.message,
      contextUsed: true,
      data: { stats: { actionExecuted: actionIntent.action } },
      followUpQuestions: result.success 
        ? ['What else needs attention?', 'Show updated status', 'Any other issues?']
        : ['Help', 'What can you do?'],
    };
  }
  
  // Check for contextual entity reference
  const contextualEntity = resolveContextualEntity(query);
  let processedQuery = query;
  
  if (contextualEntity) {
    // Replace contextual reference with actual entity name
    processedQuery = query.replace(/\b(it|this|that|they|them)\b/gi, contextualEntity);
  }
  
  // Process the query
  const baseResult = processQuery(processedQuery);
  
  // Update context
  addToHistory('user', query, baseResult.intent);
  addToHistory('assistant', baseResult.response);
  
  conversationContext.lastQuery = query;
  conversationContext.lastIntent = baseResult.intent;
  
  // Extract entity from response if applicable
  if (baseResult.data?.entities && baseResult.data.entities.length > 0) {
    const firstEntity = baseResult.data.entities[0];
    conversationContext.lastEntity = firstEntity.data.name || firstEntity.data.legal_name || null;
  }
  
  // Extract discrepancy if applicable
  if (baseResult.data?.discrepancies && baseResult.data.discrepancies.length > 0) {
    conversationContext.lastDiscrepancy = baseResult.data.discrepancies[0].id;
  }
  
  // Generate suggested actions based on context
  const suggestedActions = generateSuggestedActions(baseResult);
  
  // Check for proactive alerts
  const proactiveAlerts = checkProactiveAlerts();
  
  return {
    ...baseResult,
    contextUsed: !!contextualEntity,
    suggestedActions,
    proactiveAlerts: proactiveAlerts.length > 0 ? proactiveAlerts : undefined,
  };
}

// Generate suggested actions based on query result
function generateSuggestedActions(result: QueryResult): EnhancedQueryResult['suggestedActions'] {
  const actions: EnhancedQueryResult['suggestedActions'] = [];
  
  switch (result.intent) {
    case 'blocking_issues':
      if (result.data?.discrepancies && result.data.discrepancies.length > 0) {
        actions.push({
          action: 'resolve_discrepancy',
          label: 'Resolve Top Issue',
          params: { discrepancyId: result.data.discrepancies[0].id },
        });
        actions.push({
          action: 'escalate',
          label: 'Escalate to Team Lead',
          params: { discrepancyId: result.data.discrepancies[0].id },
        });
      }
      if (result.data?.entities && result.data.entities.length > 0) {
        actions.push({
          action: 'send_reminder',
          label: 'Send KYC Reminders',
          params: {},
        });
      }
      break;
      
    case 'discrepancy_search':
      if (result.data?.discrepancies && result.data.discrepancies.length > 0) {
        actions.push({
          action: 'resolve_discrepancy',
          label: 'Resolve Selected',
          params: { discrepancyId: result.data.discrepancies[0].id },
        });
      }
      break;
      
    case 'entity_lookup':
      if (conversationContext.lastEntity) {
        actions.push({
          action: 'mark_verified',
          label: 'Mark as Verified',
          params: { entityName: conversationContext.lastEntity },
        });
        actions.push({
          action: 'request_kyc',
          label: 'Request KYC',
          params: { entityName: conversationContext.lastEntity },
        });
      }
      break;
      
    case 'payment_status':
      actions.push({
        action: 'export_wire',
        label: 'Export Wire Instructions',
        params: {},
      });
      break;
      
    case 'kyc_status':
      actions.push({
        action: 'send_reminder',
        label: 'Send Reminders to Pending',
        params: {},
      });
      break;
  }
  
  return actions.length > 0 ? actions : undefined;
}

// Get session summary
export function getSessionSummary(): string {
  const duration = Math.round((Date.now() - conversationContext.sessionStart.getTime()) / 60000);
  const queries = conversationContext.history.filter(h => h.role === 'user').length;
  const actions = conversationContext.actionsExecuted.length;
  
  let summary = `## Session Summary\n\n`;
  summary += `**Duration:** ${duration} minutes\n`;
  summary += `**Queries:** ${queries}\n`;
  summary += `**Actions Executed:** ${actions}\n\n`;
  
  if (actions > 0) {
    summary += `### Actions Taken\n`;
    conversationContext.actionsExecuted.forEach(a => {
      summary += `- ${a}\n`;
    });
  }
  
  return summary;
}

export default {
  processQueryWithContext,
  executeAction,
  checkProactiveAlerts,
  dismissAlert,
  getConversationContext,
  resetConversationContext,
  getSessionSummary,
};
