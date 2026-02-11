/**
 * Mock Data Generator for PIVT Stress Testing
 * Generates realistic deal data at scale for testing extraction, resolution, and ontology
 */

// ============================================================================
// TYPES
// ============================================================================

export interface MockStakeholder {
  id: string;
  name: string;
  email: string;
  phone: string;
  type: 'individual' | 'trust' | 'llc' | 'corporation' | 'partnership';
  taxId: string;
  ownershipPercentage: number;
  vestingSchedule?: string;
  bankAccount?: {
    bankName: string;
    routingNumber: string;
    accountNumber: string;
    accountType: 'checking' | 'savings';
  };
  address?: {
    street: string;
    city: string;
    state: string;
    zip: string;
    country: string;
  };
  kycStatus: 'verified' | 'pending' | 'failed';
  documents: string[];
}

export interface MockPayment {
  id: string;
  stakeholderId: string;
  amount: number;
  currency: string;
  type: 'equity' | 'option' | 'bonus' | 'escrow' | 'holdback';
  tranche: string;
  status: 'pending' | 'ready' | 'executed' | 'failed';
  scheduledDate: string;
  wireInstructions?: {
    beneficiaryName: string;
    bankName: string;
    routingNumber: string;
    accountNumber: string;
    reference: string;
  };
}

export interface MockDocument {
  id: string;
  name: string;
  type: 'cap_table' | 'waterfall' | 'spa' | 'payout_schedule' | 'kyc' | 'wire_instructions' | 'tax_form';
  format: 'xlsx' | 'csv' | 'pdf';
  size: number;
  uploadedAt: string;
  status: 'processing' | 'processed' | 'error';
  extractedEntities: number;
  confidence: number;
}

export interface MockDiscrepancy {
  id: string;
  type: 'name_mismatch' | 'amount_mismatch' | 'bank_inconsistency' | 'missing_data' | 'duplicate' | 'waterfall_error';
  severity: 'critical' | 'high' | 'medium' | 'low';
  sourceA: { document: string; field: string; value: string };
  sourceB: { document: string; field: string; value: string };
  status: 'open' | 'resolved' | 'ignored';
  detectedAt: string;
  resolvedAt?: string;
}

export interface MockDeal {
  id: string;
  name: string;
  type: 'acquisition' | 'merger' | 'ipo' | 'secondary' | 'spac';
  totalValue: number;
  currency: string;
  status: 'draft' | 'active' | 'closing' | 'closed';
  stakeholders: MockStakeholder[];
  payments: MockPayment[];
  documents: MockDocument[];
  discrepancies: MockDiscrepancy[];
  createdAt: string;
  targetCloseDate: string;
}

export interface GeneratorConfig {
  stakeholderCount: number;
  documentCount: number;
  discrepancyRate: number; // 0-1, percentage of entities with discrepancies
  nameVariationRate: number; // 0-1, percentage of names with variations
  missingDataRate: number; // 0-1, percentage of entities with missing fields
  duplicateRate: number; // 0-1, percentage of duplicate entities
}

// ============================================================================
// DATA POOLS
// ============================================================================

const FIRST_NAMES = [
  'James', 'John', 'Robert', 'Michael', 'William', 'David', 'Richard', 'Joseph', 'Thomas', 'Charles',
  'Mary', 'Patricia', 'Jennifer', 'Linda', 'Elizabeth', 'Barbara', 'Susan', 'Jessica', 'Sarah', 'Karen',
  'Christopher', 'Daniel', 'Matthew', 'Anthony', 'Mark', 'Donald', 'Steven', 'Paul', 'Andrew', 'Joshua',
  'Nancy', 'Betty', 'Margaret', 'Sandra', 'Ashley', 'Kimberly', 'Emily', 'Donna', 'Michelle', 'Dorothy',
  'Wei', 'Chen', 'Raj', 'Priya', 'Mohammed', 'Fatima', 'Hiroshi', 'Yuki', 'Carlos', 'Maria',
];

const LAST_NAMES = [
  'Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez',
  'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson', 'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin',
  'Lee', 'Perez', 'Thompson', 'White', 'Harris', 'Sanchez', 'Clark', 'Ramirez', 'Lewis', 'Robinson',
  'Walker', 'Young', 'Allen', 'King', 'Wright', 'Scott', 'Torres', 'Nguyen', 'Hill', 'Flores',
  'Chen', 'Wang', 'Kim', 'Patel', 'Singh', 'Kumar', 'Tanaka', 'Yamamoto', 'Santos', 'Silva',
];

const COMPANY_SUFFIXES = ['Capital', 'Ventures', 'Partners', 'Holdings', 'Investments', 'Group', 'Fund', 'Management', 'Equity', 'LLC'];
const COMPANY_PREFIXES = ['Apex', 'Summit', 'Horizon', 'Pinnacle', 'Vertex', 'Catalyst', 'Nexus', 'Vanguard', 'Pioneer', 'Atlas'];

const BANKS = [
  { name: 'JPMorgan Chase Bank', routing: '021000021' },
  { name: 'Bank of America', routing: '026009593' },
  { name: 'Wells Fargo Bank', routing: '121000248' },
  { name: 'Citibank', routing: '021000089' },
  { name: 'U.S. Bank', routing: '091000022' },
  { name: 'PNC Bank', routing: '043000096' },
  { name: 'Capital One', routing: '051405515' },
  { name: 'TD Bank', routing: '031101266' },
  { name: 'Goldman Sachs Bank', routing: '124085066' },
  { name: 'Morgan Stanley', routing: '036001808' },
  { name: 'First Republic Bank', routing: '321081669' },
  { name: 'Silicon Valley Bank', routing: '121140399' },
];

const CITIES = [
  { city: 'New York', state: 'NY', zip: '10001' },
  { city: 'Los Angeles', state: 'CA', zip: '90001' },
  { city: 'Chicago', state: 'IL', zip: '60601' },
  { city: 'Houston', state: 'TX', zip: '77001' },
  { city: 'Phoenix', state: 'AZ', zip: '85001' },
  { city: 'San Francisco', state: 'CA', zip: '94102' },
  { city: 'Seattle', state: 'WA', zip: '98101' },
  { city: 'Boston', state: 'MA', zip: '02101' },
  { city: 'Austin', state: 'TX', zip: '78701' },
  { city: 'Denver', state: 'CO', zip: '80201' },
  { city: 'Miami', state: 'FL', zip: '33101' },
  { city: 'Atlanta', state: 'GA', zip: '30301' },
];

const DEAL_NAMES = [
  'TechCorp', 'DataSystems', 'CloudNine', 'InnovateTech', 'FutureSoft', 'QuantumLeap', 'NexGen',
  'CyberDynamics', 'AlphaWave', 'BetaStream', 'GammaForce', 'DeltaCore', 'OmegaSolutions',
  'DigitalPioneer', 'SmartScale', 'AgileWorks', 'SwiftLogic', 'PrimeVector', 'CoreSync', 'MetaFlow',
];

const TRANCHES = ['Series A', 'Series B', 'Series C', 'Common', 'Preferred', 'Options', 'Warrants', 'Escrow', 'Holdback'];

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

function randomId(): string {
  return Math.random().toString(36).substring(2, 15);
}

function randomElement<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomFloat(min: number, max: number, decimals: number = 2): number {
  return Number((Math.random() * (max - min) + min).toFixed(decimals));
}

function randomDate(start: Date, end: Date): string {
  const date = new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
  return date.toISOString().split('T')[0];
}

function generateSSN(): string {
  const area = randomInt(100, 999);
  const group = randomInt(10, 99);
  const serial = randomInt(1000, 9999);
  return `${area}-${group}-${serial}`;
}

function generateEIN(): string {
  const prefix = randomInt(10, 99);
  const suffix = randomInt(1000000, 9999999);
  return `${prefix}-${suffix}`;
}

function generatePhone(): string {
  const area = randomInt(200, 999);
  const exchange = randomInt(200, 999);
  const subscriber = randomInt(1000, 9999);
  return `(${area}) ${exchange}-${subscriber}`;
}

function generateAccountNumber(): string {
  return randomInt(100000000, 999999999999).toString();
}

// ============================================================================
// NAME VARIATION GENERATOR
// ============================================================================

export function generateNameVariations(name: string): string[] {
  const parts = name.split(' ');
  const variations: string[] = [name];

  if (parts.length >= 2) {
    const firstName = parts[0];
    const lastName = parts[parts.length - 1];
    const middleInitial = parts.length > 2 ? parts[1][0] : '';

    // First initial + Last name
    variations.push(`${firstName[0]}. ${lastName}`);
    
    // First name + Middle initial + Last name
    if (middleInitial) {
      variations.push(`${firstName} ${middleInitial}. ${lastName}`);
    }
    
    // Last name, First name
    variations.push(`${lastName}, ${firstName}`);
    
    // All caps
    variations.push(name.toUpperCase());
    
    // All lowercase
    variations.push(name.toLowerCase());
    
    // First name only
    variations.push(firstName);
    
    // Common typos
    if (firstName.length > 3) {
      const typo = firstName.slice(0, 2) + firstName[3] + firstName[2] + firstName.slice(4);
      variations.push(`${typo} ${lastName}`);
    }
    
    // Missing space
    variations.push(`${firstName}${lastName}`);
    
    // Extra space
    variations.push(`${firstName}  ${lastName}`);
  }

  return variations;
}

// ============================================================================
// MOCK DATA GENERATORS
// ============================================================================

export function generateStakeholder(
  index: number,
  config: Partial<GeneratorConfig> = {}
): MockStakeholder {
  const isEntity = Math.random() > 0.7;
  const firstName = randomElement(FIRST_NAMES);
  const lastName = randomElement(LAST_NAMES);
  
  let name: string;
  let type: MockStakeholder['type'];
  let taxId: string;

  if (isEntity) {
    const prefix = randomElement(COMPANY_PREFIXES);
    const suffix = randomElement(COMPANY_SUFFIXES);
    name = `${prefix} ${suffix}`;
    type = randomElement(['llc', 'corporation', 'partnership', 'trust']);
    taxId = generateEIN();
  } else {
    name = `${firstName} ${lastName}`;
    type = 'individual';
    taxId = generateSSN();
  }

  // Apply name variation if configured
  if (config.nameVariationRate && Math.random() < config.nameVariationRate) {
    const variations = generateNameVariations(name);
    name = randomElement(variations);
  }

  // Apply missing data if configured
  const hasMissingData = config.missingDataRate && Math.random() < config.missingDataRate;

  const bank = randomElement(BANKS);
  const location = randomElement(CITIES);

  const stakeholder: MockStakeholder = {
    id: `stakeholder-${randomId()}`,
    name,
    email: hasMissingData && Math.random() > 0.5 
      ? '' 
      : `${firstName.toLowerCase()}.${lastName.toLowerCase()}@${isEntity ? 'company' : 'email'}.com`,
    phone: hasMissingData && Math.random() > 0.5 ? '' : generatePhone(),
    type,
    taxId: hasMissingData && Math.random() > 0.7 ? '' : taxId,
    ownershipPercentage: randomFloat(0.1, 25, 4),
    vestingSchedule: Math.random() > 0.5 ? `${randomInt(1, 4)} year cliff, ${randomInt(3, 5)} year vest` : undefined,
    bankAccount: hasMissingData && Math.random() > 0.3 ? undefined : {
      bankName: bank.name,
      routingNumber: bank.routing,
      accountNumber: generateAccountNumber(),
      accountType: randomElement(['checking', 'savings']),
    },
    address: {
      street: `${randomInt(100, 9999)} ${randomElement(['Main', 'Oak', 'Elm', 'Park', 'Market'])} ${randomElement(['St', 'Ave', 'Blvd', 'Dr'])}`,
      city: location.city,
      state: location.state,
      zip: location.zip,
      country: 'USA',
    },
    kycStatus: randomElement(['verified', 'verified', 'verified', 'pending', 'failed']),
    documents: [],
  };

  return stakeholder;
}

export function generatePayment(
  stakeholder: MockStakeholder,
  totalDealValue: number,
  index: number
): MockPayment {
  const amount = totalDealValue * (stakeholder.ownershipPercentage / 100);
  
  return {
    id: `payment-${randomId()}`,
    stakeholderId: stakeholder.id,
    amount: Number(amount.toFixed(2)),
    currency: 'USD',
    type: randomElement(['equity', 'equity', 'option', 'bonus', 'escrow']),
    tranche: randomElement(TRANCHES),
    status: randomElement(['pending', 'pending', 'ready', 'executed']),
    scheduledDate: randomDate(new Date(), new Date(Date.now() + 90 * 24 * 60 * 60 * 1000)),
    wireInstructions: stakeholder.bankAccount ? {
      beneficiaryName: stakeholder.name,
      bankName: stakeholder.bankAccount.bankName,
      routingNumber: stakeholder.bankAccount.routingNumber,
      accountNumber: stakeholder.bankAccount.accountNumber,
      reference: `PIVT-${randomId().toUpperCase().slice(0, 8)}`,
    } : undefined,
  };
}

export function generateDocument(
  type: MockDocument['type'],
  index: number,
  entityCount: number
): MockDocument {
  const formats: Record<MockDocument['type'], MockDocument['format'][]> = {
    cap_table: ['xlsx', 'csv'],
    waterfall: ['xlsx'],
    spa: ['pdf'],
    payout_schedule: ['xlsx', 'csv'],
    kyc: ['pdf'],
    wire_instructions: ['xlsx', 'pdf'],
    tax_form: ['pdf'],
  };

  const names: Record<MockDocument['type'], string[]> = {
    cap_table: ['Cap Table', 'Capitalization Table', 'Share Register', 'Equity Schedule'],
    waterfall: ['Waterfall Analysis', 'Distribution Waterfall', 'Payout Waterfall'],
    spa: ['Stock Purchase Agreement', 'SPA', 'Purchase Agreement'],
    payout_schedule: ['Payout Schedule', 'Distribution Schedule', 'Payment Schedule'],
    kyc: ['KYC Documents', 'Identity Verification', 'Compliance Documents'],
    wire_instructions: ['Wire Instructions', 'Bank Details', 'Payment Instructions'],
    tax_form: ['W-9', 'W-8BEN', 'Tax Certificate'],
  };

  const format = randomElement(formats[type]);
  const baseName = randomElement(names[type]);

  return {
    id: `doc-${randomId()}`,
    name: `${baseName} v${randomInt(1, 5)}.${format}`,
    type,
    format,
    size: randomInt(50000, 5000000),
    uploadedAt: randomDate(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), new Date()),
    status: randomElement(['processed', 'processed', 'processed', 'processing', 'error']),
    extractedEntities: entityCount,
    confidence: randomFloat(0.7, 0.99, 2),
  };
}

export function generateDiscrepancy(
  stakeholders: MockStakeholder[],
  documents: MockDocument[],
  type: MockDiscrepancy['type']
): MockDiscrepancy {
  const stakeholder = randomElement(stakeholders);
  const doc1 = randomElement(documents);
  const doc2 = randomElement(documents.filter(d => d.id !== doc1.id));

  const discrepancyData: Record<MockDiscrepancy['type'], {
    severity: MockDiscrepancy['severity'];
    sourceA: { field: string; value: string };
    sourceB: { field: string; value: string };
  }> = {
    name_mismatch: {
      severity: 'high',
      sourceA: { field: 'name', value: stakeholder.name },
      sourceB: { field: 'name', value: generateNameVariations(stakeholder.name)[randomInt(1, 3)] },
    },
    amount_mismatch: {
      severity: 'critical',
      sourceA: { field: 'amount', value: `$${randomInt(100000, 10000000).toLocaleString()}` },
      sourceB: { field: 'amount', value: `$${randomInt(100000, 10000000).toLocaleString()}` },
    },
    bank_inconsistency: {
      severity: 'critical',
      sourceA: { field: 'routing_number', value: stakeholder.bankAccount?.routingNumber || '021000021' },
      sourceB: { field: 'routing_number', value: randomElement(BANKS).routing },
    },
    missing_data: {
      severity: 'medium',
      sourceA: { field: 'tax_id', value: stakeholder.taxId || 'N/A' },
      sourceB: { field: 'tax_id', value: '' },
    },
    duplicate: {
      severity: 'medium',
      sourceA: { field: 'entity', value: stakeholder.name },
      sourceB: { field: 'entity', value: stakeholder.name },
    },
    waterfall_error: {
      severity: 'high',
      sourceA: { field: 'total_percentage', value: '99.5%' },
      sourceB: { field: 'expected', value: '100%' },
    },
  };

  const data = discrepancyData[type];

  return {
    id: `discrepancy-${randomId()}`,
    type,
    severity: data.severity,
    sourceA: { document: doc1.name, ...data.sourceA },
    sourceB: { document: doc2.name, ...data.sourceB },
    status: randomElement(['open', 'open', 'open', 'resolved', 'ignored']),
    detectedAt: randomDate(new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), new Date()),
  };
}

// ============================================================================
// MAIN GENERATOR
// ============================================================================

export function generateMockDeal(config: GeneratorConfig): MockDeal {
  const dealName = randomElement(DEAL_NAMES);
  const dealType = randomElement(['acquisition', 'merger', 'ipo', 'secondary', 'spac'] as const);
  const totalValue = randomInt(10000000, 500000000);

  // Generate stakeholders
  const stakeholders: MockStakeholder[] = [];
  let totalOwnership = 0;

  for (let i = 0; i < config.stakeholderCount; i++) {
    const stakeholder = generateStakeholder(i, config);
    
    // Normalize ownership to sum to ~100%
    if (i === config.stakeholderCount - 1) {
      stakeholder.ownershipPercentage = Math.max(0.01, 100 - totalOwnership);
    } else {
      stakeholder.ownershipPercentage = Math.min(
        stakeholder.ownershipPercentage,
        (100 - totalOwnership) * 0.8
      );
    }
    totalOwnership += stakeholder.ownershipPercentage;
    
    stakeholders.push(stakeholder);
  }

  // Add duplicates if configured
  if (config.duplicateRate > 0) {
    const duplicateCount = Math.floor(config.stakeholderCount * config.duplicateRate);
    for (let i = 0; i < duplicateCount; i++) {
      const original = randomElement(stakeholders);
      const duplicate = { ...original, id: `stakeholder-${randomId()}` };
      // Slightly modify the duplicate
      const variations = generateNameVariations(duplicate.name);
      duplicate.name = randomElement(variations);
      stakeholders.push(duplicate);
    }
  }

  // Generate payments
  const payments: MockPayment[] = stakeholders.map((s, i) => 
    generatePayment(s, totalValue, i)
  );

  // Generate documents
  const documentTypes: MockDocument['type'][] = [
    'cap_table', 'waterfall', 'spa', 'payout_schedule', 'kyc', 'wire_instructions', 'tax_form'
  ];
  const documents: MockDocument[] = [];
  
  for (let i = 0; i < config.documentCount; i++) {
    const type = documentTypes[i % documentTypes.length];
    documents.push(generateDocument(type, i, Math.floor(config.stakeholderCount / 3)));
  }

  // Generate discrepancies
  const discrepancies: MockDiscrepancy[] = [];
  const discrepancyCount = Math.floor(config.stakeholderCount * config.discrepancyRate);
  const discrepancyTypes: MockDiscrepancy['type'][] = [
    'name_mismatch', 'amount_mismatch', 'bank_inconsistency', 'missing_data', 'duplicate', 'waterfall_error'
  ];

  for (let i = 0; i < discrepancyCount; i++) {
    const type = randomElement(discrepancyTypes);
    discrepancies.push(generateDiscrepancy(stakeholders, documents, type));
  }

  return {
    id: `deal-${randomId()}`,
    name: `${dealName} ${dealType.charAt(0).toUpperCase() + dealType.slice(1)}`,
    type: dealType,
    totalValue,
    currency: 'USD',
    status: randomElement(['draft', 'active', 'closing', 'closed']),
    stakeholders,
    payments,
    documents,
    discrepancies,
    createdAt: randomDate(new Date(Date.now() - 90 * 24 * 60 * 60 * 1000), new Date()),
    targetCloseDate: randomDate(new Date(), new Date(Date.now() + 60 * 24 * 60 * 60 * 1000)),
  };
}

// ============================================================================
// BATCH GENERATORS
// ============================================================================

export function generateMockDeals(
  count: number,
  config: Partial<GeneratorConfig> = {}
): MockDeal[] {
  const defaultConfig: GeneratorConfig = {
    stakeholderCount: 25,
    documentCount: 10,
    discrepancyRate: 0.15,
    nameVariationRate: 0.2,
    missingDataRate: 0.1,
    duplicateRate: 0.05,
  };

  const finalConfig = { ...defaultConfig, ...config };
  const deals: MockDeal[] = [];

  for (let i = 0; i < count; i++) {
    deals.push(generateMockDeal(finalConfig));
  }

  return deals;
}

export function generateStressTestData(scale: 'small' | 'medium' | 'large' | 'extreme'): MockDeal {
  const configs: Record<string, GeneratorConfig> = {
    small: {
      stakeholderCount: 10,
      documentCount: 5,
      discrepancyRate: 0.1,
      nameVariationRate: 0.1,
      missingDataRate: 0.05,
      duplicateRate: 0.02,
    },
    medium: {
      stakeholderCount: 50,
      documentCount: 20,
      discrepancyRate: 0.15,
      nameVariationRate: 0.2,
      missingDataRate: 0.1,
      duplicateRate: 0.05,
    },
    large: {
      stakeholderCount: 150,
      documentCount: 50,
      discrepancyRate: 0.2,
      nameVariationRate: 0.25,
      missingDataRate: 0.15,
      duplicateRate: 0.08,
    },
    extreme: {
      stakeholderCount: 500,
      documentCount: 150,
      discrepancyRate: 0.25,
      nameVariationRate: 0.3,
      missingDataRate: 0.2,
      duplicateRate: 0.1,
    },
  };

  return generateMockDeal(configs[scale]);
}

// ============================================================================
// SPREADSHEET DATA GENERATOR
// ============================================================================

export interface SpreadsheetRow {
  [key: string]: string | number | boolean | null;
}

export function generateCapTableSpreadsheet(stakeholders: MockStakeholder[]): SpreadsheetRow[] {
  return stakeholders.map((s, idx) => ({
    'Row': idx + 1,
    'Shareholder Name': s.name,
    'Entity Type': s.type,
    'Tax ID': s.taxId || '',
    'Email': s.email,
    'Phone': s.phone,
    'Ownership %': s.ownershipPercentage,
    'Share Class': randomElement(['Common', 'Preferred A', 'Preferred B', 'Options']),
    'Shares': Math.floor(s.ownershipPercentage * 10000),
    'Vesting': s.vestingSchedule || 'N/A',
    'Address': s.address ? `${s.address.street}, ${s.address.city}, ${s.address.state} ${s.address.zip}` : '',
    'KYC Status': s.kycStatus,
  }));
}

export function generatePayoutScheduleSpreadsheet(
  stakeholders: MockStakeholder[],
  payments: MockPayment[]
): SpreadsheetRow[] {
  return payments.map((p, idx) => {
    const stakeholder = stakeholders.find(s => s.id === p.stakeholderId);
    return {
      'Row': idx + 1,
      'Payee Name': stakeholder?.name || 'Unknown',
      'Payment Type': p.type,
      'Tranche': p.tranche,
      'Gross Amount': p.amount,
      'Withholding': p.amount * 0.22,
      'Net Amount': p.amount * 0.78,
      'Currency': p.currency,
      'Status': p.status,
      'Scheduled Date': p.scheduledDate,
      'Bank Name': p.wireInstructions?.bankName || '',
      'Routing Number': p.wireInstructions?.routingNumber || '',
      'Account Number': p.wireInstructions?.accountNumber || '',
      'Reference': p.wireInstructions?.reference || '',
    };
  });
}

export function generateWireInstructionsSpreadsheet(stakeholders: MockStakeholder[]): SpreadsheetRow[] {
  return stakeholders
    .filter(s => s.bankAccount)
    .map((s, idx) => ({
      'Row': idx + 1,
      'Beneficiary Name': s.name,
      'Bank Name': s.bankAccount!.bankName,
      'Routing Number': s.bankAccount!.routingNumber,
      'Account Number': s.bankAccount!.accountNumber,
      'Account Type': s.bankAccount!.accountType,
      'Address': s.address ? `${s.address.city}, ${s.address.state}` : '',
      'Verified': s.kycStatus === 'verified' ? 'Yes' : 'No',
    }));
}

// ============================================================================
// EXPORT
// ============================================================================

export const MockDataGenerator = {
  generateStakeholder,
  generatePayment,
  generateDocument,
  generateDiscrepancy,
  generateMockDeal,
  generateMockDeals,
  generateStressTestData,
  generateNameVariations,
  generateCapTableSpreadsheet,
  generatePayoutScheduleSpreadsheet,
  generateWireInstructionsSpreadsheet,
};

export default MockDataGenerator;
