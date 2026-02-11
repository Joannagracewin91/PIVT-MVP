/**
 * Document Intelligence Engine
 * Auto-categorization, confidence scoring, and entity extraction
 * Shows "why" PIVT classified a document the way it did
 */

// Document categories
export type DocumentCategory = 
  | 'cap_table'
  | 'waterfall'
  | 'kyc'
  | 'wire_instructions'
  | 'spa'
  | 'payout_schedule'
  | 'financials'
  | 'legal'
  | 'unknown';

// Confidence level
export type ConfidenceLevel = 'high' | 'medium' | 'low';

// Classification signal
export interface ClassificationSignal {
  type: 'header' | 'column' | 'content' | 'structure' | 'filename';
  description: string;
  weight: number; // 0-1
  matched: string;
  expected: string[];
}

// Classification result
export interface ClassificationResult {
  category: DocumentCategory;
  confidence: number; // 0-100
  confidenceLevel: ConfidenceLevel;
  signals: ClassificationSignal[];
  alternativeCategories: { category: DocumentCategory; confidence: number }[];
  extractedEntities: ExtractedEntity[];
  dataQuality: DataQualityReport;
}

// Extracted entity
export interface ExtractedEntity {
  type: 'stakeholder' | 'payment' | 'bank_account' | 'document' | 'date' | 'amount';
  value: string;
  confidence: number;
  source: {
    row?: number;
    column?: string;
    field?: string;
  };
  validation?: {
    isValid: boolean;
    issues?: string[];
  };
}

// Data quality report
export interface DataQualityReport {
  overallScore: number; // 0-100
  completeness: number;
  consistency: number;
  accuracy: number;
  issues: DataQualityIssue[];
}

// Data quality issue
export interface DataQualityIssue {
  severity: 'error' | 'warning' | 'info';
  field: string;
  description: string;
  suggestion?: string;
  affectedRows?: number[];
}

// Column patterns for each category
const CATEGORY_PATTERNS: Record<DocumentCategory, {
  requiredColumns: string[];
  optionalColumns: string[];
  contentPatterns: RegExp[];
  filenamePatterns: RegExp[];
}> = {
  cap_table: {
    requiredColumns: ['shareholder', 'shares', 'ownership', 'percentage'],
    optionalColumns: ['class', 'series', 'vested', 'options', 'warrants'],
    contentPatterns: [/common\s*stock/i, /preferred/i, /series\s*[a-z]/i, /fully\s*diluted/i],
    filenamePatterns: [/cap\s*table/i, /capitalization/i, /ownership/i],
  },
  waterfall: {
    requiredColumns: ['tranche', 'amount', 'priority', 'recipient'],
    optionalColumns: ['percentage', 'cumulative', 'remaining', 'participation'],
    contentPatterns: [/liquidation\s*preference/i, /participation/i, /waterfall/i, /priority/i],
    filenamePatterns: [/waterfall/i, /distribution/i, /payout/i],
  },
  kyc: {
    requiredColumns: ['name', 'tax', 'ssn', 'ein', 'address'],
    optionalColumns: ['dob', 'citizenship', 'id', 'passport', 'verification'],
    contentPatterns: [/w-9/i, /w-8/i, /tax\s*id/i, /social\s*security/i, /ein/i],
    filenamePatterns: [/kyc/i, /w-9/i, /w-8/i, /tax/i, /identity/i],
  },
  wire_instructions: {
    requiredColumns: ['bank', 'routing', 'account', 'beneficiary'],
    optionalColumns: ['swift', 'iban', 'aba', 'reference', 'memo'],
    contentPatterns: [/routing\s*number/i, /aba/i, /swift/i, /beneficiary/i, /wire/i],
    filenamePatterns: [/wire/i, /bank/i, /payment/i, /instructions/i],
  },
  spa: {
    requiredColumns: [],
    optionalColumns: ['party', 'section', 'article', 'exhibit'],
    contentPatterns: [/stock\s*purchase\s*agreement/i, /whereas/i, /hereby/i, /consideration/i],
    filenamePatterns: [/spa/i, /stock\s*purchase/i, /agreement/i],
  },
  payout_schedule: {
    requiredColumns: ['recipient', 'amount', 'payment'],
    optionalColumns: ['date', 'method', 'status', 'reference'],
    contentPatterns: [/payout/i, /disbursement/i, /payment\s*schedule/i],
    filenamePatterns: [/payout/i, /schedule/i, /disbursement/i],
  },
  financials: {
    requiredColumns: ['revenue', 'expense', 'income', 'balance'],
    optionalColumns: ['assets', 'liabilities', 'equity', 'cash'],
    contentPatterns: [/revenue/i, /ebitda/i, /net\s*income/i, /balance\s*sheet/i],
    filenamePatterns: [/financial/i, /p&l/i, /income/i, /balance/i],
  },
  legal: {
    requiredColumns: [],
    optionalColumns: ['party', 'date', 'signature'],
    contentPatterns: [/agreement/i, /contract/i, /hereby/i, /witness/i],
    filenamePatterns: [/legal/i, /contract/i, /agreement/i],
  },
  unknown: {
    requiredColumns: [],
    optionalColumns: [],
    contentPatterns: [],
    filenamePatterns: [],
  },
};

// Normalize column name for matching
function normalizeColumnName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '');
}

// Check if column matches pattern
function columnMatches(column: string, patterns: string[]): boolean {
  const normalized = normalizeColumnName(column);
  return patterns.some(p => normalized.includes(normalizeColumnName(p)));
}

// Calculate column match score
function calculateColumnMatchScore(
  columns: string[],
  category: DocumentCategory
): { score: number; signals: ClassificationSignal[] } {
  const patterns = CATEGORY_PATTERNS[category];
  const signals: ClassificationSignal[] = [];
  let matchedRequired = 0;
  let matchedOptional = 0;
  
  for (const col of columns) {
    // Check required columns
    for (const req of patterns.requiredColumns) {
      if (columnMatches(col, [req])) {
        matchedRequired++;
        signals.push({
          type: 'column',
          description: `Found required column matching "${req}"`,
          weight: 0.8,
          matched: col,
          expected: [req],
        });
        break;
      }
    }
    
    // Check optional columns
    for (const opt of patterns.optionalColumns) {
      if (columnMatches(col, [opt])) {
        matchedOptional++;
        signals.push({
          type: 'column',
          description: `Found optional column matching "${opt}"`,
          weight: 0.4,
          matched: col,
          expected: [opt],
        });
        break;
      }
    }
  }
  
  const requiredScore = patterns.requiredColumns.length > 0
    ? (matchedRequired / patterns.requiredColumns.length) * 60
    : 30;
  const optionalScore = patterns.optionalColumns.length > 0
    ? (matchedOptional / patterns.optionalColumns.length) * 20
    : 10;
  
  return { score: requiredScore + optionalScore, signals };
}

// Calculate content match score
function calculateContentMatchScore(
  content: string,
  category: DocumentCategory
): { score: number; signals: ClassificationSignal[] } {
  const patterns = CATEGORY_PATTERNS[category];
  const signals: ClassificationSignal[] = [];
  let matches = 0;
  
  for (const pattern of patterns.contentPatterns) {
    const match = content.match(pattern);
    if (match) {
      matches++;
      signals.push({
        type: 'content',
        description: `Content matches pattern "${pattern.source}"`,
        weight: 0.6,
        matched: match[0],
        expected: [pattern.source],
      });
    }
  }
  
  const score = patterns.contentPatterns.length > 0
    ? (matches / patterns.contentPatterns.length) * 20
    : 0;
  
  return { score, signals };
}

// Calculate filename match score
function calculateFilenameMatchScore(
  filename: string,
  category: DocumentCategory
): { score: number; signals: ClassificationSignal[] } {
  const patterns = CATEGORY_PATTERNS[category];
  const signals: ClassificationSignal[] = [];
  
  for (const pattern of patterns.filenamePatterns) {
    if (pattern.test(filename)) {
      signals.push({
        type: 'filename',
        description: `Filename matches pattern "${pattern.source}"`,
        weight: 0.5,
        matched: filename,
        expected: [pattern.source],
      });
      return { score: 15, signals };
    }
  }
  
  return { score: 0, signals };
}

// Classify document
export function classifyDocument(
  filename: string,
  columns: string[],
  sampleContent: string
): ClassificationResult {
  const results: { category: DocumentCategory; score: number; signals: ClassificationSignal[] }[] = [];
  
  // Score each category
  for (const category of Object.keys(CATEGORY_PATTERNS) as DocumentCategory[]) {
    if (category === 'unknown') continue;
    
    const columnResult = calculateColumnMatchScore(columns, category);
    const contentResult = calculateContentMatchScore(sampleContent, category);
    const filenameResult = calculateFilenameMatchScore(filename, category);
    
    const totalScore = columnResult.score + contentResult.score + filenameResult.score;
    const allSignals = [...columnResult.signals, ...contentResult.signals, ...filenameResult.signals];
    
    results.push({ category, score: totalScore, signals: allSignals });
  }
  
  // Sort by score
  results.sort((a, b) => b.score - a.score);
  
  // Get best match
  const best = results[0];
  const confidence = Math.min(100, Math.round(best.score));
  const confidenceLevel: ConfidenceLevel = 
    confidence >= 70 ? 'high' :
    confidence >= 40 ? 'medium' : 'low';
  
  // Get alternatives
  const alternatives = results.slice(1, 4).map(r => ({
    category: r.category,
    confidence: Math.min(100, Math.round(r.score)),
  }));
  
  return {
    category: confidence >= 20 ? best.category : 'unknown',
    confidence,
    confidenceLevel,
    signals: best.signals,
    alternativeCategories: alternatives,
    extractedEntities: [], // Populated by entity extraction
    dataQuality: {
      overallScore: 0,
      completeness: 0,
      consistency: 0,
      accuracy: 0,
      issues: [],
    },
  };
}

// Extract entities from data
export function extractEntities(
  data: Record<string, any>[],
  category: DocumentCategory
): ExtractedEntity[] {
  const entities: ExtractedEntity[] = [];
  
  if (category === 'cap_table' || category === 'payout_schedule') {
    // Extract stakeholders
    for (let i = 0; i < data.length; i++) {
      const row = data[i];
      
      // Find name column
      const nameKey = Object.keys(row).find(k => 
        /name|shareholder|holder|recipient|beneficiary/i.test(k)
      );
      
      if (nameKey && row[nameKey]) {
        entities.push({
          type: 'stakeholder',
          value: String(row[nameKey]),
          confidence: 90,
          source: { row: i + 1, column: nameKey },
        });
      }
      
      // Find amount column
      const amountKey = Object.keys(row).find(k =>
        /amount|payment|shares|value|proceeds/i.test(k)
      );
      
      if (amountKey && row[amountKey]) {
        const value = String(row[amountKey]).replace(/[$,]/g, '');
        const numValue = parseFloat(value);
        
        entities.push({
          type: 'amount',
          value: isNaN(numValue) ? row[amountKey] : numValue.toString(),
          confidence: isNaN(numValue) ? 60 : 95,
          source: { row: i + 1, column: amountKey },
          validation: {
            isValid: !isNaN(numValue),
            issues: isNaN(numValue) ? ['Could not parse as number'] : undefined,
          },
        });
      }
    }
  }
  
  if (category === 'wire_instructions' || category === 'kyc') {
    // Extract bank accounts
    for (let i = 0; i < data.length; i++) {
      const row = data[i];
      
      // Find routing number
      const routingKey = Object.keys(row).find(k =>
        /routing|aba/i.test(k)
      );
      
      if (routingKey && row[routingKey]) {
        const routing = String(row[routingKey]).replace(/\D/g, '');
        const isValid = routing.length === 9 && validateABARouting(routing);
        
        entities.push({
          type: 'bank_account',
          value: routing,
          confidence: isValid ? 95 : 50,
          source: { row: i + 1, column: routingKey, field: 'routing' },
          validation: {
            isValid,
            issues: !isValid ? ['Invalid ABA routing number'] : undefined,
          },
        });
      }
      
      // Find account number
      const accountKey = Object.keys(row).find(k =>
        /account/i.test(k) && !/type/i.test(k)
      );
      
      if (accountKey && row[accountKey]) {
        const account = String(row[accountKey]).replace(/\D/g, '');
        const isValid = account.length >= 4 && account.length <= 17;
        
        entities.push({
          type: 'bank_account',
          value: account,
          confidence: isValid ? 90 : 40,
          source: { row: i + 1, column: accountKey, field: 'account' },
          validation: {
            isValid,
            issues: !isValid ? ['Account number length invalid'] : undefined,
          },
        });
      }
    }
  }
  
  return entities;
}

// Validate ABA routing number
function validateABARouting(routing: string): boolean {
  if (routing.length !== 9) return false;
  
  const digits = routing.split('').map(Number);
  const checksum = (
    3 * (digits[0] + digits[3] + digits[6]) +
    7 * (digits[1] + digits[4] + digits[7]) +
    1 * (digits[2] + digits[5] + digits[8])
  ) % 10;
  
  return checksum === 0;
}

// Assess data quality
export function assessDataQuality(
  data: Record<string, any>[],
  category: DocumentCategory
): DataQualityReport {
  const issues: DataQualityIssue[] = [];
  let completenessScore = 100;
  let consistencyScore = 100;
  let accuracyScore = 100;
  
  if (data.length === 0) {
    return {
      overallScore: 0,
      completeness: 0,
      consistency: 0,
      accuracy: 0,
      issues: [{ severity: 'error', field: 'data', description: 'No data rows found' }],
    };
  }
  
  // Check for empty values
  const columns = Object.keys(data[0]);
  const emptyCountByColumn: Record<string, number> = {};
  
  for (const col of columns) {
    emptyCountByColumn[col] = 0;
    for (let i = 0; i < data.length; i++) {
      const value = data[i][col];
      if (value === null || value === undefined || value === '') {
        emptyCountByColumn[col]++;
      }
    }
    
    const emptyPercent = (emptyCountByColumn[col] / data.length) * 100;
    if (emptyPercent > 50) {
      issues.push({
        severity: 'warning',
        field: col,
        description: `${Math.round(emptyPercent)}% of values are empty`,
        suggestion: 'Review data source for missing information',
      });
      completenessScore -= 10;
    } else if (emptyPercent > 20) {
      issues.push({
        severity: 'info',
        field: col,
        description: `${Math.round(emptyPercent)}% of values are empty`,
      });
      completenessScore -= 5;
    }
  }
  
  // Check for duplicates
  const seen = new Set<string>();
  const duplicateRows: number[] = [];
  
  for (let i = 0; i < data.length; i++) {
    const key = JSON.stringify(data[i]);
    if (seen.has(key)) {
      duplicateRows.push(i + 1);
    }
    seen.add(key);
  }
  
  if (duplicateRows.length > 0) {
    issues.push({
      severity: 'warning',
      field: 'rows',
      description: `${duplicateRows.length} duplicate rows detected`,
      affectedRows: duplicateRows,
    });
    consistencyScore -= duplicateRows.length * 5;
  }
  
  // Category-specific checks
  if (category === 'cap_table') {
    // Check ownership percentages sum to ~100%
    const ownershipCol = columns.find(c => /ownership|percentage|%/i.test(c));
    if (ownershipCol) {
      let total = 0;
      for (const row of data) {
        const val = parseFloat(String(row[ownershipCol]).replace(/[%,]/g, ''));
        if (!isNaN(val)) total += val;
      }
      
      if (Math.abs(total - 100) > 1) {
        issues.push({
          severity: 'error',
          field: ownershipCol,
          description: `Ownership percentages sum to ${total.toFixed(2)}%, expected ~100%`,
          suggestion: 'Verify all stakeholders are included',
        });
        accuracyScore -= 20;
      }
    }
  }
  
  if (category === 'waterfall') {
    // Check for valid priority ordering
    const priorityCol = columns.find(c => /priority|order|tranche/i.test(c));
    if (priorityCol) {
      const priorities = data.map(r => parseInt(String(r[priorityCol]))).filter(p => !isNaN(p));
      const sorted = [...priorities].sort((a, b) => a - b);
      const isOrdered = priorities.every((p, i) => p === sorted[i]);
      
      if (!isOrdered) {
        issues.push({
          severity: 'warning',
          field: priorityCol,
          description: 'Priority values are not in sequential order',
          suggestion: 'Verify waterfall priority sequence',
        });
        consistencyScore -= 10;
      }
    }
  }
  
  // Calculate overall score
  const overallScore = Math.max(0, Math.round(
    (completenessScore * 0.4) + (consistencyScore * 0.3) + (accuracyScore * 0.3)
  ));
  
  return {
    overallScore,
    completeness: Math.max(0, completenessScore),
    consistency: Math.max(0, consistencyScore),
    accuracy: Math.max(0, accuracyScore),
    issues,
  };
}

// Full document analysis
export function analyzeDocument(
  filename: string,
  columns: string[],
  data: Record<string, any>[],
  sampleContent: string = ''
): ClassificationResult {
  // Classify document
  const classification = classifyDocument(filename, columns, sampleContent);
  
  // Extract entities
  classification.extractedEntities = extractEntities(data, classification.category);
  
  // Assess data quality
  classification.dataQuality = assessDataQuality(data, classification.category);
  
  return classification;
}

export default analyzeDocument;
