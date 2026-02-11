/**
 * PIVT Pilot Data Seeder
 * 
 * Generates overwhelming amounts of realistic mock data to stress test
 * the entire PIVT platform for pilot readiness.
 * 
 * Targets:
 * - 1,000+ deals
 * - 100,000+ stakeholders
 * - 500,000+ payments
 * - 50,000+ documents
 * - 25,000+ discrepancies
 */

import { v4 as uuidv4 } from 'uuid';

// ============================================================================
// TYPES
// ============================================================================

export interface PilotDeal {
  id: string;
  name: string;
  codeName: string;
  type: 'acquisition' | 'merger' | 'ipo' | 'secondary' | 'spac' | 'carveout' | 'recap' | 'buyout';
  totalConsideration: number;
  currency: string;
  status: 'draft' | 'active' | 'diligence' | 'closing' | 'closed' | 'terminated';
  closingDate: string;
  signedDate: string | null;
  effectiveDate: string | null;
  buyerName: string;
  sellerName: string;
  targetName: string;
  dealTeam: string[];
  stakeholderCount: number;
  documentCount: number;
  paymentCount: number;
  discrepancyCount: number;
  readinessScore: number;
  createdAt: string;
  updatedAt: string;
}

export interface PilotStakeholder {
  id: string;
  dealId: string;
  legalName: string;
  displayName: string;
  normalizedName: string;
  entityType: 'individual' | 'trust' | 'llc' | 'corporation' | 'partnership' | 'foundation' | 'estate' | 'ira' | '401k' | 'foreign_entity';
  taxId: string;
  taxIdType: 'SSN' | 'EIN' | 'ITIN' | 'Foreign' | 'Pending';
  email: string;
  phone: string;
  address: {
    line1: string;
    line2: string | null;
    city: string;
    state: string;
    zip: string;
    country: string;
  };
  bankAccount: {
    bankName: string;
    routingNumber: string;
    accountNumber: string;
    accountType: 'checking' | 'savings' | 'trust' | 'brokerage';
    swiftCode: string | null;
    iban: string | null;
    verified: boolean;
    verifiedAt: string | null;
  } | null;
  securityClass: string;
  shares: number;
  ownershipPercentage: number;
  vestingSchedule: string | null;
  vestingStartDate: string | null;
  cliffDate: string | null;
  kycStatus: 'verified' | 'pending' | 'failed' | 'expired' | 'not_started';
  kycCompletedAt: string | null;
  ofacStatus: 'clear' | 'pending' | 'flagged' | 'blocked';
  ofacScreenedAt: string | null;
  taxFormStatus: 'verified' | 'submitted' | 'missing' | 'rejected' | 'expired';
  taxFormType: 'W-9' | 'W-8BEN' | 'W-8BEN-E' | 'W-8IMY' | 'W-8ECI' | null;
  taxFormSubmittedAt: string | null;
  wireStatus: 'verified' | 'pending' | 'missing' | 'rejected';
  wireVerifiedAt: string | null;
  paymentEligible: boolean;
  paymentBlockers: string[];
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PilotPayment {
  id: string;
  dealId: string;
  stakeholderId: string;
  stakeholderName: string;
  grossAmount: number;
  withholdingAmount: number;
  netAmount: number;
  currency: string;
  paymentType: 'equity' | 'option_exercise' | 'bonus' | 'escrow_release' | 'holdback_release' | 'earnout' | 'adjustment' | 'tax_gross_up';
  tranche: number;
  priority: number;
  status: 'draft' | 'pending_approval' | 'approved' | 'processing' | 'sent' | 'completed' | 'failed' | 'cancelled';
  approvedBy: string | null;
  approvedAt: string | null;
  wireInstructions: {
    beneficiaryName: string;
    bankName: string;
    routingNumber: string;
    accountNumber: string;
    reference: string;
    memo: string | null;
  } | null;
  scheduledDate: string;
  sentDate: string | null;
  completedDate: string | null;
  failureReason: string | null;
  retryCount: number;
  auditTrail: Array<{
    action: string;
    timestamp: string;
    userId: string;
    details: string;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface PilotDocument {
  id: string;
  dealId: string;
  name: string;
  originalName: string;
  type: 'cap_table' | 'waterfall' | 'spa' | 'merger_agreement' | 'payout_schedule' | 'kyc' | 'wire_instructions' | 'tax_form' | 'legal' | 'financial' | 'due_diligence' | 'closing_checklist';
  category: 'primary' | 'supporting' | 'reference' | 'draft';
  format: 'xlsx' | 'csv' | 'pdf' | 'docx' | 'doc' | 'pptx' | 'txt' | 'json';
  size: number;
  hash: string;
  version: number;
  status: 'uploading' | 'processing' | 'extracted' | 'verified' | 'error' | 'archived';
  extractedEntities: number;
  extractedFields: number;
  confidence: number;
  processingTime: number;
  uploadedBy: string;
  uploadedAt: string;
  processedAt: string | null;
  verifiedBy: string | null;
  verifiedAt: string | null;
  tags: string[];
  metadata: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface PilotDiscrepancy {
  id: string;
  dealId: string;
  type: 'name_mismatch' | 'amount_mismatch' | 'bank_inconsistency' | 'missing_data' | 'duplicate_entity' | 'waterfall_error' | 'tax_mismatch' | 'ownership_mismatch' | 'date_conflict' | 'validation_error';
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
  category: 'data_quality' | 'compliance' | 'financial' | 'legal' | 'operational';
  title: string;
  description: string;
  sourceA: {
    documentId: string;
    documentName: string;
    field: string;
    value: string;
    location: string;
  };
  sourceB: {
    documentId: string;
    documentName: string;
    field: string;
    value: string;
    location: string;
  };
  suggestedResolution: string | null;
  autoResolvable: boolean;
  autoResolutionConfidence: number;
  status: 'open' | 'in_progress' | 'resolved' | 'ignored' | 'escalated' | 'deferred';
  assignedTo: string | null;
  resolvedBy: string | null;
  resolution: string | null;
  detectedAt: string;
  resolvedAt: string | null;
  dueDate: string | null;
  impactedStakeholders: string[];
  impactedPayments: string[];
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface PilotFundsFlowItem {
  id: string;
  dealId: string;
  versionId: string;
  lineNumber: number;
  category: 'source' | 'use';
  itemType: string;
  label: string;
  description: string | null;
  amount: number;
  currency: string;
  confirmationStatus: 'estimated' | 'confirmed' | 'disputed';
  stakeholderId: string | null;
  stakeholderName: string | null;
  sourceReference: {
    documentId: string;
    sheet: string;
    cell: string;
  } | null;
  createdAt: string;
  updatedAt: string;
}

export interface PilotDataset {
  deals: PilotDeal[];
  stakeholders: PilotStakeholder[];
  payments: PilotPayment[];
  documents: PilotDocument[];
  discrepancies: PilotDiscrepancy[];
  fundsFlowItems: PilotFundsFlowItem[];
  metadata: {
    generatedAt: string;
    generationTime: number;
    totalRecords: number;
    config: PilotSeederConfig;
  };
}

export interface PilotSeederConfig {
  dealCount: number;
  minStakeholdersPerDeal: number;
  maxStakeholdersPerDeal: number;
  minDocumentsPerDeal: number;
  maxDocumentsPerDeal: number;
  discrepancyRate: number;
  corruptionRate: number;
  internationalRate: number;
  complexEntityRate: number;
}

// ============================================================================
// DATA POOLS
// ============================================================================

const FIRST_NAMES = [
  'James', 'John', 'Robert', 'Michael', 'William', 'David', 'Richard', 'Joseph', 'Thomas', 'Charles',
  'Christopher', 'Daniel', 'Matthew', 'Anthony', 'Mark', 'Donald', 'Steven', 'Paul', 'Andrew', 'Joshua',
  'Mary', 'Patricia', 'Jennifer', 'Linda', 'Elizabeth', 'Barbara', 'Susan', 'Jessica', 'Sarah', 'Karen',
  'Nancy', 'Betty', 'Margaret', 'Sandra', 'Ashley', 'Kimberly', 'Emily', 'Donna', 'Michelle', 'Dorothy',
  'Wei', 'Chen', 'Raj', 'Priya', 'Mohammed', 'Fatima', 'Hiroshi', 'Yuki', 'Carlos', 'Maria',
  'Hans', 'Ingrid', 'Pierre', 'Sophie', 'Giovanni', 'Lucia', 'Sven', 'Astrid', 'Dmitri', 'Natasha',
];

const LAST_NAMES = [
  'Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez',
  'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson', 'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin',
  'Lee', 'Perez', 'Thompson', 'White', 'Harris', 'Sanchez', 'Clark', 'Ramirez', 'Lewis', 'Robinson',
  'Walker', 'Young', 'Allen', 'King', 'Wright', 'Scott', 'Torres', 'Nguyen', 'Hill', 'Flores',
  'Chen', 'Wang', 'Kim', 'Patel', 'Singh', 'Kumar', 'Tanaka', 'Yamamoto', 'Santos', 'Silva',
  'Müller', 'Schmidt', 'Dubois', 'Bernard', 'Rossi', 'Ferrari', 'Johansson', 'Larsson', 'Ivanov', 'Petrov',
];

const COMPANY_PREFIXES = [
  'Apex', 'Summit', 'Horizon', 'Pinnacle', 'Vertex', 'Catalyst', 'Nexus', 'Vanguard', 'Pioneer', 'Atlas',
  'Quantum', 'Stellar', 'Prime', 'Elite', 'Global', 'Pacific', 'Atlantic', 'Nordic', 'Alpine', 'Meridian',
  'Titan', 'Phoenix', 'Eagle', 'Falcon', 'Orion', 'Nova', 'Zenith', 'Ascent', 'Crest', 'Peak',
  'Blue', 'Silver', 'Golden', 'Iron', 'Steel', 'Oak', 'Cedar', 'Maple', 'Sequoia', 'Redwood',
];

const COMPANY_SUFFIXES = [
  'Capital', 'Ventures', 'Partners', 'Holdings', 'Investments', 'Group', 'Fund', 'Management', 'Equity', 'Advisors',
  'LLC', 'LP', 'Inc', 'Corp', 'Trust', 'Foundation', 'Associates', 'Consulting', 'Solutions', 'Technologies',
];

const BANKS = [
  { name: 'JPMorgan Chase Bank', routing: '021000021', swift: 'CHASUS33', country: 'US' },
  { name: 'Bank of America', routing: '026009593', swift: 'BOFAUS3N', country: 'US' },
  { name: 'Wells Fargo Bank', routing: '121000248', swift: 'WFBIUS6S', country: 'US' },
  { name: 'Citibank', routing: '021000089', swift: 'CITIUS33', country: 'US' },
  { name: 'Goldman Sachs Bank', routing: '124085066', swift: 'GSANUS33', country: 'US' },
  { name: 'Morgan Stanley', routing: '036001808', swift: 'MSTCUS33', country: 'US' },
  { name: 'HSBC Bank USA', routing: '022000020', swift: 'MRMDUS33', country: 'US' },
  { name: 'Deutsche Bank', routing: '021001088', swift: 'DEUTUS33', country: 'US' },
  { name: 'UBS AG', routing: '026007993', swift: 'UBSWUS33', country: 'US' },
  { name: 'Credit Suisse', routing: '026008866', swift: 'CRESCHZZ', country: 'CH' },
  { name: 'Barclays Bank', routing: '026002574', swift: 'BABORUMM', country: 'UK' },
  { name: 'BNP Paribas', routing: '026003024', swift: 'BNPAUS3N', country: 'FR' },
];

const CITIES = [
  { city: 'New York', state: 'NY', zip: '10001', country: 'US' },
  { city: 'Los Angeles', state: 'CA', zip: '90001', country: 'US' },
  { city: 'Chicago', state: 'IL', zip: '60601', country: 'US' },
  { city: 'Houston', state: 'TX', zip: '77001', country: 'US' },
  { city: 'San Francisco', state: 'CA', zip: '94102', country: 'US' },
  { city: 'Boston', state: 'MA', zip: '02101', country: 'US' },
  { city: 'Seattle', state: 'WA', zip: '98101', country: 'US' },
  { city: 'Miami', state: 'FL', zip: '33101', country: 'US' },
  { city: 'Austin', state: 'TX', zip: '78701', country: 'US' },
  { city: 'Denver', state: 'CO', zip: '80201', country: 'US' },
  { city: 'London', state: '', zip: 'SW1A 1AA', country: 'UK' },
  { city: 'Singapore', state: '', zip: '018956', country: 'SG' },
  { city: 'Hong Kong', state: '', zip: '', country: 'HK' },
  { city: 'Tokyo', state: '', zip: '100-0001', country: 'JP' },
  { city: 'Zurich', state: '', zip: '8001', country: 'CH' },
];

const DEAL_CODE_NAMES = [
  'ALPHA', 'BETA', 'GAMMA', 'DELTA', 'EPSILON', 'ZETA', 'ETA', 'THETA', 'IOTA', 'KAPPA',
  'LAMBDA', 'MU', 'NU', 'XI', 'OMICRON', 'PI', 'RHO', 'SIGMA', 'TAU', 'UPSILON',
  'PHI', 'CHI', 'PSI', 'OMEGA', 'ATLAS', 'BEACON', 'CIPHER', 'DYNAMO', 'ECHO', 'FALCON',
  'GRANITE', 'HARBOR', 'IGNITE', 'JUPITER', 'KEYSTONE', 'LUNAR', 'MATRIX', 'NEXUS', 'ORBIT', 'PHOENIX',
  'QUANTUM', 'RAPTOR', 'SUMMIT', 'TITAN', 'UNITY', 'VECTOR', 'WAVE', 'XENON', 'YIELD', 'ZENITH',
];

const SECURITY_CLASSES = [
  'Series Seed', 'Series A', 'Series A-1', 'Series B', 'Series B-1', 'Series C', 'Series D', 'Series E',
  'Common Stock', 'Common Class A', 'Common Class B', 'Preferred Stock', 'Preferred A', 'Preferred B',
  'Options', 'ISO Options', 'NSO Options', 'Warrants', 'RSUs', 'Phantom Units', 'Profits Interests',
  'Convertible Notes', 'SAFE', 'Founder Shares', 'Employee Pool',
];

const DOCUMENT_TYPES: PilotDocument['type'][] = [
  'cap_table', 'waterfall', 'spa', 'merger_agreement', 'payout_schedule', 'kyc', 
  'wire_instructions', 'tax_form', 'legal', 'financial', 'due_diligence', 'closing_checklist'
];

const DISCREPANCY_TYPES: PilotDiscrepancy['type'][] = [
  'name_mismatch', 'amount_mismatch', 'bank_inconsistency', 'missing_data', 'duplicate_entity',
  'waterfall_error', 'tax_mismatch', 'ownership_mismatch', 'date_conflict', 'validation_error'
];

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

function randomElement<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomFloat(min: number, max: number, decimals: number = 2): number {
  return Number((Math.random() * (max - min) + min).toFixed(decimals));
}

function generateSSN(): string {
  return `${randomInt(100, 999)}-${randomInt(10, 99)}-${randomInt(1000, 9999)}`;
}

function generateEIN(): string {
  return `${randomInt(10, 99)}-${randomInt(1000000, 9999999)}`;
}

function generatePhone(): string {
  return `(${randomInt(200, 999)}) ${randomInt(200, 999)}-${randomInt(1000, 9999)}`;
}

function generateAccountNumber(): string {
  return randomInt(100000000, 999999999999).toString();
}

function generateHash(): string {
  return Array.from({ length: 64 }, () => 
    '0123456789abcdef'[Math.floor(Math.random() * 16)]
  ).join('');
}

function generateDate(daysAgo: number, daysAhead: number): string {
  const now = Date.now();
  const offset = randomInt(-daysAgo, daysAhead) * 24 * 60 * 60 * 1000;
  return new Date(now + offset).toISOString();
}

function normalizeString(str: string): string {
  return (str || '').toLowerCase().trim().replace(/\s+/g, ' ').replace(/[^a-z0-9 ]/g, '');
}

// ============================================================================
// PILOT DATA SEEDER CLASS
// ============================================================================

export class PilotDataSeeder {
  private config: PilotSeederConfig;
  private dealCounter = 0;
  private stakeholderCounter = 0;
  private paymentCounter = 0;
  private documentCounter = 0;
  private discrepancyCounter = 0;

  constructor(config: Partial<PilotSeederConfig> = {}) {
    this.config = {
      dealCount: 100,
      minStakeholdersPerDeal: 50,
      maxStakeholdersPerDeal: 500,
      minDocumentsPerDeal: 10,
      maxDocumentsPerDeal: 100,
      discrepancyRate: 0.15,
      corruptionRate: 0.03,
      internationalRate: 0.2,
      complexEntityRate: 0.3,
      ...config,
    };
  }

  /**
   * Generate a complete pilot dataset
   */
  generatePilotDataset(): PilotDataset {
    const startTime = performance.now();
    
    const deals: PilotDeal[] = [];
    const stakeholders: PilotStakeholder[] = [];
    const payments: PilotPayment[] = [];
    const documents: PilotDocument[] = [];
    const discrepancies: PilotDiscrepancy[] = [];
    const fundsFlowItems: PilotFundsFlowItem[] = [];

    console.log(`🚀 Generating ${this.config.dealCount} deals...`);

    for (let i = 0; i < this.config.dealCount; i++) {
      if (i % 100 === 0) {
        console.log(`  Progress: ${i}/${this.config.dealCount} deals`);
      }

      const dealData = this.generateDealWithRelatedData();
      deals.push(dealData.deal);
      stakeholders.push(...dealData.stakeholders);
      payments.push(...dealData.payments);
      documents.push(...dealData.documents);
      discrepancies.push(...dealData.discrepancies);
      fundsFlowItems.push(...dealData.fundsFlowItems);
    }

    const generationTime = performance.now() - startTime;
    const totalRecords = deals.length + stakeholders.length + payments.length + 
                         documents.length + discrepancies.length + fundsFlowItems.length;

    console.log(`✅ Generated ${totalRecords.toLocaleString()} total records in ${(generationTime / 1000).toFixed(2)}s`);
    console.log(`   - ${deals.length.toLocaleString()} deals`);
    console.log(`   - ${stakeholders.length.toLocaleString()} stakeholders`);
    console.log(`   - ${payments.length.toLocaleString()} payments`);
    console.log(`   - ${documents.length.toLocaleString()} documents`);
    console.log(`   - ${discrepancies.length.toLocaleString()} discrepancies`);
    console.log(`   - ${fundsFlowItems.length.toLocaleString()} funds flow items`);

    return {
      deals,
      stakeholders,
      payments,
      documents,
      discrepancies,
      fundsFlowItems,
      metadata: {
        generatedAt: new Date().toISOString(),
        generationTime,
        totalRecords,
        config: this.config,
      },
    };
  }

  /**
   * Generate a single deal with all related data
   */
  private generateDealWithRelatedData(): {
    deal: PilotDeal;
    stakeholders: PilotStakeholder[];
    payments: PilotPayment[];
    documents: PilotDocument[];
    discrepancies: PilotDiscrepancy[];
    fundsFlowItems: PilotFundsFlowItem[];
  } {
    const dealId = uuidv4();
    const codeName = DEAL_CODE_NAMES[this.dealCounter % DEAL_CODE_NAMES.length];
    const dealNumber = Math.floor(this.dealCounter / DEAL_CODE_NAMES.length) + 1;
    const dealName = `Project ${codeName}${dealNumber > 1 ? `-${dealNumber}` : ''}`;
    
    const totalConsideration = randomInt(10000000, 10000000000); // $10M - $10B
    const stakeholderCount = randomInt(this.config.minStakeholdersPerDeal, this.config.maxStakeholdersPerDeal);
    const documentCount = randomInt(this.config.minDocumentsPerDeal, this.config.maxDocumentsPerDeal);

    this.dealCounter++;

    // Generate deal
    const deal: PilotDeal = {
      id: dealId,
      name: dealName,
      codeName: `${codeName}${dealNumber > 1 ? dealNumber : ''}`,
      type: randomElement(['acquisition', 'merger', 'ipo', 'secondary', 'spac', 'carveout', 'recap', 'buyout']),
      totalConsideration,
      currency: 'USD',
      status: randomElement(['draft', 'active', 'diligence', 'closing', 'closed']),
      closingDate: generateDate(30, 180),
      signedDate: Math.random() > 0.3 ? generateDate(90, 0) : null,
      effectiveDate: Math.random() > 0.5 ? generateDate(60, 0) : null,
      buyerName: `${randomElement(COMPANY_PREFIXES)} ${randomElement(COMPANY_SUFFIXES)}`,
      sellerName: `${randomElement(COMPANY_PREFIXES)} ${randomElement(COMPANY_SUFFIXES)}`,
      targetName: `${randomElement(COMPANY_PREFIXES)} Technologies`,
      dealTeam: Array.from({ length: randomInt(3, 8) }, () => 
        `${randomElement(FIRST_NAMES)} ${randomElement(LAST_NAMES)}`
      ),
      stakeholderCount,
      documentCount,
      paymentCount: stakeholderCount,
      discrepancyCount: Math.floor(stakeholderCount * this.config.discrepancyRate),
      readinessScore: randomInt(40, 100),
      createdAt: generateDate(365, 0),
      updatedAt: new Date().toISOString(),
    };

    // Generate stakeholders
    const stakeholders = this.generateStakeholders(dealId, stakeholderCount, totalConsideration);
    
    // Generate payments
    const payments = this.generatePayments(dealId, stakeholders, totalConsideration);
    
    // Generate documents
    const documents = this.generateDocuments(dealId, documentCount, stakeholders.length);
    
    // Generate discrepancies
    const discrepancies = this.generateDiscrepancies(dealId, stakeholders, documents);
    
    // Generate funds flow items
    const fundsFlowItems = this.generateFundsFlowItems(dealId, totalConsideration, stakeholders);

    return { deal, stakeholders, payments, documents, discrepancies, fundsFlowItems };
  }

  /**
   * Generate stakeholders for a deal
   */
  private generateStakeholders(dealId: string, count: number, totalConsideration: number): PilotStakeholder[] {
    const stakeholders: PilotStakeholder[] = [];
    let remainingOwnership = 100;

    for (let i = 0; i < count; i++) {
      const isEntity = Math.random() < this.config.complexEntityRate;
      const isInternational = Math.random() < this.config.internationalRate;
      const isCorrupted = Math.random() < this.config.corruptionRate;

      let name: string;
      let entityType: PilotStakeholder['entityType'];
      let taxId: string;
      let taxIdType: PilotStakeholder['taxIdType'];

      if (isEntity) {
        name = `${randomElement(COMPANY_PREFIXES)} ${randomElement(COMPANY_SUFFIXES)}`;
        entityType = randomElement(['llc', 'corporation', 'partnership', 'trust', 'foundation']);
        taxId = isCorrupted ? 'PENDING' : generateEIN();
        taxIdType = isInternational ? 'Foreign' : 'EIN';
      } else {
        name = `${randomElement(FIRST_NAMES)} ${randomElement(LAST_NAMES)}`;
        entityType = randomElement(['individual', 'trust', 'ira', '401k', 'estate']);
        taxId = isCorrupted ? '' : (isInternational ? `F${randomInt(100000000, 999999999)}` : generateSSN());
        taxIdType = isInternational ? 'Foreign' : (Math.random() > 0.95 ? 'ITIN' : 'SSN');
      }

      // Distribute ownership (power law distribution)
      let ownershipPercentage: number;
      if (i < count * 0.05) {
        ownershipPercentage = randomFloat(5, 25, 6);
      } else if (i < count * 0.2) {
        ownershipPercentage = randomFloat(1, 5, 6);
      } else {
        ownershipPercentage = randomFloat(0.001, 1, 6);
      }
      ownershipPercentage = Math.min(ownershipPercentage, remainingOwnership);
      remainingOwnership -= ownershipPercentage;

      const location = isInternational 
        ? randomElement(CITIES.filter(c => c.country !== 'US'))
        : randomElement(CITIES.filter(c => c.country === 'US'));

      const bank = randomElement(BANKS);
      const hasBankAccount = Math.random() > 0.1;

      const kycStatus = randomElement(['verified', 'verified', 'verified', 'pending', 'failed', 'expired', 'not_started']);
      const ofacStatus = randomElement(['clear', 'clear', 'clear', 'clear', 'pending', 'flagged']);
      const taxFormStatus = randomElement(['verified', 'verified', 'submitted', 'missing', 'rejected', 'expired']);
      const wireStatus = hasBankAccount 
        ? randomElement(['verified', 'verified', 'pending', 'rejected'])
        : 'missing';

      const paymentBlockers: string[] = [];
      if (kycStatus !== 'verified') paymentBlockers.push('KYC incomplete');
      if (ofacStatus === 'flagged' || ofacStatus === 'blocked') paymentBlockers.push('OFAC issue');
      if (taxFormStatus !== 'verified') paymentBlockers.push('Tax form missing');
      if (wireStatus !== 'verified') paymentBlockers.push('Wire not verified');

      this.stakeholderCounter++;

      stakeholders.push({
        id: uuidv4(),
        dealId,
        legalName: name,
        displayName: name,
        normalizedName: normalizeString(name),
        entityType,
        taxId,
        taxIdType,
        email: `${normalizeString(name).replace(/ /g, '.')}${randomInt(1, 999)}@${randomElement(['gmail.com', 'company.com', 'corp.com', 'yahoo.com', 'outlook.com'])}`,
        phone: generatePhone(),
        address: {
          line1: `${randomInt(1, 9999)} ${randomElement(['Main', 'Oak', 'Maple', 'Park', 'Broadway', 'Market', 'First', 'Second'])} ${randomElement(['St', 'Ave', 'Blvd', 'Dr', 'Ln', 'Way', 'Ct'])}`,
          line2: Math.random() > 0.7 ? `Suite ${randomInt(100, 999)}` : null,
          city: location.city,
          state: location.state,
          zip: location.zip,
          country: location.country,
        },
        bankAccount: hasBankAccount ? {
          bankName: bank.name,
          routingNumber: bank.routing,
          accountNumber: generateAccountNumber(),
          accountType: randomElement(['checking', 'savings', 'trust', 'brokerage']),
          swiftCode: isInternational ? bank.swift : null,
          iban: isInternational && bank.country !== 'US' ? `${bank.country}${randomInt(10, 99)}${generateAccountNumber()}` : null,
          verified: wireStatus === 'verified',
          verifiedAt: wireStatus === 'verified' ? generateDate(30, 0) : null,
        } : null,
        securityClass: randomElement(SECURITY_CLASSES),
        shares: randomInt(100, 10000000),
        ownershipPercentage,
        vestingSchedule: Math.random() > 0.6 ? `${randomInt(2, 4)} years, ${randomInt(0, 12)} month cliff` : null,
        vestingStartDate: Math.random() > 0.6 ? generateDate(365 * 3, 0) : null,
        cliffDate: Math.random() > 0.7 ? generateDate(365, 0) : null,
        kycStatus,
        kycCompletedAt: kycStatus === 'verified' ? generateDate(90, 0) : null,
        ofacStatus,
        ofacScreenedAt: ofacStatus !== 'pending' ? generateDate(30, 0) : null,
        taxFormStatus,
        taxFormType: entityType === 'individual' ? 'W-9' : randomElement(['W-9', 'W-8BEN', 'W-8BEN-E', 'W-8IMY', 'W-8ECI']),
        taxFormSubmittedAt: taxFormStatus !== 'missing' ? generateDate(60, 0) : null,
        wireStatus,
        wireVerifiedAt: wireStatus === 'verified' ? generateDate(30, 0) : null,
        paymentEligible: paymentBlockers.length === 0,
        paymentBlockers,
        notes: Math.random() > 0.8 ? `Note: ${randomElement(['VIP stakeholder', 'Requires special handling', 'Contact CFO for questions', 'Foreign tax treaty applies'])}` : null,
        createdAt: generateDate(180, 0),
        updatedAt: new Date().toISOString(),
      });
    }

    return stakeholders;
  }

  /**
   * Generate payments for stakeholders
   */
  private generatePayments(dealId: string, stakeholders: PilotStakeholder[], totalConsideration: number): PilotPayment[] {
    const payments: PilotPayment[] = [];

    stakeholders.forEach((stakeholder, index) => {
      const grossAmount = Math.floor(totalConsideration * stakeholder.ownershipPercentage / 100);
      const withholdingRate = stakeholder.address.country !== 'US' ? 0.30 : 0.22;
      const withholdingAmount = Math.floor(grossAmount * withholdingRate);
      const netAmount = grossAmount - withholdingAmount;

      this.paymentCounter++;

      payments.push({
        id: uuidv4(),
        dealId,
        stakeholderId: stakeholder.id,
        stakeholderName: stakeholder.legalName,
        grossAmount,
        withholdingAmount,
        netAmount,
        currency: 'USD',
        paymentType: randomElement(['equity', 'option_exercise', 'bonus', 'escrow_release', 'holdback_release', 'earnout']),
        tranche: randomInt(1, 5),
        priority: index + 1,
        status: stakeholder.paymentEligible 
          ? randomElement(['draft', 'pending_approval', 'approved', 'processing', 'sent', 'completed'])
          : 'draft',
        approvedBy: Math.random() > 0.5 ? `${randomElement(FIRST_NAMES)} ${randomElement(LAST_NAMES)}` : null,
        approvedAt: Math.random() > 0.5 ? generateDate(30, 0) : null,
        wireInstructions: stakeholder.bankAccount ? {
          beneficiaryName: stakeholder.legalName,
          bankName: stakeholder.bankAccount.bankName,
          routingNumber: stakeholder.bankAccount.routingNumber,
          accountNumber: stakeholder.bankAccount.accountNumber,
          reference: `${dealId.substring(0, 8)}-${(index + 1).toString().padStart(4, '0')}`,
          memo: Math.random() > 0.7 ? `Payment for ${stakeholder.securityClass}` : null,
        } : null,
        scheduledDate: generateDate(7, 60),
        sentDate: null,
        completedDate: null,
        failureReason: null,
        retryCount: 0,
        auditTrail: [
          {
            action: 'created',
            timestamp: generateDate(30, 0),
            userId: uuidv4(),
            details: 'Payment record created',
          },
        ],
        createdAt: generateDate(30, 0),
        updatedAt: new Date().toISOString(),
      });
    });

    return payments;
  }

  /**
   * Generate documents for a deal
   */
  private generateDocuments(dealId: string, count: number, stakeholderCount: number): PilotDocument[] {
    const documents: PilotDocument[] = [];

    for (let i = 0; i < count; i++) {
      const type = DOCUMENT_TYPES[i % DOCUMENT_TYPES.length];
      const format = randomElement(['xlsx', 'csv', 'pdf', 'docx']);
      
      this.documentCounter++;

      documents.push({
        id: uuidv4(),
        dealId,
        name: `${type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())} v${randomInt(1, 5)}.${format}`,
        originalName: `${type}_${dealId.substring(0, 8)}_${Date.now()}.${format}`,
        type,
        category: randomElement(['primary', 'supporting', 'reference', 'draft']),
        format,
        size: randomInt(10000, 50000000),
        hash: generateHash(),
        version: randomInt(1, 5),
        status: randomElement(['uploading', 'processing', 'extracted', 'verified', 'error']),
        extractedEntities: type === 'cap_table' || type === 'payout_schedule' ? stakeholderCount : randomInt(0, 50),
        extractedFields: randomInt(10, 200),
        confidence: randomFloat(0.7, 1.0, 2),
        processingTime: randomInt(100, 30000),
        uploadedBy: `${randomElement(FIRST_NAMES)} ${randomElement(LAST_NAMES)}`,
        uploadedAt: generateDate(60, 0),
        processedAt: Math.random() > 0.2 ? generateDate(30, 0) : null,
        verifiedBy: Math.random() > 0.5 ? `${randomElement(FIRST_NAMES)} ${randomElement(LAST_NAMES)}` : null,
        verifiedAt: Math.random() > 0.5 ? generateDate(14, 0) : null,
        tags: Array.from({ length: randomInt(0, 5) }, () => 
          randomElement(['reviewed', 'final', 'draft', 'confidential', 'urgent', 'pending'])
        ),
        metadata: {
          pageCount: format === 'pdf' ? randomInt(1, 100) : undefined,
          sheetCount: format === 'xlsx' ? randomInt(1, 10) : undefined,
          rowCount: format === 'xlsx' || format === 'csv' ? stakeholderCount + randomInt(10, 100) : undefined,
        },
        createdAt: generateDate(60, 0),
        updatedAt: new Date().toISOString(),
      });
    }

    return documents;
  }

  /**
   * Generate discrepancies for a deal
   */
  private generateDiscrepancies(
    dealId: string, 
    stakeholders: PilotStakeholder[], 
    documents: PilotDocument[]
  ): PilotDiscrepancy[] {
    const discrepancies: PilotDiscrepancy[] = [];
    const discrepancyCount = Math.floor(stakeholders.length * this.config.discrepancyRate);

    for (let i = 0; i < discrepancyCount; i++) {
      const type = randomElement(DISCREPANCY_TYPES);
      const stakeholder = randomElement(stakeholders);
      const docA = randomElement(documents);
      const docB = randomElement(documents.filter(d => d.id !== docA.id)) || docA;

      this.discrepancyCounter++;

      let title: string;
      let description: string;
      let valueA: string;
      let valueB: string;
      let field: string;

      switch (type) {
        case 'name_mismatch':
          field = 'name';
          valueA = stakeholder.legalName;
          valueB = stakeholder.legalName.toUpperCase();
          title = `Name mismatch for ${stakeholder.legalName}`;
          description = `Stakeholder name appears differently across documents`;
          break;
        case 'amount_mismatch':
          field = 'amount';
          valueA = `$${(stakeholder.ownershipPercentage * 1000000).toLocaleString()}`;
          valueB = `$${((stakeholder.ownershipPercentage + randomFloat(-0.5, 0.5)) * 1000000).toLocaleString()}`;
          title = `Amount discrepancy for ${stakeholder.legalName}`;
          description = `Payment amount differs between documents`;
          break;
        case 'bank_inconsistency':
          field = 'bank_account';
          valueA = stakeholder.bankAccount?.bankName || 'Not provided';
          valueB = randomElement(BANKS).name;
          title = `Bank information inconsistency for ${stakeholder.legalName}`;
          description = `Bank details do not match across documents`;
          break;
        default:
          field = 'data';
          valueA = 'Value A';
          valueB = 'Value B';
          title = `${type.replace(/_/g, ' ')} detected`;
          description = `A ${type.replace(/_/g, ' ')} was detected in the deal data`;
      }

      discrepancies.push({
        id: uuidv4(),
        dealId,
        type,
        severity: randomElement(['critical', 'high', 'medium', 'low', 'info']),
        category: randomElement(['data_quality', 'compliance', 'financial', 'legal', 'operational']),
        title,
        description,
        sourceA: {
          documentId: docA.id,
          documentName: docA.name,
          field,
          value: valueA,
          location: `Sheet1, Row ${randomInt(1, 100)}`,
        },
        sourceB: {
          documentId: docB.id,
          documentName: docB.name,
          field,
          value: valueB,
          location: `Sheet1, Row ${randomInt(1, 100)}`,
        },
        suggestedResolution: Math.random() > 0.3 ? `Use value from ${docA.name}` : null,
        autoResolvable: Math.random() > 0.5,
        autoResolutionConfidence: randomFloat(0.5, 0.95, 2),
        status: randomElement(['open', 'in_progress', 'resolved', 'ignored', 'escalated', 'deferred']),
        assignedTo: Math.random() > 0.5 ? `${randomElement(FIRST_NAMES)} ${randomElement(LAST_NAMES)}` : null,
        resolvedBy: null,
        resolution: null,
        detectedAt: generateDate(30, 0),
        resolvedAt: null,
        dueDate: generateDate(0, 14),
        impactedStakeholders: [stakeholder.id],
        impactedPayments: [],
        tags: Array.from({ length: randomInt(0, 3) }, () => 
          randomElement(['urgent', 'blocking', 'review', 'auto-detected'])
        ),
        createdAt: generateDate(30, 0),
        updatedAt: new Date().toISOString(),
      });
    }

    return discrepancies;
  }

  /**
   * Generate funds flow items for a deal
   */
  private generateFundsFlowItems(
    dealId: string, 
    totalConsideration: number, 
    stakeholders: PilotStakeholder[]
  ): PilotFundsFlowItem[] {
    const items: PilotFundsFlowItem[] = [];
    const versionId = uuidv4();
    let lineNumber = 1;

    // Sources
    const sources = [
      { type: 'buyer_equity', label: 'Buyer Equity Contribution', pct: 0.6 },
      { type: 'senior_debt', label: 'Senior Debt Financing', pct: 0.3 },
      { type: 'mezzanine_debt', label: 'Mezzanine Financing', pct: 0.1 },
    ];

    sources.forEach(source => {
      items.push({
        id: uuidv4(),
        dealId,
        versionId,
        lineNumber: lineNumber++,
        category: 'source',
        itemType: source.type,
        label: source.label,
        description: null,
        amount: Math.floor(totalConsideration * source.pct),
        currency: 'USD',
        confirmationStatus: randomElement(['estimated', 'confirmed']),
        stakeholderId: null,
        stakeholderName: null,
        sourceReference: null,
        createdAt: generateDate(30, 0),
        updatedAt: new Date().toISOString(),
      });
    });

    // Uses - stakeholder distributions
    const topStakeholders = stakeholders
      .sort((a, b) => b.ownershipPercentage - a.ownershipPercentage)
      .slice(0, Math.min(50, stakeholders.length));

    topStakeholders.forEach(stakeholder => {
      items.push({
        id: uuidv4(),
        dealId,
        versionId,
        lineNumber: lineNumber++,
        category: 'use',
        itemType: 'shareholder_distribution',
        label: `Distribution to ${stakeholder.legalName}`,
        description: `${stakeholder.securityClass} - ${stakeholder.ownershipPercentage.toFixed(4)}%`,
        amount: Math.floor(totalConsideration * stakeholder.ownershipPercentage / 100),
        currency: 'USD',
        confirmationStatus: randomElement(['estimated', 'confirmed']),
        stakeholderId: stakeholder.id,
        stakeholderName: stakeholder.legalName,
        sourceReference: null,
        createdAt: generateDate(30, 0),
        updatedAt: new Date().toISOString(),
      });
    });

    // Other uses
    const otherUses = [
      { type: 'transaction_fee', label: 'Transaction Fees', pct: 0.02 },
      { type: 'escrow_funding', label: 'Escrow Funding', pct: 0.05 },
      { type: 'working_capital_adjustment', label: 'Working Capital Adjustment', pct: 0.01 },
    ];

    otherUses.forEach(use => {
      items.push({
        id: uuidv4(),
        dealId,
        versionId,
        lineNumber: lineNumber++,
        category: 'use',
        itemType: use.type,
        label: use.label,
        description: null,
        amount: Math.floor(totalConsideration * use.pct),
        currency: 'USD',
        confirmationStatus: randomElement(['estimated', 'confirmed']),
        stakeholderId: null,
        stakeholderName: null,
        sourceReference: null,
        createdAt: generateDate(30, 0),
        updatedAt: new Date().toISOString(),
      });
    });

    return items;
  }
}

// ============================================================================
// PRESET CONFIGURATIONS
// ============================================================================

export const PILOT_SEEDER_PRESETS = {
  small: {
    dealCount: 10,
    minStakeholdersPerDeal: 20,
    maxStakeholdersPerDeal: 50,
    minDocumentsPerDeal: 5,
    maxDocumentsPerDeal: 20,
    discrepancyRate: 0.1,
    corruptionRate: 0.02,
    internationalRate: 0.1,
    complexEntityRate: 0.2,
  },
  medium: {
    dealCount: 50,
    minStakeholdersPerDeal: 50,
    maxStakeholdersPerDeal: 200,
    minDocumentsPerDeal: 10,
    maxDocumentsPerDeal: 50,
    discrepancyRate: 0.15,
    corruptionRate: 0.03,
    internationalRate: 0.15,
    complexEntityRate: 0.25,
  },
  large: {
    dealCount: 200,
    minStakeholdersPerDeal: 100,
    maxStakeholdersPerDeal: 500,
    minDocumentsPerDeal: 20,
    maxDocumentsPerDeal: 100,
    discrepancyRate: 0.2,
    corruptionRate: 0.05,
    internationalRate: 0.2,
    complexEntityRate: 0.3,
  },
  extreme: {
    dealCount: 1000,
    minStakeholdersPerDeal: 100,
    maxStakeholdersPerDeal: 1000,
    minDocumentsPerDeal: 25,
    maxDocumentsPerDeal: 150,
    discrepancyRate: 0.25,
    corruptionRate: 0.08,
    internationalRate: 0.3,
    complexEntityRate: 0.4,
  },
  pilot: {
    dealCount: 100,
    minStakeholdersPerDeal: 50,
    maxStakeholdersPerDeal: 300,
    minDocumentsPerDeal: 15,
    maxDocumentsPerDeal: 75,
    discrepancyRate: 0.15,
    corruptionRate: 0.03,
    internationalRate: 0.2,
    complexEntityRate: 0.3,
  },
};

// ============================================================================
// EXPORTS
// ============================================================================

export default PilotDataSeeder;
