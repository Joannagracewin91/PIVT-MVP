/**
 * Document Type Registry
 * Extensible system for registering and managing different document types
 * with their extraction rules, validation logic, and handlers
 */

export type DocumentCategory =
  | 'kyc'
  | 'waterfall'
  | 'cap_table'
  | 'financials'
  | 'payout'
  | 'wire_instructions'
  | 'banking'
  | 'legal'
  | 'compliance'
  | 'general';

export type EntityType =
  | 'stakeholder'
  | 'payment'
  | 'tranche'
  | 'distribution'
  | 'kyc_check'
  | 'bank_account'
  | 'legal_document'
  | 'compliance_record'
  | 'document';

export interface DocumentTypeHandler {
  name: string;
  category: DocumentCategory;
  mimeTypes: string[];
  extensions: string[];
  fields: DocumentField[];
  validators?: DocumentValidator[];
  transformer?: DataTransformer;
  extractionRules?: ExtractionRule[];
  entityMappings: Record<string, EntityType>;
}

export interface DocumentField {
  id: string;
  name: string;
  label: string;
  dataType: 'string' | 'number' | 'currency' | 'date' | 'percentage' | 'boolean' | 'array' | 'object';
  required: boolean;
  searchTerms: string[];
  validator?: (value: any) => boolean;
  transformer?: (value: any) => any;
}

export interface DocumentValidator {
  name: string;
  validate: (data: Record<string, any>) => ValidationResult;
}

export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
}

export interface ValidationError {
  field: string;
  message: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
}

export interface ValidationWarning {
  field: string;
  message: string;
}

export interface DataTransformer {
  transform: (data: Record<string, any>) => Record<string, any>;
  reverse?: (data: Record<string, any>) => Record<string, any>;
}

export interface ExtractionRule {
  pattern: RegExp | string;
  fieldId: string;
  confidence: number;
  transform?: (match: string) => any;
}

export interface DiffusionTarget {
  componentId: string;
  entityTypes: EntityType[];
  updateFrequency: 'instant' | 'batch' | 'debounce';
  debounceMs?: number;
}

export interface DataChangeEvent {
  id: string;
  timestamp: Date;
  documentId: string;
  documentType: DocumentCategory;
  entityId: string;
  entityType: EntityType;
  changeType: 'create' | 'update' | 'delete' | 'merge';
  oldValue?: any;
  newValue: any;
  confidence: number;
  source: string;
  targets: DiffusionTarget[];
}

// ============================================================================
// REGISTRY
// ============================================================================

class DocumentTypeRegistry {
  private handlers: Map<DocumentCategory, DocumentTypeHandler> = new Map();
  private changeListeners: Set<(event: DataChangeEvent) => void> = new Set();
  private diffusionTargets: Map<string, Set<DiffusionTarget>> = new Map();

  /**
   * Register a new document type handler
   */
  register(handler: DocumentTypeHandler): void {
    this.handlers.set(handler.category, handler);
    console.log(`Registered document type: ${handler.category}`);
  }

  /**
   * Get handler by category
   */
  getHandler(category: DocumentCategory): DocumentTypeHandler | undefined {
    return this.handlers.get(category);
  }

  /**
   * Get all handlers
   */
  getAllHandlers(): DocumentTypeHandler[] {
    return Array.from(this.handlers.values());
  }

  /**
   * Find handler by file extension
   */
  findHandlerByExtension(extension: string): DocumentTypeHandler | undefined {
    const ext = extension.toLowerCase().replace(/^\./, '');
    return Array.from(this.handlers.values()).find(h =>
      h.extensions.some(e => e.toLowerCase() === ext)
    );
  }

  /**
   * Extract fields from document
   */
  extractFields(
    category: DocumentCategory,
    data: Record<string, any>
  ): Record<string, any> {
    const handler = this.getHandler(category);
    if (!handler) return data;

    const extracted: Record<string, any> = {};

    handler.fields.forEach(field => {
      const value = findFieldValue(data, field);
      if (value !== undefined) {
        extracted[field.id] = field.transformer ? field.transformer(value) : value;
      }
    });

    return extracted;
  }

  /**
   * Validate extracted data
   */
  validate(category: DocumentCategory, data: Record<string, any>): ValidationResult {
    const handler = this.getHandler(category);
    if (!handler) {
      return { isValid: true, errors: [], warnings: [] };
    }

    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];

    // Validate required fields
    handler.fields.forEach(field => {
      if (field.required && (data[field.id] === undefined || data[field.id] === null)) {
        errors.push({
          field: field.id,
          message: `${field.label} is required`,
          severity: 'critical'
        });
      }

      if (data[field.id] !== undefined && field.validator && !field.validator(data[field.id])) {
        errors.push({
          field: field.id,
          message: `Invalid value for ${field.label}`,
          severity: 'high'
        });
      }
    });

    // Run custom validators
    if (handler.validators) {
      handler.validators.forEach(validator => {
        const result = validator.validate(data);
        errors.push(...result.errors);
        warnings.push(...result.warnings);
      });
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  /**
   * Transform data using document-type-specific transformer
   */
  transform(category: DocumentCategory, data: Record<string, any>): Record<string, any> {
    const handler = this.getHandler(category);
    if (!handler?.transformer) return data;
    return handler.transformer.transform(data);
  }

  /**
   * Subscribe to data changes
   */
  onDataChange(listener: (event: DataChangeEvent) => void): () => void {
    this.changeListeners.add(listener);
    return () => this.changeListeners.delete(listener);
  }

  /**
   * Broadcast data change
   */
  broadcastChange(event: DataChangeEvent): void {
    this.changeListeners.forEach(listener => {
      try {
        listener(event);
      } catch (error) {
        console.error('Error in data change listener:', error);
      }
    });
  }

  /**
   * Register diffusion target
   */
  registerDiffusionTarget(entityId: string, target: DiffusionTarget): void {
    if (!this.diffusionTargets.has(entityId)) {
      this.diffusionTargets.set(entityId, new Set());
    }
    this.diffusionTargets.get(entityId)!.add(target);
  }

  /**
   * Get diffusion targets for entity
   */
  getDiffusionTargets(entityId: string): DiffusionTarget[] {
    return Array.from(this.diffusionTargets.get(entityId) || []);
  }

  /**
   * Clear diffusion targets
   */
  clearDiffusionTargets(entityId: string): void {
    this.diffusionTargets.delete(entityId);
  }
}

// ============================================================================
// SINGLETON INSTANCE
// ============================================================================

const registry = new DocumentTypeRegistry();

// ============================================================================
// BUILT-IN DOCUMENT TYPE HANDLERS
// ============================================================================

const KYC_FIELDS: DocumentField[] = [
  {
    id: 'name',
    name: 'name',
    label: 'Name',
    dataType: 'string',
    required: true,
    searchTerms: ['name', 'legal_name', 'entity_name', 'investor', 'stakeholder'],
    validator: (v) => typeof v === 'string' && v.length > 0
  },
  {
    id: 'tax_id',
    name: 'tax_id',
    label: 'Tax ID',
    dataType: 'string',
    required: false,
    searchTerms: ['tax_id', 'ein', 'ssn', 'tin'],
    validator: (v) => /^\d{3}-\d{2}-\d{4}$|^\d{2}-\d{7}$/.test(String(v))
  },
  {
    id: 'address',
    name: 'address',
    label: 'Address',
    dataType: 'string',
    required: false,
    searchTerms: ['address', 'street', 'location']
  },
  {
    id: 'email',
    name: 'email',
    label: 'Email',
    dataType: 'string',
    required: false,
    searchTerms: ['email', 'email_address', 'contact_email'],
    validator: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v))
  },
  {
    id: 'phone',
    name: 'phone',
    label: 'Phone',
    dataType: 'string',
    required: false,
    searchTerms: ['phone', 'telephone', 'contact_phone']
  },
  {
    id: 'kyc_status',
    name: 'kyc_status',
    label: 'KYC Status',
    dataType: 'string',
    required: false,
    searchTerms: ['kyc_status', 'verification_status', 'accreditation']
  },
  {
    id: 'bank_name',
    name: 'bank_name',
    label: 'Bank Name',
    dataType: 'string',
    required: false,
    searchTerms: ['bank_name', 'bank', 'financial_institution']
  }
];

const WATERFALL_FIELDS: DocumentField[] = [
  {
    id: 'tranche_name',
    name: 'tranche_name',
    label: 'Tranche Name',
    dataType: 'string',
    required: true,
    searchTerms: ['tranche', 'tier', 'level', 'priority']
  },
  {
    id: 'priority',
    name: 'priority',
    label: 'Priority',
    dataType: 'number',
    required: true,
    searchTerms: ['priority', 'order', 'sequence']
  },
  {
    id: 'amount',
    name: 'amount',
    label: 'Amount',
    dataType: 'currency',
    required: true,
    searchTerms: ['amount', 'allocation', 'value'],
    transformer: (v) => parseFloat(String(v).replace(/[$,]/g, ''))
  },
  {
    id: 'percentage',
    name: 'percentage',
    label: 'Percentage',
    dataType: 'percentage',
    required: false,
    searchTerms: ['percentage', 'share', 'allocation_pct'],
    transformer: (v) => parseFloat(String(v).replace('%', '')) / 100
  },
  {
    id: 'recipient',
    name: 'recipient',
    label: 'Recipient',
    dataType: 'string',
    required: true,
    searchTerms: ['recipient', 'payee', 'beneficiary']
  }
];

const FINANCIALS_FIELDS: DocumentField[] = [
  {
    id: 'revenue',
    name: 'revenue',
    label: 'Revenue',
    dataType: 'currency',
    required: false,
    searchTerms: ['revenue', 'sales', 'income'],
    transformer: (v) => parseFloat(String(v).replace(/[$,]/g, ''))
  },
  {
    id: 'ebitda',
    name: 'ebitda',
    label: 'EBITDA',
    dataType: 'currency',
    required: false,
    searchTerms: ['ebitda', 'ebit', 'operating_income'],
    transformer: (v) => parseFloat(String(v).replace(/[$,]/g, ''))
  },
  {
    id: 'expenses',
    name: 'expenses',
    label: 'Expenses',
    dataType: 'currency',
    required: false,
    searchTerms: ['expenses', 'costs', 'opex'],
    transformer: (v) => parseFloat(String(v).replace(/[$,]/g, ''))
  },
  {
    id: 'net_income',
    name: 'net_income',
    label: 'Net Income',
    dataType: 'currency',
    required: false,
    searchTerms: ['net_income', 'profit', 'bottom_line'],
    transformer: (v) => parseFloat(String(v).replace(/[$,]/g, ''))
  }
];

const PAYOUT_FIELDS: DocumentField[] = [
  {
    id: 'recipient',
    name: 'recipient',
    label: 'Recipient',
    dataType: 'string',
    required: true,
    searchTerms: ['recipient', 'payee', 'beneficiary']
  },
  {
    id: 'amount',
    name: 'amount',
    label: 'Amount',
    dataType: 'currency',
    required: true,
    searchTerms: ['amount', 'payment_amount', 'proceeds'],
    transformer: (v) => parseFloat(String(v).replace(/[$,]/g, ''))
  },
  {
    id: 'payment_date',
    name: 'payment_date',
    label: 'Payment Date',
    dataType: 'date',
    required: false,
    searchTerms: ['payment_date', 'settlement_date', 'due_date'],
    transformer: (v) => new Date(v)
  },
  {
    id: 'bank_account',
    name: 'bank_account',
    label: 'Bank Account',
    dataType: 'string',
    required: false,
    searchTerms: ['account', 'account_number', 'routing_number']
  },
  {
    id: 'status',
    name: 'status',
    label: 'Status',
    dataType: 'string',
    required: false,
    searchTerms: ['status', 'payment_status', 'state']
  }
];

const BANKING_FIELDS: DocumentField[] = [
  {
    id: 'account_holder',
    name: 'account_holder',
    label: 'Account Holder',
    dataType: 'string',
    required: true,
    searchTerms: ['account_holder', 'name', 'account_name']
  },
  {
    id: 'account_number',
    name: 'account_number',
    label: 'Account Number',
    dataType: 'string',
    required: true,
    searchTerms: ['account_number', 'account']
  },
  {
    id: 'routing_number',
    name: 'routing_number',
    label: 'Routing Number',
    dataType: 'string',
    required: true,
    searchTerms: ['routing_number', 'aba', 'routing']
  },
  {
    id: 'bank_name',
    name: 'bank_name',
    label: 'Bank Name',
    dataType: 'string',
    required: true,
    searchTerms: ['bank_name', 'bank', 'institution']
  },
  {
    id: 'account_type',
    name: 'account_type',
    label: 'Account Type',
    dataType: 'string',
    required: false,
    searchTerms: ['account_type', 'type', 'checking', 'savings']
  }
];

// Register built-in handlers
registry.register({
  name: 'KYC Document',
  category: 'kyc',
  mimeTypes: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'text/csv', 'application/json'],
  extensions: ['xlsx', 'csv', 'json'],
  fields: KYC_FIELDS,
  entityMappings: {
    stakeholder: 'stakeholder',
    investor: 'stakeholder',
    kyc_check: 'kyc_check'
  }
});

registry.register({
  name: 'Waterfall Distribution',
  category: 'waterfall',
  mimeTypes: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'text/csv', 'application/json'],
  extensions: ['xlsx', 'csv', 'json'],
  fields: WATERFALL_FIELDS,
  entityMappings: {
    tranche: 'tranche',
    distribution: 'distribution'
  }
});

registry.register({
  name: 'Financial Statements',
  category: 'financials',
  mimeTypes: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'text/csv', 'application/json'],
  extensions: ['xlsx', 'csv', 'json'],
  fields: FINANCIALS_FIELDS,
  entityMappings: {
    financial_statement: 'document'
  }
});

registry.register({
  name: 'Payout Schedule',
  category: 'payout',
  mimeTypes: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'text/csv', 'application/json'],
  extensions: ['xlsx', 'csv', 'json'],
  fields: PAYOUT_FIELDS,
  entityMappings: {
    payment: 'payment'
  }
});

registry.register({
  name: 'Banking Information',
  category: 'banking',
  mimeTypes: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'text/csv', 'application/json'],
  extensions: ['xlsx', 'csv', 'json'],
  fields: BANKING_FIELDS,
  entityMappings: {
    bank_account: 'bank_account'
  }
});

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

function findFieldValue(data: Record<string, any>, field: DocumentField): any {
  // First try exact match
  if (data[field.id] !== undefined) return data[field.id];

  // Try search terms
  for (const term of field.searchTerms) {
    const normalized = term.toLowerCase().replace(/[^a-z0-9]/g, '_');
    for (const [key, value] of Object.entries(data)) {
      const keyNormalized = key.toLowerCase().replace(/[^a-z0-9]/g, '_');
      if (keyNormalized === normalized || keyNormalized.includes(normalized)) {
        return value;
      }
    }
  }

  return undefined;
}

export { registry };
export default registry;
