/**
 * PIVT Document Processor
 * Unified document processing pipeline for PDF, Excel, and CSV files
 */

import * as XLSX from 'xlsx';

// Document types
export type DocumentType = 'pdf' | 'excel' | 'csv' | 'unknown';
export type DocumentCategory = 'spa' | 'cap_table' | 'payout_schedule' | 'wire_instructions' | 'kyc' | 'waterfall' | 'financials' | 'general';

// Extracted entity types
export interface ExtractedEntity {
  id: string;
  type: 'stakeholder' | 'payment' | 'tranche' | 'document' | 'company';
  confidence: number;
  source: {
    file: string;
    page?: number;
    row?: number;
    section?: string;
  };
  data: Record<string, any>;
  rawText?: string;
}

// Processing result
export interface ProcessingResult {
  success: boolean;
  documentType: DocumentType;
  category: DocumentCategory;
  entities: ExtractedEntity[];
  metadata: {
    fileName: string;
    fileSize: number;
    pageCount?: number;
    rowCount?: number;
    processingTime: number;
  };
  errors: string[];
  warnings: string[];
}

// Category detection patterns
const categoryPatterns: { category: DocumentCategory; patterns: RegExp[]; columnPatterns: string[] }[] = [
  {
    category: 'cap_table',
    patterns: [/cap\s*table/i, /capitalization/i, /shareholder/i, /equity\s*holder/i],
    columnPatterns: ['shareholder', 'shares', 'ownership', 'equity', 'class', 'preferred', 'common'],
  },
  {
    category: 'payout_schedule',
    patterns: [/payout/i, /payment\s*schedule/i, /disbursement/i, /distribution/i],
    columnPatterns: ['payment', 'amount', 'recipient', 'bank', 'wire', 'disbursement'],
  },
  {
    category: 'wire_instructions',
    patterns: [/wire\s*instruction/i, /bank\s*detail/i, /ach/i, /routing/i],
    columnPatterns: ['routing', 'account', 'bank', 'swift', 'iban', 'beneficiary'],
  },
  {
    category: 'kyc',
    patterns: [/kyc/i, /know\s*your\s*customer/i, /identity/i, /verification/i, /aml/i],
    columnPatterns: ['ssn', 'tax_id', 'ein', 'passport', 'license', 'dob', 'address'],
  },
  {
    category: 'waterfall',
    patterns: [/waterfall/i, /tranche/i, /priority/i, /distribution\s*order/i],
    columnPatterns: ['tranche', 'priority', 'tier', 'hurdle', 'carry', 'preferred'],
  },
  {
    category: 'spa',
    patterns: [/stock\s*purchase/i, /spa/i, /acquisition\s*agreement/i, /merger/i],
    columnPatterns: ['purchase', 'seller', 'buyer', 'consideration', 'closing'],
  },
  {
    category: 'financials',
    patterns: [/financial/i, /balance\s*sheet/i, /income\s*statement/i, /p&l/i],
    columnPatterns: ['revenue', 'expense', 'asset', 'liability', 'ebitda'],
  },
];

// Field mapping patterns for entity extraction
const fieldMappings: Record<string, { patterns: RegExp[]; type: string }> = {
  name: { patterns: [/^name$/i, /shareholder/i, /investor/i, /recipient/i, /payee/i, /beneficiary/i, /legal\s*name/i], type: 'string' },
  email: { patterns: [/email/i, /e-mail/i], type: 'string' },
  phone: { patterns: [/phone/i, /tel/i, /mobile/i, /cell/i], type: 'string' },
  address: { patterns: [/address/i, /street/i, /city/i, /state/i, /zip/i], type: 'string' },
  tax_id: { patterns: [/tax\s*id/i, /ssn/i, /ein/i, /tin/i], type: 'string' },
  ownership_percentage: { patterns: [/ownership/i, /percent/i, /%/i, /stake/i, /share\s*%/i], type: 'number' },
  shares: { patterns: [/shares/i, /units/i, /stock/i], type: 'number' },
  amount: { patterns: [/amount/i, /payment/i, /value/i, /consideration/i, /price/i], type: 'currency' },
  bank_name: { patterns: [/bank\s*name/i, /financial\s*institution/i, /bank$/i], type: 'string' },
  account_number: { patterns: [/account\s*(number|#|no)/i, /acct/i], type: 'string' },
  routing_number: { patterns: [/routing/i, /aba/i, /transit/i], type: 'string' },
  swift: { patterns: [/swift/i, /bic/i], type: 'string' },
  priority: { patterns: [/priority/i, /order/i, /rank/i, /tier/i], type: 'number' },
  tranche_name: { patterns: [/tranche/i, /class/i, /series/i], type: 'string' },
  role: { patterns: [/role/i, /type/i, /category/i, /class/i], type: 'string' },
};

// Generate unique ID
function generateId(): string {
  return `entity_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// Detect document type from file
export function detectDocumentType(file: File): DocumentType {
  const ext = file.name.split('.').pop()?.toLowerCase();
  
  if (ext === 'pdf') return 'pdf';
  if (['xlsx', 'xls', 'xlsm'].includes(ext || '')) return 'excel';
  if (ext === 'csv') return 'csv';
  
  // Check MIME type
  if (file.type === 'application/pdf') return 'pdf';
  if (file.type.includes('spreadsheet') || file.type.includes('excel')) return 'excel';
  if (file.type === 'text/csv') return 'csv';
  
  return 'unknown';
}

// Detect document category from content
export function detectCategory(headers: string[], content: string): DocumentCategory {
  const normalizedHeaders = headers.map(h => h.toLowerCase());
  const normalizedContent = content.toLowerCase();
  
  for (const { category, patterns, columnPatterns } of categoryPatterns) {
    // Check content patterns
    for (const pattern of patterns) {
      if (pattern.test(normalizedContent)) {
        return category;
      }
    }
    
    // Check column patterns
    const matchedColumns = columnPatterns.filter(cp => 
      normalizedHeaders.some(h => h.includes(cp))
    );
    if (matchedColumns.length >= 2) {
      return category;
    }
  }
  
  return 'general';
}

// Map column to field
function mapColumnToField(columnName: string): { field: string; type: string } | null {
  const normalized = columnName.toLowerCase().trim();
  
  for (const [field, { patterns, type }] of Object.entries(fieldMappings)) {
    for (const pattern of patterns) {
      if (pattern.test(normalized)) {
        return { field, type };
      }
    }
  }
  
  return null;
}

// Parse currency value
function parseCurrency(value: any): number {
  if (typeof value === 'number') return value;
  if (!value) return 0;
  
  const str = String(value).replace(/[$,\s]/g, '');
  const num = parseFloat(str);
  return isNaN(num) ? 0 : num;
}

// Parse percentage value
function parsePercentage(value: any): number {
  if (typeof value === 'number') {
    // If already a decimal (0.15), convert to percentage
    return value > 0 && value < 1 ? value * 100 : value;
  }
  if (!value) return 0;
  
  const str = String(value).replace(/[%\s]/g, '');
  const num = parseFloat(str);
  return isNaN(num) ? 0 : num;
}

// Process Excel file
export async function processExcelFile(file: File): Promise<ProcessingResult> {
  const startTime = Date.now();
  const errors: string[] = [];
  const warnings: string[] = [];
  const entities: ExtractedEntity[] = [];
  
  try {
    const arrayBuffer = await file.arrayBuffer();
    const workbook = XLSX.read(arrayBuffer, { type: 'array' });
    
    let totalRows = 0;
    
    for (const sheetName of workbook.SheetNames) {
      const sheet = workbook.Sheets[sheetName];
      const data = XLSX.utils.sheet_to_json<Record<string, any>>(sheet, { header: 1 });
      
      if (data.length < 2) continue;
      
      // Get headers from first row
      const headers = (data[0] as any[]).map(h => String(h || '').trim());
      const rows = data.slice(1) as any[][];
      totalRows += rows.length;
      
      // Detect category
      const category = detectCategory(headers, headers.join(' '));
      
      // Map columns to fields
      const columnMappings: { index: number; field: string; type: string }[] = [];
      headers.forEach((header, index) => {
        const mapping = mapColumnToField(header);
        if (mapping) {
          columnMappings.push({ index, ...mapping });
        }
      });
      
      // Determine entity type based on category
      let entityType: ExtractedEntity['type'] = 'stakeholder';
      if (category === 'payout_schedule' || category === 'wire_instructions') {
        entityType = 'payment';
      } else if (category === 'waterfall') {
        entityType = 'tranche';
      }
      
      // Extract entities from rows
      for (let rowIndex = 0; rowIndex < rows.length; rowIndex++) {
        const row = rows[rowIndex];
        if (!row || row.every(cell => !cell)) continue;
        
        const entityData: Record<string, any> = {};
        let hasData = false;
        
        for (const { index, field, type } of columnMappings) {
          let value = row[index];
          
          if (value !== undefined && value !== null && value !== '') {
            hasData = true;
            
            // Parse value based on type
            if (type === 'currency') {
              value = parseCurrency(value);
            } else if (type === 'number') {
              if (field === 'ownership_percentage') {
                value = parsePercentage(value);
              } else {
                value = parseFloat(value) || 0;
              }
            } else {
              value = String(value).trim();
            }
            
            entityData[field] = value;
          }
        }
        
        // Also capture unmapped columns
        headers.forEach((header, index) => {
          if (!columnMappings.find(m => m.index === index) && row[index]) {
            const key = header.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
            if (key) {
              entityData[key] = row[index];
            }
          }
        });
        
        if (hasData) {
          // Calculate confidence based on mapped fields
          const mappedFieldCount = Object.keys(entityData).filter(k => 
            Object.keys(fieldMappings).includes(k)
          ).length;
          const confidence = Math.min(0.5 + (mappedFieldCount * 0.1), 0.95);
          
          entities.push({
            id: generateId(),
            type: entityType,
            confidence,
            source: {
              file: file.name,
              row: rowIndex + 2, // +2 for header and 0-indexing
              section: sheetName,
            },
            data: entityData,
          });
        }
      }
    }
    
    // Detect overall category
    const allHeaders = workbook.SheetNames.flatMap(name => {
      const sheet = workbook.Sheets[name];
      const data = XLSX.utils.sheet_to_json<Record<string, any>>(sheet, { header: 1 });
      return data[0] ? (data[0] as any[]).map(h => String(h || '')) : [];
    });
    
    const category = detectCategory(allHeaders, file.name + ' ' + allHeaders.join(' '));
    
    return {
      success: true,
      documentType: 'excel',
      category,
      entities,
      metadata: {
        fileName: file.name,
        fileSize: file.size,
        rowCount: totalRows,
        processingTime: Date.now() - startTime,
      },
      errors,
      warnings,
    };
  } catch (error) {
    return {
      success: false,
      documentType: 'excel',
      category: 'general',
      entities: [],
      metadata: {
        fileName: file.name,
        fileSize: file.size,
        processingTime: Date.now() - startTime,
      },
      errors: [`Failed to process Excel file: ${error}`],
      warnings,
    };
  }
}

// Process CSV file
export async function processCSVFile(file: File): Promise<ProcessingResult> {
  const startTime = Date.now();
  const errors: string[] = [];
  const warnings: string[] = [];
  const entities: ExtractedEntity[] = [];
  
  try {
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter(line => line.trim());
    
    if (lines.length < 2) {
      return {
        success: false,
        documentType: 'csv',
        category: 'general',
        entities: [],
        metadata: {
          fileName: file.name,
          fileSize: file.size,
          rowCount: 0,
          processingTime: Date.now() - startTime,
        },
        errors: ['CSV file is empty or has no data rows'],
        warnings,
      };
    }
    
    // Parse CSV (simple implementation)
    const parseCSVLine = (line: string): string[] => {
      const result: string[] = [];
      let current = '';
      let inQuotes = false;
      
      for (let i = 0; i < line.length; i++) {
        const char = line[i];
        
        if (char === '"') {
          inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
          result.push(current.trim());
          current = '';
        } else {
          current += char;
        }
      }
      result.push(current.trim());
      
      return result;
    };
    
    const headers = parseCSVLine(lines[0]);
    const category = detectCategory(headers, file.name + ' ' + headers.join(' '));
    
    // Map columns
    const columnMappings: { index: number; field: string; type: string }[] = [];
    headers.forEach((header, index) => {
      const mapping = mapColumnToField(header);
      if (mapping) {
        columnMappings.push({ index, ...mapping });
      }
    });
    
    // Determine entity type
    let entityType: ExtractedEntity['type'] = 'stakeholder';
    if (category === 'payout_schedule' || category === 'wire_instructions') {
      entityType = 'payment';
    } else if (category === 'waterfall') {
      entityType = 'tranche';
    }
    
    // Process rows
    for (let i = 1; i < lines.length; i++) {
      const row = parseCSVLine(lines[i]);
      if (row.every(cell => !cell)) continue;
      
      const entityData: Record<string, any> = {};
      let hasData = false;
      
      for (const { index, field, type } of columnMappings) {
        let value: any = row[index];
        
        if (value !== undefined && value !== '') {
          hasData = true;
          
          if (type === 'currency') {
            value = parseCurrency(value);
          } else if (type === 'number') {
            if (field === 'ownership_percentage') {
              value = parsePercentage(value);
            } else {
              value = parseFloat(value) || 0;
            }
          }
          
          entityData[field] = value;
        }
      }
      
      // Capture unmapped columns
      headers.forEach((header, index) => {
        if (!columnMappings.find(m => m.index === index) && row[index]) {
          const key = header.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
          if (key) {
            entityData[key] = row[index];
          }
        }
      });
      
      if (hasData) {
        const mappedFieldCount = Object.keys(entityData).filter(k => 
          Object.keys(fieldMappings).includes(k)
        ).length;
        const confidence = Math.min(0.5 + (mappedFieldCount * 0.1), 0.95);
        
        entities.push({
          id: generateId(),
          type: entityType,
          confidence,
          source: {
            file: file.name,
            row: i + 1,
          },
          data: entityData,
        });
      }
    }
    
    return {
      success: true,
      documentType: 'csv',
      category,
      entities,
      metadata: {
        fileName: file.name,
        fileSize: file.size,
        rowCount: lines.length - 1,
        processingTime: Date.now() - startTime,
      },
      errors,
      warnings,
    };
  } catch (error) {
    return {
      success: false,
      documentType: 'csv',
      category: 'general',
      entities: [],
      metadata: {
        fileName: file.name,
        fileSize: file.size,
        processingTime: Date.now() - startTime,
      },
      errors: [`Failed to process CSV file: ${error}`],
      warnings,
    };
  }
}

// Process PDF file (text extraction)
export async function processPDFFile(file: File): Promise<ProcessingResult> {
  const startTime = Date.now();
  const errors: string[] = [];
  const warnings: string[] = [];
  const entities: ExtractedEntity[] = [];
  
  try {
    // For PDF processing, we'll use a simpler approach
    // In production, you'd use pdf.js or a server-side solution
    
    // Read file as array buffer
    const arrayBuffer = await file.arrayBuffer();
    
    // Simple PDF text extraction (basic implementation)
    // This extracts visible text from PDF streams
    const bytes = new Uint8Array(arrayBuffer);
    let text = '';
    
    // Look for text streams in PDF
    const decoder = new TextDecoder('utf-8', { fatal: false });
    const rawText = decoder.decode(bytes);
    
    // Extract text between BT and ET markers (PDF text objects)
    const textMatches = rawText.match(/BT[\s\S]*?ET/g) || [];
    for (const match of textMatches) {
      // Extract text from Tj and TJ operators
      const tjMatches = match.match(/\(([^)]*)\)\s*Tj/g) || [];
      for (const tj of tjMatches) {
        const textMatch = tj.match(/\(([^)]*)\)/);
        if (textMatch) {
          text += textMatch[1] + ' ';
        }
      }
    }
    
    // Also try to extract from streams
    const streamMatches = rawText.match(/stream[\s\S]*?endstream/g) || [];
    for (const stream of streamMatches) {
      // Look for readable text patterns
      const readable = stream.match(/[A-Za-z0-9@.\-_\s]{10,}/g) || [];
      text += readable.join(' ') + ' ';
    }
    
    // Clean up extracted text
    text = text
      .replace(/\\[nrt]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    
    // Detect category from text
    const category = detectCategory([], text);
    
    // Extract entities using pattern matching
    // Email addresses
    const emailMatches = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [];
    
    // Phone numbers
    const phoneMatches = text.match(/(\+?1?\s*[-.]?\s*)?(\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4})/g) || [];
    
    // Dollar amounts
    const amountMatches = text.match(/\$[\d,]+(?:\.\d{2})?/g) || [];
    
    // Percentages
    const percentMatches = text.match(/\d+(?:\.\d+)?%/g) || [];
    
    // Names (capitalized words)
    const nameMatches = text.match(/[A-Z][a-z]+(?:\s+[A-Z][a-z]+)+/g) || [];
    
    // Create entities from extracted data
    const uniqueEmails = [...new Set(emailMatches)];
    const uniqueNames = [...new Set(nameMatches)].slice(0, 20); // Limit to avoid noise
    
    // Try to associate names with emails
    for (let i = 0; i < Math.max(uniqueNames.length, uniqueEmails.length); i++) {
      const entityData: Record<string, any> = {};
      
      if (uniqueNames[i]) {
        entityData.name = uniqueNames[i];
      }
      if (uniqueEmails[i]) {
        entityData.email = uniqueEmails[i];
      }
      if (phoneMatches[i]) {
        entityData.phone = phoneMatches[i];
      }
      
      if (Object.keys(entityData).length > 0) {
        entities.push({
          id: generateId(),
          type: 'stakeholder',
          confidence: 0.6, // Lower confidence for PDF extraction
          source: {
            file: file.name,
            section: 'Extracted from PDF',
          },
          data: entityData,
          rawText: text.substring(0, 500),
        });
      }
    }
    
    // Extract payment entities from amounts
    for (const amount of amountMatches.slice(0, 10)) {
      entities.push({
        id: generateId(),
        type: 'payment',
        confidence: 0.5,
        source: {
          file: file.name,
          section: 'Extracted from PDF',
        },
        data: {
          amount: parseCurrency(amount),
        },
      });
    }
    
    if (text.length < 100) {
      warnings.push('Limited text could be extracted from PDF. Consider using OCR for scanned documents.');
    }
    
    return {
      success: true,
      documentType: 'pdf',
      category,
      entities,
      metadata: {
        fileName: file.name,
        fileSize: file.size,
        processingTime: Date.now() - startTime,
      },
      errors,
      warnings,
    };
  } catch (error) {
    return {
      success: false,
      documentType: 'pdf',
      category: 'general',
      entities: [],
      metadata: {
        fileName: file.name,
        fileSize: file.size,
        processingTime: Date.now() - startTime,
      },
      errors: [`Failed to process PDF file: ${error}`],
      warnings,
    };
  }
}

// Main processing function
export async function processDocument(file: File): Promise<ProcessingResult> {
  const documentType = detectDocumentType(file);
  
  switch (documentType) {
    case 'excel':
      return processExcelFile(file);
    case 'csv':
      return processCSVFile(file);
    case 'pdf':
      return processPDFFile(file);
    default:
      return {
        success: false,
        documentType: 'unknown',
        category: 'general',
        entities: [],
        metadata: {
          fileName: file.name,
          fileSize: file.size,
          processingTime: 0,
        },
        errors: [`Unsupported file type: ${file.name}`],
        warnings: [],
      };
  }
}

export default {
  processDocument,
  processExcelFile,
  processCSVFile,
  processPDFFile,
  detectDocumentType,
  detectCategory,
};
