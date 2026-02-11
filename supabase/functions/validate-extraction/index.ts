/**
 * Extraction Validation Edge Function
 * 
 * Post-extraction validation and error correction layer.
 * Validates extracted data against domain rules and cross-references.
 * Automatically corrects common errors and flags issues for review.
 * 
 * Target: Catch and correct 100% of extraction errors
 */

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import {
  getSupabaseClient,
  handleCors,
  errorResponse,
  successResponse,
} from '../_shared/utils.ts';

// ═══════════════════════════════════════════════════════════════════════════════
// VALIDATION RULES ENGINE
// ═══════════════════════════════════════════════════════════════════════════════

interface ValidationRule {
  id: string;
  name: string;
  description: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  category: 'format' | 'range' | 'consistency' | 'cross_reference' | 'business_logic';
  validate: (value: any, context: ValidationContext) => ValidationResult;
  autoCorrect?: (value: any, context: ValidationContext) => any;
}

interface ValidationContext {
  documentType: string;
  allMetrics: any[];
  dealMetadata: any;
  parties: any[];
  recipients: any[];
}

interface ValidationResult {
  valid: boolean;
  message?: string;
  correctedValue?: any;
  confidence?: number;
}

interface ValidationReport {
  overallValid: boolean;
  score: number; // 0-100
  criticalIssues: ValidationIssue[];
  warnings: ValidationIssue[];
  corrections: Correction[];
  metrics: {
    total_fields: number;
    valid_fields: number;
    corrected_fields: number;
    invalid_fields: number;
  };
}

interface ValidationIssue {
  field: string;
  rule: string;
  severity: string;
  message: string;
  currentValue: any;
  suggestedValue?: any;
}

interface Correction {
  field: string;
  originalValue: any;
  correctedValue: any;
  reason: string;
  confidence: number;
}

// ═══════════════════════════════════════════════════════════════════════════════
// FORMAT VALIDATION RULES
// ═══════════════════════════════════════════════════════════════════════════════

const FORMAT_RULES: ValidationRule[] = [
  {
    id: 'date_format',
    name: 'Date Format',
    description: 'Dates must be in YYYY-MM-DD format',
    severity: 'medium',
    category: 'format',
    validate: (value) => {
      if (!value) return { valid: true };
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (dateRegex.test(value)) {
        const date = new Date(value);
        return { valid: !isNaN(date.getTime()), message: 'Invalid date value' };
      }
      return { valid: false, message: `Date "${value}" is not in YYYY-MM-DD format` };
    },
    autoCorrect: (value) => {
      if (!value) return value;
      // Try to parse various date formats
      const formats = [
        /(\d{1,2})\/(\d{1,2})\/(\d{4})/, // MM/DD/YYYY
        /(\d{1,2})-(\d{1,2})-(\d{4})/, // MM-DD-YYYY
        /(\w+)\s+(\d{1,2}),?\s+(\d{4})/, // Month DD, YYYY
      ];
      
      for (const format of formats) {
        const match = value.match(format);
        if (match) {
          try {
            const date = new Date(value);
            if (!isNaN(date.getTime())) {
              return date.toISOString().split('T')[0];
            }
          } catch {}
        }
      }
      return value;
    }
  },
  {
    id: 'routing_number_format',
    name: 'ABA Routing Number',
    description: 'Routing numbers must be 9 digits with valid checksum',
    severity: 'critical',
    category: 'format',
    validate: (value) => {
      if (!value) return { valid: true };
      const routing = String(value).replace(/\D/g, '');
      if (routing.length !== 9) {
        return { valid: false, message: `Routing number must be 9 digits, got ${routing.length}` };
      }
      // ABA checksum validation
      const digits = routing.split('').map(Number);
      const checksum = (3 * (digits[0] + digits[3] + digits[6]) + 
                       7 * (digits[1] + digits[4] + digits[7]) + 
                       (digits[2] + digits[5] + digits[8])) % 10;
      if (checksum !== 0) {
        return { valid: false, message: 'Invalid ABA routing number checksum' };
      }
      return { valid: true };
    },
    autoCorrect: (value) => {
      if (!value) return value;
      // Remove non-digits
      return String(value).replace(/\D/g, '');
    }
  },
  {
    id: 'account_number_format',
    name: 'Account Number',
    description: 'Account numbers should be 4-17 digits',
    severity: 'high',
    category: 'format',
    validate: (value) => {
      if (!value) return { valid: true };
      const account = String(value).replace(/\D/g, '');
      if (account.length < 4 || account.length > 17) {
        return { valid: false, message: `Account number should be 4-17 digits, got ${account.length}` };
      }
      return { valid: true };
    }
  },
  {
    id: 'ein_format',
    name: 'EIN Format',
    description: 'EIN must be XX-XXXXXXX format',
    severity: 'medium',
    category: 'format',
    validate: (value) => {
      if (!value) return { valid: true };
      const ein = String(value).replace(/\D/g, '');
      if (ein.length !== 9) {
        return { valid: false, message: 'EIN must be 9 digits' };
      }
      return { valid: true };
    },
    autoCorrect: (value) => {
      if (!value) return value;
      const digits = String(value).replace(/\D/g, '');
      if (digits.length === 9) {
        return `${digits.slice(0, 2)}-${digits.slice(2)}`;
      }
      return value;
    }
  },
  {
    id: 'percentage_format',
    name: 'Percentage Format',
    description: 'Percentages should be decimals (0-1) not whole numbers',
    severity: 'high',
    category: 'format',
    validate: (value, context) => {
      if (value === null || value === undefined) return { valid: true };
      // Check if this looks like a percentage field
      if (typeof value === 'number') {
        if (value > 1 && value <= 100) {
          return { 
            valid: false, 
            message: `Percentage ${value} appears to be in whole number format, should be ${value / 100}`,
            correctedValue: value / 100
          };
        }
        if (value > 100) {
          return { valid: false, message: `Percentage ${value} is greater than 100%` };
        }
      }
      return { valid: true };
    },
    autoCorrect: (value) => {
      if (typeof value === 'number' && value > 1 && value <= 100) {
        return value / 100;
      }
      return value;
    }
  }
];

// ═══════════════════════════════════════════════════════════════════════════════
// RANGE VALIDATION RULES
// ═══════════════════════════════════════════════════════════════════════════════

const RANGE_RULES: ValidationRule[] = [
  {
    id: 'revenue_range',
    name: 'Revenue Range',
    description: 'Revenue should be positive and reasonable',
    severity: 'high',
    category: 'range',
    validate: (value) => {
      if (value === null || value === undefined) return { valid: true };
      if (value < 0) {
        return { valid: false, message: 'Revenue cannot be negative' };
      }
      if (value > 1e12) {
        return { valid: false, message: 'Revenue exceeds $1 trillion - verify value' };
      }
      return { valid: true };
    }
  },
  {
    id: 'ebitda_margin_range',
    name: 'EBITDA Margin Range',
    description: 'EBITDA margin should be between -100% and 100%',
    severity: 'medium',
    category: 'range',
    validate: (value) => {
      if (value === null || value === undefined) return { valid: true };
      if (value < -1 || value > 1) {
        return { valid: false, message: `EBITDA margin ${(value * 100).toFixed(1)}% is outside normal range` };
      }
      return { valid: true };
    }
  },
  {
    id: 'leverage_range',
    name: 'Leverage Ratio Range',
    description: 'Debt/EBITDA should be between 0x and 20x',
    severity: 'medium',
    category: 'range',
    validate: (value) => {
      if (value === null || value === undefined) return { valid: true };
      if (value < 0) {
        return { valid: false, message: 'Leverage ratio cannot be negative' };
      }
      if (value > 20) {
        return { valid: false, message: `Leverage ratio ${value}x is unusually high - verify` };
      }
      return { valid: true };
    }
  },
  {
    id: 'ownership_range',
    name: 'Ownership Percentage Range',
    description: 'Ownership must be between 0% and 100%',
    severity: 'critical',
    category: 'range',
    validate: (value) => {
      if (value === null || value === undefined) return { valid: true };
      if (value < 0 || value > 1) {
        return { valid: false, message: `Ownership ${(value * 100).toFixed(2)}% is outside 0-100% range` };
      }
      return { valid: true };
    }
  },
  {
    id: 'valuation_multiple_range',
    name: 'Valuation Multiple Range',
    description: 'EV/EBITDA should be between 0x and 100x',
    severity: 'medium',
    category: 'range',
    validate: (value) => {
      if (value === null || value === undefined) return { valid: true };
      if (value < 0 || value > 100) {
        return { valid: false, message: `Valuation multiple ${value}x is outside normal range` };
      }
      return { valid: true };
    }
  }
];

// ═══════════════════════════════════════════════════════════════════════════════
// CONSISTENCY VALIDATION RULES
// ═══════════════════════════════════════════════════════════════════════════════

const CONSISTENCY_RULES: ValidationRule[] = [
  {
    id: 'ebitda_vs_revenue',
    name: 'EBITDA vs Revenue Consistency',
    description: 'EBITDA should be less than revenue (in absolute terms)',
    severity: 'high',
    category: 'consistency',
    validate: (value, context) => {
      const revenue = context.allMetrics.find(m => m.metric_type === 'revenue')?.value;
      const ebitda = context.allMetrics.find(m => 
        m.metric_type === 'ebitda' || m.metric_type === 'adjusted_ebitda'
      )?.value;
      
      if (revenue && ebitda && Math.abs(ebitda) > revenue) {
        return { 
          valid: false, 
          message: `EBITDA ($${ebitda.toLocaleString()}) exceeds revenue ($${revenue.toLocaleString()})` 
        };
      }
      return { valid: true };
    }
  },
  {
    id: 'ownership_sum',
    name: 'Ownership Sum',
    description: 'Total ownership percentages should sum to ~100%',
    severity: 'critical',
    category: 'consistency',
    validate: (value, context) => {
      if (!context.recipients || context.recipients.length === 0) return { valid: true };
      
      const totalOwnership = context.recipients
        .filter(r => r.ownership_percentage)
        .reduce((sum, r) => sum + r.ownership_percentage, 0);
      
      if (totalOwnership > 0 && Math.abs(totalOwnership - 1) > 0.01) {
        return { 
          valid: false, 
          message: `Total ownership ${(totalOwnership * 100).toFixed(2)}% does not sum to 100%` 
        };
      }
      return { valid: true };
    }
  },
  {
    id: 'payment_sum',
    name: 'Payment Sum',
    description: 'Total payments should match purchase price',
    severity: 'critical',
    category: 'consistency',
    validate: (value, context) => {
      if (!context.recipients || context.recipients.length === 0) return { valid: true };
      
      const purchasePrice = context.allMetrics.find(m => m.metric_type === 'purchase_price')?.value;
      if (!purchasePrice) return { valid: true };
      
      const totalPayments = context.recipients
        .reduce((sum, r) => sum + (r.net_payment || 0), 0);
      
      const variance = Math.abs(totalPayments - purchasePrice) / purchasePrice;
      if (variance > 0.01) {
        return { 
          valid: false, 
          message: `Total payments ($${totalPayments.toLocaleString()}) differs from purchase price ($${purchasePrice.toLocaleString()}) by ${(variance * 100).toFixed(2)}%` 
        };
      }
      return { valid: true };
    }
  },
  {
    id: 'date_sequence',
    name: 'Date Sequence',
    description: 'Signing date should be before closing date',
    severity: 'medium',
    category: 'consistency',
    validate: (value, context) => {
      const signingDate = context.dealMetadata?.signing_date;
      const closingDate = context.dealMetadata?.closing_date;
      
      if (signingDate && closingDate) {
        const signing = new Date(signingDate);
        const closing = new Date(closingDate);
        
        if (closing < signing) {
          return { valid: false, message: 'Closing date is before signing date' };
        }
      }
      return { valid: true };
    }
  },
  {
    id: 'margin_calculation',
    name: 'Margin Calculation',
    description: 'Extracted margins should match calculated margins',
    severity: 'medium',
    category: 'consistency',
    validate: (value, context) => {
      const revenue = context.allMetrics.find(m => m.metric_type === 'revenue')?.value;
      const ebitda = context.allMetrics.find(m => 
        m.metric_type === 'ebitda' || m.metric_type === 'adjusted_ebitda'
      )?.value;
      const extractedMargin = context.allMetrics.find(m => m.metric_type === 'ebitda_margin')?.value;
      
      if (revenue && ebitda && extractedMargin) {
        const calculatedMargin = ebitda / revenue;
        const variance = Math.abs(calculatedMargin - extractedMargin);
        
        if (variance > 0.01) {
          return { 
            valid: false, 
            message: `Extracted EBITDA margin (${(extractedMargin * 100).toFixed(1)}%) differs from calculated (${(calculatedMargin * 100).toFixed(1)}%)`,
            correctedValue: calculatedMargin
          };
        }
      }
      return { valid: true };
    }
  }
];

// ═══════════════════════════════════════════════════════════════════════════════
// BUSINESS LOGIC RULES
// ═══════════════════════════════════════════════════════════════════════════════

const BUSINESS_RULES: ValidationRule[] = [
  {
    id: 'escrow_percentage',
    name: 'Escrow Percentage',
    description: 'Escrow is typically 5-15% of purchase price',
    severity: 'low',
    category: 'business_logic',
    validate: (value, context) => {
      const purchasePrice = context.allMetrics.find(m => m.metric_type === 'purchase_price')?.value;
      const escrow = context.allMetrics.find(m => m.metric_type === 'escrow_amount')?.value;
      
      if (purchasePrice && escrow) {
        const escrowPct = escrow / purchasePrice;
        if (escrowPct > 0.25) {
          return { 
            valid: false, 
            message: `Escrow ${(escrowPct * 100).toFixed(1)}% is unusually high (typical: 5-15%)` 
          };
        }
      }
      return { valid: true };
    }
  },
  {
    id: 'valuation_sanity',
    name: 'Valuation Sanity Check',
    description: 'EV/EBITDA should be reasonable for the industry',
    severity: 'low',
    category: 'business_logic',
    validate: (value, context) => {
      const ev = context.allMetrics.find(m => m.metric_type === 'enterprise_value')?.value;
      const ebitda = context.allMetrics.find(m => 
        m.metric_type === 'ebitda' || m.metric_type === 'adjusted_ebitda'
      )?.value;
      
      if (ev && ebitda && ebitda > 0) {
        const multiple = ev / ebitda;
        if (multiple < 3) {
          return { valid: false, message: `EV/EBITDA ${multiple.toFixed(1)}x is unusually low` };
        }
        if (multiple > 30) {
          return { valid: false, message: `EV/EBITDA ${multiple.toFixed(1)}x is unusually high` };
        }
      }
      return { valid: true };
    }
  }
];

// ═══════════════════════════════════════════════════════════════════════════════
// VALIDATION ENGINE
// ═══════════════════════════════════════════════════════════════════════════════

const ALL_RULES = [...FORMAT_RULES, ...RANGE_RULES, ...CONSISTENCY_RULES, ...BUSINESS_RULES];

function validateExtraction(extraction: any): ValidationReport {
  const context: ValidationContext = {
    documentType: extraction.document_type || extraction.documentType,
    allMetrics: extraction.metrics || [],
    dealMetadata: extraction.deal_metadata || extraction.dealMetadata || {},
    parties: extraction.parties || [],
    recipients: extraction.recipients || [],
  };

  const criticalIssues: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];
  const corrections: Correction[] = [];
  
  let validFields = 0;
  let invalidFields = 0;
  let correctedFields = 0;
  let totalFields = 0;

  // Validate each metric
  for (const metric of context.allMetrics) {
    totalFields++;
    const metricType = metric.metric_type;
    let isValid = true;

    // Apply relevant rules
    for (const rule of ALL_RULES) {
      // Check if rule applies to this metric type
      const applies = 
        rule.id.includes(metricType) ||
        (rule.category === 'format' && ['date', 'routing', 'account', 'ein', 'percentage'].some(t => metricType.includes(t))) ||
        (rule.category === 'range' && ['revenue', 'ebitda', 'margin', 'leverage', 'ownership', 'multiple'].some(t => metricType.includes(t))) ||
        rule.category === 'consistency';

      if (!applies) continue;

      const result = rule.validate(metric.value, context);
      
      if (!result.valid) {
        isValid = false;
        
        const issue: ValidationIssue = {
          field: metricType,
          rule: rule.name,
          severity: rule.severity,
          message: result.message || 'Validation failed',
          currentValue: metric.value,
          suggestedValue: result.correctedValue,
        };

        if (rule.severity === 'critical' || rule.severity === 'high') {
          criticalIssues.push(issue);
        } else {
          warnings.push(issue);
        }

        // Try auto-correction
        if (rule.autoCorrect && result.correctedValue !== undefined) {
          const correctedValue = rule.autoCorrect(metric.value, context);
          if (correctedValue !== metric.value) {
            corrections.push({
              field: metricType,
              originalValue: metric.value,
              correctedValue,
              reason: rule.description,
              confidence: 0.9,
            });
            metric.value = correctedValue;
            metric.validation_corrected = true;
            correctedFields++;
          }
        }
      }
    }

    if (isValid) {
      validFields++;
      metric.validation_status = 'verified';
    } else {
      invalidFields++;
      metric.validation_status = corrections.some(c => c.field === metricType) ? 'corrected' : 'needs_review';
    }
  }

  // Run consistency checks
  for (const rule of CONSISTENCY_RULES) {
    const result = rule.validate(null, context);
    if (!result.valid) {
      const issue: ValidationIssue = {
        field: 'cross_validation',
        rule: rule.name,
        severity: rule.severity,
        message: result.message || 'Consistency check failed',
        currentValue: null,
      };
      
      if (rule.severity === 'critical' || rule.severity === 'high') {
        criticalIssues.push(issue);
      } else {
        warnings.push(issue);
      }
    }
  }

  // Calculate score
  const score = totalFields > 0 
    ? Math.round(((validFields + correctedFields * 0.8) / totalFields) * 100)
    : 100;

  return {
    overallValid: criticalIssues.length === 0,
    score,
    criticalIssues,
    warnings,
    corrections,
    metrics: {
      total_fields: totalFields,
      valid_fields: validFields,
      corrected_fields: correctedFields,
      invalid_fields: invalidFields - correctedFields,
    },
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN HANDLER
// ═══════════════════════════════════════════════════════════════════════════════

serve(async (req: Request) => {
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  if (req.method !== 'POST') {
    return errorResponse('Method not allowed', 405);
  }

  try {
    const { extraction, document_id, deal_id, auto_correct = true } = await req.json();

    if (!extraction) {
      return errorResponse('Missing required field: extraction');
    }

    console.log(`[Validation] Processing extraction for document ${document_id}`);

    // Run validation
    const report = validateExtraction(extraction);

    console.log(`[Validation] Score: ${report.score}%, Critical: ${report.criticalIssues.length}, Warnings: ${report.warnings.length}, Corrections: ${report.corrections.length}`);

    // Update database if document_id provided
    if (document_id) {
      const supabase = getSupabaseClient();
      
      await supabase
        .from('deal_documents')
        .update({
          validation_score: report.score,
          validation_status: report.overallValid ? 'passed' : 'needs_review',
          validation_issues: [...report.criticalIssues, ...report.warnings],
          validation_corrections: report.corrections,
          validated_at: new Date().toISOString(),
        })
        .eq('id', document_id);
    }

    return successResponse({
      success: true,
      validation: report,
      corrected_extraction: auto_correct ? extraction : undefined,
    });

  } catch (error) {
    console.error('[Validation] Error:', error);
    return errorResponse('Internal server error', 500);
  }
});
