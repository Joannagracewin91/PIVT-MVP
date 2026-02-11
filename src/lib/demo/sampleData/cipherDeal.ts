/**
 * Project CIPHER - Complex M&A Deal
 * 
 * Based on real transaction structures from:
 * - Jamf/Francisco Partners ($2.2B enterprise software)
 * - Secureworks/Sophos/Thoma Bravo ($859M cybersecurity)
 * - Large PE take-private transactions
 */

import { RealWorldDeal, DealParty, DealDocument, CapTableEntry, WaterfallTier } from './realWorldDeals';

export const PROJECT_CIPHER: RealWorldDeal = {
  id: 'deal_cipher_2025_003',
  name: 'Project CIPHER',
  code: 'CIPHER',
  type: 'M&A',
  subType: 'Stock Purchase - Take Private',
  status: 'setup',
  totalValue: 215000000,
  readyToDisburse: 0,
  readyPercentage: 0,
  closingDate: '2025-01-22',
  announcementDate: '2024-10-15',
  description: 'Take-private acquisition of Cipher Security Systems, Inc., a leading enterprise cybersecurity platform provider specializing in threat detection and response.',
  
  targetCompany: {
    name: 'Cipher Security Systems',
    legalName: 'Cipher Security Systems, Inc.',
    jurisdiction: 'Delaware',
    ticker: 'CPHR',
    exchange: 'NASDAQ',
    headquarters: 'Austin, Texas',
    employees: 2450,
    foundedYear: 2008,
    description: 'Enterprise cybersecurity platform providing threat detection, incident response, and security operations center (SOC) services'
  },
  
  buyer: {
    name: 'Fortress Technology Partners',
    legalName: 'Fortress Technology Partners V, L.P.',
    type: 'PE Fund',
    sponsor: 'Fortress Capital Management',
    fundSize: 12000000000,
    aum: 65000000000
  },
  
  sector: 'Cybersecurity / Enterprise Software',
  
  parties: [
    // Transaction Principals (8)
    { id: 'p_cipher_001', name: 'Fortress Technology Partners V, L.P.', legalName: 'Fortress Technology Partners V, L.P.', type: 'buyer', role: 'Lead Buyer', category: 'Principal', kycStatus: 'verified', jurisdiction: 'Delaware', contactName: 'Robert Chen', contactEmail: 'rchen@fortresstech.com' },
    { id: 'p_cipher_002', name: 'Fortress Technology Partners VI, L.P.', legalName: 'Fortress Technology Partners VI, L.P.', type: 'buyer', role: 'Co-Investor', category: 'Principal', kycStatus: 'verified', jurisdiction: 'Delaware' },
    { id: 'p_cipher_003', name: 'Cipher Parent Holdings, Inc.', legalName: 'Cipher Parent Holdings, Inc.', type: 'buyer', role: 'Parent Entity', category: 'Principal', kycStatus: 'verified', jurisdiction: 'Delaware' },
    { id: 'p_cipher_004', name: 'Cipher Merger Sub, Inc.', legalName: 'Cipher Merger Sub, Inc.', type: 'buyer', role: 'Merger Subsidiary', category: 'Principal', kycStatus: 'verified', jurisdiction: 'Delaware' },
    { id: 'p_cipher_005', name: 'Cipher Security Systems, Inc.', legalName: 'Cipher Security Systems, Inc.', type: 'target', role: 'Target Company', category: 'Principal', kycStatus: 'verified', jurisdiction: 'Delaware' },
    { id: 'p_cipher_006', name: 'Cipher UK Limited', legalName: 'Cipher UK Limited', type: 'target', role: 'UK Subsidiary', category: 'Principal', kycStatus: 'verified', jurisdiction: 'United Kingdom' },
    { id: 'p_cipher_007', name: 'Cipher Germany GmbH', legalName: 'Cipher Germany GmbH', type: 'target', role: 'German Subsidiary', category: 'Principal', kycStatus: 'pending', jurisdiction: 'Germany' },
    { id: 'p_cipher_008', name: 'Cipher Australia Pty Ltd', legalName: 'Cipher Australia Pty Ltd', type: 'target', role: 'Australian Subsidiary', category: 'Principal', kycStatus: 'pending', jurisdiction: 'Australia' },
    
    // Existing Shareholders (3)
    { id: 'p_cipher_009', name: 'Vista Equity Partners', legalName: 'Vista Equity Partners Fund VII, L.P.', type: 'seller', role: 'Majority Shareholder (38%)', category: 'Principal', kycStatus: 'verified', jurisdiction: 'Delaware' },
    { id: 'p_cipher_010', name: 'Insight Partners', legalName: 'Insight Partners XII, L.P.', type: 'seller', role: 'Significant Shareholder (15%)', category: 'Principal', kycStatus: 'verified', jurisdiction: 'Delaware' },
    { id: 'p_cipher_011', name: 'Management Shareholders', legalName: 'Various Management Shareholders', type: 'seller', role: 'Management (8%)', category: 'Principal', kycStatus: 'pending', jurisdiction: 'Various' },
    
    // Buyer Advisors (8)
    { id: 'p_cipher_012', name: 'Simpson Thacher & Bartlett LLP', legalName: 'Simpson Thacher & Bartlett LLP', type: 'counsel', role: 'Buyer Legal Counsel', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'New York', contactName: 'William Anderson', contactEmail: 'wanderson@stblaw.com' },
    { id: 'p_cipher_013', name: 'RBC Capital Markets', legalName: 'RBC Capital Markets, LLC', type: 'advisor', role: 'Lead Financial Advisor', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'New York' },
    { id: 'p_cipher_014', name: 'Deutsche Bank Securities', legalName: 'Deutsche Bank Securities Inc.', type: 'advisor', role: 'Co-Financial Advisor', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'New York' },
    { id: 'p_cipher_015', name: 'KPMG LLP', legalName: 'KPMG LLP', type: 'advisor', role: 'Buyer Accounting Advisor', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'New York' },
    { id: 'p_cipher_016', name: 'McKinsey & Company', legalName: 'McKinsey & Company, Inc.', type: 'consultant', role: 'Commercial Due Diligence', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'New York' },
    { id: 'p_cipher_017', name: 'Mandiant', legalName: 'Mandiant, Inc.', type: 'consultant', role: 'Cybersecurity Due Diligence', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'Virginia' },
    { id: 'p_cipher_018', name: 'Alvarez & Marsal', legalName: 'Alvarez & Marsal Holdings, LLC', type: 'consultant', role: 'Operational Due Diligence', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'New York' },
    { id: 'p_cipher_019', name: 'Fish & Richardson', legalName: 'Fish & Richardson P.C.', type: 'counsel', role: 'IP Counsel', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'Massachusetts' },
    
    // Seller/Target Advisors (7)
    { id: 'p_cipher_020', name: 'Kirkland & Ellis LLP', legalName: 'Kirkland & Ellis LLP', type: 'counsel', role: 'Target Legal Counsel', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'Illinois' },
    { id: 'p_cipher_021', name: 'Citi', legalName: 'Citigroup Global Markets Inc.', type: 'advisor', role: 'Target Financial Advisor', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'New York' },
    { id: 'p_cipher_022', name: 'Qatalyst Partners', legalName: 'Qatalyst Partners LP', type: 'advisor', role: 'Target Strategic Advisor', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'California' },
    { id: 'p_cipher_023', name: 'Ernst & Young LLP', legalName: 'Ernst & Young LLP', type: 'advisor', role: 'Target Accountants', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'New York' },
    { id: 'p_cipher_024', name: 'Weil, Gotshal & Manges LLP', legalName: 'Weil, Gotshal & Manges LLP', type: 'counsel', role: 'Vista Counsel', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'New York' },
    { id: 'p_cipher_025', name: 'Ropes & Gray LLP', legalName: 'Ropes & Gray LLP', type: 'counsel', role: 'Insight Counsel', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'Massachusetts' },
    { id: 'p_cipher_026', name: 'Joele Frank', legalName: 'Joele Frank, Wilkinson Brimmer Katcher', type: 'advisor', role: 'Public Relations', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'New York' },
    
    // Financing Parties (8)
    { id: 'p_cipher_027', name: 'Goldman Sachs Bank USA', legalName: 'Goldman Sachs Bank USA', type: 'lender', role: 'Lead Debt Arranger', category: 'Lender', kycStatus: 'verified', jurisdiction: 'New York' },
    { id: 'p_cipher_028', name: 'JPMorgan Chase Bank', legalName: 'JPMorgan Chase Bank, N.A.', type: 'lender', role: 'Co-Lead Arranger', category: 'Lender', kycStatus: 'verified', jurisdiction: 'New York' },
    { id: 'p_cipher_029', name: 'Bank of America', legalName: 'Bank of America, N.A.', type: 'lender', role: 'Syndicate Lender', category: 'Lender', kycStatus: 'verified', jurisdiction: 'North Carolina' },
    { id: 'p_cipher_030', name: 'Credit Suisse', legalName: 'Credit Suisse AG, New York Branch', type: 'lender', role: 'Syndicate Lender', category: 'Lender', kycStatus: 'verified', jurisdiction: 'New York' },
    { id: 'p_cipher_031', name: 'Ares Capital', legalName: 'Ares Capital Corporation', type: 'lender', role: 'Direct Lender', category: 'Lender', kycStatus: 'verified', jurisdiction: 'Maryland' },
    { id: 'p_cipher_032', name: 'Owl Rock Capital', legalName: 'Blue Owl Capital Corporation', type: 'lender', role: 'Direct Lender', category: 'Lender', kycStatus: 'pending', jurisdiction: 'Delaware' },
    { id: 'p_cipher_033', name: 'Blackstone Credit', legalName: 'Blackstone Secured Lending Fund', type: 'lender', role: 'Direct Lender', category: 'Lender', kycStatus: 'verified', jurisdiction: 'Delaware' },
    { id: 'p_cipher_034', name: 'Apollo Global', legalName: 'Apollo Investment Corporation', type: 'lender', role: 'Mezzanine Lender', category: 'Lender', kycStatus: 'pending', jurisdiction: 'Maryland' },
    
    // Agents (5)
    { id: 'p_cipher_035', name: 'Wilmington Trust', legalName: 'Wilmington Trust, National Association', type: 'escrow_agent', role: 'Escrow Agent', category: 'Agent', kycStatus: 'verified', jurisdiction: 'Delaware' },
    { id: 'p_cipher_036', name: 'Computershare', legalName: 'Computershare Trust Company, N.A.', type: 'paying_agent', role: 'Paying Agent / Exchange Agent', category: 'Agent', kycStatus: 'verified', jurisdiction: 'Colorado' },
    { id: 'p_cipher_037', name: 'Goldman Sachs (Agent)', legalName: 'Goldman Sachs Bank USA', type: 'agent', role: 'Administrative Agent (Debt)', category: 'Agent', kycStatus: 'verified', jurisdiction: 'New York' },
    { id: 'p_cipher_038', name: 'Broadridge', legalName: 'Broadridge Financial Solutions, Inc.', type: 'agent', role: 'Information Agent', category: 'Agent', kycStatus: 'verified', jurisdiction: 'New York' },
    { id: 'p_cipher_039', name: 'Innisfree M&A', legalName: 'Innisfree M&A Incorporated', type: 'advisor', role: 'Proxy Solicitor', category: 'Agent', kycStatus: 'verified', jurisdiction: 'New York' },
    
    // Regulatory Advisors (4)
    { id: 'p_cipher_040', name: 'Covington & Burling', legalName: 'Covington & Burling LLP', type: 'counsel', role: 'CFIUS Counsel', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'Washington DC' },
    { id: 'p_cipher_041', name: 'Arnold & Porter', legalName: 'Arnold & Porter Kaye Scholer LLP', type: 'counsel', role: 'Antitrust Counsel', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'Washington DC' },
    { id: 'p_cipher_042', name: 'Freshfields', legalName: 'Freshfields Bruckhaus Deringer LLP', type: 'counsel', role: 'UK/EU Regulatory Counsel', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'United Kingdom' },
    { id: 'p_cipher_043', name: 'Herbert Smith Freehills', legalName: 'Herbert Smith Freehills LLP', type: 'counsel', role: 'Australian Counsel', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'Australia' },
    
    // Other Service Providers (5)
    { id: 'p_cipher_044', name: 'Marsh McLennan', legalName: 'Marsh & McLennan Companies, Inc.', type: 'advisor', role: 'Insurance Broker', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'New York' },
    { id: 'p_cipher_045', name: 'AIG', legalName: 'American International Group, Inc.', type: 'advisor', role: 'R&W Insurance Provider', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'New York' },
    { id: 'p_cipher_046', name: 'Deloitte', legalName: 'Deloitte & Touche LLP', type: 'advisor', role: 'Tax Structuring', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'New York' },
    { id: 'p_cipher_047', name: 'Kroll', legalName: 'Kroll, LLC', type: 'consultant', role: 'Valuation Services', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'New York' },
    { id: 'p_cipher_048', name: 'First American Title', legalName: 'First American Title Insurance Company', type: 'agent', role: 'Title Insurance', category: 'Agent', kycStatus: 'verified', jurisdiction: 'California' },
  ],
  
  documents: [
    // Transaction Documents (20)
    { id: 'd_cipher_001', name: 'Agreement and Plan of Merger', category: 'transaction', subcategory: 'Definitive Agreement', pages: 285, status: 'executed', version: '1.0', uploadedDate: '2024-10-15', executedDate: '2024-10-15', signatories: ['Fortress Technology Partners V, L.P.', 'Cipher Parent Holdings, Inc.', 'Cipher Merger Sub, Inc.', 'Cipher Security Systems, Inc.'], description: 'Primary merger agreement governing the take-private transaction' },
    { id: 'd_cipher_002', name: 'First Amendment to Merger Agreement', category: 'transaction', subcategory: 'Amendment', pages: 18, status: 'executed', version: '1.0', uploadedDate: '2024-12-20', executedDate: '2024-12-20', description: 'Amendment extending outside date for regulatory approvals' },
    { id: 'd_cipher_003', name: 'Second Amendment to Merger Agreement', category: 'transaction', subcategory: 'Amendment', pages: 12, status: 'draft', version: '0.8', uploadedDate: '2025-01-10', description: 'Draft amendment for CFIUS mitigation measures' },
    { id: 'd_cipher_004', name: 'Escrow Agreement - Indemnification', category: 'transaction', subcategory: 'Escrow', pages: 52, status: 'executed', version: '1.0', uploadedDate: '2025-01-05', executedDate: '2025-01-05', description: '24-month indemnification escrow - $21.5M' },
    { id: 'd_cipher_005', name: 'Escrow Agreement - R&W Insurance', category: 'transaction', subcategory: 'Escrow', pages: 35, status: 'executed', version: '1.0', uploadedDate: '2025-01-05', executedDate: '2025-01-05', description: '18-month R&W retention escrow - $10.75M' },
    { id: 'd_cipher_006', name: 'Escrow Agreement - Working Capital', category: 'transaction', subcategory: 'Escrow', pages: 28, status: 'executed', version: '1.0', uploadedDate: '2025-01-05', executedDate: '2025-01-05', description: '90-day working capital adjustment escrow - $5M' },
    { id: 'd_cipher_007', name: 'Paying Agent Agreement', category: 'transaction', subcategory: 'Agent Agreement', pages: 25, status: 'executed', version: '1.0', uploadedDate: '2025-01-08', executedDate: '2025-01-08', description: 'Computershare paying agent agreement' },
    { id: 'd_cipher_008', name: 'Letter of Transmittal', category: 'transaction', subcategory: 'Closing Document', pages: 10, status: 'final', version: '1.0', uploadedDate: '2025-01-12', description: 'Form for stockholders to submit shares' },
    { id: 'd_cipher_009', name: 'Stockholder Support Agreement - Vista', category: 'transaction', subcategory: 'Support Agreement', pages: 22, status: 'executed', version: '1.0', uploadedDate: '2024-10-15', executedDate: '2024-10-15', description: 'Vista voting agreement (38% committed)' },
    { id: 'd_cipher_010', name: 'Stockholder Support Agreement - Insight', category: 'transaction', subcategory: 'Support Agreement', pages: 18, status: 'executed', version: '1.0', uploadedDate: '2024-10-15', executedDate: '2024-10-15', description: 'Insight voting agreement (15% committed)' },
    { id: 'd_cipher_011', name: 'Stockholder Support Agreement - Management', category: 'transaction', subcategory: 'Support Agreement', pages: 15, status: 'executed', version: '1.0', uploadedDate: '2024-10-15', executedDate: '2024-10-15', description: 'Management voting agreement (8% committed)' },
    { id: 'd_cipher_012', name: 'Transition Services Agreement', category: 'transaction', subcategory: 'Ancillary Agreement', pages: 65, status: 'executed', version: '1.0', uploadedDate: '2025-01-15', executedDate: '2025-01-15', description: '18-month TSA with Vista portfolio services' },
    { id: 'd_cipher_013', name: 'Intellectual Property Assignment', category: 'transaction', subcategory: 'IP Agreement', pages: 35, status: 'executed', version: '1.0', uploadedDate: '2025-01-10', executedDate: '2025-01-10', description: 'IP assignment and license back agreement' },
    { id: 'd_cipher_014', name: 'Equity Commitment Letter', category: 'financing', subcategory: 'Commitment Letter', pages: 18, status: 'executed', version: '1.0', uploadedDate: '2024-10-15', executedDate: '2024-10-15', description: 'Fortress equity commitment - $95M' },
    { id: 'd_cipher_015', name: 'Debt Commitment Letter', category: 'financing', subcategory: 'Commitment Letter', pages: 55, status: 'executed', version: '1.0', uploadedDate: '2024-10-15', executedDate: '2024-10-15', description: 'Goldman Sachs-led debt commitment - $130M' },
    { id: 'd_cipher_016', name: 'Limited Guarantee', category: 'transaction', subcategory: 'Guarantee', pages: 15, status: 'executed', version: '1.0', uploadedDate: '2024-10-15', executedDate: '2024-10-15', description: 'Fortress GP limited guarantee - reverse termination fee' },
    { id: 'd_cipher_017', name: 'Confidentiality Agreement', category: 'transaction', subcategory: 'NDA', pages: 12, status: 'executed', version: '1.0', uploadedDate: '2024-06-01', executedDate: '2024-06-01', description: 'Original NDA with standstill and non-solicitation' },
    { id: 'd_cipher_018', name: 'Exclusivity Agreement', category: 'transaction', subcategory: 'Process Agreement', pages: 8, status: 'executed', version: '1.0', uploadedDate: '2024-09-01', executedDate: '2024-09-01', description: '60-day exclusivity period' },
    { id: 'd_cipher_019', name: 'Funds Flow Memorandum', category: 'transaction', subcategory: 'Closing Document', pages: 18, status: 'draft', version: '1.5', uploadedDate: '2025-01-18', description: 'Draft closing funds flow' },
    { id: 'd_cipher_020', name: 'Closing Checklist', category: 'transaction', subcategory: 'Closing Document', pages: 45, status: 'draft', version: '2.0', uploadedDate: '2025-01-18', description: 'Master closing checklist - 312 items' },
    
    // Disclosure Schedules (22)
    { id: 'd_cipher_021', name: 'Disclosure Schedules - Complete', category: 'disclosure', subcategory: 'Master Schedule', pages: 485, status: 'final', version: '2.0', uploadedDate: '2024-12-15', description: 'Complete disclosure schedules to merger agreement' },
    { id: 'd_cipher_022', name: 'Schedule 3.1 - Corporate Organization', category: 'disclosure', subcategory: 'Organization', pages: 42, status: 'final', version: '1.0', uploadedDate: '2024-12-01', description: 'Corporate structure - 8 entities across 5 jurisdictions' },
    { id: 'd_cipher_023', name: 'Schedule 3.2 - Capitalization', category: 'disclosure', subcategory: 'Capitalization', pages: 68, status: 'final', version: '1.0', uploadedDate: '2024-12-01', description: 'Complete cap table - 24 shareholders' },
    { id: 'd_cipher_024', name: 'Schedule 3.3 - Financial Statements', category: 'disclosure', subcategory: 'Financial', pages: 95, status: 'final', version: '1.0', uploadedDate: '2024-12-01', description: 'Audited financials and interim statements' },
    { id: 'd_cipher_025', name: 'Schedule 3.4 - Absence of Changes', category: 'disclosure', subcategory: 'MAE', pages: 22, status: 'final', version: '1.0', uploadedDate: '2024-12-01', description: 'Material changes since balance sheet date' },
    { id: 'd_cipher_026', name: 'Schedule 3.5 - Material Contracts', category: 'disclosure', subcategory: 'Contracts', pages: 185, status: 'final', version: '1.0', uploadedDate: '2024-12-01', description: 'List of 1,247 material contracts' },
    { id: 'd_cipher_027', name: 'Schedule 3.6 - Real Property', category: 'disclosure', subcategory: 'Real Estate', pages: 45, status: 'final', version: '1.0', uploadedDate: '2024-12-01', description: '18 leased locations globally' },
    { id: 'd_cipher_028', name: 'Schedule 3.7 - Intellectual Property', category: 'disclosure', subcategory: 'IP', pages: 125, status: 'final', version: '1.0', uploadedDate: '2024-12-01', description: '312 patents, 156 trademarks, extensive software' },
    { id: 'd_cipher_029', name: 'Schedule 3.8 - Litigation', category: 'disclosure', subcategory: 'Litigation', pages: 35, status: 'final', version: '1.0', uploadedDate: '2024-12-01', description: 'Pending and threatened litigation' },
    { id: 'd_cipher_030', name: 'Schedule 3.9 - Compliance with Laws', category: 'disclosure', subcategory: 'Compliance', pages: 48, status: 'final', version: '1.0', uploadedDate: '2024-12-01', description: 'Regulatory compliance across jurisdictions' },
    { id: 'd_cipher_031', name: 'Schedule 3.10 - Environmental Matters', category: 'disclosure', subcategory: 'Environmental', pages: 18, status: 'final', version: '1.0', uploadedDate: '2024-12-01', description: 'Environmental compliance' },
    { id: 'd_cipher_032', name: 'Schedule 3.11 - Employee Benefits', category: 'disclosure', subcategory: 'Benefits', pages: 75, status: 'final', version: '1.0', uploadedDate: '2024-12-01', description: 'Global benefit plans' },
    { id: 'd_cipher_033', name: 'Schedule 3.12 - Tax Matters', category: 'disclosure', subcategory: 'Tax', pages: 65, status: 'final', version: '1.0', uploadedDate: '2024-12-01', description: 'Global tax positions and returns' },
    { id: 'd_cipher_034', name: 'Schedule 3.13 - Insurance', category: 'disclosure', subcategory: 'Insurance', pages: 38, status: 'final', version: '1.0', uploadedDate: '2024-12-01', description: 'Global insurance program' },
    { id: 'd_cipher_035', name: 'Schedule 3.14 - Data Privacy', category: 'disclosure', subcategory: 'Privacy', pages: 85, status: 'final', version: '1.0', uploadedDate: '2024-12-01', description: 'GDPR, CCPA, and global privacy compliance' },
    { id: 'd_cipher_036', name: 'Schedule 3.15 - Government Contracts', category: 'disclosure', subcategory: 'Government', pages: 125, status: 'final', version: '1.0', uploadedDate: '2024-12-01', description: 'US and allied government contracts' },
    { id: 'd_cipher_037', name: 'Schedule 3.16 - Export Controls', category: 'disclosure', subcategory: 'Export', pages: 55, status: 'final', version: '1.0', uploadedDate: '2024-12-01', description: 'ITAR/EAR compliance' },
    { id: 'd_cipher_038', name: 'Schedule 3.17 - Cybersecurity', category: 'disclosure', subcategory: 'Security', pages: 42, status: 'final', version: '1.0', uploadedDate: '2024-12-01', description: 'Security certifications and incidents' },
    { id: 'd_cipher_039', name: 'Schedule 3.18 - Related Party Transactions', category: 'disclosure', subcategory: 'Related Party', pages: 18, status: 'final', version: '1.0', uploadedDate: '2024-12-01', description: 'Affiliate transactions' },
    { id: 'd_cipher_040', name: 'Schedule 3.19 - Customers and Suppliers', category: 'disclosure', subcategory: 'Commercial', pages: 55, status: 'final', version: '1.0', uploadedDate: '2024-12-01', description: 'Top 100 customers and key vendors' },
    { id: 'd_cipher_041', name: 'Schedule 3.20 - Foreign Subsidiaries', category: 'disclosure', subcategory: 'International', pages: 85, status: 'final', version: '1.0', uploadedDate: '2024-12-01', description: 'UK, Germany, Australia, Singapore subsidiaries' },
    { id: 'd_cipher_042', name: 'Schedule 3.21 - Security Clearances', category: 'disclosure', subcategory: 'Government', pages: 35, status: 'final', version: '1.0', uploadedDate: '2024-12-01', description: 'Facility and personnel clearances' },
    
    // Corporate Authorization (18)
    { id: 'd_cipher_043', name: 'Board Resolution - Target', category: 'corporate', subcategory: 'Board Action', pages: 12, status: 'executed', version: '1.0', uploadedDate: '2024-10-15', executedDate: '2024-10-15', description: 'Target board approval' },
    { id: 'd_cipher_044', name: 'Special Committee Resolution', category: 'corporate', subcategory: 'Board Action', pages: 8, status: 'executed', version: '1.0', uploadedDate: '2024-10-15', executedDate: '2024-10-15', description: 'Special committee recommendation' },
    { id: 'd_cipher_045', name: 'Board Resolution - Parent', category: 'corporate', subcategory: 'Board Action', pages: 6, status: 'executed', version: '1.0', uploadedDate: '2024-10-15', executedDate: '2024-10-15', description: 'Parent board approval' },
    { id: 'd_cipher_046', name: 'Board Resolution - Merger Sub', category: 'corporate', subcategory: 'Board Action', pages: 5, status: 'executed', version: '1.0', uploadedDate: '2024-10-15', executedDate: '2024-10-15', description: 'Merger sub board approval' },
    { id: 'd_cipher_047', name: 'LP Consent - Fortress Fund V', category: 'corporate', subcategory: 'LP Consent', pages: 8, status: 'executed', version: '1.0', uploadedDate: '2024-10-10', executedDate: '2024-10-10', description: 'Fund V LP consent' },
    { id: 'd_cipher_048', name: 'LP Consent - Fortress Fund VI', category: 'corporate', subcategory: 'LP Consent', pages: 8, status: 'executed', version: '1.0', uploadedDate: '2024-10-10', executedDate: '2024-10-10', description: 'Fund VI LP consent' },
    { id: 'd_cipher_049', name: 'Certificate of Incorporation - Target', category: 'corporate', subcategory: 'Charter Document', pages: 22, status: 'final', version: '1.0', uploadedDate: '2024-09-01', description: 'Restated certificate' },
    { id: 'd_cipher_050', name: 'Bylaws - Target', category: 'corporate', subcategory: 'Charter Document', pages: 28, status: 'final', version: '1.0', uploadedDate: '2024-09-01', description: 'Amended bylaws' },
    { id: 'd_cipher_051', name: 'Certificate of Incorporation - Parent', category: 'corporate', subcategory: 'Charter Document', pages: 15, status: 'final', version: '1.0', uploadedDate: '2024-10-10', description: 'Parent certificate' },
    { id: 'd_cipher_052', name: 'Certificate of Incorporation - Merger Sub', category: 'corporate', subcategory: 'Charter Document', pages: 10, status: 'final', version: '1.0', uploadedDate: '2024-10-10', description: 'Merger sub certificate' },
    { id: 'd_cipher_053', name: 'Good Standing - Delaware (Target)', category: 'corporate', subcategory: 'Good Standing', pages: 2, status: 'final', version: '1.0', uploadedDate: '2025-01-15', description: 'Delaware good standing' },
    { id: 'd_cipher_054', name: 'Good Standing - Texas (Target)', category: 'corporate', subcategory: 'Good Standing', pages: 2, status: 'final', version: '1.0', uploadedDate: '2025-01-15', description: 'Texas qualification' },
    { id: 'd_cipher_055', name: 'Good Standing - California (Target)', category: 'corporate', subcategory: 'Good Standing', pages: 2, status: 'final', version: '1.0', uploadedDate: '2025-01-15', description: 'California qualification' },
    { id: 'd_cipher_056', name: 'UK Companies House Filing', category: 'corporate', subcategory: 'Foreign Filing', pages: 8, status: 'final', version: '1.0', uploadedDate: '2025-01-15', description: 'UK subsidiary confirmation' },
    { id: 'd_cipher_057', name: 'German Commercial Register', category: 'corporate', subcategory: 'Foreign Filing', pages: 12, status: 'pending', version: '1.0', uploadedDate: '2025-01-15', description: 'German subsidiary registration' },
    { id: 'd_cipher_058', name: 'Australian ASIC Filing', category: 'corporate', subcategory: 'Foreign Filing', pages: 8, status: 'pending', version: '1.0', uploadedDate: '2025-01-15', description: 'Australian subsidiary registration' },
    { id: 'd_cipher_059', name: 'Secretary Certificate - Target', category: 'corporate', subcategory: 'Officer Certificate', pages: 8, status: 'draft', version: '0.9', uploadedDate: '2025-01-18', description: 'Secretary certificate (draft)' },
    { id: 'd_cipher_060', name: 'Officer Certificate - Target', category: 'corporate', subcategory: 'Officer Certificate', pages: 6, status: 'draft', version: '0.9', uploadedDate: '2025-01-18', description: 'CEO/CFO certificate (draft)' },
    
    // SEC Filings (10)
    { id: 'd_cipher_061', name: 'Form 8-K - Merger Announcement', category: 'regulatory', subcategory: 'SEC Filing', pages: 18, status: 'filed', version: '1.0', uploadedDate: '2024-10-15', filedDate: '2024-10-15', description: 'Initial announcement 8-K' },
    { id: 'd_cipher_062', name: 'Preliminary Proxy Statement (PREM14A)', category: 'regulatory', subcategory: 'SEC Filing', pages: 385, status: 'filed', version: '1.0', uploadedDate: '2024-11-15', filedDate: '2024-11-15', description: 'Preliminary proxy' },
    { id: 'd_cipher_063', name: 'SEC Comment Letter - Round 1', category: 'regulatory', subcategory: 'SEC Filing', pages: 12, status: 'final', version: '1.0', uploadedDate: '2024-12-01', description: 'SEC staff comments' },
    { id: 'd_cipher_064', name: 'Response to SEC Comments - Round 1', category: 'regulatory', subcategory: 'SEC Filing', pages: 45, status: 'filed', version: '1.0', uploadedDate: '2024-12-10', filedDate: '2024-12-10', description: 'Response to SEC comments' },
    { id: 'd_cipher_065', name: 'SEC Comment Letter - Round 2', category: 'regulatory', subcategory: 'SEC Filing', pages: 8, status: 'final', version: '1.0', uploadedDate: '2024-12-18', description: 'Follow-up SEC comments' },
    { id: 'd_cipher_066', name: 'Response to SEC Comments - Round 2', category: 'regulatory', subcategory: 'SEC Filing', pages: 25, status: 'filed', version: '1.0', uploadedDate: '2024-12-28', filedDate: '2024-12-28', description: 'Final response' },
    { id: 'd_cipher_067', name: 'Definitive Proxy Statement (DEFM14A)', category: 'regulatory', subcategory: 'SEC Filing', pages: 425, status: 'filed', version: '1.0', uploadedDate: '2025-01-05', filedDate: '2025-01-05', description: 'Definitive proxy' },
    { id: 'd_cipher_068', name: 'Schedule 13E-3', category: 'regulatory', subcategory: 'SEC Filing', pages: 55, status: 'filed', version: '1.0', uploadedDate: '2024-11-15', filedDate: '2024-11-15', description: 'Going private statement' },
    { id: 'd_cipher_069', name: 'Form 8-K - Stockholder Approval', category: 'regulatory', subcategory: 'SEC Filing', pages: 10, status: 'draft', version: '0.9', uploadedDate: '2025-01-18', description: 'Meeting results (draft)' },
    { id: 'd_cipher_070', name: 'Form 8-K - Closing', category: 'regulatory', subcategory: 'SEC Filing', pages: 15, status: 'draft', version: '0.5', uploadedDate: '2025-01-18', description: 'Closing announcement (draft)' },
    
    // Regulatory Filings (12)
    { id: 'd_cipher_071', name: 'HSR Act Filing', category: 'regulatory', subcategory: 'Antitrust', pages: 55, status: 'filed', version: '1.0', uploadedDate: '2024-10-30', filedDate: '2024-10-30', description: 'Hart-Scott-Rodino filing' },
    { id: 'd_cipher_072', name: 'HSR Second Request', category: 'regulatory', subcategory: 'Antitrust', pages: 8, status: 'final', version: '1.0', uploadedDate: '2024-11-30', description: 'Second request received' },
    { id: 'd_cipher_073', name: 'HSR Second Request Response', category: 'regulatory', subcategory: 'Antitrust', pages: 850, status: 'filed', version: '1.0', uploadedDate: '2025-01-10', filedDate: '2025-01-10', description: 'Substantial compliance certification' },
    { id: 'd_cipher_074', name: 'CFIUS Joint Voluntary Notice', category: 'regulatory', subcategory: 'National Security', pages: 125, status: 'filed', version: '1.0', uploadedDate: '2024-11-01', filedDate: '2024-11-01', description: 'CFIUS filing' },
    { id: 'd_cipher_075', name: 'CFIUS Additional Information Request', category: 'regulatory', subcategory: 'National Security', pages: 15, status: 'final', version: '1.0', uploadedDate: '2024-12-01', description: 'CFIUS questions' },
    { id: 'd_cipher_076', name: 'CFIUS Response', category: 'regulatory', subcategory: 'National Security', pages: 185, status: 'filed', version: '1.0', uploadedDate: '2024-12-20', filedDate: '2024-12-20', description: 'Response to CFIUS' },
    { id: 'd_cipher_077', name: 'CFIUS Mitigation Agreement', category: 'regulatory', subcategory: 'National Security', pages: 45, status: 'draft', version: '0.8', uploadedDate: '2025-01-15', description: 'Draft mitigation agreement' },
    { id: 'd_cipher_078', name: 'UK National Security Filing', category: 'regulatory', subcategory: 'Foreign Filing', pages: 65, status: 'filed', version: '1.0', uploadedDate: '2024-11-15', filedDate: '2024-11-15', description: 'UK NSI Act notification' },
    { id: 'd_cipher_079', name: 'German FDI Filing', category: 'regulatory', subcategory: 'Foreign Filing', pages: 55, status: 'filed', version: '1.0', uploadedDate: '2024-11-15', filedDate: '2024-11-15', description: 'German foreign investment filing' },
    { id: 'd_cipher_080', name: 'Australian FIRB Filing', category: 'regulatory', subcategory: 'Foreign Filing', pages: 48, status: 'filed', version: '1.0', uploadedDate: '2024-11-15', filedDate: '2024-11-15', description: 'Australian FIRB notification' },
    { id: 'd_cipher_081', name: 'Delaware Merger Filing', category: 'regulatory', subcategory: 'State Filing', pages: 8, status: 'draft', version: '0.9', uploadedDate: '2025-01-18', description: 'Certificate of merger (draft)' },
    { id: 'd_cipher_082', name: 'NASDAQ Delisting Application', category: 'regulatory', subcategory: 'Exchange Filing', pages: 12, status: 'draft', version: '0.9', uploadedDate: '2025-01-18', description: 'Delisting application (draft)' },
    
    // Due Diligence Reports (15)
    { id: 'd_cipher_083', name: 'Quality of Earnings Report', category: 'due_diligence', subcategory: 'Financial DD', pages: 165, status: 'final', version: '1.0', uploadedDate: '2024-09-15', description: 'KPMG QoE - 3 year lookback' },
    { id: 'd_cipher_084', name: 'Legal Due Diligence Report', category: 'due_diligence', subcategory: 'Legal DD', pages: 245, status: 'final', version: '1.0', uploadedDate: '2024-09-20', description: 'Simpson Thacher comprehensive legal DD' },
    { id: 'd_cipher_085', name: 'Commercial Due Diligence Report', category: 'due_diligence', subcategory: 'Commercial DD', pages: 125, status: 'final', version: '1.0', uploadedDate: '2024-09-10', description: 'McKinsey market analysis' },
    { id: 'd_cipher_086', name: 'Technology Due Diligence Report', category: 'due_diligence', subcategory: 'Technical DD', pages: 95, status: 'final', version: '1.0', uploadedDate: '2024-09-18', description: 'Technology stack review' },
    { id: 'd_cipher_087', name: 'Cybersecurity Assessment', category: 'due_diligence', subcategory: 'Security DD', pages: 145, status: 'final', version: '1.0', uploadedDate: '2024-09-22', description: 'Mandiant security assessment' },
    { id: 'd_cipher_088', name: 'IP Due Diligence Report', category: 'due_diligence', subcategory: 'IP DD', pages: 115, status: 'final', version: '1.0', uploadedDate: '2024-09-25', description: 'Fish & Richardson IP analysis' },
    { id: 'd_cipher_089', name: 'Tax Due Diligence Report', category: 'due_diligence', subcategory: 'Tax DD', pages: 135, status: 'final', version: '1.0', uploadedDate: '2024-09-28', description: 'Deloitte global tax analysis' },
    { id: 'd_cipher_090', name: 'HR Due Diligence Report', category: 'due_diligence', subcategory: 'HR DD', pages: 65, status: 'final', version: '1.0', uploadedDate: '2024-09-20', description: 'Global HR and benefits review' },
    { id: 'd_cipher_091', name: 'Government Contracts Review', category: 'due_diligence', subcategory: 'Government DD', pages: 185, status: 'final', version: '1.0', uploadedDate: '2024-09-30', description: 'Government contract compliance review' },
    { id: 'd_cipher_092', name: 'Export Control Assessment', category: 'due_diligence', subcategory: 'Regulatory DD', pages: 75, status: 'final', version: '1.0', uploadedDate: '2024-10-02', description: 'ITAR/EAR compliance assessment' },
    { id: 'd_cipher_093', name: 'Environmental Phase I - Austin HQ', category: 'due_diligence', subcategory: 'Environmental DD', pages: 62, status: 'final', version: '1.0', uploadedDate: '2024-09-05', description: 'Phase I ESA - headquarters' },
    { id: 'd_cipher_094', name: 'Environmental Phase I - Data Centers', category: 'due_diligence', subcategory: 'Environmental DD', pages: 85, status: 'final', version: '1.0', uploadedDate: '2024-09-08', description: 'Phase I ESA - 3 data center locations' },
    { id: 'd_cipher_095', name: 'Insurance Due Diligence Report', category: 'due_diligence', subcategory: 'Insurance DD', pages: 48, status: 'final', version: '1.0', uploadedDate: '2024-09-12', description: 'Marsh insurance review' },
    { id: 'd_cipher_096', name: 'Operational Due Diligence', category: 'due_diligence', subcategory: 'Operational DD', pages: 95, status: 'final', version: '1.0', uploadedDate: '2024-09-25', description: 'A&M operational assessment' },
    { id: 'd_cipher_097', name: 'Lien and Litigation Search', category: 'due_diligence', subcategory: 'Legal DD', pages: 42, status: 'final', version: '1.0', uploadedDate: '2024-10-05', description: 'Global lien and judgment searches' },
    
    // Financial Documents (10)
    { id: 'd_cipher_098', name: 'Audited Financial Statements (2022-2024)', category: 'financial', subcategory: 'Audited Financials', pages: 185, status: 'final', version: '1.0', uploadedDate: '2024-08-15', description: 'Three years audited - EY' },
    { id: 'd_cipher_099', name: 'Interim Financial Statements (Q3 2024)', category: 'financial', subcategory: 'Interim Financials', pages: 45, status: 'final', version: '1.0', uploadedDate: '2024-11-15', description: 'Unaudited Q3 2024' },
    { id: 'd_cipher_100', name: 'Net Working Capital Statement', category: 'financial', subcategory: 'Working Capital', pages: 25, status: 'draft', version: '1.5', uploadedDate: '2025-01-18', description: 'Estimated closing NWC' },
    { id: 'd_cipher_101', name: 'Closing Balance Sheet', category: 'financial', subcategory: 'Closing Financials', pages: 18, status: 'draft', version: '0.8', uploadedDate: '2025-01-18', description: 'Estimated closing balance sheet' },
    { id: 'd_cipher_102', name: 'Indebtedness Certificate', category: 'financial', subcategory: 'Debt', pages: 12, status: 'draft', version: '0.9', uploadedDate: '2025-01-18', description: 'Outstanding indebtedness' },
    { id: 'd_cipher_103', name: 'Transaction Expenses Schedule', category: 'financial', subcategory: 'Expenses', pages: 8, status: 'draft', version: '1.2', uploadedDate: '2025-01-18', description: 'Seller transaction expenses' },
    { id: 'd_cipher_104', name: 'Fairness Opinion - Citi', category: 'financial', subcategory: 'Valuation', pages: 35, status: 'final', version: '1.0', uploadedDate: '2024-10-15', description: 'Fairness opinion to target board' },
    { id: 'd_cipher_105', name: 'Fairness Opinion - Qatalyst', category: 'financial', subcategory: 'Valuation', pages: 32, status: 'final', version: '1.0', uploadedDate: '2024-10-15', description: 'Second fairness opinion' },
    { id: 'd_cipher_106', name: 'Solvency Certificate', category: 'financial', subcategory: 'Solvency', pages: 5, status: 'draft', version: '0.9', uploadedDate: '2025-01-18', description: 'CFO solvency certificate (draft)' },
    { id: 'd_cipher_107', name: 'Kroll Valuation Report', category: 'financial', subcategory: 'Valuation', pages: 85, status: 'final', version: '1.0', uploadedDate: '2024-10-10', description: 'Independent valuation' },
    
    // Legal Opinions (8)
    { id: 'd_cipher_108', name: 'Legal Opinion - Target Counsel', category: 'legal', subcategory: 'Legal Opinion', pages: 28, status: 'draft', version: '0.9', uploadedDate: '2025-01-18', description: 'Kirkland opinion (draft)' },
    { id: 'd_cipher_109', name: 'Legal Opinion - Buyer Counsel', category: 'legal', subcategory: 'Legal Opinion', pages: 25, status: 'draft', version: '0.9', uploadedDate: '2025-01-18', description: 'Simpson Thacher opinion (draft)' },
    { id: 'd_cipher_110', name: 'Tax Opinion', category: 'legal', subcategory: 'Tax Opinion', pages: 22, status: 'draft', version: '0.8', uploadedDate: '2025-01-18', description: 'Deloitte tax opinion (draft)' },
    { id: 'd_cipher_111', name: 'UK Legal Opinion', category: 'legal', subcategory: 'Legal Opinion', pages: 18, status: 'draft', version: '0.8', uploadedDate: '2025-01-18', description: 'Freshfields UK opinion (draft)' },
    { id: 'd_cipher_112', name: 'German Legal Opinion', category: 'legal', subcategory: 'Legal Opinion', pages: 15, status: 'draft', version: '0.7', uploadedDate: '2025-01-18', description: 'German counsel opinion (draft)' },
    { id: 'd_cipher_113', name: 'Australian Legal Opinion', category: 'legal', subcategory: 'Legal Opinion', pages: 15, status: 'draft', version: '0.7', uploadedDate: '2025-01-18', description: 'HSF Australia opinion (draft)' },
    { id: 'd_cipher_114', name: 'FIRPTA Certificate', category: 'legal', subcategory: 'Tax Certificate', pages: 4, status: 'draft', version: '0.9', uploadedDate: '2025-01-18', description: 'FIRPTA certificate (draft)' },
    { id: 'd_cipher_115', name: 'W-9 Forms (All Recipients)', category: 'legal', subcategory: 'Tax Forms', pages: 125, status: 'review', version: '1.0', uploadedDate: '2025-01-15', description: 'W-9 forms - 85% complete' },
    
    // Employment Documents (10)
    { id: 'd_cipher_116', name: 'Employment Agreement - CEO', category: 'employment', subcategory: 'Executive Employment', pages: 35, status: 'executed', version: '1.0', uploadedDate: '2025-01-10', executedDate: '2025-01-10', description: '5-year employment agreement' },
    { id: 'd_cipher_117', name: 'Employment Agreement - CFO', category: 'employment', subcategory: 'Executive Employment', pages: 32, status: 'executed', version: '1.0', uploadedDate: '2025-01-10', executedDate: '2025-01-10', description: '4-year employment agreement' },
    { id: 'd_cipher_118', name: 'Employment Agreement - CTO', category: 'employment', subcategory: 'Executive Employment', pages: 32, status: 'executed', version: '1.0', uploadedDate: '2025-01-10', executedDate: '2025-01-10', description: '4-year employment agreement' },
    { id: 'd_cipher_119', name: 'Employment Agreement - CISO', category: 'employment', subcategory: 'Executive Employment', pages: 30, status: 'executed', version: '1.0', uploadedDate: '2025-01-10', executedDate: '2025-01-10', description: '4-year employment agreement' },
    { id: 'd_cipher_120', name: 'Retention Bonus Agreements', category: 'employment', subcategory: 'Retention', pages: 185, status: 'executed', version: '1.0', uploadedDate: '2025-01-12', executedDate: '2025-01-12', description: 'Retention for 65 key employees' },
    { id: 'd_cipher_121', name: 'Non-Competition Agreements', category: 'employment', subcategory: 'Restrictive Covenants', pages: 48, status: 'executed', version: '1.0', uploadedDate: '2025-01-10', executedDate: '2025-01-10', description: 'Executive non-competes' },
    { id: 'd_cipher_122', name: 'Management Equity Plan', category: 'employment', subcategory: 'Equity Plan', pages: 55, status: 'final', version: '1.0', uploadedDate: '2025-01-15', description: 'Post-closing equity incentive plan' },
    { id: 'd_cipher_123', name: 'Option Cancellation Agreements', category: 'employment', subcategory: 'Equity Treatment', pages: 165, status: 'review', version: '1.0', uploadedDate: '2025-01-15', description: 'Option holder agreements - 90% signed' },
    { id: 'd_cipher_124', name: 'RSU Settlement Agreements', category: 'employment', subcategory: 'Equity Treatment', pages: 125, status: 'review', version: '1.0', uploadedDate: '2025-01-15', description: 'RSU holder agreements - 85% signed' },
    { id: 'd_cipher_125', name: 'UK Employment Consultation', category: 'employment', subcategory: 'International', pages: 35, status: 'final', version: '1.0', uploadedDate: '2025-01-05', description: 'UK TUPE consultation complete' },
    
    // Financing Documents (12)
    { id: 'd_cipher_126', name: 'Credit Agreement', category: 'financing', subcategory: 'Credit Agreement', pages: 285, status: 'executed', version: '1.0', uploadedDate: '2025-01-15', executedDate: '2025-01-15', description: '$130M senior secured credit facility' },
    { id: 'd_cipher_127', name: 'Security Agreement', category: 'financing', subcategory: 'Security Documents', pages: 65, status: 'executed', version: '1.0', uploadedDate: '2025-01-15', executedDate: '2025-01-15', description: 'Collateral security agreement' },
    { id: 'd_cipher_128', name: 'Pledge Agreement', category: 'financing', subcategory: 'Security Documents', pages: 45, status: 'executed', version: '1.0', uploadedDate: '2025-01-15', executedDate: '2025-01-15', description: 'Equity pledge agreement' },
    { id: 'd_cipher_129', name: 'Guaranty Agreement', category: 'financing', subcategory: 'Guaranty', pages: 32, status: 'executed', version: '1.0', uploadedDate: '2025-01-15', executedDate: '2025-01-15', description: 'Subsidiary guaranty' },
    { id: 'd_cipher_130', name: 'Intercreditor Agreement', category: 'financing', subcategory: 'Intercreditor', pages: 55, status: 'executed', version: '1.0', uploadedDate: '2025-01-15', executedDate: '2025-01-15', description: 'First/second lien intercreditor' },
    { id: 'd_cipher_131', name: 'UCC-1 Financing Statements', category: 'financing', subcategory: 'Perfection', pages: 18, status: 'draft', version: '0.9', uploadedDate: '2025-01-18', description: 'UCC filings (draft)' },
    { id: 'd_cipher_132', name: 'IP Security Agreement', category: 'financing', subcategory: 'Security Documents', pages: 25, status: 'executed', version: '1.0', uploadedDate: '2025-01-15', executedDate: '2025-01-15', description: 'IP security agreement' },
    { id: 'd_cipher_133', name: 'Control Agreements', category: 'financing', subcategory: 'Perfection', pages: 48, status: 'review', version: '1.0', uploadedDate: '2025-01-18', description: 'Deposit account control - 80% complete' },
    { id: 'd_cipher_134', name: 'Payoff Letter - Existing Debt', category: 'financing', subcategory: 'Payoff', pages: 12, status: 'final', version: '1.0', uploadedDate: '2025-01-15', description: 'Payoff of existing facility' },
    { id: 'd_cipher_135', name: 'Lien Releases', category: 'financing', subcategory: 'Release', pages: 15, status: 'draft', version: '0.9', uploadedDate: '2025-01-18', description: 'Lien release forms (draft)' },
    { id: 'd_cipher_136', name: 'Mezzanine Note Purchase Agreement', category: 'financing', subcategory: 'Mezzanine', pages: 85, status: 'executed', version: '1.0', uploadedDate: '2025-01-15', executedDate: '2025-01-15', description: '$25M mezzanine facility' },
    { id: 'd_cipher_137', name: 'Subordination Agreement', category: 'financing', subcategory: 'Subordination', pages: 35, status: 'executed', version: '1.0', uploadedDate: '2025-01-15', executedDate: '2025-01-15', description: 'Mezzanine subordination' },
    
    // Third Party Consents (8)
    { id: 'd_cipher_138', name: 'Customer Consent - US Government', category: 'regulatory', subcategory: 'Third Party Consent', pages: 8, status: 'pending', version: '1.0', uploadedDate: '2025-01-10', description: 'Government contract novation (pending)' },
    { id: 'd_cipher_139', name: 'Customer Consent - Microsoft', category: 'regulatory', subcategory: 'Third Party Consent', pages: 5, status: 'executed', version: '1.0', uploadedDate: '2025-01-08', executedDate: '2025-01-08', description: 'Microsoft partnership consent' },
    { id: 'd_cipher_140', name: 'Customer Consent - AWS', category: 'regulatory', subcategory: 'Third Party Consent', pages: 6, status: 'executed', version: '1.0', uploadedDate: '2025-01-05', executedDate: '2025-01-05', description: 'AWS marketplace consent' },
    { id: 'd_cipher_141', name: 'Landlord Consent - Austin HQ', category: 'regulatory', subcategory: 'Third Party Consent', pages: 8, status: 'executed', version: '1.0', uploadedDate: '2025-01-02', executedDate: '2025-01-02', description: 'HQ lease assignment' },
    { id: 'd_cipher_142', name: 'Landlord Consent - UK Office', category: 'regulatory', subcategory: 'Third Party Consent', pages: 6, status: 'executed', version: '1.0', uploadedDate: '2025-01-05', executedDate: '2025-01-05', description: 'London office lease' },
    { id: 'd_cipher_143', name: 'Insurance Carrier Consent', category: 'regulatory', subcategory: 'Third Party Consent', pages: 5, status: 'executed', version: '1.0', uploadedDate: '2025-01-10', executedDate: '2025-01-10', description: 'D&O policy assignment' },
    { id: 'd_cipher_144', name: 'Bank Consent - Operating Accounts', category: 'regulatory', subcategory: 'Third Party Consent', pages: 4, status: 'pending', version: '1.0', uploadedDate: '2025-01-15', description: 'JPMorgan account consent (pending)' },
    { id: 'd_cipher_145', name: 'Security Clearance Sponsor Transfer', category: 'regulatory', subcategory: 'Government Consent', pages: 15, status: 'pending', version: '1.0', uploadedDate: '2025-01-10', description: 'DCSA sponsor transfer (pending)' },
  ],
  
  capTable: [
    // Institutional Investors (6)
    { id: 'ct_cipher_001', name: 'Vista Equity Partners', legalName: 'Vista Equity Partners Fund VII, L.P.', type: 'institutional', securityType: 'preferred_c', sharesOwned: 8170000, ownershipPercentage: 38.0, grossProceeds: 81700000, escrowHoldback: 8170000, expenseAllocation: 2451000, netProceeds: 71079000, kycStatus: 'verified', bankVerified: true, role: 'Series C Lead / Board Member' },
    { id: 'ct_cipher_002', name: 'Insight Partners', legalName: 'Insight Partners XII, L.P.', type: 'institutional', securityType: 'preferred_b', sharesOwned: 3225000, ownershipPercentage: 15.0, grossProceeds: 32250000, escrowHoldback: 3225000, expenseAllocation: 968000, netProceeds: 28057000, kycStatus: 'verified', bankVerified: true, role: 'Series B Lead / Board Member' },
    { id: 'ct_cipher_003', name: 'Battery Ventures', legalName: 'Battery Ventures XII, L.P.', type: 'institutional', securityType: 'preferred_a', sharesOwned: 1720000, ownershipPercentage: 8.0, grossProceeds: 17200000, escrowHoldback: 1720000, expenseAllocation: 516000, netProceeds: 14964000, kycStatus: 'verified', bankVerified: true, role: 'Series A Lead' },
    { id: 'ct_cipher_004', name: 'Andreessen Horowitz', legalName: 'AH Capital Management, L.L.C.', type: 'institutional', securityType: 'preferred_b', sharesOwned: 1290000, ownershipPercentage: 6.0, grossProceeds: 12900000, escrowHoldback: 1290000, expenseAllocation: 387000, netProceeds: 11223000, kycStatus: 'verified', bankVerified: true, role: 'Series B Co-Investor' },
    { id: 'ct_cipher_005', name: 'Fidelity Investments', legalName: 'Fidelity Management & Research Company', type: 'institutional', securityType: 'common', sharesOwned: 860000, ownershipPercentage: 4.0, grossProceeds: 8600000, escrowHoldback: 860000, expenseAllocation: 258000, netProceeds: 7482000, kycStatus: 'verified', bankVerified: true, role: 'Public Market Investor' },
    { id: 'ct_cipher_006', name: 'T. Rowe Price', legalName: 'T. Rowe Price Growth Stock Fund', type: 'institutional', securityType: 'common', sharesOwned: 645000, ownershipPercentage: 3.0, grossProceeds: 6450000, escrowHoldback: 645000, expenseAllocation: 194000, netProceeds: 5611000, kycStatus: 'verified', bankVerified: true, role: 'Public Market Investor' },
    
    // Founders & Executives (8)
    { id: 'ct_cipher_007', name: 'Michael Sentonas', legalName: 'Michael J. Sentonas', type: 'founder', securityType: 'common', sharesOwned: 1075000, ownershipPercentage: 5.0, grossProceeds: 10750000, escrowHoldback: 1075000, expenseAllocation: 323000, netProceeds: 9352000, taxWithholding: 2687500, kycStatus: 'verified', bankVerified: true, role: 'CEO & Co-Founder' },
    { id: 'ct_cipher_008', name: 'George Kurtz', legalName: 'George P. Kurtz', type: 'founder', securityType: 'common', sharesOwned: 860000, ownershipPercentage: 4.0, grossProceeds: 8600000, escrowHoldback: 860000, expenseAllocation: 258000, netProceeds: 7482000, taxWithholding: 2150000, kycStatus: 'verified', bankVerified: true, role: 'Co-Founder & Board Member' },
    { id: 'ct_cipher_009', name: 'Burt Podbere', legalName: 'Burton W. Podbere', type: 'executive', securityType: 'common', sharesOwned: 430000, ownershipPercentage: 2.0, grossProceeds: 4300000, escrowHoldback: 430000, expenseAllocation: 129000, netProceeds: 3741000, taxWithholding: 1075000, kycStatus: 'verified', bankVerified: true, role: 'CFO' },
    { id: 'ct_cipher_010', name: 'Shawn Henry', legalName: 'Shawn D. Henry', type: 'executive', securityType: 'common', sharesOwned: 322500, ownershipPercentage: 1.5, grossProceeds: 3225000, escrowHoldback: 322500, expenseAllocation: 97000, netProceeds: 2805500, taxWithholding: 806250, kycStatus: 'verified', bankVerified: true, role: 'Chief Security Officer' },
    { id: 'ct_cipher_011', name: 'Adam Meyers', legalName: 'Adam S. Meyers', type: 'executive', securityType: 'common', sharesOwned: 215000, ownershipPercentage: 1.0, grossProceeds: 2150000, escrowHoldback: 215000, expenseAllocation: 65000, netProceeds: 1870000, taxWithholding: 537500, kycStatus: 'verified', bankVerified: true, role: 'Chief Intelligence Officer' },
    { id: 'ct_cipher_012', name: 'Jen Easterly', legalName: 'Jennifer L. Easterly', type: 'executive', securityType: 'common', sharesOwned: 172000, ownershipPercentage: 0.8, grossProceeds: 1720000, escrowHoldback: 172000, expenseAllocation: 52000, netProceeds: 1496000, taxWithholding: 430000, kycStatus: 'verified', bankVerified: true, role: 'Chief Strategy Officer' },
    { id: 'ct_cipher_013', name: 'Colin Black', legalName: 'Colin R. Black', type: 'executive', securityType: 'common', sharesOwned: 129000, ownershipPercentage: 0.6, grossProceeds: 1290000, escrowHoldback: 129000, expenseAllocation: 39000, netProceeds: 1122000, taxWithholding: 322500, kycStatus: 'verified', bankVerified: true, role: 'Chief Revenue Officer' },
    { id: 'ct_cipher_014', name: 'Maria Martinez', legalName: 'Maria A. Martinez', type: 'executive', securityType: 'common', sharesOwned: 107500, ownershipPercentage: 0.5, grossProceeds: 1075000, escrowHoldback: 107500, expenseAllocation: 32000, netProceeds: 935500, taxWithholding: 268750, kycStatus: 'verified', bankVerified: true, role: 'Chief People Officer' },
    
    // Employee Option/RSU Holders (8)
    { id: 'ct_cipher_015', name: 'VP Engineering Pool', legalName: 'Various - VP Engineering', type: 'employee', securityType: 'options', sharesOwned: 322500, ownershipPercentage: 1.5, grossProceeds: 3225000, escrowHoldback: 322500, expenseAllocation: 97000, netProceeds: 2805500, taxWithholding: 806250, kycStatus: 'verified', bankVerified: true, role: 'VP Engineering (5 holders)', vestingStatus: 'fully_vested' },
    { id: 'ct_cipher_016', name: 'VP Sales Pool', legalName: 'Various - VP Sales', type: 'employee', securityType: 'options', sharesOwned: 258000, ownershipPercentage: 1.2, grossProceeds: 2580000, escrowHoldback: 258000, expenseAllocation: 77000, netProceeds: 2245000, taxWithholding: 645000, kycStatus: 'verified', bankVerified: true, role: 'VP Sales (4 holders)', vestingStatus: 'fully_vested' },
    { id: 'ct_cipher_017', name: 'Director Pool', legalName: 'Various - Directors', type: 'employee', securityType: 'options', sharesOwned: 387000, ownershipPercentage: 1.8, grossProceeds: 3870000, escrowHoldback: 387000, expenseAllocation: 116000, netProceeds: 3367000, taxWithholding: 967500, kycStatus: 'pending', bankVerified: false, role: 'Directors (18 holders)', vestingStatus: 'partially_vested' },
    { id: 'ct_cipher_018', name: 'Senior Manager Pool', legalName: 'Various - Senior Managers', type: 'employee', securityType: 'options', sharesOwned: 301000, ownershipPercentage: 1.4, grossProceeds: 3010000, escrowHoldback: 301000, expenseAllocation: 90000, netProceeds: 2619000, taxWithholding: 752500, kycStatus: 'pending', bankVerified: false, role: 'Senior Managers (42 holders)', vestingStatus: 'partially_vested' },
    { id: 'ct_cipher_019', name: 'RSU Pool - Engineering', legalName: 'Various - Engineering RSUs', type: 'employee', securityType: 'rsu', sharesOwned: 236500, ownershipPercentage: 1.1, grossProceeds: 2365000, escrowHoldback: 236500, expenseAllocation: 71000, netProceeds: 2057500, taxWithholding: 591250, kycStatus: 'verified', bankVerified: true, role: 'Engineering RSUs (125 holders)', vestingStatus: 'fully_vested' },
    { id: 'ct_cipher_020', name: 'RSU Pool - Other', legalName: 'Various - Other RSUs', type: 'employee', securityType: 'rsu', sharesOwned: 172000, ownershipPercentage: 0.8, grossProceeds: 1720000, escrowHoldback: 172000, expenseAllocation: 52000, netProceeds: 1496000, taxWithholding: 430000, kycStatus: 'pending', bankVerified: false, role: 'Other RSUs (185 holders)', vestingStatus: 'partially_vested' },
    { id: 'ct_cipher_021', name: 'PSU Pool - Executives', legalName: 'Various - Executive PSUs', type: 'employee', securityType: 'psu', sharesOwned: 129000, ownershipPercentage: 0.6, grossProceeds: 1290000, escrowHoldback: 129000, expenseAllocation: 39000, netProceeds: 1122000, taxWithholding: 322500, kycStatus: 'verified', bankVerified: true, role: 'Executive PSUs (12 holders)', vestingStatus: 'fully_vested' },
    { id: 'ct_cipher_022', name: 'ESPP Pool', legalName: 'Various - ESPP Participants', type: 'employee', securityType: 'common', sharesOwned: 64500, ownershipPercentage: 0.3, grossProceeds: 645000, escrowHoldback: 64500, expenseAllocation: 19000, netProceeds: 561500, taxWithholding: 161250, kycStatus: 'verified', bankVerified: true, role: 'ESPP (580 participants)' },
    
    // Board Members & Advisors (2)
    { id: 'ct_cipher_023', name: 'Board Member Pool', legalName: 'Various Independent Directors', type: 'other', securityType: 'common', sharesOwned: 107500, ownershipPercentage: 0.5, grossProceeds: 1075000, escrowHoldback: 107500, expenseAllocation: 32000, netProceeds: 935500, kycStatus: 'verified', bankVerified: true, role: 'Independent Directors (4)' },
    { id: 'ct_cipher_024', name: 'Strategic Advisors', legalName: 'Various Strategic Advisors', type: 'other', securityType: 'options', sharesOwned: 43000, ownershipPercentage: 0.2, grossProceeds: 430000, escrowHoldback: 43000, expenseAllocation: 13000, netProceeds: 374000, kycStatus: 'flagged', bankVerified: false, role: 'Advisors (8 holders)' },
  ],
  
  waterfall: [
    { id: 'wf_cipher_001', priority: 1, name: 'Escrow Holdback (General Indemnification)', type: 'escrow', amount: 21500000, percentage: 10.0, recipients: 1, status: 'pending', description: '24-month holdback for indemnification claims', paymentMethod: 'escrow_release', expectedPaymentDate: '2027-01-22', conditions: ['No pending claims', 'Survival period expiration'] },
    { id: 'wf_cipher_002', priority: 2, name: 'Escrow Holdback (R&W Insurance Retention)', type: 'escrow', amount: 10750000, percentage: 5.0, recipients: 1, status: 'pending', description: '18-month R&W insurance retention', paymentMethod: 'escrow_release', expectedPaymentDate: '2026-07-22' },
    { id: 'wf_cipher_003', priority: 3, name: 'Escrow Holdback (Working Capital)', type: 'escrow', amount: 5000000, percentage: 2.3, recipients: 1, status: 'pending', description: '90-day working capital adjustment escrow', paymentMethod: 'escrow_release', expectedPaymentDate: '2025-04-22' },
    { id: 'wf_cipher_004', priority: 4, name: 'Transaction Expenses', type: 'expense', amount: 12900000, percentage: 6.0, recipients: 18, status: 'pending', description: 'Legal, banking, accounting, and advisory fees', paymentMethod: 'wire' },
    { id: 'wf_cipher_005', priority: 5, name: 'Existing Debt Payoff', type: 'debt', amount: 28380000, percentage: 13.2, recipients: 1, status: 'pending', description: 'Payoff of existing credit facility', paymentMethod: 'wire', expectedPaymentDate: '2025-01-22' },
    { id: 'wf_cipher_006', priority: 6, name: 'Series C Preferred Liquidation', type: 'preferred', amount: 81700000, percentage: 38.0, recipients: 1, status: 'pending', description: '1x non-participating liquidation preference', paymentMethod: 'wire' },
    { id: 'wf_cipher_007', priority: 7, name: 'Series B Preferred Liquidation', type: 'preferred', amount: 45150000, percentage: 21.0, recipients: 2, status: 'pending', description: '1x non-participating liquidation preference', paymentMethod: 'wire' },
    { id: 'wf_cipher_008', priority: 8, name: 'Series A Preferred Liquidation', type: 'preferred', amount: 17200000, percentage: 8.0, recipients: 1, status: 'pending', description: '1x non-participating liquidation preference', paymentMethod: 'wire' },
    { id: 'wf_cipher_009', priority: 9, name: 'Common Stock Distribution', type: 'common', amount: 29670000, percentage: 13.8, recipients: 24, status: 'pending', description: 'Pro-rata distribution to common stockholders', paymentMethod: 'wire' },
    { id: 'wf_cipher_010', priority: 10, name: 'Earnout (Year 1)', type: 'earnout', amount: 10750000, percentage: 5.0, recipients: 24, status: 'pending', description: 'Year 1 revenue earnout - $150M threshold', paymentMethod: 'wire', expectedPaymentDate: '2026-03-31', conditions: ['FY2025 revenue >= $150M'] },
  ],
  
  kycSummary: {
    total: 24,
    verified: 16,
    pending: 6,
    flagged: 1,
    failed: 0,
    notStarted: 1,
    pep: 1,
    sanctionsHits: 0,
    adverseMedia: 2
  },
  
  timeline: [
    { id: 'tm_cipher_001', name: 'NDA Executed', date: '2024-06-01', status: 'completed', description: 'Confidentiality agreement signed' },
    { id: 'tm_cipher_002', name: 'Management Presentation', date: '2024-07-15', status: 'completed', description: 'Initial management meeting' },
    { id: 'tm_cipher_003', name: 'Exclusivity Granted', date: '2024-09-01', status: 'completed', description: '60-day exclusivity period' },
    { id: 'tm_cipher_004', name: 'Due Diligence Complete', date: '2024-10-05', status: 'completed', description: 'All DD workstreams completed' },
    { id: 'tm_cipher_005', name: 'Merger Agreement Signed', date: '2024-10-15', status: 'completed', description: 'Definitive agreement executed' },
    { id: 'tm_cipher_006', name: 'HSR Filing', date: '2024-10-30', status: 'completed', description: 'Hart-Scott-Rodino filing' },
    { id: 'tm_cipher_007', name: 'CFIUS Filing', date: '2024-11-01', status: 'completed', description: 'CFIUS joint voluntary notice' },
    { id: 'tm_cipher_008', name: 'Proxy Statement Filed', date: '2025-01-05', status: 'completed', description: 'DEFM14A filed with SEC' },
    { id: 'tm_cipher_009', name: 'HSR Second Request Response', date: '2025-01-10', status: 'completed', description: 'Substantial compliance certified' },
    { id: 'tm_cipher_010', name: 'HSR Clearance', date: '2025-01-20', status: 'pending', description: 'Expected HSR clearance', responsible: 'Arnold & Porter' },
    { id: 'tm_cipher_011', name: 'CFIUS Clearance', date: '2025-01-21', status: 'pending', description: 'Expected CFIUS clearance', responsible: 'Covington & Burling' },
    { id: 'tm_cipher_012', name: 'Stockholder Meeting', date: '2025-01-21', status: 'pending', description: 'Special meeting of stockholders' },
    { id: 'tm_cipher_013', name: 'Closing', date: '2025-01-22', status: 'pending', description: 'Transaction closing', responsible: 'Simpson Thacher' },
    { id: 'tm_cipher_014', name: 'Payment Distribution', date: '2025-01-24', status: 'pending', description: 'Merger consideration distributed', responsible: 'Computershare' },
  ],
  
  financials: {
    purchasePrice: 215000000,
    equityValue: 215000000,
    enterpriseValue: 243380000,
    netDebt: 28380000,
    workingCapitalTarget: 18500000,
    workingCapitalAdjustment: 0,
    escrowAmount: 37250000,
    escrowPercentage: 17.3,
    transactionExpenses: 12900000,
    debtPayoff: 28380000,
    cashOnHand: 12500000,
    ltmRevenue: 125000000,
    ltmEbitda: 21500000,
    revenueMultiple: 1.7,
    ebitdaMultiple: 10.0
  },
  
  regulatoryItems: [
    { id: 'reg_cipher_001', name: 'HSR Act Filing', type: 'HSR', status: 'under_review', filingDate: '2024-10-30', expectedClearanceDate: '2025-01-20', notes: 'Second request received, substantial compliance certified' },
    { id: 'reg_cipher_002', name: 'CFIUS Review', type: 'CFIUS', status: 'under_review', filingDate: '2024-11-01', expectedClearanceDate: '2025-01-21', notes: 'Mitigation agreement under negotiation' },
    { id: 'reg_cipher_003', name: 'SEC Proxy Review', type: 'SEC', status: 'cleared', filingDate: '2024-11-15', notes: 'Two rounds of comments resolved' },
    { id: 'reg_cipher_004', name: 'UK NSI Act', type: 'Foreign', status: 'approved', filingDate: '2024-11-15', notes: 'Cleared with no conditions' },
    { id: 'reg_cipher_005', name: 'German FDI', type: 'Foreign', status: 'approved', filingDate: '2024-11-15', notes: 'Cleared with no conditions' },
    { id: 'reg_cipher_006', name: 'Australian FIRB', type: 'Foreign', status: 'approved', filingDate: '2024-11-15', notes: 'Cleared with standard conditions' },
    { id: 'reg_cipher_007', name: 'Delaware Merger Filing', type: 'State', status: 'not_filed', notes: 'To be filed at closing' },
  ]
};

export const CIPHER_SUMMARY = {
  totalParties: PROJECT_CIPHER.parties.length,
  totalDocuments: PROJECT_CIPHER.documents.length,
  totalCapTableEntries: PROJECT_CIPHER.capTable.length,
  totalWaterfallTiers: PROJECT_CIPHER.waterfall.length,
  documentsByCategory: PROJECT_CIPHER.documents.reduce((acc, doc) => {
    acc[doc.category] = (acc[doc.category] || 0) + 1;
    return acc;
  }, {} as Record<string, number>),
  partiesByCategory: PROJECT_CIPHER.parties.reduce((acc, party) => {
    acc[party.category] = (acc[party.category] || 0) + 1;
    return acc;
  }, {} as Record<string, number>),
};
