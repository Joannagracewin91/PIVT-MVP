/**
 * Enhanced Demo Data for PIVT Store
 * 
 * This file provides comprehensive mock deal data based on real upper middle market
 * transactions. It replaces the minimal hardcoded demo data with realistic structures.
 */

import { 
  ALL_STORE_DEALS, 
  ALL_STORE_STAKEHOLDERS, 
  ALL_STORE_DOCUMENTS, 
  ALL_STORE_WATERFALL_TIERS,
  ALL_STORE_PAYMENTS,
  STORE_DATA_SUMMARY,
} from '../lib/demo/sampleData/storeAdapter';

import { PROJECT_ATLAS } from '../lib/demo/sampleData/realWorldDeals';
import { PROJECT_BEACON } from '../lib/demo/sampleData/beaconDeal';
import { PROJECT_CIPHER } from '../lib/demo/sampleData/cipherDeal';

// Re-export the raw enhanced deals for components that need full detail
export { PROJECT_ATLAS, PROJECT_BEACON, PROJECT_CIPHER };

// Import types from the separate types file (no circular dependency)
import type { 
  Deal, 
  Stakeholder, 
  Document, 
  Payment, 
  WaterfallTier,
  PendingApproval,
  Notification,
  Message,
  TimelineEvent,
  EscrowAccount,
} from './pivtTypes';

// Convert store adapter types to pivtStore types
export const enhancedDeals: Deal[] = ALL_STORE_DEALS.map(d => ({
  id: d.id,
  name: d.name,
  codeName: d.codeName,
  consideration: d.consideration,
  status: d.status,
  closingDate: d.closingDate,
  stakeholderCount: d.stakeholderCount,
  documentCount: d.documentCount,
  readyPercentage: d.readyPercentage,
  buyer: d.buyer,
  seller: d.seller,
  escrowAgent: d.escrowAgent,
  description: d.description,
}));

export const enhancedStakeholders: Stakeholder[] = ALL_STORE_STAKEHOLDERS.map(s => ({
  id: s.id,
  name: s.name,
  type: s.type as Stakeholder['type'],
  amount: s.amount,
  status: s.status,
  email: s.email,
  phone: s.phone,
  kycComplete: s.kycComplete,
  bankConnected: s.bankConnected,
  missing: s.missing,
  dealId: s.dealId,
  role: s.role,
  company: s.company,
  address: s.address,
  bankName: s.bankName,
  accountLast4: s.accountLast4,
}));

export const enhancedDocuments: Document[] = ALL_STORE_DOCUMENTS.map(d => ({
  id: d.id,
  name: d.name,
  type: d.type as Document['type'],
  status: d.status === 'executed' || d.status === 'filed' ? 'verified' : d.status === 'draft' ? 'pending' : d.status as Document['status'],
  uploadedAt: d.uploadedAt,
  stakeholderId: d.stakeholderId,
  dealId: d.dealId,
  size: d.size,
  confidence: d.confidence,
}));

export const enhancedPayments: Payment[] = ALL_STORE_PAYMENTS.map(p => ({
  id: p.id,
  recipientId: p.recipientId,
  recipientName: p.recipientName,
  amount: p.amount,
  status: p.status,
  tier: p.tier,
  tierName: p.tierName,
  approvedAt: p.approvedAt,
  approvedBy: p.approvedBy,
  dealId: p.dealId,
  bankName: p.bankName,
  accountLast4: p.accountLast4,
  wireRef: p.wireRef,
  scheduledDate: p.scheduledDate,
}));

export const enhancedWaterfallTiers: WaterfallTier[] = ALL_STORE_WATERFALL_TIERS.map(w => ({
  id: w.id,
  name: w.name,
  order: w.order,
  amount: w.amount,
  percentage: w.percentage,
  status: w.status,
  recipients: w.recipients,
  dealId: w.dealId,
  description: w.description,
}));

// Enhanced pending approvals based on real deal data
export const enhancedPendingApprovals: PendingApproval[] = [
  {
    id: 'approval-atlas-001',
    type: 'payment',
    title: 'Escrow Release Authorization',
    description: 'Authorize release of $14.25M escrow holdback for Project ATLAS closing',
    amount: 14250000,
    requestedBy: 'Kirkland & Ellis LLP',
    requestedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    urgency: 'high',
    dealId: 'atlas',
    entityId: 'payment-atlas-escrow',
  },
  {
    id: 'approval-atlas-002',
    type: 'wire',
    title: 'Wire Transfer Approval',
    description: 'Approve wire transfer of $85.5M to Summit Growth Partners IV, L.P.',
    amount: 85500000,
    requestedBy: 'Wilmington Trust',
    requestedAt: new Date(Date.now() - 86400000).toISOString(),
    urgency: 'critical',
    dealId: 'atlas',
    entityId: 'wire-atlas-001',
  },
  {
    id: 'approval-beacon-001',
    type: 'document',
    title: 'Credit Agreement Amendment',
    description: 'Review and approve Amendment No. 1 to Credit Agreement for Project BEACON',
    requestedBy: 'Simpson Thacher & Bartlett LLP',
    requestedAt: new Date(Date.now() - 86400000 * 3).toISOString(),
    urgency: 'medium',
    dealId: 'beacon',
    entityId: 'doc-beacon-amendment',
  },
  {
    id: 'approval-cipher-001',
    type: 'kyc',
    title: 'Enhanced Due Diligence Required',
    description: 'Complete enhanced KYC review for Cipher Technologies UK Ltd (foreign subsidiary)',
    requestedBy: 'Compliance Team',
    requestedAt: new Date(Date.now() - 86400000 * 4).toISOString(),
    urgency: 'high',
    dealId: 'cipher',
    entityId: 'stakeholder-cipher-uk',
  },
];

// Enhanced notifications based on real deal activity
export const enhancedNotifications: Notification[] = [
  {
    id: 'notif-001',
    type: 'success',
    title: 'HSR Clearance Received',
    message: 'Project ATLAS received early termination of HSR waiting period',
    timestamp: new Date(Date.now() - 86400000 * 1).toISOString(),
    read: false,
    dealId: 'atlas',
    actionUrl: '/pivt?section=documents&deal=atlas',
  },
  {
    id: 'notif-002',
    type: 'warning',
    title: 'CFIUS Filing Deadline',
    message: 'Project CIPHER CFIUS voluntary filing deadline in 5 days',
    timestamp: new Date(Date.now() - 86400000 * 2).toISOString(),
    read: false,
    dealId: 'cipher',
    actionUrl: '/pivt?section=documents&deal=cipher',
  },
  {
    id: 'notif-003',
    type: 'info',
    title: 'Credit Agreement Executed',
    message: 'Project BEACON $89M credit agreement fully executed by all parties',
    timestamp: new Date(Date.now() - 86400000 * 3).toISOString(),
    read: true,
    dealId: 'beacon',
    actionUrl: '/pivt?section=documents&deal=beacon',
  },
  {
    id: 'notif-004',
    type: 'success',
    title: 'KYC Verification Complete',
    message: '28 of 28 parties verified for Project ATLAS',
    timestamp: new Date(Date.now() - 86400000 * 4).toISOString(),
    read: true,
    dealId: 'atlas',
    actionUrl: '/pivt?section=stakeholders&deal=atlas',
  },
  {
    id: 'notif-005',
    type: 'error',
    title: 'Wire Transfer Failed',
    message: 'Wire to Cipher Technologies GmbH rejected - invalid IBAN',
    timestamp: new Date(Date.now() - 86400000 * 5).toISOString(),
    read: false,
    dealId: 'cipher',
    actionUrl: '/pivt?section=payments&deal=cipher',
  },
];

// Enhanced messages based on real deal communications
export const enhancedMessages: Message[] = [
  {
    id: 'msg-001',
    from: 'Michael Chen',
    fromEmail: 'mchen@kirkland.com',
    subject: 'Project ATLAS - Closing Checklist Update',
    preview: 'All conditions precedent have been satisfied. We are ready to proceed with...',
    content: 'All conditions precedent have been satisfied. We are ready to proceed with closing on January 15, 2025. Please confirm wire instructions for the escrow release.',
    read: false,
    timestamp: new Date(Date.now() - 3600000 * 2).toISOString(),
    dealId: 'atlas',
    attachments: ['Closing_Checklist_Final.pdf', 'Wire_Instructions.pdf'],
  },
  {
    id: 'msg-002',
    from: 'Sarah Williams',
    fromEmail: 'swilliams@goldmansachs.com',
    subject: 'Project ATLAS - Fairness Opinion Delivered',
    preview: 'Please find attached our fairness opinion for the Board meeting...',
    content: 'Please find attached our fairness opinion for the Board meeting tomorrow. The opinion concludes that the $142.5M consideration is fair from a financial point of view.',
    read: true,
    timestamp: new Date(Date.now() - 86400000 * 1).toISOString(),
    dealId: 'atlas',
    attachments: ['Fairness_Opinion_ATLAS.pdf'],
  },
  {
    id: 'msg-003',
    from: 'James Morrison',
    fromEmail: 'jmorrison@simpson.com',
    subject: 'Project BEACON - Amendment Execution',
    preview: 'The credit agreement amendment has been executed by all lenders...',
    content: 'The credit agreement amendment has been executed by all lenders. The facility is now fully available for drawdown. Please coordinate with the agent bank for funding.',
    read: false,
    timestamp: new Date(Date.now() - 86400000 * 2).toISOString(),
    dealId: 'beacon',
    attachments: ['Amendment_No1_Executed.pdf'],
  },
  {
    id: 'msg-004',
    from: 'David Park',
    fromEmail: 'dpark@citi.com',
    subject: 'Project CIPHER - Financing Commitment',
    preview: 'Citi is pleased to confirm our commitment to provide $150M...',
    content: 'Citi is pleased to confirm our commitment to provide $150M in senior secured financing for Project CIPHER. The commitment letter is attached for your review.',
    read: true,
    timestamp: new Date(Date.now() - 86400000 * 3).toISOString(),
    dealId: 'cipher',
    attachments: ['Commitment_Letter_CIPHER.pdf'],
  },
];

// Enhanced timeline based on real deal milestones
export const enhancedTimeline: TimelineEvent[] = [
  // ATLAS Timeline
  {
    id: 'timeline-atlas-001',
    title: 'Merger Agreement Signed',
    description: 'Definitive merger agreement executed between Summit Growth Partners and Atlas Workflow Systems',
    timestamp: new Date('2024-09-24').toISOString(),
    type: 'milestone',
    status: 'completed',
    dealId: 'atlas',
  },
  {
    id: 'timeline-atlas-002',
    title: 'HSR Filing Submitted',
    description: 'Hart-Scott-Rodino filing submitted to FTC and DOJ',
    timestamp: new Date('2024-10-08').toISOString(),
    type: 'document',
    status: 'completed',
    dealId: 'atlas',
  },
  {
    id: 'timeline-atlas-003',
    title: 'HSR Early Termination',
    description: 'Early termination of HSR waiting period granted',
    timestamp: new Date('2024-11-08').toISOString(),
    type: 'approval',
    status: 'completed',
    dealId: 'atlas',
  },
  {
    id: 'timeline-atlas-004',
    title: 'Stockholder Approval',
    description: 'Atlas Workflow Systems stockholders approved the merger',
    timestamp: new Date('2024-12-15').toISOString(),
    type: 'milestone',
    status: 'completed',
    dealId: 'atlas',
  },
  {
    id: 'timeline-atlas-005',
    title: 'Closing',
    description: 'Transaction closing and merger effective',
    timestamp: new Date('2025-01-15').toISOString(),
    type: 'milestone',
    status: 'pending',
    dealId: 'atlas',
  },
  // BEACON Timeline
  {
    id: 'timeline-beacon-001',
    title: 'Term Sheet Executed',
    description: 'Credit facility term sheet signed with lender group',
    timestamp: new Date('2024-11-01').toISOString(),
    type: 'document',
    status: 'completed',
    dealId: 'beacon',
  },
  {
    id: 'timeline-beacon-002',
    title: 'Credit Agreement Executed',
    description: '$89M credit agreement fully executed',
    timestamp: new Date('2024-12-20').toISOString(),
    type: 'document',
    status: 'completed',
    dealId: 'beacon',
  },
  {
    id: 'timeline-beacon-003',
    title: 'Facility Available',
    description: 'Credit facility available for drawdown',
    timestamp: new Date('2025-01-18').toISOString(),
    type: 'milestone',
    status: 'pending',
    dealId: 'beacon',
  },
  // CIPHER Timeline
  {
    id: 'timeline-cipher-001',
    title: 'LOI Signed',
    description: 'Letter of intent executed with Cipher Technologies',
    timestamp: new Date('2024-08-15').toISOString(),
    type: 'document',
    status: 'completed',
    dealId: 'cipher',
  },
  {
    id: 'timeline-cipher-002',
    title: 'Merger Agreement Signed',
    description: 'Definitive merger agreement executed',
    timestamp: new Date('2024-10-01').toISOString(),
    type: 'milestone',
    status: 'completed',
    dealId: 'cipher',
  },
  {
    id: 'timeline-cipher-003',
    title: 'HSR Second Request',
    description: 'Received second request from DOJ',
    timestamp: new Date('2024-11-15').toISOString(),
    type: 'document',
    status: 'completed',
    dealId: 'cipher',
  },
  {
    id: 'timeline-cipher-004',
    title: 'CFIUS Filing',
    description: 'Voluntary CFIUS filing submitted',
    timestamp: new Date('2024-12-01').toISOString(),
    type: 'document',
    status: 'completed',
    dealId: 'cipher',
  },
  {
    id: 'timeline-cipher-005',
    title: 'Expected Closing',
    description: 'Target closing date pending regulatory approvals',
    timestamp: new Date('2025-01-22').toISOString(),
    type: 'milestone',
    status: 'upcoming',
    dealId: 'cipher',
  },
];

// Enhanced escrow accounts based on real deal structures
export const enhancedEscrowAccounts: EscrowAccount[] = [
  {
    id: 'escrow-atlas',
    name: 'Project ATLAS Indemnification Escrow',
    bank: 'Wilmington Trust',
    balance: 14250000,
    targetAmount: 14250000,
    status: 'funded',
    dealId: 'atlas',
    accountNumber: '****9901',
    routingNumber: '031100092',
    transactions: [
      { id: 'tx-1', type: 'deposit', amount: 14250000, timestamp: new Date(Date.now() - 86400000 * 5).toISOString(), description: 'Initial escrow funding', status: 'completed' },
    ],
  },
  {
    id: 'escrow-cipher',
    name: 'Project CIPHER Indemnification Escrow',
    bank: 'U.S. Bank',
    balance: 21500000,
    targetAmount: 32250000,
    status: 'partial',
    dealId: 'cipher',
    accountNumber: '****4455',
    routingNumber: '042000013',
    transactions: [
      { id: 'tx-2', type: 'deposit', amount: 21500000, timestamp: new Date(Date.now() - 86400000 * 10).toISOString(), description: 'Initial escrow deposit', status: 'completed' },
    ],
  },
];

// Export summary statistics
export const enhancedDataSummary = {
  totalDeals: enhancedDeals.length,
  totalStakeholders: enhancedStakeholders.length,
  totalDocuments: enhancedDocuments.length,
  totalPayments: enhancedPayments.length,
  totalWaterfallTiers: enhancedWaterfallTiers.length,
  totalConsideration: enhancedDeals.reduce((sum, d) => sum + d.consideration, 0),
  ...STORE_DATA_SUMMARY,
};
