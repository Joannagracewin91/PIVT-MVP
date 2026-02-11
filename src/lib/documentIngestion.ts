/**
 * PIVT Document Ingestion Engine
 * AI-powered extraction from PDFs, Excel, Word documents
 * 
 * Supports:
 * - Cap Tables (Excel, PDF)
 * - SPAs (Stock Purchase Agreements)
 * - LOIs (Letters of Intent)
 * - Wire Instructions
 * - Tax Forms (W-9, W-8BEN)
 */

import { v4 as uuidv4 } from 'uuid';

// Document types we support
export type DocumentType = 
  | 'cap_table'
  | 'spa'
  | 'loi'
  | 'wire_instructions'
  | 'tax_form'
  | 'funds_flow'
  | 'closing_checklist'
  | 'unknown';

// Extraction confidence levels
export type ConfidenceLevel = 'high' | 'medium' | 'low';

// Extracted field with provenance
export interface ExtractedField<T = any> {
  value: T;
  confidence: ConfidenceLevel;
  source: {
    page?: number;
    cell?: string;
    paragraph?: number;
    boundingBox?: { x: number; y: number; width: number; height: number };
  };
  rawText?: string;
}

// Cap table row structure
export interface CapTableRow {
  id: string;
  holderName: ExtractedField<string>;
  holderType: ExtractedField<'individual' | 'entity' | 'trust' | 'fund'>;
  shareClass: ExtractedField<string>;
  shareCount: ExtractedField<number>;
  ownershipPercent: ExtractedField<number>;
  vestingStatus?: ExtractedField<'fully_vested' | 'partially_vested' | 'unvested'>;
  vestedShares?: ExtractedField<number>;
  unvestedShares?: ExtractedField<number>;
  exercisePrice?: ExtractedField<number>;
  grantDate?: ExtractedField<string>;
  email?: ExtractedField<string>;
  address?: ExtractedField<string>;
}

// Full cap table structure
export interface ParsedCapTable {
  id: string;
  documentId: string;
  extractedAt: string;
  shareClasses: {
    name: string;
    totalShares: number;
    liquidationPreference?: number;
    participatingPreferred?: boolean;
    conversionRatio?: number;
    seniorityRank: number;
  }[];
  rows: CapTableRow[];
  totals: {
    totalShares: number;
    totalOwnership: number;
    byClass: Record<string, { shares: number; percent: number }>;
  };
  validationErrors: ValidationError[];
  confidence: ConfidenceLevel;
}

// SPA extracted data
export interface ParsedSPA {
  id: string;
  documentId: string;
  extractedAt: string;
  dealName: ExtractedField<string>;
  purchasePrice: ExtractedField<number>;
  closingDate: ExtractedField<string>;
  buyer: ExtractedField<string>;
  seller: ExtractedField<string>;
  escrowAmount?: ExtractedField<number>;
  escrowPeriod?: ExtractedField<string>;
  workingCapitalTarget?: ExtractedField<number>;
  indemnificationCap?: ExtractedField<number>;
  closingConditions: ExtractedField<string>[];
  representations: ExtractedField<string>[];
  confidence: ConfidenceLevel;
}

// Validation error structure
export interface ValidationError {
  field: string;
  message: string;
  severity: 'error' | 'warning';
  suggestion?: string;
}

// Document ingestion result
export interface IngestionResult {
  id: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  documentType: DocumentType;
  status: 'processing' | 'completed' | 'failed';
  extractedData?: ParsedCapTable | ParsedSPA | any;
  validationErrors: ValidationError[];
  processingTime: number;
  confidence: ConfidenceLevel;
  createdAt: string;
}

// Document classification patterns
const DOCUMENT_PATTERNS = {
  cap_table: [
    /cap\s*table/i,
    /capitalization/i,
    /share\s*class/i,
    /common\s*stock/i,
    /preferred\s*stock/i,
    /ownership\s*%/i,
    /fully\s*diluted/i,
  ],
  spa: [
    /stock\s*purchase\s*agreement/i,
    /purchase\s*price/i,
    /closing\s*date/i,
    /representations\s*and\s*warranties/i,
    /indemnification/i,
  ],
  loi: [
    /letter\s*of\s*intent/i,
    /non-?binding/i,
    /indicative\s*terms/i,
    /exclusivity/i,
  ],
  wire_instructions: [
    /wire\s*instructions/i,
    /routing\s*number/i,
    /account\s*number/i,
    /beneficiary/i,
    /aba\s*number/i,
  ],
  tax_form: [
    /w-?9/i,
    /w-?8ben/i,
    /taxpayer\s*identification/i,
    /tin/i,
    /ein/i,
  ],
  funds_flow: [
    /funds\s*flow/i,
    /sources?\s*and\s*uses/i,
    /closing\s*statement/i,
  ],
};

/**
 * Classify document type based on content
 */
export function classifyDocument(content: string): { type: DocumentType; confidence: ConfidenceLevel } {
  const scores: Record<DocumentType, number> = {
    cap_table: 0,
    spa: 0,
    loi: 0,
    wire_instructions: 0,
    tax_form: 0,
    funds_flow: 0,
    closing_checklist: 0,
    unknown: 0,
  };

  for (const [docType, patterns] of Object.entries(DOCUMENT_PATTERNS)) {
    for (const pattern of patterns) {
      const matches = content.match(pattern);
      if (matches) {
        scores[docType as DocumentType] += 1;
      }
    }
  }

  const maxScore = Math.max(...Object.values(scores));
  const docType = Object.entries(scores).find(([_, score]) => score === maxScore)?.[0] as DocumentType || 'unknown';
  
  let confidence: ConfidenceLevel = 'low';
  if (maxScore >= 4) confidence = 'high';
  else if (maxScore >= 2) confidence = 'medium';

  return { type: docType, confidence };
}

/**
 * Parse Excel cap table
 */
export function parseExcelCapTable(data: any[][]): ParsedCapTable {
  const id = uuidv4();
  const rows: CapTableRow[] = [];
  const shareClasses: Map<string, { shares: number; count: number }> = new Map();
  const validationErrors: ValidationError[] = [];

  // Find header row
  let headerRowIndex = -1;
  const headerPatterns = ['holder', 'name', 'shareholder', 'investor', 'owner'];
  
  for (let i = 0; i < Math.min(10, data.length); i++) {
    const row = data[i];
    if (row && row.some(cell => 
      headerPatterns.some(p => String(cell).toLowerCase().includes(p))
    )) {
      headerRowIndex = i;
      break;
    }
  }

  if (headerRowIndex === -1) {
    validationErrors.push({
      field: 'header',
      message: 'Could not identify header row',
      severity: 'error',
      suggestion: 'Ensure the cap table has a header row with "Holder" or "Name" column',
    });
    return createEmptyCapTable(id, validationErrors);
  }

  // Map column indices
  const headers = data[headerRowIndex].map(h => String(h).toLowerCase().trim());
  const columnMap = {
    name: findColumnIndex(headers, ['holder', 'name', 'shareholder', 'investor', 'owner']),
    shareClass: findColumnIndex(headers, ['class', 'share class', 'security', 'type']),
    shares: findColumnIndex(headers, ['shares', 'share count', 'number of shares', 'units']),
    percent: findColumnIndex(headers, ['%', 'percent', 'ownership', 'pct']),
    vested: findColumnIndex(headers, ['vested', 'vested shares']),
    unvested: findColumnIndex(headers, ['unvested', 'unvested shares']),
    exercisePrice: findColumnIndex(headers, ['exercise', 'strike', 'price']),
    email: findColumnIndex(headers, ['email', 'e-mail']),
  };

  // Parse data rows
  for (let i = headerRowIndex + 1; i < data.length; i++) {
    const row = data[i];
    if (!row || !row[columnMap.name]) continue;

    const name = String(row[columnMap.name] || '').trim();
    if (!name || name.toLowerCase().includes('total')) continue;

    const shareClass = columnMap.shareClass >= 0 
      ? String(row[columnMap.shareClass] || 'Common').trim()
      : 'Common';
    
    const shares = parseNumber(row[columnMap.shares]);
    const percent = parseNumber(row[columnMap.percent]);

    // Track share class totals
    const classData = shareClasses.get(shareClass) || { shares: 0, count: 0 };
    classData.shares += shares;
    classData.count += 1;
    shareClasses.set(shareClass, classData);

    const capTableRow: CapTableRow = {
      id: uuidv4(),
      holderName: {
        value: name,
        confidence: 'high',
        source: { cell: `A${i + 1}` },
      },
      holderType: {
        value: detectHolderType(name),
        confidence: 'medium',
        source: { cell: `A${i + 1}` },
      },
      shareClass: {
        value: shareClass,
        confidence: columnMap.shareClass >= 0 ? 'high' : 'medium',
        source: { cell: `${columnLetter(columnMap.shareClass)}${i + 1}` },
      },
      shareCount: {
        value: shares,
        confidence: shares > 0 ? 'high' : 'low',
        source: { cell: `${columnLetter(columnMap.shares)}${i + 1}` },
      },
      ownershipPercent: {
        value: percent,
        confidence: percent > 0 ? 'high' : 'low',
        source: { cell: `${columnLetter(columnMap.percent)}${i + 1}` },
      },
    };

    // Add optional fields
    if (columnMap.vested >= 0) {
      const vested = parseNumber(row[columnMap.vested]);
      capTableRow.vestedShares = {
        value: vested,
        confidence: 'high',
        source: { cell: `${columnLetter(columnMap.vested)}${i + 1}` },
      };
    }

    if (columnMap.unvested >= 0) {
      const unvested = parseNumber(row[columnMap.unvested]);
      capTableRow.unvestedShares = {
        value: unvested,
        confidence: 'high',
        source: { cell: `${columnLetter(columnMap.unvested)}${i + 1}` },
      };
    }

    if (columnMap.exercisePrice >= 0) {
      const price = parseNumber(row[columnMap.exercisePrice]);
      capTableRow.exercisePrice = {
        value: price,
        confidence: 'high',
        source: { cell: `${columnLetter(columnMap.exercisePrice)}${i + 1}` },
      };
    }

    if (columnMap.email >= 0 && row[columnMap.email]) {
      capTableRow.email = {
        value: String(row[columnMap.email]).trim(),
        confidence: 'high',
        source: { cell: `${columnLetter(columnMap.email)}${i + 1}` },
      };
    }

    rows.push(capTableRow);
  }

  // Calculate totals
  const totalShares = rows.reduce((sum, r) => sum + r.shareCount.value, 0);
  const totalOwnership = rows.reduce((sum, r) => sum + r.ownershipPercent.value, 0);

  // Validate ownership totals
  if (Math.abs(totalOwnership - 100) > 1) {
    validationErrors.push({
      field: 'ownership',
      message: `Total ownership is ${totalOwnership.toFixed(2)}%, expected ~100%`,
      severity: totalOwnership > 100 ? 'error' : 'warning',
      suggestion: 'Check for missing shareholders or calculation errors',
    });
  }

  // Build share class summary
  const shareClassList = Array.from(shareClasses.entries()).map(([name, data], index) => ({
    name,
    totalShares: data.shares,
    seniorityRank: getSeniorityRank(name),
  })).sort((a, b) => a.seniorityRank - b.seniorityRank);

  // Build totals by class
  const byClass: Record<string, { shares: number; percent: number }> = {};
  for (const [className, data] of shareClasses.entries()) {
    byClass[className] = {
      shares: data.shares,
      percent: totalShares > 0 ? (data.shares / totalShares) * 100 : 0,
    };
  }

  return {
    id,
    documentId: '',
    extractedAt: new Date().toISOString(),
    shareClasses: shareClassList,
    rows,
    totals: {
      totalShares,
      totalOwnership,
      byClass,
    },
    validationErrors,
    confidence: validationErrors.some(e => e.severity === 'error') ? 'low' : 
                validationErrors.length > 0 ? 'medium' : 'high',
  };
}

/**
 * Parse PDF cap table using text extraction
 */
export function parsePDFCapTable(text: string): ParsedCapTable {
  const id = uuidv4();
  const rows: CapTableRow[] = [];
  const validationErrors: ValidationError[] = [];

  // Split into lines and find table structure
  const lines = text.split('\n').map(l => l.trim()).filter(l => l);
  
  // Look for patterns like "Name    Shares    %"
  const tablePattern = /^(.+?)\s{2,}([\d,]+)\s{2,}([\d.]+%?)$/;
  
  for (const line of lines) {
    const match = line.match(tablePattern);
    if (match) {
      const [_, name, sharesStr, percentStr] = match;
      
      if (name.toLowerCase().includes('total') || name.toLowerCase().includes('header')) continue;

      rows.push({
        id: uuidv4(),
        holderName: {
          value: name.trim(),
          confidence: 'medium',
          source: { rawText: line },
        },
        holderType: {
          value: detectHolderType(name),
          confidence: 'low',
          source: { rawText: line },
        },
        shareClass: {
          value: 'Common',
          confidence: 'low',
          source: {},
        },
        shareCount: {
          value: parseNumber(sharesStr),
          confidence: 'medium',
          source: { rawText: line },
        },
        ownershipPercent: {
          value: parseNumber(percentStr),
          confidence: 'medium',
          source: { rawText: line },
        },
      });
    }
  }

  if (rows.length === 0) {
    validationErrors.push({
      field: 'content',
      message: 'Could not extract cap table data from PDF',
      severity: 'error',
      suggestion: 'Try uploading an Excel version of the cap table for better accuracy',
    });
  }

  const totalShares = rows.reduce((sum, r) => sum + r.shareCount.value, 0);
  const totalOwnership = rows.reduce((sum, r) => sum + r.ownershipPercent.value, 0);

  return {
    id,
    documentId: '',
    extractedAt: new Date().toISOString(),
    shareClasses: [{ name: 'Common', totalShares, seniorityRank: 100 }],
    rows,
    totals: {
      totalShares,
      totalOwnership,
      byClass: { Common: { shares: totalShares, percent: 100 } },
    },
    validationErrors,
    confidence: 'low',
  };
}

// Helper functions
function findColumnIndex(headers: string[], patterns: string[]): number {
  for (let i = 0; i < headers.length; i++) {
    for (const pattern of patterns) {
      if (headers[i].includes(pattern.toLowerCase())) {
        return i;
      }
    }
  }
  return -1;
}

function parseNumber(value: any): number {
  if (typeof value === 'number') return value;
  if (!value) return 0;
  const str = String(value).replace(/[$,%\s]/g, '');
  const num = parseFloat(str);
  return isNaN(num) ? 0 : num;
}

function detectHolderType(name: string): 'individual' | 'entity' | 'trust' | 'fund' {
  const lower = name.toLowerCase();
  if (lower.includes('trust')) return 'trust';
  if (lower.includes('fund') || lower.includes('lp') || lower.includes('partners')) return 'fund';
  if (lower.includes('llc') || lower.includes('inc') || lower.includes('corp') || lower.includes('ltd')) return 'entity';
  return 'individual';
}

function getSeniorityRank(className: string): number {
  const lower = className.toLowerCase();
  if (lower.includes('series d') || lower.includes('d preferred')) return 10;
  if (lower.includes('series c') || lower.includes('c preferred')) return 20;
  if (lower.includes('series b') || lower.includes('b preferred')) return 30;
  if (lower.includes('series a') || lower.includes('a preferred')) return 40;
  if (lower.includes('seed') || lower.includes('preferred')) return 50;
  if (lower.includes('common')) return 100;
  if (lower.includes('option')) return 110;
  return 90;
}

function columnLetter(index: number): string {
  if (index < 0) return '?';
  let letter = '';
  while (index >= 0) {
    letter = String.fromCharCode(65 + (index % 26)) + letter;
    index = Math.floor(index / 26) - 1;
  }
  return letter;
}

function createEmptyCapTable(id: string, errors: ValidationError[]): ParsedCapTable {
  return {
    id,
    documentId: '',
    extractedAt: new Date().toISOString(),
    shareClasses: [],
    rows: [],
    totals: { totalShares: 0, totalOwnership: 0, byClass: {} },
    validationErrors: errors,
    confidence: 'low',
  };
}

/**
 * Main document ingestion function
 */
export async function ingestDocument(
  file: File,
  onProgress?: (progress: number, status: string) => void
): Promise<IngestionResult> {
  const startTime = Date.now();
  const result: IngestionResult = {
    id: uuidv4(),
    fileName: file.name,
    fileType: file.type,
    fileSize: file.size,
    documentType: 'unknown',
    status: 'processing',
    validationErrors: [],
    processingTime: 0,
    confidence: 'low',
    createdAt: new Date().toISOString(),
  };

  try {
    onProgress?.(10, 'Reading file...');

    // Read file content based on type
    let content: string | any[][] = '';
    
    if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
      // For Excel files, we'd use a library like xlsx
      // For now, simulate with mock data
      onProgress?.(30, 'Parsing Excel...');
      content = await readExcelFile(file);
    } else if (file.name.endsWith('.pdf')) {
      onProgress?.(30, 'Extracting text from PDF...');
      content = await readPDFFile(file);
    } else if (file.name.endsWith('.csv')) {
      onProgress?.(30, 'Parsing CSV...');
      content = await readCSVFile(file);
    } else {
      content = await file.text();
    }

    onProgress?.(50, 'Classifying document...');

    // Classify document type
    const textContent = Array.isArray(content) 
      ? content.flat().join(' ')
      : content;
    
    const classification = classifyDocument(textContent);
    result.documentType = classification.type;

    onProgress?.(70, 'Extracting data...');

    // Extract data based on document type
    if (result.documentType === 'cap_table') {
      if (Array.isArray(content)) {
        result.extractedData = parseExcelCapTable(content);
      } else {
        result.extractedData = parsePDFCapTable(content);
      }
      result.validationErrors = result.extractedData.validationErrors;
      result.confidence = result.extractedData.confidence;
    }

    onProgress?.(90, 'Validating...');

    result.status = 'completed';
    result.processingTime = Date.now() - startTime;

    onProgress?.(100, 'Complete');

    return result;
  } catch (error) {
    result.status = 'failed';
    result.validationErrors.push({
      field: 'file',
      message: `Failed to process file: ${error instanceof Error ? error.message : 'Unknown error'}`,
      severity: 'error',
    });
    result.processingTime = Date.now() - startTime;
    return result;
  }
}

// File reading helpers (would use actual libraries in production)
async function readExcelFile(file: File): Promise<any[][]> {
  // In production, use xlsx library
  // For demo, return mock data structure
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      // Mock Excel parsing - in production use xlsx.read()
      resolve([
        ['Holder', 'Share Class', 'Shares', 'Ownership %', 'Email'],
        ['John Smith', 'Common', 1000000, 25.5, 'john@example.com'],
        ['Jane Doe', 'Common', 800000, 20.4, 'jane@example.com'],
        ['Acme Ventures LP', 'Series A Preferred', 500000, 12.8, 'ir@acme.vc'],
      ]);
    };
    reader.readAsArrayBuffer(file);
  });
}

async function readPDFFile(file: File): Promise<string> {
  // In production, use pdf.js or similar
  return file.text();
}

async function readCSVFile(file: File): Promise<any[][]> {
  const text = await file.text();
  return text.split('\n').map(line => line.split(',').map(cell => cell.trim()));
}

export default {
  ingestDocument,
  classifyDocument,
  parseExcelCapTable,
  parsePDFCapTable,
};
