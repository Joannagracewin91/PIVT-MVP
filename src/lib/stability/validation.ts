/**
 * Data Validation & Schemas
 * Ensures data integrity across the platform
 */

export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
}

export interface ValidationError {
  field: string;
  message: string;
  type: string;
}

export interface ValidationWarning {
  field: string;
  message: string;
}

// ============================================================================
// VALIDATORS
// ============================================================================

export const validators = {
  /**
   * Validate deal object
   */
  deal: (data: any): ValidationResult => {
    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];

    if (!data.id || typeof data.id !== 'string') {
      errors.push({ field: 'id', message: 'Invalid deal ID', type: 'required' });
    }

    if (!data.name || typeof data.name !== 'string' || data.name.length === 0) {
      errors.push({ field: 'name', message: 'Deal name is required', type: 'required' });
    }

    if (typeof data.consideration !== 'number' || data.consideration <= 0) {
      errors.push({ field: 'consideration', message: 'Consideration must be a positive number', type: 'format' });
    }

    if (!['drafting', 'diligence', 'closing', 'completed', 'terminated'].includes(data.status)) {
      errors.push({ field: 'status', message: 'Invalid deal status', type: 'enum' });
    }

    if (data.stakeholderCount && typeof data.stakeholderCount !== 'number') {
      warnings.push({ field: 'stakeholderCount', message: 'Stakeholder count should be a number' });
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  },

  /**
   * Validate stakeholder object
   */
  stakeholder: (data: any): ValidationResult => {
    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];

    if (!data.id || typeof data.id !== 'string') {
      errors.push({ field: 'id', message: 'Invalid stakeholder ID', type: 'required' });
    }

    if (!data.name || typeof data.name !== 'string') {
      errors.push({ field: 'name', message: 'Stakeholder name is required', type: 'required' });
    }

    if (!data.type || !['buyer', 'seller', 'shareholder', 'advisor', 'escrow_agent', 'founder', 'investor', 'counsel', 'lender', 'agent'].includes(data.type)) {
      errors.push({ field: 'type', message: 'Invalid stakeholder type', type: 'enum' });
    }

    if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
      errors.push({ field: 'email', message: 'Invalid email format', type: 'format' });
    }

    if (typeof data.amount !== 'number' || data.amount < 0) {
      errors.push({ field: 'amount', message: 'Amount must be a non-negative number', type: 'format' });
    }

    if (!['verified', 'pending', 'blocked'].includes(data.status)) {
      warnings.push({ field: 'status', message: 'Unknown status value' });
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  },

  /**
   * Validate payment object
   */
  payment: (data: any): ValidationResult => {
    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];

    if (!data.id || typeof data.id !== 'string') {
      errors.push({ field: 'id', message: 'Invalid payment ID', type: 'required' });
    }

    if (!data.recipientName || typeof data.recipientName !== 'string') {
      errors.push({ field: 'recipientName', message: 'Recipient name is required', type: 'required' });
    }

    if (typeof data.amount !== 'number' || data.amount <= 0) {
      errors.push({ field: 'amount', message: 'Amount must be a positive number', type: 'format' });
    }

    if (!['pending', 'approved', 'processing', 'completed', 'failed', 'kyc_pending'].includes(data.status)) {
      errors.push({ field: 'status', message: 'Invalid payment status', type: 'enum' });
    }

    if (data.bankName && data.accountLast4) {
      if (!/^\d{4}$/.test(data.accountLast4)) {
        errors.push({ field: 'accountLast4', message: 'Account must be last 4 digits', type: 'format' });
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  },

  /**
   * Validate document object
   */
  document: (data: any): ValidationResult => {
    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];

    if (!data.id || typeof data.id !== 'string') {
      errors.push({ field: 'id', message: 'Invalid document ID', type: 'required' });
    }

    if (!data.name || typeof data.name !== 'string') {
      errors.push({ field: 'name', message: 'Document name is required', type: 'required' });
    }

    if (!['agreement', 'kyc', 'wire', 'tax', 'cap_table', 'escrow', 'other'].includes(data.type)) {
      errors.push({ field: 'type', message: 'Invalid document type', type: 'enum' });
    }

    if (!['verified', 'pending', 'missing', 'rejected'].includes(data.status)) {
      errors.push({ field: 'status', message: 'Invalid document status', type: 'enum' });
    }

    if (data.confidence && (typeof data.confidence !== 'number' || data.confidence < 0 || data.confidence > 1)) {
      errors.push({ field: 'confidence', message: 'Confidence must be between 0 and 1', type: 'format' });
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  },

  /**
   * Validate array of items
   */
  array: (data: any, itemValidator: (item: any) => ValidationResult): ValidationResult => {
    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];

    if (!Array.isArray(data)) {
      errors.push({ field: 'root', message: 'Data must be an array', type: 'type' });
      return { isValid: false, errors, warnings };
    }

    data.forEach((item, index) => {
      const result = itemValidator(item);
      result.errors.forEach(error => {
        errors.push({
          ...error,
          field: `[${index}].${error.field}`
        });
      });
      result.warnings.forEach(warning => {
        warnings.push({
          ...warning,
          field: `[${index}].${warning.field}`
        });
      });
    });

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }
};

/**
 * Validate and fix common data issues
 */
export function sanitizeData<T>(data: any, validator: (d: any) => ValidationResult): T | null {
  if (!data) {
    console.warn('Sanitize: No data provided');
    return null;
  }

  const result = validator(data);

  if (result.isValid) {
    return data as T;
  }

  console.warn('Sanitize: Found validation errors', result.errors);

  // Attempt to fix common issues
  const sanitized = { ...data };

  result.errors.forEach(error => {
    if (error.type === 'required') {
      console.warn(`Sanitize: Missing required field ${error.field}`);
    } else if (error.type === 'format') {
      console.warn(`Sanitize: Invalid format for field ${error.field}`);
    }
  });

  // Return null if critical errors
  if (result.errors.some(e => e.type === 'required')) {
    return null;
  }

  return sanitized as T;
}

/**
 * Validate multiple items
 */
export function validateBatch(
  items: any[],
  validator: (item: any) => ValidationResult
): { valid: any[]; invalid: Array<{ item: any; errors: ValidationError[] }> } {
  const valid: any[] = [];
  const invalid: Array<{ item: any; errors: ValidationError[] }> = [];

  items.forEach(item => {
    const result = validator(item);
    if (result.isValid) {
      valid.push(item);
    } else {
      invalid.push({ item, errors: result.errors });
    }
  });

  return { valid, invalid };
}

export default validators;
