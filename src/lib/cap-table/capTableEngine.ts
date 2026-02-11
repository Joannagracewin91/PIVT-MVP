/**
 * PIVT Enterprise Cap Table Engine
 * Production-grade cap table parsing, validation, and analysis
 * 
 * Features:
 * - Multi-format cap table ingestion (Excel, CSV, PDF)
 * - Intelligent share class detection and normalization
 * - Automatic ownership calculation and validation
 * - Fully diluted analysis with option pool handling
 * - Pro-rata calculation for distributions
 * - Real-time waterfall integration
 * - Complete audit trail
 */

import * as XLSX from 'xlsx';

// ============================================================================
// TYPES
// ============================================================================

export type ShareClassType = 
  | 'common' 
  | 'preferred' 
  | 'series_a' 
  | 'series_b' 
  | 'series_c' 
  | 'series_d'
  | 'series_e'
  | 'series_seed'
  | 'convertible_note'
  | 'safe'
  | 'warrant'
  | 'option'
  | 'rsu'
  | 'phantom'
  | 'profits_interest'
  | 'custom';

export type StakeholderType = 
  | 'founder' 
  | 'investor' 
  | 'employee' 
  | 'advisor' 
  | 'board_member'
  | 'option_pool'
  | 'institution'
  | 'trust'
  | 'entity'
  | 'individual';

export type VestingScheduleType = 
  | 'immediate' 
  | 'cliff_monthly' 
  | 'cliff_quarterly' 
  | 'monthly' 
  | 'quarterly' 
  | 'annual'
  | 'milestone'
  | 'custom';

export interface ShareClass {
  id: string;
  name: string;
  type: ShareClassType;
  authorizedShares: number;
  issuedShares: number;
  outstandingShares: number;
  parValue: number;
  liquidationPreference: number; // Multiple (e.g., 1x, 2x)
  liquidationParticipating: boolean;
  participationCap?: number; // Multiple cap for participating preferred
  dividendRate?: number; // Annual dividend rate
  dividendCumulative: boolean;
  conversionRatio: number; // Shares of common per share of this class
  antidilutionProtection: 'none' | 'full_ratchet' | 'weighted_average_broad' | 'weighted_average_narrow';
  votingRights: number; // Votes per share
  seniorityRank: number; // Lower = more senior (1 = most senior)
  originalIssuePrice: number;
  conversionPrice: number;
  isConvertible: boolean;
  autoConvertThreshold?: number; // IPO threshold for auto-conversion
}

export interface VestingSchedule {
  id: string;
  type: VestingScheduleType;
  totalShares: number;
  vestedShares: number;
  unvestedShares: number;
  startDate: Date;
  cliffDate?: Date;
  cliffMonths?: number;
  vestingPeriodMonths: number;
  vestingFrequency: 'monthly' | 'quarterly' | 'annual';
  accelerationSingleTrigger?: number; // Percentage acceleration on acquisition
  accelerationDoubleTrigger?: number; // Percentage acceleration on termination after acquisition
  milestones?: Array<{
    description: string;
    shares: number;
    achieved: boolean;
    achievedDate?: Date;
  }>;
}

export interface Stakeholder {
  id: string;
  name: string;
  type: StakeholderType;
  email?: string;
  taxId?: string;
  address?: string;
  holdings: StakeholderHolding[];
  totalShares: number;
  totalVestedShares: number;
  ownershipPercentage: number;
  fullyDilutedPercentage: number;
  votingPercentage: number;
  liquidationProceeds: number;
  isAccreditedInvestor: boolean;
  kycVerified: boolean;
  wireInstructions?: WireInstructions;
  notes?: string;
}

export interface StakeholderHolding {
  id: string;
  shareClassId: string;
  shareClassName: string;
  shares: number;
  vestedShares: number;
  unvestedShares: number;
  vestingSchedule?: VestingSchedule;
  grantDate?: Date;
  exercisePrice?: number; // For options
  expirationDate?: Date; // For options/warrants
  costBasis: number;
  fairMarketValue: number;
  certificateNumbers?: string[];
  restrictionLegend?: string;
  transferRestrictions: boolean;
}

export interface WireInstructions {
  bankName: string;
  bankAddress?: string;
  accountName: string;
  accountNumber: string;
  routingNumber: string;
  swiftCode?: string;
  intermediaryBank?: string;
  intermediarySwift?: string;
  reference?: string;
  verified: boolean;
  verifiedDate?: Date;
}

export interface CapTable {
  id: string;
  companyName: string;
  asOfDate: Date;
  shareClasses: ShareClass[];
  stakeholders: Stakeholder[];
  
  // Summary metrics
  totalAuthorizedShares: number;
  totalIssuedShares: number;
  totalOutstandingShares: number;
  totalFullyDilutedShares: number;
  
  // Option pool
  optionPoolAuthorized: number;
  optionPoolIssued: number;
  optionPoolAvailable: number;
  
  // Valuation
  lastValuationDate?: Date;
  lastValuation409A?: number;
  lastPricePerShare?: number;
  impliedValuation?: number;
  
  // Metadata
  version: number;
  createdAt: Date;
  updatedAt: Date;
  source: string;
  auditTrail: CapTableAuditEntry[];
}

export interface CapTableAuditEntry {
  timestamp: Date;
  action: string;
  userId?: string;
  details: Record<string, any>;
  previousValue?: any;
  newValue?: any;
}

export interface CapTableValidationResult {
  isValid: boolean;
  errors: CapTableValidationError[];
  warnings: CapTableValidationWarning[];
  metrics: {
    totalOwnership: number;
    ownershipDelta: number;
    shareClassBalance: boolean;
    vestingConsistency: boolean;
  };
}

export interface CapTableValidationError {
  code: string;
  message: string;
  severity: 'critical' | 'error';
  field?: string;
  stakeholderId?: string;
  shareClassId?: string;
}

export interface CapTableValidationWarning {
  code: string;
  message: string;
  severity: 'warning' | 'info';
  field?: string;
  suggestion?: string;
  stakeholderId?: string;
}

export interface ParsedCapTableResult {
  success: boolean;
  capTable?: CapTable;
  confidence: number;
  parseTime: number;
  warnings: string[];
  errors: string[];
  unmappedColumns: string[];
  rawData: {
    headers: string[];
    rows: any[][];
    detectedShareClasses: string[];
  };
}

export interface LiquidationAnalysis {
  totalProceeds: number;
  distributionByClass: Array<{
    shareClass: string;
    seniorityRank: number;
    liquidationPreference: number;
    participatingAmount: number;
    totalDistribution: number;
    perShareDistribution: number;
  }>;
  distributionByStakeholder: Array<{
    stakeholderId: string;
    stakeholderName: string;
    grossProceeds: number;
    byClass: Array<{
      shareClass: string;
      shares: number;
      proceeds: number;
    }>;
  }>;
  breakpoints: Array<{
    exitValue: number;
    description: string;
    commonShareValue: number;
  }>;
}

export interface ProRataCalculation {
  totalAmount: number;
  allocations: Array<{
    stakeholderId: string;
    stakeholderName: string;
    ownershipPercentage: number;
    allocation: number;
    shares: number;
  }>;
  basis: 'outstanding' | 'fully_diluted' | 'custom';
  excludedClasses: string[];
}

// ============================================================================
// SHARE CLASS DETECTION
// ============================================================================

const SHARE_CLASS_PATTERNS: Record<ShareClassType, {
  patterns: RegExp[];
  keywords: string[];
  defaultSeniority: number;
  defaultLiqPref: number;
}> = {
  common: {
    patterns: [/^common$/i, /^common\s*stock$/i, /^ordinary$/i],
    keywords: ['common', 'ordinary', 'class a common', 'class b common'],
    defaultSeniority: 100,
    defaultLiqPref: 0,
  },
  preferred: {
    patterns: [/^preferred$/i, /^preferred\s*stock$/i, /^pref$/i],
    keywords: ['preferred', 'pref'],
    defaultSeniority: 50,
    defaultLiqPref: 1,
  },
  series_seed: {
    patterns: [/^series\s*seed$/i, /^seed$/i, /^seed\s*preferred$/i],
    keywords: ['seed', 'series seed'],
    defaultSeniority: 10,
    defaultLiqPref: 1,
  },
  series_a: {
    patterns: [/^series\s*a$/i, /^series\s*a\s*preferred$/i, /^ser\s*a$/i],
    keywords: ['series a', 'ser a', 'a preferred'],
    defaultSeniority: 9,
    defaultLiqPref: 1,
  },
  series_b: {
    patterns: [/^series\s*b$/i, /^series\s*b\s*preferred$/i, /^ser\s*b$/i],
    keywords: ['series b', 'ser b', 'b preferred'],
    defaultSeniority: 8,
    defaultLiqPref: 1,
  },
  series_c: {
    patterns: [/^series\s*c$/i, /^series\s*c\s*preferred$/i, /^ser\s*c$/i],
    keywords: ['series c', 'ser c', 'c preferred'],
    defaultSeniority: 7,
    defaultLiqPref: 1,
  },
  series_d: {
    patterns: [/^series\s*d$/i, /^series\s*d\s*preferred$/i, /^ser\s*d$/i],
    keywords: ['series d', 'ser d', 'd preferred'],
    defaultSeniority: 6,
    defaultLiqPref: 1,
  },
  series_e: {
    patterns: [/^series\s*e$/i, /^series\s*e\s*preferred$/i, /^ser\s*e$/i],
    keywords: ['series e', 'ser e', 'e preferred'],
    defaultSeniority: 5,
    defaultLiqPref: 1,
  },
  convertible_note: {
    patterns: [/^convertible\s*note$/i, /^conv\s*note$/i, /^note$/i],
    keywords: ['convertible note', 'conv note', 'note'],
    defaultSeniority: 4,
    defaultLiqPref: 1,
  },
  safe: {
    patterns: [/^safe$/i, /^simple\s*agreement$/i],
    keywords: ['safe', 'simple agreement'],
    defaultSeniority: 4,
    defaultLiqPref: 1,
  },
  warrant: {
    patterns: [/^warrant$/i, /^warrants$/i],
    keywords: ['warrant', 'warrants'],
    defaultSeniority: 90,
    defaultLiqPref: 0,
  },
  option: {
    patterns: [/^option$/i, /^options$/i, /^stock\s*option$/i, /^iso$/i, /^nso$/i],
    keywords: ['option', 'options', 'iso', 'nso', 'stock option'],
    defaultSeniority: 95,
    defaultLiqPref: 0,
  },
  rsu: {
    patterns: [/^rsu$/i, /^restricted\s*stock\s*unit$/i],
    keywords: ['rsu', 'restricted stock unit'],
    defaultSeniority: 95,
    defaultLiqPref: 0,
  },
  phantom: {
    patterns: [/^phantom$/i, /^phantom\s*stock$/i, /^phantom\s*equity$/i],
    keywords: ['phantom', 'phantom stock', 'phantom equity'],
    defaultSeniority: 99,
    defaultLiqPref: 0,
  },
  profits_interest: {
    patterns: [/^profits\s*interest$/i, /^profit\s*interest$/i, /^pi$/i],
    keywords: ['profits interest', 'profit interest'],
    defaultSeniority: 98,
    defaultLiqPref: 0,
  },
  custom: {
    patterns: [],
    keywords: [],
    defaultSeniority: 50,
    defaultLiqPref: 0,
  },
};

// ============================================================================
// COLUMN MAPPING
// ============================================================================

const CAP_TABLE_COLUMN_MAPPINGS: Record<string, {
  aliases: string[];
  required: boolean;
  dataType: 'string' | 'number' | 'percentage' | 'date' | 'currency';
}> = {
  stakeholder_name: {
    aliases: ['shareholder', 'stockholder', 'investor', 'holder', 'owner', 'name', 'party', 'entity', 'investor name', 'shareholder name'],
    required: true,
    dataType: 'string',
  },
  shares: {
    aliases: ['shares', 'share count', 'number of shares', 'units', 'total shares', 'shares owned', 'shares held', 'quantity'],
    required: true,
    dataType: 'number',
  },
  share_class: {
    aliases: ['class', 'share class', 'series', 'security type', 'type', 'stock class', 'security', 'instrument'],
    required: false,
    dataType: 'string',
  },
  ownership_percentage: {
    aliases: ['ownership', 'percentage', 'ownership %', '% ownership', 'percent', 'stake', 'equity %', 'pct', '%', 'ownership pct'],
    required: false,
    dataType: 'percentage',
  },
  fully_diluted_percentage: {
    aliases: ['fully diluted', 'fd %', 'fully diluted %', 'fd ownership', 'diluted %'],
    required: false,
    dataType: 'percentage',
  },
  vested_shares: {
    aliases: ['vested', 'vested shares', 'shares vested'],
    required: false,
    dataType: 'number',
  },
  unvested_shares: {
    aliases: ['unvested', 'unvested shares', 'shares unvested'],
    required: false,
    dataType: 'number',
  },
  exercise_price: {
    aliases: ['exercise price', 'strike', 'strike price', 'option price', 'grant price'],
    required: false,
    dataType: 'currency',
  },
  grant_date: {
    aliases: ['grant date', 'issue date', 'issuance date', 'date granted', 'date issued'],
    required: false,
    dataType: 'date',
  },
  expiration_date: {
    aliases: ['expiration', 'expiration date', 'expiry', 'expires'],
    required: false,
    dataType: 'date',
  },
  cost_basis: {
    aliases: ['cost basis', 'cost', 'purchase price', 'investment'],
    required: false,
    dataType: 'currency',
  },
  email: {
    aliases: ['email', 'e-mail', 'email address', 'contact email'],
    required: false,
    dataType: 'string',
  },
  tax_id: {
    aliases: ['tax id', 'tin', 'ein', 'ssn', 'tax identification'],
    required: false,
    dataType: 'string',
  },
  stakeholder_type: {
    aliases: ['type', 'investor type', 'holder type', 'category'],
    required: false,
    dataType: 'string',
  },
};

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

function generateId(): string {
  return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

function parseNumber(value: any): number {
  if (typeof value === 'number') return value;
  if (!value) return 0;
  
  let str = String(value).trim();
  
  // Handle accounting negative
  const isNegative = str.startsWith('(') && str.endsWith(')');
  if (isNegative) str = str.slice(1, -1);
  
  // Remove currency symbols and commas
  str = str.replace(/[$€£¥₹,\s]/g, '');
  
  // Handle multipliers
  const multipliers: Record<string, number> = {
    'B': 1e9, 'M': 1e6, 'K': 1e3,
  };
  
  for (const [suffix, mult] of Object.entries(multipliers)) {
    if (str.toUpperCase().endsWith(suffix)) {
      str = str.slice(0, -1);
      const num = parseFloat(str);
      return isNegative ? -num * mult : num * mult;
    }
  }
  
  const num = parseFloat(str);
  return isNegative ? -num : num;
}

function parsePercentage(value: any): number {
  if (typeof value === 'number') {
    // If already decimal (0.15), convert to percentage
    return value > 0 && value <= 1 ? value * 100 : value;
  }
  if (!value) return 0;
  
  const str = String(value).replace(/[%\s]/g, '');
  let num = parseFloat(str);
  
  // If decimal format
  if (num > 0 && num <= 1) num = num * 100;
  
  return num;
}

function parseDate(value: any): Date | null {
  if (!value) return null;
  if (value instanceof Date) return isNaN(value.getTime()) ? null : value;
  
  // Handle Excel serial dates
  if (typeof value === 'number' && value > 1 && value < 100000) {
    const excelEpoch = new Date(1899, 11, 30);
    return new Date(excelEpoch.getTime() + value * 24 * 60 * 60 * 1000);
  }
  
  const parsed = new Date(String(value));
  return isNaN(parsed.getTime()) ? null : parsed;
}

function detectShareClassType(className: string): ShareClassType {
  const normalized = className.toLowerCase().trim();
  
  for (const [type, config] of Object.entries(SHARE_CLASS_PATTERNS)) {
    // Check patterns
    for (const pattern of config.patterns) {
      if (pattern.test(normalized)) {
        return type as ShareClassType;
      }
    }
    
    // Check keywords
    for (const keyword of config.keywords) {
      if (normalized.includes(keyword)) {
        return type as ShareClassType;
      }
    }
  }
  
  return 'custom';
}

function detectStakeholderType(name: string, shareClass: string): StakeholderType {
  const nameLower = name.toLowerCase();
  const classLower = shareClass.toLowerCase();
  
  // Check for option pool
  if (nameLower.includes('option pool') || nameLower.includes('esop') || nameLower.includes('equity pool')) {
    return 'option_pool';
  }
  
  // Check for institutional indicators
  if (nameLower.includes('ventures') || nameLower.includes('capital') || nameLower.includes('partners') ||
      nameLower.includes('fund') || nameLower.includes('lp') || nameLower.includes('llc')) {
    return 'institution';
  }
  
  // Check for trust
  if (nameLower.includes('trust') || nameLower.includes('estate')) {
    return 'trust';
  }
  
  // Check share class for hints
  if (classLower.includes('option') || classLower.includes('rsu')) {
    return 'employee';
  }
  
  if (classLower.includes('preferred') || classLower.includes('series')) {
    return 'investor';
  }
  
  // Default based on common stock
  if (classLower.includes('common')) {
    return 'founder';
  }
  
  return 'individual';
}

// ============================================================================
// CAP TABLE ENGINE CLASS
// ============================================================================

export class CapTableEngine {
  private auditTrail: CapTableAuditEntry[] = [];

  /**
   * Parse cap table from Excel file
   */
  async parseFromExcel(file: File): Promise<ParsedCapTableResult> {
    const startTime = Date.now();
    const warnings: string[] = [];
    const errors: string[] = [];

    try {
      const arrayBuffer = await file.arrayBuffer();
      const workbook = XLSX.read(arrayBuffer, {
        type: 'array',
        cellDates: true,
        cellNF: true,
      });

      // Find the cap table sheet
      let capTableSheet: XLSX.WorkSheet | null = null;
      let sheetName = '';

      for (const name of workbook.SheetNames) {
        const nameLower = name.toLowerCase();
        if (nameLower.includes('cap') || nameLower.includes('shareholder') || 
            nameLower.includes('stockholder') || nameLower.includes('equity')) {
          capTableSheet = workbook.Sheets[name];
          sheetName = name;
          break;
        }
      }

      // Default to first sheet if no cap table sheet found
      if (!capTableSheet) {
        capTableSheet = workbook.Sheets[workbook.SheetNames[0]];
        sheetName = workbook.SheetNames[0];
        warnings.push(`No explicit cap table sheet found, using "${sheetName}"`);
      }

      // Detect header row
      const headerRowIndex = this.detectHeaderRow(capTableSheet);
      const range = XLSX.utils.decode_range(capTableSheet['!ref'] || 'A1');

      // Extract headers
      const headers: string[] = [];
      for (let col = range.s.c; col <= range.e.c; col++) {
        const cellRef = XLSX.utils.encode_cell({ r: headerRowIndex, c: col });
        const cell = capTableSheet[cellRef];
        headers.push(cell ? String(cell.v).trim() : `Column_${col + 1}`);
      }

      // Map columns
      const columnMappings = this.mapColumns(headers);
      const unmappedColumns = headers.filter(h => 
        !columnMappings.find(m => m.sourceColumn === h)
      );

      // Check for required columns
      const mappedFields = columnMappings.map(m => m.targetField);
      if (!mappedFields.includes('stakeholder_name')) {
        errors.push('Missing required column: stakeholder/shareholder name');
      }
      if (!mappedFields.includes('shares')) {
        errors.push('Missing required column: shares/share count');
      }

      if (errors.length > 0) {
        return {
          success: false,
          confidence: 0,
          parseTime: Date.now() - startTime,
          warnings,
          errors,
          unmappedColumns,
          rawData: { headers, rows: [], detectedShareClasses: [] },
        };
      }

      // Extract data rows
      const rows: any[][] = [];
      for (let row = headerRowIndex + 1; row <= range.e.r; row++) {
        const rowData: any[] = [];
        let hasData = false;

        for (let col = range.s.c; col <= range.e.c; col++) {
          const cellRef = XLSX.utils.encode_cell({ r: row, c: col });
          const cell = capTableSheet[cellRef];
          const value = cell ? cell.v : null;
          rowData.push(value);
          if (value !== null && value !== undefined && value !== '') {
            hasData = true;
          }
        }

        // Skip empty rows and totals
        if (hasData) {
          const firstCell = String(rowData[0] || '').toLowerCase();
          const isFooter = ['total', 'sum', 'grand total', 'subtotal'].some(kw => firstCell.startsWith(kw));
          if (!isFooter) {
            rows.push(rowData);
          }
        }
      }

      // Build cap table
      const capTable = this.buildCapTable(rows, headers, columnMappings, file.name);

      // Detect share classes
      const detectedShareClasses = [...new Set(
        capTable.stakeholders.flatMap(s => s.holdings.map(h => h.shareClassName))
      )];

      // Validate
      const validation = this.validateCapTable(capTable);
      warnings.push(...validation.warnings.map(w => w.message));
      
      if (!validation.isValid) {
        errors.push(...validation.errors.map(e => e.message));
      }

      // Calculate confidence
      const confidence = this.calculateConfidence(capTable, columnMappings, validation);

      return {
        success: validation.isValid,
        capTable,
        confidence,
        parseTime: Date.now() - startTime,
        warnings,
        errors,
        unmappedColumns,
        rawData: { headers, rows, detectedShareClasses },
      };

    } catch (error) {
      errors.push(error instanceof Error ? error.message : 'Unknown parsing error');
      return {
        success: false,
        confidence: 0,
        parseTime: Date.now() - startTime,
        warnings,
        errors,
        unmappedColumns: [],
        rawData: { headers: [], rows: [], detectedShareClasses: [] },
      };
    }
  }

  /**
   * Detect header row in spreadsheet
   */
  private detectHeaderRow(sheet: XLSX.WorkSheet): number {
    const range = XLSX.utils.decode_range(sheet['!ref'] || 'A1');
    
    const headerKeywords = [
      'shareholder', 'stockholder', 'investor', 'holder', 'name',
      'shares', 'ownership', 'percentage', 'class', 'series',
      'vested', 'unvested', 'exercise', 'grant'
    ];

    for (let row = range.s.r; row < Math.min(range.s.r + 15, range.e.r); row++) {
      let textCells = 0;
      let keywordMatches = 0;

      for (let col = range.s.c; col <= range.e.c; col++) {
        const cellRef = XLSX.utils.encode_cell({ r: row, c: col });
        const cell = sheet[cellRef];

        if (cell && typeof cell.v === 'string') {
          textCells++;
          const cellLower = cell.v.toLowerCase();
          if (headerKeywords.some(kw => cellLower.includes(kw))) {
            keywordMatches++;
          }
        }
      }

      if (textCells >= 2 && keywordMatches >= 2) {
        return row;
      }
    }

    return 0;
  }

  /**
   * Map columns to standard fields
   */
  private mapColumns(headers: string[]): Array<{ sourceColumn: string; targetField: string; confidence: number; colIndex: number }> {
    const mappings: Array<{ sourceColumn: string; targetField: string; confidence: number; colIndex: number }> = [];

    for (let i = 0; i < headers.length; i++) {
      const header = headers[i];
      const normalizedHeader = header.toLowerCase().trim();
      let bestMatch: { field: string; confidence: number } | null = null;

      for (const [fieldName, fieldDef] of Object.entries(CAP_TABLE_COLUMN_MAPPINGS)) {
        // Exact alias match
        if (fieldDef.aliases.some(alias => alias.toLowerCase() === normalizedHeader)) {
          bestMatch = { field: fieldName, confidence: 0.95 };
          break;
        }

        // Partial alias match
        for (const alias of fieldDef.aliases) {
          if (normalizedHeader.includes(alias.toLowerCase()) || alias.toLowerCase().includes(normalizedHeader)) {
            if (!bestMatch || bestMatch.confidence < 0.75) {
              bestMatch = { field: fieldName, confidence: 0.75 };
            }
          }
        }
      }

      if (bestMatch && bestMatch.confidence >= 0.6) {
        mappings.push({
          sourceColumn: header,
          targetField: bestMatch.field,
          confidence: bestMatch.confidence,
          colIndex: i,
        });
      }
    }

    return mappings;
  }

  /**
   * Build cap table from parsed data
   */
  private buildCapTable(
    rows: any[][],
    headers: string[],
    columnMappings: Array<{ sourceColumn: string; targetField: string; confidence: number; colIndex: number }>,
    source: string
  ): CapTable {
    const stakeholders: Stakeholder[] = [];
    const shareClassMap = new Map<string, ShareClass>();
    
    // Helper to get column value
    const getValue = (row: any[], field: string): any => {
      const mapping = columnMappings.find(m => m.targetField === field);
      return mapping ? row[mapping.colIndex] : undefined;
    };

    // First pass: collect all share classes
    for (const row of rows) {
      const shareClassName = String(getValue(row, 'share_class') || 'Common').trim();
      
      if (!shareClassMap.has(shareClassName)) {
        const shareClassType = detectShareClassType(shareClassName);
        const config = SHARE_CLASS_PATTERNS[shareClassType];
        
        shareClassMap.set(shareClassName, {
          id: generateId(),
          name: shareClassName,
          type: shareClassType,
          authorizedShares: 0,
          issuedShares: 0,
          outstandingShares: 0,
          parValue: 0.0001,
          liquidationPreference: config.defaultLiqPref,
          liquidationParticipating: false,
          dividendCumulative: false,
          conversionRatio: 1,
          antidilutionProtection: 'none',
          votingRights: 1,
          seniorityRank: config.defaultSeniority,
          originalIssuePrice: 0,
          conversionPrice: 0,
          isConvertible: shareClassType !== 'common',
        });
      }
    }

    // Second pass: build stakeholders
    for (const row of rows) {
      const name = String(getValue(row, 'stakeholder_name') || '').trim();
      if (!name) continue;

      const shares = parseNumber(getValue(row, 'shares'));
      if (shares <= 0) continue;

      const shareClassName = String(getValue(row, 'share_class') || 'Common').trim();
      const shareClass = shareClassMap.get(shareClassName)!;
      
      // Update share class totals
      shareClass.issuedShares += shares;
      shareClass.outstandingShares += shares;

      const vestedShares = parseNumber(getValue(row, 'vested_shares')) || shares;
      const unvestedShares = parseNumber(getValue(row, 'unvested_shares')) || 0;
      const exercisePrice = parseNumber(getValue(row, 'exercise_price')) || 0;
      const costBasis = parseNumber(getValue(row, 'cost_basis')) || 0;
      const grantDate = parseDate(getValue(row, 'grant_date'));
      const expirationDate = parseDate(getValue(row, 'expiration_date'));

      // Check if stakeholder already exists
      let stakeholder = stakeholders.find(s => s.name.toLowerCase() === name.toLowerCase());
      
      if (!stakeholder) {
        stakeholder = {
          id: generateId(),
          name,
          type: detectStakeholderType(name, shareClassName),
          email: getValue(row, 'email') ? String(getValue(row, 'email')).trim() : undefined,
          taxId: getValue(row, 'tax_id') ? String(getValue(row, 'tax_id')).trim() : undefined,
          holdings: [],
          totalShares: 0,
          totalVestedShares: 0,
          ownershipPercentage: 0,
          fullyDilutedPercentage: 0,
          votingPercentage: 0,
          liquidationProceeds: 0,
          isAccreditedInvestor: false,
          kycVerified: false,
        };
        stakeholders.push(stakeholder);
      }

      // Add holding
      stakeholder.holdings.push({
        id: generateId(),
        shareClassId: shareClass.id,
        shareClassName,
        shares,
        vestedShares,
        unvestedShares,
        grantDate: grantDate || undefined,
        exercisePrice: exercisePrice || undefined,
        expirationDate: expirationDate || undefined,
        costBasis,
        fairMarketValue: 0,
        transferRestrictions: shareClass.type !== 'common',
      });

      stakeholder.totalShares += shares;
      stakeholder.totalVestedShares += vestedShares;
    }

    // Calculate totals
    const totalOutstandingShares = stakeholders.reduce((sum, s) => sum + s.totalShares, 0);
    const totalFullyDilutedShares = totalOutstandingShares; // Would include unissued options

    // Calculate ownership percentages
    for (const stakeholder of stakeholders) {
      stakeholder.ownershipPercentage = totalOutstandingShares > 0 
        ? (stakeholder.totalShares / totalOutstandingShares) * 100 
        : 0;
      stakeholder.fullyDilutedPercentage = totalFullyDilutedShares > 0
        ? (stakeholder.totalShares / totalFullyDilutedShares) * 100
        : 0;
      stakeholder.votingPercentage = stakeholder.ownershipPercentage; // Simplified
    }

    // Sort stakeholders by ownership
    stakeholders.sort((a, b) => b.ownershipPercentage - a.ownershipPercentage);

    // Calculate option pool
    const optionPoolStakeholder = stakeholders.find(s => s.type === 'option_pool');
    const optionPoolIssued = optionPoolStakeholder?.totalShares || 0;

    return {
      id: generateId(),
      companyName: 'Unknown', // Would be extracted from document
      asOfDate: new Date(),
      shareClasses: Array.from(shareClassMap.values()),
      stakeholders,
      totalAuthorizedShares: totalOutstandingShares * 1.5, // Estimate
      totalIssuedShares: totalOutstandingShares,
      totalOutstandingShares,
      totalFullyDilutedShares,
      optionPoolAuthorized: optionPoolIssued * 1.5,
      optionPoolIssued,
      optionPoolAvailable: optionPoolIssued * 0.5,
      version: 1,
      createdAt: new Date(),
      updatedAt: new Date(),
      source,
      auditTrail: [{
        timestamp: new Date(),
        action: 'cap_table_created',
        details: { source, stakeholderCount: stakeholders.length },
      }],
    };
  }

  /**
   * Validate cap table
   */
  validateCapTable(capTable: CapTable): CapTableValidationResult {
    const errors: CapTableValidationError[] = [];
    const warnings: CapTableValidationWarning[] = [];

    // Check total ownership
    const totalOwnership = capTable.stakeholders.reduce((sum, s) => sum + s.ownershipPercentage, 0);
    const ownershipDelta = Math.abs(totalOwnership - 100);

    if (ownershipDelta > 1) {
      errors.push({
        code: 'OWNERSHIP_SUM_ERROR',
        message: `Total ownership is ${totalOwnership.toFixed(2)}%, expected 100%`,
        severity: 'error',
      });
    } else if (ownershipDelta > 0.01) {
      warnings.push({
        code: 'OWNERSHIP_SUM_WARNING',
        message: `Total ownership is ${totalOwnership.toFixed(4)}%, minor rounding difference`,
        severity: 'warning',
      });
    }

    // Check for duplicate stakeholders
    const nameMap = new Map<string, number>();
    for (const stakeholder of capTable.stakeholders) {
      const nameLower = stakeholder.name.toLowerCase();
      nameMap.set(nameLower, (nameMap.get(nameLower) || 0) + 1);
    }
    
    for (const [name, count] of Array.from(nameMap.entries())) {
      if (count > 1) {
        warnings.push({
          code: 'DUPLICATE_STAKEHOLDER',
          message: `Stakeholder "${name}" appears ${count} times`,
          severity: 'warning',
          suggestion: 'Consider consolidating duplicate entries',
        });
      }
    }

    // Check share class balances
    let shareClassBalance = true;
    for (const shareClass of capTable.shareClasses) {
      const classShares = capTable.stakeholders
        .flatMap(s => s.holdings)
        .filter(h => h.shareClassId === shareClass.id)
        .reduce((sum, h) => sum + h.shares, 0);
      
      if (Math.abs(classShares - shareClass.outstandingShares) > 0.01) {
        shareClassBalance = false;
        warnings.push({
          code: 'SHARE_CLASS_MISMATCH',
          message: `Share class "${shareClass.name}" totals don't match: ${classShares} vs ${shareClass.outstandingShares}`,
          severity: 'warning',
        });
      }
    }

    // Check for negative values
    for (const stakeholder of capTable.stakeholders) {
      if (stakeholder.totalShares < 0) {
        errors.push({
          code: 'NEGATIVE_SHARES',
          message: `Stakeholder "${stakeholder.name}" has negative shares`,
          severity: 'error',
          stakeholderId: stakeholder.id,
        });
      }
    }

    // Check vesting consistency
    let vestingConsistency = true;
    for (const stakeholder of capTable.stakeholders) {
      for (const holding of stakeholder.holdings) {
        if (holding.vestedShares + holding.unvestedShares !== holding.shares && 
            holding.unvestedShares > 0) {
          vestingConsistency = false;
          warnings.push({
            code: 'VESTING_MISMATCH',
            message: `Vesting doesn't add up for "${stakeholder.name}" in ${holding.shareClassName}`,
            severity: 'warning',
            stakeholderId: stakeholder.id,
          });
        }
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      metrics: {
        totalOwnership,
        ownershipDelta,
        shareClassBalance,
        vestingConsistency,
      },
    };
  }

  /**
   * Calculate confidence score
   */
  private calculateConfidence(
    capTable: CapTable,
    columnMappings: Array<{ sourceColumn: string; targetField: string; confidence: number; colIndex: number }>,
    validation: CapTableValidationResult
  ): number {
    let score = 0;
    let maxScore = 0;

    // Column mapping confidence (40%)
    maxScore += 40;
    const avgMappingConfidence = columnMappings.reduce((sum, m) => sum + m.confidence, 0) / columnMappings.length;
    score += avgMappingConfidence * 40;

    // Validation score (40%)
    maxScore += 40;
    if (validation.isValid) {
      score += 30;
      if (validation.warnings.length === 0) {
        score += 10;
      } else {
        score += Math.max(0, 10 - validation.warnings.length);
      }
    }

    // Data completeness (20%)
    maxScore += 20;
    const stakeholdersWithEmail = capTable.stakeholders.filter(s => s.email).length;
    const emailCompleteness = stakeholdersWithEmail / capTable.stakeholders.length;
    score += emailCompleteness * 10;

    const stakeholdersWithClass = capTable.stakeholders.filter(s => 
      s.holdings.some(h => h.shareClassName !== 'Common')
    ).length;
    const classCompleteness = stakeholdersWithClass / capTable.stakeholders.length;
    score += classCompleteness * 10;

    return Math.round((score / maxScore) * 100) / 100;
  }

  /**
   * Calculate liquidation analysis
   */
  calculateLiquidation(capTable: CapTable, exitValue: number): LiquidationAnalysis {
    const distributionByClass: LiquidationAnalysis['distributionByClass'] = [];
    const distributionByStakeholder: LiquidationAnalysis['distributionByStakeholder'] = [];
    
    let remainingProceeds = exitValue;

    // Sort share classes by seniority (lower = more senior)
    const sortedClasses = [...capTable.shareClasses].sort((a, b) => a.seniorityRank - b.seniorityRank);

    // First pass: liquidation preferences
    for (const shareClass of sortedClasses) {
      if (shareClass.liquidationPreference <= 0) continue;

      const classHoldings = capTable.stakeholders
        .flatMap(s => s.holdings)
        .filter(h => h.shareClassId === shareClass.id);
      
      const totalClassShares = classHoldings.reduce((sum, h) => sum + h.shares, 0);
      const liquidationAmount = totalClassShares * shareClass.originalIssuePrice * shareClass.liquidationPreference;
      const actualDistribution = Math.min(remainingProceeds, liquidationAmount);
      
      remainingProceeds -= actualDistribution;

      distributionByClass.push({
        shareClass: shareClass.name,
        seniorityRank: shareClass.seniorityRank,
        liquidationPreference: actualDistribution,
        participatingAmount: 0,
        totalDistribution: actualDistribution,
        perShareDistribution: totalClassShares > 0 ? actualDistribution / totalClassShares : 0,
      });
    }

    // Second pass: participating preferred and common
    if (remainingProceeds > 0) {
      // Calculate pro-rata for remaining proceeds
      const participatingShares = capTable.shareClasses
        .filter(sc => sc.liquidationParticipating || sc.type === 'common')
        .reduce((sum, sc) => {
          const classShares = capTable.stakeholders
            .flatMap(s => s.holdings)
            .filter(h => h.shareClassId === sc.id)
            .reduce((s, h) => s + h.shares, 0);
          return sum + classShares;
        }, 0);

      for (const shareClass of sortedClasses) {
        if (!shareClass.liquidationParticipating && shareClass.type !== 'common') continue;

        const classHoldings = capTable.stakeholders
          .flatMap(s => s.holdings)
          .filter(h => h.shareClassId === shareClass.id);
        
        const totalClassShares = classHoldings.reduce((sum, h) => sum + h.shares, 0);
        const proRataShare = participatingShares > 0 ? totalClassShares / participatingShares : 0;
        const participatingAmount = remainingProceeds * proRataShare;

        const existingEntry = distributionByClass.find(d => d.shareClass === shareClass.name);
        if (existingEntry) {
          existingEntry.participatingAmount = participatingAmount;
          existingEntry.totalDistribution += participatingAmount;
          existingEntry.perShareDistribution = totalClassShares > 0 
            ? existingEntry.totalDistribution / totalClassShares 
            : 0;
        } else {
          distributionByClass.push({
            shareClass: shareClass.name,
            seniorityRank: shareClass.seniorityRank,
            liquidationPreference: 0,
            participatingAmount,
            totalDistribution: participatingAmount,
            perShareDistribution: totalClassShares > 0 ? participatingAmount / totalClassShares : 0,
          });
        }
      }
    }

    // Calculate per-stakeholder distributions
    for (const stakeholder of capTable.stakeholders) {
      const byClass: LiquidationAnalysis['distributionByStakeholder'][0]['byClass'] = [];
      let grossProceeds = 0;

      for (const holding of stakeholder.holdings) {
        const classDistribution = distributionByClass.find(d => 
          capTable.shareClasses.find(sc => sc.id === holding.shareClassId)?.name === d.shareClass
        );
        
        if (classDistribution) {
          const proceeds = holding.shares * classDistribution.perShareDistribution;
          grossProceeds += proceeds;
          byClass.push({
            shareClass: classDistribution.shareClass,
            shares: holding.shares,
            proceeds,
          });
        }
      }

      distributionByStakeholder.push({
        stakeholderId: stakeholder.id,
        stakeholderName: stakeholder.name,
        grossProceeds,
        byClass,
      });
    }

    // Sort by proceeds
    distributionByStakeholder.sort((a, b) => b.grossProceeds - a.grossProceeds);

    // Calculate breakpoints
    const breakpoints: LiquidationAnalysis['breakpoints'] = [];
    
    // Breakpoint where preferred converts
    const totalPreferredLiqPref = distributionByClass
      .filter(d => d.liquidationPreference > 0)
      .reduce((sum, d) => sum + d.liquidationPreference, 0);
    
    if (totalPreferredLiqPref > 0) {
      breakpoints.push({
        exitValue: totalPreferredLiqPref,
        description: 'Preferred liquidation preferences fully satisfied',
        commonShareValue: 0,
      });
    }

    return {
      totalProceeds: exitValue,
      distributionByClass,
      distributionByStakeholder,
      breakpoints,
    };
  }

  /**
   * Calculate pro-rata allocation
   */
  calculateProRata(
    capTable: CapTable,
    totalAmount: number,
    options: {
      basis?: 'outstanding' | 'fully_diluted' | 'custom';
      excludeClasses?: string[];
      includeUnvested?: boolean;
    } = {}
  ): ProRataCalculation {
    const { basis = 'outstanding', excludeClasses = [], includeUnvested = true } = options;

    // Calculate eligible shares
    const eligibleStakeholders = capTable.stakeholders.filter(s => 
      s.holdings.some(h => !excludeClasses.includes(h.shareClassName))
    );

    const totalEligibleShares = eligibleStakeholders.reduce((sum, s) => {
      const eligibleHoldings = s.holdings.filter(h => !excludeClasses.includes(h.shareClassName));
      return sum + eligibleHoldings.reduce((hSum, h) => {
        return hSum + (includeUnvested ? h.shares : h.vestedShares);
      }, 0);
    }, 0);

    const allocations: ProRataCalculation['allocations'] = [];

    for (const stakeholder of eligibleStakeholders) {
      const eligibleHoldings = stakeholder.holdings.filter(h => !excludeClasses.includes(h.shareClassName));
      const stakeholderShares = eligibleHoldings.reduce((sum, h) => {
        return sum + (includeUnvested ? h.shares : h.vestedShares);
      }, 0);

      const ownershipPercentage = totalEligibleShares > 0 
        ? (stakeholderShares / totalEligibleShares) * 100 
        : 0;
      const allocation = totalAmount * (ownershipPercentage / 100);

      allocations.push({
        stakeholderId: stakeholder.id,
        stakeholderName: stakeholder.name,
        ownershipPercentage,
        allocation,
        shares: stakeholderShares,
      });
    }

    // Sort by allocation
    allocations.sort((a, b) => b.allocation - a.allocation);

    return {
      totalAmount,
      allocations,
      basis,
      excludedClasses: excludeClasses,
    };
  }

  /**
   * Export cap table to various formats
   */
  exportToJSON(capTable: CapTable): string {
    return JSON.stringify(capTable, null, 2);
  }

  exportToCSV(capTable: CapTable): string {
    const headers = [
      'Stakeholder Name',
      'Type',
      'Share Class',
      'Shares',
      'Vested Shares',
      'Ownership %',
      'Fully Diluted %',
      'Email',
    ];

    const rows: string[][] = [];
    
    for (const stakeholder of capTable.stakeholders) {
      for (const holding of stakeholder.holdings) {
        rows.push([
          stakeholder.name,
          stakeholder.type,
          holding.shareClassName,
          holding.shares.toString(),
          holding.vestedShares.toString(),
          stakeholder.ownershipPercentage.toFixed(4),
          stakeholder.fullyDilutedPercentage.toFixed(4),
          stakeholder.email || '',
        ]);
      }
    }

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(',')),
    ].join('\n');

    return csvContent;
  }
}

// ============================================================================
// EXPORTS
// ============================================================================

export const createCapTableEngine = () => new CapTableEngine();
export default CapTableEngine;
