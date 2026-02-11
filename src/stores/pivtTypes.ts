/**
 * PIVT Store Types
 * 
 * Shared type definitions for the PIVT store and demo data.
 * Separated to avoid circular dependencies.
 */

// View and Navigation Types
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

// Entity Types
export interface Entity {
  id: string;
  type: 'deal' | 'stakeholder' | 'document' | 'payment' | 'waterfall' | 'escrow';
  data: Record<string, unknown>;
}

// Deal Types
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

// Stakeholder Types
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

// Document Types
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

// Payment Types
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

// Waterfall Types
export interface WaterfallTier {
  id: string;
  name: string;
  order: number;
  amount: number;
  percentage: number;
  status: 'pending' | 'ready' | 'disbursed' | 'blocked';
  recipients: number;
  dealId: string;
  description?: string;
}

// Approval Types
export interface PendingApproval {
  id: string;
  type: 'payment' | 'document' | 'kyc' | 'wire';
  title: string;
  description: string;
  amount?: number;
  requestedBy: string;
  requestedAt: string;
  urgency: 'low' | 'medium' | 'high' | 'critical';
  dealId: string;
  entityId?: string;
}

// Notification Types
export interface Notification {
  id: string;
  type: 'info' | 'warning' | 'error' | 'success';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  dealId?: string;
  actionUrl?: string;
}

// Message Types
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

// Timeline Types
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

// Escrow Types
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

// Activity Types
export interface Activity {
  id: string;
  type: 'deal' | 'document' | 'payment' | 'kyc' | 'approval' | 'system';
  title: string;
  description: string;
  timestamp: string;
  dealId?: string;
  entityId?: string;
  user?: string;
}
