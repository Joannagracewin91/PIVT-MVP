/**
 * AdvancedToolsGlassOntology - Beautiful glass UI with left sidebar navigation
 * Matches the Palantir-style design with circular gradient nodes
 */

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, ZoomIn, ZoomOut, Maximize2, Brain, Lightbulb,
  Briefcase, Building2, FileText, Layers, DollarSign, Users, 
  Shield, Landmark, Activity, Network, Play, ChevronRight,
  Target, CheckCircle2, TrendingUp, Database, Download, Upload,
  Workflow, Settings, Zap, Eye, CircleDot, Box, Cpu, Globe,
  LayoutDashboard, Calculator, GitBranch, CreditCard, Star, Building,
  Rocket, ClipboardList, Inbox, Bot, Gauge, UserCog, Plug, Cog
} from 'lucide-react';
import { PROJECT_ATLAS, PROJECT_BEACON, PROJECT_CIPHER } from '@/stores/enhancedDemoData';

// ============================================================================
// TYPES
// ============================================================================

type OntologySection = 
  | 'workspace' 
  | 'enterprise' 
  | 'ingest' 
  | 'cap-table' 
  | 'waterfall-calc' 
  | 'deal-ontology' 
  | 'demo-mode' 
  | 'payments-mgmt';

interface OntologyNode {
  id: string;
  type: string;
  name: string;
  shortName: string;
  x: number;
  y: number;
  connections: string[];
  status?: string;
  metadata?: Record<string, any>;
  size?: number;
  value?: number;
}

interface OntologyEdge {
  id: string;
  source: string;
  target: string;
  label: string;
  type: string;
}

interface NewtonInsight {
  id: string;
  type: 'risk' | 'opportunity' | 'action' | 'info';
  title: string;
  description: string;
  confidence: number;
  priority: 'high' | 'medium' | 'low';
}

interface AdvancedToolsGlassOntologyProps {
  section: OntologySection;
  selectedDeal: string;
  onNavigate?: (section: string) => void;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const allDeals = [PROJECT_ATLAS, PROJECT_BEACON, PROJECT_CIPHER];

// Navigation items for left sidebar
const advancedToolsNav = [
  { id: 'workspace', label: 'Deal Workspace', icon: LayoutDashboard },
  { id: 'enterprise', label: 'Enterprise Command', icon: Building2 },
  { id: 'ingest', label: 'Document Ingestion', icon: Upload },
  { id: 'cap-table', label: 'Cap Table', icon: Layers },
  { id: 'waterfall-calc', label: 'Waterfall Calculator', icon: Calculator },
  { id: 'deal-ontology', label: 'Deal Ontology', icon: Network },
  { id: 'demo-mode', label: 'Demo Mode', icon: Play },
  { id: 'payments-mgmt', label: 'Payments', icon: CreditCard },
];

const portalsNav = [
  { id: 'recipient-dashboard', label: 'Recipient Dashboard', icon: Star },
  { id: 'lp-portal', label: 'LP Portal', icon: Building },
];

const onboardingNav = [
  { id: 'trial-signup', label: 'Trial Signup', icon: Rocket },
  { id: 'kyc-onboarding', label: 'KYC Onboarding', icon: ClipboardList },
  { id: 'data-collection', label: 'Data Collection', icon: Inbox },
];

const mcpNav = [
  { id: 'mcp-integrations', label: 'MCP Integrations', icon: Bot },
  { id: 'glass-cockpit', label: 'Glass Cockpit', icon: Gauge },
];

const settingsNav = [
  { id: 'team-roles', label: 'Team & Roles', icon: UserCog },
  { id: 'integrations', label: 'Integrations', icon: Plug },
  { id: 'autonomy', label: 'Autonomy', icon: Cog },
];

// Section-specific configurations
const sectionConfig: Record<OntologySection, {
  title: string;
  description: string;
  entityTypes: string[];
  colors: Record<string, string>;
  icons: Record<string, any>;
}> = {
  'workspace': {
    title: 'Deal Workspace Ontology',
    description: 'Tasks, milestones, and team coordination',
    entityTypes: ['Deal', 'Milestone', 'Task', 'Team'],
    colors: {
      'Deal': '#3b82f6',
      'Milestone': '#8b5cf6',
      'Task': '#10b981',
      'Team': '#f59e0b',
    },
    icons: {
      'Deal': Briefcase,
      'Milestone': Target,
      'Task': CheckCircle2,
      'Team': Users,
    },
  },
  'enterprise': {
    title: 'Enterprise Command Ontology',
    description: 'Portfolio-wide analytics and risk management',
    entityTypes: ['Portfolio', 'Deal', 'Metric', 'Risk'],
    colors: {
      'Portfolio': '#3b82f6',
      'Deal': '#8b5cf6',
      'Metric': '#10b981',
      'Risk': '#ef4444',
    },
    icons: {
      'Portfolio': Building2,
      'Deal': Briefcase,
      'Metric': TrendingUp,
      'Risk': Shield,
    },
  },
  'ingest': {
    title: 'Document Ingestion Ontology',
    description: 'Document flow and extraction pipeline',
    entityTypes: ['Source', 'Document', 'Entity', 'Validation', 'Output'],
    colors: {
      'Source': '#3b82f6',
      'Document': '#10b981',
      'Entity': '#8b5cf6',
      'Validation': '#f59e0b',
      'Output': '#06b6d4',
    },
    icons: {
      'Source': Upload,
      'Document': FileText,
      'Entity': Database,
      'Validation': CheckCircle2,
      'Output': Download,
    },
  },
  'cap-table': {
    title: 'Cap Table Ontology',
    description: 'Ownership structure and equity relationships',
    entityTypes: ['Company', 'Share Class', 'Shareholder', 'Option Pool'],
    colors: {
      'Company': '#3b82f6',
      'Share Class': '#8b5cf6',
      'Shareholder': '#10b981',
      'Option Pool': '#f59e0b',
    },
    icons: {
      'Company': Building2,
      'Share Class': Layers,
      'Shareholder': Users,
      'Option Pool': Box,
    },
  },
  'waterfall-calc': {
    title: 'Waterfall Calculator Ontology',
    description: 'Payment tier distribution and calculations',
    entityTypes: ['Deal', 'Tier', 'Recipient', 'Payment'],
    colors: {
      'Deal': '#3b82f6',
      'Tier': '#8b5cf6',
      'Recipient': '#10b981',
      'Payment': '#f59e0b',
    },
    icons: {
      'Deal': Briefcase,
      'Tier': Layers,
      'Recipient': Users,
      'Payment': DollarSign,
    },
  },
  'deal-ontology': {
    title: 'Deal Ontology',
    description: 'Comprehensive deal knowledge graph',
    entityTypes: ['Deal', 'Party', 'Document', 'Waterfall', 'Payment'],
    colors: {
      'Deal': '#3b82f6',
      'Party': '#8b5cf6',
      'Document': '#10b981',
      'Waterfall': '#f59e0b',
      'Payment': '#ef4444',
    },
    icons: {
      'Deal': Briefcase,
      'Party': Users,
      'Document': FileText,
      'Waterfall': Workflow,
      'Payment': DollarSign,
    },
  },
  'demo-mode': {
    title: 'Demo Mode Ontology',
    description: 'Interactive tutorial and feature showcase',
    entityTypes: ['Step', 'Feature', 'Action'],
    colors: {
      'Step': '#3b82f6',
      'Feature': '#8b5cf6',
      'Action': '#10b981',
    },
    icons: {
      'Step': Target,
      'Feature': Zap,
      'Action': Play,
    },
  },
  'payments-mgmt': {
    title: 'Payments Ontology',
    description: 'Transaction flow and bank connections',
    entityTypes: ['Transaction', 'Sender', 'Recipient', 'Bank', 'Status'],
    colors: {
      'Transaction': '#3b82f6',
      'Sender': '#8b5cf6',
      'Recipient': '#10b981',
      'Bank': '#f59e0b',
      'Status': '#06b6d4',
    },
    icons: {
      'Transaction': DollarSign,
      'Sender': Building2,
      'Recipient': Users,
      'Bank': Landmark,
      'Status': Activity,
    },
  },
};

// ============================================================================
// ONTOLOGY GENERATORS
// ============================================================================

const generateWorkspaceOntology = (dealCode: string): { nodes: OntologyNode[]; edges: OntologyEdge[] } => {
  const deal = allDeals.find(d => d.code.toLowerCase() === dealCode.toLowerCase()) || PROJECT_ATLAS;
  const nodes: OntologyNode[] = [];
  const edges: OntologyEdge[] = [];
  const centerX = 450;
  const centerY = 350;

  // Central deal node
  nodes.push({
    id: 'deal-center',
    type: 'Deal',
    name: deal.name,
    shortName: deal.code,
    x: centerX,
    y: centerY,
    connections: [],
    status: 'active',
    size: 70,
    value: deal.totalValue,
  });

  // Milestones in a circle around the deal
  const milestones = ['Due Diligence', 'Documentation', 'KYC Complete', 'Funding Ready', 'Closing'];
  milestones.forEach((milestone, idx) => {
    const angle = (idx / milestones.length) * Math.PI * 2 - Math.PI / 2;
    const radius = 180;
    const nodeId = `milestone-${idx}`;
    nodes.push({
      id: nodeId,
      type: 'Milestone',
      name: milestone,
      shortName: milestone.substring(0, 12),
      x: centerX + Math.cos(angle) * radius,
      y: centerY + Math.sin(angle) * radius,
      connections: ['deal-center'],
      status: idx < 3 ? 'complete' : idx === 3 ? 'in_progress' : 'pending',
      size: 50,
    });
    edges.push({
      id: `edge-deal-${nodeId}`,
      source: 'deal-center',
      target: nodeId,
      label: 'has milestone',
      type: 'milestone',
    });
  });

  // Tasks connected to milestones
  const tasks = ['Review SPA', 'Verify KYC', 'Calculate Waterfall', 'Prepare Wire', 'Final Approval'];
  tasks.forEach((task, idx) => {
    const milestoneIdx = Math.min(idx, milestones.length - 1);
    const angle = (milestoneIdx / milestones.length) * Math.PI * 2 - Math.PI / 2;
    const radius = 280;
    const offset = (idx % 2 === 0 ? 1 : -1) * 30;
    const nodeId = `task-${idx}`;
    nodes.push({
      id: nodeId,
      type: 'Task',
      name: task,
      shortName: task.substring(0, 10),
      x: centerX + Math.cos(angle) * radius + offset,
      y: centerY + Math.sin(angle) * radius + offset,
      connections: [`milestone-${milestoneIdx}`],
      status: idx < 2 ? 'complete' : idx === 2 ? 'in_progress' : 'pending',
      size: 40,
    });
    edges.push({
      id: `edge-milestone-${nodeId}`,
      source: `milestone-${milestoneIdx}`,
      target: nodeId,
      label: 'requires',
      type: 'task',
    });
  });

  // Team members
  deal.parties.slice(0, 4).forEach((party, idx) => {
    const angle = (idx / 4) * Math.PI - Math.PI / 2;
    const radius = 350;
    const nodeId = `team-${idx}`;
    nodes.push({
      id: nodeId,
      type: 'Team',
      name: party.name,
      shortName: party.name.substring(0, 10),
      x: centerX + Math.cos(angle) * radius,
      y: centerY + Math.sin(angle) * radius + 100,
      connections: ['deal-center'],
      status: party.kycStatus,
      size: 35,
    });
    edges.push({
      id: `edge-deal-${nodeId}`,
      source: 'deal-center',
      target: nodeId,
      label: 'involves',
      type: 'team',
    });
  });

  return { nodes, edges };
};

const generateEnterpriseOntology = (): { nodes: OntologyNode[]; edges: OntologyEdge[] } => {
  const nodes: OntologyNode[] = [];
  const edges: OntologyEdge[] = [];
  const centerX = 450;
  const centerY = 350;

  // Portfolio center
  nodes.push({
    id: 'portfolio-center',
    type: 'Portfolio',
    name: 'Portfolio',
    shortName: 'Portfolio',
    x: centerX,
    y: centerY - 50,
    connections: [],
    status: 'active',
    size: 60,
  });

  // Deals arranged below portfolio
  allDeals.forEach((deal, idx) => {
    const xOffset = (idx - 1) * 200;
    const nodeId = `deal-${idx}`;
    nodes.push({
      id: nodeId,
      type: 'Deal',
      name: deal.name,
      shortName: deal.code,
      x: centerX + xOffset,
      y: centerY + 100,
      connections: ['portfolio-center'],
      status: 'active',
      size: 55,
      value: deal.totalValue,
    });
    edges.push({
      id: `edge-portfolio-${nodeId}`,
      source: 'portfolio-center',
      target: nodeId,
      label: 'contains',
      type: 'portfolio',
    });

    // Metrics for each deal
    ['Revenue', 'Risk Score', 'Completion'].forEach((metric, mIdx) => {
      const metricId = `metric-${idx}-${mIdx}`;
      const angle = (mIdx / 3) * Math.PI - Math.PI / 2;
      const radius = 100;
      nodes.push({
        id: metricId,
        type: 'Metric',
        name: metric,
        shortName: metric,
        x: centerX + xOffset + Math.cos(angle) * radius,
        y: centerY + 100 + Math.sin(angle) * radius + 80,
        connections: [nodeId],
        status: mIdx === 1 ? 'warning' : 'good',
        size: 35,
      });
      edges.push({
        id: `edge-${nodeId}-${metricId}`,
        source: nodeId,
        target: metricId,
        label: 'measures',
        type: 'metric',
      });
    });
  });

  // Risk nodes at the bottom
  ['Compliance', 'Market', 'Operational'].forEach((risk, idx) => {
    const nodeId = `risk-${idx}`;
    nodes.push({
      id: nodeId,
      type: 'Risk',
      name: risk,
      shortName: risk,
      x: centerX - 150 + idx * 150,
      y: centerY + 350,
      connections: ['portfolio-center'],
      status: idx === 0 ? 'high' : idx === 1 ? 'medium' : 'low',
      size: 40,
    });
    edges.push({
      id: `edge-portfolio-${nodeId}`,
      source: 'portfolio-center',
      target: nodeId,
      label: 'monitors',
      type: 'risk',
    });
  });

  return { nodes, edges };
};

const generateCapTableOntology = (dealCode: string): { nodes: OntologyNode[]; edges: OntologyEdge[] } => {
  const deal = allDeals.find(d => d.code.toLowerCase() === dealCode.toLowerCase()) || PROJECT_ATLAS;
  const nodes: OntologyNode[] = [];
  const edges: OntologyEdge[] = [];
  const centerX = 450;
  const centerY = 350;

  // Company center
  nodes.push({
    id: 'company',
    type: 'Company',
    name: deal.name,
    shortName: deal.code,
    x: centerX,
    y: centerY - 100,
    connections: [],
    status: 'active',
    size: 65,
  });

  // Share classes
  const shareClasses = ['Common A', 'Common B', 'Series A Preferred', 'Series B Preferred', 'Series C Preferred'];
  shareClasses.forEach((sc, idx) => {
    const angle = (idx / shareClasses.length) * Math.PI * 2 - Math.PI / 2;
    const radius = 180;
    const nodeId = `share-${idx}`;
    nodes.push({
      id: nodeId,
      type: 'Share Class',
      name: sc,
      shortName: sc.substring(0, 10),
      x: centerX + Math.cos(angle) * radius,
      y: centerY + Math.sin(angle) * radius,
      connections: ['company'],
      status: 'active',
      size: 45,
    });
    edges.push({
      id: `edge-company-${nodeId}`,
      source: 'company',
      target: nodeId,
      label: 'issues',
      type: 'equity',
    });
  });

  // Shareholders
  deal.parties.filter(p => p.type === 'investor').slice(0, 3).forEach((party, idx) => {
    const nodeId = `shareholder-${idx}`;
    nodes.push({
      id: nodeId,
      type: 'Shareholder',
      name: party.name,
      shortName: party.name.substring(0, 10),
      x: centerX + 300,
      y: centerY - 100 + idx * 100,
      connections: [`share-${idx + 2}`],
      status: party.kycStatus,
      size: 40,
    });
    edges.push({
      id: `edge-share-${nodeId}`,
      source: `share-${idx + 2}`,
      target: nodeId,
      label: 'owned by',
      type: 'ownership',
    });
  });

  // Option pool
  nodes.push({
    id: 'option-pool',
    type: 'Option Pool',
    name: 'Employee Options',
    shortName: 'Options',
    x: centerX - 250,
    y: centerY + 100,
    connections: ['company'],
    status: 'active',
    size: 45,
  });
  edges.push({
    id: 'edge-company-options',
    source: 'company',
    target: 'option-pool',
    label: 'reserves',
    type: 'options',
  });

  return { nodes, edges };
};

const generateWaterfallOntology = (dealCode: string): { nodes: OntologyNode[]; edges: OntologyEdge[] } => {
  const deal = allDeals.find(d => d.code.toLowerCase() === dealCode.toLowerCase()) || PROJECT_ATLAS;
  const nodes: OntologyNode[] = [];
  const edges: OntologyEdge[] = [];
  const startX = 150;
  const centerY = 350;

  // Deal source
  nodes.push({
    id: 'deal-source',
    type: 'Deal',
    name: deal.name,
    shortName: deal.code,
    x: startX,
    y: centerY,
    connections: [],
    status: 'active',
    size: 60,
    value: deal.totalValue,
  });

  // Waterfall tiers
  deal.waterfall.slice(0, 5).forEach((tier, idx) => {
    const nodeId = `tier-${idx}`;
    nodes.push({
      id: nodeId,
      type: 'Tier',
      name: tier.name,
      shortName: tier.name.substring(0, 12),
      x: startX + 200 + idx * 120,
      y: centerY - 100 + (idx % 2) * 200,
      connections: idx === 0 ? ['deal-source'] : [`tier-${idx - 1}`],
      status: tier.status,
      size: 50,
      value: tier.amount,
    });
    edges.push({
      id: `edge-${idx === 0 ? 'deal' : `tier-${idx - 1}`}-${nodeId}`,
      source: idx === 0 ? 'deal-source' : `tier-${idx - 1}`,
      target: nodeId,
      label: idx === 0 ? 'distributes' : 'flows to',
      type: 'waterfall',
    });

    // Recipients for each tier
    const recipientId = `recipient-${idx}`;
    nodes.push({
      id: recipientId,
      type: 'Recipient',
      name: `${tier.recipients} Recipients`,
      shortName: `${tier.recipients} Recip.`,
      x: startX + 200 + idx * 120,
      y: centerY + 150 - (idx % 2) * 100,
      connections: [nodeId],
      status: 'pending',
      size: 35,
    });
    edges.push({
      id: `edge-${nodeId}-${recipientId}`,
      source: nodeId,
      target: recipientId,
      label: 'pays',
      type: 'payment',
    });
  });

  return { nodes, edges };
};

const generateIngestOntology = (dealCode: string): { nodes: OntologyNode[]; edges: OntologyEdge[] } => {
  const deal = allDeals.find(d => d.code.toLowerCase() === dealCode.toLowerCase()) || PROJECT_ATLAS;
  const nodes: OntologyNode[] = [];
  const edges: OntologyEdge[] = [];
  const startX = 150;
  const centerY = 350;

  // Source
  nodes.push({
    id: 'source',
    type: 'Source',
    name: 'Document Upload',
    shortName: 'Upload',
    x: startX,
    y: centerY,
    connections: [],
    status: 'active',
    size: 55,
  });

  // Document types
  const docTypes = ['Transaction', 'Financing', 'Disclosure', 'Corporate', 'Regulatory'];
  docTypes.forEach((doc, idx) => {
    const nodeId = `doc-${idx}`;
    const yOffset = (idx - 2) * 80;
    nodes.push({
      id: nodeId,
      type: 'Document',
      name: doc,
      shortName: doc.substring(0, 10),
      x: startX + 180,
      y: centerY + yOffset,
      connections: ['source'],
      status: idx < 3 ? 'processed' : 'processing',
      size: 45,
    });
    edges.push({
      id: `edge-source-${nodeId}`,
      source: 'source',
      target: nodeId,
      label: 'uploads',
      type: 'input',
    });

    // Entities
    const entityId = `entity-${idx}`;
    nodes.push({
      id: entityId,
      type: 'Entity',
      name: `${doc} Entities`,
      shortName: 'Entities',
      x: startX + 360,
      y: centerY + yOffset,
      connections: [nodeId],
      status: 'extracted',
      size: 40,
    });
    edges.push({
      id: `edge-${nodeId}-${entityId}`,
      source: nodeId,
      target: entityId,
      label: 'extracts',
      type: 'extraction',
    });

    // Validation
    const validId = `valid-${idx}`;
    nodes.push({
      id: validId,
      type: 'Validation',
      name: 'Validate',
      shortName: 'Validate',
      x: startX + 540,
      y: centerY + yOffset,
      connections: [entityId],
      status: idx < 3 ? 'passed' : 'pending',
      size: 35,
    });
    edges.push({
      id: `edge-${entityId}-${validId}`,
      source: entityId,
      target: validId,
      label: 'validates',
      type: 'validation',
    });
  });

  // Output
  nodes.push({
    id: 'output',
    type: 'Output',
    name: 'Ontology Update',
    shortName: 'Output',
    x: startX + 720,
    y: centerY,
    connections: docTypes.map((_, idx) => `valid-${idx}`),
    status: 'ready',
    size: 55,
  });
  docTypes.forEach((_, idx) => {
    edges.push({
      id: `edge-valid-${idx}-output`,
      source: `valid-${idx}`,
      target: 'output',
      label: 'outputs',
      type: 'output',
    });
  });

  return { nodes, edges };
};

const generatePaymentsOntology = (dealCode: string): { nodes: OntologyNode[]; edges: OntologyEdge[] } => {
  const deal = allDeals.find(d => d.code.toLowerCase() === dealCode.toLowerCase()) || PROJECT_ATLAS;
  const nodes: OntologyNode[] = [];
  const edges: OntologyEdge[] = [];
  const centerX = 450;
  const centerY = 350;

  // Transaction hub
  nodes.push({
    id: 'transaction-hub',
    type: 'Transaction',
    name: 'Payment Hub',
    shortName: 'Hub',
    x: centerX,
    y: centerY,
    connections: [],
    status: 'active',
    size: 60,
  });

  // Sender
  nodes.push({
    id: 'sender',
    type: 'Sender',
    name: deal.name,
    shortName: deal.code,
    x: centerX - 250,
    y: centerY,
    connections: ['transaction-hub'],
    status: 'active',
    size: 55,
  });
  edges.push({
    id: 'edge-sender-hub',
    source: 'sender',
    target: 'transaction-hub',
    label: 'initiates',
    type: 'initiation',
  });

  // Banks
  ['JPMorgan', 'BofA', 'Wells Fargo'].forEach((bank, idx) => {
    const nodeId = `bank-${idx}`;
    const yOffset = (idx - 1) * 120;
    nodes.push({
      id: nodeId,
      type: 'Bank',
      name: bank,
      shortName: bank,
      x: centerX,
      y: centerY - 180 + yOffset,
      connections: ['transaction-hub'],
      status: 'connected',
      size: 40,
    });
    edges.push({
      id: `edge-hub-${nodeId}`,
      source: 'transaction-hub',
      target: nodeId,
      label: 'routes via',
      type: 'routing',
    });
  });

  // Recipients
  deal.parties.filter(p => p.type === 'investor').slice(0, 4).forEach((party, idx) => {
    const nodeId = `recipient-${idx}`;
    const angle = (idx / 4) * Math.PI - Math.PI / 4;
    const radius = 200;
    nodes.push({
      id: nodeId,
      type: 'Recipient',
      name: party.name,
      shortName: party.name.substring(0, 10),
      x: centerX + 200 + Math.cos(angle) * radius * 0.5,
      y: centerY + Math.sin(angle) * radius,
      connections: ['transaction-hub'],
      status: party.kycStatus,
      size: 40,
    });
    edges.push({
      id: `edge-hub-${nodeId}`,
      source: 'transaction-hub',
      target: nodeId,
      label: 'pays',
      type: 'payment',
    });
  });

  // Status
  nodes.push({
    id: 'status',
    type: 'Status',
    name: 'Compliance',
    shortName: 'Compliance',
    x: centerX + 250,
    y: centerY + 150,
    connections: ['transaction-hub'],
    status: 'verified',
    size: 45,
  });
  edges.push({
    id: 'edge-hub-status',
    source: 'transaction-hub',
    target: 'status',
    label: 'verified by',
    type: 'verification',
  });

  return { nodes, edges };
};

const generateDemoOntology = (): { nodes: OntologyNode[]; edges: OntologyEdge[] } => {
  const nodes: OntologyNode[] = [];
  const edges: OntologyEdge[] = [];
  const centerX = 450;
  const centerY = 350;

  // Steps
  const steps = ['Welcome', 'Upload Data', 'Configure', 'Review', 'Launch'];
  steps.forEach((step, idx) => {
    const nodeId = `step-${idx}`;
    nodes.push({
      id: nodeId,
      type: 'Step',
      name: step,
      shortName: step,
      x: 150 + idx * 150,
      y: centerY - 50,
      connections: idx > 0 ? [`step-${idx - 1}`] : [],
      status: idx < 2 ? 'complete' : idx === 2 ? 'in_progress' : 'pending',
      size: 50,
    });
    if (idx > 0) {
      edges.push({
        id: `edge-step-${idx - 1}-${idx}`,
        source: `step-${idx - 1}`,
        target: nodeId,
        label: 'next',
        type: 'flow',
      });
    }
  });

  // Features
  ['Ontology', 'Waterfall', 'KYC', 'Payments'].forEach((feature, idx) => {
    const nodeId = `feature-${idx}`;
    nodes.push({
      id: nodeId,
      type: 'Feature',
      name: feature,
      shortName: feature,
      x: 225 + idx * 150,
      y: centerY + 100,
      connections: [`step-${Math.min(idx + 1, 4)}`],
      status: 'active',
      size: 40,
    });
    edges.push({
      id: `edge-step-${nodeId}`,
      source: `step-${Math.min(idx + 1, 4)}`,
      target: nodeId,
      label: 'demonstrates',
      type: 'demo',
    });
  });

  return { nodes, edges };
};

const generateDealOntology = (dealCode: string): { nodes: OntologyNode[]; edges: OntologyEdge[] } => {
  const deal = allDeals.find(d => d.code.toLowerCase() === dealCode.toLowerCase()) || PROJECT_ATLAS;
  const nodes: OntologyNode[] = [];
  const edges: OntologyEdge[] = [];
  const centerX = 450;
  const centerY = 350;

  // Central deal
  nodes.push({
    id: 'deal-center',
    type: 'Deal',
    name: deal.name,
    shortName: deal.code,
    x: centerX,
    y: centerY,
    connections: [],
    status: 'active',
    size: 70,
    value: deal.totalValue,
  });

  // Parties
  deal.parties.slice(0, 6).forEach((party, idx) => {
    const angle = (idx / 6) * Math.PI * 2 - Math.PI / 2;
    const radius = 200;
    const nodeId = `party-${idx}`;
    nodes.push({
      id: nodeId,
      type: 'Party',
      name: party.name,
      shortName: party.name.substring(0, 10),
      x: centerX + Math.cos(angle) * radius,
      y: centerY + Math.sin(angle) * radius,
      connections: ['deal-center'],
      status: party.kycStatus,
      size: 45,
    });
    edges.push({
      id: `edge-deal-${nodeId}`,
      source: 'deal-center',
      target: nodeId,
      label: 'involves',
      type: 'party',
    });
  });

  // Documents
  ['SPA', 'NDA', 'Disclosure'].forEach((doc, idx) => {
    const nodeId = `doc-${idx}`;
    nodes.push({
      id: nodeId,
      type: 'Document',
      name: doc,
      shortName: doc,
      x: centerX - 300,
      y: centerY - 100 + idx * 100,
      connections: ['deal-center'],
      status: 'verified',
      size: 40,
    });
    edges.push({
      id: `edge-deal-${nodeId}`,
      source: 'deal-center',
      target: nodeId,
      label: 'requires',
      type: 'document',
    });
  });

  // Waterfall tiers
  deal.waterfall.slice(0, 3).forEach((tier, idx) => {
    const nodeId = `waterfall-${idx}`;
    nodes.push({
      id: nodeId,
      type: 'Waterfall',
      name: tier.name,
      shortName: tier.name.substring(0, 10),
      x: centerX + 300,
      y: centerY - 100 + idx * 100,
      connections: ['deal-center'],
      status: tier.status,
      size: 45,
      value: tier.amount,
    });
    edges.push({
      id: `edge-deal-${nodeId}`,
      source: 'deal-center',
      target: nodeId,
      label: 'distributes via',
      type: 'waterfall',
    });
  });

  return { nodes, edges };
};

// ============================================================================
// INSIGHTS GENERATOR
// ============================================================================

const generateInsights = (section: OntologySection, dealCode: string): NewtonInsight[] => {
  const deal = allDeals.find(d => d.code.toLowerCase() === dealCode.toLowerCase()) || PROJECT_ATLAS;
  
  const insightsBySection: Record<OntologySection, NewtonInsight> = {
    'workspace': {
      id: 'workspace-1',
      type: 'action',
      title: 'Pending Tasks',
      description: '3 tasks require attention before the next milestone can be completed.',
      confidence: 0.95,
      priority: 'high',
    },
    'enterprise': {
      id: 'enterprise-1',
      type: 'opportunity',
      title: 'Portfolio Performance',
      description: `Total portfolio value of $${(allDeals.reduce((sum, d) => sum + d.totalValue, 0) / 1000000).toFixed(1)}M across ${allDeals.length} active deals.`,
      confidence: 0.99,
      priority: 'medium',
    },
    'ingest': {
      id: 'ingest-1',
      type: 'info',
      title: 'Document Processing',
      description: `${deal.documents.length} documents processed with ${deal.documents.filter(d => d.status === 'verified').length} verified.`,
      confidence: 0.92,
      priority: 'medium',
    },
    'cap-table': {
      id: 'cap-1',
      type: 'info',
      title: 'Ownership Distribution',
      description: `${deal.parties.filter(p => p.type === 'investor').length} investors hold equity across multiple share classes.`,
      confidence: 0.88,
      priority: 'low',
    },
    'waterfall-calc': {
      id: 'waterfall-1',
      type: 'opportunity',
      title: 'Distribution Ready',
      description: `${deal.waterfall.filter(t => t.priority <= 2).length} tiers are ready for immediate distribution.`,
      confidence: 0.94,
      priority: 'high',
    },
    'deal-ontology': {
      id: 'deal-1',
      type: 'info',
      title: 'Deal Overview',
      description: `${deal.parties.length} parties, ${deal.documents.length} documents, ${deal.waterfall.length} waterfall tiers.`,
      confidence: 0.97,
      priority: 'medium',
    },
    'demo-mode': {
      id: 'demo-1',
      type: 'info',
      title: 'Demo Progress',
      description: 'Step 3 of 5 completed. Continue to explore all features.',
      confidence: 0.99,
      priority: 'low',
    },
    'payments-mgmt': {
      id: 'payment-1',
      type: 'action',
      title: 'Pending Payments',
      description: `${deal.waterfall.reduce((sum, t) => sum + t.recipients, 0)} recipients awaiting payment processing.`,
      confidence: 0.96,
      priority: 'high',
    },
  };

  return [insightsBySection[section]];
};

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export const AdvancedToolsGlassOntology: React.FC<AdvancedToolsGlassOntologyProps> = ({
  section,
  selectedDeal,
  onNavigate,
}) => {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedNode, setSelectedNode] = useState<OntologyNode | null>(null);
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [showInsights, setShowInsights] = useState(true);
  const [activeDeal, setActiveDeal] = useState(selectedDeal);
  const [activeFilter, setActiveFilter] = useState<string | null>(null);

  const svgRef = useRef<SVGSVGElement>(null);
  const isDragging = useRef(false);
  const lastPos = useRef({ x: 0, y: 0 });

  const config = sectionConfig[section];

  // Generate ontology data
  const { nodes, edges } = useMemo(() => {
    switch (section) {
      case 'workspace':
        return generateWorkspaceOntology(activeDeal);
      case 'enterprise':
        return generateEnterpriseOntology();
      case 'ingest':
        return generateIngestOntology(activeDeal);
      case 'cap-table':
        return generateCapTableOntology(activeDeal);
      case 'waterfall-calc':
        return generateWaterfallOntology(activeDeal);
      case 'deal-ontology':
        return generateDealOntology(activeDeal);
      case 'demo-mode':
        return generateDemoOntology();
      case 'payments-mgmt':
        return generatePaymentsOntology(activeDeal);
      default:
        return { nodes: [], edges: [] };
    }
  }, [section, activeDeal]);

  const insights = useMemo(() => generateInsights(section, activeDeal), [section, activeDeal]);

  // Filter nodes
  const filteredNodes = useMemo(() => {
    let filtered = nodes;
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(n => 
        n.name.toLowerCase().includes(query) || 
        n.type.toLowerCase().includes(query)
      );
    }
    if (activeFilter) {
      filtered = filtered.filter(n => n.type === activeFilter);
    }
    return filtered;
  }, [nodes, searchQuery, activeFilter]);

  // Mouse handlers for panning
  const handleMouseDown = (e: React.MouseEvent) => {
    isDragging.current = true;
    lastPos.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging.current) return;
    const dx = e.clientX - lastPos.current.x;
    const dy = e.clientY - lastPos.current.y;
    setPan(p => ({ x: p.x + dx, y: p.y + dy }));
    lastPos.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseUp = () => {
    isDragging.current = false;
  };

  // Get status color
  const getStatusColor = (status?: string) => {
    switch (status) {
      case 'complete':
      case 'verified':
      case 'active':
      case 'connected':
      case 'passed':
      case 'good':
        return '#10b981';
      case 'pending':
      case 'in_progress':
      case 'processing':
      case 'warning':
        return '#f59e0b';
      case 'blocked':
      case 'failed':
      case 'high':
      case 'error':
        return '#ef4444';
      default:
        return '#6b7280';
    }
  };

  // Render edges
  const renderEdges = () => {
    return edges.map(edge => {
      const source = nodes.find(n => n.id === edge.source);
      const target = nodes.find(n => n.id === edge.target);
      if (!source || !target) return null;
      if (!filteredNodes.includes(source) || !filteredNodes.includes(target)) return null;

      const isHighlighted = hoveredNode === source.id || hoveredNode === target.id;

      return (
        <g key={edge.id}>
          <line
            x1={source.x}
            y1={source.y}
            x2={target.x}
            y2={target.y}
            stroke={isHighlighted ? '#60a5fa' : 'rgba(255,255,255,0.15)'}
            strokeWidth={isHighlighted ? 2 : 1}
            strokeDasharray={isHighlighted ? 'none' : '4,4'}
          />
          {isHighlighted && (
            <circle
              cx={(source.x + target.x) / 2}
              cy={(source.y + target.y) / 2}
              r={3}
              fill="#60a5fa"
            />
          )}
        </g>
      );
    });
  };

  // Render nodes with circular gradient style
  const renderNodes = () => {
    return filteredNodes.map(node => {
      const color = config.colors[node.type] || '#6b7280';
      const Icon = config.icons[node.type] || CircleDot;
      const isHovered = hoveredNode === node.id;
      const isSelected = selectedNode?.id === node.id;
      const size = node.size || 40;

      return (
        <g
          key={node.id}
          transform={`translate(${node.x}, ${node.y})`}
          onMouseEnter={() => setHoveredNode(node.id)}
          onMouseLeave={() => setHoveredNode(null)}
          onClick={() => setSelectedNode(node)}
          className="cursor-pointer"
        >
          {/* Outer glow */}
          {(isHovered || isSelected) && (
            <circle
              r={size + 15}
              fill="none"
              stroke={color}
              strokeWidth={2}
              opacity={0.3}
              className="animate-pulse"
            />
          )}
          
          {/* Gradient circle background */}
          <defs>
            <radialGradient id={`grad-${node.id}`} cx="30%" cy="30%" r="70%">
              <stop offset="0%" stopColor={color} stopOpacity="0.8" />
              <stop offset="100%" stopColor={color} stopOpacity="0.2" />
            </radialGradient>
          </defs>
          
          {/* Main circle with gradient */}
          <circle
            r={size}
            fill={`url(#grad-${node.id})`}
            stroke={color}
            strokeWidth={isSelected ? 3 : 2}
            opacity={0.9}
          />
          
          {/* Inner highlight */}
          <circle
            r={size * 0.7}
            fill="none"
            stroke="rgba(255,255,255,0.1)"
            strokeWidth={1}
          />
          
          {/* Status indicator */}
          <circle
            cx={size - 8}
            cy={-size + 8}
            r={8}
            fill={getStatusColor(node.status)}
            stroke="#0f172a"
            strokeWidth={2}
          />
          
          {/* Icon */}
          <foreignObject
            x={-14}
            y={-14}
            width={28}
            height={28}
          >
            <div className="flex items-center justify-center w-full h-full">
              <Icon className="w-6 h-6 text-white" />
            </div>
          </foreignObject>
          
          {/* Label */}
          <text
            y={size + 20}
            fill="#ffffff"
            fontSize="12"
            fontWeight="500"
            textAnchor="middle"
            className="pointer-events-none"
          >
            {node.shortName}
          </text>
          
          {/* Value label if present */}
          {node.value && (
            <text
              y={size + 35}
              fill="rgba(255,255,255,0.6)"
              fontSize="10"
              textAnchor="middle"
              className="pointer-events-none"
            >
              ${(node.value / 1000000).toFixed(1)}M
            </text>
          )}
        </g>
      );
    });
  };

  return (
    <div className="h-full flex bg-gradient-to-br from-[#0f172a] via-[#1e1b4b] to-[#0f172a] rounded-2xl overflow-hidden">
      {/* Left Sidebar Navigation */}
      <div className="w-64 border-r border-white/10 bg-black/20 backdrop-blur-xl overflow-y-auto">
        <div className="p-4">
          {/* Advanced Tools Section */}
          <div className="mb-6">
            <h3 className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-3">Advanced Tools</h3>
            <div className="space-y-1">
              {advancedToolsNav.map(item => {
                const Icon = item.icon;
                const isActive = section === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate?.(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all ${
                      isActive
                        ? 'bg-white/10 text-white border border-white/20'
                        : 'text-white/60 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="flex-1 text-left">{item.label}</span>
                    <div className={`w-2 h-2 rounded-full ${isActive ? 'bg-emerald-400' : 'bg-emerald-400/50'}`} />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Portals Section */}
          <div className="mb-6">
            <h3 className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-3">Portals</h3>
            <div className="space-y-1">
              {portalsNav.map(item => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate?.(item.id)}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-white/60 hover:text-white hover:bg-white/5 transition-all"
                  >
                    <Icon className="w-4 h-4" />
                    <span className="flex-1 text-left">{item.label}</span>
                    <div className="w-2 h-2 rounded-full bg-emerald-400/50" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Onboarding Section */}
          <div className="mb-6">
            <h3 className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-3">Onboarding</h3>
            <div className="space-y-1">
              {onboardingNav.map(item => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate?.(item.id)}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-white/60 hover:text-white hover:bg-white/5 transition-all"
                  >
                    <Icon className="w-4 h-4" />
                    <span className="flex-1 text-left">{item.label}</span>
                    <div className="w-2 h-2 rounded-full bg-emerald-400/50" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* MCP Agents Section */}
          <div className="mb-6">
            <h3 className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-3">MCP Agents</h3>
            <div className="space-y-1">
              {mcpNav.map(item => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate?.(item.id)}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-white/60 hover:text-white hover:bg-white/5 transition-all"
                  >
                    <Icon className="w-4 h-4" />
                    <span className="flex-1 text-left">{item.label}</span>
                    <div className="w-2 h-2 rounded-full bg-emerald-400/50" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Settings Section */}
          <div>
            <h3 className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-3">Settings</h3>
            <div className="space-y-1">
              {settingsNav.map(item => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate?.(item.id)}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-white/60 hover:text-white hover:bg-white/5 transition-all"
                  >
                    <Icon className="w-4 h-4" />
                    <span className="flex-1 text-left">{item.label}</span>
                    <div className="w-2 h-2 rounded-full bg-emerald-400/50" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Main Graph Area */}
      <div className="flex-1 relative">
        {/* Header */}
        <div className="absolute top-4 left-4 z-20">
          <h2 className="text-xl font-semibold text-white">{config.title}</h2>
          <p className="text-sm text-white/60 mt-1">{config.description}</p>
        </div>

        {/* Controls */}
        <div className="absolute top-4 right-4 z-20 flex gap-2">
          {/* Deal Selector */}
          {section !== 'enterprise' && section !== 'demo-mode' && (
            <div className="flex gap-1 p-1 bg-white/5 backdrop-blur-xl rounded-xl border border-white/10">
              {allDeals.map(deal => (
                <button
                  key={deal.code}
                  onClick={() => setActiveDeal(deal.code.toLowerCase())}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    activeDeal === deal.code.toLowerCase()
                      ? 'bg-white text-black'
                      : 'text-white/60 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {deal.code}
                </button>
              ))}
            </div>
          )}

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
            <input
              type="text"
              placeholder="Search nodes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-4 py-2 bg-white/5 backdrop-blur-xl border border-white/10 rounded-xl text-sm text-white placeholder-white/40 focus:outline-none focus:border-white/30 w-48"
            />
          </div>

          {/* Zoom Controls */}
          <div className="flex gap-1 p-1 bg-white/5 backdrop-blur-xl rounded-xl border border-white/10">
            <button 
              onClick={() => setZoom(z => Math.min(z + 0.2, 2))}
              className="p-2 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button 
              onClick={() => setZoom(z => Math.max(z - 0.2, 0.5))}
              className="p-2 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button 
              onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }}
              className="p-2 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>

          {/* Newton AI Toggle */}
          <button
            onClick={() => setShowInsights(!showInsights)}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-all ${
              showInsights
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                : 'bg-white/5 text-white/60 border border-white/10 hover:text-white'
            }`}
          >
            <Brain className="w-4 h-4" />
            Newton AI
          </button>
        </div>

        {/* Type Filters */}
        <div className="absolute bottom-4 left-4 z-20 flex flex-wrap gap-2">
          {config.entityTypes.map(type => (
            <button
              key={type}
              onClick={() => setActiveFilter(activeFilter === type ? null : type)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeFilter === type
                  ? 'bg-white text-black'
                  : 'bg-white/5 text-white/60 border border-white/10 hover:text-white hover:bg-white/10'
              }`}
            >
              <div 
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: config.colors[type] || '#6b7280' }}
              />
              {type}
            </button>
          ))}
        </div>

        {/* Stats */}
        <div className="absolute bottom-4 right-4 z-20 flex gap-4 text-white/60 text-xs">
          <span>Nodes: <span className="text-white font-mono">{filteredNodes.length}</span></span>
          <span>Edges: <span className="text-white font-mono">{edges.length}</span></span>
        </div>

        {/* SVG Graph */}
        <svg
          ref={svgRef}
          className="w-full h-full cursor-grab active:cursor-grabbing"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
            {renderEdges()}
            {renderNodes()}
          </g>
        </svg>
      </div>

      {/* Right Panel - Newton Insights */}
      <AnimatePresence>
        {showInsights && (
          <motion.div
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 300, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            className="border-l border-white/10 bg-black/20 backdrop-blur-xl overflow-hidden"
          >
            <div className="p-4 h-full overflow-auto">
              {/* Selected Node Details */}
              {selectedNode && (
                <div className="mb-6">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-semibold text-white">Selected Node</h3>
                    <button
                      onClick={() => setSelectedNode(null)}
                      className="text-white/40 hover:text-white text-lg"
                    >
                      ×
                    </button>
                  </div>
                  <div className="p-4 bg-white/5 rounded-xl border border-white/10">
                    <div className="flex items-center gap-3 mb-3">
                      <div 
                        className="w-10 h-10 rounded-xl flex items-center justify-center"
                        style={{ backgroundColor: `${config.colors[selectedNode.type]}30` }}
                      >
                        {React.createElement(config.icons[selectedNode.type] || CircleDot, {
                          className: 'w-5 h-5',
                          style: { color: config.colors[selectedNode.type] }
                        })}
                      </div>
                      <div>
                        <p className="text-white font-medium">{selectedNode.name}</p>
                        <p className="text-white/60 text-xs">{selectedNode.type}</p>
                      </div>
                    </div>
                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-white/60">Status</span>
                        <span className="text-white capitalize">{selectedNode.status || 'N/A'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-white/60">Connections</span>
                        <span className="text-white">{selectedNode.connections.length}</span>
                      </div>
                      {selectedNode.value && (
                        <div className="flex justify-between">
                          <span className="text-white/60">Value</span>
                          <span className="text-white">${(selectedNode.value / 1000000).toFixed(1)}M</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Newton Insights */}
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-3">
                  <Brain className="w-4 h-4 text-emerald-400" />
                  <h3 className="text-sm font-semibold text-white">Newton Insights</h3>
                </div>
                <div className="space-y-3">
                  {insights.map(insight => (
                    <motion.div
                      key={insight.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`p-3 rounded-xl border ${
                        insight.type === 'risk' 
                          ? 'bg-red-500/10 border-red-500/20' 
                          : insight.type === 'opportunity'
                          ? 'bg-green-500/10 border-green-500/20'
                          : insight.type === 'action'
                          ? 'bg-orange-500/10 border-orange-500/20'
                          : 'bg-blue-500/10 border-blue-500/20'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        <Lightbulb className={`w-4 h-4 mt-0.5 ${
                          insight.type === 'risk' ? 'text-red-400' :
                          insight.type === 'opportunity' ? 'text-green-400' :
                          insight.type === 'action' ? 'text-orange-400' :
                          'text-blue-400'
                        }`} />
                        <div>
                          <p className="text-white text-sm font-medium">{insight.title}</p>
                          <p className="text-white/60 text-xs mt-1">{insight.description}</p>
                          <div className="flex items-center gap-2 mt-2">
                            <span className="text-xs text-white/40">
                              {(insight.confidence * 100).toFixed(0)}% confidence
                            </span>
                            <span className={`text-xs px-2 py-0.5 rounded-full ${
                              insight.priority === 'high' ? 'bg-red-500/20 text-red-400' :
                              insight.priority === 'medium' ? 'bg-yellow-500/20 text-yellow-400' :
                              'bg-green-500/20 text-green-400'
                            }`}>
                              {insight.priority}
                            </span>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>

              {/* Quick Actions */}
              <div>
                <h3 className="text-sm font-semibold text-white mb-3">Quick Actions</h3>
                <div className="space-y-2">
                  <button 
                    onClick={() => onNavigate?.('deal-ontology')}
                    className="w-full flex items-center justify-between px-3 py-2.5 bg-white/5 border border-white/10 rounded-xl text-xs text-white/60 hover:text-white hover:bg-white/10 transition-colors"
                  >
                    <span>View Full Ontology</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button className="w-full flex items-center justify-between px-3 py-2.5 bg-white/5 border border-white/10 rounded-xl text-xs text-white/60 hover:text-white hover:bg-white/10 transition-colors">
                    <span>Export Graph</span>
                    <Download className="w-4 h-4" />
                  </button>
                  <button className="w-full flex items-center justify-between px-3 py-2.5 bg-white/5 border border-white/10 rounded-xl text-xs text-white/60 hover:text-white hover:bg-white/10 transition-colors">
                    <span>Run Analysis</span>
                    <Zap className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AdvancedToolsGlassOntology;
