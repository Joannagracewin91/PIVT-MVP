/**
 * Enterprise Mock Factories
 * 
 * Type-safe mock data generation for:
 * - Deals
 * - Stakeholders
 * - Waterfall structures
 * - Documents
 * - Users
 */

// ============================================================================
// TYPES
// ============================================================================

export interface MockDeal {
  id: string;
  name: string;
  status: 'draft' | 'active' | 'closing' | 'closed' | 'archived';
  type: 'acquisition' | 'merger' | 'recapitalization' | 'exit';
  totalConsideration: number;
  currency: string;
  closingDate: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  organizationId: string;
  metadata: Record<string, unknown>;
}

export interface MockStakeholder {
  id: string;
  dealId: string;
  name: string;
  type: 'individual' | 'entity' | 'trust' | 'fund';
  email: string;
  phone?: string;
  taxId?: string;
  ownershipPercentage: number;
  shareClass: string;
  sharesOwned: number;
  vestingStatus: 'fully_vested' | 'partially_vested' | 'unvested';
  kycStatus: 'pending' | 'in_progress' | 'verified' | 'failed';
  bankAccountStatus: 'not_added' | 'pending' | 'verified';
  createdAt: string;
  updatedAt: string;
}

export interface MockWaterfall {
  id: string;
  dealId: string;
  name: string;
  version: number;
  status: 'draft' | 'active' | 'archived';
  tiers: MockWaterfallTier[];
  totalProceeds: number;
  createdAt: string;
  updatedAt: string;
}

export interface MockWaterfallTier {
  id: string;
  order: number;
  name: string;
  type: 'liquidation_preference' | 'participation' | 'common' | 'carve_out';
  amount?: number;
  percentage?: number;
  cap?: number;
  participatingClasses: string[];
}

export interface MockDocument {
  id: string;
  dealId: string;
  name: string;
  type: 'cap_table' | 'agreement' | 'amendment' | 'certificate' | 'other';
  status: 'uploading' | 'processing' | 'processed' | 'failed';
  mimeType: string;
  size: number;
  url: string;
  extractedData?: Record<string, unknown>;
  createdAt: string;
  uploadedBy: string;
}

export interface MockUser {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'manager' | 'analyst' | 'viewer';
  organizationId: string;
  status: 'active' | 'inactive' | 'pending';
  lastLoginAt?: string;
  createdAt: string;
}

export interface MockPayment {
  id: string;
  dealId: string;
  stakeholderId: string;
  amount: number;
  currency: string;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';
  method: 'wire' | 'ach' | 'check';
  scheduledDate?: string;
  processedDate?: string;
  reference?: string;
  createdAt: string;
}

// ============================================================================
// FACTORY OPTIONS
// ============================================================================

export interface FactoryOptions<T> {
  overrides?: Partial<T>;
  traits?: string[];
  sequence?: number;
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

let sequenceCounter = 0;

function nextSequence(): number {
  return ++sequenceCounter;
}

function resetSequence(): void {
  sequenceCounter = 0;
}

function generateId(prefix: string = ''): string {
  return `${prefix}${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
}

function randomElement<T>(array: T[]): T {
  return array[Math.floor(Math.random() * array.length)];
}

function randomNumber(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomDecimal(min: number, max: number, decimals: number = 2): number {
  const value = Math.random() * (max - min) + min;
  return Number(value.toFixed(decimals));
}

function randomDate(start: Date, end: Date): Date {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
}

function formatDate(date: Date): string {
  return date.toISOString();
}

// ============================================================================
// DEAL FACTORY
// ============================================================================

const DEAL_NAMES = [
  'Project Alpha', 'Project Beta', 'Project Gamma', 'Project Delta',
  'Sunrise Acquisition', 'Moonlight Merger', 'Starlight Exit',
  'Phoenix Recap', 'Thunder Deal', 'Lightning Close',
];

const COMPANY_SUFFIXES = ['Inc.', 'LLC', 'Corp.', 'Holdings', 'Partners', 'Capital'];

export function createMockDeal(options: FactoryOptions<MockDeal> = {}): MockDeal {
  const seq = options.sequence ?? nextSequence();
  const now = new Date();
  
  const baseDeal: MockDeal = {
    id: generateId('deal_'),
    name: `${randomElement(DEAL_NAMES)} ${seq}`,
    status: 'active',
    type: randomElement(['acquisition', 'merger', 'recapitalization', 'exit']),
    totalConsideration: randomNumber(10000000, 500000000),
    currency: 'USD',
    closingDate: null,
    createdAt: formatDate(randomDate(new Date(now.getFullYear() - 1, 0, 1), now)),
    updatedAt: formatDate(now),
    createdBy: generateId('user_'),
    organizationId: generateId('org_'),
    metadata: {},
  };

  // Apply traits
  if (options.traits?.includes('closed')) {
    baseDeal.status = 'closed';
    baseDeal.closingDate = formatDate(randomDate(new Date(baseDeal.createdAt), now));
  }

  if (options.traits?.includes('large')) {
    baseDeal.totalConsideration = randomNumber(500000000, 5000000000);
  }

  if (options.traits?.includes('small')) {
    baseDeal.totalConsideration = randomNumber(1000000, 10000000);
  }

  return { ...baseDeal, ...options.overrides };
}

export function createMockDeals(count: number, options: FactoryOptions<MockDeal> = {}): MockDeal[] {
  return Array.from({ length: count }, (_, i) => 
    createMockDeal({ ...options, sequence: i + 1 })
  );
}

// ============================================================================
// STAKEHOLDER FACTORY
// ============================================================================

const FIRST_NAMES = [
  'James', 'Mary', 'John', 'Patricia', 'Robert', 'Jennifer', 'Michael', 'Linda',
  'William', 'Elizabeth', 'David', 'Barbara', 'Richard', 'Susan', 'Joseph', 'Jessica',
];

const LAST_NAMES = [
  'Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis',
  'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson', 'Thomas',
];

const ENTITY_NAMES = [
  'Venture Partners', 'Growth Capital', 'Strategic Investments', 'Family Office',
  'Pension Fund', 'Endowment Trust', 'Sovereign Fund', 'Private Equity',
];

const SHARE_CLASSES = ['Common', 'Series A', 'Series B', 'Series C', 'Series D', 'Preferred'];

export function createMockStakeholder(
  dealId: string,
  options: FactoryOptions<MockStakeholder> = {}
): MockStakeholder {
  const seq = options.sequence ?? nextSequence();
  const type = randomElement(['individual', 'entity', 'trust', 'fund'] as const);
  const now = new Date();
  
  let name: string;
  if (type === 'individual') {
    name = `${randomElement(FIRST_NAMES)} ${randomElement(LAST_NAMES)}`;
  } else {
    name = `${randomElement(ENTITY_NAMES)} ${randomElement(COMPANY_SUFFIXES)}`;
  }

  const baseStakeholder: MockStakeholder = {
    id: generateId('stakeholder_'),
    dealId,
    name,
    type,
    email: `stakeholder${seq}@example.com`,
    phone: `+1${randomNumber(200, 999)}${randomNumber(100, 999)}${randomNumber(1000, 9999)}`,
    taxId: type === 'individual' ? `***-**-${randomNumber(1000, 9999)}` : `**-${randomNumber(1000000, 9999999)}`,
    ownershipPercentage: randomDecimal(0.1, 25, 4),
    shareClass: randomElement(SHARE_CLASSES),
    sharesOwned: randomNumber(1000, 1000000),
    vestingStatus: randomElement(['fully_vested', 'partially_vested', 'unvested']),
    kycStatus: randomElement(['pending', 'in_progress', 'verified', 'failed']),
    bankAccountStatus: randomElement(['not_added', 'pending', 'verified']),
    createdAt: formatDate(randomDate(new Date(now.getFullYear() - 1, 0, 1), now)),
    updatedAt: formatDate(now),
  };

  // Apply traits
  if (options.traits?.includes('verified')) {
    baseStakeholder.kycStatus = 'verified';
    baseStakeholder.bankAccountStatus = 'verified';
  }

  if (options.traits?.includes('major')) {
    baseStakeholder.ownershipPercentage = randomDecimal(10, 50, 4);
    baseStakeholder.sharesOwned = randomNumber(500000, 5000000);
  }

  if (options.traits?.includes('minor')) {
    baseStakeholder.ownershipPercentage = randomDecimal(0.01, 1, 4);
    baseStakeholder.sharesOwned = randomNumber(100, 10000);
  }

  return { ...baseStakeholder, ...options.overrides };
}

export function createMockStakeholders(
  dealId: string,
  count: number,
  options: FactoryOptions<MockStakeholder> = {}
): MockStakeholder[] {
  const stakeholders = Array.from({ length: count }, (_, i) =>
    createMockStakeholder(dealId, { ...options, sequence: i + 1 })
  );

  // Normalize ownership percentages to sum to 100%
  const totalOwnership = stakeholders.reduce((sum, s) => sum + s.ownershipPercentage, 0);
  stakeholders.forEach(s => {
    s.ownershipPercentage = Number(((s.ownershipPercentage / totalOwnership) * 100).toFixed(4));
  });

  return stakeholders;
}

// ============================================================================
// WATERFALL FACTORY
// ============================================================================

export function createMockWaterfall(
  dealId: string,
  options: FactoryOptions<MockWaterfall> = {}
): MockWaterfall {
  const now = new Date();
  
  const baseWaterfall: MockWaterfall = {
    id: generateId('waterfall_'),
    dealId,
    name: 'Standard Waterfall',
    version: 1,
    status: 'active',
    tiers: createDefaultWaterfallTiers(),
    totalProceeds: randomNumber(10000000, 500000000),
    createdAt: formatDate(randomDate(new Date(now.getFullYear() - 1, 0, 1), now)),
    updatedAt: formatDate(now),
  };

  if (options.traits?.includes('complex')) {
    baseWaterfall.tiers = createComplexWaterfallTiers();
    baseWaterfall.name = 'Complex Waterfall';
  }

  if (options.traits?.includes('simple')) {
    baseWaterfall.tiers = createSimpleWaterfallTiers();
    baseWaterfall.name = 'Simple Waterfall';
  }

  return { ...baseWaterfall, ...options.overrides };
}

function createDefaultWaterfallTiers(): MockWaterfallTier[] {
  return [
    {
      id: generateId('tier_'),
      order: 1,
      name: 'Series C Liquidation Preference',
      type: 'liquidation_preference',
      amount: 50000000,
      participatingClasses: ['Series C'],
    },
    {
      id: generateId('tier_'),
      order: 2,
      name: 'Series B Liquidation Preference',
      type: 'liquidation_preference',
      amount: 30000000,
      participatingClasses: ['Series B'],
    },
    {
      id: generateId('tier_'),
      order: 3,
      name: 'Series A Liquidation Preference',
      type: 'liquidation_preference',
      amount: 15000000,
      participatingClasses: ['Series A'],
    },
    {
      id: generateId('tier_'),
      order: 4,
      name: 'Participation',
      type: 'participation',
      percentage: 100,
      participatingClasses: ['Series A', 'Series B', 'Series C'],
    },
    {
      id: generateId('tier_'),
      order: 5,
      name: 'Common Distribution',
      type: 'common',
      percentage: 100,
      participatingClasses: ['Common'],
    },
  ];
}

function createComplexWaterfallTiers(): MockWaterfallTier[] {
  return [
    {
      id: generateId('tier_'),
      order: 1,
      name: 'Management Carve-Out',
      type: 'carve_out',
      percentage: 5,
      cap: 10000000,
      participatingClasses: ['Management'],
    },
    ...createDefaultWaterfallTiers().map((tier, i) => ({
      ...tier,
      id: generateId('tier_'),
      order: i + 2,
    })),
  ];
}

function createSimpleWaterfallTiers(): MockWaterfallTier[] {
  return [
    {
      id: generateId('tier_'),
      order: 1,
      name: 'Preferred Liquidation',
      type: 'liquidation_preference',
      amount: 20000000,
      participatingClasses: ['Preferred'],
    },
    {
      id: generateId('tier_'),
      order: 2,
      name: 'Pro-Rata Distribution',
      type: 'common',
      percentage: 100,
      participatingClasses: ['Common', 'Preferred'],
    },
  ];
}

// ============================================================================
// DOCUMENT FACTORY
// ============================================================================

const DOCUMENT_NAMES = [
  'Cap Table', 'Stock Purchase Agreement', 'Merger Agreement',
  'Certificate of Incorporation', 'Board Resolution', 'Consent',
  'Option Agreement', 'Warrant Agreement', 'Investor Rights Agreement',
];

export function createMockDocument(
  dealId: string,
  options: FactoryOptions<MockDocument> = {}
): MockDocument {
  const seq = options.sequence ?? nextSequence();
  const now = new Date();
  const type = randomElement(['cap_table', 'agreement', 'amendment', 'certificate', 'other'] as const);
  
  const baseDocument: MockDocument = {
    id: generateId('doc_'),
    dealId,
    name: `${randomElement(DOCUMENT_NAMES)} ${seq}.pdf`,
    type,
    status: 'processed',
    mimeType: 'application/pdf',
    size: randomNumber(100000, 10000000),
    url: `https://storage.example.com/documents/${generateId()}`,
    extractedData: type === 'cap_table' ? { stakeholderCount: randomNumber(10, 100) } : undefined,
    createdAt: formatDate(randomDate(new Date(now.getFullYear() - 1, 0, 1), now)),
    uploadedBy: generateId('user_'),
  };

  if (options.traits?.includes('processing')) {
    baseDocument.status = 'processing';
    baseDocument.extractedData = undefined;
  }

  if (options.traits?.includes('failed')) {
    baseDocument.status = 'failed';
    baseDocument.extractedData = undefined;
  }

  return { ...baseDocument, ...options.overrides };
}

// ============================================================================
// USER FACTORY
// ============================================================================

export function createMockUser(options: FactoryOptions<MockUser> = {}): MockUser {
  const seq = options.sequence ?? nextSequence();
  const now = new Date();
  const firstName = randomElement(FIRST_NAMES);
  const lastName = randomElement(LAST_NAMES);
  
  const baseUser: MockUser = {
    id: generateId('user_'),
    email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}${seq}@example.com`,
    name: `${firstName} ${lastName}`,
    role: randomElement(['admin', 'manager', 'analyst', 'viewer']),
    organizationId: generateId('org_'),
    status: 'active',
    lastLoginAt: formatDate(randomDate(new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000), now)),
    createdAt: formatDate(randomDate(new Date(now.getFullYear() - 2, 0, 1), now)),
  };

  if (options.traits?.includes('admin')) {
    baseUser.role = 'admin';
  }

  if (options.traits?.includes('inactive')) {
    baseUser.status = 'inactive';
    baseUser.lastLoginAt = undefined;
  }

  return { ...baseUser, ...options.overrides };
}

// ============================================================================
// PAYMENT FACTORY
// ============================================================================

export function createMockPayment(
  dealId: string,
  stakeholderId: string,
  options: FactoryOptions<MockPayment> = {}
): MockPayment {
  const now = new Date();
  
  const basePayment: MockPayment = {
    id: generateId('payment_'),
    dealId,
    stakeholderId,
    amount: randomNumber(10000, 10000000),
    currency: 'USD',
    status: 'pending',
    method: randomElement(['wire', 'ach', 'check']),
    scheduledDate: formatDate(randomDate(now, new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000))),
    createdAt: formatDate(now),
  };

  if (options.traits?.includes('completed')) {
    basePayment.status = 'completed';
    basePayment.processedDate = formatDate(now);
    basePayment.reference = `REF-${randomNumber(100000, 999999)}`;
  }

  if (options.traits?.includes('failed')) {
    basePayment.status = 'failed';
  }

  return { ...basePayment, ...options.overrides };
}

// ============================================================================
// COMPLETE DEAL SCENARIO
// ============================================================================

export interface MockDealScenario {
  deal: MockDeal;
  stakeholders: MockStakeholder[];
  waterfall: MockWaterfall;
  documents: MockDocument[];
  payments: MockPayment[];
}

export function createMockDealScenario(options: {
  stakeholderCount?: number;
  documentCount?: number;
  dealTraits?: string[];
  stakeholderTraits?: string[];
} = {}): MockDealScenario {
  const {
    stakeholderCount = 50,
    documentCount = 5,
    dealTraits = [],
    stakeholderTraits = [],
  } = options;

  const deal = createMockDeal({ traits: dealTraits });
  const stakeholders = createMockStakeholders(deal.id, stakeholderCount, { traits: stakeholderTraits });
  const waterfall = createMockWaterfall(deal.id);
  const documents = Array.from({ length: documentCount }, (_, i) =>
    createMockDocument(deal.id, { sequence: i + 1 })
  );
  const payments = stakeholders.slice(0, Math.min(10, stakeholders.length)).map(s =>
    createMockPayment(deal.id, s.id)
  );

  return { deal, stakeholders, waterfall, documents, payments };
}

// ============================================================================
// EXPORTS
// ============================================================================

export const factories = {
  deal: createMockDeal,
  deals: createMockDeals,
  stakeholder: createMockStakeholder,
  stakeholders: createMockStakeholders,
  waterfall: createMockWaterfall,
  document: createMockDocument,
  user: createMockUser,
  payment: createMockPayment,
  scenario: createMockDealScenario,
  reset: resetSequence,
};
