/**
 * PIVT Unified Store
 * 
 * Single source of truth for Cover Mode and Glass Mode.
 * Both modes read/write from this store, ensuring instant sync.
 * 
 * Key features:
 * - Unified deal, stakeholder, document state
 * - Selected entity tracking across modes
 * - Mode state with context preservation
 * - Action state for SlideToConfirm and approvals
 * - Full interactivity with drill-down support
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

// Import enhanced demo data
import {
  enhancedDeals,
  enhancedStakeholders,
  enhancedDocuments,
  enhancedPayments,
  enhancedWaterfallTiers,
  enhancedPendingApprovals,
  enhancedNotifications,
  enhancedMessages,
  enhancedTimeline,
  enhancedEscrowAccounts,
} from './enhancedDemoData';

// Types
export type ViewMode = 'cover' | 'glass';

export type ActiveSection = 
  | 'command' 
  | 'deals' 
  | 'waterfall' 
  | 'stakeholders' 
  | 'documents' 
  | 'escrow'
  | 'approvals'
  | 'payments'
  | 'payment-history'
  | 'notifications'
  | 'messages'
  | 'timeline'
  | 'reports'
  | 'audit'
  | 'team'
  | 'integrations'
  | 'autonomy'
  | 'workspace'
  | 'enterprise'
  | 'ingest'
  | 'cap-table'
  | 'waterfall-calc'
  | 'deal-ontology'
  | 'demo-mode'
  | 'payments-mgmt'
  | 'recipient'
  | 'lp-portal'
  | 'trial'
  | 'kyc-onboarding'
  | 'collect'
  | 'mcp-integrations'
  | 'glass-cockpit';

export type EntityType = 'deal' | 'stakeholder' | 'document' | 'payment' | 'escrow' | 'approval' | 'waterfall-tier' | 'notification' | 'message';

export interface Entity {
  id: string;
  type: EntityType;
  name: string;
  data?: Record<string, unknown>;
}

export interface Deal {
  id: string;
  name: string;
  codeName: string;
  consideration: number;
  status: 'drafting' | 'diligence' | 'closing' | 'completed' | 'terminated';
  closingDate?: string;
  stakeholderCount: number;
  documentCount: number;
  readyPercentage: number;
  buyer?: string;
  seller?: string;
  escrowAgent?: string;
  description?: string;
}

export interface Stakeholder {
  id: string;
  name: string;
  type: 'buyer' | 'seller' | 'shareholder' | 'advisor' | 'escrow_agent' | 'founder' | 'investor' | 'counsel' | 'lender' | 'agent';
  amount: number;
  status: 'verified' | 'pending' | 'blocked';
  email: string;
  phone?: string;
  kycComplete: boolean;
  bankConnected: boolean;
  missing?: string[];
  dealId: string;
  role?: string;
  company?: string;
  address?: string;
  bankName?: string;
  accountLast4?: string;
}

export interface Document {
  id: string;
  name: string;
  type: 'agreement' | 'kyc' | 'wire' | 'tax' | 'cap_table' | 'escrow' | 'other';
  status: 'verified' | 'pending' | 'missing' | 'rejected';
  uploadedAt?: string;
  stakeholderId?: string;
  dealId: string;
  size?: string;
  confidence?: number;
  extractedData?: Record<string, unknown>;
}

export interface Payment {
  id: string;
  recipientId: string;
  recipientName: string;
  amount: number;
  status: 'pending' | 'approved' | 'processing' | 'completed' | 'failed' | 'kyc_pending';
  tier: number;
  tierName?: string;
  approvedAt?: string;
  approvedBy?: string;
  dealId: string;
  bankName?: string;
  accountLast4?: string;
  wireRef?: string;
  scheduledDate?: string;
}

export interface WaterfallTier {
  id: string;
  name: string;
  order: number;
  amount: number;
  percentage: number;
  status: 'ready' | 'pending' | 'blocked' | 'disbursed';
  recipients: number;
  dealId: string;
  description?: string;
}

export interface PendingApproval {
  id: string;
  type: 'payment' | 'document' | 'kyc' | 'wire';
  title: string;
  description: string;
  entityId?: string;
  amount?: number;
  requestedAt: string;
  requestedBy: string;
  urgency: 'low' | 'medium' | 'high' | 'critical';
  dealId: string;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'success' | 'error';
  read: boolean;
  timestamp: string;
  actionUrl?: string;
  dealId?: string;
}

export interface Message {
  id: string;
  from: string;
  fromEmail: string;
  subject: string;
  preview: string;
  content: string;
  read: boolean;
  timestamp: string;
  dealId?: string;
  attachments?: string[];
}

export interface TimelineEvent {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  type: 'milestone' | 'document' | 'payment' | 'kyc' | 'approval' | 'system';
  status: 'completed' | 'pending' | 'upcoming';
  dealId: string;
  entityId?: string;
}

export interface EscrowAccount {
  id: string;
  name: string;
  bank: string;
  balance: number;
  targetAmount: number;
  status: 'funded' | 'partial' | 'pending';
  dealId: string;
  accountNumber?: string;
  routingNumber?: string;
  transactions: EscrowTransaction[];
}

export interface EscrowTransaction {
  id: string;
  type: 'deposit' | 'withdrawal' | 'fee';
  amount: number;
  description: string;
  timestamp: string;
  status: 'completed' | 'pending';
}

// Store state interface
interface PIVTState {
  // Mode
  mode: ViewMode;
  setMode: (mode: ViewMode) => void;
  toggleMode: () => void;
  
  // Navigation
  activeSection: ActiveSection;
  setActiveSection: (section: ActiveSection) => void;
  
  // Selected deal
  selectedDealId: string;
  setSelectedDealId: (dealId: string) => void;
  
  // Selected entity (for inspector panel)
  selectedEntity: Entity | null;
  setSelectedEntity: (entity: Entity | null) => void;
  selectEntityById: (id: string, type: EntityType) => void;
  clearSelectedEntity: () => void;
  
  // Data
  deals: Deal[];
  stakeholders: Stakeholder[];
  documents: Document[];
  payments: Payment[];
  waterfallTiers: WaterfallTier[];
  pendingApprovals: PendingApproval[];
  notifications: Notification[];
  messages: Message[];
  timeline: TimelineEvent[];
  escrowAccounts: EscrowAccount[];
  
  // Data actions
  setDeals: (deals: Deal[]) => void;
  addDeal: (deal: Deal) => void;
  updateDeal: (dealId: string, updates: Partial<Deal>) => void;
  setStakeholders: (stakeholders: Stakeholder[]) => void;
  addStakeholder: (stakeholder: Stakeholder) => void;
  updateStakeholder: (stakeholderId: string, updates: Partial<Stakeholder>) => void;
  setDocuments: (documents: Document[]) => void;
  addDocument: (document: Document) => void;
  updateDocument: (documentId: string, updates: Partial<Document>) => void;
  setPayments: (payments: Payment[]) => void;
  addPayment: (payment: Payment) => void;
  updatePayment: (paymentId: string, updates: Partial<Payment>) => void;
  setWaterfallTiers: (tiers: WaterfallTier[]) => void;
  setPendingApprovals: (approvals: PendingApproval[]) => void;
  setNotifications: (notifications: Notification[]) => void;
  markNotificationRead: (notificationId: string) => void;
  setMessages: (messages: Message[]) => void;
  markMessageRead: (messageId: string) => void;
  setTimeline: (events: TimelineEvent[]) => void;
  addTimelineEvent: (event: TimelineEvent) => void;
  setEscrowAccounts: (accounts: EscrowAccount[]) => void;
  
  // Payment actions
  approvePayment: (paymentId: string, approvedBy: string) => void;
  processPayment: (paymentId: string) => void;
  completePayment: (paymentId: string, wireRef: string) => void;
  
  // KYC actions
  approveKYC: (stakeholderId: string) => void;
  requestKYCDocuments: (stakeholderId: string, documents: string[]) => void;
  
  // Document actions
  verifyDocument: (documentId: string) => void;
  rejectDocument: (documentId: string, reason: string) => void;
  
  // Inspector panel
  inspectorOpen: boolean;
  setInspectorOpen: (open: boolean) => void;
  toggleInspector: () => void;
  
  // Search
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  
  // Drill-down navigation
  drillDownStack: Array<{ section: ActiveSection; entityId?: string; entityType?: EntityType }>;
  pushDrillDown: (section: ActiveSection, entityId?: string, entityType?: EntityType) => void;
  popDrillDown: () => void;
  clearDrillDown: () => void;
  
  // Activity
  activities: Array<{
    id: string;
    icon: string;
    message: string;
    status: 'active' | 'complete' | 'error';
    timestamp: string;
  }>;
  addActivity: (activity: Omit<PIVTState['activities'][0], 'id' | 'timestamp'>) => void;
  
  // Import data
  importDealData: (data: any) => void;
}

// Comprehensive demo data
const demoDeals: Deal[] = [
  {
    id: 'atlas',
    name: 'Project ATLAS',
    codeName: 'ATLAS',
    consideration: 142500000,
    status: 'closing',
    closingDate: '2025-01-15',
    stakeholderCount: 12,
    documentCount: 47,
    readyPercentage: 77,
    buyer: 'Summit Partners',
    seller: 'CloudMatrix Inc.',
    escrowAgent: 'First Republic Bank',
    description: 'Strategic acquisition of CloudMatrix cloud infrastructure platform',
  },
  {
    id: 'beacon',
    name: 'Project BEACON',
    codeName: 'BEACON',
    consideration: 85000000,
    status: 'diligence',
    closingDate: '2025-02-28',
    stakeholderCount: 8,
    documentCount: 23,
    readyPercentage: 45,
    buyer: 'Horizon Capital',
    seller: 'DataFlow Systems',
    escrowAgent: 'Silicon Valley Bank',
    description: 'Acquisition of enterprise data analytics platform',
  },
  {
    id: 'cipher',
    name: 'Project CIPHER',
    codeName: 'CIPHER',
    consideration: 210000000,
    status: 'drafting',
    stakeholderCount: 15,
    documentCount: 12,
    readyPercentage: 15,
    buyer: 'Apex Ventures',
    seller: 'SecureNet Technologies',
    escrowAgent: 'JPMorgan Chase',
    description: 'Cybersecurity platform consolidation',
  },
];

const demoStakeholders: Stakeholder[] = [
  // ATLAS stakeholders
  {
    id: 'stakeholder-summit',
    name: 'Summit Partners',
    type: 'buyer',
    amount: 142500000,
    status: 'verified',
    email: 'deals@summitpartners.com',
    phone: '+1 (617) 824-1000',
    kycComplete: true,
    bankConnected: true,
    dealId: 'atlas',
    role: 'Lead Buyer',
    company: 'Summit Partners LP',
    address: '222 Berkeley Street, Boston, MA 02116',
    bankName: 'Bank of America',
    accountLast4: '4521',
  },
  {
    id: 'stakeholder-cloudmatrix',
    name: 'CloudMatrix Inc.',
    type: 'seller',
    amount: 0,
    status: 'verified',
    email: 'legal@cloudmatrix.io',
    phone: '+1 (415) 555-0100',
    kycComplete: true,
    bankConnected: true,
    dealId: 'atlas',
    role: 'Seller',
    company: 'CloudMatrix Inc.',
    address: '500 Howard Street, San Francisco, CA 94105',
  },
  {
    id: 'stakeholder-apex',
    name: 'Apex Capital',
    type: 'shareholder',
    amount: 52000000,
    status: 'verified',
    email: 'legal@apex.com',
    phone: '+1 (212) 555-0200',
    kycComplete: true,
    bankConnected: true,
    dealId: 'atlas',
    role: 'Series B Investor',
    company: 'Apex Capital Management',
    bankName: 'Goldman Sachs',
    accountLast4: '8834',
  },
  {
    id: 'stakeholder-meridian',
    name: 'Meridian Partners',
    type: 'shareholder',
    amount: 38000000,
    status: 'verified',
    email: 'ops@meridian.com',
    phone: '+1 (650) 555-0300',
    kycComplete: true,
    bankConnected: true,
    dealId: 'atlas',
    role: 'Series A Investor',
    company: 'Meridian Partners LLC',
    bankName: 'Morgan Stanley',
    accountLast4: '2291',
  },
  {
    id: 'stakeholder-thornwood',
    name: 'Thornwood Holdings',
    type: 'shareholder',
    amount: 28500000,
    status: 'pending',
    email: 'finance@thornwood.com',
    phone: '+1 (312) 555-0400',
    kycComplete: false,
    bankConnected: true,
    missing: ['OFAC Certification', 'Wire Instructions'],
    dealId: 'atlas',
    role: 'Seed Investor',
    company: 'Thornwood Holdings Inc.',
    bankName: 'Northern Trust',
    accountLast4: '6672',
  },
  {
    id: 'stakeholder-acme',
    name: 'Acme Ventures',
    type: 'shareholder',
    amount: 24000000,
    status: 'blocked',
    email: 'admin@acme.vc',
    phone: '+1 (408) 555-0500',
    kycComplete: false,
    bankConnected: false,
    missing: ['W-9 Form', 'OFAC Certification', 'Wire Instructions', 'Bank Account'],
    dealId: 'atlas',
    role: 'Angel Investor',
    company: 'Acme Ventures LLC',
  },
  {
    id: 'stakeholder-chen',
    name: 'Sarah Chen',
    type: 'founder',
    amount: 18500000,
    status: 'verified',
    email: 'sarah@cloudmatrix.io',
    phone: '+1 (415) 555-0101',
    kycComplete: true,
    bankConnected: true,
    dealId: 'atlas',
    role: 'CEO & Co-Founder',
    company: 'CloudMatrix Inc.',
    bankName: 'Chase',
    accountLast4: '1145',
  },
  {
    id: 'stakeholder-kumar',
    name: 'Raj Kumar',
    type: 'founder',
    amount: 12500000,
    status: 'verified',
    email: 'raj@cloudmatrix.io',
    phone: '+1 (415) 555-0102',
    kycComplete: true,
    bankConnected: true,
    dealId: 'atlas',
    role: 'CTO & Co-Founder',
    company: 'CloudMatrix Inc.',
    bankName: 'Chase',
    accountLast4: '3378',
  },
  {
    id: 'stakeholder-kirkland',
    name: 'Kirkland & Ellis LLP',
    type: 'counsel',
    amount: 0,
    status: 'verified',
    email: 'ma-team@kirkland.com',
    phone: '+1 (312) 862-2000',
    kycComplete: true,
    bankConnected: false,
    dealId: 'atlas',
    role: 'Buyer Counsel',
    company: 'Kirkland & Ellis LLP',
    address: '300 North LaSalle, Chicago, IL 60654',
  },
  {
    id: 'stakeholder-firstrepublic',
    name: 'First Republic Bank',
    type: 'escrow_agent',
    amount: 0,
    status: 'verified',
    email: 'escrow@firstrepublic.com',
    phone: '+1 (415) 392-1400',
    kycComplete: true,
    bankConnected: true,
    dealId: 'atlas',
    role: 'Escrow Agent',
    company: 'First Republic Bank',
    address: '111 Pine Street, San Francisco, CA 94111',
  },
  // BEACON stakeholders
  {
    id: 'stakeholder-horizon',
    name: 'Horizon Capital',
    type: 'buyer',
    amount: 85000000,
    status: 'verified',
    email: 'deals@horizoncap.com',
    kycComplete: true,
    bankConnected: true,
    dealId: 'beacon',
    role: 'Lead Buyer',
  },
  {
    id: 'stakeholder-dataflow',
    name: 'DataFlow Systems',
    type: 'seller',
    amount: 0,
    status: 'pending',
    email: 'legal@dataflow.com',
    kycComplete: false,
    bankConnected: false,
    missing: ['Corporate Documents'],
    dealId: 'beacon',
    role: 'Seller',
  },
];

const demoDocuments: Document[] = [
  // ATLAS documents
  { id: 'doc-1', name: 'Stock Purchase Agreement', type: 'agreement', status: 'verified', uploadedAt: '2024-12-20', dealId: 'atlas', size: '2.4 MB', confidence: 98 },
  { id: 'doc-2', name: 'Cap Table - Final', type: 'cap_table', status: 'verified', uploadedAt: '2024-12-18', dealId: 'atlas', size: '156 KB', confidence: 99, extractedData: { totalShares: 10000000, shareholders: 14 } },
  { id: 'doc-3', name: 'Wire Instructions - Summit Partners', type: 'wire', status: 'verified', uploadedAt: '2024-12-22', stakeholderId: 'stakeholder-summit', dealId: 'atlas', size: '45 KB', confidence: 97 },
  { id: 'doc-4', name: 'Wire Instructions - Apex Capital', type: 'wire', status: 'verified', uploadedAt: '2024-12-22', stakeholderId: 'stakeholder-apex', dealId: 'atlas', size: '42 KB', confidence: 96 },
  { id: 'doc-5', name: 'W-9 - Thornwood Holdings', type: 'tax', status: 'pending', stakeholderId: 'stakeholder-thornwood', dealId: 'atlas', size: '89 KB' },
  { id: 'doc-6', name: 'KYC Package - Acme Ventures', type: 'kyc', status: 'missing', stakeholderId: 'stakeholder-acme', dealId: 'atlas' },
  { id: 'doc-7', name: 'Escrow Agreement', type: 'escrow', status: 'verified', uploadedAt: '2024-12-19', dealId: 'atlas', size: '1.8 MB', confidence: 99 },
  { id: 'doc-8', name: 'Disclosure Schedules', type: 'agreement', status: 'verified', uploadedAt: '2024-12-21', dealId: 'atlas', size: '4.2 MB', confidence: 94 },
  { id: 'doc-9', name: 'W-9 - Sarah Chen', type: 'tax', status: 'verified', uploadedAt: '2024-12-15', stakeholderId: 'stakeholder-chen', dealId: 'atlas', size: '78 KB', confidence: 100 },
  { id: 'doc-10', name: 'W-9 - Raj Kumar', type: 'tax', status: 'verified', uploadedAt: '2024-12-15', stakeholderId: 'stakeholder-kumar', dealId: 'atlas', size: '76 KB', confidence: 100 },
  // BEACON documents
  { id: 'doc-11', name: 'Letter of Intent', type: 'agreement', status: 'verified', uploadedAt: '2024-12-10', dealId: 'beacon', size: '890 KB', confidence: 95 },
  { id: 'doc-12', name: 'Preliminary Cap Table', type: 'cap_table', status: 'pending', dealId: 'beacon', size: '124 KB' },
];

const demoPayments: Payment[] = [
  // ATLAS payments - Tier 1 (Escrow)
  { id: 'pay-escrow', recipientId: 'stakeholder-firstrepublic', recipientName: 'First Republic Bank (Escrow)', amount: 14250000, status: 'completed', tier: 1, tierName: 'Escrow Holdback', dealId: 'atlas', bankName: 'First Republic', accountLast4: '9901', wireRef: 'ATLAS-ESC-001', scheduledDate: '2025-01-10' },
  // Tier 2 (Secured Debt)
  { id: 'pay-1', recipientId: 'stakeholder-apex', recipientName: 'Apex Capital', amount: 52000000, status: 'approved', tier: 2, tierName: 'Series B Liquidation', approvedAt: '2024-12-28T14:30:00Z', approvedBy: 'John Smith', dealId: 'atlas', bankName: 'Goldman Sachs', accountLast4: '8834', scheduledDate: '2025-01-15' },
  { id: 'pay-2', recipientId: 'stakeholder-meridian', recipientName: 'Meridian Partners', amount: 38000000, status: 'approved', tier: 2, tierName: 'Series A Liquidation', approvedAt: '2024-12-28T14:35:00Z', approvedBy: 'John Smith', dealId: 'atlas', bankName: 'Morgan Stanley', accountLast4: '2291', scheduledDate: '2025-01-15' },
  // Tier 3 (Preferred)
  { id: 'pay-3', recipientId: 'stakeholder-thornwood', recipientName: 'Thornwood Holdings', amount: 28500000, status: 'kyc_pending', tier: 3, tierName: 'Seed Liquidation', dealId: 'atlas', bankName: 'Northern Trust', accountLast4: '6672' },
  { id: 'pay-4', recipientId: 'stakeholder-acme', recipientName: 'Acme Ventures', amount: 24000000, status: 'kyc_pending', tier: 3, tierName: 'Angel Liquidation', dealId: 'atlas' },
  // Tier 4 (Common - Founders)
  { id: 'pay-5', recipientId: 'stakeholder-chen', recipientName: 'Sarah Chen', amount: 18500000, status: 'pending', tier: 4, tierName: 'Common Equity', dealId: 'atlas', bankName: 'Chase', accountLast4: '1145' },
  { id: 'pay-6', recipientId: 'stakeholder-kumar', recipientName: 'Raj Kumar', amount: 12500000, status: 'pending', tier: 4, tierName: 'Common Equity', dealId: 'atlas', bankName: 'Chase', accountLast4: '3378' },
];

const demoWaterfallTiers: WaterfallTier[] = [
  { id: 'tier-1', name: 'Escrow Holdback', order: 1, amount: 14250000, percentage: 10, status: 'ready', recipients: ['stakeholder-firstrepublic'], dealId: 'atlas' },
  { id: 'tier-2', name: 'Series B Liquidation', order: 2, amount: 52000000, percentage: 36.5, status: 'ready', recipients: ['stakeholder-apex'], dealId: 'atlas' },
  { id: 'tier-3', name: 'Series A Liquidation', order: 3, amount: 38000000, percentage: 26.7, status: 'ready', recipients: ['stakeholder-meridian'], dealId: 'atlas' },
  { id: 'tier-4', name: 'Seed Liquidation', order: 4, amount: 28500000, percentage: 20, status: 'pending', recipients: ['stakeholder-thornwood'], dealId: 'atlas' },
  { id: 'tier-5', name: 'Common Equity', order: 5, amount: 31000000, percentage: 21.8, status: 'pending', recipients: ['stakeholder-chen', 'stakeholder-kumar', 'stakeholder-acme'], dealId: 'atlas' },
];

const demoPendingApprovals: PendingApproval[] = [
  { id: 'approval-1', type: 'payment', entityId: 'pay-5', entityName: 'Sarah Chen - $18.5M', amount: 18500000, requestedAt: '2024-12-28T10:00:00Z', requestedBy: 'System', priority: 'high', dealId: 'atlas' },
  { id: 'approval-2', type: 'payment', entityId: 'pay-6', entityName: 'Raj Kumar - $12.5M', amount: 12500000, requestedAt: '2024-12-28T10:00:00Z', requestedBy: 'System', priority: 'high', dealId: 'atlas' },
  { id: 'approval-3', type: 'kyc', entityId: 'stakeholder-thornwood', entityName: 'Thornwood Holdings - KYC Review', requestedAt: '2024-12-27T15:00:00Z', requestedBy: 'Compliance Agent', priority: 'medium', dealId: 'atlas' },
  { id: 'approval-4', type: 'document', entityId: 'doc-5', entityName: 'W-9 - Thornwood Holdings', requestedAt: '2024-12-27T14:00:00Z', requestedBy: 'Tax Agent', priority: 'medium', dealId: 'atlas' },
];

const demoNotifications: Notification[] = [
  { id: 'notif-1', title: 'Payment Approved', message: 'Apex Capital payment of $52M has been approved and scheduled for Jan 15', type: 'success', read: false, timestamp: '2024-12-28T14:30:00Z', dealId: 'atlas', actionUrl: '?section=payments' },
  { id: 'notif-2', title: 'KYC Documents Required', message: 'Acme Ventures is missing required KYC documentation', type: 'warning', read: false, timestamp: '2024-12-28T10:00:00Z', dealId: 'atlas', actionUrl: '?section=stakeholders' },
  { id: 'notif-3', title: 'Escrow Funded', message: 'Escrow account has been fully funded with $14.25M', type: 'success', read: true, timestamp: '2024-12-27T16:00:00Z', dealId: 'atlas', actionUrl: '?section=escrow' },
  { id: 'notif-4', title: 'Document Verified', message: 'Stock Purchase Agreement has been verified by AI', type: 'info', read: true, timestamp: '2024-12-27T12:00:00Z', dealId: 'atlas' },
  { id: 'notif-5', title: 'New Deal Created', message: 'Project CIPHER has been created and is in drafting stage', type: 'info', read: true, timestamp: '2024-12-26T09:00:00Z', dealId: 'cipher' },
];

const demoMessages: Message[] = [
  { id: 'msg-1', from: 'Sarah Chen', fromEmail: 'sarah@cloudmatrix.io', subject: 'Wire Instructions Confirmation', preview: 'Please confirm the wire instructions for my payout...', content: 'Hi Team,\n\nPlease confirm the wire instructions for my payout. I want to make sure everything is correct before the closing date.\n\nBank: Chase\nAccount ending: 1145\nRouting: 021000021\n\nThanks,\nSarah', read: false, timestamp: '2024-12-28T11:30:00Z', dealId: 'atlas' },
  { id: 'msg-2', from: 'Kirkland & Ellis', fromEmail: 'ma-team@kirkland.com', subject: 'Final SPA Review Complete', preview: 'We have completed our final review of the Stock Purchase Agreement...', content: 'Dear Team,\n\nWe have completed our final review of the Stock Purchase Agreement. All comments have been addressed and we are ready to proceed to signing.\n\nPlease let us know if you need any additional documentation.\n\nBest regards,\nKirkland & Ellis M&A Team', read: false, timestamp: '2024-12-28T09:15:00Z', dealId: 'atlas', attachments: ['SPA_Final_Review.pdf'] },
  { id: 'msg-3', from: 'First Republic Bank', fromEmail: 'escrow@firstrepublic.com', subject: 'Escrow Account Statement', preview: 'Attached is your monthly escrow account statement...', content: 'Dear PIVT Team,\n\nAttached is your monthly escrow account statement for Project ATLAS.\n\nCurrent Balance: $14,250,000.00\nStatus: Fully Funded\n\nPlease contact us if you have any questions.\n\nFirst Republic Bank Escrow Services', read: true, timestamp: '2024-12-27T14:00:00Z', dealId: 'atlas', attachments: ['Escrow_Statement_Dec2024.pdf'] },
];

const demoTimeline: TimelineEvent[] = [
  { id: 'event-1', title: 'Deal Created', description: 'Project ATLAS initiated', timestamp: '2024-11-15T09:00:00Z', type: 'milestone', status: 'completed', dealId: 'atlas' },
  { id: 'event-2', title: 'LOI Signed', description: 'Letter of Intent executed by all parties', timestamp: '2024-11-20T14:00:00Z', type: 'document', status: 'completed', dealId: 'atlas', entityId: 'doc-loi' },
  { id: 'event-3', title: 'Due Diligence Started', description: 'Comprehensive due diligence process initiated', timestamp: '2024-11-25T10:00:00Z', type: 'milestone', status: 'completed', dealId: 'atlas' },
  { id: 'event-4', title: 'Cap Table Verified', description: 'AI-verified cap table with 99% confidence', timestamp: '2024-12-18T11:00:00Z', type: 'document', status: 'completed', dealId: 'atlas', entityId: 'doc-2' },
  { id: 'event-5', title: 'SPA Executed', description: 'Stock Purchase Agreement signed by all parties', timestamp: '2024-12-20T16:00:00Z', type: 'document', status: 'completed', dealId: 'atlas', entityId: 'doc-1' },
  { id: 'event-6', title: 'Escrow Funded', description: 'Escrow account funded with $14.25M', timestamp: '2024-12-27T16:00:00Z', type: 'payment', status: 'completed', dealId: 'atlas', entityId: 'pay-escrow' },
  { id: 'event-7', title: 'Series B Payment Approved', description: 'Apex Capital payment approved for $52M', timestamp: '2024-12-28T14:30:00Z', type: 'approval', status: 'completed', dealId: 'atlas', entityId: 'pay-1' },
  { id: 'event-8', title: 'Closing Date', description: 'Scheduled closing and fund disbursement', timestamp: '2025-01-15T10:00:00Z', type: 'milestone', status: 'upcoming', dealId: 'atlas' },
];

const demoEscrowAccounts: EscrowAccount[] = [
  {
    id: 'escrow-atlas',
    name: 'Project ATLAS Escrow',
    bank: 'First Republic Bank',
    balance: 14250000,
    targetAmount: 14250000,
    status: 'funded',
    dealId: 'atlas',
    accountNumber: '****9901',
    routingNumber: '321081669',
    transactions: [
      { id: 'tx-1', type: 'deposit', amount: 14250000, description: 'Initial escrow funding from Summit Partners', timestamp: '2024-12-27T16:00:00Z', status: 'completed' },
      { id: 'tx-2', type: 'fee', amount: -2500, description: 'Monthly escrow maintenance fee', timestamp: '2024-12-28T00:00:00Z', status: 'completed' },
    ],
  },
  {
    id: 'escrow-beacon',
    name: 'Project BEACON Escrow',
    bank: 'Silicon Valley Bank',
    balance: 0,
    targetAmount: 8500000,
    status: 'pending',
    dealId: 'beacon',
    transactions: [],
  },
];

// Create the store
export const usePIVTStore = create<PIVTState>()(
  persist(
    (set, get) => ({
      // Mode
      mode: 'cover',
      setMode: (mode) => set({ mode }),
      toggleMode: () => set((state) => ({ mode: state.mode === 'cover' ? 'glass' : 'cover' })),
      
      // Navigation
      activeSection: 'command',
      setActiveSection: (section) => set({ activeSection: section }),
      
      // Selected deal
      selectedDealId: 'atlas',
      setSelectedDealId: (dealId) => set({ selectedDealId: dealId }),
      
      // Selected entity
      selectedEntity: null,
      setSelectedEntity: (entity) => set({ selectedEntity: entity, inspectorOpen: entity !== null }),
      selectEntityById: (id, type) => {
        const state = get();
        let entity: Entity | null = null;
        
        switch (type) {
          case 'deal':
            const deal = state.deals.find(d => d.id === id);
            if (deal) entity = { id, type, name: deal.name, data: deal };
            break;
          case 'stakeholder':
            const stakeholder = state.stakeholders.find(s => s.id === id);
            if (stakeholder) entity = { id, type, name: stakeholder.name, data: stakeholder };
            break;
          case 'document':
            const doc = state.documents.find(d => d.id === id);
            if (doc) entity = { id, type, name: doc.name, data: doc };
            break;
          case 'payment':
            const payment = state.payments.find(p => p.id === id);
            if (payment) entity = { id, type, name: payment.recipientName, data: payment };
            break;
          case 'waterfall-tier':
            const tier = state.waterfallTiers.find(t => t.id === id);
            if (tier) entity = { id, type, name: tier.name, data: tier };
            break;
          case 'notification':
            const notif = state.notifications.find(n => n.id === id);
            if (notif) entity = { id, type, name: notif.title, data: notif };
            break;
          case 'message':
            const msg = state.messages.find(m => m.id === id);
            if (msg) entity = { id, type, name: msg.subject, data: msg };
            break;
        }
        
        if (entity) {
          set({ selectedEntity: entity, inspectorOpen: true });
        }
      },
      clearSelectedEntity: () => set({ selectedEntity: null, inspectorOpen: false }),
      
      // Data - Using enhanced demo data from real-world deal structures
      deals: enhancedDeals,
      stakeholders: enhancedStakeholders,
      documents: enhancedDocuments,
      payments: enhancedPayments,
      waterfallTiers: enhancedWaterfallTiers,
      pendingApprovals: enhancedPendingApprovals,
      notifications: enhancedNotifications,
      messages: enhancedMessages,
      timeline: enhancedTimeline,
      escrowAccounts: enhancedEscrowAccounts,
      
      // Data actions
      setDeals: (deals) => set({ deals }),
      addDeal: (deal) => set((state) => ({ deals: [...state.deals, deal] })),
      updateDeal: (dealId, updates) => set((state) => ({
        deals: state.deals.map(d => d.id === dealId ? { ...d, ...updates } : d)
      })),
      setStakeholders: (stakeholders) => set({ stakeholders }),
      addStakeholder: (stakeholder) => set((state) => ({ stakeholders: [...state.stakeholders, stakeholder] })),
      updateStakeholder: (stakeholderId, updates) => set((state) => ({
        stakeholders: state.stakeholders.map(s => s.id === stakeholderId ? { ...s, ...updates } : s)
      })),
      setDocuments: (documents) => set({ documents }),
      addDocument: (document) => set((state) => ({ documents: [...state.documents, document] })),
      updateDocument: (documentId, updates) => set((state) => ({
        documents: state.documents.map(d => d.id === documentId ? { ...d, ...updates } : d)
      })),
      setPayments: (payments) => set({ payments }),
      addPayment: (payment) => set((state) => ({ payments: [...state.payments, payment] })),
      updatePayment: (paymentId, updates) => set((state) => ({
        payments: state.payments.map(p => p.id === paymentId ? { ...p, ...updates } : p)
      })),
      setWaterfallTiers: (tiers) => set({ waterfallTiers: tiers }),
      setPendingApprovals: (approvals) => set({ pendingApprovals: approvals }),
      setNotifications: (notifications) => set({ notifications }),
      markNotificationRead: (notificationId) => set((state) => ({
        notifications: state.notifications.map(n => n.id === notificationId ? { ...n, read: true } : n)
      })),
      setMessages: (messages) => set({ messages }),
      markMessageRead: (messageId) => set((state) => ({
        messages: state.messages.map(m => m.id === messageId ? { ...m, read: true } : m)
      })),
      setTimeline: (events) => set({ timeline: events }),
      addTimelineEvent: (event) => set((state) => ({ timeline: [event, ...state.timeline] })),
      setEscrowAccounts: (accounts) => set({ escrowAccounts: accounts }),
      
      // Payment actions
      approvePayment: (paymentId, approvedBy) => {
        set((state) => ({
          payments: state.payments.map(p => 
            p.id === paymentId 
              ? { ...p, status: 'approved', approvedAt: new Date().toISOString(), approvedBy }
              : p
          ),
          pendingApprovals: state.pendingApprovals.filter(a => a.entityId !== paymentId),
        }));
        
        const payment = get().payments.find(p => p.id === paymentId);
        if (payment) {
          get().addActivity({
            icon: '✅',
            message: `Payment approved: ${payment.recipientName} - $${(payment.amount / 1000000).toFixed(1)}M`,
            status: 'complete',
          });
          get().addTimelineEvent({
            id: `event-${Date.now()}`,
            title: 'Payment Approved',
            description: `${payment.recipientName} payment of $${(payment.amount / 1000000).toFixed(1)}M approved by ${approvedBy}`,
            timestamp: new Date().toISOString(),
            type: 'approval',
            status: 'completed',
            dealId: payment.dealId,
            entityId: paymentId,
          });
        }
      },
      processPayment: (paymentId) => {
        set((state) => ({
          payments: state.payments.map(p => 
            p.id === paymentId ? { ...p, status: 'processing' } : p
          ),
        }));
        get().addActivity({
          icon: '🔄',
          message: `Processing payment: ${get().payments.find(p => p.id === paymentId)?.recipientName}`,
          status: 'active',
        });
      },
      completePayment: (paymentId, wireRef) => {
        set((state) => ({
          payments: state.payments.map(p => 
            p.id === paymentId ? { ...p, status: 'completed', wireRef } : p
          ),
        }));
        const payment = get().payments.find(p => p.id === paymentId);
        if (payment) {
          get().addActivity({
            icon: '💸',
            message: `Payment completed: ${payment.recipientName} - Wire Ref: ${wireRef}`,
            status: 'complete',
          });
        }
      },
      
      // KYC actions
      approveKYC: (stakeholderId) => {
        set((state) => ({
          stakeholders: state.stakeholders.map(s => 
            s.id === stakeholderId ? { ...s, kycComplete: true, status: 'verified', missing: [] } : s
          ),
          pendingApprovals: state.pendingApprovals.filter(a => a.entityId !== stakeholderId),
          payments: state.payments.map(p => 
            p.recipientId === stakeholderId && p.status === 'kyc_pending' 
              ? { ...p, status: 'pending' } 
              : p
          ),
        }));
        const stakeholder = get().stakeholders.find(s => s.id === stakeholderId);
        if (stakeholder) {
          get().addActivity({
            icon: '✓',
            message: `KYC approved: ${stakeholder.name}`,
            status: 'complete',
          });
        }
      },
      requestKYCDocuments: (stakeholderId, documents) => {
        set((state) => ({
          stakeholders: state.stakeholders.map(s => 
            s.id === stakeholderId ? { ...s, missing: documents } : s
          ),
        }));
        get().addActivity({
          icon: '📋',
          message: `KYC documents requested from ${get().stakeholders.find(s => s.id === stakeholderId)?.name}`,
          status: 'active',
        });
      },
      
      // Document actions
      verifyDocument: (documentId) => {
        set((state) => ({
          documents: state.documents.map(d => 
            d.id === documentId ? { ...d, status: 'verified' } : d
          ),
          pendingApprovals: state.pendingApprovals.filter(a => a.entityId !== documentId),
        }));
        const doc = get().documents.find(d => d.id === documentId);
        if (doc) {
          get().addActivity({
            icon: '📄',
            message: `Document verified: ${doc.name}`,
            status: 'complete',
          });
        }
      },
      rejectDocument: (documentId, reason) => {
        set((state) => ({
          documents: state.documents.map(d => 
            d.id === documentId ? { ...d, status: 'rejected' } : d
          ),
          pendingApprovals: state.pendingApprovals.filter(a => a.entityId !== documentId),
        }));
        get().addActivity({
          icon: '❌',
          message: `Document rejected: ${get().documents.find(d => d.id === documentId)?.name} - ${reason}`,
          status: 'error',
        });
      },
      
      // Inspector panel
      inspectorOpen: false,
      setInspectorOpen: (open) => set({ inspectorOpen: open }),
      toggleInspector: () => set((state) => ({ inspectorOpen: !state.inspectorOpen })),
      
      // Search
      searchOpen: false,
      setSearchOpen: (open) => set({ searchOpen: open }),
      searchQuery: '',
      setSearchQuery: (query) => set({ searchQuery: query }),
      
      // Drill-down navigation
      drillDownStack: [],
      pushDrillDown: (section, entityId, entityType) => set((state) => ({
        drillDownStack: [...state.drillDownStack, { section: state.activeSection, entityId, entityType }],
        activeSection: section,
      })),
      popDrillDown: () => {
        const state = get();
        if (state.drillDownStack.length > 0) {
          const previous = state.drillDownStack[state.drillDownStack.length - 1];
          set({
            drillDownStack: state.drillDownStack.slice(0, -1),
            activeSection: previous.section,
          });
        }
      },
      clearDrillDown: () => set({ drillDownStack: [] }),
      
      // Activity
      activities: [
        { id: '1', icon: '🛡️', message: 'Compliance Agent: Monitoring 3 deals...', status: 'active', timestamp: new Date().toISOString() },
        { id: '2', icon: '📊', message: 'Ledger Agent: Reconciled daily position', status: 'complete', timestamp: new Date().toISOString() },
        { id: '3', icon: '🔍', message: 'KYC Agent: Verified 2 stakeholders', status: 'complete', timestamp: new Date(Date.now() - 3600000).toISOString() },
      ],
      addActivity: (activity) => set((state) => ({
        activities: [
          { ...activity, id: `activity-${Date.now()}`, timestamp: new Date().toISOString() },
          ...state.activities.slice(0, 19),
        ],
      })),
      
      // Import data
      importDealData: (data) => {
        if (data.deal) {
          get().addDeal(data.deal);
        }
        if (data.stakeholders) {
          set((state) => ({ stakeholders: [...state.stakeholders, ...data.stakeholders] }));
        }
        if (data.documents) {
          set((state) => ({ documents: [...state.documents, ...data.documents] }));
        }
        if (data.payments) {
          set((state) => ({ payments: [...state.payments, ...data.payments] }));
        }
        if (data.waterfallTiers) {
          set((state) => ({ waterfallTiers: [...state.waterfallTiers, ...data.waterfallTiers] }));
        }
        get().addActivity({
          icon: '📥',
          message: `Imported deal data: ${data.deal?.name || 'New Deal'}`,
          status: 'complete',
        });
      },
    }),
    {
      name: 'pivt-store',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        mode: state.mode,
        selectedDealId: state.selectedDealId,
      }),
    }
  )
);

// Selectors for common patterns
export const useSelectedDeal = () => {
  const { deals, selectedDealId } = usePIVTStore();
  return deals.find(d => d.id === selectedDealId) || deals[0];
};

export const useSelectedEntity = () => usePIVTStore((state) => state.selectedEntity);

export const useMode = () => usePIVTStore((state) => state.mode);

export const useActiveSection = () => usePIVTStore((state) => state.activeSection);

export const usePendingPayments = () => {
  const payments = usePIVTStore((state) => state.payments);
  return payments.filter(p => p.status === 'pending' || p.status === 'kyc_pending');
};

export const useApprovedPayments = () => {
  const payments = usePIVTStore((state) => state.payments);
  return payments.filter(p => p.status === 'approved' || p.status === 'processing' || p.status === 'completed');
};

export const useStakeholdersByStatus = (status: Stakeholder['status']) => {
  const stakeholders = usePIVTStore((state) => state.stakeholders);
  return stakeholders.filter(s => s.status === status);
};

export const useStakeholdersByDeal = (dealId: string) => {
  const stakeholders = usePIVTStore((state) => state.stakeholders);
  return stakeholders.filter(s => s.dealId === dealId);
};

export const useDocumentsByDeal = (dealId: string) => {
  const documents = usePIVTStore((state) => state.documents);
  return documents.filter(d => d.dealId === dealId);
};

export const usePaymentsByDeal = (dealId: string) => {
  const payments = usePIVTStore((state) => state.payments);
  return payments.filter(p => p.dealId === dealId);
};

export const useTimelineByDeal = (dealId: string) => {
  const timeline = usePIVTStore((state) => state.timeline);
  return timeline.filter(e => e.dealId === dealId).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
};

export const useUnreadNotifications = () => {
  const notifications = usePIVTStore((state) => state.notifications);
  return notifications.filter(n => !n.read);
};

export const useUnreadMessages = () => {
  const messages = usePIVTStore((state) => state.messages);
  return messages.filter(m => !m.read);
};

export const useEscrowByDeal = (dealId: string) => {
  const escrowAccounts = usePIVTStore((state) => state.escrowAccounts);
  return escrowAccounts.find(e => e.dealId === dealId);
};
