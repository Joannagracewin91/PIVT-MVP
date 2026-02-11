/**
 * Project BEACON - Private Credit Deal
 * 
 * Based on real private credit structures from:
 * - PDF Solutions / Wells Fargo $70M credit facility
 * - Ares Capital middle market lending structures
 * - Golub Capital unitranche facilities
 */

import { RealWorldDeal, DealParty, DealDocument, CapTableEntry, WaterfallTier } from './realWorldDeals';

export const PROJECT_BEACON: RealWorldDeal = {
  id: 'deal_beacon_2025_002',
  name: 'Project BEACON',
  code: 'BEACON',
  type: 'Credit',
  subType: 'Unitranche Credit Facility',
  status: 'ready',
  totalValue: 89000000,
  readyToDisburse: 89000000,
  readyPercentage: 100,
  closingDate: '2025-01-18',
  announcementDate: '2024-11-15',
  description: 'Senior secured unitranche credit facility to support the acquisition of Beacon Healthcare Services, LLC by Meridian Health Partners.',
  
  targetCompany: {
    name: 'Beacon Healthcare Services',
    legalName: 'Beacon Healthcare Services, LLC',
    jurisdiction: 'Delaware',
    headquarters: 'Nashville, Tennessee',
    employees: 1850,
    foundedYear: 2012,
    description: 'Provider of revenue cycle management and healthcare IT services to mid-size hospital systems'
  },
  
  buyer: {
    name: 'Meridian Health Partners',
    legalName: 'Meridian Health Partners III, L.P.',
    type: 'PE Fund',
    sponsor: 'Meridian Capital Management',
    fundSize: 2800000000,
    aum: 8500000000
  },
  
  sector: 'Healthcare Services / Healthcare IT',
  
  parties: [
    // Borrower Group
    { id: 'p_beacon_001', name: 'Beacon Holdings, LLC', legalName: 'Beacon Holdings, LLC', type: 'buyer', role: 'Borrower', category: 'Principal', kycStatus: 'verified', jurisdiction: 'Delaware', contactName: 'James Morrison', contactEmail: 'jmorrison@beaconhealthcare.com' },
    { id: 'p_beacon_002', name: 'Beacon Healthcare Services, LLC', legalName: 'Beacon Healthcare Services, LLC', type: 'target', role: 'Operating Company / Guarantor', category: 'Principal', kycStatus: 'verified', jurisdiction: 'Delaware' },
    { id: 'p_beacon_003', name: 'Beacon RCM Solutions, LLC', legalName: 'Beacon RCM Solutions, LLC', type: 'guarantor', role: 'Subsidiary Guarantor', category: 'Principal', kycStatus: 'verified', jurisdiction: 'Tennessee' },
    { id: 'p_beacon_004', name: 'Beacon Analytics, Inc.', legalName: 'Beacon Analytics, Inc.', type: 'guarantor', role: 'Subsidiary Guarantor', category: 'Principal', kycStatus: 'verified', jurisdiction: 'Delaware' },
    { id: 'p_beacon_005', name: 'Meridian Health Partners III, L.P.', legalName: 'Meridian Health Partners III, L.P.', type: 'investor', role: 'Equity Sponsor', category: 'Principal', kycStatus: 'verified', jurisdiction: 'Delaware' },
    
    // Lender Syndicate (8 lenders)
    { id: 'p_beacon_006', name: 'Golub Capital BDC', legalName: 'Golub Capital BDC, Inc.', type: 'lender', role: 'Administrative Agent / Lead Lender', category: 'Lender', kycStatus: 'verified', jurisdiction: 'Delaware', contactName: 'David Golub', contactEmail: 'dgolub@golubcapital.com' },
    { id: 'p_beacon_007', name: 'Ares Capital Corporation', legalName: 'Ares Capital Corporation', type: 'lender', role: 'Co-Lead Lender', category: 'Lender', kycStatus: 'verified', jurisdiction: 'Maryland' },
    { id: 'p_beacon_008', name: 'Blue Owl Capital', legalName: 'Blue Owl Capital Corporation', type: 'lender', role: 'Syndicate Lender', category: 'Lender', kycStatus: 'verified', jurisdiction: 'Delaware' },
    { id: 'p_beacon_009', name: 'HPS Investment Partners', legalName: 'HPS Investment Partners, LLC', type: 'lender', role: 'Syndicate Lender', category: 'Lender', kycStatus: 'verified', jurisdiction: 'New York' },
    { id: 'p_beacon_010', name: 'Crescent Capital', legalName: 'Crescent Capital BDC, Inc.', type: 'lender', role: 'Syndicate Lender', category: 'Lender', kycStatus: 'verified', jurisdiction: 'California' },
    { id: 'p_beacon_011', name: 'Blackstone Credit', legalName: 'Blackstone Secured Lending Fund', type: 'lender', role: 'Syndicate Lender', category: 'Lender', kycStatus: 'verified', jurisdiction: 'Delaware' },
    { id: 'p_beacon_012', name: 'Oaktree Specialty Lending', legalName: 'Oaktree Specialty Lending Corporation', type: 'lender', role: 'Syndicate Lender', category: 'Lender', kycStatus: 'pending', jurisdiction: 'Delaware' },
    { id: 'p_beacon_013', name: 'Sixth Street Partners', legalName: 'Sixth Street Specialty Lending, Inc.', type: 'lender', role: 'Syndicate Lender', category: 'Lender', kycStatus: 'verified', jurisdiction: 'Delaware' },
    
    // Agents
    { id: 'p_beacon_014', name: 'Golub Capital (Agent)', legalName: 'GC Advisors LLC', type: 'agent', role: 'Administrative Agent', category: 'Agent', kycStatus: 'verified', jurisdiction: 'Illinois' },
    { id: 'p_beacon_015', name: 'Golub Capital (Collateral)', legalName: 'GC Advisors LLC', type: 'agent', role: 'Collateral Agent', category: 'Agent', kycStatus: 'verified', jurisdiction: 'Illinois' },
    { id: 'p_beacon_016', name: 'Wilmington Trust', legalName: 'Wilmington Trust, National Association', type: 'agent', role: 'Documentation Agent', category: 'Agent', kycStatus: 'verified', jurisdiction: 'Delaware' },
    
    // Advisors - Borrower Side
    { id: 'p_beacon_017', name: 'Ropes & Gray LLP', legalName: 'Ropes & Gray LLP', type: 'counsel', role: 'Borrower Counsel', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'Massachusetts', contactName: 'Sarah Chen', contactEmail: 'sarah.chen@ropesgray.com' },
    { id: 'p_beacon_018', name: 'William Blair', legalName: 'William Blair & Company, L.L.C.', type: 'advisor', role: 'Borrower Financial Advisor', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'Illinois' },
    { id: 'p_beacon_019', name: 'EY', legalName: 'Ernst & Young LLP', type: 'advisor', role: 'Borrower Accountants', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'New York' },
    
    // Advisors - Lender Side
    { id: 'p_beacon_020', name: 'Latham & Watkins LLP', legalName: 'Latham & Watkins LLP', type: 'counsel', role: 'Agent Counsel', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'New York' },
    { id: 'p_beacon_021', name: 'Lincoln International', legalName: 'Lincoln International LLC', type: 'advisor', role: 'Lender Financial Advisor', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'Illinois' },
    { id: 'p_beacon_022', name: 'Alvarez & Marsal', legalName: 'Alvarez & Marsal Holdings, LLC', type: 'consultant', role: 'Independent Consultant', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'New York' },
    
    // Other Service Providers
    { id: 'p_beacon_023', name: 'Marsh McLennan', legalName: 'Marsh & McLennan Companies, Inc.', type: 'advisor', role: 'Insurance Broker', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'New York' },
    { id: 'p_beacon_024', name: 'KPMG LLP', legalName: 'KPMG LLP', type: 'advisor', role: 'Tax Advisor', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'New York' },
    { id: 'p_beacon_025', name: 'Kroll', legalName: 'Kroll, LLC', type: 'consultant', role: 'Valuation / Solvency', category: 'Advisor', kycStatus: 'verified', jurisdiction: 'New York' },
  ],
  
  documents: [
    // Credit Agreement Package (15)
    { id: 'd_beacon_001', name: 'Credit Agreement', category: 'financing', subcategory: 'Credit Agreement', pages: 285, status: 'executed', version: '1.0', uploadedDate: '2025-01-15', executedDate: '2025-01-15', signatories: ['Beacon Holdings, LLC', 'Golub Capital BDC, Inc.', 'All Lenders'], description: '$89M senior secured unitranche credit facility' },
    { id: 'd_beacon_002', name: 'First Lien Term Loan Schedule', category: 'financing', subcategory: 'Credit Agreement', pages: 8, status: 'executed', version: '1.0', uploadedDate: '2025-01-15', executedDate: '2025-01-15', description: '$75M first lien term loan - SOFR + 550bps' },
    { id: 'd_beacon_003', name: 'Revolving Credit Facility Schedule', category: 'financing', subcategory: 'Credit Agreement', pages: 6, status: 'executed', version: '1.0', uploadedDate: '2025-01-15', executedDate: '2025-01-15', description: '$14M revolving credit facility' },
    { id: 'd_beacon_004', name: 'Delayed Draw Term Loan Schedule', category: 'financing', subcategory: 'Credit Agreement', pages: 5, status: 'executed', version: '1.0', uploadedDate: '2025-01-15', executedDate: '2025-01-15', description: '$10M delayed draw facility for acquisitions' },
    { id: 'd_beacon_005', name: 'Commitment Letter', category: 'financing', subcategory: 'Commitment Letter', pages: 42, status: 'executed', version: '1.0', uploadedDate: '2024-12-01', executedDate: '2024-12-01', description: 'Initial commitment letter from Golub Capital' },
    { id: 'd_beacon_006', name: 'Fee Letter', category: 'financing', subcategory: 'Fee Letter', pages: 12, status: 'executed', version: '1.0', uploadedDate: '2025-01-10', executedDate: '2025-01-10', description: 'Arrangement and commitment fees' },
    { id: 'd_beacon_007', name: 'Lender Allocation Schedule', category: 'financing', subcategory: 'Syndication', pages: 4, status: 'final', version: '1.0', uploadedDate: '2025-01-12', description: 'Final lender commitments and allocations' },
    { id: 'd_beacon_008', name: 'Assignment and Assumption Agreement', category: 'financing', subcategory: 'Syndication', pages: 18, status: 'executed', version: '1.0', uploadedDate: '2025-01-14', executedDate: '2025-01-14', description: 'Form of assignment for secondary trading' },
    { id: 'd_beacon_009', name: 'Borrowing Request', category: 'financing', subcategory: 'Closing Document', pages: 4, status: 'executed', version: '1.0', uploadedDate: '2025-01-17', executedDate: '2025-01-17', description: 'Initial borrowing request - $75M term loan' },
    { id: 'd_beacon_010', name: 'Compliance Certificate', category: 'financing', subcategory: 'Compliance', pages: 8, status: 'executed', version: '1.0', uploadedDate: '2025-01-17', executedDate: '2025-01-17', description: 'Initial compliance certificate' },
    { id: 'd_beacon_011', name: 'Funds Flow Memorandum', category: 'financing', subcategory: 'Closing Document', pages: 15, status: 'final', version: '2.0', uploadedDate: '2025-01-16', description: 'Detailed closing funds flow' },
    { id: 'd_beacon_012', name: 'Closing Checklist', category: 'financing', subcategory: 'Closing Document', pages: 32, status: 'final', version: '3.0', uploadedDate: '2025-01-17', description: 'Master closing checklist - 185 items' },
    { id: 'd_beacon_013', name: 'Promissory Notes', category: 'financing', subcategory: 'Notes', pages: 24, status: 'executed', version: '1.0', uploadedDate: '2025-01-18', executedDate: '2025-01-18', description: 'Term loan and revolver notes (8 lenders)' },
    { id: 'd_beacon_014', name: 'Intercreditor Agreement', category: 'financing', subcategory: 'Intercreditor', pages: 45, status: 'executed', version: '1.0', uploadedDate: '2025-01-15', executedDate: '2025-01-15', description: 'First lien / second lien intercreditor' },
    { id: 'd_beacon_015', name: 'Amendment No. 1 to Credit Agreement', category: 'financing', subcategory: 'Amendment', pages: 8, status: 'draft', version: '0.5', uploadedDate: '2025-01-10', description: 'Draft amendment for covenant adjustment (not executed)' },
    
    // Security Documents (12)
    { id: 'd_beacon_016', name: 'Security Agreement', category: 'perfection', subcategory: 'Security Agreement', pages: 65, status: 'executed', version: '1.0', uploadedDate: '2025-01-15', executedDate: '2025-01-15', description: 'Comprehensive collateral security agreement' },
    { id: 'd_beacon_017', name: 'Pledge Agreement', category: 'perfection', subcategory: 'Pledge', pages: 38, status: 'executed', version: '1.0', uploadedDate: '2025-01-15', executedDate: '2025-01-15', description: 'Equity pledge - all subsidiary interests' },
    { id: 'd_beacon_018', name: 'Guaranty Agreement', category: 'perfection', subcategory: 'Guaranty', pages: 28, status: 'executed', version: '1.0', uploadedDate: '2025-01-15', executedDate: '2025-01-15', description: 'Subsidiary guaranty agreement' },
    { id: 'd_beacon_019', name: 'IP Security Agreement', category: 'perfection', subcategory: 'IP Security', pages: 22, status: 'executed', version: '1.0', uploadedDate: '2025-01-15', executedDate: '2025-01-15', description: 'Intellectual property security agreement' },
    { id: 'd_beacon_020', name: 'Deposit Account Control Agreement - JPMorgan', category: 'perfection', subcategory: 'DACA', pages: 15, status: 'executed', version: '1.0', uploadedDate: '2025-01-16', executedDate: '2025-01-16', description: 'Operating account control agreement' },
    { id: 'd_beacon_021', name: 'Deposit Account Control Agreement - Wells Fargo', category: 'perfection', subcategory: 'DACA', pages: 15, status: 'executed', version: '1.0', uploadedDate: '2025-01-16', executedDate: '2025-01-16', description: 'Payroll account control agreement' },
    { id: 'd_beacon_022', name: 'Securities Account Control Agreement', category: 'perfection', subcategory: 'SACA', pages: 12, status: 'executed', version: '1.0', uploadedDate: '2025-01-16', executedDate: '2025-01-16', description: 'Investment account control' },
    { id: 'd_beacon_023', name: 'UCC-1 Financing Statement - Delaware', category: 'perfection', subcategory: 'UCC Filing', pages: 4, status: 'filed', version: '1.0', uploadedDate: '2025-01-17', filedDate: '2025-01-17', description: 'Delaware SOS UCC-1 filing' },
    { id: 'd_beacon_024', name: 'UCC-1 Financing Statement - Tennessee', category: 'perfection', subcategory: 'UCC Filing', pages: 4, status: 'filed', version: '1.0', uploadedDate: '2025-01-17', filedDate: '2025-01-17', description: 'Tennessee SOS UCC-1 filing' },
    { id: 'd_beacon_025', name: 'UCC-3 Termination - Prior Lender', category: 'perfection', subcategory: 'UCC Filing', pages: 2, status: 'filed', version: '1.0', uploadedDate: '2025-01-17', filedDate: '2025-01-17', description: 'Termination of prior lender liens' },
    { id: 'd_beacon_026', name: 'Copyright Security Agreement', category: 'perfection', subcategory: 'IP Security', pages: 8, status: 'executed', version: '1.0', uploadedDate: '2025-01-15', executedDate: '2025-01-15', description: 'Copyright Office recordation' },
    { id: 'd_beacon_027', name: 'Trademark Security Agreement', category: 'perfection', subcategory: 'IP Security', pages: 10, status: 'executed', version: '1.0', uploadedDate: '2025-01-15', executedDate: '2025-01-15', description: 'USPTO trademark security interest' },
    
    // Corporate Documents (12)
    { id: 'd_beacon_028', name: 'Certificate of Formation - Borrower', category: 'corporate', subcategory: 'Charter Document', pages: 8, status: 'final', version: '1.0', uploadedDate: '2025-01-10', description: 'Borrower certificate of formation' },
    { id: 'd_beacon_029', name: 'LLC Agreement - Borrower', category: 'corporate', subcategory: 'Charter Document', pages: 45, status: 'final', version: '1.0', uploadedDate: '2025-01-10', description: 'Borrower LLC operating agreement' },
    { id: 'd_beacon_030', name: 'Certificate of Formation - OpCo', category: 'corporate', subcategory: 'Charter Document', pages: 6, status: 'final', version: '1.0', uploadedDate: '2025-01-10', description: 'Operating company certificate' },
    { id: 'd_beacon_031', name: 'LLC Agreement - OpCo', category: 'corporate', subcategory: 'Charter Document', pages: 38, status: 'final', version: '1.0', uploadedDate: '2025-01-10', description: 'Operating company LLC agreement' },
    { id: 'd_beacon_032', name: 'Board Resolutions - Borrower', category: 'corporate', subcategory: 'Board Action', pages: 8, status: 'executed', version: '1.0', uploadedDate: '2025-01-14', executedDate: '2025-01-14', description: 'Borrower board approval of credit facility' },
    { id: 'd_beacon_033', name: 'Board Resolutions - Guarantors', category: 'corporate', subcategory: 'Board Action', pages: 12, status: 'executed', version: '1.0', uploadedDate: '2025-01-14', executedDate: '2025-01-14', description: 'Subsidiary guarantor approvals' },
    { id: 'd_beacon_034', name: 'Good Standing - Delaware', category: 'corporate', subcategory: 'Good Standing', pages: 2, status: 'final', version: '1.0', uploadedDate: '2025-01-15', description: 'Delaware good standing certificate' },
    { id: 'd_beacon_035', name: 'Good Standing - Tennessee', category: 'corporate', subcategory: 'Good Standing', pages: 2, status: 'final', version: '1.0', uploadedDate: '2025-01-15', description: 'Tennessee good standing certificate' },
    { id: 'd_beacon_036', name: 'Secretary Certificate - Borrower', category: 'corporate', subcategory: 'Officer Certificate', pages: 6, status: 'executed', version: '1.0', uploadedDate: '2025-01-17', executedDate: '2025-01-17', description: 'Secretary certificate with incumbency' },
    { id: 'd_beacon_037', name: 'Officer Certificate - Borrower', category: 'corporate', subcategory: 'Officer Certificate', pages: 5, status: 'executed', version: '1.0', uploadedDate: '2025-01-17', executedDate: '2025-01-17', description: 'CFO closing certificate' },
    { id: 'd_beacon_038', name: 'Solvency Certificate', category: 'corporate', subcategory: 'Solvency', pages: 4, status: 'executed', version: '1.0', uploadedDate: '2025-01-17', executedDate: '2025-01-17', description: 'CFO solvency certificate' },
    { id: 'd_beacon_039', name: 'Organizational Chart', category: 'corporate', subcategory: 'Structure', pages: 3, status: 'final', version: '1.0', uploadedDate: '2025-01-10', description: 'Post-closing organizational structure' },
    
    // Legal Opinions (6)
    { id: 'd_beacon_040', name: 'Legal Opinion - Borrower Counsel', category: 'legal', subcategory: 'Legal Opinion', pages: 25, status: 'final', version: '1.0', uploadedDate: '2025-01-17', description: 'Ropes & Gray opinion to lenders' },
    { id: 'd_beacon_041', name: 'Legal Opinion - Delaware Counsel', category: 'legal', subcategory: 'Legal Opinion', pages: 12, status: 'final', version: '1.0', uploadedDate: '2025-01-17', description: 'Richards Layton Delaware opinion' },
    { id: 'd_beacon_042', name: 'Legal Opinion - Tennessee Counsel', category: 'legal', subcategory: 'Legal Opinion', pages: 10, status: 'final', version: '1.0', uploadedDate: '2025-01-17', description: 'Bass Berry Tennessee opinion' },
    { id: 'd_beacon_043', name: 'UCC Opinion', category: 'legal', subcategory: 'Legal Opinion', pages: 8, status: 'final', version: '1.0', uploadedDate: '2025-01-17', description: 'UCC perfection opinion' },
    { id: 'd_beacon_044', name: 'Tax Opinion', category: 'legal', subcategory: 'Tax Opinion', pages: 15, status: 'final', version: '1.0', uploadedDate: '2025-01-17', description: 'KPMG tax structure opinion' },
    { id: 'd_beacon_045', name: 'Insurance Opinion', category: 'legal', subcategory: 'Insurance', pages: 6, status: 'final', version: '1.0', uploadedDate: '2025-01-16', description: 'Insurance coverage adequacy opinion' },
    
    // Financial Documents (10)
    { id: 'd_beacon_046', name: 'Audited Financial Statements (2022-2024)', category: 'financial', subcategory: 'Audited Financials', pages: 125, status: 'final', version: '1.0', uploadedDate: '2024-12-15', description: 'Three years audited financials - EY' },
    { id: 'd_beacon_047', name: 'Quality of Earnings Report', category: 'financial', subcategory: 'QoE', pages: 95, status: 'final', version: '1.0', uploadedDate: '2024-12-01', description: 'Alvarez & Marsal QoE analysis' },
    { id: 'd_beacon_048', name: 'Pro Forma Financial Model', category: 'financial', subcategory: 'Model', pages: 45, status: 'final', version: '2.0', uploadedDate: '2025-01-10', description: '5-year financial projections' },
    { id: 'd_beacon_049', name: 'Base Case Model', category: 'financial', subcategory: 'Model', pages: 35, status: 'final', version: '1.0', uploadedDate: '2025-01-10', description: 'Lender base case credit model' },
    { id: 'd_beacon_050', name: 'Downside Case Model', category: 'financial', subcategory: 'Model', pages: 28, status: 'final', version: '1.0', uploadedDate: '2025-01-10', description: 'Stress test scenarios' },
    { id: 'd_beacon_051', name: 'Working Capital Analysis', category: 'financial', subcategory: 'Working Capital', pages: 18, status: 'final', version: '1.0', uploadedDate: '2025-01-12', description: 'NWC peg and seasonal analysis' },
    { id: 'd_beacon_052', name: 'Debt Capacity Analysis', category: 'financial', subcategory: 'Credit Analysis', pages: 22, status: 'final', version: '1.0', uploadedDate: '2024-12-10', description: 'Lincoln debt capacity assessment' },
    { id: 'd_beacon_053', name: 'Collateral Appraisal', category: 'financial', subcategory: 'Appraisal', pages: 35, status: 'final', version: '1.0', uploadedDate: '2025-01-05', description: 'Kroll enterprise value appraisal' },
    { id: 'd_beacon_054', name: 'Insurance Certificate', category: 'financial', subcategory: 'Insurance', pages: 8, status: 'final', version: '1.0', uploadedDate: '2025-01-15', description: 'Certificate of insurance - lender as additional insured' },
    { id: 'd_beacon_055', name: 'Payoff Letter - Prior Debt', category: 'financial', subcategory: 'Payoff', pages: 6, status: 'executed', version: '1.0', uploadedDate: '2025-01-16', executedDate: '2025-01-16', description: 'Payoff of existing credit facility' },
    
    // Due Diligence (8)
    { id: 'd_beacon_056', name: 'Credit Memo', category: 'due_diligence', subcategory: 'Credit Analysis', pages: 85, status: 'final', version: '1.0', uploadedDate: '2024-12-20', description: 'Golub Capital investment committee memo' },
    { id: 'd_beacon_057', name: 'Legal Due Diligence Report', category: 'due_diligence', subcategory: 'Legal DD', pages: 125, status: 'final', version: '1.0', uploadedDate: '2024-12-15', description: 'Latham comprehensive legal DD' },
    { id: 'd_beacon_058', name: 'Commercial Due Diligence', category: 'due_diligence', subcategory: 'Commercial DD', pages: 65, status: 'final', version: '1.0', uploadedDate: '2024-12-10', description: 'Market and competitive analysis' },
    { id: 'd_beacon_059', name: 'Technology Assessment', category: 'due_diligence', subcategory: 'Technical DD', pages: 48, status: 'final', version: '1.0', uploadedDate: '2024-12-12', description: 'IT infrastructure and software review' },
    { id: 'd_beacon_060', name: 'Management Presentation', category: 'due_diligence', subcategory: 'Management', pages: 55, status: 'final', version: '1.0', uploadedDate: '2024-11-20', description: 'Management team presentation to lenders' },
    { id: 'd_beacon_061', name: 'Customer Reference Calls', category: 'due_diligence', subcategory: 'Commercial DD', pages: 25, status: 'final', version: '1.0', uploadedDate: '2024-12-08', description: 'Summary of 12 customer reference calls' },
    { id: 'd_beacon_062', name: 'UCC and Lien Search', category: 'due_diligence', subcategory: 'Legal DD', pages: 35, status: 'final', version: '1.0', uploadedDate: '2025-01-08', description: 'Comprehensive lien and judgment search' },
    { id: 'd_beacon_063', name: 'Environmental Phase I', category: 'due_diligence', subcategory: 'Environmental DD', pages: 42, status: 'final', version: '1.0', uploadedDate: '2024-12-05', description: 'Phase I ESA - Nashville headquarters' },
    
    // Regulatory and Compliance (6)
    { id: 'd_beacon_064', name: 'HIPAA Compliance Assessment', category: 'regulatory', subcategory: 'Healthcare Compliance', pages: 45, status: 'final', version: '1.0', uploadedDate: '2024-12-10', description: 'HIPAA compliance review and certification' },
    { id: 'd_beacon_065', name: 'SOC 2 Type II Report', category: 'regulatory', subcategory: 'Security Compliance', pages: 85, status: 'final', version: '1.0', uploadedDate: '2024-11-30', description: 'SOC 2 Type II audit report' },
    { id: 'd_beacon_066', name: 'State Healthcare Licenses', category: 'regulatory', subcategory: 'Licensing', pages: 28, status: 'final', version: '1.0', uploadedDate: '2024-12-15', description: 'Healthcare service licenses - 18 states' },
    { id: 'd_beacon_067', name: 'Anti-Money Laundering Certification', category: 'regulatory', subcategory: 'AML/KYC', pages: 8, status: 'executed', version: '1.0', uploadedDate: '2025-01-15', executedDate: '2025-01-15', description: 'AML/KYC compliance certification' },
    { id: 'd_beacon_068', name: 'Beneficial Ownership Certification', category: 'regulatory', subcategory: 'AML/KYC', pages: 4, status: 'executed', version: '1.0', uploadedDate: '2025-01-15', executedDate: '2025-01-15', description: 'CDD Rule beneficial ownership' },
    { id: 'd_beacon_069', name: 'OFAC Compliance Certificate', category: 'regulatory', subcategory: 'Sanctions', pages: 3, status: 'executed', version: '1.0', uploadedDate: '2025-01-15', executedDate: '2025-01-15', description: 'OFAC sanctions compliance' },
    
    // Miscellaneous (6)
    { id: 'd_beacon_070', name: 'Confidentiality Agreement', category: 'transaction', subcategory: 'NDA', pages: 8, status: 'executed', version: '1.0', uploadedDate: '2024-10-15', executedDate: '2024-10-15', description: 'Lender confidentiality agreement' },
    { id: 'd_beacon_071', name: 'Term Sheet', category: 'transaction', subcategory: 'Term Sheet', pages: 15, status: 'executed', version: '1.0', uploadedDate: '2024-11-01', executedDate: '2024-11-01', description: 'Initial term sheet from Golub' },
    { id: 'd_beacon_072', name: 'Syndication Materials', category: 'transaction', subcategory: 'Syndication', pages: 45, status: 'final', version: '1.0', uploadedDate: '2024-12-01', description: 'Confidential information memorandum' },
    { id: 'd_beacon_073', name: 'Lender Presentation', category: 'transaction', subcategory: 'Syndication', pages: 55, status: 'final', version: '1.0', uploadedDate: '2024-12-05', description: 'Lender meeting presentation' },
    { id: 'd_beacon_074', name: 'W-9 Forms', category: 'tax', subcategory: 'Tax Forms', pages: 25, status: 'final', version: '1.0', uploadedDate: '2025-01-12', description: 'W-9 forms for all lenders' },
    { id: 'd_beacon_075', name: 'Wire Instructions', category: 'transaction', subcategory: 'Closing Document', pages: 8, status: 'final', version: '1.0', uploadedDate: '2025-01-16', description: 'Verified wire instructions for all parties' },
  ],
  
  // For credit deals, cap table represents the lender syndicate allocation
  capTable: [
    { id: 'ct_beacon_001', name: 'Golub Capital BDC', legalName: 'Golub Capital BDC, Inc.', type: 'institutional', securityType: 'common', sharesOwned: 22250000, ownershipPercentage: 25.0, grossProceeds: 22250000, escrowHoldback: 0, expenseAllocation: 0, netProceeds: 22250000, kycStatus: 'verified', bankVerified: true, role: 'Administrative Agent / Lead Lender' },
    { id: 'ct_beacon_002', name: 'Ares Capital Corporation', legalName: 'Ares Capital Corporation', type: 'institutional', securityType: 'common', sharesOwned: 17800000, ownershipPercentage: 20.0, grossProceeds: 17800000, escrowHoldback: 0, expenseAllocation: 0, netProceeds: 17800000, kycStatus: 'verified', bankVerified: true, role: 'Co-Lead Lender' },
    { id: 'ct_beacon_003', name: 'Blue Owl Capital', legalName: 'Blue Owl Capital Corporation', type: 'institutional', securityType: 'common', sharesOwned: 13350000, ownershipPercentage: 15.0, grossProceeds: 13350000, escrowHoldback: 0, expenseAllocation: 0, netProceeds: 13350000, kycStatus: 'verified', bankVerified: true, role: 'Syndicate Lender' },
    { id: 'ct_beacon_004', name: 'HPS Investment Partners', legalName: 'HPS Investment Partners, LLC', type: 'institutional', securityType: 'common', sharesOwned: 11125000, ownershipPercentage: 12.5, grossProceeds: 11125000, escrowHoldback: 0, expenseAllocation: 0, netProceeds: 11125000, kycStatus: 'verified', bankVerified: true, role: 'Syndicate Lender' },
    { id: 'ct_beacon_005', name: 'Crescent Capital', legalName: 'Crescent Capital BDC, Inc.', type: 'institutional', securityType: 'common', sharesOwned: 8900000, ownershipPercentage: 10.0, grossProceeds: 8900000, escrowHoldback: 0, expenseAllocation: 0, netProceeds: 8900000, kycStatus: 'verified', bankVerified: true, role: 'Syndicate Lender' },
    { id: 'ct_beacon_006', name: 'Blackstone Credit', legalName: 'Blackstone Secured Lending Fund', type: 'institutional', securityType: 'common', sharesOwned: 6675000, ownershipPercentage: 7.5, grossProceeds: 6675000, escrowHoldback: 0, expenseAllocation: 0, netProceeds: 6675000, kycStatus: 'verified', bankVerified: true, role: 'Syndicate Lender' },
    { id: 'ct_beacon_007', name: 'Oaktree Specialty Lending', legalName: 'Oaktree Specialty Lending Corporation', type: 'institutional', securityType: 'common', sharesOwned: 4450000, ownershipPercentage: 5.0, grossProceeds: 4450000, escrowHoldback: 0, expenseAllocation: 0, netProceeds: 4450000, kycStatus: 'pending', bankVerified: false, role: 'Syndicate Lender' },
    { id: 'ct_beacon_008', name: 'Sixth Street Partners', legalName: 'Sixth Street Specialty Lending, Inc.', type: 'institutional', securityType: 'common', sharesOwned: 4450000, ownershipPercentage: 5.0, grossProceeds: 4450000, escrowHoldback: 0, expenseAllocation: 0, netProceeds: 4450000, kycStatus: 'verified', bankVerified: true, role: 'Syndicate Lender' },
  ],
  
  waterfall: [
    { id: 'wf_beacon_001', priority: 1, name: 'Refinancing of Existing Debt', type: 'debt', amount: 32000000, percentage: 36.0, recipients: 1, status: 'complete', description: 'Payoff of existing credit facility with prior lender', paymentMethod: 'wire', expectedPaymentDate: '2025-01-18' },
    { id: 'wf_beacon_002', priority: 2, name: 'Acquisition Financing', type: 'common', amount: 28000000, percentage: 31.5, recipients: 1, status: 'complete', description: 'Equity contribution to fund acquisition purchase price', paymentMethod: 'wire', expectedPaymentDate: '2025-01-18' },
    { id: 'wf_beacon_003', priority: 3, name: 'Transaction Expenses', type: 'expense', amount: 4500000, percentage: 5.0, recipients: 8, status: 'complete', description: 'Legal, advisory, and closing costs', paymentMethod: 'wire', expectedPaymentDate: '2025-01-18' },
    { id: 'wf_beacon_004', priority: 4, name: 'Working Capital', type: 'common', amount: 8500000, percentage: 9.5, recipients: 1, status: 'complete', description: 'General working capital and operations', paymentMethod: 'wire', expectedPaymentDate: '2025-01-18' },
    { id: 'wf_beacon_005', priority: 5, name: 'Capital Expenditures', type: 'common', amount: 6000000, percentage: 6.7, recipients: 1, status: 'complete', description: 'Technology infrastructure investments', paymentMethod: 'wire', expectedPaymentDate: '2025-01-18' },
    { id: 'wf_beacon_006', priority: 6, name: 'Revolver Availability', type: 'common', amount: 10000000, percentage: 11.3, recipients: 1, status: 'verified', description: 'Undrawn revolving credit facility availability', paymentMethod: 'wire', conditions: ['Borrowing base availability', 'No default'] },
  ],
  
  kycSummary: {
    total: 25,
    verified: 23,
    pending: 2,
    flagged: 0,
    failed: 0,
    notStarted: 0,
    pep: 0,
    sanctionsHits: 0,
    adverseMedia: 0
  },
  
  timeline: [
    { id: 'tm_beacon_001', name: 'Term Sheet Signed', date: '2024-11-01', status: 'completed', description: 'Initial term sheet executed' },
    { id: 'tm_beacon_002', name: 'Commitment Letter', date: '2024-12-01', status: 'completed', description: 'Commitment letter executed' },
    { id: 'tm_beacon_003', name: 'Due Diligence Complete', date: '2024-12-20', status: 'completed', description: 'All DD workstreams completed' },
    { id: 'tm_beacon_004', name: 'Credit Committee Approval', date: '2024-12-22', status: 'completed', description: 'Golub IC approval received' },
    { id: 'tm_beacon_005', name: 'Syndication Complete', date: '2025-01-08', status: 'completed', description: 'All lender commitments received' },
    { id: 'tm_beacon_006', name: 'Documentation Complete', date: '2025-01-15', status: 'completed', description: 'All loan documents executed' },
    { id: 'tm_beacon_007', name: 'Closing', date: '2025-01-18', status: 'completed', description: 'Facility closed and funded' },
    { id: 'tm_beacon_008', name: 'First Interest Payment', date: '2025-04-18', status: 'pending', description: 'Q1 2025 interest payment due' },
  ],
  
  financials: {
    purchasePrice: 89000000,
    equityValue: 89000000,
    enterpriseValue: 145000000,
    netDebt: 56000000,
    workingCapitalTarget: 8500000,
    escrowAmount: 0,
    escrowPercentage: 0,
    transactionExpenses: 4500000,
    debtPayoff: 32000000,
    cashOnHand: 5200000,
    ltmRevenue: 68000000,
    ltmEbitda: 14500000,
    revenueMultiple: 1.3,
    ebitdaMultiple: 6.1
  },
  
  regulatoryItems: [
    { id: 'reg_beacon_001', name: 'UCC Filings', type: 'State', status: 'approved', filingDate: '2025-01-17', notes: 'All UCC-1s filed and confirmed' },
    { id: 'reg_beacon_002', name: 'HIPAA Compliance', type: 'Industry', status: 'approved', notes: 'Annual HIPAA compliance certification current' },
    { id: 'reg_beacon_003', name: 'State Healthcare Licenses', type: 'State', status: 'approved', notes: 'All 18 state licenses current' },
  ]
};

export const BEACON_SUMMARY = {
  totalParties: PROJECT_BEACON.parties.length,
  totalDocuments: PROJECT_BEACON.documents.length,
  totalLenders: PROJECT_BEACON.capTable.length,
  totalWaterfallTiers: PROJECT_BEACON.waterfall.length,
  documentsByCategory: PROJECT_BEACON.documents.reduce((acc, doc) => {
    acc[doc.category] = (acc[doc.category] || 0) + 1;
    return acc;
  }, {} as Record<string, number>),
  partiesByCategory: PROJECT_BEACON.parties.reduce((acc, party) => {
    acc[party.category] = (acc[party.category] || 0) + 1;
    return acc;
  }, {} as Record<string, number>),
};
