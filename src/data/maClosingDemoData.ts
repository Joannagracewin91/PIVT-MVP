/**
 * PIVT 2.1 M&A Closing Demo Data
 * Complete demo dataset with 25 stakeholders for the TechCorp Acquisition deal
 */

// Types
export interface MAStakeholder {
  id: string;
  name: string;
  type: 'individual' | 'entity';
  role: string;
  email: string;
  phone?: string;
  ownership?: number;
  payoutAmount: number;
  payoutType: string;
  kycStatus: 'pending' | 'submitted' | 'verified' | 'rejected';
  wireStatus: 'pending' | 'submitted' | 'verified' | 'rejected';
  taxFormStatus: 'pending' | 'submitted' | 'verified' | 'rejected';
  blockers: string[];
  portalInviteSent: boolean;
  portalLastAccess?: string | null;
}

export interface MAWireInstruction {
  id: string;
  stakeholderId: string;
  beneficiaryName: string;
  bankName: string;
  routingNumber: string;
  accountNumber: string;
  accountType: 'checking' | 'savings';
  intermediaryBank?: {
    name: string;
    routingNumber: string;
  };
  verificationStatus: 'pending' | 'verified' | 'rejected';
  verifiedBy?: string;
  verifiedAt?: string;
  submittedAt: string;
  version: number;
}

export interface MAFundsFlowItem {
  id: string;
  category: 'source' | 'use';
  itemType: string;
  description: string;
  amountCents: number;
  recipientId?: string;
  sourceDocument?: string;
  status: 'estimated' | 'confirmed' | 'paid';
  isLocked: boolean;
}

export interface MAClosingCondition {
  id: string;
  category: 'regulatory' | 'corporate' | 'financial' | 'legal' | 'operational';
  title: string;
  description: string;
  responsibleParty: string;
  dueDate: string;
  status: 'pending' | 'in_progress' | 'satisfied' | 'waived' | 'blocked';
  blockerReason?: string;
  evidence?: string[];
}

// Demo Deal
export const maDemoDeal = {
  id: 'deal-techcorp-2024',
  name: 'TechCorp Acquisition',
  description: 'Strategic acquisition of TechCorp Inc. by Acquisition Holdings LLC',
  totalValue: 14000000000, // $140M
  currency: 'USD',
  expectedCloseDate: '2024-01-20',
  actualCloseDate: null,
  phase: 'execution' as const,
  buyer: 'Acquisition Holdings LLC',
  seller: 'TechCorp Inc.',
  createdAt: '2024-01-01T00:00:00Z',
};

// 25 Stakeholders
export const maStakeholders: MAStakeholder[] = [
  // Founders & Executives (5)
  {
    id: 'stk-001',
    name: 'Sarah Chen',
    type: 'individual',
    role: 'Founder & CEO',
    email: 'sarah.chen@techcorp.com',
    phone: '+1-415-555-0101',
    ownership: 35.2,
    payoutAmount: 3560000000,
    payoutType: 'Common Distribution',
    kycStatus: 'verified',
    wireStatus: 'verified',
    taxFormStatus: 'verified',
    blockers: [],
    portalInviteSent: true,
    portalLastAccess: '2024-01-15T14:30:00Z',
  },
  {
    id: 'stk-002',
    name: 'Michael Rodriguez',
    type: 'individual',
    role: 'Co-Founder & CTO',
    email: 'michael.rodriguez@techcorp.com',
    phone: '+1-415-555-0102',
    ownership: 28.8,
    payoutAmount: 2880000000,
    payoutType: 'Common Distribution',
    kycStatus: 'verified',
    wireStatus: 'pending',
    taxFormStatus: 'verified',
    blockers: ['Wire instruction name mismatch'],
    portalInviteSent: true,
    portalLastAccess: '2024-01-16T09:15:00Z',
  },
  {
    id: 'stk-003',
    name: 'Jennifer Park',
    type: 'individual',
    role: 'CFO',
    email: 'jennifer.park@techcorp.com',
    phone: '+1-415-555-0103',
    ownership: 8.5,
    payoutAmount: 850000000,
    payoutType: 'Common Distribution',
    kycStatus: 'verified',
    wireStatus: 'verified',
    taxFormStatus: 'verified',
    blockers: [],
    portalInviteSent: true,
    portalLastAccess: '2024-01-14T16:45:00Z',
  },
  {
    id: 'stk-004',
    name: 'David Kim',
    type: 'individual',
    role: 'VP Engineering',
    email: 'david.kim@techcorp.com',
    phone: '+1-415-555-0104',
    ownership: 4.2,
    payoutAmount: 420000000,
    payoutType: 'Common Distribution',
    kycStatus: 'verified',
    wireStatus: 'verified',
    taxFormStatus: 'submitted',
    blockers: [],
    portalInviteSent: true,
    portalLastAccess: '2024-01-15T11:20:00Z',
  },
  {
    id: 'stk-005',
    name: 'Amanda Foster',
    type: 'individual',
    role: 'VP Sales',
    email: 'amanda.foster@techcorp.com',
    phone: '+1-415-555-0105',
    ownership: 3.1,
    payoutAmount: 310000000,
    payoutType: 'Common Distribution',
    kycStatus: 'verified',
    wireStatus: 'submitted',
    taxFormStatus: 'verified',
    blockers: [],
    portalInviteSent: true,
    portalLastAccess: '2024-01-16T08:00:00Z',
  },
  
  // Institutional Investors (8)
  {
    id: 'stk-006',
    name: 'Apex Capital Partners',
    type: 'entity',
    role: 'Series A Lead',
    email: 'deals@apexcapital.com',
    ownership: 15.2,
    payoutAmount: 1520000000,
    payoutType: 'Preferred Distribution',
    kycStatus: 'verified',
    wireStatus: 'verified',
    taxFormStatus: 'verified',
    blockers: [],
    portalInviteSent: true,
    portalLastAccess: '2024-01-14T10:00:00Z',
  },
  {
    id: 'stk-007',
    name: 'TechVentures Fund II',
    type: 'entity',
    role: 'Series B Lead',
    email: 'operations@techventures.com',
    ownership: 12.8,
    payoutAmount: 1280000000,
    payoutType: 'Preferred Distribution',
    kycStatus: 'verified',
    wireStatus: 'rejected',
    taxFormStatus: 'verified',
    blockers: ['Wire instructions rejected - account closed'],
    portalInviteSent: true,
    portalLastAccess: '2024-01-13T15:30:00Z',
  },
  {
    id: 'stk-008',
    name: 'Innovation Growth Partners',
    type: 'entity',
    role: 'Series A Investor',
    email: 'closing@innovationgrowth.com',
    ownership: 5.5,
    payoutAmount: 550000000,
    payoutType: 'Preferred Distribution',
    kycStatus: 'verified',
    wireStatus: 'verified',
    taxFormStatus: 'verified',
    blockers: [],
    portalInviteSent: true,
    portalLastAccess: '2024-01-15T09:45:00Z',
  },
  {
    id: 'stk-009',
    name: 'Sequoia Capital',
    type: 'entity',
    role: 'Series B Investor',
    email: 'legal@sequoiacap.com',
    ownership: 4.8,
    payoutAmount: 480000000,
    payoutType: 'Preferred Distribution',
    kycStatus: 'verified',
    wireStatus: 'verified',
    taxFormStatus: 'verified',
    blockers: [],
    portalInviteSent: true,
    portalLastAccess: '2024-01-14T14:00:00Z',
  },
  {
    id: 'stk-010',
    name: 'Andreessen Horowitz',
    type: 'entity',
    role: 'Series B Investor',
    email: 'transactions@a16z.com',
    ownership: 3.2,
    payoutAmount: 320000000,
    payoutType: 'Preferred Distribution',
    kycStatus: 'verified',
    wireStatus: 'submitted',
    taxFormStatus: 'verified',
    blockers: [],
    portalInviteSent: true,
    portalLastAccess: '2024-01-16T10:30:00Z',
  },
  {
    id: 'stk-011',
    name: 'Founders Fund',
    type: 'entity',
    role: 'Series A Investor',
    email: 'ops@foundersfund.com',
    ownership: 2.8,
    payoutAmount: 280000000,
    payoutType: 'Preferred Distribution',
    kycStatus: 'verified',
    wireStatus: 'verified',
    taxFormStatus: 'verified',
    blockers: [],
    portalInviteSent: true,
    portalLastAccess: '2024-01-15T13:15:00Z',
  },
  {
    id: 'stk-012',
    name: 'Accel Partners',
    type: 'entity',
    role: 'Series B Investor',
    email: 'closing@accel.com',
    ownership: 2.1,
    payoutAmount: 210000000,
    payoutType: 'Preferred Distribution',
    kycStatus: 'submitted',
    wireStatus: 'pending',
    taxFormStatus: 'submitted',
    blockers: [],
    portalInviteSent: true,
    portalLastAccess: '2024-01-16T11:00:00Z',
  },
  {
    id: 'stk-013',
    name: 'Benchmark Capital',
    type: 'entity',
    role: 'Seed Investor',
    email: 'legal@benchmark.com',
    ownership: 1.5,
    payoutAmount: 150000000,
    payoutType: 'Preferred Distribution',
    kycStatus: 'verified',
    wireStatus: 'verified',
    taxFormStatus: 'verified',
    blockers: [],
    portalInviteSent: true,
    portalLastAccess: '2024-01-14T16:00:00Z',
  },
  
  // Employee Shareholders (7)
  {
    id: 'stk-014',
    name: 'James Wilson',
    type: 'individual',
    role: 'Senior Engineer',
    email: 'james.wilson@techcorp.com',
    ownership: 0.8,
    payoutAmount: 80000000,
    payoutType: 'Option Exercise',
    kycStatus: 'verified',
    wireStatus: 'rejected',
    taxFormStatus: 'verified',
    blockers: ['Wire returned - account closed'],
    portalInviteSent: true,
    portalLastAccess: '2024-01-15T10:00:00Z',
  },
  {
    id: 'stk-015',
    name: 'Emily Thompson',
    type: 'individual',
    role: 'Product Manager',
    email: 'emily.thompson@techcorp.com',
    ownership: 0.6,
    payoutAmount: 60000000,
    payoutType: 'Option Exercise',
    kycStatus: 'verified',
    wireStatus: 'verified',
    taxFormStatus: 'verified',
    blockers: [],
    portalInviteSent: true,
    portalLastAccess: '2024-01-14T09:30:00Z',
  },
  {
    id: 'stk-016',
    name: 'Robert Martinez',
    type: 'individual',
    role: 'Engineering Manager',
    email: 'robert.martinez@techcorp.com',
    ownership: 0.5,
    payoutAmount: 50000000,
    payoutType: 'Option Exercise',
    kycStatus: 'submitted',
    wireStatus: 'pending',
    taxFormStatus: 'pending',
    blockers: [],
    portalInviteSent: true,
    portalLastAccess: '2024-01-16T14:00:00Z',
  },
  {
    id: 'stk-017',
    name: 'Lisa Chang',
    type: 'individual',
    role: 'Design Lead',
    email: 'lisa.chang@techcorp.com',
    ownership: 0.4,
    payoutAmount: 40000000,
    payoutType: 'Option Exercise',
    kycStatus: 'verified',
    wireStatus: 'submitted',
    taxFormStatus: 'verified',
    blockers: [],
    portalInviteSent: true,
    portalLastAccess: '2024-01-15T15:45:00Z',
  },
  {
    id: 'stk-018',
    name: 'Kevin Brown',
    type: 'individual',
    role: 'Senior Engineer',
    email: 'kevin.brown@techcorp.com',
    ownership: 0.35,
    payoutAmount: 35000000,
    payoutType: 'Option Exercise',
    kycStatus: 'verified',
    wireStatus: 'verified',
    taxFormStatus: 'verified',
    blockers: [],
    portalInviteSent: true,
    portalLastAccess: '2024-01-14T11:20:00Z',
  },
  {
    id: 'stk-019',
    name: 'Michelle Lee',
    type: 'individual',
    role: 'Data Scientist',
    email: 'michelle.lee@techcorp.com',
    ownership: 0.3,
    payoutAmount: 30000000,
    payoutType: 'Option Exercise',
    kycStatus: 'pending',
    wireStatus: 'pending',
    taxFormStatus: 'pending',
    blockers: [],
    portalInviteSent: true,
    portalLastAccess: null,
  },
  {
    id: 'stk-020',
    name: 'Christopher Davis',
    type: 'individual',
    role: 'DevOps Engineer',
    email: 'chris.davis@techcorp.com',
    ownership: 0.25,
    payoutAmount: 25000000,
    payoutType: 'Option Exercise',
    kycStatus: 'verified',
    wireStatus: 'verified',
    taxFormStatus: 'submitted',
    blockers: [],
    portalInviteSent: true,
    portalLastAccess: '2024-01-15T08:30:00Z',
  },
  
  // Service Providers (5)
  {
    id: 'stk-021',
    name: 'Goldman Sachs',
    type: 'entity',
    role: 'Investment Bank',
    email: 'ma-closing@gs.com',
    payoutAmount: 350000000,
    payoutType: 'Transaction Fee',
    kycStatus: 'verified',
    wireStatus: 'verified',
    taxFormStatus: 'verified',
    blockers: [],
    portalInviteSent: true,
    portalLastAccess: '2024-01-14T12:00:00Z',
  },
  {
    id: 'stk-022',
    name: 'Kirkland & Ellis LLP',
    type: 'entity',
    role: 'Buyer Legal Counsel',
    email: 'closing@kirkland.com',
    payoutAmount: 125000000,
    payoutType: 'Legal Fee',
    kycStatus: 'verified',
    wireStatus: 'verified',
    taxFormStatus: 'verified',
    blockers: [],
    portalInviteSent: true,
    portalLastAccess: '2024-01-15T16:30:00Z',
  },
  {
    id: 'stk-023',
    name: 'Latham & Watkins LLP',
    type: 'entity',
    role: 'Seller Legal Counsel',
    email: 'transactions@lw.com',
    payoutAmount: 100000000,
    payoutType: 'Legal Fee',
    kycStatus: 'verified',
    wireStatus: 'submitted',
    taxFormStatus: 'verified',
    blockers: [],
    portalInviteSent: true,
    portalLastAccess: '2024-01-16T09:00:00Z',
  },
  {
    id: 'stk-024',
    name: 'KPMG LLP',
    type: 'entity',
    role: 'Accounting Advisor',
    email: 'deals@kpmg.com',
    payoutAmount: 75000000,
    payoutType: 'Advisory Fee',
    kycStatus: 'verified',
    wireStatus: 'verified',
    taxFormStatus: 'verified',
    blockers: [],
    portalInviteSent: true,
    portalLastAccess: '2024-01-14T13:45:00Z',
  },
  {
    id: 'stk-025',
    name: 'JPMorgan Escrow Services',
    type: 'entity',
    role: 'Escrow Agent',
    email: 'escrow@jpmorgan.com',
    payoutAmount: 500000000,
    payoutType: 'Escrow Funding',
    kycStatus: 'verified',
    wireStatus: 'verified',
    taxFormStatus: 'verified',
    blockers: [],
    portalInviteSent: true,
    portalLastAccess: '2024-01-15T10:15:00Z',
  },
];

// Funds Flow Items
export const maFundsFlow: MAFundsFlowItem[] = [
  // Sources
  {
    id: 'ff-src-001',
    category: 'source',
    itemType: 'buyer_equity',
    description: 'Buyer Equity Contribution',
    amountCents: 7500000000,
    sourceDocument: 'Equity Commitment Letter',
    status: 'confirmed',
    isLocked: true,
  },
  {
    id: 'ff-src-002',
    category: 'source',
    itemType: 'senior_debt',
    description: 'Senior Secured Term Loan',
    amountCents: 5000000000,
    sourceDocument: 'Credit Agreement',
    status: 'confirmed',
    isLocked: true,
  },
  {
    id: 'ff-src-003',
    category: 'source',
    itemType: 'rollover_equity_in',
    description: 'Management Rollover',
    amountCents: 1500000000,
    sourceDocument: 'Rollover Agreement',
    status: 'estimated',
    isLocked: false,
  },
  
  // Uses - Shareholder Distributions
  {
    id: 'ff-use-001',
    category: 'use',
    itemType: 'shareholder_distribution',
    description: 'Common Shareholder Distributions',
    amountCents: 8920000000,
    recipientId: 'waterfall',
    sourceDocument: 'Cap Table',
    status: 'confirmed',
    isLocked: true,
  },
  {
    id: 'ff-use-002',
    category: 'use',
    itemType: 'shareholder_distribution',
    description: 'Preferred Shareholder Distributions',
    amountCents: 4790000000,
    recipientId: 'waterfall',
    sourceDocument: 'Cap Table',
    status: 'confirmed',
    isLocked: true,
  },
  
  // Uses - Debt & Fees
  {
    id: 'ff-use-003',
    category: 'use',
    itemType: 'debt_payoff',
    description: 'Existing Debt Payoff',
    amountCents: 2500000000,
    recipientId: 'first-national',
    sourceDocument: 'Payoff Letter',
    status: 'confirmed',
    isLocked: true,
  },
  {
    id: 'ff-use-004',
    category: 'use',
    itemType: 'transaction_fee',
    description: 'Investment Banking Fee',
    amountCents: 350000000,
    recipientId: 'stk-021',
    sourceDocument: 'Engagement Letter',
    status: 'confirmed',
    isLocked: true,
  },
  {
    id: 'ff-use-005',
    category: 'use',
    itemType: 'transaction_fee',
    description: 'Legal Fees - Buyer',
    amountCents: 125000000,
    recipientId: 'stk-022',
    sourceDocument: 'Fee Agreement',
    status: 'estimated',
    isLocked: false,
  },
  {
    id: 'ff-use-006',
    category: 'use',
    itemType: 'transaction_fee',
    description: 'Legal Fees - Seller',
    amountCents: 100000000,
    recipientId: 'stk-023',
    sourceDocument: 'Fee Agreement',
    status: 'estimated',
    isLocked: false,
  },
  {
    id: 'ff-use-007',
    category: 'use',
    itemType: 'transaction_fee',
    description: 'Accounting Advisory Fee',
    amountCents: 75000000,
    recipientId: 'stk-024',
    sourceDocument: 'Engagement Letter',
    status: 'confirmed',
    isLocked: true,
  },
  {
    id: 'ff-use-008',
    category: 'use',
    itemType: 'escrow_funding',
    description: 'Indemnity Escrow',
    amountCents: 500000000,
    recipientId: 'stk-025',
    sourceDocument: 'Escrow Agreement',
    status: 'confirmed',
    isLocked: true,
  },
  {
    id: 'ff-use-009',
    category: 'use',
    itemType: 'tax_withholding',
    description: 'Tax Withholding Reserve',
    amountCents: 140000000,
    sourceDocument: 'Tax Analysis',
    status: 'estimated',
    isLocked: false,
  },
];

// Closing Conditions
export const maClosingConditions: MAClosingCondition[] = [
  {
    id: 'cc-001',
    category: 'regulatory',
    title: 'HSR Filing Approval',
    description: 'Hart-Scott-Rodino antitrust filing and waiting period',
    responsibleParty: 'Buyer Legal',
    dueDate: '2024-01-18',
    status: 'blocked',
    blockerReason: 'Awaiting FTC second request response',
  },
  {
    id: 'cc-002',
    category: 'regulatory',
    title: 'CFIUS Clearance',
    description: 'Committee on Foreign Investment approval',
    responsibleParty: 'Buyer Legal',
    dueDate: '2024-01-15',
    status: 'satisfied',
    evidence: ['CFIUS Clearance Letter'],
  },
  {
    id: 'cc-003',
    category: 'corporate',
    title: 'Shareholder Approval',
    description: 'TechCorp shareholder vote on merger agreement',
    responsibleParty: 'Seller Legal',
    dueDate: '2024-01-10',
    status: 'satisfied',
    evidence: ['Shareholder Consent', 'Board Resolution'],
  },
  {
    id: 'cc-004',
    category: 'corporate',
    title: 'Board Approval - Buyer',
    description: 'Acquisition Holdings board approval',
    responsibleParty: 'Buyer Legal',
    dueDate: '2024-01-08',
    status: 'satisfied',
    evidence: ['Board Resolution'],
  },
  {
    id: 'cc-005',
    category: 'financial',
    title: 'Financing Commitment',
    description: 'Confirmation of debt and equity financing',
    responsibleParty: 'Buyer',
    dueDate: '2024-01-12',
    status: 'satisfied',
    evidence: ['Commitment Letter', 'Credit Agreement'],
  },
  {
    id: 'cc-006',
    category: 'financial',
    title: 'Working Capital Adjustment',
    description: 'Final working capital calculation and adjustment',
    responsibleParty: 'Both Parties',
    dueDate: '2024-01-19',
    status: 'in_progress',
  },
  {
    id: 'cc-007',
    category: 'legal',
    title: 'Third Party Consents',
    description: 'Key customer and vendor consent collection',
    responsibleParty: 'Seller',
    dueDate: '2024-01-17',
    status: 'satisfied',
    evidence: ['Consent Letters (12)'],
  },
  {
    id: 'cc-008',
    category: 'legal',
    title: 'IP Assignment',
    description: 'Intellectual property assignment documentation',
    responsibleParty: 'Seller Legal',
    dueDate: '2024-01-16',
    status: 'satisfied',
    evidence: ['IP Assignment Agreement'],
  },
  {
    id: 'cc-009',
    category: 'legal',
    title: 'Employment Agreements',
    description: 'Key employee retention agreements',
    responsibleParty: 'Buyer HR',
    dueDate: '2024-01-15',
    status: 'satisfied',
    evidence: ['Employment Agreements (5)'],
  },
  {
    id: 'cc-010',
    category: 'operational',
    title: 'System Access Transfer',
    description: 'IT system credentials and access transfer',
    responsibleParty: 'Seller IT',
    dueDate: '2024-01-19',
    status: 'pending',
  },
  {
    id: 'cc-011',
    category: 'operational',
    title: 'Insurance Policies',
    description: 'R&W insurance and D&O tail policies',
    responsibleParty: 'Buyer',
    dueDate: '2024-01-18',
    status: 'satisfied',
    evidence: ['Insurance Binder'],
  },
  {
    id: 'cc-012',
    category: 'financial',
    title: 'Escrow Agreement',
    description: 'Indemnity escrow agreement execution',
    responsibleParty: 'Both Parties',
    dueDate: '2024-01-14',
    status: 'satisfied',
    evidence: ['Escrow Agreement'],
  },
  {
    id: 'cc-013',
    category: 'legal',
    title: 'Payoff Letters',
    description: 'Existing debt payoff letters',
    responsibleParty: 'Seller',
    dueDate: '2024-01-16',
    status: 'satisfied',
    evidence: ['Payoff Letter - First National Bank'],
  },
  {
    id: 'cc-014',
    category: 'corporate',
    title: 'Officer Certificates',
    description: 'Officer certificates from both parties',
    responsibleParty: 'Both Parties',
    dueDate: '2024-01-19',
    status: 'in_progress',
  },
  {
    id: 'cc-015',
    category: 'legal',
    title: 'Legal Opinion',
    description: 'Legal opinions from counsel',
    responsibleParty: 'Both Legal',
    dueDate: '2024-01-19',
    status: 'pending',
  },
];

// Summary Statistics Calculator
export const getMADemoStats = () => {
  const stakeholders = maStakeholders;
  const conditions = maClosingConditions;
  const fundsFlow = maFundsFlow;
  
  const totalSources = fundsFlow.filter(f => f.category === 'source').reduce((sum, f) => sum + f.amountCents, 0);
  const totalUses = fundsFlow.filter(f => f.category === 'use').reduce((sum, f) => sum + f.amountCents, 0);
  const variance = totalSources - totalUses;
  
  return {
    deal: maDemoDeal,
    stakeholders: {
      total: stakeholders.length,
      verified: stakeholders.filter(s => s.kycStatus === 'verified').length,
      pending: stakeholders.filter(s => s.kycStatus === 'pending' || s.kycStatus === 'submitted').length,
      blocked: stakeholders.filter(s => s.blockers.length > 0).length,
    },
    wireInstructions: {
      total: stakeholders.length,
      verified: stakeholders.filter(s => s.wireStatus === 'verified').length,
      pending: stakeholders.filter(s => s.wireStatus === 'pending' || s.wireStatus === 'submitted').length,
      rejected: stakeholders.filter(s => s.wireStatus === 'rejected').length,
    },
    fundsFlow: {
      totalSources,
      totalUses,
      isBalanced: Math.abs(variance) <= 100,
      variance,
    },
    conditions: {
      total: conditions.length,
      satisfied: conditions.filter(c => c.status === 'satisfied' || c.status === 'waived').length,
      pending: conditions.filter(c => c.status === 'pending' || c.status === 'in_progress').length,
      blocked: conditions.filter(c => c.status === 'blocked').length,
    },
    payments: {
      total: stakeholders.length,
      pending: stakeholders.filter(s => s.wireStatus !== 'verified').length,
      released: 8,
      confirmed: stakeholders.filter(s => s.wireStatus === 'verified' && s.blockers.length === 0).length,
    },
  };
};

export const maDemoStats = getMADemoStats();
