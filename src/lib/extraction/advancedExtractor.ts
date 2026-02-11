/**
 * Advanced Multi-Pass Document Extraction Engine
 * Enterprise-grade extraction with high accuracy for ultra-complex deals
 */

// ============================================================================
// TYPES
// ============================================================================

export interface ExtractionConfig {
  passes: number;
  confidenceThreshold: number;
  enableFuzzyMatching: boolean;
  enableCrossValidation: boolean;
  enableEntityResolution: boolean;
  maxEntitiesPerDocument: number;
  parallelProcessing: boolean;
}

export interface ExtractedField {
  name: string;
  value: string | number | boolean | null;
  rawValue: string;
  confidence: number;
  source: {
    document: string;
    sheet?: string;
    row?: number;
    column?: string;
    page?: number;
    position?: { x: number; y: number };
  };
  validationStatus: 'valid' | 'warning' | 'error' | 'unvalidated';
  validationMessages: string[];
  alternatives: Array<{ value: string; confidence: number }>;
}

export interface ExtractedEntity {
  id: string;
  type: 'stakeholder' | 'payment' | 'document' | 'tranche' | 'wire_instruction' | 'company' | 'bank_account';
  fields: Record<string, ExtractedField>;
  confidence: number;
  sources: string[];
  relationships: Array<{
    targetId: string;
    type: string;
    confidence: number;
  }>;
  extractionPasses: number;
  needsReview: boolean;
  reviewReasons: string[];
}

export interface ExtractionResult {
  documentId: string;
  documentName: string;
  documentType: string;
  entities: ExtractedEntity[];
  totalConfidence: number;
  processingTime: number;
  passes: number;
  warnings: string[];
  errors: string[];
  metadata: {
    rowCount?: number;
    columnCount?: number;
    pageCount?: number;
    fileSize: number;
    extractedAt: string;
  };
}

export interface BatchExtractionResult {
  batchId: string;
  documents: ExtractionResult[];
  totalEntities: number;
  averageConfidence: number;
  totalProcessingTime: number;
  crossDocumentValidation: CrossDocumentValidation;
  entityResolution: EntityResolutionResult;
}

export interface CrossDocumentValidation {
  discrepancies: Array<{
    id: string;
    type: 'name_mismatch' | 'amount_mismatch' | 'date_mismatch' | 'missing_reference' | 'duplicate_entity';
    severity: 'critical' | 'high' | 'medium' | 'low';
    entities: string[];
    documents: string[];
    description: string;
    suggestedResolution: string;
  }>;
  consistencyScore: number;
}

export interface EntityResolutionResult {
  mergedEntities: Array<{
    canonicalId: string;
    mergedIds: string[];
    confidence: number;
    matchReasons: string[];
  }>;
  potentialDuplicates: Array<{
    entityIds: string[];
    similarity: number;
    matchedFields: string[];
  }>;
}

// ============================================================================
// DEFAULT CONFIG
// ============================================================================

export const DEFAULT_EXTRACTION_CONFIG: ExtractionConfig = {
  passes: 3,
  confidenceThreshold: 0.7,
  enableFuzzyMatching: true,
  enableCrossValidation: true,
  enableEntityResolution: true,
  maxEntitiesPerDocument: 1000,
  parallelProcessing: true,
};

// ============================================================================
// FIELD PATTERNS - High accuracy pattern matching
// ============================================================================

const FIELD_PATTERNS = {
  // Name patterns
  name: {
    patterns: [
      /^(?:shareholder|stakeholder|investor|employee|founder|owner|payee|recipient|beneficiary)[\s_-]*(?:name)?$/i,
      /^(?:full[\s_-]*)?name$/i,
      /^(?:first[\s_-]*name|last[\s_-]*name|legal[\s_-]*name)$/i,
      /^party[\s_-]*(?:name)?$/i,
      /^entity[\s_-]*(?:name)?$/i,
    ],
    validator: (value: string) => {
      if (!value || value.length < 2) return { valid: false, message: 'Name too short' };
      if (/^\d+$/.test(value)) return { valid: false, message: 'Name cannot be all numbers' };
      if (value.length > 200) return { valid: false, message: 'Name too long' };
      return { valid: true };
    },
    normalizer: (value: string) => {
      return value
        .trim()
        .replace(/\s+/g, ' ')
        .replace(/[^\w\s\-\.\,\']/g, '')
        .split(' ')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(' ');
    },
  },

  // Email patterns
  email: {
    patterns: [
      /^e[\s_-]*mail(?:[\s_-]*address)?$/i,
      /^contact[\s_-]*email$/i,
      /^primary[\s_-]*email$/i,
    ],
    validator: (value: string) => {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(value)) return { valid: false, message: 'Invalid email format' };
      return { valid: true };
    },
    normalizer: (value: string) => value.trim().toLowerCase(),
  },

  // Amount/Money patterns
  amount: {
    patterns: [
      /^(?:payment[\s_-]*)?amount$/i,
      /^(?:total[\s_-]*)?(?:proceeds|payout|disbursement|consideration)$/i,
      /^(?:share[\s_-]*)?(?:value|price)$/i,
      /^(?:gross|net)[\s_-]*(?:amount|proceeds)$/i,
      /^purchase[\s_-]*price$/i,
      /^(?:usd|dollar)[\s_-]*(?:amount)?$/i,
    ],
    validator: (value: string | number) => {
      const numValue = typeof value === 'string' ? parseFloat(value.replace(/[$,]/g, '')) : value;
      if (isNaN(numValue)) return { valid: false, message: 'Invalid number format' };
      if (numValue < 0) return { valid: false, message: 'Amount cannot be negative' };
      if (numValue > 100000000000) return { valid: false, message: 'Amount exceeds reasonable limit' };
      return { valid: true };
    },
    normalizer: (value: string | number) => {
      if (typeof value === 'number') return value;
      return parseFloat(value.replace(/[$,\s]/g, ''));
    },
  },

  // Percentage/Ownership patterns
  percentage: {
    patterns: [
      /^(?:ownership[\s_-]*)?(?:percentage|percent|pct|%)$/i,
      /^(?:equity[\s_-]*)?(?:stake|share|interest)[\s_-]*(?:%|pct)?$/i,
      /^(?:pro[\s_-]*rata|allocation)[\s_-]*(?:%|pct)?$/i,
      /^(?:fully[\s_-]*diluted[\s_-]*)?(?:ownership|%)$/i,
    ],
    validator: (value: string | number) => {
      const numValue = typeof value === 'string' ? parseFloat(value.replace(/%/g, '')) : value;
      if (isNaN(numValue)) return { valid: false, message: 'Invalid percentage format' };
      if (numValue < 0 || numValue > 100) return { valid: false, message: 'Percentage must be 0-100' };
      return { valid: true };
    },
    normalizer: (value: string | number) => {
      if (typeof value === 'number') return value;
      return parseFloat(value.replace(/%/g, ''));
    },
  },

  // Bank routing number
  routing_number: {
    patterns: [
      /^(?:aba[\s_-]*)?routing[\s_-]*(?:number|#|no)?$/i,
      /^(?:bank[\s_-]*)?routing$/i,
      /^aba[\s_-]*(?:number|#)?$/i,
      /^rtn$/i,
    ],
    validator: (value: string) => {
      const cleaned = value.replace(/[\s\-]/g, '');
      if (!/^\d{9}$/.test(cleaned)) return { valid: false, message: 'Routing number must be 9 digits' };
      // ABA checksum validation
      const digits = cleaned.split('').map(Number);
      const checksum = (3 * (digits[0] + digits[3] + digits[6]) +
                       7 * (digits[1] + digits[4] + digits[7]) +
                       1 * (digits[2] + digits[5] + digits[8])) % 10;
      if (checksum !== 0) return { valid: false, message: 'Invalid routing number checksum' };
      return { valid: true };
    },
    normalizer: (value: string) => value.replace(/[\s\-]/g, ''),
  },

  // Account number
  account_number: {
    patterns: [
      /^(?:bank[\s_-]*)?account[\s_-]*(?:number|#|no)?$/i,
      /^acct[\s_-]*(?:number|#|no)?$/i,
      /^dda[\s_-]*(?:number)?$/i,
    ],
    validator: (value: string) => {
      const cleaned = value.replace(/[\s\-]/g, '');
      if (!/^\d{4,17}$/.test(cleaned)) return { valid: false, message: 'Account number must be 4-17 digits' };
      return { valid: true };
    },
    normalizer: (value: string) => value.replace(/[\s\-]/g, ''),
  },

  // Tax ID (SSN/EIN)
  tax_id: {
    patterns: [
      /^(?:tax[\s_-]*)?(?:id|identification)[\s_-]*(?:number|#)?$/i,
      /^(?:ssn|ein|tin|itin)$/i,
      /^social[\s_-]*security[\s_-]*(?:number|#)?$/i,
      /^employer[\s_-]*(?:id|identification)[\s_-]*(?:number|#)?$/i,
    ],
    validator: (value: string) => {
      const cleaned = value.replace(/[\s\-]/g, '');
      // SSN format: 9 digits, not starting with 000, 666, or 900-999
      const ssnRegex = /^(?!000|666|9\d{2})\d{3}(?!00)\d{2}(?!0000)\d{4}$/;
      // EIN format: 9 digits
      const einRegex = /^\d{9}$/;
      if (!ssnRegex.test(cleaned) && !einRegex.test(cleaned)) {
        return { valid: false, message: 'Invalid SSN or EIN format' };
      }
      return { valid: true };
    },
    normalizer: (value: string) => value.replace(/[\s]/g, ''),
  },

  // Share count
  shares: {
    patterns: [
      /^(?:number[\s_-]*of[\s_-]*)?shares$/i,
      /^share[\s_-]*(?:count|quantity|amount)$/i,
      /^(?:common|preferred|vested|unvested)[\s_-]*shares$/i,
      /^(?:total[\s_-]*)?(?:shares|units)$/i,
    ],
    validator: (value: string | number) => {
      const numValue = typeof value === 'string' ? parseFloat(value.replace(/,/g, '')) : value;
      if (isNaN(numValue)) return { valid: false, message: 'Invalid share count' };
      if (numValue < 0) return { valid: false, message: 'Share count cannot be negative' };
      if (!Number.isInteger(numValue) && numValue % 1 !== 0) {
        return { valid: false, message: 'Share count should be a whole number' };
      }
      return { valid: true };
    },
    normalizer: (value: string | number) => {
      if (typeof value === 'number') return Math.round(value);
      return Math.round(parseFloat(value.replace(/,/g, '')));
    },
  },

  // Date patterns
  date: {
    patterns: [
      /^(?:effective[\s_-]*)?date$/i,
      /^(?:closing|vesting|grant|exercise)[\s_-]*date$/i,
      /^(?:start|end|expiration)[\s_-]*date$/i,
    ],
    validator: (value: string) => {
      const date = new Date(value);
      if (isNaN(date.getTime())) return { valid: false, message: 'Invalid date format' };
      if (date.getFullYear() < 1900 || date.getFullYear() > 2100) {
        return { valid: false, message: 'Date year out of reasonable range' };
      }
      return { valid: true };
    },
    normalizer: (value: string) => {
      const date = new Date(value);
      return date.toISOString().split('T')[0];
    },
  },

  // Entity type
  entity_type: {
    patterns: [
      /^(?:entity[\s_-]*)?type$/i,
      /^(?:shareholder|investor)[\s_-]*type$/i,
      /^(?:legal[\s_-]*)?entity[\s_-]*(?:type|classification)$/i,
    ],
    validator: (value: string) => {
      const validTypes = ['individual', 'trust', 'llc', 'corporation', 'partnership', 'estate', 'ira', '401k'];
      const normalized = value.toLowerCase().trim();
      if (!validTypes.some(t => normalized.includes(t))) {
        return { valid: false, message: 'Unknown entity type' };
      }
      return { valid: true };
    },
    normalizer: (value: string) => {
      const normalized = value.toLowerCase().trim();
      if (normalized.includes('individual') || normalized.includes('person')) return 'individual';
      if (normalized.includes('trust')) return 'trust';
      if (normalized.includes('llc') || normalized.includes('limited liability')) return 'llc';
      if (normalized.includes('corp') || normalized.includes('inc')) return 'corporation';
      if (normalized.includes('partner')) return 'partnership';
      if (normalized.includes('estate')) return 'estate';
      if (normalized.includes('ira')) return 'ira';
      if (normalized.includes('401k') || normalized.includes('401(k)')) return '401k';
      return value;
    },
  },
};

// ============================================================================
// DOCUMENT TYPE DETECTION
// ============================================================================

interface DocumentTypeSignature {
  type: string;
  requiredColumns: string[][];
  optionalColumns: string[][];
  contentPatterns: RegExp[];
  weight: number;
}

const DOCUMENT_SIGNATURES: DocumentTypeSignature[] = [
  {
    type: 'cap_table',
    requiredColumns: [
      ['shareholder', 'stakeholder', 'investor', 'owner', 'name'],
      ['shares', 'units', 'ownership', 'equity', 'percentage', '%'],
    ],
    optionalColumns: [
      ['class', 'type', 'series'],
      ['vested', 'unvested'],
      ['price', 'value'],
    ],
    contentPatterns: [
      /cap(?:italization)?[\s_-]*table/i,
      /equity[\s_-]*(?:schedule|summary)/i,
      /shareholder[\s_-]*(?:list|register)/i,
    ],
    weight: 1.0,
  },
  {
    type: 'payout_schedule',
    requiredColumns: [
      ['payee', 'recipient', 'stakeholder', 'name'],
      ['amount', 'payment', 'proceeds', 'payout', 'disbursement'],
    ],
    optionalColumns: [
      ['bank', 'routing', 'account'],
      ['tax', 'withholding'],
      ['net', 'gross'],
    ],
    contentPatterns: [
      /payout[\s_-]*(?:schedule|summary)/i,
      /payment[\s_-]*(?:schedule|summary|breakdown)/i,
      /disbursement[\s_-]*(?:schedule|summary)/i,
      /proceeds[\s_-]*(?:allocation|distribution)/i,
    ],
    weight: 1.0,
  },
  {
    type: 'wire_instructions',
    requiredColumns: [
      ['bank', 'financial[\s_-]*institution'],
      ['routing', 'aba'],
      ['account'],
    ],
    optionalColumns: [
      ['swift', 'bic'],
      ['beneficiary'],
      ['reference'],
    ],
    contentPatterns: [
      /wire[\s_-]*(?:instructions?|transfer)/i,
      /bank[\s_-]*(?:details?|information)/i,
      /payment[\s_-]*(?:instructions?|details?)/i,
    ],
    weight: 1.0,
  },
  {
    type: 'kyc_document',
    requiredColumns: [
      ['name', 'entity', 'individual'],
      ['tax[\s_-]*id', 'ssn', 'ein', 'tin'],
    ],
    optionalColumns: [
      ['address', 'city', 'state', 'zip'],
      ['date[\s_-]*of[\s_-]*birth', 'dob'],
      ['id[\s_-]*type', 'document[\s_-]*type'],
    ],
    contentPatterns: [
      /kyc/i,
      /know[\s_-]*your[\s_-]*customer/i,
      /identity[\s_-]*verification/i,
      /beneficial[\s_-]*owner/i,
    ],
    weight: 1.0,
  },
  {
    type: 'waterfall',
    requiredColumns: [
      ['tier', 'tranche', 'priority', 'level'],
      ['amount', 'allocation', 'distribution'],
    ],
    optionalColumns: [
      ['percentage', '%', 'share'],
      ['recipient', 'payee'],
      ['cap', 'ceiling', 'limit'],
    ],
    contentPatterns: [
      /waterfall/i,
      /distribution[\s_-]*(?:schedule|priority)/i,
      /payment[\s_-]*priority/i,
      /tranche[\s_-]*(?:structure|allocation)/i,
    ],
    weight: 1.0,
  },
];

// ============================================================================
// ADVANCED EXTRACTOR CLASS
// ============================================================================

export class AdvancedExtractor {
  private config: ExtractionConfig;
  private extractionCache: Map<string, ExtractionResult> = new Map();

  constructor(config: Partial<ExtractionConfig> = {}) {
    this.config = { ...DEFAULT_EXTRACTION_CONFIG, ...config };
  }

  /**
   * Detect document type with confidence scoring
   */
  detectDocumentType(
    columns: string[],
    sampleContent: string,
    filename: string
  ): { type: string; confidence: number; signals: string[] } {
    const normalizedColumns = columns.map(c => c.toLowerCase().trim());
    const normalizedFilename = filename.toLowerCase();
    const signals: string[] = [];
    
    let bestMatch = { type: 'unknown', score: 0 };

    for (const signature of DOCUMENT_SIGNATURES) {
      let score = 0;
      const matchedSignals: string[] = [];

      // Check required columns
      let requiredMatches = 0;
      for (const requiredGroup of signature.requiredColumns) {
        const hasMatch = normalizedColumns.some(col =>
          requiredGroup.some(pattern => new RegExp(pattern, 'i').test(col))
        );
        if (hasMatch) {
          requiredMatches++;
          matchedSignals.push(`Required column group matched: ${requiredGroup.join('|')}`);
        }
      }
      
      // All required columns must be present
      if (requiredMatches < signature.requiredColumns.length) continue;
      
      score += requiredMatches * 0.3;

      // Check optional columns (bonus)
      for (const optionalGroup of signature.optionalColumns) {
        const hasMatch = normalizedColumns.some(col =>
          optionalGroup.some(pattern => new RegExp(pattern, 'i').test(col))
        );
        if (hasMatch) {
          score += 0.1;
          matchedSignals.push(`Optional column matched: ${optionalGroup.join('|')}`);
        }
      }

      // Check content patterns
      for (const pattern of signature.contentPatterns) {
        if (pattern.test(sampleContent) || pattern.test(normalizedFilename)) {
          score += 0.15;
          matchedSignals.push(`Content pattern matched: ${pattern.source}`);
        }
      }

      // Apply weight
      score *= signature.weight;

      if (score > bestMatch.score) {
        bestMatch = { type: signature.type, score };
        signals.length = 0;
        signals.push(...matchedSignals);
      }
    }

    // Normalize confidence to 0-1 range
    const confidence = Math.min(bestMatch.score / 1.5, 1);

    return {
      type: bestMatch.type,
      confidence,
      signals,
    };
  }

  /**
   * Extract field with multi-pass refinement
   */
  extractField(
    columnName: string,
    value: unknown,
    documentName: string,
    location: { row?: number; column?: string; sheet?: string }
  ): ExtractedField | null {
    const normalizedColumn = columnName.toLowerCase().trim();
    let matchedFieldType: string | null = null;
    let bestPattern: { name: string; config: typeof FIELD_PATTERNS[keyof typeof FIELD_PATTERNS] } | null = null;

    // Find matching field pattern
    for (const [fieldName, config] of Object.entries(FIELD_PATTERNS)) {
      for (const pattern of config.patterns) {
        if (pattern.test(normalizedColumn)) {
          matchedFieldType = fieldName;
          bestPattern = { name: fieldName, config };
          break;
        }
      }
      if (matchedFieldType) break;
    }

    if (!bestPattern || value === null || value === undefined || value === '') {
      return null;
    }

    const rawValue = String(value);
    const normalizedValue = bestPattern.config.normalizer(rawValue);
    const validation = bestPattern.config.validator(rawValue);

    // Calculate confidence based on validation and pattern match strength
    let confidence = 0.5; // Base confidence
    if (validation.valid) confidence += 0.3;
    
    // Boost confidence if column name is an exact match
    const exactMatch = bestPattern.config.patterns.some(p => 
      p.test(normalizedColumn) && normalizedColumn.length < 30
    );
    if (exactMatch) confidence += 0.2;

    return {
      name: bestPattern.name,
      value: normalizedValue,
      rawValue,
      confidence,
      source: {
        document: documentName,
        sheet: location.sheet,
        row: location.row,
        column: location.column,
      },
      validationStatus: validation.valid ? 'valid' : 'error',
      validationMessages: validation.valid ? [] : [validation.message || 'Validation failed'],
      alternatives: [],
    };
  }

  /**
   * Extract entities from parsed data
   */
  extractEntities(
    data: Record<string, unknown>[],
    columns: string[],
    documentName: string,
    documentType: string
  ): ExtractedEntity[] {
    const entities: ExtractedEntity[] = [];

    for (let rowIndex = 0; rowIndex < data.length; rowIndex++) {
      const row = data[rowIndex];
      const fields: Record<string, ExtractedField> = {};
      let entityConfidence = 0;
      let fieldCount = 0;

      for (const column of columns) {
        const value = row[column];
        const field = this.extractField(column, value, documentName, {
          row: rowIndex + 1,
          column,
        });

        if (field) {
          fields[field.name] = field;
          entityConfidence += field.confidence;
          fieldCount++;
        }
      }

      // Skip rows with no extracted fields
      if (fieldCount === 0) continue;

      // Determine entity type based on document type and fields
      let entityType: ExtractedEntity['type'] = 'stakeholder';
      if (documentType === 'wire_instructions') entityType = 'wire_instruction';
      else if (documentType === 'waterfall') entityType = 'tranche';
      else if (fields.amount && !fields.shares) entityType = 'payment';

      const needsReview = entityConfidence / fieldCount < this.config.confidenceThreshold;
      const reviewReasons: string[] = [];
      
      if (needsReview) {
        reviewReasons.push('Low overall confidence');
      }
      
      // Check for specific issues
      Object.values(fields).forEach(field => {
        if (field.validationStatus === 'error') {
          reviewReasons.push(`${field.name}: ${field.validationMessages.join(', ')}`);
        }
      });

      entities.push({
        id: `entity-${documentName}-${rowIndex}`,
        type: entityType,
        fields,
        confidence: fieldCount > 0 ? entityConfidence / fieldCount : 0,
        sources: [documentName],
        relationships: [],
        extractionPasses: 1,
        needsReview,
        reviewReasons,
      });
    }

    return entities;
  }

  /**
   * Multi-pass extraction for improved accuracy
   */
  async multiPassExtraction(
    data: Record<string, unknown>[],
    columns: string[],
    documentName: string,
    documentType: string
  ): Promise<ExtractedEntity[]> {
    let entities = this.extractEntities(data, columns, documentName, documentType);

    for (let pass = 2; pass <= this.config.passes; pass++) {
      // Pass 2: Cross-field validation
      if (pass === 2) {
        entities = this.crossFieldValidation(entities);
      }

      // Pass 3: Entity relationship inference
      if (pass === 3) {
        entities = this.inferRelationships(entities);
      }

      // Update pass count
      entities = entities.map(e => ({ ...e, extractionPasses: pass }));
    }

    return entities;
  }

  /**
   * Cross-field validation to improve accuracy
   */
  private crossFieldValidation(entities: ExtractedEntity[]): ExtractedEntity[] {
    return entities.map(entity => {
      const fields = { ...entity.fields };
      const reviewReasons = [...entity.reviewReasons];

      // Validate name + email consistency
      if (fields.name && fields.email) {
        const nameParts = String(fields.name.value).toLowerCase().split(/\s+/);
        const emailLocal = String(fields.email.value).split('@')[0].toLowerCase();
        const nameInEmail = nameParts.some(part => emailLocal.includes(part));
        
        if (!nameInEmail && fields.name.confidence > 0.5) {
          reviewReasons.push('Name does not appear in email address');
        }
      }

      // Validate percentage totals (for cap tables)
      if (fields.percentage) {
        const pct = Number(fields.percentage.value);
        if (pct > 50) {
          // High ownership - flag for review
          reviewReasons.push(`High ownership percentage: ${pct}%`);
        }
      }

      // Validate amount reasonableness
      if (fields.amount) {
        const amount = Number(fields.amount.value);
        if (amount > 100000000) {
          reviewReasons.push(`Large amount: $${amount.toLocaleString()}`);
        }
      }

      return {
        ...entity,
        fields,
        reviewReasons,
        needsReview: reviewReasons.length > 0,
      };
    });
  }

  /**
   * Infer relationships between entities
   */
  private inferRelationships(entities: ExtractedEntity[]): ExtractedEntity[] {
    const entityMap = new Map(entities.map(e => [e.id, e]));

    return entities.map(entity => {
      const relationships: ExtractedEntity['relationships'] = [];

      // Link stakeholders to their payments
      if (entity.type === 'stakeholder' && entity.fields.name) {
        const stakeholderName = String(entity.fields.name.value).toLowerCase();
        
        entities.forEach(other => {
          if (other.type === 'payment' && other.fields.name) {
            const paymentName = String(other.fields.name.value).toLowerCase();
            const similarity = this.calculateSimilarity(stakeholderName, paymentName);
            
            if (similarity > 0.8) {
              relationships.push({
                targetId: other.id,
                type: 'receives',
                confidence: similarity,
              });
            }
          }
        });
      }

      // Link wire instructions to stakeholders
      if (entity.type === 'wire_instruction' && entity.fields.name) {
        const wireName = String(entity.fields.name.value).toLowerCase();
        
        entities.forEach(other => {
          if (other.type === 'stakeholder' && other.fields.name) {
            const stakeholderName = String(other.fields.name.value).toLowerCase();
            const similarity = this.calculateSimilarity(wireName, stakeholderName);
            
            if (similarity > 0.8) {
              relationships.push({
                targetId: other.id,
                type: 'belongs_to',
                confidence: similarity,
              });
            }
          }
        });
      }

      return { ...entity, relationships };
    });
  }

  /**
   * Calculate string similarity (Levenshtein-based)
   */
  private calculateSimilarity(a: string, b: string): number {
    if (a === b) return 1;
    if (a.length === 0 || b.length === 0) return 0;

    const matrix: number[][] = [];

    for (let i = 0; i <= b.length; i++) {
      matrix[i] = [i];
    }

    for (let j = 0; j <= a.length; j++) {
      matrix[0][j] = j;
    }

    for (let i = 1; i <= b.length; i++) {
      for (let j = 1; j <= a.length; j++) {
        if (b.charAt(i - 1) === a.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1,
            matrix[i][j - 1] + 1,
            matrix[i - 1][j] + 1
          );
        }
      }
    }

    const distance = matrix[b.length][a.length];
    const maxLength = Math.max(a.length, b.length);
    return 1 - distance / maxLength;
  }

  /**
   * Process a single document
   */
  async processDocument(
    data: Record<string, unknown>[],
    columns: string[],
    filename: string,
    fileSize: number
  ): Promise<ExtractionResult> {
    const startTime = Date.now();

    // Detect document type
    const sampleContent = JSON.stringify(data.slice(0, 5));
    const typeDetection = this.detectDocumentType(columns, sampleContent, filename);

    // Extract entities with multi-pass
    const entities = await this.multiPassExtraction(
      data,
      columns,
      filename,
      typeDetection.type
    );

    // Calculate overall confidence
    const totalConfidence = entities.length > 0
      ? entities.reduce((sum, e) => sum + e.confidence, 0) / entities.length
      : 0;

    const warnings: string[] = [];
    const errors: string[] = [];

    // Check for common issues
    if (typeDetection.confidence < 0.5) {
      warnings.push(`Low document type confidence: ${typeDetection.type} (${(typeDetection.confidence * 100).toFixed(0)}%)`);
    }

    const lowConfidenceEntities = entities.filter(e => e.confidence < this.config.confidenceThreshold);
    if (lowConfidenceEntities.length > 0) {
      warnings.push(`${lowConfidenceEntities.length} entities need review`);
    }

    return {
      documentId: `doc-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      documentName: filename,
      documentType: typeDetection.type,
      entities,
      totalConfidence,
      processingTime: Date.now() - startTime,
      passes: this.config.passes,
      warnings,
      errors,
      metadata: {
        rowCount: data.length,
        columnCount: columns.length,
        fileSize,
        extractedAt: new Date().toISOString(),
      },
    };
  }

  /**
   * Process multiple documents in batch
   */
  async processBatch(
    documents: Array<{
      data: Record<string, unknown>[];
      columns: string[];
      filename: string;
      fileSize: number;
    }>
  ): Promise<BatchExtractionResult> {
    const startTime = Date.now();
    const results: ExtractionResult[] = [];

    // Process documents (parallel if enabled)
    if (this.config.parallelProcessing) {
      const promises = documents.map(doc =>
        this.processDocument(doc.data, doc.columns, doc.filename, doc.fileSize)
      );
      results.push(...await Promise.all(promises));
    } else {
      for (const doc of documents) {
        results.push(await this.processDocument(doc.data, doc.columns, doc.filename, doc.fileSize));
      }
    }

    // Cross-document validation
    const crossDocumentValidation = this.performCrossDocumentValidation(results);

    // Entity resolution
    const entityResolution = this.performEntityResolution(results);

    // Calculate totals
    const totalEntities = results.reduce((sum, r) => sum + r.entities.length, 0);
    const averageConfidence = results.length > 0
      ? results.reduce((sum, r) => sum + r.totalConfidence, 0) / results.length
      : 0;

    return {
      batchId: `batch-${Date.now()}`,
      documents: results,
      totalEntities,
      averageConfidence,
      totalProcessingTime: Date.now() - startTime,
      crossDocumentValidation,
      entityResolution,
    };
  }

  /**
   * Cross-document validation
   */
  private performCrossDocumentValidation(results: ExtractionResult[]): CrossDocumentValidation {
    const discrepancies: CrossDocumentValidation['discrepancies'] = [];
    const allEntities = results.flatMap(r => r.entities.map(e => ({ ...e, document: r.documentName })));

    // Group entities by name for comparison
    const entitiesByName = new Map<string, Array<ExtractedEntity & { document: string }>>();
    
    allEntities.forEach(entity => {
      if (entity.fields.name) {
        const name = String(entity.fields.name.value).toLowerCase();
        if (!entitiesByName.has(name)) {
          entitiesByName.set(name, []);
        }
        entitiesByName.get(name)!.push(entity);
      }
    });

    // Check for discrepancies within same-name entities
    entitiesByName.forEach((entities, name) => {
      if (entities.length < 2) return;

      // Check amount consistency
      const amounts = entities
        .filter(e => e.fields.amount)
        .map(e => ({ amount: Number(e.fields.amount!.value), doc: e.document }));

      if (amounts.length > 1) {
        const uniqueAmounts = new Set(amounts.map(a => a.amount));
        if (uniqueAmounts.size > 1) {
          discrepancies.push({
            id: `disc-amount-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
            type: 'amount_mismatch',
            severity: 'high',
            entities: entities.map(e => e.id),
            documents: [...new Set(entities.map(e => e.document))],
            description: `Amount mismatch for "${name}": ${amounts.map(a => `$${a.amount.toLocaleString()} (${a.doc})`).join(' vs ')}`,
            suggestedResolution: 'Verify correct amount with source documents',
          });
        }
      }

      // Check bank account consistency
      const routingNumbers = entities
        .filter(e => e.fields.routing_number)
        .map(e => ({ routing: String(e.fields.routing_number!.value), doc: e.document }));

      if (routingNumbers.length > 1) {
        const uniqueRouting = new Set(routingNumbers.map(r => r.routing));
        if (uniqueRouting.size > 1) {
          discrepancies.push({
            id: `disc-bank-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
            type: 'duplicate_entity',
            severity: 'critical',
            entities: entities.map(e => e.id),
            documents: [...new Set(entities.map(e => e.document))],
            description: `Bank account inconsistency for "${name}": Different routing numbers across documents`,
            suggestedResolution: 'URGENT: Verify correct bank details to prevent wire fraud',
          });
        }
      }
    });

    // Calculate consistency score
    const totalComparisons = entitiesByName.size;
    const discrepancyCount = discrepancies.length;
    const consistencyScore = totalComparisons > 0
      ? Math.max(0, 1 - (discrepancyCount / totalComparisons))
      : 1;

    return { discrepancies, consistencyScore };
  }

  /**
   * Entity resolution - merge duplicate entities
   */
  private performEntityResolution(results: ExtractionResult[]): EntityResolutionResult {
    const allEntities = results.flatMap(r => r.entities);
    const mergedEntities: EntityResolutionResult['mergedEntities'] = [];
    const potentialDuplicates: EntityResolutionResult['potentialDuplicates'] = [];

    // Group by similar names
    const processed = new Set<string>();

    allEntities.forEach(entity => {
      if (processed.has(entity.id) || !entity.fields.name) return;

      const entityName = String(entity.fields.name.value).toLowerCase();
      const matches: Array<{ entity: ExtractedEntity; similarity: number; matchedFields: string[] }> = [];

      allEntities.forEach(other => {
        if (other.id === entity.id || processed.has(other.id) || !other.fields.name) return;

        const otherName = String(other.fields.name.value).toLowerCase();
        const similarity = this.calculateSimilarity(entityName, otherName);

        if (similarity > 0.85) {
          const matchedFields = ['name'];
          
          // Check other matching fields
          if (entity.fields.email && other.fields.email &&
              entity.fields.email.value === other.fields.email.value) {
            matchedFields.push('email');
          }
          if (entity.fields.tax_id && other.fields.tax_id &&
              entity.fields.tax_id.value === other.fields.tax_id.value) {
            matchedFields.push('tax_id');
          }

          matches.push({ entity: other, similarity, matchedFields });
        }
      });

      if (matches.length > 0) {
        // High confidence merge
        const highConfidenceMatches = matches.filter(m => m.similarity > 0.95 || m.matchedFields.length > 1);
        
        if (highConfidenceMatches.length > 0) {
          const mergedIds = [entity.id, ...highConfidenceMatches.map(m => m.entity.id)];
          mergedIds.forEach(id => processed.add(id));

          mergedEntities.push({
            canonicalId: entity.id,
            mergedIds,
            confidence: highConfidenceMatches.reduce((sum, m) => sum + m.similarity, 1) / (highConfidenceMatches.length + 1),
            matchReasons: highConfidenceMatches.flatMap(m => m.matchedFields),
          });
        } else {
          // Potential duplicates (need review)
          potentialDuplicates.push({
            entityIds: [entity.id, ...matches.map(m => m.entity.id)],
            similarity: matches.reduce((sum, m) => sum + m.similarity, 0) / matches.length,
            matchedFields: [...new Set(matches.flatMap(m => m.matchedFields))],
          });
        }
      }
    });

    return { mergedEntities, potentialDuplicates };
  }
}

// Export singleton instance
export const advancedExtractor = new AdvancedExtractor();
