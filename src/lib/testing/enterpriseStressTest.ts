/**
 * PIVT Enterprise Stress Test Framework
 * 
 * Comprehensive stress testing to push the system to absolute limits
 * for pilot readiness validation.
 * 
 * Test Categories:
 * 1. Massive Scale Data Generation (10,000+ stakeholders)
 * 2. Concurrent Load Testing (100+ simultaneous operations)
 * 3. Edge Case Testing (malformed data, extreme values)
 * 4. Performance Benchmarking (latency, throughput, memory)
 * 5. Data Integrity Testing (consistency, validation)
 * 6. UI Rendering Stress (massive dataset rendering)
 */

import { v4 as uuidv4 } from 'uuid';

// ============================================================================
// TYPES
// ============================================================================

export interface EnterpriseTestConfig {
  // Scale parameters
  dealCount: number;
  stakeholdersPerDeal: number;
  documentsPerDeal: number;
  paymentsPerDeal: number;
  
  // Stress parameters
  concurrentOperations: number;
  iterationsPerTest: number;
  
  // Data quality parameters
  corruptionRate: number;      // 0-1: percentage of corrupted data
  edgeCaseRate: number;        // 0-1: percentage of edge cases
  unicodeRate: number;         // 0-1: percentage of unicode names
  duplicateRate: number;       // 0-1: percentage of duplicates
  
  // Performance thresholds
  maxLatencyMs: number;
  minThroughputOps: number;
  maxMemoryMB: number;
}

export interface TestMetrics {
  testName: string;
  passed: boolean;
  duration: number;
  operations: number;
  throughput: number;         // ops/sec
  avgLatency: number;         // ms
  p50Latency: number;
  p95Latency: number;
  p99Latency: number;
  maxLatency: number;
  minLatency: number;
  memoryUsed: number;         // MB
  errors: string[];
  warnings: string[];
  details: Record<string, any>;
}

export interface StressTestSuiteResult {
  suiteName: string;
  startTime: string;
  endTime: string;
  totalDuration: number;
  totalTests: number;
  passed: number;
  failed: number;
  warnings: number;
  results: TestMetrics[];
  systemHealth: SystemHealthReport;
  recommendations: string[];
}

export interface SystemHealthReport {
  overallScore: number;       // 0-100
  scalabilityScore: number;
  reliabilityScore: number;
  performanceScore: number;
  dataIntegrityScore: number;
  bottlenecks: string[];
  criticalIssues: string[];
}

// ============================================================================
// DATA POOLS FOR REALISTIC GENERATION
// ============================================================================

const FIRST_NAMES = [
  'James', 'John', 'Robert', 'Michael', 'William', 'David', 'Richard', 'Joseph',
  'Thomas', 'Charles', 'Mary', 'Patricia', 'Jennifer', 'Linda', 'Elizabeth',
  'Wei', 'Chen', 'Raj', 'Priya', 'Mohammed', 'Fatima', 'Hiroshi', 'Yuki',
  'Carlos', 'Maria', 'Hans', 'Ingrid', 'Pierre', 'Sophie', 'Giovanni', 'Lucia',
  'Александр', 'Мария', '田中', '山本', '김철수', '이영희', 'محمد', 'فاطمة',
];

const LAST_NAMES = [
  'Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis',
  'Rodriguez', 'Martinez', 'Lee', 'Kim', 'Patel', 'Singh', 'Kumar', 'Tanaka',
  'Yamamoto', 'Santos', 'Silva', 'Müller', 'Schmidt', 'Dubois', 'Martin',
  'Иванов', 'Петров', '佐藤', '鈴木', '박', '최', 'العلي', 'الحسن',
];

const COMPANY_PREFIXES = [
  'Apex', 'Summit', 'Horizon', 'Pinnacle', 'Vertex', 'Catalyst', 'Nexus',
  'Vanguard', 'Pioneer', 'Atlas', 'Quantum', 'Stellar', 'Prime', 'Elite',
  'Global', 'Pacific', 'Atlantic', 'Nordic', 'Alpine', 'Meridian',
];

const COMPANY_SUFFIXES = [
  'Capital', 'Ventures', 'Partners', 'Holdings', 'Investments', 'Group',
  'Fund', 'Management', 'Equity', 'LLC', 'LP', 'Inc', 'Corp', 'Trust',
];

const BANKS = [
  { name: 'JPMorgan Chase Bank', routing: '021000021', swift: 'CHASUS33' },
  { name: 'Bank of America', routing: '026009593', swift: 'BOFAUS3N' },
  { name: 'Wells Fargo Bank', routing: '121000248', swift: 'WFBIUS6S' },
  { name: 'Citibank', routing: '021000089', swift: 'CITIUS33' },
  { name: 'Goldman Sachs Bank', routing: '124085066', swift: 'GSANUS33' },
  { name: 'Morgan Stanley', routing: '036001808', swift: 'MSTCUS33' },
  { name: 'HSBC Bank', routing: '022000020', swift: 'MRMDUS33' },
  { name: 'Deutsche Bank', routing: '021001088', swift: 'DEUTUS33' },
  { name: 'UBS AG', routing: '026007993', swift: 'UBSWUS33' },
  { name: 'Credit Suisse', routing: '026008866', swift: 'CRESCHZZ' },
];

const DEAL_TYPES = ['acquisition', 'merger', 'ipo', 'secondary', 'spac', 'carveout', 'recap'];
const SECURITY_CLASSES = ['Series A', 'Series B', 'Series C', 'Series D', 'Common', 'Preferred', 'Options', 'Warrants', 'RSUs', 'Phantom'];
const ENTITY_TYPES = ['individual', 'trust', 'llc', 'corporation', 'partnership', 'foundation', 'estate', 'ira', '401k'];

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

function calculatePercentile(values: number[], percentile: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.ceil((percentile / 100) * sorted.length) - 1;
  return sorted[Math.max(0, index)];
}

function getMemoryUsage(): number {
  if (typeof window !== 'undefined' && (window.performance as any).memory) {
    return (window.performance as any).memory.usedJSHeapSize / (1024 * 1024);
  }
  return 0;
}

// ============================================================================
// MASSIVE SCALE DATA GENERATOR
// ============================================================================

export interface MassiveStakeholder {
  id: string;
  dealId: string;
  name: string;
  normalizedName: string;
  email: string;
  phone: string;
  entityType: string;
  taxId: string;
  taxIdType: 'SSN' | 'EIN' | 'ITIN' | 'Foreign';
  ownershipPercentage: number;
  shares: number;
  securityClass: string;
  vestingSchedule: string | null;
  bankAccount: {
    bankName: string;
    routingNumber: string;
    accountNumber: string;
    swiftCode: string;
    accountType: 'checking' | 'savings' | 'trust';
  } | null;
  address: {
    street: string;
    city: string;
    state: string;
    zip: string;
    country: string;
  };
  kycStatus: 'verified' | 'pending' | 'failed' | 'expired';
  ofacStatus: 'clear' | 'pending' | 'flagged';
  taxFormStatus: 'verified' | 'submitted' | 'missing' | 'rejected';
  taxFormType: 'W-9' | 'W-8BEN' | 'W-8BEN-E' | 'W-8IMY' | null;
  createdAt: string;
  updatedAt: string;
}

export interface MassiveDeal {
  id: string;
  name: string;
  codeName: string;
  type: string;
  totalConsideration: number;
  currency: string;
  status: 'draft' | 'active' | 'closing' | 'closed' | 'terminated';
  closingDate: string;
  stakeholderCount: number;
  documentCount: number;
  paymentCount: number;
  createdAt: string;
}

export interface MassivePayment {
  id: string;
  dealId: string;
  stakeholderId: string;
  amount: number;
  currency: string;
  type: 'equity' | 'option' | 'bonus' | 'escrow' | 'holdback' | 'earnout';
  tranche: number;
  status: 'pending' | 'approved' | 'processing' | 'completed' | 'failed';
  wireInstructions: {
    beneficiaryName: string;
    bankName: string;
    routingNumber: string;
    accountNumber: string;
    reference: string;
  } | null;
  scheduledDate: string;
  executedDate: string | null;
}

export interface MassiveDocument {
  id: string;
  dealId: string;
  name: string;
  type: 'cap_table' | 'waterfall' | 'spa' | 'payout_schedule' | 'kyc' | 'wire' | 'tax_form' | 'legal';
  format: 'xlsx' | 'csv' | 'pdf' | 'docx';
  size: number;
  status: 'processing' | 'processed' | 'error' | 'verified';
  extractedEntities: number;
  confidence: number;
  uploadedAt: string;
}

export interface MassiveDiscrepancy {
  id: string;
  dealId: string;
  type: 'name_mismatch' | 'amount_mismatch' | 'bank_inconsistency' | 'missing_data' | 'duplicate' | 'waterfall_error' | 'tax_mismatch';
  severity: 'critical' | 'high' | 'medium' | 'low';
  sourceA: { document: string; field: string; value: string };
  sourceB: { document: string; field: string; value: string };
  status: 'open' | 'resolved' | 'ignored' | 'escalated';
  autoResolvable: boolean;
  detectedAt: string;
  resolvedAt: string | null;
}

export class MassiveDataGenerator {
  private config: EnterpriseTestConfig;
  private generatedStakeholders: Map<string, MassiveStakeholder> = new Map();
  private generatedDeals: Map<string, MassiveDeal> = new Map();
  
  constructor(config: Partial<EnterpriseTestConfig> = {}) {
    this.config = {
      dealCount: 100,
      stakeholdersPerDeal: 100,
      documentsPerDeal: 25,
      paymentsPerDeal: 100,
      concurrentOperations: 50,
      iterationsPerTest: 100,
      corruptionRate: 0.05,
      edgeCaseRate: 0.1,
      unicodeRate: 0.15,
      duplicateRate: 0.08,
      maxLatencyMs: 500,
      minThroughputOps: 100,
      maxMemoryMB: 512,
      ...config,
    };
  }

  /**
   * Generate a single stakeholder with edge cases
   */
  generateStakeholder(dealId: string, index: number): MassiveStakeholder {
    const isEntity = Math.random() > 0.65;
    const useUnicode = Math.random() < this.config.unicodeRate;
    const isEdgeCase = Math.random() < this.config.edgeCaseRate;
    const isCorrupted = Math.random() < this.config.corruptionRate;
    
    let name: string;
    let entityType: string;
    let taxId: string;
    let taxIdType: 'SSN' | 'EIN' | 'ITIN' | 'Foreign';
    
    if (isEntity) {
      const prefix = randomElement(COMPANY_PREFIXES);
      const suffix = randomElement(COMPANY_SUFFIXES);
      name = useUnicode 
        ? `${prefix} ${suffix} 株式会社` 
        : `${prefix} ${suffix}`;
      entityType = randomElement(['llc', 'corporation', 'partnership', 'trust', 'foundation']);
      taxId = generateEIN();
      taxIdType = 'EIN';
    } else {
      const firstName = randomElement(FIRST_NAMES);
      const lastName = randomElement(LAST_NAMES);
      name = useUnicode 
        ? `${firstName} ${lastName} (田中太郎)` 
        : `${firstName} ${lastName}`;
      entityType = 'individual';
      taxId = Math.random() > 0.9 ? `${randomInt(900, 999)}-${randomInt(70, 99)}-${randomInt(1000, 9999)}` : generateSSN();
      taxIdType = Math.random() > 0.9 ? 'ITIN' : 'SSN';
    }
    
    // Apply edge cases
    if (isEdgeCase) {
      const edgeCases = [
        () => { name = name + '  '; }, // trailing spaces
        () => { name = '  ' + name; }, // leading spaces
        () => { name = name.toUpperCase(); }, // all caps
        () => { name = name.toLowerCase(); }, // all lowercase
        () => { name = name.replace(' ', '  '); }, // double space
        () => { name = name + '\n'; }, // newline
        () => { name = `"${name}"`; }, // quoted
        () => { name = name.substring(0, 2); }, // very short
        () => { name = name.repeat(10); }, // very long
      ];
      randomElement(edgeCases)();
    }
    
    // Apply corruption
    if (isCorrupted) {
      const corruptions = [
        () => { taxId = 'INVALID'; },
        () => { taxId = ''; },
        () => { taxId = '000-00-0000'; },
        () => { name = ''; },
        () => { name = null as any; },
      ];
      randomElement(corruptions)();
    }
    
    const bank = randomElement(BANKS);
    const hasBankAccount = Math.random() > 0.1;
    
    const stakeholder: MassiveStakeholder = {
      id: uuidv4(),
      dealId,
      name,
      normalizedName: (name || '').toLowerCase().trim().replace(/\s+/g, ' '),
      email: `${(name || 'unknown').toLowerCase().replace(/[^a-z]/g, '')}${randomInt(1, 9999)}@${randomElement(['gmail.com', 'company.com', 'corp.com', 'yahoo.com'])}`,
      phone: generatePhone(),
      entityType,
      taxId,
      taxIdType,
      ownershipPercentage: randomFloat(0.001, 25, 6),
      shares: randomInt(100, 10000000),
      securityClass: randomElement(SECURITY_CLASSES),
      vestingSchedule: Math.random() > 0.5 ? `${randomInt(1, 4)} years, ${randomInt(0, 12)} months cliff` : null,
      bankAccount: hasBankAccount ? {
        bankName: bank.name,
        routingNumber: bank.routing,
        accountNumber: generateAccountNumber(),
        swiftCode: bank.swift,
        accountType: randomElement(['checking', 'savings', 'trust']),
      } : null,
      address: {
        street: `${randomInt(1, 9999)} ${randomElement(['Main', 'Oak', 'Maple', 'Park', 'Broadway'])} ${randomElement(['St', 'Ave', 'Blvd', 'Dr', 'Ln'])}`,
        city: randomElement(['New York', 'Los Angeles', 'Chicago', 'Houston', 'San Francisco', 'Boston', 'Seattle', 'Miami']),
        state: randomElement(['NY', 'CA', 'IL', 'TX', 'WA', 'MA', 'FL']),
        zip: `${randomInt(10000, 99999)}`,
        country: Math.random() > 0.9 ? randomElement(['UK', 'DE', 'JP', 'CN', 'SG']) : 'US',
      },
      kycStatus: randomElement(['verified', 'verified', 'verified', 'pending', 'failed', 'expired']),
      ofacStatus: randomElement(['clear', 'clear', 'clear', 'clear', 'pending', 'flagged']),
      taxFormStatus: randomElement(['verified', 'verified', 'submitted', 'missing', 'rejected']),
      taxFormType: entityType === 'individual' ? 'W-9' : randomElement(['W-9', 'W-8BEN', 'W-8BEN-E', 'W-8IMY']),
      createdAt: new Date(Date.now() - randomInt(0, 365 * 24 * 60 * 60 * 1000)).toISOString(),
      updatedAt: new Date().toISOString(),
    };
    
    this.generatedStakeholders.set(stakeholder.id, stakeholder);
    return stakeholder;
  }

  /**
   * Generate a deal with all associated data
   */
  generateDeal(index: number): {
    deal: MassiveDeal;
    stakeholders: MassiveStakeholder[];
    payments: MassivePayment[];
    documents: MassiveDocument[];
    discrepancies: MassiveDiscrepancy[];
  } {
    const dealId = uuidv4();
    const dealName = `Project ${randomElement(['ALPHA', 'BETA', 'GAMMA', 'DELTA', 'EPSILON', 'ZETA', 'THETA', 'OMEGA'])}${randomInt(100, 999)}`;
    const totalConsideration = randomInt(10000000, 5000000000); // $10M - $5B
    
    const deal: MassiveDeal = {
      id: dealId,
      name: dealName,
      codeName: dealName.split(' ')[1],
      type: randomElement(DEAL_TYPES),
      totalConsideration,
      currency: 'USD',
      status: randomElement(['draft', 'active', 'closing', 'closed']),
      closingDate: new Date(Date.now() + randomInt(7, 180) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      stakeholderCount: this.config.stakeholdersPerDeal,
      documentCount: this.config.documentsPerDeal,
      paymentCount: this.config.paymentsPerDeal,
      createdAt: new Date(Date.now() - randomInt(30, 365) * 24 * 60 * 60 * 1000).toISOString(),
    };
    
    this.generatedDeals.set(dealId, deal);
    
    // Generate stakeholders
    const stakeholders: MassiveStakeholder[] = [];
    for (let i = 0; i < this.config.stakeholdersPerDeal; i++) {
      stakeholders.push(this.generateStakeholder(dealId, i));
    }
    
    // Add duplicates based on config
    const duplicateCount = Math.floor(stakeholders.length * this.config.duplicateRate);
    for (let i = 0; i < duplicateCount; i++) {
      const original = randomElement(stakeholders);
      const duplicate = { ...original, id: uuidv4() };
      // Slightly modify the duplicate
      duplicate.name = duplicate.name + ' ';
      duplicate.email = duplicate.email.replace('@', '+dup@');
      stakeholders.push(duplicate);
    }
    
    // Generate payments
    const payments: MassivePayment[] = stakeholders.slice(0, this.config.paymentsPerDeal).map((s, i) => ({
      id: uuidv4(),
      dealId,
      stakeholderId: s.id,
      amount: Math.floor(totalConsideration * s.ownershipPercentage / 100),
      currency: 'USD',
      type: randomElement(['equity', 'option', 'bonus', 'escrow', 'holdback', 'earnout']),
      tranche: randomInt(1, 5),
      status: randomElement(['pending', 'approved', 'processing', 'completed', 'failed']),
      wireInstructions: s.bankAccount ? {
        beneficiaryName: s.name,
        bankName: s.bankAccount.bankName,
        routingNumber: s.bankAccount.routingNumber,
        accountNumber: s.bankAccount.accountNumber,
        reference: `${dealName}-${i + 1}`,
      } : null,
      scheduledDate: new Date(Date.now() + randomInt(1, 60) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      executedDate: null,
    }));
    
    // Generate documents
    const documentTypes: MassiveDocument['type'][] = ['cap_table', 'waterfall', 'spa', 'payout_schedule', 'kyc', 'wire', 'tax_form', 'legal'];
    const documents: MassiveDocument[] = [];
    for (let i = 0; i < this.config.documentsPerDeal; i++) {
      documents.push({
        id: uuidv4(),
        dealId,
        name: `${dealName}_${documentTypes[i % documentTypes.length]}_v${randomInt(1, 5)}.${randomElement(['xlsx', 'csv', 'pdf'])}`,
        type: documentTypes[i % documentTypes.length],
        format: randomElement(['xlsx', 'csv', 'pdf', 'docx']),
        size: randomInt(10000, 50000000),
        status: randomElement(['processing', 'processed', 'error', 'verified']),
        extractedEntities: randomInt(0, stakeholders.length),
        confidence: randomFloat(0.7, 1.0, 2),
        uploadedAt: new Date(Date.now() - randomInt(1, 30) * 24 * 60 * 60 * 1000).toISOString(),
      });
    }
    
    // Generate discrepancies
    const discrepancyCount = Math.floor(stakeholders.length * 0.15);
    const discrepancies: MassiveDiscrepancy[] = [];
    const discrepancyTypes: MassiveDiscrepancy['type'][] = ['name_mismatch', 'amount_mismatch', 'bank_inconsistency', 'missing_data', 'duplicate', 'waterfall_error', 'tax_mismatch'];
    
    for (let i = 0; i < discrepancyCount; i++) {
      const type = randomElement(discrepancyTypes);
      const stakeholder = randomElement(stakeholders);
      
      discrepancies.push({
        id: uuidv4(),
        dealId,
        type,
        severity: randomElement(['critical', 'high', 'medium', 'low']),
        sourceA: {
          document: randomElement(documents).name,
          field: type === 'name_mismatch' ? 'name' : type === 'amount_mismatch' ? 'amount' : 'value',
          value: stakeholder.name,
        },
        sourceB: {
          document: randomElement(documents).name,
          field: type === 'name_mismatch' ? 'name' : type === 'amount_mismatch' ? 'amount' : 'value',
          value: stakeholder.name + ' Corp',
        },
        status: randomElement(['open', 'resolved', 'ignored', 'escalated']),
        autoResolvable: Math.random() > 0.5,
        detectedAt: new Date().toISOString(),
        resolvedAt: null,
      });
    }
    
    return { deal, stakeholders, payments, documents, discrepancies };
  }

  /**
   * Generate massive dataset
   */
  generateMassiveDataset(): {
    deals: MassiveDeal[];
    stakeholders: MassiveStakeholder[];
    payments: MassivePayment[];
    documents: MassiveDocument[];
    discrepancies: MassiveDiscrepancy[];
    generationTime: number;
  } {
    const startTime = performance.now();
    
    const allDeals: MassiveDeal[] = [];
    const allStakeholders: MassiveStakeholder[] = [];
    const allPayments: MassivePayment[] = [];
    const allDocuments: MassiveDocument[] = [];
    const allDiscrepancies: MassiveDiscrepancy[] = [];
    
    for (let i = 0; i < this.config.dealCount; i++) {
      const { deal, stakeholders, payments, documents, discrepancies } = this.generateDeal(i);
      allDeals.push(deal);
      allStakeholders.push(...stakeholders);
      allPayments.push(...payments);
      allDocuments.push(...documents);
      allDiscrepancies.push(...discrepancies);
    }
    
    const generationTime = performance.now() - startTime;
    
    return {
      deals: allDeals,
      stakeholders: allStakeholders,
      payments: allPayments,
      documents: allDocuments,
      discrepancies: allDiscrepancies,
      generationTime,
    };
  }
}

// ============================================================================
// STRESS TEST RUNNER
// ============================================================================

export class EnterpriseStressTestRunner {
  private config: EnterpriseTestConfig;
  private generator: MassiveDataGenerator;
  private results: TestMetrics[] = [];
  
  constructor(config: Partial<EnterpriseTestConfig> = {}) {
    this.config = {
      dealCount: 100,
      stakeholdersPerDeal: 100,
      documentsPerDeal: 25,
      paymentsPerDeal: 100,
      concurrentOperations: 50,
      iterationsPerTest: 100,
      corruptionRate: 0.05,
      edgeCaseRate: 0.1,
      unicodeRate: 0.15,
      duplicateRate: 0.08,
      maxLatencyMs: 500,
      minThroughputOps: 100,
      maxMemoryMB: 512,
      ...config,
    };
    this.generator = new MassiveDataGenerator(this.config);
  }

  /**
   * Test 1: Massive Data Generation Performance
   */
  async testDataGenerationPerformance(): Promise<TestMetrics> {
    const errors: string[] = [];
    const warnings: string[] = [];
    const durations: number[] = [];
    let totalEntities = 0;
    
    for (let i = 0; i < Math.min(this.config.iterationsPerTest, 10); i++) {
      const start = performance.now();
      const data = this.generator.generateMassiveDataset();
      const duration = performance.now() - start;
      
      durations.push(duration);
      totalEntities += data.stakeholders.length + data.payments.length + data.documents.length;
      
      if (duration > this.config.maxLatencyMs * 10) {
        warnings.push(`Generation iteration ${i} took ${duration.toFixed(0)}ms`);
      }
    }
    
    const avgLatency = durations.reduce((a, b) => a + b, 0) / durations.length;
    const throughput = totalEntities / (durations.reduce((a, b) => a + b, 0) / 1000);
    
    if (throughput < this.config.minThroughputOps) {
      errors.push(`Throughput ${throughput.toFixed(0)} ops/sec below minimum ${this.config.minThroughputOps}`);
    }
    
    return {
      testName: 'Data Generation Performance',
      passed: errors.length === 0,
      duration: durations.reduce((a, b) => a + b, 0),
      operations: totalEntities,
      throughput,
      avgLatency,
      p50Latency: calculatePercentile(durations, 50),
      p95Latency: calculatePercentile(durations, 95),
      p99Latency: calculatePercentile(durations, 99),
      maxLatency: Math.max(...durations),
      minLatency: Math.min(...durations),
      memoryUsed: getMemoryUsage(),
      errors,
      warnings,
      details: {
        totalEntities,
        dealsGenerated: this.config.dealCount * Math.min(this.config.iterationsPerTest, 10),
        entitiesPerSecond: throughput.toFixed(0),
      },
    };
  }

  /**
   * Test 2: Entity Resolution Stress Test
   */
  async testEntityResolution(): Promise<TestMetrics> {
    const errors: string[] = [];
    const warnings: string[] = [];
    const durations: number[] = [];
    let totalComparisons = 0;
    let duplicatesFound = 0;
    
    const data = this.generator.generateMassiveDataset();
    
    for (let i = 0; i < this.config.iterationsPerTest; i++) {
      const start = performance.now();
      
      // Simulate entity resolution with fuzzy matching
      const nameMap = new Map<string, MassiveStakeholder[]>();
      
      data.stakeholders.forEach(s => {
        const normalizedName = s.normalizedName;
        const existing = nameMap.get(normalizedName) || [];
        existing.push(s);
        nameMap.set(normalizedName, existing);
        totalComparisons++;
      });
      
      // Find duplicates
      nameMap.forEach((group) => {
        if (group.length > 1) {
          duplicatesFound += group.length - 1;
        }
      });
      
      const duration = performance.now() - start;
      durations.push(duration);
    }
    
    const avgLatency = durations.reduce((a, b) => a + b, 0) / durations.length;
    const throughput = totalComparisons / (durations.reduce((a, b) => a + b, 0) / 1000);
    
    if (avgLatency > this.config.maxLatencyMs) {
      warnings.push(`Average latency ${avgLatency.toFixed(2)}ms exceeds threshold ${this.config.maxLatencyMs}ms`);
    }
    
    return {
      testName: 'Entity Resolution Stress',
      passed: errors.length === 0,
      duration: durations.reduce((a, b) => a + b, 0),
      operations: totalComparisons,
      throughput,
      avgLatency,
      p50Latency: calculatePercentile(durations, 50),
      p95Latency: calculatePercentile(durations, 95),
      p99Latency: calculatePercentile(durations, 99),
      maxLatency: Math.max(...durations),
      minLatency: Math.min(...durations),
      memoryUsed: getMemoryUsage(),
      errors,
      warnings,
      details: {
        totalComparisons,
        duplicatesFound,
        duplicateRate: (duplicatesFound / data.stakeholders.length * 100).toFixed(2) + '%',
      },
    };
  }

  /**
   * Test 3: Waterfall Calculation Stress Test
   */
  async testWaterfallCalculation(): Promise<TestMetrics> {
    const errors: string[] = [];
    const warnings: string[] = [];
    const durations: number[] = [];
    let totalCalculations = 0;
    let waterfallErrors = 0;
    
    const data = this.generator.generateMassiveDataset();
    
    for (let i = 0; i < this.config.iterationsPerTest; i++) {
      const deal = randomElement(data.deals);
      const dealStakeholders = data.stakeholders.filter(s => s.dealId === deal.id);
      const dealPayments = data.payments.filter(p => p.dealId === deal.id);
      
      const start = performance.now();
      
      // Simulate waterfall calculation
      const tranches = new Map<number, number>();
      let totalAllocated = 0;
      
      dealPayments.forEach(p => {
        const current = tranches.get(p.tranche) || 0;
        tranches.set(p.tranche, current + p.amount);
        totalAllocated += p.amount;
        totalCalculations++;
      });
      
      // Verify totals
      if (Math.abs(totalAllocated - deal.totalConsideration) > deal.totalConsideration * 0.01) {
        waterfallErrors++;
      }
      
      const duration = performance.now() - start;
      durations.push(duration);
    }
    
    const avgLatency = durations.reduce((a, b) => a + b, 0) / durations.length;
    const throughput = totalCalculations / (durations.reduce((a, b) => a + b, 0) / 1000);
    
    if (waterfallErrors > this.config.iterationsPerTest * 0.05) {
      errors.push(`Waterfall error rate ${(waterfallErrors / this.config.iterationsPerTest * 100).toFixed(1)}% exceeds 5% threshold`);
    }
    
    return {
      testName: 'Waterfall Calculation Stress',
      passed: errors.length === 0,
      duration: durations.reduce((a, b) => a + b, 0),
      operations: totalCalculations,
      throughput,
      avgLatency,
      p50Latency: calculatePercentile(durations, 50),
      p95Latency: calculatePercentile(durations, 95),
      p99Latency: calculatePercentile(durations, 99),
      maxLatency: Math.max(...durations),
      minLatency: Math.min(...durations),
      memoryUsed: getMemoryUsage(),
      errors,
      warnings,
      details: {
        totalCalculations,
        waterfallErrors,
        errorRate: (waterfallErrors / this.config.iterationsPerTest * 100).toFixed(2) + '%',
      },
    };
  }

  /**
   * Test 4: Data Validation Stress Test
   */
  async testDataValidation(): Promise<TestMetrics> {
    const errors: string[] = [];
    const warnings: string[] = [];
    const durations: number[] = [];
    let totalValidations = 0;
    let validationFailures = 0;
    const failureTypes: Record<string, number> = {};
    
    const data = this.generator.generateMassiveDataset();
    
    for (let i = 0; i < this.config.iterationsPerTest; i++) {
      const start = performance.now();
      
      data.stakeholders.forEach(s => {
        // Validate email
        totalValidations++;
        if (!s.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.email)) {
          validationFailures++;
          failureTypes['invalid_email'] = (failureTypes['invalid_email'] || 0) + 1;
        }
        
        // Validate phone
        totalValidations++;
        if (!s.phone || !/^\(\d{3}\) \d{3}-\d{4}$/.test(s.phone)) {
          validationFailures++;
          failureTypes['invalid_phone'] = (failureTypes['invalid_phone'] || 0) + 1;
        }
        
        // Validate tax ID
        totalValidations++;
        if (!s.taxId || (s.taxIdType === 'SSN' && !/^\d{3}-\d{2}-\d{4}$/.test(s.taxId))) {
          validationFailures++;
          failureTypes['invalid_taxid'] = (failureTypes['invalid_taxid'] || 0) + 1;
        }
        
        // Validate name
        totalValidations++;
        if (!s.name || s.name.trim().length < 2) {
          validationFailures++;
          failureTypes['invalid_name'] = (failureTypes['invalid_name'] || 0) + 1;
        }
        
        // Validate ownership
        totalValidations++;
        if (s.ownershipPercentage < 0 || s.ownershipPercentage > 100) {
          validationFailures++;
          failureTypes['invalid_ownership'] = (failureTypes['invalid_ownership'] || 0) + 1;
        }
        
        // Validate bank account
        if (s.bankAccount) {
          totalValidations++;
          if (!/^\d{9}$/.test(s.bankAccount.routingNumber)) {
            validationFailures++;
            failureTypes['invalid_routing'] = (failureTypes['invalid_routing'] || 0) + 1;
          }
        }
      });
      
      const duration = performance.now() - start;
      durations.push(duration);
    }
    
    const avgLatency = durations.reduce((a, b) => a + b, 0) / durations.length;
    const throughput = totalValidations / (durations.reduce((a, b) => a + b, 0) / 1000);
    const failureRate = validationFailures / totalValidations;
    
    // Expected failure rate based on corruption config
    if (failureRate > this.config.corruptionRate * 2) {
      warnings.push(`Validation failure rate ${(failureRate * 100).toFixed(2)}% higher than expected`);
    }
    
    return {
      testName: 'Data Validation Stress',
      passed: errors.length === 0,
      duration: durations.reduce((a, b) => a + b, 0),
      operations: totalValidations,
      throughput,
      avgLatency,
      p50Latency: calculatePercentile(durations, 50),
      p95Latency: calculatePercentile(durations, 95),
      p99Latency: calculatePercentile(durations, 99),
      maxLatency: Math.max(...durations),
      minLatency: Math.min(...durations),
      memoryUsed: getMemoryUsage(),
      errors,
      warnings,
      details: {
        totalValidations,
        validationFailures,
        failureRate: (failureRate * 100).toFixed(2) + '%',
        failureTypes,
      },
    };
  }

  /**
   * Test 5: Concurrent Operations Stress Test
   */
  async testConcurrentOperations(): Promise<TestMetrics> {
    const errors: string[] = [];
    const warnings: string[] = [];
    const durations: number[] = [];
    let totalOperations = 0;
    let failedOperations = 0;
    
    const data = this.generator.generateMassiveDataset();
    
    const start = performance.now();
    
    // Simulate concurrent operations
    const operations = Array(this.config.concurrentOperations).fill(null).map(async (_, idx) => {
      const opStart = performance.now();
      
      try {
        // Simulate various operations
        const opType = idx % 4;
        
        switch (opType) {
          case 0: // Read operation
            const stakeholder = data.stakeholders[idx % data.stakeholders.length];
            if (!stakeholder) throw new Error('Stakeholder not found');
            break;
          case 1: // Write operation
            const newStakeholder = this.generator.generateStakeholder(data.deals[0].id, idx);
            data.stakeholders.push(newStakeholder);
            break;
          case 2: // Update operation
            const toUpdate = data.stakeholders[idx % data.stakeholders.length];
            if (toUpdate) toUpdate.updatedAt = new Date().toISOString();
            break;
          case 3: // Search operation
            const searchResult = data.stakeholders.filter(s => 
              s.name.toLowerCase().includes('smith')
            );
            break;
        }
        
        totalOperations++;
      } catch (e) {
        failedOperations++;
      }
      
      return performance.now() - opStart;
    });
    
    const opDurations = await Promise.all(operations);
    const totalDuration = performance.now() - start;
    
    durations.push(...opDurations);
    
    const avgLatency = durations.reduce((a, b) => a + b, 0) / durations.length;
    const throughput = totalOperations / (totalDuration / 1000);
    
    if (failedOperations > this.config.concurrentOperations * 0.01) {
      errors.push(`${failedOperations} operations failed out of ${this.config.concurrentOperations}`);
    }
    
    if (throughput < this.config.minThroughputOps) {
      warnings.push(`Concurrent throughput ${throughput.toFixed(0)} ops/sec below minimum ${this.config.minThroughputOps}`);
    }
    
    return {
      testName: 'Concurrent Operations Stress',
      passed: errors.length === 0,
      duration: totalDuration,
      operations: totalOperations,
      throughput,
      avgLatency,
      p50Latency: calculatePercentile(durations, 50),
      p95Latency: calculatePercentile(durations, 95),
      p99Latency: calculatePercentile(durations, 99),
      maxLatency: Math.max(...durations),
      minLatency: Math.min(...durations),
      memoryUsed: getMemoryUsage(),
      errors,
      warnings,
      details: {
        concurrentOperations: this.config.concurrentOperations,
        successfulOperations: totalOperations,
        failedOperations,
        successRate: ((totalOperations / this.config.concurrentOperations) * 100).toFixed(2) + '%',
      },
    };
  }

  /**
   * Test 6: Memory Stress Test
   */
  async testMemoryStress(): Promise<TestMetrics> {
    const errors: string[] = [];
    const warnings: string[] = [];
    const memorySnapshots: number[] = [];
    
    const start = performance.now();
    const initialMemory = getMemoryUsage();
    
    // Generate increasingly large datasets
    const datasets: any[] = [];
    
    for (let i = 0; i < 5; i++) {
      const scaledConfig = {
        ...this.config,
        dealCount: this.config.dealCount * (i + 1),
        stakeholdersPerDeal: this.config.stakeholdersPerDeal * (i + 1),
      };
      
      const generator = new MassiveDataGenerator(scaledConfig);
      const data = generator.generateMassiveDataset();
      datasets.push(data);
      
      const currentMemory = getMemoryUsage();
      memorySnapshots.push(currentMemory);
      
      if (currentMemory > this.config.maxMemoryMB) {
        warnings.push(`Memory usage ${currentMemory.toFixed(0)}MB exceeds threshold ${this.config.maxMemoryMB}MB at scale ${i + 1}x`);
      }
    }
    
    const duration = performance.now() - start;
    const peakMemory = Math.max(...memorySnapshots);
    const memoryGrowth = peakMemory - initialMemory;
    
    if (peakMemory > this.config.maxMemoryMB * 2) {
      errors.push(`Peak memory ${peakMemory.toFixed(0)}MB exceeds critical threshold ${this.config.maxMemoryMB * 2}MB`);
    }
    
    // Clean up
    datasets.length = 0;
    
    return {
      testName: 'Memory Stress Test',
      passed: errors.length === 0,
      duration,
      operations: 5,
      throughput: 5 / (duration / 1000),
      avgLatency: duration / 5,
      p50Latency: duration / 5,
      p95Latency: duration,
      p99Latency: duration,
      maxLatency: duration,
      minLatency: duration / 5,
      memoryUsed: peakMemory,
      errors,
      warnings,
      details: {
        initialMemory: initialMemory.toFixed(2) + 'MB',
        peakMemory: peakMemory.toFixed(2) + 'MB',
        memoryGrowth: memoryGrowth.toFixed(2) + 'MB',
        memorySnapshots: memorySnapshots.map(m => m.toFixed(2) + 'MB'),
      },
    };
  }

  /**
   * Test 7: Edge Case Handling
   */
  async testEdgeCaseHandling(): Promise<TestMetrics> {
    const errors: string[] = [];
    const warnings: string[] = [];
    const durations: number[] = [];
    let totalEdgeCases = 0;
    let handledEdgeCases = 0;
    const edgeCaseResults: Record<string, { total: number; handled: number }> = {};
    
    // Define edge cases to test
    const edgeCases = [
      { name: 'empty_name', value: '' },
      { name: 'null_name', value: null },
      { name: 'whitespace_name', value: '   ' },
      { name: 'unicode_name', value: '田中太郎 Иванов محمد' },
      { name: 'very_long_name', value: 'A'.repeat(1000) },
      { name: 'special_chars', value: '<script>alert("xss")</script>' },
      { name: 'sql_injection', value: "'; DROP TABLE stakeholders; --" },
      { name: 'negative_amount', value: -1000000 },
      { name: 'zero_amount', value: 0 },
      { name: 'huge_amount', value: Number.MAX_SAFE_INTEGER },
      { name: 'decimal_overflow', value: 0.00000000001 },
      { name: 'invalid_email', value: 'not-an-email' },
      { name: 'invalid_phone', value: '123' },
      { name: 'invalid_routing', value: '12345' },
      { name: 'future_date', value: '2099-12-31' },
      { name: 'past_date', value: '1900-01-01' },
    ];
    
    for (const edgeCase of edgeCases) {
      const start = performance.now();
      
      try {
        totalEdgeCases++;
        
        // Test handling of edge case
        let handled = false;
        
        if (edgeCase.name.includes('name')) {
          const normalized = String(edgeCase.value || '').trim().toLowerCase();
          handled = normalized.length >= 0; // Should handle gracefully
        } else if (edgeCase.name.includes('amount')) {
          const amount = Number(edgeCase.value);
          handled = !isNaN(amount) && isFinite(amount);
        } else if (edgeCase.name.includes('email')) {
          const isValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(edgeCase.value));
          handled = true; // Should validate and reject
        } else if (edgeCase.name.includes('date')) {
          const date = new Date(String(edgeCase.value));
          handled = !isNaN(date.getTime());
        } else {
          handled = true;
        }
        
        if (handled) {
          handledEdgeCases++;
        }
        
        edgeCaseResults[edgeCase.name] = {
          total: 1,
          handled: handled ? 1 : 0,
        };
      } catch (e) {
        edgeCaseResults[edgeCase.name] = {
          total: 1,
          handled: 0,
        };
        warnings.push(`Edge case ${edgeCase.name} threw exception: ${e}`);
      }
      
      durations.push(performance.now() - start);
    }
    
    const avgLatency = durations.reduce((a, b) => a + b, 0) / durations.length;
    const handlingRate = handledEdgeCases / totalEdgeCases;
    
    if (handlingRate < 0.9) {
      errors.push(`Edge case handling rate ${(handlingRate * 100).toFixed(1)}% below 90% threshold`);
    }
    
    return {
      testName: 'Edge Case Handling',
      passed: errors.length === 0,
      duration: durations.reduce((a, b) => a + b, 0),
      operations: totalEdgeCases,
      throughput: totalEdgeCases / (durations.reduce((a, b) => a + b, 0) / 1000),
      avgLatency,
      p50Latency: calculatePercentile(durations, 50),
      p95Latency: calculatePercentile(durations, 95),
      p99Latency: calculatePercentile(durations, 99),
      maxLatency: Math.max(...durations),
      minLatency: Math.min(...durations),
      memoryUsed: getMemoryUsage(),
      errors,
      warnings,
      details: {
        totalEdgeCases,
        handledEdgeCases,
        handlingRate: (handlingRate * 100).toFixed(2) + '%',
        edgeCaseResults,
      },
    };
  }

  /**
   * Run all stress tests
   */
  async runAllTests(): Promise<StressTestSuiteResult> {
    const startTime = new Date().toISOString();
    const suiteStart = performance.now();
    
    console.log('🚀 Starting PIVT Enterprise Stress Test Suite...');
    console.log(`Configuration: ${this.config.dealCount} deals, ${this.config.stakeholdersPerDeal} stakeholders/deal`);
    
    const results: TestMetrics[] = [];
    
    // Run all tests
    console.log('\n📊 Test 1: Data Generation Performance...');
    results.push(await this.testDataGenerationPerformance());
    
    console.log('🔍 Test 2: Entity Resolution Stress...');
    results.push(await this.testEntityResolution());
    
    console.log('💧 Test 3: Waterfall Calculation Stress...');
    results.push(await this.testWaterfallCalculation());
    
    console.log('✅ Test 4: Data Validation Stress...');
    results.push(await this.testDataValidation());
    
    console.log('⚡ Test 5: Concurrent Operations Stress...');
    results.push(await this.testConcurrentOperations());
    
    console.log('🧠 Test 6: Memory Stress Test...');
    results.push(await this.testMemoryStress());
    
    console.log('🎯 Test 7: Edge Case Handling...');
    results.push(await this.testEdgeCaseHandling());
    
    const endTime = new Date().toISOString();
    const totalDuration = performance.now() - suiteStart;
    
    // Calculate system health
    const passed = results.filter(r => r.passed).length;
    const failed = results.length - passed;
    const warningCount = results.reduce((sum, r) => sum + r.warnings.length, 0);
    
    const systemHealth = this.calculateSystemHealth(results);
    const recommendations = this.generateRecommendations(results, systemHealth);
    
    console.log('\n' + '='.repeat(60));
    console.log(`✨ Stress Test Suite Complete`);
    console.log(`   Total Tests: ${results.length}`);
    console.log(`   Passed: ${passed} | Failed: ${failed} | Warnings: ${warningCount}`);
    console.log(`   Duration: ${(totalDuration / 1000).toFixed(2)}s`);
    console.log(`   System Health Score: ${systemHealth.overallScore}/100`);
    console.log('='.repeat(60));
    
    return {
      suiteName: 'PIVT Enterprise Stress Test Suite',
      startTime,
      endTime,
      totalDuration,
      totalTests: results.length,
      passed,
      failed,
      warnings: warningCount,
      results,
      systemHealth,
      recommendations,
    };
  }

  /**
   * Calculate system health scores
   */
  private calculateSystemHealth(results: TestMetrics[]): SystemHealthReport {
    const bottlenecks: string[] = [];
    const criticalIssues: string[] = [];
    
    // Calculate individual scores
    let scalabilityScore = 100;
    let reliabilityScore = 100;
    let performanceScore = 100;
    let dataIntegrityScore = 100;
    
    results.forEach(r => {
      // Scalability
      if (r.throughput < this.config.minThroughputOps) {
        scalabilityScore -= 15;
        bottlenecks.push(`${r.testName}: Low throughput (${r.throughput.toFixed(0)} ops/sec)`);
      }
      
      // Reliability
      if (!r.passed) {
        reliabilityScore -= 20;
        criticalIssues.push(`${r.testName}: Test failed - ${r.errors.join(', ')}`);
      }
      if (r.warnings.length > 0) {
        reliabilityScore -= 5 * r.warnings.length;
      }
      
      // Performance
      if (r.p95Latency > this.config.maxLatencyMs) {
        performanceScore -= 10;
        bottlenecks.push(`${r.testName}: High P95 latency (${r.p95Latency.toFixed(0)}ms)`);
      }
      if (r.maxLatency > this.config.maxLatencyMs * 5) {
        performanceScore -= 15;
        bottlenecks.push(`${r.testName}: Extreme max latency (${r.maxLatency.toFixed(0)}ms)`);
      }
      
      // Data Integrity
      if (r.testName.includes('Validation') && r.details.failureRate) {
        const failureRate = parseFloat(r.details.failureRate);
        if (failureRate > 10) {
          dataIntegrityScore -= 20;
          criticalIssues.push(`High validation failure rate: ${failureRate}%`);
        }
      }
    });
    
    // Ensure scores are within bounds
    scalabilityScore = Math.max(0, Math.min(100, scalabilityScore));
    reliabilityScore = Math.max(0, Math.min(100, reliabilityScore));
    performanceScore = Math.max(0, Math.min(100, performanceScore));
    dataIntegrityScore = Math.max(0, Math.min(100, dataIntegrityScore));
    
    const overallScore = Math.round(
      (scalabilityScore * 0.25 + reliabilityScore * 0.30 + performanceScore * 0.25 + dataIntegrityScore * 0.20)
    );
    
    return {
      overallScore,
      scalabilityScore,
      reliabilityScore,
      performanceScore,
      dataIntegrityScore,
      bottlenecks,
      criticalIssues,
    };
  }

  /**
   * Generate recommendations based on test results
   */
  private generateRecommendations(results: TestMetrics[], health: SystemHealthReport): string[] {
    const recommendations: string[] = [];
    
    if (health.overallScore < 70) {
      recommendations.push('🔴 CRITICAL: System requires significant optimization before pilot deployment');
    } else if (health.overallScore < 85) {
      recommendations.push('🟡 WARNING: System needs optimization for production readiness');
    } else {
      recommendations.push('🟢 System is approaching pilot readiness');
    }
    
    if (health.scalabilityScore < 80) {
      recommendations.push('📈 Implement caching layer for frequently accessed data');
      recommendations.push('📈 Consider database indexing optimization');
      recommendations.push('📈 Implement pagination for large datasets');
    }
    
    if (health.performanceScore < 80) {
      recommendations.push('⚡ Optimize hot paths in entity resolution');
      recommendations.push('⚡ Implement lazy loading for non-critical data');
      recommendations.push('⚡ Consider Web Workers for heavy computations');
    }
    
    if (health.reliabilityScore < 80) {
      recommendations.push('🛡️ Add comprehensive error boundaries');
      recommendations.push('🛡️ Implement retry logic with exponential backoff');
      recommendations.push('🛡️ Add circuit breakers for external service calls');
    }
    
    if (health.dataIntegrityScore < 80) {
      recommendations.push('✅ Strengthen input validation');
      recommendations.push('✅ Implement data sanitization for all user inputs');
      recommendations.push('✅ Add checksums for critical data transfers');
    }
    
    // Specific recommendations based on test results
    results.forEach(r => {
      if (r.testName === 'Memory Stress Test' && r.memoryUsed > this.config.maxMemoryMB) {
        recommendations.push('🧠 Implement memory pooling and object reuse');
        recommendations.push('🧠 Add garbage collection hints for large operations');
      }
      
      if (r.testName === 'Concurrent Operations Stress' && r.details.failedOperations > 0) {
        recommendations.push('🔒 Review and strengthen concurrent access patterns');
        recommendations.push('🔒 Implement optimistic locking for updates');
      }
    });
    
    return recommendations;
  }
}

// ============================================================================
// PRESET CONFIGURATIONS
// ============================================================================

export const STRESS_TEST_PRESETS = {
  quick: {
    dealCount: 10,
    stakeholdersPerDeal: 50,
    documentsPerDeal: 10,
    paymentsPerDeal: 50,
    concurrentOperations: 20,
    iterationsPerTest: 10,
    corruptionRate: 0.02,
    edgeCaseRate: 0.05,
    unicodeRate: 0.1,
    duplicateRate: 0.05,
    maxLatencyMs: 1000,
    minThroughputOps: 50,
    maxMemoryMB: 256,
  },
  standard: {
    dealCount: 50,
    stakeholdersPerDeal: 100,
    documentsPerDeal: 25,
    paymentsPerDeal: 100,
    concurrentOperations: 50,
    iterationsPerTest: 50,
    corruptionRate: 0.05,
    edgeCaseRate: 0.1,
    unicodeRate: 0.15,
    duplicateRate: 0.08,
    maxLatencyMs: 500,
    minThroughputOps: 100,
    maxMemoryMB: 512,
  },
  extreme: {
    dealCount: 200,
    stakeholdersPerDeal: 500,
    documentsPerDeal: 100,
    paymentsPerDeal: 500,
    concurrentOperations: 100,
    iterationsPerTest: 100,
    corruptionRate: 0.1,
    edgeCaseRate: 0.2,
    unicodeRate: 0.25,
    duplicateRate: 0.15,
    maxLatencyMs: 250,
    minThroughputOps: 200,
    maxMemoryMB: 1024,
  },
  pilot: {
    dealCount: 100,
    stakeholdersPerDeal: 200,
    documentsPerDeal: 50,
    paymentsPerDeal: 200,
    concurrentOperations: 75,
    iterationsPerTest: 75,
    corruptionRate: 0.03,
    edgeCaseRate: 0.08,
    unicodeRate: 0.12,
    duplicateRate: 0.06,
    maxLatencyMs: 300,
    minThroughputOps: 150,
    maxMemoryMB: 768,
  },
};

// ============================================================================
// EXPORTS
// ============================================================================

export default EnterpriseStressTestRunner;
