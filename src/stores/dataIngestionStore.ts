/**
 * PIVT Data Ingestion Store
 * Unified store for file uploads, parsing, and data diffusion across the platform
 */

import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import * as XLSX from 'xlsx';
import { diffusionEngine } from '@/services/realtimeDiffusion';
import registry from '@/services/documentTypeRegistry';

// ============================================================================
// TYPES
// ============================================================================

export type FileType = 'excel' | 'csv' | 'pdf' | 'json' | 'unknown';
export type DocumentCategory = 'kyc' | 'waterfall' | 'cap_table' | 'financials' | 'payout' | 'general';
export type ProcessingStatus = 'pending' | 'parsing' | 'mapping' | 'validating' | 'complete' | 'error';

export interface UploadedFile {
  id: string;
  name: string;
  size: number;
  type: FileType;
  category: DocumentCategory;
  categoryConfidence: number;
  uploadedAt: Date;
  status: ProcessingStatus;
  error?: string;
  rawData?: ArrayBuffer;
  parsedData?: ParsedFileData;
  mappedEntities?: MappedEntity[];
}

export interface ParsedFileData {
  sheets: ParsedSheet[];
  metadata: FileMetadata;
  parseTime: number;
  warnings: string[];
}

export interface ParsedSheet {
  name: string;
  headers: string[];
  rows: Record<string, any>[];
  detectedType: DocumentCategory;
  typeConfidence: number;
  columnMappings: ColumnMapping[];
}

export interface ColumnMapping {
  sourceColumn: string;
  targetField: string;
  confidence: number;
  dataType: 'string' | 'number' | 'currency' | 'date' | 'percentage' | 'boolean';
  sampleValues: any[];
}

export interface FileMetadata {
  author?: string;
  created?: Date;
  modified?: Date;
  sheetCount: number;
  totalRows: number;
}

export interface MappedEntity {
  id: string;
  type: 'stakeholder' | 'payment' | 'document' | 'kyc_check' | 'tranche' | 'distribution';
  sourceFile: string;
  sourceSheet: string;
  sourceRow: number;
  data: Record<string, any>;
  confidence: number;
  status: 'pending' | 'verified' | 'rejected';
  validationErrors: string[];
}

export interface DataDiffusion {
  entityId: string;
  targetComponents: string[];
  lastUpdated: Date;
  syncStatus: 'synced' | 'pending' | 'conflict';
}

// ============================================================================
// FIELD MAPPINGS FOR AUTO-DETECTION
// ============================================================================

const KYC_FIELDS = [
  'name', 'legal_name', 'entity_name', 'investor', 'stakeholder',
  'tax_id', 'ein', 'ssn', 'tin',
  'address', 'city', 'state', 'country', 'zip',
  'email', 'phone', 'contact',
  'kyc_status', 'verification_status', 'accreditation',
  'bank_name', 'account_number', 'routing_number', 'aba', 'swift',
  'beneficial_owner', 'authorized_signer'
];

const WATERFALL_FIELDS = [
  'tranche', 'priority', 'tier', 'level',
  'amount', 'allocation', 'percentage', 'share',
  'recipient', 'payee', 'beneficiary',
  'payment_type', 'distribution_type',
  'senior', 'junior', 'mezzanine', 'equity',
  'preferred', 'common', 'residual'
];

const CAP_TABLE_FIELDS = [
  'shareholder', 'stockholder', 'holder', 'owner',
  'shares', 'units', 'interests',
  'class', 'series', 'type',
  'ownership', 'percentage', 'stake',
  'vesting', 'vested', 'unvested',
  'strike_price', 'exercise_price', 'grant_date'
];

const FINANCIALS_FIELDS = [
  'revenue', 'sales', 'income',
  'ebitda', 'ebit', 'operating_income',
  'expenses', 'costs', 'opex', 'capex',
  'assets', 'liabilities', 'equity',
  'cash', 'debt', 'net_income',
  'gross_margin', 'net_margin', 'roi'
];

const PAYOUT_FIELDS = [
  'payment', 'payout', 'disbursement', 'distribution',
  'amount', 'proceeds', 'consideration',
  'recipient', 'payee', 'beneficiary',
  'bank', 'account', 'routing', 'wire',
  'payment_date', 'settlement_date', 'due_date'
];

// ============================================================================
// STORE
// ============================================================================

interface DataIngestionState {
  // File management
  files: Map<string, UploadedFile>;
  activeFileId: string | null;
  uploadQueue: string[];
  
  // Processing state
  isProcessing: boolean;
  processingProgress: number;
  processingMessage: string;
  
  // Data diffusion
  diffusions: Map<string, DataDiffusion>;
  subscribedComponents: Set<string>;
  
  // Entity cache (for quick lookups)
  entityCache: Map<string, MappedEntity>;
  
  // Actions
  uploadFile: (file: File) => Promise<string>;
  removeFile: (fileId: string) => void;
  setActiveFile: (fileId: string | null) => void;
  
  // Processing
  processFile: (fileId: string) => Promise<void>;
  reprocessFile: (fileId: string) => Promise<void>;
  
  // Mapping
  updateColumnMapping: (fileId: string, sheetIndex: number, columnIndex: number, mapping: Partial<ColumnMapping>) => void;
  confirmMappings: (fileId: string) => Promise<void>;
  
  // Entity management
  verifyEntity: (entityId: string) => void;
  rejectEntity: (entityId: string, reason: string) => void;
  updateEntityData: (entityId: string, data: Partial<Record<string, any>>) => void;
  
  // Diffusion
  subscribeComponent: (componentId: string) => void;
  unsubscribeComponent: (componentId: string) => void;
  getEntitiesForComponent: (componentId: string, entityType?: string) => MappedEntity[];
  
  // Bulk operations
  importAllVerified: () => Promise<void>;
  exportToOntology: () => Promise<void>;
  
  // Utilities
  getFilesByCategory: (category: DocumentCategory) => UploadedFile[];
  getProcessingStats: () => { total: number; complete: number; pending: number; errors: number };
}

export const useDataIngestionStore = create<DataIngestionState>()(
  subscribeWithSelector((set, get) => ({
    // Initial state
    files: new Map(),
    activeFileId: null,
    uploadQueue: [],
    isProcessing: false,
    processingProgress: 0,
    processingMessage: '',
    diffusions: new Map(),
    subscribedComponents: new Set(),
    entityCache: new Map(),
    
    // Upload file
    uploadFile: async (file: File) => {
      const fileId = `file-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const fileType = detectFileType(file.name);
      
      const uploadedFile: UploadedFile = {
        id: fileId,
        name: file.name,
        size: file.size,
        type: fileType,
        category: 'general',
        categoryConfidence: 0,
        uploadedAt: new Date(),
        status: 'pending',
      };
      
      // Read file data
      const arrayBuffer = await file.arrayBuffer();
      uploadedFile.rawData = arrayBuffer;
      
      set(state => {
        const newFiles = new Map(state.files);
        newFiles.set(fileId, uploadedFile);
        return { 
          files: newFiles,
          uploadQueue: [...state.uploadQueue, fileId]
        };
      });
      
      // Auto-process the file
      get().processFile(fileId);
      
      return fileId;
    },
    
    // Remove file
    removeFile: (fileId: string) => {
      set(state => {
        const newFiles = new Map(state.files);
        newFiles.delete(fileId);
        
        // Remove associated entities
        const newEntityCache = new Map(state.entityCache);
        state.entityCache.forEach((entity, id) => {
          if (entity.sourceFile === fileId) {
            newEntityCache.delete(id);
          }
        });
        
        return { 
          files: newFiles,
          entityCache: newEntityCache,
          activeFileId: state.activeFileId === fileId ? null : state.activeFileId
        };
      });
    },
    
    // Set active file
    setActiveFile: (fileId: string | null) => {
      set({ activeFileId: fileId });
    },
    
    // Process file
    processFile: async (fileId: string) => {
      const file = get().files.get(fileId);
      if (!file || !file.rawData) return;
      
      set(state => {
        const newFiles = new Map(state.files);
        const updatedFile = { ...file, status: 'parsing' as ProcessingStatus };
        newFiles.set(fileId, updatedFile);
        return { 
          files: newFiles, 
          isProcessing: true,
          processingProgress: 0,
          processingMessage: `Parsing ${file.name}...`
        };
      });
      
      try {
        const startTime = Date.now();
        
        // Parse based on file type
        let parsedData: ParsedFileData;
        
        if (file.type === 'excel' || file.type === 'csv') {
          parsedData = await parseSpreadsheet(file.rawData, file.name);
        } else if (file.type === 'json') {
          parsedData = await parseJSON(file.rawData);
        } else {
          throw new Error(`Unsupported file type: ${file.type}`);
        }
        
        parsedData.parseTime = Date.now() - startTime;
        
        // Detect category from parsed data
        const { category, confidence } = detectDocumentCategory(parsedData);
        
        set(state => {
          const newFiles = new Map(state.files);
          const updatedFile = { 
            ...file, 
            status: 'mapping' as ProcessingStatus,
            parsedData,
            category,
            categoryConfidence: confidence
          };
          newFiles.set(fileId, updatedFile);
          return { 
            files: newFiles,
            processingProgress: 50,
            processingMessage: `Mapping columns for ${file.name}...`
          };
        });
        
        // Map to entities
        const mappedEntities = mapToEntities(parsedData, fileId, category);
        
        set(state => {
          const newFiles = new Map(state.files);
          const updatedFile = { 
            ...state.files.get(fileId)!,
            status: 'complete' as ProcessingStatus,
            mappedEntities
          };
          newFiles.set(fileId, updatedFile);
          
          // Add to entity cache
          const newEntityCache = new Map(state.entityCache);
          mappedEntities.forEach(entity => {
            newEntityCache.set(entity.id, entity);
          });
          
          return { 
            files: newFiles,
            entityCache: newEntityCache,
            isProcessing: false,
            processingProgress: 100,
            processingMessage: `Completed processing ${file.name}`
          };
        });
        
      } catch (error) {
        set(state => {
          const newFiles = new Map(state.files);
          const updatedFile = { 
            ...file, 
            status: 'error' as ProcessingStatus,
            error: error instanceof Error ? error.message : 'Unknown error'
          };
          newFiles.set(fileId, updatedFile);
          return { 
            files: newFiles,
            isProcessing: false,
            processingProgress: 0,
            processingMessage: ''
          };
        });
      }
    },
    
    // Reprocess file
    reprocessFile: async (fileId: string) => {
      const file = get().files.get(fileId);
      if (!file) return;
      
      // Reset status and reprocess
      set(state => {
        const newFiles = new Map(state.files);
        const updatedFile = { 
          ...file, 
          status: 'pending' as ProcessingStatus,
          error: undefined,
          parsedData: undefined,
          mappedEntities: undefined
        };
        newFiles.set(fileId, updatedFile);
        return { files: newFiles };
      });
      
      await get().processFile(fileId);
    },
    
    // Update column mapping
    updateColumnMapping: (fileId: string, sheetIndex: number, columnIndex: number, mapping: Partial<ColumnMapping>) => {
      set(state => {
        const file = state.files.get(fileId);
        if (!file?.parsedData) return state;
        
        const newFiles = new Map(state.files);
        const newParsedData = { ...file.parsedData };
        const newSheets = [...newParsedData.sheets];
        const newSheet = { ...newSheets[sheetIndex] };
        const newMappings = [...newSheet.columnMappings];
        newMappings[columnIndex] = { ...newMappings[columnIndex], ...mapping };
        newSheet.columnMappings = newMappings;
        newSheets[sheetIndex] = newSheet;
        newParsedData.sheets = newSheets;
        
        const updatedFile = { ...file, parsedData: newParsedData };
        newFiles.set(fileId, updatedFile);
        
        return { files: newFiles };
      });
    },
    
    // Confirm mappings and regenerate entities
    confirmMappings: async (fileId: string) => {
      const file = get().files.get(fileId);
      if (!file?.parsedData) return;
      
      const mappedEntities = mapToEntities(file.parsedData, fileId, file.category);
      
      set(state => {
        const newFiles = new Map(state.files);
        const updatedFile = { ...file, mappedEntities };
        newFiles.set(fileId, updatedFile);
        
        // Update entity cache
        const newEntityCache = new Map(state.entityCache);
        // Remove old entities from this file
        state.entityCache.forEach((entity, id) => {
          if (entity.sourceFile === fileId) {
            newEntityCache.delete(id);
          }
        });
        // Add new entities
        mappedEntities.forEach(entity => {
          newEntityCache.set(entity.id, entity);
        });
        
        return { files: newFiles, entityCache: newEntityCache };
      });
    },
    
    // Verify entity
    verifyEntity: (entityId: string) => {
      set(state => {
        const entity = state.entityCache.get(entityId);
        if (!entity) return state;
        
        const newEntityCache = new Map(state.entityCache);
        newEntityCache.set(entityId, { ...entity, status: 'verified' });
        
        // Also update in file
        const newFiles = new Map(state.files);
        const file = newFiles.get(entity.sourceFile);
        if (file?.mappedEntities) {
          const updatedEntities = file.mappedEntities.map(e => 
            e.id === entityId ? { ...e, status: 'verified' as const } : e
          );
          newFiles.set(entity.sourceFile, { ...file, mappedEntities: updatedEntities });
        }
        
        return { entityCache: newEntityCache, files: newFiles };
      });
    },
    
    // Reject entity
    rejectEntity: (entityId: string, reason: string) => {
      set(state => {
        const entity = state.entityCache.get(entityId);
        if (!entity) return state;
        
        const newEntityCache = new Map(state.entityCache);
        newEntityCache.set(entityId, { 
          ...entity, 
          status: 'rejected',
          validationErrors: [...entity.validationErrors, reason]
        });
        
        return { entityCache: newEntityCache };
      });
    },
    
    // Update entity data
    updateEntityData: (entityId: string, data: Partial<Record<string, any>>) => {
      set(state => {
        const entity = state.entityCache.get(entityId);
        if (!entity) return state;
        
        const newEntityCache = new Map(state.entityCache);
        newEntityCache.set(entityId, { 
          ...entity, 
          data: { ...entity.data, ...data }
        });
        
        // Trigger diffusion update
        const newDiffusions = new Map(state.diffusions);
        const diffusion = newDiffusions.get(entityId) || {
          entityId,
          targetComponents: [],
          lastUpdated: new Date(),
          syncStatus: 'pending' as const
        };
        diffusion.lastUpdated = new Date();
        diffusion.syncStatus = 'pending';
        newDiffusions.set(entityId, diffusion);
        
        return { entityCache: newEntityCache, diffusions: newDiffusions };
      });
    },
    
    // Subscribe component
    subscribeComponent: (componentId: string) => {
      set(state => ({
        subscribedComponents: new Set([...state.subscribedComponents, componentId])
      }));
    },
    
    // Unsubscribe component
    unsubscribeComponent: (componentId: string) => {
      set(state => {
        const newSet = new Set(state.subscribedComponents);
        newSet.delete(componentId);
        return { subscribedComponents: newSet };
      });
    },
    
    // Get entities for component
    getEntitiesForComponent: (componentId: string, entityType?: string) => {
      const entities: MappedEntity[] = [];
      get().entityCache.forEach(entity => {
        if (!entityType || entity.type === entityType) {
          entities.push(entity);
        }
      });
      return entities;
    },
    
    // Import all verified entities to ontology
    importAllVerified: async () => {
      const verifiedEntities = Array.from(get().entityCache.values())
        .filter(e => e.status === 'verified');

      console.log(`Importing ${verifiedEntities.length} verified entities to ontology`);

      // Diffuse each entity through the platform
      for (const entity of verifiedEntities) {
        try {
          await diffusionEngine.ingest(
            entity.data,
            get().files.get(entity.sourceFile)?.category || 'general',
            entity.type,
            {
              documentId: entity.sourceFile,
              userId: 'system'
            },
            [
              { service: 'ontology', requiresAuth: true, queueIfOffline: true },
              { service: 'ui', requiresAuth: true, queueIfOffline: true },
              { service: 'analytics', requiresAuth: true, queueIfOffline: true }
            ]
          );
        } catch (error) {
          console.error(`Failed to diffuse entity ${entity.id}:`, error);
        }
      }

      // Mark as synced
      set(state => {
        const newDiffusions = new Map(state.diffusions);
        verifiedEntities.forEach(entity => {
          newDiffusions.set(entity.id, {
            entityId: entity.id,
            targetComponents: ['ontology', 'ui', 'analytics'],
            lastUpdated: new Date(),
            syncStatus: 'synced'
          });
        });
        return { diffusions: newDiffusions };
      });
    },
    
    // Export to ontology
    exportToOntology: async () => {
      await get().importAllVerified();
    },
    
    // Get files by category
    getFilesByCategory: (category: DocumentCategory) => {
      const files: UploadedFile[] = [];
      get().files.forEach(file => {
        if (file.category === category) {
          files.push(file);
        }
      });
      return files;
    },
    
    // Get processing stats
    getProcessingStats: () => {
      const files = Array.from(get().files.values());
      return {
        total: files.length,
        complete: files.filter(f => f.status === 'complete').length,
        pending: files.filter(f => f.status === 'pending' || f.status === 'parsing' || f.status === 'mapping').length,
        errors: files.filter(f => f.status === 'error').length
      };
    },
  }))
);

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

function detectFileType(filename: string): FileType {
  const ext = filename.toLowerCase().split('.').pop();
  switch (ext) {
    case 'xlsx':
    case 'xls':
    case 'xlsm':
      return 'excel';
    case 'csv':
      return 'csv';
    case 'pdf':
      return 'pdf';
    case 'json':
      return 'json';
    default:
      return 'unknown';
  }
}

async function parseSpreadsheet(data: ArrayBuffer, filename: string): Promise<ParsedFileData> {
  const workbook = XLSX.read(data, { type: 'array', cellDates: true });
  
  const sheets: ParsedSheet[] = workbook.SheetNames.map(sheetName => {
    const worksheet = workbook.Sheets[sheetName];
    const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' }) as any[][];
    
    if (jsonData.length === 0) {
      return {
        name: sheetName,
        headers: [],
        rows: [],
        detectedType: 'general' as DocumentCategory,
        typeConfidence: 0,
        columnMappings: []
      };
    }
    
    // Find header row (first non-empty row with mostly strings)
    let headerRowIndex = 0;
    for (let i = 0; i < Math.min(10, jsonData.length); i++) {
      const row = jsonData[i];
      const stringCount = row.filter(cell => typeof cell === 'string' && cell.trim()).length;
      if (stringCount > row.length * 0.5) {
        headerRowIndex = i;
        break;
      }
    }
    
    const headers = jsonData[headerRowIndex].map(h => String(h || '').trim());
    const dataRows = jsonData.slice(headerRowIndex + 1)
      .filter(row => row.some(cell => cell !== ''))
      .map(row => {
        const obj: Record<string, any> = {};
        headers.forEach((header, i) => {
          if (header) {
            obj[header] = row[i];
          }
        });
        return obj;
      });
    
    // Detect sheet type
    const { category, confidence } = detectSheetCategory(headers);
    
    // Create column mappings
    const columnMappings = headers.map((header, index) => {
      const { targetField, confidence: fieldConfidence } = mapColumnToField(header, category);
      const sampleValues = dataRows.slice(0, 5).map(row => row[header]).filter(v => v !== '');
      const dataType = detectDataType(sampleValues);
      
      return {
        sourceColumn: header,
        targetField,
        confidence: fieldConfidence,
        dataType,
        sampleValues
      };
    });
    
    return {
      name: sheetName,
      headers,
      rows: dataRows,
      detectedType: category,
      typeConfidence: confidence,
      columnMappings
    };
  });
  
  return {
    sheets,
    metadata: {
      sheetCount: sheets.length,
      totalRows: sheets.reduce((sum, s) => sum + s.rows.length, 0)
    },
    parseTime: 0,
    warnings: []
  };
}

async function parseJSON(data: ArrayBuffer): Promise<ParsedFileData> {
  const text = new TextDecoder().decode(data);
  const json = JSON.parse(text);
  
  // Convert JSON to sheet format
  const rows = Array.isArray(json) ? json : [json];
  const headers = rows.length > 0 ? Object.keys(rows[0]) : [];
  
  const { category, confidence } = detectSheetCategory(headers);
  
  const columnMappings = headers.map(header => {
    const { targetField, confidence: fieldConfidence } = mapColumnToField(header, category);
    const sampleValues = rows.slice(0, 5).map(row => row[header]).filter(v => v !== undefined);
    const dataType = detectDataType(sampleValues);
    
    return {
      sourceColumn: header,
      targetField,
      confidence: fieldConfidence,
      dataType,
      sampleValues
    };
  });
  
  return {
    sheets: [{
      name: 'Data',
      headers,
      rows,
      detectedType: category,
      typeConfidence: confidence,
      columnMappings
    }],
    metadata: {
      sheetCount: 1,
      totalRows: rows.length
    },
    parseTime: 0,
    warnings: []
  };
}

function detectDocumentCategory(parsedData: ParsedFileData): { category: DocumentCategory; confidence: number } {
  // Use the highest confidence sheet type
  let bestCategory: DocumentCategory = 'general';
  let bestConfidence = 0;
  
  parsedData.sheets.forEach(sheet => {
    if (sheet.typeConfidence > bestConfidence) {
      bestCategory = sheet.detectedType;
      bestConfidence = sheet.typeConfidence;
    }
  });
  
  return { category: bestCategory, confidence: bestConfidence };
}

function detectSheetCategory(headers: string[]): { category: DocumentCategory; confidence: number } {
  const normalizedHeaders = headers.map(h => h.toLowerCase().replace(/[^a-z0-9]/g, '_'));
  
  const scores: Record<DocumentCategory, number> = {
    kyc: 0,
    waterfall: 0,
    cap_table: 0,
    financials: 0,
    payout: 0,
    general: 0
  };
  
  normalizedHeaders.forEach(header => {
    if (KYC_FIELDS.some(f => header.includes(f) || f.includes(header))) scores.kyc++;
    if (WATERFALL_FIELDS.some(f => header.includes(f) || f.includes(header))) scores.waterfall++;
    if (CAP_TABLE_FIELDS.some(f => header.includes(f) || f.includes(header))) scores.cap_table++;
    if (FINANCIALS_FIELDS.some(f => header.includes(f) || f.includes(header))) scores.financials++;
    if (PAYOUT_FIELDS.some(f => header.includes(f) || f.includes(header))) scores.payout++;
  });
  
  let bestCategory: DocumentCategory = 'general';
  let bestScore = 0;
  
  Object.entries(scores).forEach(([category, score]) => {
    if (score > bestScore) {
      bestCategory = category as DocumentCategory;
      bestScore = score;
    }
  });
  
  const confidence = headers.length > 0 ? Math.min(bestScore / headers.length, 1) : 0;
  
  return { category: bestCategory, confidence };
}

function mapColumnToField(header: string, category: DocumentCategory): { targetField: string; confidence: number } {
  const normalized = header.toLowerCase().replace(/[^a-z0-9]/g, '_');
  
  // Get relevant field list based on category
  let fieldList: string[] = [];
  switch (category) {
    case 'kyc': fieldList = KYC_FIELDS; break;
    case 'waterfall': fieldList = WATERFALL_FIELDS; break;
    case 'cap_table': fieldList = CAP_TABLE_FIELDS; break;
    case 'financials': fieldList = FINANCIALS_FIELDS; break;
    case 'payout': fieldList = PAYOUT_FIELDS; break;
    default: fieldList = [...KYC_FIELDS, ...WATERFALL_FIELDS, ...CAP_TABLE_FIELDS];
  }
  
  // Find best match
  let bestMatch = normalized;
  let bestScore = 0;
  
  fieldList.forEach(field => {
    const score = calculateSimilarity(normalized, field);
    if (score > bestScore) {
      bestMatch = field;
      bestScore = score;
    }
  });
  
  return { targetField: bestMatch, confidence: bestScore };
}

function calculateSimilarity(a: string, b: string): number {
  if (a === b) return 1;
  if (a.includes(b) || b.includes(a)) return 0.8;
  
  // Simple word overlap
  const aWords = a.split('_');
  const bWords = b.split('_');
  const overlap = aWords.filter(w => bWords.includes(w)).length;
  
  return overlap / Math.max(aWords.length, bWords.length);
}

function detectDataType(values: any[]): ColumnMapping['dataType'] {
  if (values.length === 0) return 'string';
  
  const nonEmpty = values.filter(v => v !== null && v !== undefined && v !== '');
  if (nonEmpty.length === 0) return 'string';
  
  // Check for dates
  const dateCount = nonEmpty.filter(v => v instanceof Date || !isNaN(Date.parse(String(v)))).length;
  if (dateCount > nonEmpty.length * 0.8) return 'date';
  
  // Check for numbers
  const numCount = nonEmpty.filter(v => typeof v === 'number' || !isNaN(parseFloat(String(v).replace(/[$,]/g, '')))).length;
  if (numCount > nonEmpty.length * 0.8) {
    // Check for currency
    const hasCurrency = nonEmpty.some(v => String(v).includes('$') || String(v).includes('€'));
    if (hasCurrency) return 'currency';
    
    // Check for percentage
    const hasPercent = nonEmpty.some(v => String(v).includes('%'));
    if (hasPercent) return 'percentage';
    
    return 'number';
  }
  
  // Check for boolean
  const boolValues = ['true', 'false', 'yes', 'no', '1', '0', 'y', 'n'];
  const boolCount = nonEmpty.filter(v => boolValues.includes(String(v).toLowerCase())).length;
  if (boolCount > nonEmpty.length * 0.8) return 'boolean';
  
  return 'string';
}

function mapToEntities(parsedData: ParsedFileData, fileId: string, category: DocumentCategory): MappedEntity[] {
  const entities: MappedEntity[] = [];
  
  parsedData.sheets.forEach(sheet => {
    sheet.rows.forEach((row, rowIndex) => {
      const entityType = categoryToEntityType(sheet.detectedType || category);
      const entityId = `entity-${fileId}-${sheet.name}-${rowIndex}`;
      
      // Map row data using column mappings
      const mappedData: Record<string, any> = {};
      sheet.columnMappings.forEach(mapping => {
        if (mapping.targetField && row[mapping.sourceColumn] !== undefined) {
          mappedData[mapping.targetField] = transformValue(row[mapping.sourceColumn], mapping.dataType);
        }
      });
      
      // Calculate confidence based on mapped fields
      const mappedCount = Object.keys(mappedData).length;
      const confidence = mappedCount / Math.max(sheet.columnMappings.length, 1);
      
      // Validate entity
      const validationErrors = validateEntity(mappedData, entityType);
      
      entities.push({
        id: entityId,
        type: entityType,
        sourceFile: fileId,
        sourceSheet: sheet.name,
        sourceRow: rowIndex,
        data: mappedData,
        confidence,
        status: validationErrors.length === 0 ? 'pending' : 'pending',
        validationErrors
      });
    });
  });
  
  return entities;
}

function categoryToEntityType(category: DocumentCategory): MappedEntity['type'] {
  switch (category) {
    case 'kyc': return 'stakeholder';
    case 'waterfall': return 'tranche';
    case 'cap_table': return 'stakeholder';
    case 'payout': return 'payment';
    default: return 'document';
  }
}

function transformValue(value: any, dataType: ColumnMapping['dataType']): any {
  if (value === null || value === undefined || value === '') return null;
  
  switch (dataType) {
    case 'number':
    case 'currency':
      const num = parseFloat(String(value).replace(/[$,€£]/g, ''));
      return isNaN(num) ? null : num;
    case 'percentage':
      const pct = parseFloat(String(value).replace('%', ''));
      return isNaN(pct) ? null : pct / 100;
    case 'date':
      if (value instanceof Date) return value;
      const date = new Date(value);
      return isNaN(date.getTime()) ? null : date;
    case 'boolean':
      const str = String(value).toLowerCase();
      return ['true', 'yes', '1', 'y'].includes(str);
    default:
      return String(value);
  }
}

function validateEntity(data: Record<string, any>, type: MappedEntity['type']): string[] {
  const errors: string[] = [];
  
  switch (type) {
    case 'stakeholder':
      if (!data.name && !data.legal_name && !data.entity_name) {
        errors.push('Missing stakeholder name');
      }
      break;
    case 'payment':
      if (!data.amount && !data.payment_amount) {
        errors.push('Missing payment amount');
      }
      break;
    case 'tranche':
      if (!data.amount && !data.allocation) {
        errors.push('Missing tranche amount');
      }
      break;
  }
  
  return errors;
}

// Export singleton for direct access
export default useDataIngestionStore;
