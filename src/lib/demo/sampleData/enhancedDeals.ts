/**
 * Enhanced Upper Middle Market Deal Mock Data
 * Comprehensive deals with realistic party counts, extensive documentation, and proper KYC/waterfall structures
 */

export interface EnhancedDeal {
  id: string;
  name: string;
  code: string;
  type: 'M&A' | 'Credit' | 'Treasury';
  status: 'setup' | 'active' | 'ready';
  totalValue: number;
  readyToDisburse: number;
  readyPercentage: number;
  closingDate: string;
  parties: EnhancedParty[];
  documents: EnhancedDocument[];
  capTable?: CapTableEntry[];
  waterfall: WaterfallTier[];
  kycSummary: KYCSummary;
  description: string;
  targetCompany: string;
  buyer: string;
  sector: string;
}

export interface EnhancedParty {
  id: string;
  name: string;
  type: 'buyer' | 'seller' | 'lender' | 'agent' | 'counsel' | 'advisor' | 'consultant' | 'stakeholder';
  role: string;
  kycStatus: 'verified' | 'pending' | 'flagged' | 'failed';
}

export interface EnhancedDocument {
  id: string;
  name: string;
  category: 'transaction' | 'disclosure' | 'corporate' | 'due_diligence' | 'financial' | 'legal' | 'regulatory' | 'perfection' | 'subsidiary';
  pages: number;
  status: 'draft' | 'final' | 'executed';
  uploadedDate: string;
}

export interface CapTableEntry {
  id: string;
  name: string;
  type: 'individual' | 'institutional' | 'employee' | 'early_investor';
  ownershipPercentage: number;
  amount: number;
  role?: string;
}

export interface WaterfallTier {
  id: string;
  name: string;
  amount: number;
  percentage: number;
  recipients: number;
  status: 'verified' | 'active' | 'pending' | 'blocked';
  description: string;
}

export interface KYCSummary {
  total: number;
  verified: number;
  pending: number;
  flagged: number;
  failed: number;
  pep: number;
}

// ============================================================================
// PROJECT ATLAS - Upper Middle Market M&A Deal ($142.5M)
// ============================================================================

export const PROJECT_ATLAS: EnhancedDeal = {
  id: 'deal_atlas_001',
  name: 'Project ATLAS',
  code: 'ATLAS',
  type: 'M&A',
  status: 'active',
  totalValue: 142500000,
  readyToDisburse: 109500000,
  readyPercentage: 77,
  closingDate: '2025-01-15',
  description: 'Stock Purchase Agreement - Acquisition of Atlas Industrial Technologies, Inc.',
  targetCompany: 'Atlas Industrial Technologies, Inc.',
  buyer: 'Summit Growth Partners IV, L.P.',
  sector: 'Manufacturing / Industrial Technology',
  
  parties: [
    { id: 'p_atlas_001', name: 'Summit Growth Partners IV, L.P.', type: 'buyer', role: 'Buyer', kycStatus: 'verified' },
    { id: 'p_atlas_002', name: 'Kirkland & Ellis LLP', type: 'counsel', role: 'Buyer Counsel', kycStatus: 'verified' },
    { id: 'p_atlas_003', name: 'Atlas Industrial Technologies, Inc.', type: 'seller', role: 'Seller', kycStatus: 'verified' },
    { id: 'p_atlas_004', name: 'Latham & Watkins LLP', type: 'counsel', role: 'Seller Counsel', kycStatus: 'verified' },
    { id: 'p_atlas_005', name: 'Deloitte & Touche LLP', type: 'advisor', role: 'Seller Accountants', kycStatus: 'verified' },
    { id: 'p_atlas_006', name: 'Wilmington Trust, N.A.', type: 'agent', role: 'Escrow Agent', kycStatus: 'verified' },
    { id: 'p_atlas_007', name: 'JPMorgan Chase Bank, N.A.', type: 'agent', role: 'Administrative Agent', kycStatus: 'verified' },
    { id: 'p_atlas_008', name: 'Ares Capital Corporation', type: 'lender', role: 'Debt Financing Lender', kycStatus: 'pending' },
    { id: 'p_atlas_009', name: 'Houlihan Lokey', type: 'advisor', role: 'Investment Banker (Sell-side)', kycStatus: 'verified' },
    { id: 'p_atlas_010', name: 'Harris Williams & Co.', type: 'advisor', role: 'Investment Banker (Buy-side)', kycStatus: 'verified' },
    { id: 'p_atlas_011', name: 'Environmental Resources Management', type: 'consultant', role: 'Environmental Consultant', kycStatus: 'verified' },
    { id: 'p_atlas_012', name: 'First American Title Insurance', type: 'agent', role: 'Title Company', kycStatus: 'verified' },
  ],

  documents: [
    // Transaction Documents (8)
    { id: 'd_atlas_001', name: 'Stock Purchase Agreement', category: 'transaction', pages: 147, status: 'executed', uploadedDate: '2024-12-15' },
    { id: 'd_atlas_002', name: 'Escrow Agreement', category: 'transaction', pages: 32, status: 'executed', uploadedDate: '2024-12-15' },
    { id: 'd_atlas_003', name: 'Transition Services Agreement', category: 'transaction', pages: 28, status: 'executed', uploadedDate: '2024-12-15' },
    { id: 'd_atlas_004', name: 'Employment Agreement - CEO', category: 'transaction', pages: 18, status: 'executed', uploadedDate: '2024-12-16' },
    { id: 'd_atlas_005', name: 'Employment Agreement - CFO', category: 'transaction', pages: 18, status: 'executed', uploadedDate: '2024-12-16' },
    { id: 'd_atlas_006', name: 'Non-Competition Agreement', category: 'transaction', pages: 12, status: 'executed', uploadedDate: '2024-12-16' },
    { id: 'd_atlas_007', name: 'IP Assignment Agreement', category: 'transaction', pages: 24, status: 'executed', uploadedDate: '2024-12-16' },
    { id: 'd_atlas_008', name: 'Bill of Sale', category: 'transaction', pages: 8, status: 'executed', uploadedDate: '2024-12-16' },
    
    // Disclosure Schedules (12)
    { id: 'd_atlas_009', name: 'Schedule 3.1 - Corporate Organization', category: 'disclosure', pages: 15, status: 'final', uploadedDate: '2024-12-14' },
    { id: 'd_atlas_010', name: 'Schedule 3.2 - Capitalization', category: 'disclosure', pages: 22, status: 'final', uploadedDate: '2024-12-14' },
    { id: 'd_atlas_011', name: 'Schedule 3.3 - Financial Statements', category: 'disclosure', pages: 45, status: 'final', uploadedDate: '2024-12-14' },
    { id: 'd_atlas_012', name: 'Schedule 3.4 - Absence of Changes', category: 'disclosure', pages: 8, status: 'final', uploadedDate: '2024-12-14' },
    { id: 'd_atlas_013', name: 'Schedule 3.5 - Material Contracts', category: 'disclosure', pages: 38, status: 'final', uploadedDate: '2024-12-14' },
    { id: 'd_atlas_014', name: 'Schedule 3.6 - Real Property', category: 'disclosure', pages: 12, status: 'final', uploadedDate: '2024-12-14' },
    { id: 'd_atlas_015', name: 'Schedule 3.7 - Intellectual Property', category: 'disclosure', pages: 28, status: 'final', uploadedDate: '2024-12-14' },
    { id: 'd_atlas_016', name: 'Schedule 3.8 - Litigation', category: 'disclosure', pages: 6, status: 'final', uploadedDate: '2024-12-14' },
    { id: 'd_atlas_017', name: 'Schedule 3.9 - Compliance with Laws', category: 'disclosure', pages: 18, status: 'final', uploadedDate: '2024-12-14' },
    { id: 'd_atlas_018', name: 'Schedule 3.10 - Environmental Matters', category: 'disclosure', pages: 14, status: 'final', uploadedDate: '2024-12-14' },
    { id: 'd_atlas_019', name: 'Schedule 3.11 - Employee Benefits', category: 'disclosure', pages: 32, status: 'final', uploadedDate: '2024-12-14' },
    { id: 'd_atlas_020', name: 'Schedule 3.12 - Tax Matters', category: 'disclosure', pages: 24, status: 'final', uploadedDate: '2024-12-14' },
    
    // Corporate Authorization (10)
    { id: 'd_atlas_021', name: 'Board Resolution - Seller', category: 'corporate', pages: 4, status: 'executed', uploadedDate: '2024-12-10' },
    { id: 'd_atlas_022', name: 'Stockholder Written Consent', category: 'corporate', pages: 6, status: 'executed', uploadedDate: '2024-12-10' },
    { id: 'd_atlas_023', name: 'Board Resolution - Buyer', category: 'corporate', pages: 4, status: 'executed', uploadedDate: '2024-12-10' },
    { id: 'd_atlas_024', name: 'Limited Partner Consent', category: 'corporate', pages: 5, status: 'executed', uploadedDate: '2024-12-10' },
    { id: 'd_atlas_025', name: 'Certificate of Incorporation', category: 'corporate', pages: 12, status: 'final', uploadedDate: '2024-12-08' },
    { id: 'd_atlas_026', name: 'Bylaws - Certified Copy', category: 'corporate', pages: 18, status: 'final', uploadedDate: '2024-12-08' },
    { id: 'd_atlas_027', name: 'Good Standing Certificate - Delaware', category: 'corporate', pages: 2, status: 'final', uploadedDate: '2024-12-12' },
    { id: 'd_atlas_028', name: 'Good Standing Certificate - California', category: 'corporate', pages: 2, status: 'final', uploadedDate: '2024-12-12' },
    { id: 'd_atlas_029', name: 'Good Standing Certificate - Texas', category: 'corporate', pages: 2, status: 'final', uploadedDate: '2024-12-12' },
    { id: 'd_atlas_030', name: "Secretary's Certificate", category: 'corporate', pages: 3, status: 'executed', uploadedDate: '2024-12-15' },
    
    // Due Diligence Reports (8)
    { id: 'd_atlas_031', name: 'Phase I Environmental - San Jose HQ', category: 'due_diligence', pages: 52, status: 'final', uploadedDate: '2024-11-20' },
    { id: 'd_atlas_032', name: 'Phase I Environmental - Austin Facility', category: 'due_diligence', pages: 48, status: 'final', uploadedDate: '2024-11-20' },
    { id: 'd_atlas_033', name: 'Phase I Environmental - Atlanta DC', category: 'due_diligence', pages: 45, status: 'final', uploadedDate: '2024-11-20' },
    { id: 'd_atlas_034', name: 'Title Report - San Jose Property', category: 'due_diligence', pages: 24, status: 'final', uploadedDate: '2024-11-25' },
    { id: 'd_atlas_035', name: 'Title Report - Austin Property', category: 'due_diligence', pages: 22, status: 'final', uploadedDate: '2024-11-25' },
    { id: 'd_atlas_036', name: 'Lien Search Report', category: 'due_diligence', pages: 15, status: 'final', uploadedDate: '2024-12-01' },
    { id: 'd_atlas_037', name: 'Litigation Search Report', category: 'due_diligence', pages: 8, status: 'final', uploadedDate: '2024-12-01' },
    { id: 'd_atlas_038', name: 'IP Search Report', category: 'due_diligence', pages: 32, status: 'final', uploadedDate: '2024-12-01' },
    
    // Financial Documents (6)
    { id: 'd_atlas_039', name: 'Audited Financial Statements (2022-2024)', category: 'financial', pages: 125, status: 'final', uploadedDate: '2024-12-05' },
    { id: 'd_atlas_040', name: 'Quality of Earnings Report', category: 'financial', pages: 68, status: 'final', uploadedDate: '2024-12-08' },
    { id: 'd_atlas_041', name: 'Net Working Capital Statement', category: 'financial', pages: 12, status: 'final', uploadedDate: '2024-12-14' },
    { id: 'd_atlas_042', name: 'Closing Date Balance Sheet', category: 'financial', pages: 8, status: 'final', uploadedDate: '2024-12-15' },
    { id: 'd_atlas_043', name: 'Funds Flow Memorandum', category: 'financial', pages: 6, status: 'final', uploadedDate: '2024-12-15' },
    { id: 'd_atlas_044', name: 'Wire Transfer Instructions', category: 'financial', pages: 4, status: 'final', uploadedDate: '2024-12-15' },
    
    // Legal Opinions & Certificates (4)
    { id: 'd_atlas_045', name: 'Legal Opinion - Seller Counsel', category: 'legal', pages: 18, status: 'final', uploadedDate: '2024-12-15' },
    { id: 'd_atlas_046', name: 'Legal Opinion - Buyer Counsel', category: 'legal', pages: 16, status: 'final', uploadedDate: '2024-12-15' },
    { id: 'd_atlas_047', name: "Officer's Certificate - Seller", category: 'legal', pages: 5, status: 'executed', uploadedDate: '2024-12-15' },
    { id: 'd_atlas_048', name: "Officer's Certificate - Buyer", category: 'legal', pages: 5, status: 'executed', uploadedDate: '2024-12-15' },
    
    // Regulatory & Third-Party Consents (4)
    { id: 'd_atlas_049', name: 'HSR Act Filing', category: 'regulatory', pages: 42, status: 'final', uploadedDate: '2024-11-15' },
    { id: 'd_atlas_050', name: 'Customer Consent - Siemens AG', category: 'regulatory', pages: 3, status: 'executed', uploadedDate: '2024-12-10' },
    { id: 'd_atlas_051', name: 'Landlord Consent - San Jose Lease', category: 'regulatory', pages: 4, status: 'executed', uploadedDate: '2024-12-12' },
    { id: 'd_atlas_052', name: 'Bank Consent - Credit Facility Payoff', category: 'regulatory', pages: 2, status: 'executed', uploadedDate: '2024-12-14' },
  ],

  capTable: [
    // Founders/Management (4)
    { id: 'ct_atlas_001', name: 'CEO & Founder', type: 'individual', ownershipPercentage: 22.5, amount: 32062500, role: 'Founder' },
    { id: 'ct_atlas_002', name: 'CTO & Co-Founder', type: 'individual', ownershipPercentage: 18.0, amount: 25650000, role: 'Co-Founder' },
    { id: 'ct_atlas_003', name: 'CFO', type: 'individual', ownershipPercentage: 3.5, amount: 4987500, role: 'Executive' },
    { id: 'ct_atlas_004', name: 'COO', type: 'individual', ownershipPercentage: 2.8, amount: 3990000, role: 'Executive' },
    
    // Institutional Investors (6)
    { id: 'ct_atlas_005', name: 'Sequoia Capital', type: 'institutional', ownershipPercentage: 15.0, amount: 21375000, role: 'Series A Lead' },
    { id: 'ct_atlas_006', name: 'Andreessen Horowitz', type: 'institutional', ownershipPercentage: 12.0, amount: 17100000, role: 'Series B Lead' },
    { id: 'ct_atlas_007', name: 'General Atlantic', type: 'institutional', ownershipPercentage: 10.0, amount: 14250000, role: 'Series C Lead' },
    { id: 'ct_atlas_008', name: 'Insight Partners', type: 'institutional', ownershipPercentage: 5.0, amount: 7125000, role: 'Co-investor' },
    { id: 'ct_atlas_009', name: 'TCV', type: 'institutional', ownershipPercentage: 3.2, amount: 4560000, role: 'Co-investor' },
    { id: 'ct_atlas_010', name: 'Siemens Ventures', type: 'institutional', ownershipPercentage: 2.5, amount: 3562500, role: 'Strategic Investor' },
    
    // Employee Stock Options (5)
    { id: 'ct_atlas_011', name: 'VP Engineering', type: 'employee', ownershipPercentage: 1.2, amount: 1710000, role: 'VP' },
    { id: 'ct_atlas_012', name: 'VP Sales', type: 'employee', ownershipPercentage: 0.9, amount: 1282500, role: 'VP' },
    { id: 'ct_atlas_013', name: 'VP Product', type: 'employee', ownershipPercentage: 0.8, amount: 1140000, role: 'VP' },
    { id: 'ct_atlas_014', name: 'Senior Director Operations', type: 'employee', ownershipPercentage: 0.5, amount: 712500, role: 'Director' },
    { id: 'ct_atlas_015', name: 'Director Finance', type: 'employee', ownershipPercentage: 0.4, amount: 570000, role: 'Director' },
    
    // Early Investors/Angels (3)
    { id: 'ct_atlas_016', name: 'Angel Investor Group', type: 'early_investor', ownershipPercentage: 1.0, amount: 1425000, role: 'Angel' },
    { id: 'ct_atlas_017', name: 'Family Office', type: 'early_investor', ownershipPercentage: 0.7, amount: 997500, role: 'Early Investor' },
    { id: 'ct_atlas_018', name: 'Strategic Advisor', type: 'early_investor', ownershipPercentage: 0.5, amount: 712500, role: 'Advisor' },
  ],

  waterfall: [
    { id: 'wf_atlas_001', name: 'Escrow Holdback', amount: 14250000, percentage: 10.0, recipients: 1, status: 'verified', description: '18-month holdback for indemnification claims' },
    { id: 'wf_atlas_002', name: 'Transaction Expenses', amount: 4275000, percentage: 3.0, recipients: 1, status: 'verified', description: 'Legal, banking, accounting fees' },
    { id: 'wf_atlas_003', name: 'Debt Repayment', amount: 28500000, percentage: 20.0, recipients: 1, status: 'active', description: 'Existing senior debt payoff' },
    { id: 'wf_atlas_004', name: 'Preferred Equity (Series C)', amount: 14250000, percentage: 10.0, recipients: 1, status: 'active', description: 'Liquidation preference' },
    { id: 'wf_atlas_005', name: 'Preferred Equity (Series B)', amount: 17100000, percentage: 12.0, recipients: 1, status: 'active', description: 'Liquidation preference' },
    { id: 'wf_atlas_006', name: 'Common Equity Distribution', amount: 64125000, percentage: 45.0, recipients: 18, status: 'pending', description: 'Pro-rata to all common holders' },
  ],

  kycSummary: {
    total: 18,
    verified: 14,
    pending: 3,
    flagged: 1,
    failed: 0,
    pep: 0,
  },
};

// ============================================================================
// PROJECT BEACON - Private Credit Deal ($89.0M)
// ============================================================================

export const PROJECT_BEACON: EnhancedDeal = {
  id: 'deal_beacon_001',
  name: 'Project BEACON',
  code: 'BEACON',
  type: 'Credit',
  status: 'ready',
  totalValue: 89000000,
  readyToDisburse: 89000000,
  readyPercentage: 100,
  closingDate: '2025-01-18',
  description: 'Unitranche Credit Facility for Beacon Healthcare Services, LLC',
  targetCompany: 'Beacon Healthcare Services, LLC',
  buyer: 'Ares Direct Lending Fund',
  sector: 'Healthcare Services',
  
  parties: [
    { id: 'p_beacon_001', name: 'Beacon Healthcare Services, LLC', type: 'seller', role: 'Borrower', kycStatus: 'verified' },
    { id: 'p_beacon_002', name: 'Ropes & Gray LLP', type: 'counsel', role: 'Borrower Counsel', kycStatus: 'verified' },
    { id: 'p_beacon_003', name: 'Ares Direct Lending Fund', type: 'lender', role: 'Lead Lender', kycStatus: 'verified' },
    { id: 'p_beacon_004', name: 'Golub Capital', type: 'lender', role: 'Co-Lender', kycStatus: 'verified' },
    { id: 'p_beacon_005', name: 'Twin Brook Capital Partners', type: 'lender', role: 'Co-Lender', kycStatus: 'verified' },
    { id: 'p_beacon_006', name: 'Paul, Weiss, Rifkind, Wharton & Garrison LLP', type: 'counsel', role: 'Lender Counsel', kycStatus: 'verified' },
    { id: 'p_beacon_007', name: 'Ares Capital Management LLC', type: 'agent', role: 'Administrative Agent', kycStatus: 'verified' },
    { id: 'p_beacon_008', name: 'Wilmington Trust, N.A.', type: 'agent', role: 'Collateral Agent', kycStatus: 'verified' },
    { id: 'p_beacon_009', name: 'Lincoln International', type: 'advisor', role: 'Financial Advisor', kycStatus: 'verified' },
    { id: 'p_beacon_010', name: 'Duff & Phelps (Kroll)', type: 'advisor', role: 'Independent Appraiser', kycStatus: 'verified' },
  ],

  documents: [
    // Credit Agreement Package (6)
    { id: 'd_beacon_001', name: 'Credit Agreement', category: 'transaction', pages: 186, status: 'executed', uploadedDate: '2024-12-20' },
    { id: 'd_beacon_002', name: 'Security Agreement', category: 'transaction', pages: 45, status: 'executed', uploadedDate: '2024-12-20' },
    { id: 'd_beacon_003', name: 'Pledge Agreement', category: 'transaction', pages: 28, status: 'executed', uploadedDate: '2024-12-20' },
    { id: 'd_beacon_004', name: 'Guaranty Agreement', category: 'transaction', pages: 22, status: 'executed', uploadedDate: '2024-12-20' },
    { id: 'd_beacon_005', name: 'Intercreditor Agreement', category: 'transaction', pages: 38, status: 'executed', uploadedDate: '2024-12-20' },
    { id: 'd_beacon_006', name: 'Fee Letter', category: 'transaction', pages: 8, status: 'executed', uploadedDate: '2024-12-20' },
    
    // Perfection Documents (8)
    { id: 'd_beacon_007', name: 'UCC-1 Financing Statement - Borrower', category: 'perfection', pages: 2, status: 'executed', uploadedDate: '2024-12-21' },
    { id: 'd_beacon_008', name: 'UCC-1 Financing Statement - Guarantor 1', category: 'perfection', pages: 2, status: 'executed', uploadedDate: '2024-12-21' },
    { id: 'd_beacon_009', name: 'UCC-1 Financing Statement - Guarantor 2', category: 'perfection', pages: 2, status: 'executed', uploadedDate: '2024-12-21' },
    { id: 'd_beacon_010', name: 'IP Security Agreement', category: 'perfection', pages: 15, status: 'executed', uploadedDate: '2024-12-21' },
    { id: 'd_beacon_011', name: 'Patent Security Agreement', category: 'perfection', pages: 8, status: 'executed', uploadedDate: '2024-12-21' },
    { id: 'd_beacon_012', name: 'Trademark Security Agreement', category: 'perfection', pages: 8, status: 'executed', uploadedDate: '2024-12-21' },
    { id: 'd_beacon_013', name: 'Copyright Security Agreement', category: 'perfection', pages: 6, status: 'executed', uploadedDate: '2024-12-21' },
    { id: 'd_beacon_014', name: 'Control Agreement - Deposit Accounts', category: 'perfection', pages: 12, status: 'executed', uploadedDate: '2024-12-21' },
    
    // Corporate Documents (8)
    { id: 'd_beacon_015', name: 'Board Resolution - Borrower', category: 'corporate', pages: 4, status: 'executed', uploadedDate: '2024-12-18' },
    { id: 'd_beacon_016', name: 'Member Consent - Borrower', category: 'corporate', pages: 3, status: 'executed', uploadedDate: '2024-12-18' },
    { id: 'd_beacon_017', name: 'Certificate of Formation', category: 'corporate', pages: 8, status: 'final', uploadedDate: '2024-12-15' },
    { id: 'd_beacon_018', name: 'Operating Agreement', category: 'corporate', pages: 24, status: 'final', uploadedDate: '2024-12-15' },
    { id: 'd_beacon_019', name: 'Good Standing Certificate - Delaware', category: 'corporate', pages: 2, status: 'final', uploadedDate: '2024-12-19' },
    { id: 'd_beacon_020', name: 'Good Standing Certificate - Florida', category: 'corporate', pages: 2, status: 'final', uploadedDate: '2024-12-19' },
    { id: 'd_beacon_021', name: 'Good Standing Certificate - Texas', category: 'corporate', pages: 2, status: 'final', uploadedDate: '2024-12-19' },
    { id: 'd_beacon_022', name: "Secretary's Certificate", category: 'corporate', pages: 3, status: 'executed', uploadedDate: '2024-12-20' },
    
    // Financial & Compliance (7)
    { id: 'd_beacon_023', name: 'Audited Financial Statements (2022-2024)', category: 'financial', pages: 142, status: 'final', uploadedDate: '2024-12-10' },
    { id: 'd_beacon_024', name: 'Interim Financial Statements (Q3 2024)', category: 'financial', pages: 28, status: 'final', uploadedDate: '2024-12-10' },
    { id: 'd_beacon_025', name: 'Borrowing Base Certificate', category: 'financial', pages: 6, status: 'final', uploadedDate: '2024-12-20' },
    { id: 'd_beacon_026', name: 'Compliance Certificate (Initial)', category: 'financial', pages: 4, status: 'executed', uploadedDate: '2024-12-20' },
    { id: 'd_beacon_027', name: 'Projections (5-year Financial Model)', category: 'financial', pages: 35, status: 'final', uploadedDate: '2024-12-12' },
    { id: 'd_beacon_028', name: 'Quality of Earnings Report', category: 'financial', pages: 58, status: 'final', uploadedDate: '2024-12-14' },
    { id: 'd_beacon_029', name: 'Funds Flow Memorandum', category: 'financial', pages: 5, status: 'final', uploadedDate: '2024-12-20' },
    
    // Legal Opinions & Certificates (5)
    { id: 'd_beacon_030', name: 'Legal Opinion - Borrower Counsel', category: 'legal', pages: 16, status: 'final', uploadedDate: '2024-12-20' },
    { id: 'd_beacon_031', name: 'Legal Opinion - Lender Counsel', category: 'legal', pages: 14, status: 'final', uploadedDate: '2024-12-20' },
    { id: 'd_beacon_032', name: "Officer's Certificate - Borrower", category: 'legal', pages: 4, status: 'executed', uploadedDate: '2024-12-20' },
    { id: 'd_beacon_033', name: 'Solvency Certificate - CFO', category: 'legal', pages: 3, status: 'executed', uploadedDate: '2024-12-20' },
    { id: 'd_beacon_034', name: 'No Default Certificate', category: 'legal', pages: 2, status: 'executed', uploadedDate: '2024-12-20' },
    
    // Third-Party Documents (5)
    { id: 'd_beacon_035', name: 'Appraisal Report - Real Estate Assets', category: 'due_diligence', pages: 48, status: 'final', uploadedDate: '2024-12-05' },
    { id: 'd_beacon_036', name: 'Appraisal Report - Equipment & FF&E', category: 'due_diligence', pages: 32, status: 'final', uploadedDate: '2024-12-05' },
    { id: 'd_beacon_037', name: 'Environmental Phase I - Primary Facility', category: 'due_diligence', pages: 52, status: 'final', uploadedDate: '2024-11-28' },
    { id: 'd_beacon_038', name: 'Insurance Certificates', category: 'due_diligence', pages: 18, status: 'final', uploadedDate: '2024-12-18' },
    { id: 'd_beacon_039', name: 'Landlord Waiver - Leased Facilities', category: 'regulatory', pages: 6, status: 'executed', uploadedDate: '2024-12-19' },
    
    // Payoff & Termination (3)
    { id: 'd_beacon_040', name: 'Payoff Letter - Existing Lender', category: 'regulatory', pages: 3, status: 'final', uploadedDate: '2024-12-19' },
    { id: 'd_beacon_041', name: 'UCC-3 Termination Statements', category: 'perfection', pages: 4, status: 'executed', uploadedDate: '2024-12-21' },
    { id: 'd_beacon_042', name: 'Lien Release Documents', category: 'perfection', pages: 5, status: 'executed', uploadedDate: '2024-12-21' },
  ],

  waterfall: [
    { id: 'wf_beacon_001', name: 'Refinance Existing Debt', amount: 52000000, percentage: 58.4, recipients: 1, status: 'verified', description: 'Payoff existing credit facilities' },
    { id: 'wf_beacon_002', name: 'Acquisition Financing', amount: 18000000, percentage: 20.2, recipients: 1, status: 'verified', description: 'Fund pending acquisition' },
    { id: 'wf_beacon_003', name: 'Working Capital', amount: 10000000, percentage: 11.2, recipients: 1, status: 'verified', description: 'General corporate purposes' },
    { id: 'wf_beacon_004', name: 'Transaction Costs', amount: 4500000, percentage: 5.1, recipients: 1, status: 'verified', description: 'Legal, banking, diligence fees' },
    { id: 'wf_beacon_005', name: 'Delayed Draw Reserve', amount: 3500000, percentage: 3.9, recipients: 1, status: 'verified', description: 'Reserved for future draws' },
    { id: 'wf_beacon_006', name: 'Cash to Balance Sheet', amount: 1000000, percentage: 1.1, recipients: 1, status: 'verified', description: 'Additional liquidity' },
  ],

  kycSummary: {
    total: 8,
    verified: 8,
    pending: 0,
    flagged: 0,
    failed: 0,
    pep: 0,
  },
};

// ============================================================================
// PROJECT CIPHER - Complex M&A Deal ($215.0M)
// ============================================================================

export const PROJECT_CIPHER: EnhancedDeal = {
  id: 'deal_cipher_001',
  name: 'Project CIPHER',
  code: 'CIPHER',
  type: 'M&A',
  status: 'setup',
  totalValue: 215000000,
  readyToDisburse: 0,
  readyPercentage: 0,
  closingDate: '2025-01-22',
  description: 'Merger with Multiple Subsidiaries - Cipher Security Solutions, Inc.',
  targetCompany: 'Cipher Security Solutions, Inc.',
  buyer: 'Thoma Bravo Fund XV, L.P.',
  sector: 'Cybersecurity / Enterprise Software',
  
  parties: [
    { id: 'p_cipher_001', name: 'Thoma Bravo Fund XV, L.P.', type: 'buyer', role: 'Buyer', kycStatus: 'pending' },
    { id: 'p_cipher_002', name: 'Simpson Thacher & Bartlett LLP', type: 'counsel', role: 'Buyer Counsel', kycStatus: 'pending' },
    { id: 'p_cipher_003', name: 'Cipher Acquisition Corp.', type: 'buyer', role: 'Merger Sub', kycStatus: 'pending' },
    { id: 'p_cipher_004', name: 'Cipher Security Solutions, Inc.', type: 'seller', role: 'Target Company', kycStatus: 'pending' },
    { id: 'p_cipher_005', name: 'Wilson Sonsini Goodrich & Rosati', type: 'counsel', role: 'Seller Counsel', kycStatus: 'pending' },
    { id: 'p_cipher_006', name: 'PricewaterhouseCoopers LLP', type: 'advisor', role: 'Seller Accountants', kycStatus: 'pending' },
    { id: 'p_cipher_007', name: 'Ernst & Young LLP', type: 'advisor', role: 'Buyer Accountants', kycStatus: 'pending' },
    { id: 'p_cipher_008', name: 'U.S. Bank National Association', type: 'agent', role: 'Escrow Agent', kycStatus: 'pending' },
    { id: 'p_cipher_009', name: 'Owl Rock Capital', type: 'lender', role: 'Debt Financing Lead', kycStatus: 'pending' },
    { id: 'p_cipher_010', name: 'Blue Owl Capital', type: 'lender', role: 'Debt Financing Co-Lender', kycStatus: 'pending' },
    { id: 'p_cipher_011', name: 'Qatalyst Partners', type: 'advisor', role: 'Investment Banker (Sell-side)', kycStatus: 'pending' },
    { id: 'p_cipher_012', name: 'Goldman Sachs', type: 'advisor', role: 'Investment Banker (Buy-side)', kycStatus: 'pending' },
    { id: 'p_cipher_013', name: 'Mandiant (Google Cloud)', type: 'consultant', role: 'Cybersecurity Consultant', kycStatus: 'pending' },
    { id: 'p_cipher_014', name: 'KPMG LLP', type: 'advisor', role: 'Tax Advisor', kycStatus: 'pending' },
    { id: 'p_cipher_015', name: 'Covington & Burling LLP', type: 'counsel', role: 'Regulatory Counsel', kycStatus: 'pending' },
  ],

  documents: [
    // Transaction Documents (12)
    { id: 'd_cipher_001', name: 'Agreement and Plan of Merger', category: 'transaction', pages: 203, status: 'draft', uploadedDate: '2024-12-28' },
    { id: 'd_cipher_002', name: 'Escrow Agreement (General Indemnification)', category: 'transaction', pages: 35, status: 'draft', uploadedDate: '2024-12-28' },
    { id: 'd_cipher_003', name: 'Escrow Agreement (R&W Insurance)', category: 'transaction', pages: 28, status: 'draft', uploadedDate: '2024-12-28' },
    { id: 'd_cipher_004', name: 'Transition Services Agreement', category: 'transaction', pages: 42, status: 'draft', uploadedDate: '2024-12-28' },
    { id: 'd_cipher_005', name: 'Employment Agreement - CEO (4 years)', category: 'transaction', pages: 24, status: 'draft', uploadedDate: '2024-12-29' },
    { id: 'd_cipher_006', name: 'Employment Agreement - CTO (4 years)', category: 'transaction', pages: 24, status: 'draft', uploadedDate: '2024-12-29' },
    { id: 'd_cipher_007', name: 'Employment Agreement - President (3 years)', category: 'transaction', pages: 22, status: 'draft', uploadedDate: '2024-12-29' },
    { id: 'd_cipher_008', name: 'Retention Bonus Agreements (15 employees)', category: 'transaction', pages: 180, status: 'draft', uploadedDate: '2024-12-29' },
    { id: 'd_cipher_009', name: 'Non-Competition Agreements - Executive Team', category: 'transaction', pages: 18, status: 'draft', uploadedDate: '2024-12-29' },
    { id: 'd_cipher_010', name: 'IP Assignment Agreement', category: 'transaction', pages: 38, status: 'draft', uploadedDate: '2024-12-29' },
    { id: 'd_cipher_011', name: 'Technology License Agreement', category: 'transaction', pages: 28, status: 'draft', uploadedDate: '2024-12-29' },
    { id: 'd_cipher_012', name: 'Customer Data Transfer Agreement', category: 'transaction', pages: 22, status: 'draft', uploadedDate: '2024-12-29' },
    
    // Disclosure Schedules (15)
    { id: 'd_cipher_013', name: 'Schedule 3.1 - Corporate Organization (5 entities)', category: 'disclosure', pages: 28, status: 'draft', uploadedDate: '2024-12-26' },
    { id: 'd_cipher_014', name: 'Schedule 3.2 - Capitalization (all entities)', category: 'disclosure', pages: 42, status: 'draft', uploadedDate: '2024-12-26' },
    { id: 'd_cipher_015', name: 'Schedule 3.3 - Financial Statements', category: 'disclosure', pages: 68, status: 'draft', uploadedDate: '2024-12-26' },
    { id: 'd_cipher_016', name: 'Schedule 3.4 - Absence of Material Changes', category: 'disclosure', pages: 12, status: 'draft', uploadedDate: '2024-12-26' },
    { id: 'd_cipher_017', name: 'Schedule 3.5 - Material Contracts (200+ contracts)', category: 'disclosure', pages: 125, status: 'draft', uploadedDate: '2024-12-26' },
    { id: 'd_cipher_018', name: 'Schedule 3.6 - Real Property (8 locations)', category: 'disclosure', pages: 32, status: 'draft', uploadedDate: '2024-12-26' },
    { id: 'd_cipher_019', name: 'Schedule 3.7 - Intellectual Property', category: 'disclosure', pages: 58, status: 'draft', uploadedDate: '2024-12-26' },
    { id: 'd_cipher_020', name: 'Schedule 3.8 - Litigation and Proceedings', category: 'disclosure', pages: 15, status: 'draft', uploadedDate: '2024-12-26' },
    { id: 'd_cipher_021', name: 'Schedule 3.9 - Regulatory Compliance', category: 'disclosure', pages: 28, status: 'draft', uploadedDate: '2024-12-26' },
    { id: 'd_cipher_022', name: 'Schedule 3.10 - Data Privacy and Security', category: 'disclosure', pages: 45, status: 'draft', uploadedDate: '2024-12-26' },
    { id: 'd_cipher_023', name: 'Schedule 3.11 - Environmental Matters', category: 'disclosure', pages: 18, status: 'draft', uploadedDate: '2024-12-26' },
    { id: 'd_cipher_024', name: 'Schedule 3.12 - Employee Benefits and ERISA', category: 'disclosure', pages: 52, status: 'draft', uploadedDate: '2024-12-26' },
    { id: 'd_cipher_025', name: 'Schedule 3.13 - Tax Matters (5 jurisdictions)', category: 'disclosure', pages: 48, status: 'draft', uploadedDate: '2024-12-26' },
    { id: 'd_cipher_026', name: 'Schedule 3.14 - Insurance Policies', category: 'disclosure', pages: 22, status: 'draft', uploadedDate: '2024-12-26' },
    { id: 'd_cipher_027', name: 'Schedule 3.15 - Government Contracts', category: 'disclosure', pages: 38, status: 'draft', uploadedDate: '2024-12-26' },
    
    // Corporate Authorization (15)
    { id: 'd_cipher_028', name: 'Board Resolution - Target Company', category: 'corporate', pages: 5, status: 'draft', uploadedDate: '2024-12-24' },
    { id: 'd_cipher_029', name: 'Stockholder Written Consent - Target', category: 'corporate', pages: 8, status: 'draft', uploadedDate: '2024-12-24' },
    { id: 'd_cipher_030', name: 'Board Resolution - Buyer', category: 'corporate', pages: 5, status: 'draft', uploadedDate: '2024-12-24' },
    { id: 'd_cipher_031', name: 'Limited Partner Consent - Buyer Fund', category: 'corporate', pages: 6, status: 'draft', uploadedDate: '2024-12-24' },
    { id: 'd_cipher_032', name: 'Board Resolution - Merger Sub', category: 'corporate', pages: 4, status: 'draft', uploadedDate: '2024-12-24' },
    { id: 'd_cipher_033', name: 'Stockholder Written Consent - Merger Sub', category: 'corporate', pages: 3, status: 'draft', uploadedDate: '2024-12-24' },
    { id: 'd_cipher_034', name: 'Certificate of Incorporation - Target', category: 'corporate', pages: 15, status: 'draft', uploadedDate: '2024-12-22' },
    { id: 'd_cipher_035', name: 'Certificate of Incorporation - Merger Sub', category: 'corporate', pages: 8, status: 'draft', uploadedDate: '2024-12-22' },
    { id: 'd_cipher_036', name: 'Bylaws - Target (Certified)', category: 'corporate', pages: 22, status: 'draft', uploadedDate: '2024-12-22' },
    { id: 'd_cipher_037', name: 'Bylaws - Merger Sub', category: 'corporate', pages: 12, status: 'draft', uploadedDate: '2024-12-22' },
    { id: 'd_cipher_038', name: 'Good Standing Certificate - Delaware (Target)', category: 'corporate', pages: 2, status: 'draft', uploadedDate: '2024-12-27' },
    { id: 'd_cipher_039', name: 'Good Standing Certificate - Virginia (Sub 1)', category: 'corporate', pages: 2, status: 'draft', uploadedDate: '2024-12-27' },
    { id: 'd_cipher_040', name: 'Foreign Qualification Certificate - California', category: 'corporate', pages: 2, status: 'draft', uploadedDate: '2024-12-27' },
    { id: 'd_cipher_041', name: 'Foreign Qualification Certificate - New York', category: 'corporate', pages: 2, status: 'draft', uploadedDate: '2024-12-27' },
    { id: 'd_cipher_042', name: "Secretary's Certificate - Target", category: 'corporate', pages: 4, status: 'draft', uploadedDate: '2024-12-28' },
    
    // Subsidiary Documents (8)
    { id: 'd_cipher_043', name: 'Certificate of Formation - Cipher Federal Systems', category: 'subsidiary', pages: 10, status: 'draft', uploadedDate: '2024-12-23' },
    { id: 'd_cipher_044', name: 'Certificate of Incorporation - Cipher EMEA Limited (UK)', category: 'subsidiary', pages: 12, status: 'draft', uploadedDate: '2024-12-23' },
    { id: 'd_cipher_045', name: 'Certificate of Incorporation - Cipher Asia Pacific', category: 'subsidiary', pages: 12, status: 'draft', uploadedDate: '2024-12-23' },
    { id: 'd_cipher_046', name: 'Certificate of Incorporation - Cipher Labs', category: 'subsidiary', pages: 10, status: 'draft', uploadedDate: '2024-12-23' },
    { id: 'd_cipher_047', name: 'Operating Agreement - Cipher Federal Systems', category: 'subsidiary', pages: 28, status: 'draft', uploadedDate: '2024-12-23' },
    { id: 'd_cipher_048', name: 'Organizational Documents - UK Subsidiary', category: 'subsidiary', pages: 32, status: 'draft', uploadedDate: '2024-12-23' },
    { id: 'd_cipher_049', name: 'Organizational Documents - Singapore Subsidiary', category: 'subsidiary', pages: 28, status: 'draft', uploadedDate: '2024-12-23' },
    { id: 'd_cipher_050', name: 'Organizational Documents - Cipher Labs', category: 'subsidiary', pages: 22, status: 'draft', uploadedDate: '2024-12-23' },
    
    // Due Diligence Reports (12)
    { id: 'd_cipher_051', name: 'Cybersecurity Assessment - Mandiant', category: 'due_diligence', pages: 85, status: 'draft', uploadedDate: '2024-12-15' },
    { id: 'd_cipher_052', name: 'Technology Stack Audit', category: 'due_diligence', pages: 62, status: 'draft', uploadedDate: '2024-12-15' },
    { id: 'd_cipher_053', name: 'Phase I Environmental - HQ (San Francisco)', category: 'due_diligence', pages: 58, status: 'draft', uploadedDate: '2024-12-10' },
    { id: 'd_cipher_054', name: 'Phase I Environmental - R&D Facility (Palo Alto)', category: 'due_diligence', pages: 52, status: 'draft', uploadedDate: '2024-12-10' },
    { id: 'd_cipher_055', name: 'Phase I Environmental - Data Center (Ashburn, VA)', category: 'due_diligence', pages: 48, status: 'draft', uploadedDate: '2024-12-10' },
    { id: 'd_cipher_056', name: 'Title Report - San Francisco Property', category: 'due_diligence', pages: 28, status: 'draft', uploadedDate: '2024-12-18' },
    { id: 'd_cipher_057', name: 'Title Report - Palo Alto Property', category: 'due_diligence', pages: 24, status: 'draft', uploadedDate: '2024-12-18' },
    { id: 'd_cipher_058', name: 'Lien Search - Parent Company', category: 'due_diligence', pages: 18, status: 'draft', uploadedDate: '2024-12-20' },
    { id: 'd_cipher_059', name: 'Lien Search - All Subsidiaries', category: 'due_diligence', pages: 22, status: 'draft', uploadedDate: '2024-12-20' },
    { id: 'd_cipher_060', name: 'Litigation Search - All Entities', category: 'due_diligence', pages: 15, status: 'draft', uploadedDate: '2024-12-20' },
    { id: 'd_cipher_061', name: 'IP Portfolio Analysis - Patent Counsel', category: 'due_diligence', pages: 72, status: 'draft', uploadedDate: '2024-12-18' },
    { id: 'd_cipher_062', name: 'Government Contracts Compliance Review', category: 'due_diligence', pages: 45, status: 'draft', uploadedDate: '2024-12-18' },
    
    // Financial Documents (6) - Note: Item 63-68 in spec, but only 6 items
    { id: 'd_cipher_063', name: 'Audited Consolidated Financial Statements (2022-2024)', category: 'financial', pages: 185, status: 'draft', uploadedDate: '2024-12-12' },
    { id: 'd_cipher_064', name: 'Quality of Earnings Report - PwC', category: 'financial', pages: 95, status: 'draft', uploadedDate: '2024-12-16' },
    { id: 'd_cipher_065', name: 'Net Working Capital Statement (Target)', category: 'financial', pages: 15, status: 'draft', uploadedDate: '2024-12-26' },
    { id: 'd_cipher_066', name: 'Closing Date Balance Sheet (Estimated)', category: 'financial', pages: 12, status: 'draft', uploadedDate: '2024-12-27' },
    { id: 'd_cipher_067', name: 'Tax Structure Memorandum - KPMG', category: 'financial', pages: 38, status: 'draft', uploadedDate: '2024-12-20' },
    { id: 'd_cipher_068', name: 'Funds Flow Memorandum', category: 'financial', pages: 8, status: 'draft', uploadedDate: '2024-12-28' },
  ],

  capTable: [
    // Founders/Management (6)
    { id: 'ct_cipher_001', name: 'CEO & Founder', type: 'individual', ownershipPercentage: 18.5, amount: 39775000, role: 'Founder' },
    { id: 'ct_cipher_002', name: 'CTO & Co-Founder', type: 'individual', ownershipPercentage: 15.2, amount: 32680000, role: 'Co-Founder' },
    { id: 'ct_cipher_003', name: 'President', type: 'individual', ownershipPercentage: 4.5, amount: 9675000, role: 'Executive' },
    { id: 'ct_cipher_004', name: 'CFO', type: 'individual', ownershipPercentage: 3.2, amount: 6880000, role: 'Executive' },
    { id: 'ct_cipher_005', name: 'Chief Product Officer', type: 'individual', ownershipPercentage: 2.8, amount: 6020000, role: 'Executive' },
    { id: 'ct_cipher_006', name: 'Chief Revenue Officer', type: 'individual', ownershipPercentage: 2.1, amount: 4515000, role: 'Executive' },
    
    // Institutional Investors (8)
    { id: 'ct_cipher_007', name: 'Accel Partners', type: 'institutional', ownershipPercentage: 12.5, amount: 26875000, role: 'Series A Lead' },
    { id: 'ct_cipher_008', name: 'Lightspeed Venture Partners', type: 'institutional', ownershipPercentage: 10.0, amount: 21500000, role: 'Series B Lead' },
    { id: 'ct_cipher_009', name: 'Insight Partners', type: 'institutional', ownershipPercentage: 8.5, amount: 18275000, role: 'Series C Lead' },
    { id: 'ct_cipher_010', name: 'Silver Lake', type: 'institutional', ownershipPercentage: 7.0, amount: 15050000, role: 'Series D Lead' },
    { id: 'ct_cipher_011', name: 'Bessemer Venture Partners', type: 'institutional', ownershipPercentage: 4.5, amount: 9675000, role: 'Co-investor' },
    { id: 'ct_cipher_012', name: 'Index Ventures', type: 'institutional', ownershipPercentage: 3.8, amount: 8170000, role: 'Co-investor' },
    { id: 'ct_cipher_013', name: 'Cisco Investments', type: 'institutional', ownershipPercentage: 2.5, amount: 5375000, role: 'Strategic' },
    { id: 'ct_cipher_014', name: 'Intel Capital', type: 'institutional', ownershipPercentage: 2.0, amount: 4300000, role: 'Strategic' },
    
    // Employee Stock Options (7)
    { id: 'ct_cipher_015', name: 'VP Engineering', type: 'employee', ownershipPercentage: 1.5, amount: 3225000, role: 'VP' },
    { id: 'ct_cipher_016', name: 'VP Sales', type: 'employee', ownershipPercentage: 1.2, amount: 2580000, role: 'VP' },
    { id: 'ct_cipher_017', name: 'VP Product', type: 'employee', ownershipPercentage: 1.0, amount: 2150000, role: 'VP' },
    { id: 'ct_cipher_018', name: 'VP Marketing', type: 'employee', ownershipPercentage: 0.8, amount: 1720000, role: 'VP' },
    { id: 'ct_cipher_019', name: 'Senior Director R&D', type: 'employee', ownershipPercentage: 0.6, amount: 1290000, role: 'Director' },
    { id: 'ct_cipher_020', name: 'Director Customer Success', type: 'employee', ownershipPercentage: 0.5, amount: 1075000, role: 'Director' },
    { id: 'ct_cipher_021', name: 'Director Operations', type: 'employee', ownershipPercentage: 0.4, amount: 860000, role: 'Director' },
    
    // Early Investors/Others (3)
    { id: 'ct_cipher_022', name: 'Y Combinator', type: 'early_investor', ownershipPercentage: 0.8, amount: 1720000, role: 'Accelerator' },
    { id: 'ct_cipher_023', name: 'Angel Syndicate', type: 'early_investor', ownershipPercentage: 0.6, amount: 1290000, role: 'Angel' },
    { id: 'ct_cipher_024', name: 'Strategic Advisor', type: 'early_investor', ownershipPercentage: 0.3, amount: 645000, role: 'Advisor' },
  ],

  waterfall: [
    { id: 'wf_cipher_001', name: 'Escrow Holdback (General)', amount: 21500000, percentage: 10.0, recipients: 1, status: 'pending', description: '18-month indemnification escrow' },
    { id: 'wf_cipher_002', name: 'Escrow Holdback (R&W Insurance)', amount: 6450000, percentage: 3.0, recipients: 1, status: 'pending', description: '12-month retention' },
    { id: 'wf_cipher_003', name: 'Transaction Expenses', amount: 8600000, percentage: 4.0, recipients: 1, status: 'pending', description: 'Legal, banking, accounting' },
    { id: 'wf_cipher_004', name: 'Debt Repayment', amount: 32250000, percentage: 15.0, recipients: 1, status: 'pending', description: 'Existing credit facilities' },
    { id: 'wf_cipher_005', name: 'Series D Preferred', amount: 15050000, percentage: 7.0, recipients: 1, status: 'pending', description: 'Liquidation preference' },
    { id: 'wf_cipher_006', name: 'Series C Preferred', amount: 18275000, percentage: 8.5, recipients: 1, status: 'pending', description: 'Liquidation preference' },
    { id: 'wf_cipher_007', name: 'Series B Preferred', amount: 21500000, percentage: 10.0, recipients: 1, status: 'pending', description: 'Liquidation preference' },
    { id: 'wf_cipher_008', name: 'Common Equity Distribution', amount: 91375000, percentage: 42.5, recipients: 24, status: 'pending', description: 'Pro-rata distribution' },
  ],

  kycSummary: {
    total: 29,
    verified: 0,
    pending: 29,
    flagged: 0,
    failed: 0,
    pep: 0,
  },
};

// Export all deals as an array
export const ENHANCED_DEALS: EnhancedDeal[] = [
  PROJECT_ATLAS,
  PROJECT_BEACON,
  PROJECT_CIPHER,
];

// Helper function to get deal by code
export const getDealByCode = (code: string): EnhancedDeal | undefined => {
  return ENHANCED_DEALS.find(deal => deal.code === code);
};

// Helper function to get deal by ID
export const getDealById = (id: string): EnhancedDeal | undefined => {
  return ENHANCED_DEALS.find(deal => deal.id === id);
};

// Export summary statistics
export const ENHANCED_DEALS_SUMMARY = {
  totalDeals: ENHANCED_DEALS.length,
  totalValue: ENHANCED_DEALS.reduce((sum, deal) => sum + deal.totalValue, 0),
  totalParties: ENHANCED_DEALS.reduce((sum, deal) => sum + deal.parties.length, 0),
  totalDocuments: ENHANCED_DEALS.reduce((sum, deal) => sum + deal.documents.length, 0),
  totalCapTableEntries: ENHANCED_DEALS.reduce((sum, deal) => sum + (deal.capTable?.length || 0), 0),
  averageDocumentsPerDeal: Math.round(ENHANCED_DEALS.reduce((sum, deal) => sum + deal.documents.length, 0) / ENHANCED_DEALS.length),
  averagePartiesPerDeal: Math.round(ENHANCED_DEALS.reduce((sum, deal) => sum + deal.parties.length, 0) / ENHANCED_DEALS.length),
};
