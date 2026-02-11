/**
 * Enterprise Validators
 * 
 * High-level validation functions that combine schema validation
 * with business rules and cross-field validation.
 */

import { z, ZodError, ZodSchema } from 'zod';
import {
  StakeholderSchema,
  StakeholderCreateSchema,
  DealSchema,
  DealCreateSchema,
  PaymentSchema,
  PaymentCreateSchema,
  WaterfallConfigSchema,
  DocumentSchema,
  BulkCreateStakeholdersSchema,
  Stakeholder,
  Deal,
  Payment,
  WaterfallConfig,
} from './schemas';
import { ValidationError } from '../errors/types';

// ============================================================================
// TYPES
// ============================================================================

export interface ValidationResult<T> {
  success: boolean;
  data?: T;
  errors?: ValidationErrors;
  warnings?: ValidationWarning[];
}

export interface ValidationErrors {
  [field: string]: string[];
}

export interface ValidationWarning {
  field: string;
  message: string;
  severity: 'low' | 'medium' | 'high';
}

export interface ValidatorOptions {
  strict?: boolean;
  throwOnError?: boolean;
  includeWarnings?: boolean;
  context?: Record<string, unknown>;
}

// ============================================================================
// CORE VALIDATION FUNCTION
// ============================================================================

/**
 * Validate data against a Zod schema
 */
export function validate<T>(
  schema: ZodSchema<T>,
  data: unknown,
  options: ValidatorOptions = {}
): ValidationResult<T> {
  try {
    const result = schema.parse(data);
    return {
      success: true,
      data: result,
      warnings: options.includeWarnings ? [] : undefined,
    };
  } catch (error) {
    if (error instanceof ZodError) {
      const errors = formatZodErrors(error);
      
      if (options.throwOnError) {
        throw new ValidationError('Validation failed', errors);
      }
      
      return {
        success: false,
        errors,
      };
    }
    throw error;
  }
}

/**
 * Validate data and return result or throw
 */
export function validateOrThrow<T>(
  schema: ZodSchema<T>,
  data: unknown,
  errorMessage?: string
): T {
  const result = validate(schema, data, { throwOnError: false });
  
  if (!result.success) {
    throw new ValidationError(
      errorMessage || 'Validation failed',
      result.errors || {}
    );
  }
  
  return result.data!;
}

/**
 * Safe validation that returns null on error
 */
export function validateSafe<T>(
  schema: ZodSchema<T>,
  data: unknown
): T | null {
  const result = validate(schema, data);
  return result.success ? result.data! : null;
}

// ============================================================================
// ENTITY VALIDATORS
// ============================================================================

/**
 * Validate a stakeholder
 */
export function validateStakeholder(
  data: unknown,
  options: ValidatorOptions = {}
): ValidationResult<Stakeholder> {
  const result = validate(StakeholderSchema, data, options);
  
  if (result.success && result.data) {
    // Additional business rule validation
    const warnings = validateStakeholderBusinessRules(result.data);
    if (options.includeWarnings) {
      result.warnings = warnings;
    }
  }
  
  return result;
}

/**
 * Validate stakeholder creation data
 */
export function validateStakeholderCreate(
  data: unknown,
  options: ValidatorOptions = {}
): ValidationResult<z.infer<typeof StakeholderCreateSchema>> {
  return validate(StakeholderCreateSchema, data, options);
}

/**
 * Validate a deal
 */
export function validateDeal(
  data: unknown,
  options: ValidatorOptions = {}
): ValidationResult<Deal> {
  const result = validate(DealSchema, data, options);
  
  if (result.success && result.data) {
    // Additional business rule validation
    const warnings = validateDealBusinessRules(result.data);
    if (options.includeWarnings) {
      result.warnings = warnings;
    }
  }
  
  return result;
}

/**
 * Validate deal creation data
 */
export function validateDealCreate(
  data: unknown,
  options: ValidatorOptions = {}
): ValidationResult<z.infer<typeof DealCreateSchema>> {
  return validate(DealCreateSchema, data, options);
}

/**
 * Validate a payment
 */
export function validatePayment(
  data: unknown,
  options: ValidatorOptions = {}
): ValidationResult<Payment> {
  const result = validate(PaymentSchema, data, options);
  
  if (result.success && result.data) {
    // Additional business rule validation
    const warnings = validatePaymentBusinessRules(result.data);
    if (options.includeWarnings) {
      result.warnings = warnings;
    }
  }
  
  return result;
}

/**
 * Validate payment creation data
 */
export function validatePaymentCreate(
  data: unknown,
  options: ValidatorOptions = {}
): ValidationResult<z.infer<typeof PaymentCreateSchema>> {
  return validate(PaymentCreateSchema, data, options);
}

/**
 * Validate a waterfall configuration
 */
export function validateWaterfallConfig(
  data: unknown,
  options: ValidatorOptions = {}
): ValidationResult<WaterfallConfig> {
  const result = validate(WaterfallConfigSchema, data, options);
  
  if (result.success && result.data) {
    // Additional business rule validation
    const additionalErrors = validateWaterfallBusinessRules(result.data);
    if (Object.keys(additionalErrors).length > 0) {
      return {
        success: false,
        errors: additionalErrors,
      };
    }
  }
  
  return result;
}

/**
 * Validate a document
 */
export function validateDocument(
  data: unknown,
  options: ValidatorOptions = {}
): ValidationResult<z.infer<typeof DocumentSchema>> {
  return validate(DocumentSchema, data, options);
}

// ============================================================================
// BULK VALIDATORS
// ============================================================================

/**
 * Validate bulk stakeholder creation
 */
export function validateBulkStakeholders(
  data: unknown,
  options: ValidatorOptions = {}
): ValidationResult<z.infer<typeof BulkCreateStakeholdersSchema>> {
  const result = validate(BulkCreateStakeholdersSchema, data, options);
  
  if (result.success && result.data) {
    // Validate total ownership doesn't exceed 100%
    const totalOwnership = result.data.stakeholders.reduce(
      (sum, s) => sum + (s.ownershipPercentage || 0),
      0
    );
    
    if (totalOwnership > 100) {
      return {
        success: false,
        errors: {
          stakeholders: [`Total ownership (${totalOwnership.toFixed(2)}%) exceeds 100%`],
        },
      };
    }
    
    // Check for duplicate names/emails
    const names = new Set<string>();
    const emails = new Set<string>();
    const duplicateErrors: string[] = [];
    
    result.data.stakeholders.forEach((s, index) => {
      if (names.has(s.name.toLowerCase())) {
        duplicateErrors.push(`Duplicate name at index ${index}: ${s.name}`);
      }
      names.add(s.name.toLowerCase());
      
      if (s.email) {
        if (emails.has(s.email.toLowerCase())) {
          duplicateErrors.push(`Duplicate email at index ${index}: ${s.email}`);
        }
        emails.add(s.email.toLowerCase());
      }
    });
    
    if (duplicateErrors.length > 0) {
      return {
        success: false,
        errors: {
          stakeholders: duplicateErrors,
        },
      };
    }
  }
  
  return result;
}

// ============================================================================
// BUSINESS RULE VALIDATORS
// ============================================================================

function validateStakeholderBusinessRules(stakeholder: Stakeholder): ValidationWarning[] {
  const warnings: ValidationWarning[] = [];
  
  // Check for missing contact information
  if (!stakeholder.email && !stakeholder.phone) {
    warnings.push({
      field: 'contact',
      message: 'Stakeholder has no contact information',
      severity: 'medium',
    });
  }
  
  // Check for missing tax ID
  if (!stakeholder.taxId && stakeholder.ownershipPercentage > 0) {
    warnings.push({
      field: 'taxId',
      message: 'Stakeholder with ownership has no tax ID',
      severity: 'high',
    });
  }
  
  // Check for missing bank account
  if (!stakeholder.bankAccount && stakeholder.ownershipPercentage > 0) {
    warnings.push({
      field: 'bankAccount',
      message: 'Stakeholder with ownership has no bank account',
      severity: 'medium',
    });
  }
  
  // Check KYC status
  if (stakeholder.kycStatus === 'not_started' && stakeholder.ownershipPercentage > 5) {
    warnings.push({
      field: 'kycStatus',
      message: 'Major stakeholder has not started KYC',
      severity: 'high',
    });
  }
  
  // Check for expired KYC
  if (stakeholder.kycExpiresAt && new Date(stakeholder.kycExpiresAt) < new Date()) {
    warnings.push({
      field: 'kycExpiresAt',
      message: 'KYC verification has expired',
      severity: 'high',
    });
  }
  
  return warnings;
}

function validateDealBusinessRules(deal: Deal): ValidationWarning[] {
  const warnings: ValidationWarning[] = [];
  
  // Check for past expected close date
  if (deal.expectedCloseDate && new Date(deal.expectedCloseDate) < new Date()) {
    warnings.push({
      field: 'expectedCloseDate',
      message: 'Expected close date is in the past',
      severity: 'medium',
    });
  }
  
  // Check for missing escrow information
  if (deal.escrowAmount && !deal.escrowReleaseDate) {
    warnings.push({
      field: 'escrowReleaseDate',
      message: 'Escrow amount set but no release date specified',
      severity: 'low',
    });
  }
  
  // Check for very large deal without dual approval
  if (deal.totalConsideration > 100000000 && !deal.requireDualApproval) {
    warnings.push({
      field: 'requireDualApproval',
      message: 'Large deal (>$100M) without dual approval requirement',
      severity: 'high',
    });
  }
  
  return warnings;
}

function validatePaymentBusinessRules(payment: Payment): ValidationWarning[] {
  const warnings: ValidationWarning[] = [];
  
  // Check for large payment without memo
  if (payment.amount > 1000000 && !payment.memo) {
    warnings.push({
      field: 'memo',
      message: 'Large payment (>$1M) without memo',
      severity: 'low',
    });
  }
  
  // Check for wire without reference number
  if (payment.method === 'wire' && !payment.referenceNumber) {
    warnings.push({
      field: 'referenceNumber',
      message: 'Wire transfer without reference number',
      severity: 'medium',
    });
  }
  
  return warnings;
}

function validateWaterfallBusinessRules(config: WaterfallConfig): ValidationErrors {
  const errors: ValidationErrors = {};
  
  // Check tier priorities are unique
  const priorities = config.tiers.map(t => t.priority);
  const uniquePriorities = new Set(priorities);
  if (priorities.length !== uniquePriorities.size) {
    errors.tiers = ['Tier priorities must be unique'];
  }
  
  // Check for gaps in priority sequence
  const sortedPriorities = [...priorities].sort((a, b) => a - b);
  for (let i = 1; i < sortedPriorities.length; i++) {
    if (sortedPriorities[i] - sortedPriorities[i - 1] > 1) {
      if (!errors.tiers) errors.tiers = [];
      errors.tiers.push('Tier priorities should be sequential without gaps');
      break;
    }
  }
  
  // Check liquidation preference comes before common
  const liquidationIndex = config.tiers.findIndex(t => t.type === 'liquidation_preference');
  const commonIndex = config.tiers.findIndex(t => t.type === 'common');
  
  if (liquidationIndex !== -1 && commonIndex !== -1) {
    const liquidationPriority = config.tiers[liquidationIndex].priority;
    const commonPriority = config.tiers[commonIndex].priority;
    
    if (liquidationPriority > commonPriority) {
      if (!errors.tiers) errors.tiers = [];
      errors.tiers.push('Liquidation preference must have higher priority than common');
    }
  }
  
  return errors;
}

// ============================================================================
// CROSS-ENTITY VALIDATORS
// ============================================================================

/**
 * Validate that stakeholder ownership totals 100%
 */
export function validateOwnershipTotal(
  stakeholders: Stakeholder[],
  tolerance: number = 0.01
): ValidationResult<boolean> {
  const total = stakeholders.reduce((sum, s) => sum + s.ownershipPercentage, 0);
  
  if (Math.abs(total - 100) > tolerance) {
    return {
      success: false,
      errors: {
        ownership: [
          `Total ownership is ${total.toFixed(4)}%, expected 100% (tolerance: ${tolerance}%)`,
        ],
      },
    };
  }
  
  return { success: true, data: true };
}

/**
 * Validate that payment total matches deal consideration
 */
export function validatePaymentTotal(
  payments: Payment[],
  deal: Deal,
  tolerance: number = 0.01
): ValidationResult<boolean> {
  const total = payments.reduce((sum, p) => sum + p.amount, 0);
  const expected = deal.totalConsideration;
  
  if (Math.abs(total - expected) > tolerance) {
    return {
      success: false,
      errors: {
        payments: [
          `Total payments ($${total.toLocaleString()}) do not match deal consideration ($${expected.toLocaleString()})`,
        ],
      },
    };
  }
  
  return { success: true, data: true };
}

/**
 * Validate that all stakeholders have required information for closing
 */
export function validateClosingReadiness(
  stakeholders: Stakeholder[]
): ValidationResult<boolean> {
  const errors: ValidationErrors = {};
  
  stakeholders.forEach((s, index) => {
    const stakeholderErrors: string[] = [];
    
    if (!s.taxId) {
      stakeholderErrors.push('Missing tax ID');
    }
    
    if (!s.bankAccount) {
      stakeholderErrors.push('Missing bank account');
    } else if (!s.bankAccount.isVerified) {
      stakeholderErrors.push('Bank account not verified');
    }
    
    if (s.kycStatus !== 'approved') {
      stakeholderErrors.push(`KYC status is ${s.kycStatus}, must be approved`);
    }
    
    if (!s.email && !s.phone) {
      stakeholderErrors.push('Missing contact information');
    }
    
    if (stakeholderErrors.length > 0) {
      errors[`stakeholder_${index}_${s.name}`] = stakeholderErrors;
    }
  });
  
  if (Object.keys(errors).length > 0) {
    return {
      success: false,
      errors,
    };
  }
  
  return { success: true, data: true };
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Format Zod errors into a flat structure
 */
function formatZodErrors(error: ZodError): ValidationErrors {
  const errors: ValidationErrors = {};
  
  error.errors.forEach((err) => {
    const path = err.path.join('.');
    const field = path || 'root';
    
    if (!errors[field]) {
      errors[field] = [];
    }
    
    errors[field].push(err.message);
  });
  
  return errors;
}

/**
 * Merge multiple validation results
 */
export function mergeValidationResults(
  ...results: ValidationResult<unknown>[]
): ValidationResult<boolean> {
  const allErrors: ValidationErrors = {};
  const allWarnings: ValidationWarning[] = [];
  
  for (const result of results) {
    if (result.errors) {
      Object.entries(result.errors).forEach(([field, messages]) => {
        if (!allErrors[field]) {
          allErrors[field] = [];
        }
        allErrors[field].push(...messages);
      });
    }
    
    if (result.warnings) {
      allWarnings.push(...result.warnings);
    }
  }
  
  const hasErrors = Object.keys(allErrors).length > 0;
  
  return {
    success: !hasErrors,
    data: !hasErrors,
    errors: hasErrors ? allErrors : undefined,
    warnings: allWarnings.length > 0 ? allWarnings : undefined,
  };
}
