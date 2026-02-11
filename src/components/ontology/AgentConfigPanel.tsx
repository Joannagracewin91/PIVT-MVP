/**
 * Agent Configuration Panel
 * Detailed agent rules and conditions management for ontology sections
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Bot,
  Plus,
  Trash2,
  Settings,
  Play,
  Pause,
  Save,
  AlertTriangle,
  CheckCircle,
  Clock,
  Zap,
  Activity,
  Shield,
  ChevronDown,
  ChevronRight,
  GripVertical,
  Copy,
  MoreVertical,
  Eye,
  EyeOff,
  History,
  BarChart3,
  Bell,
  Mail,
  Webhook,
  Code,
  FileText,
  Users,
  DollarSign,
  Calendar,
  Target,
  Filter,
  ArrowRight,
  RefreshCw,
  Lock,
  Unlock,
  Info,
} from 'lucide-react';

// ═══════════════════════════════════════════════════════════════
// DESIGN TOKENS
// ═══════════════════════════════════════════════════════════════

const tokens = {
  colors: {
    bg: {
      void: '#05050A',
      deep: '#0A0A0F',
      surface: '#12121A',
      elevated: '#1A1A24',
      hover: '#22222E',
    },
    border: {
      subtle: 'rgba(255, 255, 255, 0.06)',
      default: 'rgba(255, 255, 255, 0.1)',
      focus: 'rgba(99, 102, 241, 0.5)',
    },
    text: {
      primary: '#FAFAFA',
      secondary: '#A1A1AA',
      tertiary: '#71717A',
      muted: '#52525B',
    },
    status: {
      success: '#10B981',
      warning: '#F59E0B',
      danger: '#EF4444',
      info: '#6366F1',
    },
    accent: {
      primary: '#6366F1',
      secondary: '#8B5CF6',
    },
  },
};

// ═══════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════

interface AgentRule {
  id: string;
  name: string;
  condition: {
    field: string;
    operator: string;
    value: string;
  };
  action: {
    type: string;
    params: Record<string, any>;
  };
  priority: 'low' | 'medium' | 'high' | 'critical';
  enabled: boolean;
  schedule?: string;
  notifications?: string[];
}

interface Agent {
  id: string;
  name: string;
  description: string;
  type: 'automation' | 'analysis' | 'validation' | 'notification';
  status: 'active' | 'paused' | 'error';
  rules: AgentRule[];
  lastRun?: Date;
  runsToday: number;
  successRate: number;
  avgExecutionTime: number;
}

interface AgentConfigPanelProps {
  isOpen: boolean;
  onClose: () => void;
  agent: Agent | null;
  sectionName: string;
  onSave: (agent: Agent) => void;
}

// ═══════════════════════════════════════════════════════════════
// CONDITION BUILDERS
// ═══════════════════════════════════════════════════════════════

const conditionFields = [
  { value: 'entity.status', label: 'Entity Status', icon: <Activity size={14} /> },
  { value: 'entity.type', label: 'Entity Type', icon: <FileText size={14} /> },
  { value: 'entity.value', label: 'Value', icon: <DollarSign size={14} /> },
  { value: 'entity.created_at', label: 'Created Date', icon: <Calendar size={14} /> },
  { value: 'entity.updated_at', label: 'Updated Date', icon: <Clock size={14} /> },
  { value: 'kyc.status', label: 'KYC Status', icon: <Shield size={14} /> },
  { value: 'kyc.expiry', label: 'KYC Expiry', icon: <AlertTriangle size={14} /> },
  { value: 'payment.amount', label: 'Payment Amount', icon: <DollarSign size={14} /> },
  { value: 'payment.status', label: 'Payment Status', icon: <Activity size={14} /> },
  { value: 'stakeholder.role', label: 'Stakeholder Role', icon: <Users size={14} /> },
];

const conditionOperators = [
  { value: 'equals', label: 'equals' },
  { value: 'not_equals', label: 'does not equal' },
  { value: 'contains', label: 'contains' },
  { value: 'greater_than', label: 'is greater than' },
  { value: 'less_than', label: 'is less than' },
  { value: 'in', label: 'is one of' },
  { value: 'not_in', label: 'is not one of' },
  { value: 'is_empty', label: 'is empty' },
  { value: 'is_not_empty', label: 'is not empty' },
  { value: 'within_days', label: 'is within X days' },
];

const actionTypes = [
  { value: 'update_status', label: 'Update Status', icon: <RefreshCw size={14} /> },
  { value: 'send_notification', label: 'Send Notification', icon: <Bell size={14} /> },
  { value: 'send_email', label: 'Send Email', icon: <Mail size={14} /> },
  { value: 'trigger_webhook', label: 'Trigger Webhook', icon: <Webhook size={14} /> },
  { value: 'execute_function', label: 'Execute Function', icon: <Code size={14} /> },
  { value: 'create_task', label: 'Create Task', icon: <Target size={14} /> },
  { value: 'escalate', label: 'Escalate', icon: <AlertTriangle size={14} /> },
  { value: 'approve', label: 'Auto-Approve', icon: <CheckCircle size={14} /> },
  { value: 'block', label: 'Block Entity', icon: <Lock size={14} /> },
];

// ═══════════════════════════════════════════════════════════════
// COMPONENT
// ═══════════════════════════════════════════════════════════════

export const AgentConfigPanel: React.FC<AgentConfigPanelProps> = ({
  isOpen,
  onClose,
  agent,
  sectionName,
  onSave,
}) => {
  const [editedAgent, setEditedAgent] = useState<Agent | null>(agent);
  const [expandedRules, setExpandedRules] = useState<Set<string>>(new Set());
  const [activeTab, setActiveTab] = useState<'rules' | 'settings' | 'history'>('rules');

  React.useEffect(() => {
    setEditedAgent(agent);
  }, [agent]);

  if (!isOpen || !editedAgent) return null;

  const toggleRuleExpanded = (ruleId: string) => {
    const newExpanded = new Set(expandedRules);
    if (newExpanded.has(ruleId)) {
      newExpanded.delete(ruleId);
    } else {
      newExpanded.add(ruleId);
    }
    setExpandedRules(newExpanded);
  };

  const updateRule = (ruleId: string, updates: Partial<AgentRule>) => {
    setEditedAgent({
      ...editedAgent,
      rules: editedAgent.rules.map(r =>
        r.id === ruleId ? { ...r, ...updates } : r
      ),
    });
  };

  const addNewRule = () => {
    const newRule: AgentRule = {
      id: `rule-${Date.now()}`,
      name: 'New Rule',
      condition: {
        field: 'entity.status',
        operator: 'equals',
        value: '',
      },
      action: {
        type: 'send_notification',
        params: {},
      },
      priority: 'medium',
      enabled: true,
    };
    setEditedAgent({
      ...editedAgent,
      rules: [...editedAgent.rules, newRule],
    });
    setExpandedRules(new Set([...expandedRules, newRule.id]));
  };

  const deleteRule = (ruleId: string) => {
    setEditedAgent({
      ...editedAgent,
      rules: editedAgent.rules.filter(r => r.id !== ruleId),
    });
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical': return tokens.colors.status.danger;
      case 'high': return tokens.colors.status.warning;
      case 'medium': return tokens.colors.status.info;
      case 'low': return tokens.colors.text.tertiary;
      default: return tokens.colors.text.muted;
    }
  };

  const getStatusColor = () => {
    switch (editedAgent.status) {
      case 'active': return tokens.colors.status.success;
      case 'paused': return tokens.colors.status.warning;
      case 'error': return tokens.colors.status.danger;
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0, 0, 0, 0.8)',
          backdropFilter: 'blur(8px)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ duration: 0.2 }}
          onClick={e => e.stopPropagation()}
          style={{
            width: '100%',
            maxWidth: 900,
            maxHeight: '90vh',
            background: tokens.colors.bg.surface,
            border: `1px solid ${tokens.colors.border.default}`,
            borderRadius: 20,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {/* Header */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '20px 24px',
            borderBottom: `1px solid ${tokens.colors.border.subtle}`,
            background: tokens.colors.bg.deep,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{
                width: 48,
                height: 48,
                borderRadius: 14,
                background: `${tokens.colors.accent.primary}20`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: tokens.colors.accent.primary,
              }}>
                <Bot size={24} />
              </div>
              <div>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  marginBottom: 4,
                }}>
                  <span style={{ fontSize: 18, fontWeight: 600, color: tokens.colors.text.primary }}>
                    {editedAgent.name}
                  </span>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                    padding: '3px 8px',
                    borderRadius: 6,
                    background: `${getStatusColor()}15`,
                    color: getStatusColor(),
                    fontSize: 11,
                    fontWeight: 500,
                  }}>
                    <div style={{
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      background: getStatusColor(),
                    }} />
                    {editedAgent.status}
                  </div>
                </div>
                <div style={{ fontSize: 13, color: tokens.colors.text.tertiary }}>
                  {sectionName} • {editedAgent.type} agent
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button
                onClick={() => setEditedAgent({ ...editedAgent, status: editedAgent.status === 'active' ? 'paused' : 'active' })}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '8px 14px',
                  background: editedAgent.status === 'active' ? `${tokens.colors.status.warning}20` : `${tokens.colors.status.success}20`,
                  border: 'none',
                  borderRadius: 8,
                  cursor: 'pointer',
                  fontSize: 13,
                  fontWeight: 500,
                  color: editedAgent.status === 'active' ? tokens.colors.status.warning : tokens.colors.status.success,
                }}
              >
                {editedAgent.status === 'active' ? <Pause size={14} /> : <Play size={14} />}
                {editedAgent.status === 'active' ? 'Pause' : 'Activate'}
              </button>
              <button
                onClick={onClose}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  background: tokens.colors.bg.elevated,
                  border: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: tokens.colors.text.secondary,
                }}
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Stats Bar */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 24,
            padding: '16px 24px',
            borderBottom: `1px solid ${tokens.colors.border.subtle}`,
            background: tokens.colors.bg.elevated,
          }}>
            <div>
              <div style={{ fontSize: 11, color: tokens.colors.text.tertiary, marginBottom: 2 }}>Runs Today</div>
              <div style={{ fontSize: 20, fontWeight: 600, color: tokens.colors.text.primary }}>{editedAgent.runsToday}</div>
            </div>
            <div style={{ width: 1, height: 36, background: tokens.colors.border.subtle }} />
            <div>
              <div style={{ fontSize: 11, color: tokens.colors.text.tertiary, marginBottom: 2 }}>Success Rate</div>
              <div style={{ fontSize: 20, fontWeight: 600, color: tokens.colors.status.success }}>{editedAgent.successRate}%</div>
            </div>
            <div style={{ width: 1, height: 36, background: tokens.colors.border.subtle }} />
            <div>
              <div style={{ fontSize: 11, color: tokens.colors.text.tertiary, marginBottom: 2 }}>Avg. Execution</div>
              <div style={{ fontSize: 20, fontWeight: 600, color: tokens.colors.text.primary }}>{editedAgent.avgExecutionTime}ms</div>
            </div>
            <div style={{ width: 1, height: 36, background: tokens.colors.border.subtle }} />
            <div>
              <div style={{ fontSize: 11, color: tokens.colors.text.tertiary, marginBottom: 2 }}>Active Rules</div>
              <div style={{ fontSize: 20, fontWeight: 600, color: tokens.colors.accent.primary }}>
                {editedAgent.rules.filter(r => r.enabled).length}/{editedAgent.rules.length}
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            padding: '12px 24px',
            borderBottom: `1px solid ${tokens.colors.border.subtle}`,
          }}>
            {(['rules', 'settings', 'history'] as const).map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                style={{
                  padding: '8px 16px',
                  borderRadius: 8,
                  border: 'none',
                  background: activeTab === tab ? tokens.colors.bg.elevated : 'transparent',
                  color: activeTab === tab ? tokens.colors.text.primary : tokens.colors.text.tertiary,
                  fontSize: 13,
                  fontWeight: 500,
                  cursor: 'pointer',
                  textTransform: 'capitalize',
                }}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* Content */}
          <div style={{ flex: 1, overflow: 'auto', padding: 24 }}>
            {activeTab === 'rules' && (
              <div>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 16,
                }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: tokens.colors.text.primary }}>
                    Rules & Conditions
                  </div>
                  <button
                    onClick={addNewRule}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '8px 14px',
                      background: `${tokens.colors.accent.primary}20`,
                      border: 'none',
                      borderRadius: 8,
                      cursor: 'pointer',
                      fontSize: 13,
                      fontWeight: 500,
                      color: tokens.colors.accent.primary,
                    }}
                  >
                    <Plus size={14} />
                    Add Rule
                  </button>
                </div>

                {editedAgent.rules.map((rule, index) => (
                  <motion.div
                    key={rule.id}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    style={{
                      background: tokens.colors.bg.elevated,
                      border: `1px solid ${tokens.colors.border.subtle}`,
                      borderRadius: 12,
                      marginBottom: 12,
                      overflow: 'hidden',
                    }}
                  >
                    {/* Rule Header */}
                    <div
                      onClick={() => toggleRuleExpanded(rule.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        padding: '14px 16px',
                        cursor: 'pointer',
                      }}
                    >
                      <GripVertical size={16} style={{ color: tokens.colors.text.muted, cursor: 'grab' }} />
                      <motion.div
                        animate={{ rotate: expandedRules.has(rule.id) ? 90 : 0 }}
                        transition={{ duration: 0.15 }}
                      >
                        <ChevronRight size={16} style={{ color: tokens.colors.text.muted }} />
                      </motion.div>
                      <div style={{
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        background: getPriorityColor(rule.priority),
                      }} />
                      <div style={{ flex: 1 }}>
                        <input
                          value={rule.name}
                          onChange={e => updateRule(rule.id, { name: e.target.value })}
                          onClick={e => e.stopPropagation()}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            outline: 'none',
                            fontSize: 14,
                            fontWeight: 500,
                            color: tokens.colors.text.primary,
                            width: '100%',
                          }}
                        />
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <button
                          onClick={e => {
                            e.stopPropagation();
                            updateRule(rule.id, { enabled: !rule.enabled });
                          }}
                          style={{
                            padding: '4px 8px',
                            borderRadius: 6,
                            border: 'none',
                            background: rule.enabled ? `${tokens.colors.status.success}20` : tokens.colors.bg.surface,
                            color: rule.enabled ? tokens.colors.status.success : tokens.colors.text.muted,
                            fontSize: 11,
                            fontWeight: 500,
                            cursor: 'pointer',
                          }}
                        >
                          {rule.enabled ? 'Enabled' : 'Disabled'}
                        </button>
                        <button
                          onClick={e => {
                            e.stopPropagation();
                            deleteRule(rule.id);
                          }}
                          style={{
                            width: 28,
                            height: 28,
                            borderRadius: 6,
                            border: 'none',
                            background: 'transparent',
                            color: tokens.colors.text.muted,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    {/* Rule Details */}
                    <AnimatePresence>
                      {expandedRules.has(rule.id) && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          style={{
                            borderTop: `1px solid ${tokens.colors.border.subtle}`,
                            padding: 16,
                          }}
                        >
                          {/* Condition Builder */}
                          <div style={{ marginBottom: 16 }}>
                            <div style={{
                              fontSize: 11,
                              fontWeight: 600,
                              color: tokens.colors.text.tertiary,
                              textTransform: 'uppercase',
                              letterSpacing: '0.05em',
                              marginBottom: 8,
                            }}>
                              When
                            </div>
                            <div style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 8,
                              flexWrap: 'wrap',
                            }}>
                              <select
                                value={rule.condition.field}
                                onChange={e => updateRule(rule.id, {
                                  condition: { ...rule.condition, field: e.target.value }
                                })}
                                style={{
                                  padding: '10px 12px',
                                  background: tokens.colors.bg.surface,
                                  border: `1px solid ${tokens.colors.border.default}`,
                                  borderRadius: 8,
                                  fontSize: 13,
                                  color: tokens.colors.text.primary,
                                  minWidth: 180,
                                }}
                              >
                                {conditionFields.map(f => (
                                  <option key={f.value} value={f.value}>{f.label}</option>
                                ))}
                              </select>
                              <select
                                value={rule.condition.operator}
                                onChange={e => updateRule(rule.id, {
                                  condition: { ...rule.condition, operator: e.target.value }
                                })}
                                style={{
                                  padding: '10px 12px',
                                  background: tokens.colors.bg.surface,
                                  border: `1px solid ${tokens.colors.border.default}`,
                                  borderRadius: 8,
                                  fontSize: 13,
                                  color: tokens.colors.text.primary,
                                  minWidth: 150,
                                }}
                              >
                                {conditionOperators.map(o => (
                                  <option key={o.value} value={o.value}>{o.label}</option>
                                ))}
                              </select>
                              <input
                                value={rule.condition.value}
                                onChange={e => updateRule(rule.id, {
                                  condition: { ...rule.condition, value: e.target.value }
                                })}
                                placeholder="Value..."
                                style={{
                                  flex: 1,
                                  minWidth: 150,
                                  padding: '10px 12px',
                                  background: tokens.colors.bg.surface,
                                  border: `1px solid ${tokens.colors.border.default}`,
                                  borderRadius: 8,
                                  fontSize: 13,
                                  color: tokens.colors.text.primary,
                                  outline: 'none',
                                }}
                              />
                            </div>
                          </div>

                          {/* Action Builder */}
                          <div style={{ marginBottom: 16 }}>
                            <div style={{
                              fontSize: 11,
                              fontWeight: 600,
                              color: tokens.colors.text.tertiary,
                              textTransform: 'uppercase',
                              letterSpacing: '0.05em',
                              marginBottom: 8,
                            }}>
                              Then
                            </div>
                            <div style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 8,
                            }}>
                              <select
                                value={rule.action.type}
                                onChange={e => updateRule(rule.id, {
                                  action: { ...rule.action, type: e.target.value }
                                })}
                                style={{
                                  padding: '10px 12px',
                                  background: tokens.colors.bg.surface,
                                  border: `1px solid ${tokens.colors.border.default}`,
                                  borderRadius: 8,
                                  fontSize: 13,
                                  color: tokens.colors.text.primary,
                                  minWidth: 200,
                                }}
                              >
                                {actionTypes.map(a => (
                                  <option key={a.value} value={a.value}>{a.label}</option>
                                ))}
                              </select>
                            </div>
                          </div>

                          {/* Priority */}
                          <div>
                            <div style={{
                              fontSize: 11,
                              fontWeight: 600,
                              color: tokens.colors.text.tertiary,
                              textTransform: 'uppercase',
                              letterSpacing: '0.05em',
                              marginBottom: 8,
                            }}>
                              Priority
                            </div>
                            <div style={{ display: 'flex', gap: 8 }}>
                              {(['low', 'medium', 'high', 'critical'] as const).map(p => (
                                <button
                                  key={p}
                                  onClick={() => updateRule(rule.id, { priority: p })}
                                  style={{
                                    padding: '8px 14px',
                                    borderRadius: 8,
                                    border: `1px solid ${rule.priority === p ? getPriorityColor(p) : tokens.colors.border.default}`,
                                    background: rule.priority === p ? `${getPriorityColor(p)}15` : 'transparent',
                                    color: rule.priority === p ? getPriorityColor(p) : tokens.colors.text.tertiary,
                                    fontSize: 12,
                                    fontWeight: 500,
                                    cursor: 'pointer',
                                    textTransform: 'capitalize',
                                  }}
                                >
                                  {p}
                                </button>
                              ))}
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                ))}

                {editedAgent.rules.length === 0 && (
                  <div style={{
                    padding: 48,
                    textAlign: 'center',
                    background: tokens.colors.bg.elevated,
                    borderRadius: 12,
                    border: `1px dashed ${tokens.colors.border.default}`,
                  }}>
                    <Zap size={40} style={{ color: tokens.colors.text.muted, marginBottom: 12 }} />
                    <div style={{ fontSize: 14, color: tokens.colors.text.secondary, marginBottom: 4 }}>
                      No rules configured
                    </div>
                    <div style={{ fontSize: 12, color: tokens.colors.text.tertiary, marginBottom: 16 }}>
                      Add rules to define when this agent should take action
                    </div>
                    <button
                      onClick={addNewRule}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '10px 18px',
                        background: tokens.colors.accent.primary,
                        border: 'none',
                        borderRadius: 8,
                        cursor: 'pointer',
                        fontSize: 13,
                        fontWeight: 500,
                        color: '#fff',
                      }}
                    >
                      <Plus size={14} />
                      Add First Rule
                    </button>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'settings' && (
              <div>
                <div style={{ fontSize: 14, fontWeight: 600, color: tokens.colors.text.primary, marginBottom: 16 }}>
                  Agent Settings
                </div>
                <div style={{
                  background: tokens.colors.bg.elevated,
                  borderRadius: 12,
                  padding: 20,
                }}>
                  <div style={{ marginBottom: 20 }}>
                    <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: tokens.colors.text.secondary, marginBottom: 8 }}>
                      Agent Name
                    </label>
                    <input
                      value={editedAgent.name}
                      onChange={e => setEditedAgent({ ...editedAgent, name: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '12px 14px',
                        background: tokens.colors.bg.surface,
                        border: `1px solid ${tokens.colors.border.default}`,
                        borderRadius: 8,
                        fontSize: 14,
                        color: tokens.colors.text.primary,
                        outline: 'none',
                      }}
                    />
                  </div>
                  <div style={{ marginBottom: 20 }}>
                    <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: tokens.colors.text.secondary, marginBottom: 8 }}>
                      Description
                    </label>
                    <textarea
                      value={editedAgent.description}
                      onChange={e => setEditedAgent({ ...editedAgent, description: e.target.value })}
                      rows={3}
                      style={{
                        width: '100%',
                        padding: '12px 14px',
                        background: tokens.colors.bg.surface,
                        border: `1px solid ${tokens.colors.border.default}`,
                        borderRadius: 8,
                        fontSize: 14,
                        color: tokens.colors.text.primary,
                        outline: 'none',
                        resize: 'vertical',
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: tokens.colors.text.secondary, marginBottom: 8 }}>
                      Agent Type
                    </label>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
                      {(['automation', 'analysis', 'validation', 'notification'] as const).map(type => (
                        <button
                          key={type}
                          onClick={() => setEditedAgent({ ...editedAgent, type })}
                          style={{
                            padding: '12px',
                            background: editedAgent.type === type ? `${tokens.colors.accent.primary}20` : tokens.colors.bg.surface,
                            border: `1px solid ${editedAgent.type === type ? tokens.colors.accent.primary : tokens.colors.border.default}`,
                            borderRadius: 8,
                            cursor: 'pointer',
                            color: editedAgent.type === type ? tokens.colors.accent.primary : tokens.colors.text.secondary,
                            fontSize: 12,
                            fontWeight: 500,
                            textTransform: 'capitalize',
                          }}
                        >
                          {type}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'history' && (
              <div>
                <div style={{ fontSize: 14, fontWeight: 600, color: tokens.colors.text.primary, marginBottom: 16 }}>
                  Execution History
                </div>
                <div style={{
                  background: tokens.colors.bg.elevated,
                  borderRadius: 12,
                  padding: 20,
                  textAlign: 'center',
                }}>
                  <History size={40} style={{ color: tokens.colors.text.muted, marginBottom: 12 }} />
                  <div style={{ fontSize: 14, color: tokens.colors.text.secondary }}>
                    Execution history will appear here
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: 12,
            padding: '16px 24px',
            borderTop: `1px solid ${tokens.colors.border.subtle}`,
            background: tokens.colors.bg.deep,
          }}>
            <button
              onClick={onClose}
              style={{
                padding: '10px 20px',
                background: 'transparent',
                border: `1px solid ${tokens.colors.border.default}`,
                borderRadius: 8,
                cursor: 'pointer',
                fontSize: 14,
                color: tokens.colors.text.secondary,
              }}
            >
              Cancel
            </button>
            <button
              onClick={() => {
                onSave(editedAgent);
                onClose();
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '10px 20px',
                background: tokens.colors.accent.primary,
                border: 'none',
                borderRadius: 8,
                cursor: 'pointer',
                fontSize: 14,
                fontWeight: 500,
                color: '#fff',
              }}
            >
              <Save size={14} />
              Save Changes
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default AgentConfigPanel;
