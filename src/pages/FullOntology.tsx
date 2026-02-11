/**
 * PIVT Full Ontology Page
 * Palantir-inspired professional ontology visualization with agent integration
 * and Newton search capabilities
 */

import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Layers,
  Search,
  Command,
  Bot,
  Plus,
  Settings,
  ChevronRight,
  ChevronDown,
  Zap,
  Shield,
  DollarSign,
  Users,
  FileText,
  Briefcase,
  AlertTriangle,
  CheckCircle,
  Clock,
  Activity,
  Target,
  Workflow,
  Brain,
  Sparkles,
  Filter,
  LayoutGrid,
  Network,
  Eye,
  Lock,
  Unlock,
  Play,
  Pause,
  MoreVertical,
  X,
  Info,
  TrendingUp,
  Building2,
  CreditCard,
  ArrowDownRight,
  GitBranch,
} from 'lucide-react';

// ═══════════════════════════════════════════════════════════════
// DESIGN TOKENS - Palantir-Inspired Dark Theme
// ═══════════════════════════════════════════════════════════════

const tokens = {
  colors: {
    // Deep space background
    bg: {
      void: '#05050A',
      deep: '#0A0A0F',
      surface: '#12121A',
      elevated: '#1A1A24',
      hover: '#22222E',
      active: '#2A2A38',
    },
    // Borders
    border: {
      subtle: 'rgba(255, 255, 255, 0.06)',
      default: 'rgba(255, 255, 255, 0.1)',
      focus: 'rgba(99, 102, 241, 0.5)',
      glow: 'rgba(99, 102, 241, 0.3)',
    },
    // Text
    text: {
      primary: '#FAFAFA',
      secondary: '#A1A1AA',
      tertiary: '#71717A',
      muted: '#52525B',
    },
    // Semantic
    status: {
      success: '#10B981',
      warning: '#F59E0B',
      danger: '#EF4444',
      info: '#6366F1',
    },
    // Entity colors
    entity: {
      deal: '#3B82F6',
      stakeholder: '#EC4899',
      kyc: '#10B981',
      waterfall: '#F59E0B',
      payment: '#8B5CF6',
      document: '#14B8A6',
      agent: '#6366F1',
    },
    // Accent
    accent: {
      primary: '#6366F1',
      secondary: '#8B5CF6',
      cyan: '#06B6D4',
      emerald: '#10B981',
    },
  },
  glass: {
    light: 'rgba(255, 255, 255, 0.03)',
    medium: 'rgba(255, 255, 255, 0.06)',
    heavy: 'rgba(255, 255, 255, 0.1)',
  },
};

// ═══════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════

interface OntologySection {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  color: string;
  entityCount: number;
  status: 'healthy' | 'warning' | 'critical';
  agents: Agent[];
  subsections?: OntologySubsection[];
}

interface OntologySubsection {
  id: string;
  name: string;
  entityCount: number;
  status: 'verified' | 'pending' | 'blocked';
}

interface Agent {
  id: string;
  name: string;
  type: 'automation' | 'analysis' | 'validation' | 'notification';
  status: 'active' | 'paused' | 'error';
  rules: AgentRule[];
  lastRun?: Date;
  runsToday: number;
}

interface AgentRule {
  id: string;
  condition: string;
  action: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  enabled: boolean;
}

interface SearchQuery {
  id: string;
  query: string;
  category: string;
  icon: React.ReactNode;
}

// ═══════════════════════════════════════════════════════════════
// SAMPLE DATA
// ═══════════════════════════════════════════════════════════════

const sampleSections: OntologySection[] = [
  {
    id: 'deals',
    name: 'Deals',
    description: 'Transaction entities and deal lifecycle management',
    icon: <Briefcase size={20} />,
    color: tokens.colors.entity.deal,
    entityCount: 47,
    status: 'healthy',
    agents: [
      {
        id: 'deal-validator',
        name: 'Deal Validator',
        type: 'validation',
        status: 'active',
        runsToday: 156,
        lastRun: new Date(),
        rules: [
          { id: 'r1', condition: 'Deal value > $10M', action: 'Require senior approval', priority: 'high', enabled: true },
          { id: 'r2', condition: 'Missing documents', action: 'Flag for review', priority: 'medium', enabled: true },
        ],
      },
    ],
    subsections: [
      { id: 'active', name: 'Active Deals', entityCount: 23, status: 'verified' },
      { id: 'pending', name: 'Pending Close', entityCount: 12, status: 'pending' },
      { id: 'diligence', name: 'In Diligence', entityCount: 8, status: 'pending' },
      { id: 'closed', name: 'Closed', entityCount: 4, status: 'verified' },
    ],
  },
  {
    id: 'stakeholders',
    name: 'Stakeholders',
    description: 'Parties, counterparties, and relationship entities',
    icon: <Users size={20} />,
    color: tokens.colors.entity.stakeholder,
    entityCount: 234,
    status: 'healthy',
    agents: [
      {
        id: 'stakeholder-enrichment',
        name: 'Data Enrichment',
        type: 'automation',
        status: 'active',
        runsToday: 89,
        rules: [
          { id: 'r1', condition: 'New stakeholder added', action: 'Enrich from external sources', priority: 'medium', enabled: true },
        ],
      },
    ],
    subsections: [
      { id: 'buyers', name: 'Buyers', entityCount: 45, status: 'verified' },
      { id: 'sellers', name: 'Sellers', entityCount: 38, status: 'verified' },
      { id: 'counsel', name: 'Legal Counsel', entityCount: 67, status: 'verified' },
      { id: 'agents', name: 'Escrow Agents', entityCount: 12, status: 'verified' },
      { id: 'investors', name: 'Investors', entityCount: 72, status: 'pending' },
    ],
  },
  {
    id: 'kyc',
    name: 'KYC Verification',
    description: 'Identity verification and compliance bundles',
    icon: <Shield size={20} />,
    color: tokens.colors.entity.kyc,
    entityCount: 189,
    status: 'warning',
    agents: [
      {
        id: 'kyc-monitor',
        name: 'Compliance Monitor',
        type: 'validation',
        status: 'active',
        runsToday: 312,
        rules: [
          { id: 'r1', condition: 'KYC expires in 30 days', action: 'Send renewal notice', priority: 'high', enabled: true },
          { id: 'r2', condition: 'OFAC match detected', action: 'Block and escalate', priority: 'critical', enabled: true },
          { id: 'r3', condition: 'Document verification failed', action: 'Request resubmission', priority: 'medium', enabled: true },
        ],
      },
      {
        id: 'kyc-auto-verify',
        name: 'Auto Verifier',
        type: 'automation',
        status: 'active',
        runsToday: 78,
        rules: [
          { id: 'r1', condition: 'All checks passed', action: 'Auto-approve KYC bundle', priority: 'medium', enabled: true },
        ],
      },
    ],
    subsections: [
      { id: 'complete', name: 'Verified', entityCount: 145, status: 'verified' },
      { id: 'pending', name: 'Pending Review', entityCount: 28, status: 'pending' },
      { id: 'blocked', name: 'Blocked', entityCount: 16, status: 'blocked' },
    ],
  },
  {
    id: 'waterfall',
    name: 'Waterfall',
    description: 'Distribution structures and tranche allocations',
    icon: <ArrowDownRight size={20} />,
    color: tokens.colors.entity.waterfall,
    entityCount: 67,
    status: 'healthy',
    agents: [
      {
        id: 'waterfall-calculator',
        name: 'Distribution Calculator',
        type: 'automation',
        status: 'active',
        runsToday: 45,
        rules: [
          { id: 'r1', condition: 'Payment received', action: 'Calculate distributions', priority: 'high', enabled: true },
        ],
      },
    ],
    subsections: [
      { id: 'structures', name: 'Structures', entityCount: 23, status: 'verified' },
      { id: 'tranches', name: 'Tranches', entityCount: 44, status: 'verified' },
    ],
  },
  {
    id: 'payments',
    name: 'Payments',
    description: 'Payment execution and money flow tracking',
    icon: <CreditCard size={20} />,
    color: tokens.colors.entity.payment,
    entityCount: 892,
    status: 'healthy',
    agents: [
      {
        id: 'payment-executor',
        name: 'Payment Executor',
        type: 'automation',
        status: 'active',
        runsToday: 234,
        rules: [
          { id: 'r1', condition: 'KYC verified & approved', action: 'Execute payment', priority: 'high', enabled: true },
          { id: 'r2', condition: 'Payment > $1M', action: 'Require dual approval', priority: 'critical', enabled: true },
        ],
      },
      {
        id: 'payment-monitor',
        name: 'Fraud Monitor',
        type: 'analysis',
        status: 'active',
        runsToday: 892,
        rules: [
          { id: 'r1', condition: 'Unusual pattern detected', action: 'Flag for review', priority: 'critical', enabled: true },
        ],
      },
    ],
    subsections: [
      { id: 'pending', name: 'Pending', entityCount: 45, status: 'pending' },
      { id: 'processing', name: 'Processing', entityCount: 23, status: 'pending' },
      { id: 'completed', name: 'Completed', entityCount: 812, status: 'verified' },
      { id: 'failed', name: 'Failed', entityCount: 12, status: 'blocked' },
    ],
  },
  {
    id: 'documents',
    name: 'Documents',
    description: 'Legal documents, contracts, and extracted data',
    icon: <FileText size={20} />,
    color: tokens.colors.entity.document,
    entityCount: 1247,
    status: 'healthy',
    agents: [
      {
        id: 'doc-extractor',
        name: 'AI Extractor',
        type: 'automation',
        status: 'active',
        runsToday: 156,
        rules: [
          { id: 'r1', condition: 'New document uploaded', action: 'Extract key fields', priority: 'high', enabled: true },
          { id: 'r2', condition: 'Extraction confidence < 80%', action: 'Queue for manual review', priority: 'medium', enabled: true },
        ],
      },
    ],
    subsections: [
      { id: 'contracts', name: 'Contracts', entityCount: 456, status: 'verified' },
      { id: 'amendments', name: 'Amendments', entityCount: 234, status: 'verified' },
      { id: 'certificates', name: 'Certificates', entityCount: 345, status: 'verified' },
      { id: 'pending', name: 'Pending Review', entityCount: 212, status: 'pending' },
    ],
  },
];

const recommendedQueries: SearchQuery[] = [
  { id: '1', query: 'Show all pending KYC verifications', category: 'KYC', icon: <Shield size={14} /> },
  { id: '2', query: 'Deals closing this week', category: 'Deals', icon: <Briefcase size={14} /> },
  { id: '3', query: 'Payments awaiting approval', category: 'Payments', icon: <CreditCard size={14} /> },
  { id: '4', query: 'Stakeholders with incomplete profiles', category: 'Stakeholders', icon: <Users size={14} /> },
  { id: '5', query: 'High-value transactions > $10M', category: 'Deals', icon: <TrendingUp size={14} /> },
  { id: '6', query: 'Documents with low extraction confidence', category: 'Documents', icon: <FileText size={14} /> },
  { id: '7', query: 'Blocked entities requiring action', category: 'Compliance', icon: <AlertTriangle size={14} /> },
  { id: '8', query: 'Active agents and their status', category: 'Agents', icon: <Bot size={14} /> },
];

// ═══════════════════════════════════════════════════════════════
// COMPONENTS
// ═══════════════════════════════════════════════════════════════

// Newton Search Bar Component
const NewtonSearchBar: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onSearch: (query: string) => void;
}> = ({ isOpen, onClose, onSearch }) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const filteredQueries = useMemo(() => {
    if (!query) return recommendedQueries;
    return recommendedQueries.filter(q => 
      q.query.toLowerCase().includes(query.toLowerCase()) ||
      q.category.toLowerCase().includes(query.toLowerCase())
    );
  }, [query]);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
    }
  }, [isOpen]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(i => Math.min(i + 1, filteredQueries.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(i => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const selected = filteredQueries[selectedIndex];
      if (selected) {
        onSearch(selected.query);
        onClose();
      } else if (query) {
        onSearch(query);
        onClose();
      }
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  if (!isOpen) return null;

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
          alignItems: 'flex-start',
          justifyContent: 'center',
          paddingTop: 120,
        }}
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, y: -20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -20, scale: 0.95 }}
          transition={{ duration: 0.2 }}
          onClick={e => e.stopPropagation()}
          style={{
            width: '100%',
            maxWidth: 640,
            background: tokens.colors.bg.surface,
            border: `1px solid ${tokens.colors.border.default}`,
            borderRadius: 16,
            overflow: 'hidden',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
          }}
        >
          {/* Search Input */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '16px 20px',
            borderBottom: `1px solid ${tokens.colors.border.subtle}`,
          }}>
            <Sparkles size={20} style={{ color: tokens.colors.accent.primary }} />
            <input
              autoFocus
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask Newton anything about your ontology..."
              style={{
                flex: 1,
                background: 'transparent',
                border: 'none',
                outline: 'none',
                fontSize: 16,
                color: tokens.colors.text.primary,
                fontFamily: 'Inter, system-ui, sans-serif',
              }}
            />
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              padding: '4px 8px',
              background: tokens.colors.bg.elevated,
              borderRadius: 6,
              fontSize: 11,
              color: tokens.colors.text.tertiary,
            }}>
              <Command size={12} />
              <span>K</span>
            </div>
          </div>

          {/* Recommended Queries */}
          <div style={{ padding: '8px 0', maxHeight: 400, overflowY: 'auto' }}>
            <div style={{
              padding: '8px 20px',
              fontSize: 11,
              fontWeight: 600,
              color: tokens.colors.text.tertiary,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
            }}>
              {query ? 'Results' : 'Recommended Queries'}
            </div>
            {filteredQueries.map((q, index) => (
              <div
                key={q.id}
                onClick={() => {
                  onSearch(q.query);
                  onClose();
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '12px 20px',
                  cursor: 'pointer',
                  background: index === selectedIndex ? tokens.colors.bg.hover : 'transparent',
                  transition: 'background 0.15s ease',
                }}
                onMouseEnter={() => setSelectedIndex(index)}
              >
                <div style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  background: tokens.colors.bg.elevated,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: tokens.colors.accent.primary,
                }}>
                  {q.icon}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, color: tokens.colors.text.primary }}>
                    {q.query}
                  </div>
                  <div style={{ fontSize: 12, color: tokens.colors.text.tertiary }}>
                    {q.category}
                  </div>
                </div>
                <ChevronRight size={16} style={{ color: tokens.colors.text.muted }} />
              </div>
            ))}
          </div>

          {/* Footer */}
          <div style={{
            padding: '12px 20px',
            borderTop: `1px solid ${tokens.colors.border.subtle}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: 12,
            color: tokens.colors.text.tertiary,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <span><kbd style={{ padding: '2px 6px', background: tokens.colors.bg.elevated, borderRadius: 4 }}>↑↓</kbd> Navigate</span>
              <span><kbd style={{ padding: '2px 6px', background: tokens.colors.bg.elevated, borderRadius: 4 }}>↵</kbd> Select</span>
              <span><kbd style={{ padding: '2px 6px', background: tokens.colors.bg.elevated, borderRadius: 4 }}>Esc</kbd> Close</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Brain size={14} />
              <span>Powered by Newton AI</span>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

// Agent Card Component
const AgentCard: React.FC<{
  agent: Agent;
  onConfigure: () => void;
  onToggle: () => void;
}> = ({ agent, onConfigure, onToggle }) => {
  const getTypeIcon = () => {
    switch (agent.type) {
      case 'automation': return <Zap size={14} />;
      case 'analysis': return <Activity size={14} />;
      case 'validation': return <CheckCircle size={14} />;
      case 'notification': return <AlertTriangle size={14} />;
    }
  };

  const getStatusColor = () => {
    switch (agent.status) {
      case 'active': return tokens.colors.status.success;
      case 'paused': return tokens.colors.status.warning;
      case 'error': return tokens.colors.status.danger;
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      style={{
        background: tokens.colors.bg.elevated,
        border: `1px solid ${tokens.colors.border.subtle}`,
        borderRadius: 12,
        padding: 16,
        marginBottom: 8,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            background: `${tokens.colors.entity.agent}20`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: tokens.colors.entity.agent,
          }}>
            <Bot size={18} />
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 600, color: tokens.colors.text.primary }}>
              {agent.name}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
              {getTypeIcon()}
              <span style={{ fontSize: 12, color: tokens.colors.text.tertiary, textTransform: 'capitalize' }}>
                {agent.type}
              </span>
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            padding: '4px 8px',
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
            {agent.status}
          </div>
          <button
            onClick={onToggle}
            style={{
              width: 28,
              height: 28,
              borderRadius: 6,
              background: tokens.colors.bg.hover,
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: tokens.colors.text.secondary,
            }}
          >
            {agent.status === 'active' ? <Pause size={14} /> : <Play size={14} />}
          </button>
        </div>
      </div>

      {/* Rules Preview */}
      <div style={{ marginBottom: 12 }}>
        <div style={{ fontSize: 11, fontWeight: 600, color: tokens.colors.text.tertiary, marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Rules ({agent.rules.length})
        </div>
        {agent.rules.slice(0, 2).map(rule => (
          <div
            key={rule.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '8px 10px',
              background: tokens.colors.bg.surface,
              borderRadius: 6,
              marginBottom: 4,
              fontSize: 12,
            }}
          >
            <div style={{
              width: 6,
              height: 6,
              borderRadius: '50%',
              background: rule.priority === 'critical' ? tokens.colors.status.danger
                : rule.priority === 'high' ? tokens.colors.status.warning
                : tokens.colors.status.info,
            }} />
            <span style={{ color: tokens.colors.text.secondary, flex: 1 }}>
              {rule.condition}
            </span>
            <ChevronRight size={12} style={{ color: tokens.colors.text.muted }} />
            <span style={{ color: tokens.colors.text.tertiary }}>
              {rule.action.length > 20 ? rule.action.slice(0, 20) + '...' : rule.action}
            </span>
          </div>
        ))}
      </div>

      {/* Stats */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ fontSize: 12, color: tokens.colors.text.tertiary }}>
          <span style={{ color: tokens.colors.text.secondary, fontWeight: 500 }}>{agent.runsToday}</span> runs today
        </div>
        <button
          onClick={onConfigure}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '6px 12px',
            background: 'transparent',
            border: `1px solid ${tokens.colors.border.default}`,
            borderRadius: 6,
            cursor: 'pointer',
            fontSize: 12,
            color: tokens.colors.text.secondary,
            transition: 'all 0.15s ease',
          }}
        >
          <Settings size={12} />
          Configure
        </button>
      </div>
    </motion.div>
  );
};

// Ontology Section Card Component
const OntologySectionCard: React.FC<{
  section: OntologySection;
  isExpanded: boolean;
  onToggle: () => void;
  onAddAgent: () => void;
  onSelectSection: () => void;
}> = ({ section, isExpanded, onToggle, onAddAgent, onSelectSection }) => {
  const getStatusColor = () => {
    switch (section.status) {
      case 'healthy': return tokens.colors.status.success;
      case 'warning': return tokens.colors.status.warning;
      case 'critical': return tokens.colors.status.danger;
    }
  };

  const getSubsectionStatusColor = (status: string) => {
    switch (status) {
      case 'verified': return tokens.colors.status.success;
      case 'pending': return tokens.colors.status.warning;
      case 'blocked': return tokens.colors.status.danger;
      default: return tokens.colors.text.muted;
    }
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      style={{
        background: tokens.colors.bg.surface,
        border: `1px solid ${tokens.colors.border.subtle}`,
        borderRadius: 16,
        overflow: 'hidden',
        marginBottom: 16,
      }}
    >
      {/* Header */}
      <div
        onClick={onToggle}
        style={{
          display: 'flex',
          alignItems: 'center',
          padding: 20,
          cursor: 'pointer',
          borderBottom: isExpanded ? `1px solid ${tokens.colors.border.subtle}` : 'none',
          transition: 'background 0.15s ease',
        }}
      >
        <div style={{
          width: 48,
          height: 48,
          borderRadius: 12,
          background: `${section.color}15`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: section.color,
          marginRight: 16,
        }}>
          {section.icon}
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
            <span style={{ fontSize: 18, fontWeight: 600, color: tokens.colors.text.primary }}>
              {section.name}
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
              {section.status}
            </div>
          </div>
          <div style={{ fontSize: 13, color: tokens.colors.text.tertiary }}>
            {section.description}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 24, fontWeight: 600, color: tokens.colors.text.primary }}>
              {section.entityCount.toLocaleString()}
            </div>
            <div style={{ fontSize: 12, color: tokens.colors.text.tertiary }}>entities</div>
          </div>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            padding: '6px 10px',
            background: tokens.colors.bg.elevated,
            borderRadius: 8,
            color: tokens.colors.entity.agent,
            fontSize: 12,
            fontWeight: 500,
          }}>
            <Bot size={14} />
            {section.agents.length}
          </div>
          <motion.div
            animate={{ rotate: isExpanded ? 90 : 0 }}
            transition={{ duration: 0.2 }}
          >
            <ChevronRight size={20} style={{ color: tokens.colors.text.muted }} />
          </motion.div>
        </div>
      </div>

      {/* Expanded Content */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <div style={{ display: 'flex' }}>
              {/* Subsections */}
              <div style={{ flex: 1, padding: 20, borderRight: `1px solid ${tokens.colors.border.subtle}` }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 16,
                }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: tokens.colors.text.secondary, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Object Types
                  </div>
                  <button
                    onClick={onSelectSection}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '6px 12px',
                      background: tokens.colors.bg.elevated,
                      border: 'none',
                      borderRadius: 6,
                      cursor: 'pointer',
                      fontSize: 12,
                      color: tokens.colors.text.secondary,
                    }}
                  >
                    <Eye size={12} />
                    View All
                  </button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
                  {section.subsections?.map(sub => (
                    <div
                      key={sub.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '12px 14px',
                        background: tokens.colors.bg.elevated,
                        borderRadius: 10,
                        cursor: 'pointer',
                        transition: 'background 0.15s ease',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{
                          width: 8,
                          height: 8,
                          borderRadius: '50%',
                          background: getSubsectionStatusColor(sub.status),
                        }} />
                        <span style={{ fontSize: 13, color: tokens.colors.text.primary }}>
                          {sub.name}
                        </span>
                      </div>
                      <span style={{ fontSize: 13, fontWeight: 500, color: tokens.colors.text.secondary }}>
                        {sub.entityCount}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Agents */}
              <div style={{ width: 380, padding: 20 }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 16,
                }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: tokens.colors.text.secondary, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Agents
                  </div>
                  <button
                    onClick={onAddAgent}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '6px 12px',
                      background: `${tokens.colors.accent.primary}20`,
                      border: 'none',
                      borderRadius: 6,
                      cursor: 'pointer',
                      fontSize: 12,
                      color: tokens.colors.accent.primary,
                      fontWeight: 500,
                    }}
                  >
                    <Plus size={12} />
                    Add Agent
                  </button>
                </div>
                {section.agents.length > 0 ? (
                  section.agents.map(agent => (
                    <AgentCard
                      key={agent.id}
                      agent={agent}
                      onConfigure={() => {}}
                      onToggle={() => {}}
                    />
                  ))
                ) : (
                  <div style={{
                    padding: 32,
                    textAlign: 'center',
                    background: tokens.colors.bg.elevated,
                    borderRadius: 12,
                    border: `1px dashed ${tokens.colors.border.default}`,
                  }}>
                    <Bot size={32} style={{ color: tokens.colors.text.muted, marginBottom: 12 }} />
                    <div style={{ fontSize: 14, color: tokens.colors.text.secondary, marginBottom: 4 }}>
                      No agents configured
                    </div>
                    <div style={{ fontSize: 12, color: tokens.colors.text.tertiary }}>
                      Add an agent to automate this section
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

// Add Agent Modal Component
const AddAgentModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  sectionName: string;
}> = ({ isOpen, onClose, sectionName }) => {
  const [agentName, setAgentName] = useState('');
  const [agentType, setAgentType] = useState<'automation' | 'analysis' | 'validation' | 'notification'>('automation');
  const [rules, setRules] = useState<{ condition: string; action: string; priority: string }[]>([
    { condition: '', action: '', priority: 'medium' }
  ]);

  if (!isOpen) return null;

  return (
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
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        onClick={e => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 600,
          background: tokens.colors.bg.surface,
          border: `1px solid ${tokens.colors.border.default}`,
          borderRadius: 16,
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '20px 24px',
          borderBottom: `1px solid ${tokens.colors.border.subtle}`,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 40,
              height: 40,
              borderRadius: 10,
              background: `${tokens.colors.entity.agent}20`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: tokens.colors.entity.agent,
            }}>
              <Bot size={20} />
            </div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 600, color: tokens.colors.text.primary }}>
                Add Agent to {sectionName}
              </div>
              <div style={{ fontSize: 13, color: tokens.colors.text.tertiary }}>
                Configure automation rules and conditions
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              background: tokens.colors.bg.elevated,
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: tokens.colors.text.secondary,
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Content */}
        <div style={{ padding: 24 }}>
          {/* Agent Name */}
          <div style={{ marginBottom: 20 }}>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: tokens.colors.text.secondary, marginBottom: 8 }}>
              Agent Name
            </label>
            <input
              value={agentName}
              onChange={e => setAgentName(e.target.value)}
              placeholder="e.g., KYC Compliance Monitor"
              style={{
                width: '100%',
                padding: '12px 14px',
                background: tokens.colors.bg.elevated,
                border: `1px solid ${tokens.colors.border.default}`,
                borderRadius: 8,
                fontSize: 14,
                color: tokens.colors.text.primary,
                outline: 'none',
              }}
            />
          </div>

          {/* Agent Type */}
          <div style={{ marginBottom: 20 }}>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: tokens.colors.text.secondary, marginBottom: 8 }}>
              Agent Type
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
              {(['automation', 'analysis', 'validation', 'notification'] as const).map(type => (
                <button
                  key={type}
                  onClick={() => setAgentType(type)}
                  style={{
                    padding: '12px',
                    background: agentType === type ? `${tokens.colors.accent.primary}20` : tokens.colors.bg.elevated,
                    border: `1px solid ${agentType === type ? tokens.colors.accent.primary : tokens.colors.border.default}`,
                    borderRadius: 8,
                    cursor: 'pointer',
                    color: agentType === type ? tokens.colors.accent.primary : tokens.colors.text.secondary,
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

          {/* Rules */}
          <div style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <label style={{ fontSize: 13, fontWeight: 500, color: tokens.colors.text.secondary }}>
                Rules & Conditions
              </label>
              <button
                onClick={() => setRules([...rules, { condition: '', action: '', priority: 'medium' }])}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '6px 10px',
                  background: 'transparent',
                  border: `1px solid ${tokens.colors.border.default}`,
                  borderRadius: 6,
                  cursor: 'pointer',
                  fontSize: 12,
                  color: tokens.colors.text.secondary,
                }}
              >
                <Plus size={12} />
                Add Rule
              </button>
            </div>
            {rules.map((rule, index) => (
              <div
                key={index}
                style={{
                  padding: 16,
                  background: tokens.colors.bg.elevated,
                  borderRadius: 10,
                  marginBottom: 8,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                  <span style={{ fontSize: 12, color: tokens.colors.text.tertiary }}>Rule {index + 1}</span>
                  <select
                    value={rule.priority}
                    onChange={e => {
                      const newRules = [...rules];
                      newRules[index].priority = e.target.value;
                      setRules(newRules);
                    }}
                    style={{
                      marginLeft: 'auto',
                      padding: '4px 8px',
                      background: tokens.colors.bg.surface,
                      border: `1px solid ${tokens.colors.border.default}`,
                      borderRadius: 4,
                      fontSize: 11,
                      color: tokens.colors.text.secondary,
                    }}
                  >
                    <option value="low">Low Priority</option>
                    <option value="medium">Medium Priority</option>
                    <option value="high">High Priority</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <span style={{ fontSize: 12, color: tokens.colors.text.tertiary, width: 60 }}>WHEN</span>
                  <input
                    value={rule.condition}
                    onChange={e => {
                      const newRules = [...rules];
                      newRules[index].condition = e.target.value;
                      setRules(newRules);
                    }}
                    placeholder="Enter condition..."
                    style={{
                      flex: 1,
                      padding: '10px 12px',
                      background: tokens.colors.bg.surface,
                      border: `1px solid ${tokens.colors.border.default}`,
                      borderRadius: 6,
                      fontSize: 13,
                      color: tokens.colors.text.primary,
                      outline: 'none',
                    }}
                  />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 12, color: tokens.colors.text.tertiary, width: 60 }}>THEN</span>
                  <input
                    value={rule.action}
                    onChange={e => {
                      const newRules = [...rules];
                      newRules[index].action = e.target.value;
                      setRules(newRules);
                    }}
                    placeholder="Enter action..."
                    style={{
                      flex: 1,
                      padding: '10px 12px',
                      background: tokens.colors.bg.surface,
                      border: `1px solid ${tokens.colors.border.default}`,
                      borderRadius: 6,
                      fontSize: 13,
                      color: tokens.colors.text.primary,
                      outline: 'none',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
          gap: 12,
          padding: '16px 24px',
          borderTop: `1px solid ${tokens.colors.border.subtle}`,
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
            onClick={onClose}
            style={{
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
            Create Agent
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

// ═══════════════════════════════════════════════════════════════
// MAIN PAGE COMPONENT
// ═══════════════════════════════════════════════════════════════

const FullOntology: React.FC = () => {
  const navigate = useNavigate();
  const [searchOpen, setSearchOpen] = useState(false);
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['deals', 'kyc']));
  const [addAgentModal, setAddAgentModal] = useState<{ open: boolean; sectionName: string }>({ open: false, sectionName: '' });
  const [viewMode, setViewMode] = useState<'list' | 'graph'>('list');

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
      if (e.key === 'Escape') {
        if (searchOpen) setSearchOpen(false);
        else navigate('/pivt?mode=glass');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [searchOpen, navigate]);

  const toggleSection = (id: string) => {
    const newExpanded = new Set(expandedSections);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedSections(newExpanded);
  };

  const handleSearch = (query: string) => {
    console.log('Search:', query);
    // Implement search functionality
  };

  // Calculate totals
  const totalEntities = sampleSections.reduce((sum, s) => sum + s.entityCount, 0);
  const totalAgents = sampleSections.reduce((sum, s) => sum + s.agents.length, 0);
  const activeAgents = sampleSections.reduce((sum, s) => sum + s.agents.filter(a => a.status === 'active').length, 0);

  return (
    <div style={{
      minHeight: '100vh',
      background: tokens.colors.bg.void,
      fontFamily: 'Inter, system-ui, sans-serif',
    }}>
      {/* Header */}
      <header style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        height: 64,
        background: tokens.colors.bg.deep,
        borderBottom: `1px solid ${tokens.colors.border.subtle}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 24px',
        zIndex: 100,
        backdropFilter: 'blur(12px)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <button
            onClick={() => navigate('/pivt?mode=glass')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '8px 14px',
              background: tokens.glass.light,
              border: `1px solid ${tokens.colors.border.subtle}`,
              borderRadius: 8,
              cursor: 'pointer',
              color: tokens.colors.text.secondary,
              fontSize: 13,
              transition: 'all 0.15s ease',
            }}
          >
            <ArrowLeft size={16} />
            Back to PIVT
          </button>
          <div style={{ width: 1, height: 24, background: tokens.colors.border.subtle }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: `linear-gradient(135deg, ${tokens.colors.accent.primary}, ${tokens.colors.accent.secondary})`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
            }}>
              <Layers size={18} />
            </div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 600, color: tokens.colors.text.primary }}>
                Full Ontology
              </div>
              <div style={{ fontSize: 12, color: tokens.colors.text.tertiary }}>
                PIVT Data Model
              </div>
            </div>
          </div>
        </div>

        {/* Search Bar Trigger */}
        <button
          onClick={() => setSearchOpen(true)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '10px 16px',
            background: tokens.colors.bg.surface,
            border: `1px solid ${tokens.colors.border.default}`,
            borderRadius: 10,
            cursor: 'pointer',
            minWidth: 320,
          }}
        >
          <Search size={16} style={{ color: tokens.colors.text.muted }} />
          <span style={{ flex: 1, textAlign: 'left', fontSize: 14, color: tokens.colors.text.tertiary }}>
            Ask Newton anything...
          </span>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            padding: '4px 8px',
            background: tokens.colors.bg.elevated,
            borderRadius: 6,
            fontSize: 11,
            color: tokens.colors.text.muted,
          }}>
            <Command size={12} />
            <span>K</span>
          </div>
        </button>

        {/* View Mode Toggle */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{
            display: 'flex',
            background: tokens.colors.bg.surface,
            borderRadius: 8,
            padding: 4,
          }}>
            <button
              onClick={() => setViewMode('list')}
              style={{
                padding: '8px 12px',
                background: viewMode === 'list' ? tokens.colors.bg.elevated : 'transparent',
                border: 'none',
                borderRadius: 6,
                cursor: 'pointer',
                color: viewMode === 'list' ? tokens.colors.text.primary : tokens.colors.text.muted,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 13,
              }}
            >
              <LayoutGrid size={14} />
              List
            </button>
            <button
              onClick={() => setViewMode('graph')}
              style={{
                padding: '8px 12px',
                background: viewMode === 'graph' ? tokens.colors.bg.elevated : 'transparent',
                border: 'none',
                borderRadius: 6,
                cursor: 'pointer',
                color: viewMode === 'graph' ? tokens.colors.text.primary : tokens.colors.text.muted,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 13,
              }}
            >
              <Network size={14} />
              Graph
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main style={{ paddingTop: 64 }}>
        {/* Stats Bar */}
        <div style={{
          background: tokens.colors.bg.deep,
          borderBottom: `1px solid ${tokens.colors.border.subtle}`,
          padding: '16px 24px',
        }}>
          <div style={{ maxWidth: 1400, margin: '0 auto', display: 'flex', alignItems: 'center', gap: 32 }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, color: tokens.colors.text.tertiary, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>
                Total Entities
              </div>
              <div style={{ fontSize: 24, fontWeight: 600, color: tokens.colors.text.primary }}>
                {totalEntities.toLocaleString()}
              </div>
            </div>
            <div style={{ width: 1, height: 40, background: tokens.colors.border.subtle }} />
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, color: tokens.colors.text.tertiary, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>
                Object Types
              </div>
              <div style={{ fontSize: 24, fontWeight: 600, color: tokens.colors.text.primary }}>
                {sampleSections.length}
              </div>
            </div>
            <div style={{ width: 1, height: 40, background: tokens.colors.border.subtle }} />
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, color: tokens.colors.text.tertiary, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>
                Active Agents
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
                <span style={{ fontSize: 24, fontWeight: 600, color: tokens.colors.status.success }}>
                  {activeAgents}
                </span>
                <span style={{ fontSize: 14, color: tokens.colors.text.tertiary }}>
                  / {totalAgents}
                </span>
              </div>
            </div>
            <div style={{ flex: 1 }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 14px',
                background: `${tokens.colors.status.success}15`,
                borderRadius: 8,
                color: tokens.colors.status.success,
                fontSize: 13,
                fontWeight: 500,
              }}>
                <Activity size={14} />
                System Healthy
              </div>
            </div>
          </div>
        </div>

        {/* Sections */}
        <div style={{ maxWidth: 1400, margin: '0 auto', padding: '24px' }}>
          {sampleSections.map(section => (
            <OntologySectionCard
              key={section.id}
              section={section}
              isExpanded={expandedSections.has(section.id)}
              onToggle={() => toggleSection(section.id)}
              onAddAgent={() => setAddAgentModal({ open: true, sectionName: section.name })}
              onSelectSection={() => {}}
            />
          ))}
        </div>
      </main>

      {/* Newton Search Modal */}
      <NewtonSearchBar
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSearch={handleSearch}
      />

      {/* Add Agent Modal */}
      <AddAgentModal
        isOpen={addAgentModal.open}
        onClose={() => setAddAgentModal({ open: false, sectionName: '' })}
        sectionName={addAgentModal.sectionName}
      />
    </div>
  );
};

export default FullOntology;
