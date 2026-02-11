/**
 * PIVT Cap Table Parser
 * Advanced structure detection, validation, and normalization
 * 
 * Handles:
 * - Multiple share classes (Common, Preferred Series A/B/C/D, Options, Warrants)
 * - Vesting schedules
 * - Liquidation preferences
 * - Participation rights
 * - Anti-dilution provisions
 * - Conversion ratios
 */

import { v4 as uuidv4 } from 'uuid';

// Share class types
export type ShareClassType = 
  | 'common'
  | 'preferred_seed'
  | 'preferred_a'
  | 'preferred_b'
  | 'preferred_c'
  | 'preferred_d'
  | 'options'
  | 'warrants'
  | 'rsu'
  | 'other';

// Holder types
export type HolderType = 
  | 'founder'
  | 'employee'
  | 'investor_institutional'
  | 'investor_angel'
  | 'advisor'
  | 'board_member'
  | 'trust'
  | 'entity'
  | 'other';

// Share class definition
export interface ShareClass {
  id: string;
  name: string;
  type: ShareClassType;
  
  // Basic info
  authorizedShares: number;
  issuedShares: number;
  outstandingShares: number;
  reservedShares: number;
  
  // Pricing
  originalIssuePrice: number;
  currentFMV?: number;
  
  // Liquidation
  liquidationPreference: number; // Multiple (e.g., 1x, 2x)
  liquidationPreferenceAmount: number; // Total $ amount
  participatingPreferred: boolean;
  participationCap?: number; // Multiple cap on participation
  
  // Conversion
  conversionRatio: number;
  autoConvertThreshold?: number; // IPO price threshold
  
  // Anti-dilution
  antiDilutionType: 'none' | 'broad_based_weighted_average' | 'narrow_based_weighted_average' | 'full_ratchet';
  
  // Dividends
  dividendRate?: number;
  dividendType?: 'cumulative' | 'non_cumulative';
  
  // Voting
  votesPerShare: number;
  
  // Seniority (lower = more senior)
  seniorityRank: number;
}

// Shareholder record
export interface Shareholder {
  id: string;
  name: string;
  normalizedName: string;
  type: HolderType;
  
  // Contact
  email?: string;
  phone?: string;
  address?: string;
  taxId?: string;
  
  // Holdings by class
  holdings: ShareholderHolding[];
  
  // Totals
  totalShares: number;
  totalVestedShares: number;
  totalUnvestedShares: number;
  ownershipPercent: number;
  fullyDilutedPercent: number;
  
  // Calculated payout (set during waterfall)
  estimatedPayout?: number;
  
  // Metadata
  isFounder: boolean;
  isEmployee: boolean;
  isInstitutional: boolean;
  joinDate?: string;
}

// Individual holding record
export interface ShareholderHolding {
  id: string;
  shareClassId: string;
  shareClassName: string;
  
  // Shares
  shares: number;
  vestedShares: number;
  unvestedShares: number;
  
  // Options/RSUs
  isOption: boolean;
  exercisePrice?: number;
  grantDate?: string;
  vestingStartDate?: string;
  vestingEndDate?: string;
  vestingSchedule?: VestingSchedule;
  
  // Calculated
  intrinsicValue?: number;
  costBasis?: number;
}

// Vesting schedule
export interface VestingSchedule {
  type: 'standard_4yr_1yr_cliff' | 'custom';
  totalMonths: number;
  cliffMonths: number;
  vestingFrequency: 'monthly' | 'quarterly' | 'annually';
  accelerationOnChange?: 'single_trigger' | 'double_trigger' | 'none';
}

// Full cap table model
export interface CapTable {
  id: string;
  dealId: string;
  version: number;
  versionName: string;
  asOfDate: string;
  
  // Company info
  companyName: string;
  companyValuation?: number;
  pricePerShare?: number;
  
  // Share classes
  shareClasses: ShareClass[];
  
  // Shareholders
  shareholders: Shareholder[];
  
  // Summary
  summary: CapTableSummary;
  
  // Validation
  validationStatus: 'valid' | 'warnings' | 'errors';
  validationIssues: ValidationIssue[];
  
  // Audit
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  source?: string;
}

// Cap table summary
export interface CapTableSummary {
  totalAuthorizedShares: number;
  totalIssuedShares: number;
  totalOutstandingShares: number;
  totalReservedShares: number;
  
  fullyDilutedShares: number;
  
  totalLiquidationPreference: number;
  
  byShareClass: {
    className: string;
    shares: number;
    percent: number;
    holders: number;
    liquidationPreference: number;
  }[];
  
  byHolderType: {
    type: HolderType;
    shares: number;
    percent: number;
    holders: number;
  }[];
  
  topHolders: {
    name: string;
    shares: number;
    percent: number;
  }[];
}

// Validation issue
export interface ValidationIssue {
  id: string;
  severity: 'error' | 'warning' | 'info';
  category: 'ownership' | 'shares' | 'vesting' | 'preference' | 'data_quality';
  field?: string;
  shareholderId?: string;
  shareClassId?: string;
  message: string;
  suggestion?: string;
  autoFixable: boolean;
}

/**
 * Normalize shareholder name for matching
 */
export function normalizeName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/\b(llc|inc|corp|ltd|lp|llp|trust|fund|partners|holdings|ventures|capital)\b/gi, '')
    .trim();
}

/**
 * Detect holder type from name
 */
export function detectHolderType(name: string): HolderType {
  const lower = name.toLowerCase();
  
  // Institutional patterns
  if (lower.match(/\b(ventures|capital|partners|fund|lp|llp|investment|holdings)\b/)) {
    return 'investor_institutional';
  }
  
  // Trust patterns
  if (lower.match(/\b(trust|estate|family)\b/)) {
    return 'trust';
  }
  
  // Entity patterns
  if (lower.match(/\b(llc|inc|corp|ltd|company|co\.|gmbh|ag|sa)\b/)) {
    return 'entity';
  }
  
  // Default to other (will be refined with additional data)
  return 'other';
}

/**
 * Detect share class type from name
 */
export function detectShareClassType(name: string): ShareClassType {
  const lower = name.toLowerCase();
  
  if (lower.includes('series d') || lower.includes('d preferred')) return 'preferred_d';
  if (lower.includes('series c') || lower.includes('c preferred')) return 'preferred_c';
  if (lower.includes('series b') || lower.includes('b preferred')) return 'preferred_b';
  if (lower.includes('series a') || lower.includes('a preferred')) return 'preferred_a';
  if (lower.includes('seed') && lower.includes('preferred')) return 'preferred_seed';
  if (lower.includes('warrant')) return 'warrants';
  if (lower.includes('option') || lower.includes('iso') || lower.includes('nso')) return 'options';
  if (lower.includes('rsu') || lower.includes('restricted stock unit')) return 'rsu';
  if (lower.includes('common')) return 'common';
  if (lower.includes('preferred')) return 'preferred_a'; // Default preferred
  
  return 'other';
}

/**
 * Get seniority rank for share class (lower = more senior)
 */
export function getSeniorityRank(type: ShareClassType): number {
  const ranks: Record<ShareClassType, number> = {
    preferred_d: 10,
    preferred_c: 20,
    preferred_b: 30,
    preferred_a: 40,
    preferred_seed: 50,
    warrants: 80,
    common: 100,
    options: 110,
    rsu: 120,
    other: 90,
  };
  return ranks[type] || 90;
}

/**
 * Create default share class
 */
export function createShareClass(
  name: string,
  issuedShares: number,
  options?: Partial<ShareClass>
): ShareClass {
  const type = detectShareClassType(name);
  
  return {
    id: uuidv4(),
    name,
    type,
    authorizedShares: issuedShares * 1.2, // Default 20% buffer
    issuedShares,
    outstandingShares: issuedShares,
    reservedShares: 0,
    originalIssuePrice: options?.originalIssuePrice || 0,
    liquidationPreference: type.startsWith('preferred') ? 1 : 0,
    liquidationPreferenceAmount: 0,
    participatingPreferred: false,
    conversionRatio: 1,
    antiDilutionType: type.startsWith('preferred') ? 'broad_based_weighted_average' : 'none',
    votesPerShare: 1,
    seniorityRank: getSeniorityRank(type),
    ...options,
  };
}

/**
 * Validate cap table
 */
export function validateCapTable(capTable: CapTable): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  
  // 1. Check ownership totals
  const totalOwnership = capTable.shareholders.reduce((sum, s) => sum + s.ownershipPercent, 0);
  if (Math.abs(totalOwnership - 100) > 0.1) {
    issues.push({
      id: uuidv4(),
      severity: totalOwnership > 100 ? 'error' : 'warning',
      category: 'ownership',
      message: `Total ownership is ${totalOwnership.toFixed(2)}%, expected 100%`,
      suggestion: totalOwnership > 100 
        ? 'Check for duplicate shareholders or calculation errors'
        : 'There may be unaccounted shares or treasury stock',
      autoFixable: false,
    });
  }
  
  // 2. Check share counts
  for (const shareClass of capTable.shareClasses) {
    const holdersShares = capTable.shareholders
      .flatMap(s => s.holdings)
      .filter(h => h.shareClassId === shareClass.id)
      .reduce((sum, h) => sum + h.shares, 0);
    
    if (Math.abs(holdersShares - shareClass.outstandingShares) > 1) {
      issues.push({
        id: uuidv4(),
        severity: 'error',
        category: 'shares',
        shareClassId: shareClass.id,
        message: `${shareClass.name}: Holder shares (${holdersShares.toLocaleString()}) don't match outstanding (${shareClass.outstandingShares.toLocaleString()})`,
        suggestion: 'Reconcile share counts between cap table and individual holdings',
        autoFixable: true,
      });
    }
    
    if (shareClass.issuedShares > shareClass.authorizedShares) {
      issues.push({
        id: uuidv4(),
        severity: 'error',
        category: 'shares',
        shareClassId: shareClass.id,
        message: `${shareClass.name}: Issued shares exceed authorized shares`,
        suggestion: 'Increase authorized shares or verify issued count',
        autoFixable: false,
      });
    }
  }
  
  // 3. Check for duplicate shareholders
  const normalizedNames = new Map<string, string[]>();
  for (const shareholder of capTable.shareholders) {
    const normalized = shareholder.normalizedName;
    const existing = normalizedNames.get(normalized) || [];
    existing.push(shareholder.name);
    normalizedNames.set(normalized, existing);
  }
  
  for (const [normalized, names] of normalizedNames) {
    if (names.length > 1) {
      issues.push({
        id: uuidv4(),
        severity: 'warning',
        category: 'data_quality',
        message: `Possible duplicate shareholders: ${names.join(', ')}`,
        suggestion: 'Verify if these are the same entity and consolidate if needed',
        autoFixable: false,
      });
    }
  }
  
  // 4. Check vesting
  for (const shareholder of capTable.shareholders) {
    for (const holding of shareholder.holdings) {
      if (holding.isOption && !holding.exercisePrice) {
        issues.push({
          id: uuidv4(),
          severity: 'warning',
          category: 'vesting',
          shareholderId: shareholder.id,
          message: `${shareholder.name}: Option grant missing exercise price`,
          suggestion: 'Add exercise price for accurate waterfall calculation',
          autoFixable: false,
        });
      }
      
      if (holding.vestedShares + holding.unvestedShares !== holding.shares) {
        issues.push({
          id: uuidv4(),
          severity: 'warning',
          category: 'vesting',
          shareholderId: shareholder.id,
          message: `${shareholder.name}: Vested + unvested doesn't equal total shares`,
          suggestion: 'Verify vesting schedule calculations',
          autoFixable: true,
        });
      }
    }
  }
  
  // 5. Check liquidation preferences
  const totalLiqPref = capTable.shareClasses.reduce((sum, sc) => sum + sc.liquidationPreferenceAmount, 0);
  if (capTable.companyValuation && totalLiqPref > capTable.companyValuation) {
    issues.push({
      id: uuidv4(),
      severity: 'warning',
      category: 'preference',
      message: `Total liquidation preference ($${(totalLiqPref / 1e6).toFixed(1)}M) exceeds company valuation ($${(capTable.companyValuation / 1e6).toFixed(1)}M)`,
      suggestion: 'Common shareholders may receive nothing in a sale at current valuation',
      autoFixable: false,
    });
  }
  
  // 6. Check for missing emails
  const missingEmails = capTable.shareholders.filter(s => !s.email);
  if (missingEmails.length > 0) {
    issues.push({
      id: uuidv4(),
      severity: 'info',
      category: 'data_quality',
      message: `${missingEmails.length} shareholders missing email addresses`,
      suggestion: 'Collect emails for portal invitations and payment notifications',
      autoFixable: false,
    });
  }
  
  return issues;
}

/**
 * Calculate cap table summary
 */
export function calculateSummary(capTable: CapTable): CapTableSummary {
  const byShareClass: CapTableSummary['byShareClass'] = [];
  const byHolderType: Map<HolderType, { shares: number; holders: Set<string> }> = new Map();
  
  // Calculate by share class
  for (const shareClass of capTable.shareClasses) {
    const classHoldings = capTable.shareholders
      .flatMap(s => s.holdings)
      .filter(h => h.shareClassId === shareClass.id);
    
    const shares = classHoldings.reduce((sum, h) => sum + h.shares, 0);
    const holders = new Set(classHoldings.map(h => h.id)).size;
    
    byShareClass.push({
      className: shareClass.name,
      shares,
      percent: 0, // Calculated after
      holders,
      liquidationPreference: shareClass.liquidationPreferenceAmount,
    });
  }
  
  // Calculate by holder type
  for (const shareholder of capTable.shareholders) {
    const existing = byHolderType.get(shareholder.type) || { shares: 0, holders: new Set() };
    existing.shares += shareholder.totalShares;
    existing.holders.add(shareholder.id);
    byHolderType.set(shareholder.type, existing);
  }
  
  // Calculate totals
  const totalOutstanding = capTable.shareClasses.reduce((sum, sc) => sum + sc.outstandingShares, 0);
  const fullyDiluted = capTable.shareClasses.reduce((sum, sc) => sum + sc.issuedShares, 0);
  
  // Update percentages
  for (const item of byShareClass) {
    item.percent = totalOutstanding > 0 ? (item.shares / totalOutstanding) * 100 : 0;
  }
  
  // Top holders
  const topHolders = [...capTable.shareholders]
    .sort((a, b) => b.totalShares - a.totalShares)
    .slice(0, 10)
    .map(s => ({
      name: s.name,
      shares: s.totalShares,
      percent: s.ownershipPercent,
    }));
  
  return {
    totalAuthorizedShares: capTable.shareClasses.reduce((sum, sc) => sum + sc.authorizedShares, 0),
    totalIssuedShares: capTable.shareClasses.reduce((sum, sc) => sum + sc.issuedShares, 0),
    totalOutstandingShares: totalOutstanding,
    totalReservedShares: capTable.shareClasses.reduce((sum, sc) => sum + sc.reservedShares, 0),
    fullyDilutedShares: fullyDiluted,
    totalLiquidationPreference: capTable.shareClasses.reduce((sum, sc) => sum + sc.liquidationPreferenceAmount, 0),
    byShareClass,
    byHolderType: Array.from(byHolderType.entries()).map(([type, data]) => ({
      type,
      shares: data.shares,
      percent: totalOutstanding > 0 ? (data.shares / totalOutstanding) * 100 : 0,
      holders: data.holders.size,
    })),
    topHolders,
  };
}

/**
 * Create cap table from parsed data
 */
export function createCapTableFromParsed(
  dealId: string,
  companyName: string,
  parsedRows: Array<{
    name: string;
    shareClass: string;
    shares: number;
    percent: number;
    email?: string;
    vestedShares?: number;
    unvestedShares?: number;
    exercisePrice?: number;
  }>
): CapTable {
  const id = uuidv4();
  const shareClassMap = new Map<string, ShareClass>();
  const shareholderMap = new Map<string, Shareholder>();
  
  // First pass: identify share classes
  for (const row of parsedRows) {
    if (!shareClassMap.has(row.shareClass)) {
      shareClassMap.set(row.shareClass, createShareClass(row.shareClass, 0));
    }
  }
  
  // Second pass: create shareholders and holdings
  for (const row of parsedRows) {
    const normalizedName = normalizeName(row.name);
    let shareholder = shareholderMap.get(normalizedName);
    
    if (!shareholder) {
      shareholder = {
        id: uuidv4(),
        name: row.name,
        normalizedName,
        type: detectHolderType(row.name),
        email: row.email,
        holdings: [],
        totalShares: 0,
        totalVestedShares: 0,
        totalUnvestedShares: 0,
        ownershipPercent: 0,
        fullyDilutedPercent: 0,
        isFounder: false,
        isEmployee: false,
        isInstitutional: detectHolderType(row.name) === 'investor_institutional',
      };
      shareholderMap.set(normalizedName, shareholder);
    }
    
    const shareClass = shareClassMap.get(row.shareClass)!;
    const isOption = shareClass.type === 'options' || shareClass.type === 'rsu';
    
    const holding: ShareholderHolding = {
      id: uuidv4(),
      shareClassId: shareClass.id,
      shareClassName: row.shareClass,
      shares: row.shares,
      vestedShares: row.vestedShares ?? row.shares,
      unvestedShares: row.unvestedShares ?? 0,
      isOption,
      exercisePrice: row.exercisePrice,
    };
    
    shareholder.holdings.push(holding);
    shareholder.totalShares += row.shares;
    shareholder.totalVestedShares += holding.vestedShares;
    shareholder.totalUnvestedShares += holding.unvestedShares;
    shareholder.ownershipPercent += row.percent;
    
    // Update share class totals
    shareClass.issuedShares += row.shares;
    shareClass.outstandingShares += row.shares;
  }
  
  const shareClasses = Array.from(shareClassMap.values())
    .sort((a, b) => a.seniorityRank - b.seniorityRank);
  
  const shareholders = Array.from(shareholderMap.values())
    .sort((a, b) => b.totalShares - a.totalShares);
  
  // Calculate fully diluted percentages
  const totalShares = shareholders.reduce((sum, s) => sum + s.totalShares, 0);
  for (const shareholder of shareholders) {
    shareholder.fullyDilutedPercent = totalShares > 0 
      ? (shareholder.totalShares / totalShares) * 100 
      : 0;
  }
  
  const capTable: CapTable = {
    id,
    dealId,
    version: 1,
    versionName: 'Initial Import',
    asOfDate: new Date().toISOString().split('T')[0],
    companyName,
    shareClasses,
    shareholders,
    summary: {} as CapTableSummary, // Calculated below
    validationStatus: 'valid',
    validationIssues: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  
  // Calculate summary
  capTable.summary = calculateSummary(capTable);
  
  // Validate
  capTable.validationIssues = validateCapTable(capTable);
  capTable.validationStatus = capTable.validationIssues.some(i => i.severity === 'error')
    ? 'errors'
    : capTable.validationIssues.some(i => i.severity === 'warning')
    ? 'warnings'
    : 'valid';
  
  return capTable;
}

export default {
  normalizeName,
  detectHolderType,
  detectShareClassType,
  getSeniorityRank,
  createShareClass,
  validateCapTable,
  calculateSummary,
  createCapTableFromParsed,
};
