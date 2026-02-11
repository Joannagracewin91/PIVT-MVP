/**
 * Real-World Based Mock Deals for PIVT Platform
 * 
 * These mock deals are modeled after actual upper middle market transactions
 * from SEC filings and public announcements. Names and specific details have
 * been fictionalized while maintaining realistic structures.
 * 
 * Based on research from:
 * - Smartsheet/Blackstone/Vista ($8.4B software acquisition)
 * - Secureworks/Sophos/Thoma Bravo ($859M cybersecurity M&A)
 * - Jamf/Francisco Partners ($2.2B enterprise software)
 * - Various private credit facilities from SEC filings
 */

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface RealWorldDeal {
  id: string;
  name: string;
  code: string;
  type: 'M&A' | 'Credit' | 'Treasury';
  subType: string;
  status: 'setup' | 'active' | 'ready' | 'closed';
  totalValue: number;
  readyToDisburse: number;
  readyPercentage: number;
  closingDate: string;
  announcementDate: string;
  description: string;
  targetCompany: TargetCompany;
  buyer: BuyerEntity;
  sector: string;
  parties: DealParty[];
  documents: DealDocument[];
  capTable: CapTableEntry[];
  waterfall: WaterfallTier[];
  kycSummary: KYCSummary;
  timeline: DealMilestone[];
  financials: DealFinancials;
  regulatoryItems: RegulatoryItem[];
}

export interface TargetCompany {
  name: string;
  legalName: string;
  jurisdiction: string;
  ticker?: string;
  exchange?: string;
  headquarters: string;
  employees: number;
  foundedYear: number;
  description: string;
}

export interface BuyerEntity {
  name: string;
  legalName: string;
  type: 'PE Fund' | 'Strategic' | 'Consortium' | 'Lender Syndicate';
  sponsor?: string;
  fundSize?: number;
  aum?: number;
}

export interface DealParty {
  id: string;
  name: string;
  legalName: string;
  type: 'buyer' | 'seller' | 'target' | 'lender' | 'agent' | 'counsel' | 'advisor' | 'consultant' | 'investor' | 'guarantor' | 'escrow_agent' | 'paying_agent';
  role: string;
  category: 'Principal' | 'Advisor' | 'Agent' | 'Lender' | 'Other';
  kycStatus: 'verified' | 'pending' | 'flagged' | 'failed' | 'not_started';
  jurisdiction: string;
  contactName?: string;
  contactEmail?: string;
  contactPhone?: string;
  address?: string;
  ownershipPercentage?: number;
}

export interface DealDocument {
  id: string;
  name: string;
  category: DocumentCategory;
  subcategory: string;
  pages: number;
  status: 'draft' | 'review' | 'final' | 'executed' | 'filed' | 'pending';
  version: string;
  uploadedDate: string;
  executedDate?: string;
  filedDate?: string;
  signatories?: string[];
  description?: string;
}

export type DocumentCategory = 
  | 'transaction'
  | 'disclosure'
  | 'corporate'
  | 'due_diligence'
  | 'financial'
  | 'legal'
  | 'regulatory'
  | 'perfection'
  | 'subsidiary'
  | 'employment'
  | 'tax'
  | 'insurance'
  | 'real_property'
  | 'ip'
  | 'environmental'
  | 'financing';

export interface CapTableEntry {
  id: string;
  name: string;
  legalName: string;
  type: 'founder' | 'executive' | 'employee' | 'institutional' | 'strategic' | 'angel' | 'esop' | 'other';
  securityType: 'common' | 'preferred_a' | 'preferred_b' | 'preferred_c' | 'preferred_d' | 'options' | 'warrants' | 'rsu' | 'psu';
  sharesOwned: number;
  ownershipPercentage: number;
  grossProceeds: number;
  escrowHoldback: number;
  expenseAllocation: number;
  netProceeds: number;
  taxWithholding?: number;
  kycStatus: 'verified' | 'pending' | 'flagged' | 'failed';
  bankVerified: boolean;
  role?: string;
  vestingStatus?: 'fully_vested' | 'partially_vested' | 'unvested';
}

export interface WaterfallTier {
  id: string;
  priority: number;
  name: string;
  type: 'escrow' | 'expense' | 'debt' | 'preferred' | 'common' | 'earnout' | 'holdback' | 'tax';
  amount: number;
  percentage: number;
  recipients: number;
  status: 'verified' | 'active' | 'pending' | 'blocked' | 'complete';
  description: string;
  paymentMethod?: 'wire' | 'check' | 'ach' | 'escrow_release';
  expectedPaymentDate?: string;
  conditions?: string[];
}

export interface KYCSummary {
  total: number;
  verified: number;
  pending: number;
  flagged: number;
  failed: number;
  notStarted: number;
  pep: number;
  sanctionsHits: number;
  adverseMedia: number;
}

export interface DealMilestone {
  id: string;
  name: string;
  date: string;
  status: 'completed' | 'in_progress' | 'pending' | 'blocked';
  description: string;
  responsible?: string;
}

export interface DealFinancials {
  purchasePrice: number;
  equityValue: number;
  enterpriseValue: number;
  netDebt: number;
  workingCapitalTarget: number;
  workingCapitalAdjustment?: number;
  escrowAmount: number;
  escrowPercentage: number;
  transactionExpenses: number;
  debtPayoff?: number;
  cashOnHand?: number;
  ltmRevenue?: number;
  ltmEbitda?: number;
  revenueMultiple?: number;
  ebitdaMultiple?: number;
}

export interface RegulatoryItem {
  id: string;
  name: string;
  type: 'HSR' | 'CFIUS' | 'SEC' | 'State' | 'Foreign' | 'Industry';
  status: 'not_filed' | 'filed' | 'under_review' | 'second_request' | 'approved' | 'cleared';
  filingDate?: string;
  expectedClearanceDate?: string;
  notes?: string;
}

// ============================================================================
// DEAL 1: PROJECT ATLAS - PE Software Acquisition (Based on Smartsheet/Blackstone)
// ============================================================================

export const PROJECT_ATLAS: RealWorldDeal = {
  id: 'deal_atlas_2025_001',
  name: 'Project ATLAS',
  code: 'ATLAS',
  type: 'M&A',
  subType: 'Stock Purchase - Take Private',
  status: 'active',
  totalValue: 142500000,
  readyToDisburse: 109650000,
  readyPercentage: 77,
  closingDate: '2025-01-15',
  announcementDate: '2024-09-24',
  description: 'Take-private acquisition of Atlas Workflow Systems, Inc., a leading B2B SaaS company specializing in enterprise project management and collaboration software.',
  
  targetCompany: {
    name: 'Atlas Workflow Systems',
    legalName: 'Atlas Workflow Systems, Inc.',
    jurisdiction: 'Delaware',
    ticker: 'AWSI',
    exchange: 'NASDAQ',
    headquarters: 'Bellevue, Washington',
    employees: 3200,
    foundedYear: 2006,
    description: 'Enterprise project management and workflow automation platform serving Fortune 500 companies'
  },
  
  buyer: {
    name: 'Summit Growth Partners',
    legalName: 'Summit Growth Partners IV, L.P.',
    type: 'Consortium',
    sponsor: 'Summit Capital Management',
    fundSize: 8500000000,
    aum: 42000000000
  },
  
  sector: 'Enterprise Software / SaaS',
  
  parties: [
    // Principals
    { id: 'p_atlas_001', name: 'Summit Growth Partners IV, L.P.', legalName: 'Summit Growth Partners IV, L.P.', type: 'buyer', role: 'Lead Buyer', category: 'Principal', kycStatus: 'verified', jurisdiction: 'Delaware' },
    { id: 'p_atlas_002', name: 'Meridian Technology Partners', legalName: 'Meridian Technology Partners Management, LLC', type: 'buyer', role: 'Co-Investor', category: 'Principal', kycStatus: 'verified', jurisdiction: 'Delaware' },
    { id: 'p_atlas_003', name: 'Atlas Parent, Inc.', legalName: 'Atlas Parent, Inc.', type: 'buyer', role: 'Parent Entity', category: 'Principal', kycStatus: 'verified', jurisdiction: 'Delaware' },
    { id: 'p_atlas_004', name: 'Atlas Merger Sub, Inc.', legalName: 'Atlas Merger Sub, Inc.', type: 'buyer', role: 'Merger Subsidiary', category: 'Principal', kycStatus: 'verified', jurisdiction: 'Washington' },
    { id: 'p_atlas_005', name: 'Atlas Workflow Systems, Inc.', legalName: 'Atlas Workflow Systems, Inc.', type: 'target', role: 'Target Company', category: 'Principal', kycStatus: 'verified', jurisdiction: 'Delaware' },
    { id: 'p_atlas_006', name: 'Sovereign Wealth Fund Alpha', legalName: 'Alpha Investment Authority Holdings Ltd.', type: 'investor', role: 'Minority Co-Investor', category: 'Principal', kycStatus: 'verified', jurisdiction: 'Abu Dhabi' },
    
    // Buyer Advisors
    { id: 'p_atlas_007', name: 'Kirkland & Ellis LLP', legalName: 'Kirkland & Ellis LLP', type: 'counsel', role: 'Buyer Legal Counsel', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'Illinois', contactName: 'Michael Chen', contactEmail: 'mchen@kirkland.com' },
    { id: 'p_atlas_008', name: 'Goldman Sachs & Co.', legalName: 'Goldman Sachs & Co. LLC', type: 'advisor', role: 'Buyer Financial Advisor', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'New York' },
    { id: 'p_atlas_009', name: 'Deloitte & Touche LLP', legalName: 'Deloitte & Touche LLP', type: 'advisor', role: 'Buyer Accounting Advisor', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'New York' },
    { id: 'p_atlas_010', name: 'Bain & Company', legalName: 'Bain & Company, Inc.', type: 'consultant', role: 'Commercial Due Diligence', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'Massachusetts' },
    
    // Seller/Target Advisors
    { id: 'p_atlas_011', name: 'Latham & Watkins LLP', legalName: 'Latham & Watkins LLP', type: 'counsel', role: 'Target Legal Counsel', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'California' },
    { id: 'p_atlas_012', name: 'Morgan Stanley', legalName: 'Morgan Stanley & Co. LLC', type: 'advisor', role: 'Target Financial Advisor', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'New York' },
    { id: 'p_atlas_013', name: 'PricewaterhouseCoopers LLP', legalName: 'PricewaterhouseCoopers LLP', type: 'advisor', role: 'Target Accountants', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'New York' },
    { id: 'p_atlas_014', name: 'Qatalyst Partners', legalName: 'Qatalyst Partners LP', type: 'advisor', role: 'Target Strategic Advisor', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'California' },
    
    // Financing Parties
    { id: 'p_atlas_015', name: 'Ares Capital Corporation', legalName: 'Ares Capital Corporation', type: 'lender', role: 'Lead Debt Arranger', category: 'Lender', kycStatus: 'verified', jurisdiction: 'Maryland' },
    { id: 'p_atlas_016', name: 'Owl Rock Capital', legalName: 'Blue Owl Capital Corporation', type: 'lender', role: 'Co-Lender', category: 'Lender', kycStatus: 'pending', jurisdiction: 'Delaware' },
    { id: 'p_atlas_017', name: 'Golub Capital', legalName: 'Golub Capital BDC, Inc.', type: 'lender', role: 'Co-Lender', category: 'Lender', kycStatus: 'verified', jurisdiction: 'Delaware' },
    { id: 'p_atlas_018', name: 'HPS Investment Partners', legalName: 'HPS Investment Partners, LLC', type: 'lender', role: 'Co-Lender', category: 'Lender', kycStatus: 'verified', jurisdiction: 'New York' },
    
    // Agents
    { id: 'p_atlas_019', name: 'Wilmington Trust', legalName: 'Wilmington Trust, National Association', type: 'escrow_agent', role: 'Escrow Agent', category: 'Agent', kycStatus: 'verified', jurisdiction: 'Delaware' },
    { id: 'p_atlas_020', name: 'Computershare', legalName: 'Computershare Trust Company, N.A.', type: 'paying_agent', role: 'Paying Agent / Exchange Agent', category: 'Agent', kycStatus: 'verified', jurisdiction: 'Colorado' },
    { id: 'p_atlas_021', name: 'JPMorgan Chase Bank', legalName: 'JPMorgan Chase Bank, N.A.', type: 'agent', role: 'Administrative Agent (Debt)', category: 'Agent', kycStatus: 'verified', jurisdiction: 'New York' },
    
    // Other Advisors
    { id: 'p_atlas_022', name: 'Marsh McLennan', legalName: 'Marsh & McLennan Companies, Inc.', type: 'advisor', role: 'Insurance Broker', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'New York' },
    { id: 'p_atlas_023', name: 'ERM Group', legalName: 'Environmental Resources Management', type: 'consultant', role: 'Environmental Consultant', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'Pennsylvania' },
    { id: 'p_atlas_024', name: 'Kroll', legalName: 'Kroll, LLC', type: 'consultant', role: 'Cybersecurity Due Diligence', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'New York' },
    { id: 'p_atlas_025', name: 'First American Title', legalName: 'First American Title Insurance Company', type: 'agent', role: 'Title Insurance', category: 'Agent', kycStatus: 'verified', jurisdiction: 'California' },
    { id: 'p_atlas_026', name: 'KPMG LLP', legalName: 'KPMG LLP', type: 'advisor', role: 'Tax Advisor', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'New York' },
    { id: 'p_atlas_027', name: 'Innisfree M&A', legalName: 'Innisfree M&A Incorporated', type: 'advisor', role: 'Proxy Solicitor', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'New York' },
    { id: 'p_atlas_028', name: 'Joele Frank', legalName: 'Joele Frank, Wilkinson Brimmer Katcher', type: 'advisor', role: 'Public Relations', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'New York' },
  ],
  
  documents: [
    // Transaction Documents (15)
    { id: 'd_atlas_001', name: 'Agreement and Plan of Merger', category: 'transaction', subcategory: 'Definitive Agreement', pages: 203, status: 'executed', version: '1.0', uploadedDate: '2024-09-24', executedDate: '2024-09-24', signatories: ['Summit Growth Partners IV, L.P.', 'Atlas Parent, Inc.', 'Atlas Merger Sub, Inc.', 'Atlas Workflow Systems, Inc.'], description: 'Primary merger agreement governing the take-private transaction' },
    { id: 'd_atlas_002', name: 'First Amendment to Merger Agreement', category: 'transaction', subcategory: 'Amendment', pages: 12, status: 'executed', version: '1.0', uploadedDate: '2024-11-15', executedDate: '2024-11-15', description: 'Amendment extending outside date and adjusting working capital provisions' },
    { id: 'd_atlas_003', name: 'Escrow Agreement', category: 'transaction', subcategory: 'Escrow', pages: 45, status: 'executed', version: '1.0', uploadedDate: '2024-12-10', executedDate: '2024-12-10', signatories: ['Wilmington Trust, N.A.', 'Atlas Parent, Inc.', 'Stockholder Representative'], description: 'General indemnification escrow agreement - 18 month holdback' },
    { id: 'd_atlas_004', name: 'R&W Insurance Escrow Agreement', category: 'transaction', subcategory: 'Escrow', pages: 28, status: 'executed', version: '1.0', uploadedDate: '2024-12-10', executedDate: '2024-12-10', description: 'Representations and warranties insurance escrow - 12 month retention' },
    { id: 'd_atlas_005', name: 'Paying Agent Agreement', category: 'transaction', subcategory: 'Agent Agreement', pages: 22, status: 'executed', version: '1.0', uploadedDate: '2024-12-12', executedDate: '2024-12-12', description: 'Agreement with Computershare for payment processing' },
    { id: 'd_atlas_006', name: 'Letter of Transmittal', category: 'transaction', subcategory: 'Closing Document', pages: 8, status: 'final', version: '1.0', uploadedDate: '2024-12-15', description: 'Form for stockholders to submit shares for payment' },
    { id: 'd_atlas_007', name: 'Stockholder Support Agreement', category: 'transaction', subcategory: 'Support Agreement', pages: 18, status: 'executed', version: '1.0', uploadedDate: '2024-09-24', executedDate: '2024-09-24', description: 'Voting agreement with major stockholders (35% committed)' },
    { id: 'd_atlas_008', name: 'Transition Services Agreement', category: 'transaction', subcategory: 'Ancillary Agreement', pages: 42, status: 'executed', version: '1.0', uploadedDate: '2024-12-20', executedDate: '2024-12-20', description: '12-month TSA for IT, HR, and finance services' },
    { id: 'd_atlas_009', name: 'Equity Commitment Letter', category: 'financing', subcategory: 'Commitment Letter', pages: 15, status: 'executed', version: '1.0', uploadedDate: '2024-09-24', executedDate: '2024-09-24', description: 'Summit Growth Partners equity commitment - $85M' },
    { id: 'd_atlas_010', name: 'Debt Commitment Letter', category: 'financing', subcategory: 'Commitment Letter', pages: 38, status: 'executed', version: '1.0', uploadedDate: '2024-09-24', executedDate: '2024-09-24', description: 'Ares-led debt financing commitment - $65M' },
    { id: 'd_atlas_011', name: 'Limited Guarantee', category: 'transaction', subcategory: 'Guarantee', pages: 12, status: 'executed', version: '1.0', uploadedDate: '2024-09-24', executedDate: '2024-09-24', description: 'Summit GP limited guarantee for reverse termination fee' },
    { id: 'd_atlas_012', name: 'Confidentiality Agreement', category: 'transaction', subcategory: 'NDA', pages: 8, status: 'executed', version: '1.0', uploadedDate: '2024-06-15', executedDate: '2024-06-15', description: 'Original NDA with standstill provisions' },
    { id: 'd_atlas_013', name: 'Exclusivity Agreement', category: 'transaction', subcategory: 'Process Agreement', pages: 6, status: 'executed', version: '1.0', uploadedDate: '2024-08-20', executedDate: '2024-08-20', description: '45-day exclusivity period agreement' },
    { id: 'd_atlas_014', name: 'Funds Flow Memorandum', category: 'transaction', subcategory: 'Closing Document', pages: 12, status: 'final', version: '2.1', uploadedDate: '2025-01-10', description: 'Detailed closing funds flow with wire instructions' },
    { id: 'd_atlas_015', name: 'Closing Checklist', category: 'transaction', subcategory: 'Closing Document', pages: 28, status: 'final', version: '3.0', uploadedDate: '2025-01-12', description: 'Master closing checklist with 247 items' },
    
    // Disclosure Schedules (18)
    { id: 'd_atlas_016', name: 'Disclosure Schedules - Complete', category: 'disclosure', subcategory: 'Master Schedule', pages: 385, status: 'final', version: '2.0', uploadedDate: '2024-12-01', description: 'Complete disclosure schedules to merger agreement' },
    { id: 'd_atlas_017', name: 'Schedule 3.1 - Corporate Organization', category: 'disclosure', subcategory: 'Organization', pages: 28, status: 'final', version: '1.0', uploadedDate: '2024-11-15', description: 'Corporate structure chart and subsidiary list' },
    { id: 'd_atlas_018', name: 'Schedule 3.2 - Capitalization', category: 'disclosure', subcategory: 'Capitalization', pages: 45, status: 'final', version: '1.0', uploadedDate: '2024-11-15', description: 'Complete cap table with all securities' },
    { id: 'd_atlas_019', name: 'Schedule 3.3 - Financial Statements', category: 'disclosure', subcategory: 'Financial', pages: 68, status: 'final', version: '1.0', uploadedDate: '2024-11-15', description: 'Audited financials and interim statements' },
    { id: 'd_atlas_020', name: 'Schedule 3.4 - Absence of Changes', category: 'disclosure', subcategory: 'MAE', pages: 15, status: 'final', version: '1.0', uploadedDate: '2024-11-15', description: 'Material changes since balance sheet date' },
    { id: 'd_atlas_021', name: 'Schedule 3.5 - Material Contracts', category: 'disclosure', subcategory: 'Contracts', pages: 125, status: 'final', version: '1.0', uploadedDate: '2024-11-15', description: 'List of 847 material contracts with summaries' },
    { id: 'd_atlas_022', name: 'Schedule 3.6 - Real Property', category: 'disclosure', subcategory: 'Real Estate', pages: 32, status: 'final', version: '1.0', uploadedDate: '2024-11-15', description: '12 leased locations across US and international' },
    { id: 'd_atlas_023', name: 'Schedule 3.7 - Intellectual Property', category: 'disclosure', subcategory: 'IP', pages: 58, status: 'final', version: '1.0', uploadedDate: '2024-11-15', description: '156 patents, 89 trademarks, software licenses' },
    { id: 'd_atlas_024', name: 'Schedule 3.8 - Litigation', category: 'disclosure', subcategory: 'Litigation', pages: 22, status: 'final', version: '1.0', uploadedDate: '2024-11-15', description: 'Pending and threatened litigation matters' },
    { id: 'd_atlas_025', name: 'Schedule 3.9 - Compliance with Laws', category: 'disclosure', subcategory: 'Compliance', pages: 35, status: 'final', version: '1.0', uploadedDate: '2024-11-15', description: 'Regulatory compliance status and permits' },
    { id: 'd_atlas_026', name: 'Schedule 3.10 - Environmental Matters', category: 'disclosure', subcategory: 'Environmental', pages: 18, status: 'final', version: '1.0', uploadedDate: '2024-11-15', description: 'Environmental compliance and Phase I summaries' },
    { id: 'd_atlas_027', name: 'Schedule 3.11 - Employee Benefits', category: 'disclosure', subcategory: 'Benefits', pages: 52, status: 'final', version: '1.0', uploadedDate: '2024-11-15', description: 'All benefit plans and ERISA compliance' },
    { id: 'd_atlas_028', name: 'Schedule 3.12 - Tax Matters', category: 'disclosure', subcategory: 'Tax', pages: 42, status: 'final', version: '1.0', uploadedDate: '2024-11-15', description: 'Tax returns, audits, and positions' },
    { id: 'd_atlas_029', name: 'Schedule 3.13 - Insurance', category: 'disclosure', subcategory: 'Insurance', pages: 28, status: 'final', version: '1.0', uploadedDate: '2024-11-15', description: 'All insurance policies and coverage' },
    { id: 'd_atlas_030', name: 'Schedule 3.14 - Data Privacy', category: 'disclosure', subcategory: 'Privacy', pages: 45, status: 'final', version: '1.0', uploadedDate: '2024-11-15', description: 'GDPR, CCPA, and data security compliance' },
    { id: 'd_atlas_031', name: 'Schedule 3.15 - Government Contracts', category: 'disclosure', subcategory: 'Government', pages: 38, status: 'final', version: '1.0', uploadedDate: '2024-11-15', description: 'Federal and state government contracts' },
    { id: 'd_atlas_032', name: 'Schedule 3.16 - Related Party Transactions', category: 'disclosure', subcategory: 'Related Party', pages: 12, status: 'final', version: '1.0', uploadedDate: '2024-11-15', description: 'Affiliate transactions and conflicts' },
    { id: 'd_atlas_033', name: 'Schedule 3.17 - Customers and Suppliers', category: 'disclosure', subcategory: 'Commercial', pages: 35, status: 'final', version: '1.0', uploadedDate: '2024-11-15', description: 'Top 50 customers and key suppliers' },
    
    // Corporate Authorization (15)
    { id: 'd_atlas_034', name: 'Board Resolution - Target', category: 'corporate', subcategory: 'Board Action', pages: 8, status: 'executed', version: '1.0', uploadedDate: '2024-09-24', executedDate: '2024-09-24', description: 'Target board approval of merger' },
    { id: 'd_atlas_035', name: 'Special Committee Resolution', category: 'corporate', subcategory: 'Board Action', pages: 6, status: 'executed', version: '1.0', uploadedDate: '2024-09-24', executedDate: '2024-09-24', description: 'Special committee recommendation' },
    { id: 'd_atlas_036', name: 'Board Resolution - Parent', category: 'corporate', subcategory: 'Board Action', pages: 5, status: 'executed', version: '1.0', uploadedDate: '2024-09-24', executedDate: '2024-09-24', description: 'Parent board approval' },
    { id: 'd_atlas_037', name: 'Board Resolution - Merger Sub', category: 'corporate', subcategory: 'Board Action', pages: 4, status: 'executed', version: '1.0', uploadedDate: '2024-09-24', executedDate: '2024-09-24', description: 'Merger sub board approval' },
    { id: 'd_atlas_038', name: 'LP Consent - Summit Fund IV', category: 'corporate', subcategory: 'LP Consent', pages: 6, status: 'executed', version: '1.0', uploadedDate: '2024-09-20', executedDate: '2024-09-20', description: 'Limited partner consent for investment' },
    { id: 'd_atlas_039', name: 'Certificate of Incorporation - Target', category: 'corporate', subcategory: 'Charter Document', pages: 18, status: 'final', version: '1.0', uploadedDate: '2024-08-15', description: 'Restated certificate of incorporation' },
    { id: 'd_atlas_040', name: 'Bylaws - Target', category: 'corporate', subcategory: 'Charter Document', pages: 24, status: 'final', version: '1.0', uploadedDate: '2024-08-15', description: 'Amended and restated bylaws' },
    { id: 'd_atlas_041', name: 'Certificate of Incorporation - Parent', category: 'corporate', subcategory: 'Charter Document', pages: 12, status: 'final', version: '1.0', uploadedDate: '2024-09-20', description: 'Parent entity certificate' },
    { id: 'd_atlas_042', name: 'Certificate of Incorporation - Merger Sub', category: 'corporate', subcategory: 'Charter Document', pages: 8, status: 'final', version: '1.0', uploadedDate: '2024-09-20', description: 'Merger sub certificate' },
    { id: 'd_atlas_043', name: 'Good Standing - Delaware (Target)', category: 'corporate', subcategory: 'Good Standing', pages: 2, status: 'final', version: '1.0', uploadedDate: '2025-01-08', description: 'Delaware good standing certificate' },
    { id: 'd_atlas_044', name: 'Good Standing - Washington (Target)', category: 'corporate', subcategory: 'Good Standing', pages: 2, status: 'final', version: '1.0', uploadedDate: '2025-01-08', description: 'Washington foreign qualification' },
    { id: 'd_atlas_045', name: 'Good Standing - California (Target)', category: 'corporate', subcategory: 'Good Standing', pages: 2, status: 'final', version: '1.0', uploadedDate: '2025-01-08', description: 'California foreign qualification' },
    { id: 'd_atlas_046', name: 'Secretary Certificate - Target', category: 'corporate', subcategory: 'Officer Certificate', pages: 5, status: 'executed', version: '1.0', uploadedDate: '2025-01-14', executedDate: '2025-01-14', description: 'Secretary certificate with incumbency' },
    { id: 'd_atlas_047', name: 'Officer Certificate - Target', category: 'corporate', subcategory: 'Officer Certificate', pages: 4, status: 'executed', version: '1.0', uploadedDate: '2025-01-14', executedDate: '2025-01-14', description: 'CEO/CFO bring-down certificate' },
    { id: 'd_atlas_048', name: 'Officer Certificate - Parent', category: 'corporate', subcategory: 'Officer Certificate', pages: 4, status: 'executed', version: '1.0', uploadedDate: '2025-01-14', executedDate: '2025-01-14', description: 'Parent officer certificate' },
    
    // SEC Filings (8)
    { id: 'd_atlas_049', name: 'Form 8-K - Merger Announcement', category: 'regulatory', subcategory: 'SEC Filing', pages: 15, status: 'filed', version: '1.0', uploadedDate: '2024-09-24', filedDate: '2024-09-24', description: 'Initial merger announcement 8-K' },
    { id: 'd_atlas_050', name: 'Preliminary Proxy Statement (PREM14A)', category: 'regulatory', subcategory: 'SEC Filing', pages: 285, status: 'filed', version: '1.0', uploadedDate: '2024-10-15', filedDate: '2024-10-15', description: 'Preliminary proxy statement' },
    { id: 'd_atlas_051', name: 'Definitive Proxy Statement (DEFM14A)', category: 'regulatory', subcategory: 'SEC Filing', pages: 312, status: 'filed', version: '1.0', uploadedDate: '2024-11-04', filedDate: '2024-11-04', description: 'Definitive proxy statement' },
    { id: 'd_atlas_052', name: 'Schedule 13E-3', category: 'regulatory', subcategory: 'SEC Filing', pages: 45, status: 'filed', version: '1.0', uploadedDate: '2024-10-15', filedDate: '2024-10-15', description: 'Going private transaction statement' },
    { id: 'd_atlas_053', name: 'Form 8-K - Stockholder Approval', category: 'regulatory', subcategory: 'SEC Filing', pages: 8, status: 'filed', version: '1.0', uploadedDate: '2024-12-09', filedDate: '2024-12-09', description: 'Stockholder meeting results' },
    { id: 'd_atlas_054', name: 'HSR Act Filing', category: 'regulatory', subcategory: 'Antitrust', pages: 42, status: 'filed', version: '1.0', uploadedDate: '2024-10-08', filedDate: '2024-10-08', description: 'Hart-Scott-Rodino premerger notification' },
    { id: 'd_atlas_055', name: 'HSR Early Termination Notice', category: 'regulatory', subcategory: 'Antitrust', pages: 2, status: 'final', version: '1.0', uploadedDate: '2024-11-08', description: 'Early termination of HSR waiting period' },
    { id: 'd_atlas_056', name: 'Form 8-K - Closing', category: 'regulatory', subcategory: 'SEC Filing', pages: 12, status: 'draft', version: '0.9', uploadedDate: '2025-01-12', description: 'Closing announcement 8-K (draft)' },
    
    // Due Diligence Reports (12)
    { id: 'd_atlas_057', name: 'Quality of Earnings Report', category: 'due_diligence', subcategory: 'Financial DD', pages: 125, status: 'final', version: '1.0', uploadedDate: '2024-08-30', description: 'Deloitte QoE analysis - 3 year lookback' },
    { id: 'd_atlas_058', name: 'Legal Due Diligence Report', category: 'due_diligence', subcategory: 'Legal DD', pages: 185, status: 'final', version: '1.0', uploadedDate: '2024-09-10', description: 'Kirkland comprehensive legal DD memo' },
    { id: 'd_atlas_059', name: 'Commercial Due Diligence Report', category: 'due_diligence', subcategory: 'Commercial DD', pages: 95, status: 'final', version: '1.0', uploadedDate: '2024-08-25', description: 'Bain market analysis and customer interviews' },
    { id: 'd_atlas_060', name: 'Technology Due Diligence Report', category: 'due_diligence', subcategory: 'Technical DD', pages: 78, status: 'final', version: '1.0', uploadedDate: '2024-09-05', description: 'Technology stack and architecture review' },
    { id: 'd_atlas_061', name: 'Cybersecurity Assessment', category: 'due_diligence', subcategory: 'Security DD', pages: 65, status: 'final', version: '1.0', uploadedDate: '2024-09-08', description: 'Kroll cybersecurity assessment' },
    { id: 'd_atlas_062', name: 'IP Due Diligence Report', category: 'due_diligence', subcategory: 'IP DD', pages: 72, status: 'final', version: '1.0', uploadedDate: '2024-09-12', description: 'Patent and trademark analysis' },
    { id: 'd_atlas_063', name: 'Tax Due Diligence Report', category: 'due_diligence', subcategory: 'Tax DD', pages: 88, status: 'final', version: '1.0', uploadedDate: '2024-09-15', description: 'KPMG tax structure and exposure analysis' },
    { id: 'd_atlas_064', name: 'HR Due Diligence Report', category: 'due_diligence', subcategory: 'HR DD', pages: 45, status: 'final', version: '1.0', uploadedDate: '2024-09-10', description: 'Employee benefits and retention analysis' },
    { id: 'd_atlas_065', name: 'Environmental Phase I - HQ', category: 'due_diligence', subcategory: 'Environmental DD', pages: 58, status: 'final', version: '1.0', uploadedDate: '2024-08-20', description: 'Phase I ESA - Bellevue headquarters' },
    { id: 'd_atlas_066', name: 'Environmental Phase I - Data Center', category: 'due_diligence', subcategory: 'Environmental DD', pages: 52, status: 'final', version: '1.0', uploadedDate: '2024-08-22', description: 'Phase I ESA - Ashburn data center' },
    { id: 'd_atlas_067', name: 'Insurance Due Diligence Report', category: 'due_diligence', subcategory: 'Insurance DD', pages: 35, status: 'final', version: '1.0', uploadedDate: '2024-09-05', description: 'Marsh insurance coverage analysis' },
    { id: 'd_atlas_068', name: 'Lien and Litigation Search', category: 'due_diligence', subcategory: 'Legal DD', pages: 28, status: 'final', version: '1.0', uploadedDate: '2024-09-18', description: 'UCC, judgment, and litigation searches' },
    
    // Financial Documents (8)
    { id: 'd_atlas_069', name: 'Audited Financial Statements (2022-2024)', category: 'financial', subcategory: 'Audited Financials', pages: 145, status: 'final', version: '1.0', uploadedDate: '2024-08-01', description: 'Three years audited financials - PwC' },
    { id: 'd_atlas_070', name: 'Interim Financial Statements (Q3 2024)', category: 'financial', subcategory: 'Interim Financials', pages: 35, status: 'final', version: '1.0', uploadedDate: '2024-11-15', description: 'Unaudited Q3 2024 financials' },
    { id: 'd_atlas_071', name: 'Net Working Capital Statement', category: 'financial', subcategory: 'Working Capital', pages: 18, status: 'final', version: '2.0', uploadedDate: '2025-01-10', description: 'Estimated closing NWC calculation' },
    { id: 'd_atlas_072', name: 'Closing Balance Sheet', category: 'financial', subcategory: 'Closing Financials', pages: 12, status: 'draft', version: '0.9', uploadedDate: '2025-01-12', description: 'Estimated closing balance sheet' },
    { id: 'd_atlas_073', name: 'Indebtedness Certificate', category: 'financial', subcategory: 'Debt', pages: 8, status: 'final', version: '1.0', uploadedDate: '2025-01-10', description: 'Outstanding indebtedness at closing' },
    { id: 'd_atlas_074', name: 'Transaction Expenses Schedule', category: 'financial', subcategory: 'Expenses', pages: 6, status: 'final', version: '1.0', uploadedDate: '2025-01-10', description: 'Seller transaction expenses' },
    { id: 'd_atlas_075', name: 'Fairness Opinion - Morgan Stanley', category: 'financial', subcategory: 'Valuation', pages: 25, status: 'final', version: '1.0', uploadedDate: '2024-09-24', description: 'Fairness opinion to target board' },
    { id: 'd_atlas_076', name: 'Solvency Certificate', category: 'financial', subcategory: 'Solvency', pages: 4, status: 'executed', version: '1.0', uploadedDate: '2025-01-14', executedDate: '2025-01-14', description: 'CFO solvency certificate' },
    
    // Legal Opinions (6)
    { id: 'd_atlas_077', name: 'Legal Opinion - Target Counsel', category: 'legal', subcategory: 'Legal Opinion', pages: 22, status: 'final', version: '1.0', uploadedDate: '2025-01-14', description: 'Latham & Watkins opinion to buyer' },
    { id: 'd_atlas_078', name: 'Legal Opinion - Buyer Counsel', category: 'legal', subcategory: 'Legal Opinion', pages: 18, status: 'final', version: '1.0', uploadedDate: '2025-01-14', description: 'Kirkland & Ellis opinion to target' },
    { id: 'd_atlas_079', name: 'Tax Opinion', category: 'legal', subcategory: 'Tax Opinion', pages: 15, status: 'final', version: '1.0', uploadedDate: '2025-01-14', description: 'KPMG tax opinion on transaction' },
    { id: 'd_atlas_080', name: 'FIRPTA Certificate', category: 'legal', subcategory: 'Tax Certificate', pages: 3, status: 'executed', version: '1.0', uploadedDate: '2025-01-14', executedDate: '2025-01-14', description: 'FIRPTA non-foreign affidavit' },
    { id: 'd_atlas_081', name: 'Section 1445 Certificate', category: 'legal', subcategory: 'Tax Certificate', pages: 2, status: 'executed', version: '1.0', uploadedDate: '2025-01-14', executedDate: '2025-01-14', description: 'USRPI certification' },
    { id: 'd_atlas_082', name: 'W-9 Forms (All Recipients)', category: 'legal', subcategory: 'Tax Forms', pages: 85, status: 'final', version: '1.0', uploadedDate: '2025-01-10', description: 'W-9 forms for all US recipients' },
    
    // Employment Documents (8)
    { id: 'd_atlas_083', name: 'Employment Agreement - CEO', category: 'employment', subcategory: 'Executive Employment', pages: 28, status: 'executed', version: '1.0', uploadedDate: '2024-12-15', executedDate: '2024-12-15', description: '4-year employment agreement with CEO' },
    { id: 'd_atlas_084', name: 'Employment Agreement - CFO', category: 'employment', subcategory: 'Executive Employment', pages: 26, status: 'executed', version: '1.0', uploadedDate: '2024-12-15', executedDate: '2024-12-15', description: '3-year employment agreement with CFO' },
    { id: 'd_atlas_085', name: 'Employment Agreement - CTO', category: 'employment', subcategory: 'Executive Employment', pages: 26, status: 'executed', version: '1.0', uploadedDate: '2024-12-15', executedDate: '2024-12-15', description: '3-year employment agreement with CTO' },
    { id: 'd_atlas_086', name: 'Retention Bonus Agreements', category: 'employment', subcategory: 'Retention', pages: 145, status: 'executed', version: '1.0', uploadedDate: '2024-12-18', executedDate: '2024-12-18', description: 'Retention agreements for 45 key employees' },
    { id: 'd_atlas_087', name: 'Non-Competition Agreements', category: 'employment', subcategory: 'Restrictive Covenants', pages: 35, status: 'executed', version: '1.0', uploadedDate: '2024-12-15', executedDate: '2024-12-15', description: 'Non-competes for executive team' },
    { id: 'd_atlas_088', name: 'Management Equity Plan', category: 'employment', subcategory: 'Equity Plan', pages: 42, status: 'final', version: '1.0', uploadedDate: '2024-12-20', description: 'Post-closing management equity incentive plan' },
    { id: 'd_atlas_089', name: 'Option Cancellation Agreements', category: 'employment', subcategory: 'Equity Treatment', pages: 125, status: 'executed', version: '1.0', uploadedDate: '2025-01-05', executedDate: '2025-01-05', description: 'Option holder cancellation and payment agreements' },
    { id: 'd_atlas_090', name: 'RSU Settlement Agreements', category: 'employment', subcategory: 'Equity Treatment', pages: 88, status: 'executed', version: '1.0', uploadedDate: '2025-01-05', executedDate: '2025-01-05', description: 'RSU acceleration and settlement agreements' },
    
    // Financing Documents (10)
    { id: 'd_atlas_091', name: 'Credit Agreement', category: 'financing', subcategory: 'Credit Agreement', pages: 215, status: 'executed', version: '1.0', uploadedDate: '2025-01-10', executedDate: '2025-01-10', description: '$65M senior secured credit facility' },
    { id: 'd_atlas_092', name: 'Security Agreement', category: 'financing', subcategory: 'Security Documents', pages: 48, status: 'executed', version: '1.0', uploadedDate: '2025-01-10', executedDate: '2025-01-10', description: 'Collateral security agreement' },
    { id: 'd_atlas_093', name: 'Pledge Agreement', category: 'financing', subcategory: 'Security Documents', pages: 32, status: 'executed', version: '1.0', uploadedDate: '2025-01-10', executedDate: '2025-01-10', description: 'Equity pledge agreement' },
    { id: 'd_atlas_094', name: 'Guaranty Agreement', category: 'financing', subcategory: 'Guaranty', pages: 25, status: 'executed', version: '1.0', uploadedDate: '2025-01-10', executedDate: '2025-01-10', description: 'Subsidiary guaranty' },
    { id: 'd_atlas_095', name: 'Intercreditor Agreement', category: 'financing', subcategory: 'Intercreditor', pages: 42, status: 'executed', version: '1.0', uploadedDate: '2025-01-10', executedDate: '2025-01-10', description: 'Lender intercreditor agreement' },
    { id: 'd_atlas_096', name: 'UCC-1 Financing Statements', category: 'financing', subcategory: 'Perfection', pages: 15, status: 'filed', version: '1.0', uploadedDate: '2025-01-12', filedDate: '2025-01-12', description: 'UCC filings in all relevant jurisdictions' },
    { id: 'd_atlas_097', name: 'IP Security Agreement', category: 'financing', subcategory: 'Security Documents', pages: 18, status: 'executed', version: '1.0', uploadedDate: '2025-01-10', executedDate: '2025-01-10', description: 'Intellectual property security agreement' },
    { id: 'd_atlas_098', name: 'Control Agreements', category: 'financing', subcategory: 'Perfection', pages: 35, status: 'executed', version: '1.0', uploadedDate: '2025-01-12', executedDate: '2025-01-12', description: 'Deposit account control agreements' },
    { id: 'd_atlas_099', name: 'Payoff Letter - Existing Debt', category: 'financing', subcategory: 'Payoff', pages: 8, status: 'final', version: '1.0', uploadedDate: '2025-01-10', description: 'Payoff of existing credit facility' },
    { id: 'd_atlas_100', name: 'Lien Releases', category: 'financing', subcategory: 'Release', pages: 12, status: 'executed', version: '1.0', uploadedDate: '2025-01-14', executedDate: '2025-01-14', description: 'Release of existing liens' },
    
    // Third Party Consents (8)
    { id: 'd_atlas_101', name: 'Customer Consent - Microsoft', category: 'regulatory', subcategory: 'Third Party Consent', pages: 4, status: 'executed', version: '1.0', uploadedDate: '2024-12-20', executedDate: '2024-12-20', description: 'Microsoft enterprise agreement consent' },
    { id: 'd_atlas_102', name: 'Customer Consent - Salesforce', category: 'regulatory', subcategory: 'Third Party Consent', pages: 3, status: 'executed', version: '1.0', uploadedDate: '2024-12-22', executedDate: '2024-12-22', description: 'Salesforce partnership consent' },
    { id: 'd_atlas_103', name: 'Landlord Consent - HQ Lease', category: 'regulatory', subcategory: 'Third Party Consent', pages: 5, status: 'executed', version: '1.0', uploadedDate: '2024-12-18', executedDate: '2024-12-18', description: 'Bellevue HQ lease assignment consent' },
    { id: 'd_atlas_104', name: 'Landlord Consent - SF Office', category: 'regulatory', subcategory: 'Third Party Consent', pages: 4, status: 'executed', version: '1.0', uploadedDate: '2024-12-19', executedDate: '2024-12-19', description: 'San Francisco office lease consent' },
    { id: 'd_atlas_105', name: 'AWS Partner Agreement Consent', category: 'regulatory', subcategory: 'Third Party Consent', pages: 6, status: 'executed', version: '1.0', uploadedDate: '2024-12-15', executedDate: '2024-12-15', description: 'AWS marketplace partner consent' },
    { id: 'd_atlas_106', name: 'Bank Consent - Operating Accounts', category: 'regulatory', subcategory: 'Third Party Consent', pages: 3, status: 'executed', version: '1.0', uploadedDate: '2025-01-08', executedDate: '2025-01-08', description: 'JPMorgan operating account consent' },
    { id: 'd_atlas_107', name: 'Insurance Carrier Consent', category: 'regulatory', subcategory: 'Third Party Consent', pages: 4, status: 'executed', version: '1.0', uploadedDate: '2024-12-28', executedDate: '2024-12-28', description: 'D&O and E&O policy assignment' },
    { id: 'd_atlas_108', name: 'Licensor Consent - Oracle', category: 'regulatory', subcategory: 'Third Party Consent', pages: 5, status: 'pending', version: '1.0', uploadedDate: '2024-12-20', description: 'Oracle database license assignment (pending)' },
  ],
  
  capTable: [
    // Founders & Executives (6)
    { id: 'ct_atlas_001', name: 'Mark Mader', legalName: 'Mark P. Mader', type: 'founder', securityType: 'common', sharesOwned: 2850000, ownershipPercentage: 18.5, grossProceeds: 32062500, escrowHoldback: 3206250, expenseAllocation: 962000, netProceeds: 27894250, taxWithholding: 8418750, kycStatus: 'verified', bankVerified: true, role: 'CEO & Co-Founder' },
    { id: 'ct_atlas_002', name: 'Brent Frei', legalName: 'Brent A. Frei', type: 'founder', securityType: 'common', sharesOwned: 2200000, ownershipPercentage: 14.3, grossProceeds: 24750000, escrowHoldback: 2475000, expenseAllocation: 743000, netProceeds: 21532000, taxWithholding: 6187500, kycStatus: 'verified', bankVerified: true, role: 'Co-Founder & Board Member' },
    { id: 'ct_atlas_003', name: 'Pete Godbole', legalName: 'Prashant Godbole', type: 'executive', securityType: 'common', sharesOwned: 450000, ownershipPercentage: 2.9, grossProceeds: 5062500, escrowHoldback: 506250, expenseAllocation: 152000, netProceeds: 4404250, taxWithholding: 1265625, kycStatus: 'verified', bankVerified: true, role: 'CFO' },
    { id: 'ct_atlas_004', name: 'Gene Farrell', legalName: 'Eugene T. Farrell', type: 'executive', securityType: 'common', sharesOwned: 380000, ownershipPercentage: 2.5, grossProceeds: 4275000, escrowHoldback: 427500, expenseAllocation: 128000, netProceeds: 3719500, taxWithholding: 1068750, kycStatus: 'verified', bankVerified: true, role: 'Chief Product Officer' },
    { id: 'ct_atlas_005', name: 'Jolene Marshall', legalName: 'Jolene K. Marshall', type: 'executive', securityType: 'common', sharesOwned: 320000, ownershipPercentage: 2.1, grossProceeds: 3600000, escrowHoldback: 360000, expenseAllocation: 108000, netProceeds: 3132000, taxWithholding: 900000, kycStatus: 'verified', bankVerified: true, role: 'Chief Revenue Officer' },
    { id: 'ct_atlas_006', name: 'Anna Griffin', legalName: 'Anna M. Griffin', type: 'executive', securityType: 'common', sharesOwned: 280000, ownershipPercentage: 1.8, grossProceeds: 3150000, escrowHoldback: 315000, expenseAllocation: 95000, netProceeds: 2740000, taxWithholding: 787500, kycStatus: 'verified', bankVerified: true, role: 'Chief Marketing Officer' },
    
    // Institutional Investors (8)
    { id: 'ct_atlas_007', name: 'Insight Partners', legalName: 'Insight Partners XI, L.P.', type: 'institutional', securityType: 'preferred_c', sharesOwned: 1850000, ownershipPercentage: 12.0, grossProceeds: 20812500, escrowHoldback: 2081250, expenseAllocation: 624000, netProceeds: 18107250, kycStatus: 'verified', bankVerified: true, role: 'Series C Lead' },
    { id: 'ct_atlas_008', name: 'Sutter Hill Ventures', legalName: 'Sutter Hill Ventures', type: 'institutional', securityType: 'preferred_b', sharesOwned: 1550000, ownershipPercentage: 10.1, grossProceeds: 17437500, escrowHoldback: 1743750, expenseAllocation: 523000, netProceeds: 15170750, kycStatus: 'verified', bankVerified: true, role: 'Series B Lead' },
    { id: 'ct_atlas_009', name: 'Madrona Venture Group', legalName: 'Madrona Venture Fund VI, L.P.', type: 'institutional', securityType: 'preferred_a', sharesOwned: 1200000, ownershipPercentage: 7.8, grossProceeds: 13500000, escrowHoldback: 1350000, expenseAllocation: 405000, netProceeds: 11745000, kycStatus: 'verified', bankVerified: true, role: 'Series A Lead' },
    { id: 'ct_atlas_010', name: 'ICONIQ Capital', legalName: 'ICONIQ Strategic Partners III, L.P.', type: 'institutional', securityType: 'preferred_c', sharesOwned: 920000, ownershipPercentage: 6.0, grossProceeds: 10350000, escrowHoldback: 1035000, expenseAllocation: 311000, netProceeds: 9004000, kycStatus: 'verified', bankVerified: true, role: 'Series C Co-Investor' },
    { id: 'ct_atlas_011', name: 'Emergence Capital', legalName: 'Emergence Capital Partners IV, L.P.', type: 'institutional', securityType: 'preferred_b', sharesOwned: 770000, ownershipPercentage: 5.0, grossProceeds: 8662500, escrowHoldback: 866250, expenseAllocation: 260000, netProceeds: 7536250, kycStatus: 'verified', bankVerified: true, role: 'Series B Co-Investor' },
    { id: 'ct_atlas_012', name: 'T. Rowe Price', legalName: 'T. Rowe Price Growth Stock Fund', type: 'institutional', securityType: 'common', sharesOwned: 615000, ownershipPercentage: 4.0, grossProceeds: 6918750, escrowHoldback: 691875, expenseAllocation: 208000, netProceeds: 6018875, kycStatus: 'verified', bankVerified: true, role: 'Public Market Investor' },
    { id: 'ct_atlas_013', name: 'BlackRock', legalName: 'BlackRock Fund Advisors', type: 'institutional', securityType: 'common', sharesOwned: 462000, ownershipPercentage: 3.0, grossProceeds: 5197500, escrowHoldback: 519750, expenseAllocation: 156000, netProceeds: 4521750, kycStatus: 'verified', bankVerified: true, role: 'Index Fund Holder' },
    { id: 'ct_atlas_014', name: 'Vanguard', legalName: 'Vanguard Total Stock Market Index Fund', type: 'institutional', securityType: 'common', sharesOwned: 385000, ownershipPercentage: 2.5, grossProceeds: 4331250, escrowHoldback: 433125, expenseAllocation: 130000, netProceeds: 3768125, kycStatus: 'verified', bankVerified: true, role: 'Index Fund Holder' },
    
    // Employee Option Holders (8)
    { id: 'ct_atlas_015', name: 'VP Engineering Pool', legalName: 'Various - VP Engineering', type: 'employee', securityType: 'options', sharesOwned: 185000, ownershipPercentage: 1.2, grossProceeds: 2081250, escrowHoldback: 208125, expenseAllocation: 62000, netProceeds: 1811125, taxWithholding: 520312, kycStatus: 'verified', bankVerified: true, role: 'VP Engineering (3 holders)', vestingStatus: 'fully_vested' },
    { id: 'ct_atlas_016', name: 'VP Sales Pool', legalName: 'Various - VP Sales', type: 'employee', securityType: 'options', sharesOwned: 155000, ownershipPercentage: 1.0, grossProceeds: 1743750, escrowHoldback: 174375, expenseAllocation: 52000, netProceeds: 1517375, taxWithholding: 435937, kycStatus: 'verified', bankVerified: true, role: 'VP Sales (2 holders)', vestingStatus: 'fully_vested' },
    { id: 'ct_atlas_017', name: 'Director Pool', legalName: 'Various - Directors', type: 'employee', securityType: 'options', sharesOwned: 230000, ownershipPercentage: 1.5, grossProceeds: 2587500, escrowHoldback: 258750, expenseAllocation: 78000, netProceeds: 2250750, taxWithholding: 646875, kycStatus: 'pending', bankVerified: false, role: 'Directors (12 holders)', vestingStatus: 'partially_vested' },
    { id: 'ct_atlas_018', name: 'Senior Manager Pool', legalName: 'Various - Senior Managers', type: 'employee', securityType: 'options', sharesOwned: 185000, ownershipPercentage: 1.2, grossProceeds: 2081250, escrowHoldback: 208125, expenseAllocation: 62000, netProceeds: 1811125, taxWithholding: 520312, kycStatus: 'pending', bankVerified: false, role: 'Senior Managers (28 holders)', vestingStatus: 'partially_vested' },
    { id: 'ct_atlas_019', name: 'RSU Pool - Engineering', legalName: 'Various - Engineering RSUs', type: 'employee', securityType: 'rsu', sharesOwned: 145000, ownershipPercentage: 0.9, grossProceeds: 1631250, escrowHoldback: 163125, expenseAllocation: 49000, netProceeds: 1419125, taxWithholding: 407812, kycStatus: 'verified', bankVerified: true, role: 'Engineering RSUs (85 holders)', vestingStatus: 'fully_vested' },
    { id: 'ct_atlas_020', name: 'RSU Pool - Other', legalName: 'Various - Other RSUs', type: 'employee', securityType: 'rsu', sharesOwned: 115000, ownershipPercentage: 0.7, grossProceeds: 1293750, escrowHoldback: 129375, expenseAllocation: 39000, netProceeds: 1125375, taxWithholding: 323437, kycStatus: 'pending', bankVerified: false, role: 'Other RSUs (120 holders)', vestingStatus: 'partially_vested' },
    { id: 'ct_atlas_021', name: 'PSU Pool - Executives', legalName: 'Various - Executive PSUs', type: 'employee', securityType: 'psu', sharesOwned: 92000, ownershipPercentage: 0.6, grossProceeds: 1035000, escrowHoldback: 103500, expenseAllocation: 31000, netProceeds: 900500, taxWithholding: 258750, kycStatus: 'verified', bankVerified: true, role: 'Executive PSUs (8 holders)', vestingStatus: 'fully_vested' },
    { id: 'ct_atlas_022', name: 'ESPP Pool', legalName: 'Various - ESPP Participants', type: 'employee', securityType: 'common', sharesOwned: 46000, ownershipPercentage: 0.3, grossProceeds: 517500, escrowHoldback: 51750, expenseAllocation: 16000, netProceeds: 449750, taxWithholding: 129375, kycStatus: 'verified', bankVerified: true, role: 'ESPP (450 participants)' },
    
    // Board Members & Advisors (4)
    { id: 'ct_atlas_023', name: 'Geoffrey Moore', legalName: 'Geoffrey A. Moore', type: 'other', securityType: 'common', sharesOwned: 77000, ownershipPercentage: 0.5, grossProceeds: 866250, escrowHoldback: 86625, expenseAllocation: 26000, netProceeds: 753625, kycStatus: 'verified', bankVerified: true, role: 'Board Member' },
    { id: 'ct_atlas_024', name: 'Rowan Trollope', legalName: 'Rowan M. Trollope', type: 'other', securityType: 'common', sharesOwned: 62000, ownershipPercentage: 0.4, grossProceeds: 697500, escrowHoldback: 69750, expenseAllocation: 21000, netProceeds: 606750, kycStatus: 'verified', bankVerified: true, role: 'Board Member' },
    { id: 'ct_atlas_025', name: 'Khozema Shipchandler', legalName: 'Khozema Z. Shipchandler', type: 'other', securityType: 'common', sharesOwned: 46000, ownershipPercentage: 0.3, grossProceeds: 517500, escrowHoldback: 51750, expenseAllocation: 16000, netProceeds: 449750, kycStatus: 'verified', bankVerified: true, role: 'Board Member' },
    { id: 'ct_atlas_026', name: 'Strategic Advisors', legalName: 'Various Strategic Advisors', type: 'other', securityType: 'options', sharesOwned: 31000, ownershipPercentage: 0.2, grossProceeds: 348750, escrowHoldback: 34875, expenseAllocation: 10000, netProceeds: 303875, kycStatus: 'flagged', bankVerified: false, role: 'Advisors (5 holders)' },
  ],
  
  waterfall: [
    { id: 'wf_atlas_001', priority: 1, name: 'Escrow Holdback (General Indemnification)', type: 'escrow', amount: 14250000, percentage: 10.0, recipients: 1, status: 'verified', description: '18-month holdback for indemnification claims per Merger Agreement Section 9.2', paymentMethod: 'escrow_release', expectedPaymentDate: '2026-07-15', conditions: ['No pending claims', 'Survival period expiration'] },
    { id: 'wf_atlas_002', priority: 2, name: 'Escrow Holdback (R&W Insurance Retention)', type: 'escrow', amount: 4275000, percentage: 3.0, recipients: 1, status: 'verified', description: '12-month retention for R&W insurance policy deductible', paymentMethod: 'escrow_release', expectedPaymentDate: '2026-01-15' },
    { id: 'wf_atlas_003', priority: 3, name: 'Transaction Expenses', type: 'expense', amount: 5700000, percentage: 4.0, recipients: 12, status: 'verified', description: 'Legal, banking, accounting, and other transaction fees', paymentMethod: 'wire' },
    { id: 'wf_atlas_004', priority: 4, name: 'Existing Debt Payoff', type: 'debt', amount: 18525000, percentage: 13.0, recipients: 1, status: 'active', description: 'Payoff of existing revolving credit facility', paymentMethod: 'wire', expectedPaymentDate: '2025-01-15' },
    { id: 'wf_atlas_005', priority: 5, name: 'Series C Preferred Liquidation', type: 'preferred', amount: 31125000, percentage: 21.8, recipients: 2, status: 'active', description: '1x non-participating liquidation preference', paymentMethod: 'wire' },
    { id: 'wf_atlas_006', priority: 6, name: 'Series B Preferred Liquidation', type: 'preferred', amount: 26100000, percentage: 18.3, recipients: 2, status: 'active', description: '1x non-participating liquidation preference', paymentMethod: 'wire' },
    { id: 'wf_atlas_007', priority: 7, name: 'Series A Preferred Liquidation', type: 'preferred', amount: 13500000, percentage: 9.5, recipients: 1, status: 'pending', description: '1x non-participating liquidation preference', paymentMethod: 'wire' },
    { id: 'wf_atlas_008', priority: 8, name: 'Common Stock Distribution', type: 'common', amount: 29025000, percentage: 20.4, recipients: 26, status: 'pending', description: 'Pro-rata distribution to common stockholders', paymentMethod: 'wire' },
  ],
  
  kycSummary: {
    total: 26,
    verified: 20,
    pending: 4,
    flagged: 1,
    failed: 0,
    notStarted: 1,
    pep: 0,
    sanctionsHits: 0,
    adverseMedia: 1
  },
  
  timeline: [
    { id: 'tm_atlas_001', name: 'NDA Executed', date: '2024-06-15', status: 'completed', description: 'Confidentiality agreement signed' },
    { id: 'tm_atlas_002', name: 'Management Presentation', date: '2024-07-10', status: 'completed', description: 'Initial management meeting' },
    { id: 'tm_atlas_003', name: 'Exclusivity Granted', date: '2024-08-20', status: 'completed', description: '45-day exclusivity period begins' },
    { id: 'tm_atlas_004', name: 'Due Diligence Complete', date: '2024-09-15', status: 'completed', description: 'All DD workstreams completed' },
    { id: 'tm_atlas_005', name: 'Merger Agreement Signed', date: '2024-09-24', status: 'completed', description: 'Definitive agreement executed' },
    { id: 'tm_atlas_006', name: 'HSR Filing', date: '2024-10-08', status: 'completed', description: 'Hart-Scott-Rodino filing submitted' },
    { id: 'tm_atlas_007', name: 'Proxy Statement Filed', date: '2024-11-04', status: 'completed', description: 'DEFM14A filed with SEC' },
    { id: 'tm_atlas_008', name: 'HSR Clearance', date: '2024-11-08', status: 'completed', description: 'Early termination granted' },
    { id: 'tm_atlas_009', name: 'Stockholder Meeting', date: '2024-12-09', status: 'completed', description: 'Merger approved by stockholders' },
    { id: 'tm_atlas_010', name: 'Financing Closed', date: '2025-01-10', status: 'completed', description: 'Debt financing documents executed' },
    { id: 'tm_atlas_011', name: 'Closing', date: '2025-01-15', status: 'in_progress', description: 'Transaction closing', responsible: 'Kirkland & Ellis' },
    { id: 'tm_atlas_012', name: 'Payment Distribution', date: '2025-01-17', status: 'pending', description: 'Merger consideration distributed', responsible: 'Computershare' },
  ],
  
  financials: {
    purchasePrice: 142500000,
    equityValue: 142500000,
    enterpriseValue: 161025000,
    netDebt: 18525000,
    workingCapitalTarget: 12500000,
    workingCapitalAdjustment: -350000,
    escrowAmount: 18525000,
    escrowPercentage: 13.0,
    transactionExpenses: 5700000,
    debtPayoff: 18525000,
    cashOnHand: 8200000,
    ltmRevenue: 95000000,
    ltmEbitda: 14250000,
    revenueMultiple: 1.5,
    ebitdaMultiple: 10.0
  },
  
  regulatoryItems: [
    { id: 'reg_atlas_001', name: 'HSR Act Filing', type: 'HSR', status: 'cleared', filingDate: '2024-10-08', expectedClearanceDate: '2024-11-08', notes: 'Early termination granted' },
    { id: 'reg_atlas_002', name: 'SEC Proxy Review', type: 'SEC', status: 'cleared', filingDate: '2024-10-15', notes: 'No SEC comments received' },
    { id: 'reg_atlas_003', name: 'Delaware Merger Filing', type: 'State', status: 'approved', filingDate: '2025-01-15', notes: 'Certificate of merger to be filed at closing' },
  ]
};

// Export summary for the deal
export const ATLAS_SUMMARY = {
  totalParties: PROJECT_ATLAS.parties.length,
  totalDocuments: PROJECT_ATLAS.documents.length,
  totalCapTableEntries: PROJECT_ATLAS.capTable.length,
  totalWaterfallTiers: PROJECT_ATLAS.waterfall.length,
  documentsByCategory: PROJECT_ATLAS.documents.reduce((acc, doc) => {
    acc[doc.category] = (acc[doc.category] || 0) + 1;
    return acc;
  }, {} as Record<string, number>),
  partiesByCategory: PROJECT_ATLAS.parties.reduce((acc, party) => {
    acc[party.category] = (acc[party.category] || 0) + 1;
    return acc;
  }, {} as Record<string, number>),
};

// Export all deals
export const REAL_WORLD_DEALS: RealWorldDeal[] = [
  PROJECT_ATLAS,
];

// Helper functions
export const getDealByCode = (code: string): RealWorldDeal | undefined => {
  return REAL_WORLD_DEALS.find(deal => deal.code === code);
};

export const getDealById = (id: string): RealWorldDeal | undefined => {
  return REAL_WORLD_DEALS.find(deal => deal.id === id);
};
