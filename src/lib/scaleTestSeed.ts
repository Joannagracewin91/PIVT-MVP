/**
 * PIVT Scale Test Seed Script
 * Generates realistic test data for scale testing with 500-50,000 stakeholders
 */

import { v4 as uuidv4 } from 'uuid';

// Faker-like utilities (inline to avoid dependencies)
const firstNames = ['James', 'Mary', 'John', 'Patricia', 'Robert', 'Jennifer', 'Michael', 'Linda', 'William', 'Elizabeth', 'David', 'Barbara', 'Richard', 'Susan', 'Joseph', 'Jessica', 'Thomas', 'Sarah', 'Charles', 'Karen', 'Christopher', 'Nancy', 'Daniel', 'Lisa', 'Matthew', 'Betty', 'Anthony', 'Margaret', 'Mark', 'Sandra', 'Donald', 'Ashley', 'Steven', 'Kimberly', 'Paul', 'Emily', 'Andrew', 'Donna', 'Joshua', 'Michelle', 'Kenneth', 'Dorothy', 'Kevin', 'Carol', 'Brian', 'Amanda', 'George', 'Melissa', 'Timothy', 'Deborah'];
const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson', 'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin', 'Lee', 'Perez', 'Thompson', 'White', 'Harris', 'Sanchez', 'Clark', 'Ramirez', 'Lewis', 'Robinson', 'Walker', 'Young', 'Allen', 'King', 'Wright', 'Scott', 'Torres', 'Nguyen', 'Hill', 'Flores', 'Green', 'Adams', 'Nelson', 'Baker', 'Hall', 'Rivera', 'Campbell', 'Mitchell', 'Carter', 'Roberts'];
const companyPrefixes = ['Apex', 'Summit', 'Horizon', 'Pinnacle', 'Vertex', 'Quantum', 'Stellar', 'Prime', 'Elite', 'Vanguard', 'Pioneer', 'Frontier', 'Catalyst', 'Nexus', 'Synergy', 'Velocity', 'Momentum', 'Ascent', 'Zenith', 'Paragon'];
const companySuffixes = ['Capital', 'Partners', 'Ventures', 'Holdings', 'Investments', 'Group', 'Fund', 'Equity', 'Management', 'Associates'];
const bankNames = ['JPMorgan Chase', 'Bank of America', 'Wells Fargo', 'Citibank', 'Goldman Sachs', 'Morgan Stanley', 'US Bank', 'PNC Bank', 'Capital One', 'TD Bank', 'First Republic', 'Silicon Valley Bank', 'Comerica', 'Fifth Third Bank', 'KeyBank'];

function randomElement<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generateName(): string {
  return `${randomElement(firstNames)} ${randomElement(lastNames)}`;
}

function generateCompanyName(): string {
  return `${randomElement(companyPrefixes)} ${randomElement(companySuffixes)}`;
}

function generateEmail(name: string): string {
  const domain = ['gmail.com', 'yahoo.com', 'outlook.com', 'company.com', 'corp.com'][randomInt(0, 4)];
  return `${name.toLowerCase().replace(/\s+/g, '.')}${randomInt(1, 999)}@${domain}`;
}

function generateRoutingNumber(): string {
  return `${randomInt(100000000, 999999999)}`;
}

function generateAccountNumber(): string {
  return `${randomInt(1000000000, 9999999999)}${randomInt(10, 99)}`;
}

function weightedChoice<T>(distribution: Record<string, number>, values: T[]): T {
  const rand = Math.random();
  let cumulative = 0;
  const keys = Object.keys(distribution);
  
  for (let i = 0; i < keys.length; i++) {
    cumulative += distribution[keys[i]];
    if (rand <= cumulative) {
      return values[i];
    }
  }
  return values[values.length - 1];
}

// Entity types
type EntityType = 'individual' | 'corporation' | 'llc' | 'trust' | 'fund';
type TaxFormStatus = 'verified' | 'submitted' | 'missing' | 'rejected';
type WireStatus = 'verified' | 'submitted' | 'missing' | 'pending_review';
type KycStatus = 'passed' | 'pending' | 'failed' | 'not_required';

interface SecurityClass {
  id: string;
  name: string;
  securityType: 'preferred' | 'common' | 'options';
  seniority: number;
  liquidationPreference: number;
  isParticipating: boolean;
}

interface Stakeholder {
  id: string;
  dealId: string;
  legalName: string;
  normalizedName: string;
  entityType: EntityType;
  email: string;
  phone?: string;
  taxFormStatus: TaxFormStatus;
  taxFormType?: 'W-9' | 'W-8BEN' | 'W-8BEN-E';
  wireStatus: WireStatus;
  kycStatus: KycStatus;
  securityClassId: string;
  shares: number;
  payoutCents: number;
  hasWireAlert: boolean;
  alertType?: string;
  bankName?: string;
  accountLast4?: string;
  createdAt: Date;
}

interface FundsFlowItem {
  id: string;
  versionId: string;
  lineNumber: number;
  category: 'source' | 'use';
  itemType: string;
  label: string;
  amountCents: number;
  confirmationStatus: 'estimated' | 'confirmed';
}

interface ScaleTestResult {
  dealId: string;
  dealName: string;
  stakeholders: Stakeholder[];
  securityClasses: SecurityClass[];
  fundsFlowItems: FundsFlowItem[];
  fundsFlowVersionId: string;
  summary: {
    totalStakeholders: number;
    verifiedCount: number;
    missingTaxCount: number;
    missingWireCount: number;
    kycPendingCount: number;
    alertCount: number;
    totalPayoutCents: number;
    totalSourcesCents: number;
    totalUsesCents: number;
    isBalanced: boolean;
  };
  performanceMetrics: {
    generationTimeMs: number;
    stakeholdersPerSecond: number;
  };
}

/**
 * Generate scale test data
 * @param stakeholderCount Number of stakeholders to generate (500, 2000, 10000, 50000)
 * @param dealName Optional deal name
 */
export function generateScaleTestData(
  stakeholderCount: number,
  dealName: string = 'Scale Test Deal'
): ScaleTestResult {
  const startTime = performance.now();
  
  const dealId = uuidv4();
  const fundsFlowVersionId = uuidv4();
  
  // Distribution of entity types
  const entityTypeDistribution: Record<string, number> = {
    individual: 0.70,
    corporation: 0.10,
    llc: 0.08,
    trust: 0.07,
    fund: 0.05
  };
  const entityTypes: EntityType[] = ['individual', 'corporation', 'llc', 'trust', 'fund'];
  
  // Status distributions (realistic mix)
  const statusDistribution: Record<string, number> = {
    fullyVerified: 0.40,
    missingTax: 0.25,
    missingWire: 0.20,
    missingBoth: 0.10,
    kycPending: 0.05
  };
  
  // Create security classes
  const securityClasses: SecurityClass[] = [
    { id: uuidv4(), name: 'Series C Preferred', securityType: 'preferred', seniority: 1, liquidationPreference: 2.0, isParticipating: false },
    { id: uuidv4(), name: 'Series B Preferred', securityType: 'preferred', seniority: 2, liquidationPreference: 1.5, isParticipating: true },
    { id: uuidv4(), name: 'Series A Preferred', securityType: 'preferred', seniority: 3, liquidationPreference: 1.0, isParticipating: true },
    { id: uuidv4(), name: 'Common Stock', securityType: 'common', seniority: 4, liquidationPreference: 0, isParticipating: false },
    { id: uuidv4(), name: 'Options (Vested)', securityType: 'options', seniority: 5, liquidationPreference: 0, isParticipating: false },
  ];
  
  // Calculate deal value based on stakeholder count
  const dealValueCents = stakeholderCount <= 500 
    ? 50_000_000_00  // $50M for small
    : stakeholderCount <= 2000 
      ? 150_000_000_00  // $150M for medium
      : stakeholderCount <= 10000
        ? 500_000_000_00  // $500M for large
        : 2_000_000_000_00; // $2B for SPAC-scale
  
  // Generate stakeholders
  const stakeholders: Stakeholder[] = [];
  let totalShares = 0;
  
  // Counters for summary
  let verifiedCount = 0;
  let missingTaxCount = 0;
  let missingWireCount = 0;
  let kycPendingCount = 0;
  let alertCount = 0;
  
  for (let i = 0; i < stakeholderCount; i++) {
    const entityType = weightedChoice(entityTypeDistribution, entityTypes);
    
    // Determine status bucket
    const statusRand = Math.random();
    let taxFormStatus: TaxFormStatus;
    let wireStatus: WireStatus;
    let kycStatus: KycStatus;
    
    if (statusRand < 0.40) {
      // Fully verified
      taxFormStatus = 'verified';
      wireStatus = 'verified';
      kycStatus = entityType === 'individual' ? 'not_required' : 'passed';
      verifiedCount++;
    } else if (statusRand < 0.65) {
      // Missing tax form
      taxFormStatus = Math.random() < 0.5 ? 'missing' : 'submitted';
      wireStatus = 'verified';
      kycStatus = entityType === 'individual' ? 'not_required' : 'passed';
      missingTaxCount++;
    } else if (statusRand < 0.85) {
      // Missing wire
      taxFormStatus = 'verified';
      wireStatus = Math.random() < 0.5 ? 'missing' : 'pending_review';
      kycStatus = entityType === 'individual' ? 'not_required' : 'passed';
      missingWireCount++;
    } else if (statusRand < 0.95) {
      // Missing both
      taxFormStatus = 'missing';
      wireStatus = 'missing';
      kycStatus = entityType === 'individual' ? 'not_required' : 'passed';
      missingTaxCount++;
      missingWireCount++;
    } else {
      // KYC pending (entities only)
      taxFormStatus = 'verified';
      wireStatus = 'verified';
      kycStatus = entityType === 'individual' ? 'not_required' : 'pending';
      if (entityType !== 'individual') kycPendingCount++;
    }
    
    // Generate identity
    let legalName: string;
    let email: string;
    
    if (entityType === 'individual') {
      legalName = generateName();
      email = generateEmail(legalName);
    } else if (entityType === 'corporation') {
      legalName = `${generateCompanyName()} Inc.`;
      email = `treasury@${legalName.toLowerCase().replace(/\s+/g, '').replace(/[^a-z]/g, '')}.com`;
    } else if (entityType === 'llc') {
      legalName = `${generateCompanyName()} LLC`;
      email = `admin@${legalName.toLowerCase().replace(/\s+/g, '').replace(/[^a-z]/g, '')}.com`;
    } else if (entityType === 'trust') {
      legalName = `${randomElement(lastNames)} Family Trust`;
      email = `trustee@${legalName.toLowerCase().replace(/\s+/g, '').replace(/[^a-z]/g, '')}.com`;
    } else {
      legalName = `${generateCompanyName()} Partners LP`;
      email = `ir@${legalName.toLowerCase().replace(/\s+/g, '').replace(/[^a-z]/g, '')}.com`;
    }
    
    // Assign shares (power law distribution)
    let shares: number;
    if (i < stakeholderCount * 0.05) {
      // Top 5% get 60% of shares
      shares = randomInt(100000, 500000);
    } else if (i < stakeholderCount * 0.20) {
      // Next 15% get 25%
      shares = randomInt(10000, 100000);
    } else {
      // Bottom 80% get 15%
      shares = randomInt(100, 10000);
    }
    totalShares += shares;
    
    // Assign security class (weighted toward common/options for individuals)
    let securityClass: SecurityClass;
    if (entityType === 'fund' || entityType === 'corporation') {
      securityClass = securityClasses[randomInt(0, 2)]; // Preferred
    } else if (entityType === 'individual' && Math.random() < 0.6) {
      securityClass = securityClasses[4]; // Options
    } else {
      securityClass = securityClasses[3]; // Common
    }
    
    // Wire alerts (5% of verified wires have alerts)
    let hasWireAlert = false;
    let alertType: string | undefined;
    if (wireStatus === 'verified' && Math.random() < 0.05) {
      hasWireAlert = true;
      alertType = ['bank_changed', 'holder_name_mismatch', 'post_verification_change'][randomInt(0, 2)];
      alertCount++;
    }
    
    // Calculate payout (will be recalculated by waterfall, this is estimate)
    const perShareCents = Math.floor(dealValueCents * 0.80 / (stakeholderCount * 5000)); // Rough estimate
    const payoutCents = shares * perShareCents;
    
    stakeholders.push({
      id: uuidv4(),
      dealId,
      legalName,
      normalizedName: legalName.toLowerCase().replace(/[^a-z0-9]/g, ''),
      entityType,
      email,
      taxFormStatus,
      taxFormType: taxFormStatus === 'verified' ? (entityType === 'individual' ? 'W-9' : 'W-8BEN-E') : undefined,
      wireStatus,
      kycStatus,
      securityClassId: securityClass.id,
      shares,
      payoutCents,
      hasWireAlert,
      alertType,
      bankName: wireStatus === 'verified' ? randomElement(bankNames) : undefined,
      accountLast4: wireStatus === 'verified' ? `${randomInt(1000, 9999)}` : undefined,
      createdAt: new Date(Date.now() - randomInt(0, 30 * 24 * 60 * 60 * 1000)) // Random date in last 30 days
    });
    
    // Progress logging for large datasets
    if ((i + 1) % 1000 === 0) {
      console.log(`Generated ${i + 1}/${stakeholderCount} stakeholders...`);
    }
  }
  
  // Generate funds flow items
  const fundsFlowItems: FundsFlowItem[] = [];
  let lineNumber = 1;
  
  // Sources
  const buyerEquityCents = Math.floor(dealValueCents * 0.70);
  const seniorDebtCents = Math.floor(dealValueCents * 0.30);
  
  fundsFlowItems.push({
    id: uuidv4(),
    versionId: fundsFlowVersionId,
    lineNumber: lineNumber++,
    category: 'source',
    itemType: 'buyer_equity',
    label: 'Buyer Equity Contribution',
    amountCents: buyerEquityCents,
    confirmationStatus: 'confirmed'
  });
  
  fundsFlowItems.push({
    id: uuidv4(),
    versionId: fundsFlowVersionId,
    lineNumber: lineNumber++,
    category: 'source',
    itemType: 'senior_debt',
    label: 'Senior Secured Term Loan',
    amountCents: seniorDebtCents,
    confirmationStatus: 'confirmed'
  });
  
  // Uses
  const shareholderProceedsCents = Math.floor(dealValueCents * 0.80);
  const debtPayoffCents = Math.floor(dealValueCents * 0.10);
  const legalFeesCents = Math.floor(dealValueCents * 0.02);
  const bankingFeesCents = Math.floor(dealValueCents * 0.01);
  const escrowCents = Math.floor(dealValueCents * 0.05);
  const workingCapitalCents = Math.floor(dealValueCents * 0.02);
  
  fundsFlowItems.push({
    id: uuidv4(),
    versionId: fundsFlowVersionId,
    lineNumber: lineNumber++,
    category: 'use',
    itemType: 'shareholder_distribution',
    label: 'Shareholder Proceeds',
    amountCents: shareholderProceedsCents,
    confirmationStatus: 'confirmed'
  });
  
  fundsFlowItems.push({
    id: uuidv4(),
    versionId: fundsFlowVersionId,
    lineNumber: lineNumber++,
    category: 'use',
    itemType: 'debt_payoff',
    label: 'Existing Debt Payoff',
    amountCents: debtPayoffCents,
    confirmationStatus: 'confirmed'
  });
  
  fundsFlowItems.push({
    id: uuidv4(),
    versionId: fundsFlowVersionId,
    lineNumber: lineNumber++,
    category: 'use',
    itemType: 'transaction_fee',
    label: 'Legal Fees',
    amountCents: legalFeesCents,
    confirmationStatus: 'confirmed'
  });
  
  fundsFlowItems.push({
    id: uuidv4(),
    versionId: fundsFlowVersionId,
    lineNumber: lineNumber++,
    category: 'use',
    itemType: 'transaction_fee',
    label: 'Investment Banking Fees',
    amountCents: bankingFeesCents,
    confirmationStatus: 'confirmed'
  });
  
  fundsFlowItems.push({
    id: uuidv4(),
    versionId: fundsFlowVersionId,
    lineNumber: lineNumber++,
    category: 'use',
    itemType: 'escrow_funding',
    label: 'Indemnity Escrow',
    amountCents: escrowCents,
    confirmationStatus: 'confirmed'
  });
  
  // Plug to balance
  const totalSources = buyerEquityCents + seniorDebtCents;
  const totalUsesBeforePlug = shareholderProceedsCents + debtPayoffCents + legalFeesCents + bankingFeesCents + escrowCents;
  const plugCents = totalSources - totalUsesBeforePlug;
  
  if (plugCents !== 0) {
    fundsFlowItems.push({
      id: uuidv4(),
      versionId: fundsFlowVersionId,
      lineNumber: lineNumber++,
      category: 'use',
      itemType: 'plug',
      label: 'Cash to Balance Sheet',
      amountCents: plugCents,
      confirmationStatus: 'estimated'
    });
  }
  
  const totalSourcesCents = fundsFlowItems
    .filter(i => i.category === 'source')
    .reduce((sum, i) => sum + i.amountCents, 0);
  
  const totalUsesCents = fundsFlowItems
    .filter(i => i.category === 'use')
    .reduce((sum, i) => sum + i.amountCents, 0);
  
  const endTime = performance.now();
  const generationTimeMs = endTime - startTime;
  
  return {
    dealId,
    dealName,
    stakeholders,
    securityClasses,
    fundsFlowItems,
    fundsFlowVersionId,
    summary: {
      totalStakeholders: stakeholderCount,
      verifiedCount,
      missingTaxCount,
      missingWireCount,
      kycPendingCount,
      alertCount,
      totalPayoutCents: stakeholders.reduce((sum, s) => sum + s.payoutCents, 0),
      totalSourcesCents,
      totalUsesCents,
      isBalanced: Math.abs(totalSourcesCents - totalUsesCents) <= 100
    },
    performanceMetrics: {
      generationTimeMs,
      stakeholdersPerSecond: Math.round(stakeholderCount / (generationTimeMs / 1000))
    }
  };
}

/**
 * Generate demo deal with 25 stakeholders (as per spec)
 */
export function generateDemoData(): ScaleTestResult {
  const result = generateScaleTestData(25, 'Project Falcon - TechCorp Acquisition');
  
  // Ensure we have the required blockers per spec:
  // - At least 3 missing tax forms
  // - At least 2 missing wires
  // - 1 wire name mismatch warning
  // - 1 post-verification wire change alert
  
  // Force some specific scenarios
  if (result.stakeholders.length >= 25) {
    // Ensure 3 missing tax forms
    result.stakeholders[20].taxFormStatus = 'missing';
    result.stakeholders[21].taxFormStatus = 'missing';
    result.stakeholders[22].taxFormStatus = 'missing';
    
    // Ensure 2 missing wires
    result.stakeholders[23].wireStatus = 'missing';
    result.stakeholders[24].wireStatus = 'missing';
    
    // Ensure 1 name mismatch
    result.stakeholders[5].hasWireAlert = true;
    result.stakeholders[5].alertType = 'holder_name_mismatch';
    
    // Ensure 1 post-verification change
    result.stakeholders[10].hasWireAlert = true;
    result.stakeholders[10].alertType = 'post_verification_change';
  }
  
  return result;
}

/**
 * Scale test tiers
 */
export const SCALE_TEST_TIERS = {
  TIER_1_STARTUP: { count: 500, name: 'Tier 1 - Startup Exit' },
  TIER_2_PE_ROLLUP: { count: 2000, name: 'Tier 2 - PE Roll-up' },
  TIER_3_STRESS: { count: 10000, name: 'Tier 3 - Stress Test' },
  TIER_4_BREAKING: { count: 50000, name: 'Tier 4 - Breaking Point' }
};

/**
 * Performance benchmark targets
 */
export const PERFORMANCE_TARGETS = {
  loadCommandCenter: { 25: 500, 500: 1000, 2000: 2000, 10000: 5000 }, // ms
  calculateWaterfall: { 25: 200, 500: 1000, 2000: 3000, 10000: 10000 }, // ms
  exportCsv: { 25: 100, 500: 500, 2000: 2000, 10000: 10000 }, // ms
  bankCsvImport: { 25: 500, 500: 2000, 2000: 10000, 10000: 60000 }, // ms
};

export type { Stakeholder, SecurityClass, FundsFlowItem, ScaleTestResult };
