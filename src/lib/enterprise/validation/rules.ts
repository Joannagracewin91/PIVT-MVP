/**
 * Enterprise Business Rules
 * 
 * Configurable business rules engine for complex validation scenarios.
 */

import { Deal, Stakeholder, Payment, WaterfallConfig } from './schemas';

// ============================================================================
// TYPES
// ============================================================================

export interface BusinessRule<T> {
  id: string;
  name: string;
  description: string;
  category: RuleCategory;
  severity: RuleSeverity;
  isEnabled: boolean;
  condition: (data: T, context?: RuleContext) => boolean;
  message: (data: T, context?: RuleContext) => string;
}

export type RuleCategory =
  | 'compliance'
  | 'financial'
  | 'operational'
  | 'security'
  | 'data_quality';

export type RuleSeverity = 'error' | 'warning' | 'info';

export interface RuleContext {
  deal?: Deal;
  stakeholders?: Stakeholder[];
  payments?: Payment[];
  waterfall?: WaterfallConfig;
  user?: { role: string; permissions: string[] };
  organization?: { plan: string; settings: Record<string, unknown> };
}

export interface RuleViolation {
  ruleId: string;
  ruleName: string;
  category: RuleCategory;
  severity: RuleSeverity;
  message: string;
  field?: string;
  value?: unknown;
}

export interface RuleEvaluationResult {
  passed: boolean;
  violations: RuleViolation[];
  warnings: RuleViolation[];
  info: RuleViolation[];
}

// ============================================================================
// RULE REGISTRY
// ============================================================================

class BusinessRulesEngine {
  private rules: Map<string, BusinessRule<unknown>> = new Map();

  /**
   * Register a business rule
   */
  register<T>(rule: BusinessRule<T>): void {
    this.rules.set(rule.id, rule as BusinessRule<unknown>);
  }

  /**
   * Unregister a business rule
   */
  unregister(ruleId: string): void {
    this.rules.delete(ruleId);
  }

  /**
   * Enable/disable a rule
   */
  setEnabled(ruleId: string, enabled: boolean): void {
    const rule = this.rules.get(ruleId);
    if (rule) {
      rule.isEnabled = enabled;
    }
  }

  /**
   * Get all rules
   */
  getRules(): BusinessRule<unknown>[] {
    return Array.from(this.rules.values());
  }

  /**
   * Get rules by category
   */
  getRulesByCategory(category: RuleCategory): BusinessRule<unknown>[] {
    return this.getRules().filter(r => r.category === category);
  }

  /**
   * Evaluate all applicable rules against data
   */
  evaluate<T>(
    data: T,
    context?: RuleContext,
    categories?: RuleCategory[]
  ): RuleEvaluationResult {
    const violations: RuleViolation[] = [];
    const warnings: RuleViolation[] = [];
    const info: RuleViolation[] = [];

    for (const rule of this.rules.values()) {
      if (!rule.isEnabled) continue;
      if (categories && !categories.includes(rule.category)) continue;

      try {
        const conditionMet = rule.condition(data, context);
        
        if (conditionMet) {
          const violation: RuleViolation = {
            ruleId: rule.id,
            ruleName: rule.name,
            category: rule.category,
            severity: rule.severity,
            message: rule.message(data, context),
          };

          switch (rule.severity) {
            case 'error':
              violations.push(violation);
              break;
            case 'warning':
              warnings.push(violation);
              break;
            case 'info':
              info.push(violation);
              break;
          }
        }
      } catch (error) {
        console.error(`Rule ${rule.id} evaluation failed:`, error);
      }
    }

    return {
      passed: violations.length === 0,
      violations,
      warnings,
      info,
    };
  }
}

export const rulesEngine = new BusinessRulesEngine();

// ============================================================================
// DEAL RULES
// ============================================================================

rulesEngine.register<Deal>({
  id: 'deal_consideration_minimum',
  name: 'Minimum Deal Consideration',
  description: 'Deal consideration must be at least $1',
  category: 'financial',
  severity: 'error',
  isEnabled: true,
  condition: (deal) => deal.totalConsideration < 1,
  message: () => 'Deal consideration must be at least $1',
});

rulesEngine.register<Deal>({
  id: 'deal_close_date_future',
  name: 'Close Date in Future',
  description: 'Expected close date should be in the future for non-closed deals',
  category: 'operational',
  severity: 'warning',
  isEnabled: true,
  condition: (deal) => {
    if (deal.status === 'closed' || deal.status === 'cancelled') return false;
    if (!deal.expectedCloseDate) return false;
    return new Date(deal.expectedCloseDate) < new Date();
  },
  message: (deal) => `Expected close date ${deal.expectedCloseDate} is in the past`,
});

rulesEngine.register<Deal>({
  id: 'deal_large_requires_dual_approval',
  name: 'Large Deal Dual Approval',
  description: 'Deals over $100M should require dual approval',
  category: 'compliance',
  severity: 'warning',
  isEnabled: true,
  condition: (deal) => deal.totalConsideration > 100000000 && !deal.requireDualApproval,
  message: () => 'Deals over $100M should require dual approval for compliance',
});

rulesEngine.register<Deal>({
  id: 'deal_escrow_release_after_close',
  name: 'Escrow Release After Close',
  description: 'Escrow release date should be after expected close date',
  category: 'operational',
  severity: 'warning',
  isEnabled: true,
  condition: (deal) => {
    if (!deal.escrowReleaseDate || !deal.expectedCloseDate) return false;
    return new Date(deal.escrowReleaseDate) < new Date(deal.expectedCloseDate);
  },
  message: () => 'Escrow release date should be after expected close date',
});

rulesEngine.register<Deal>({
  id: 'deal_missing_buyer_seller',
  name: 'Missing Party Information',
  description: 'Deal should have buyer and seller information',
  category: 'data_quality',
  severity: 'warning',
  isEnabled: true,
  condition: (deal) => !deal.buyerName || !deal.sellerName,
  message: () => 'Deal is missing buyer or seller information',
});

// ============================================================================
// STAKEHOLDER RULES
// ============================================================================

rulesEngine.register<Stakeholder>({
  id: 'stakeholder_ownership_valid',
  name: 'Valid Ownership Percentage',
  description: 'Ownership percentage must be between 0 and 100',
  category: 'financial',
  severity: 'error',
  isEnabled: true,
  condition: (s) => s.ownershipPercentage < 0 || s.ownershipPercentage > 100,
  message: (s) => `Invalid ownership percentage: ${s.ownershipPercentage}%`,
});

rulesEngine.register<Stakeholder>({
  id: 'stakeholder_kyc_required',
  name: 'KYC Required for Major Stakeholders',
  description: 'Stakeholders with >5% ownership must complete KYC',
  category: 'compliance',
  severity: 'error',
  isEnabled: true,
  condition: (s) => s.ownershipPercentage > 5 && s.kycStatus !== 'approved',
  message: (s) => `Stakeholder ${s.name} has ${s.ownershipPercentage}% ownership but KYC is ${s.kycStatus}`,
});

rulesEngine.register<Stakeholder>({
  id: 'stakeholder_tax_id_required',
  name: 'Tax ID Required',
  description: 'Stakeholders with ownership must have tax ID',
  category: 'compliance',
  severity: 'error',
  isEnabled: true,
  condition: (s) => s.ownershipPercentage > 0 && !s.taxId,
  message: (s) => `Stakeholder ${s.name} has ownership but no tax ID`,
});

rulesEngine.register<Stakeholder>({
  id: 'stakeholder_bank_required',
  name: 'Bank Account Required',
  description: 'Stakeholders with ownership must have bank account',
  category: 'operational',
  severity: 'warning',
  isEnabled: true,
  condition: (s) => s.ownershipPercentage > 0 && !s.bankAccount,
  message: (s) => `Stakeholder ${s.name} has ownership but no bank account`,
});

rulesEngine.register<Stakeholder>({
  id: 'stakeholder_bank_verified',
  name: 'Bank Account Verification',
  description: 'Bank accounts should be verified before payment',
  category: 'security',
  severity: 'warning',
  isEnabled: true,
  condition: (s) => s.bankAccount && !s.bankAccount.isVerified,
  message: (s) => `Stakeholder ${s.name} has unverified bank account`,
});

rulesEngine.register<Stakeholder>({
  id: 'stakeholder_contact_required',
  name: 'Contact Information Required',
  description: 'Stakeholders should have contact information',
  category: 'data_quality',
  severity: 'warning',
  isEnabled: true,
  condition: (s) => !s.email && !s.phone,
  message: (s) => `Stakeholder ${s.name} has no contact information`,
});

rulesEngine.register<Stakeholder>({
  id: 'stakeholder_kyc_expiring',
  name: 'KYC Expiring Soon',
  description: 'KYC verification expiring within 30 days',
  category: 'compliance',
  severity: 'warning',
  isEnabled: true,
  condition: (s) => {
    if (!s.kycExpiresAt) return false;
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
    return new Date(s.kycExpiresAt) < thirtyDaysFromNow;
  },
  message: (s) => `Stakeholder ${s.name} KYC expires on ${s.kycExpiresAt}`,
});

// ============================================================================
// PAYMENT RULES
// ============================================================================

rulesEngine.register<Payment>({
  id: 'payment_amount_positive',
  name: 'Positive Payment Amount',
  description: 'Payment amount must be positive',
  category: 'financial',
  severity: 'error',
  isEnabled: true,
  condition: (p) => p.amount <= 0,
  message: () => 'Payment amount must be positive',
});

rulesEngine.register<Payment>({
  id: 'payment_large_requires_approval',
  name: 'Large Payment Approval',
  description: 'Payments over $1M should be approved',
  category: 'compliance',
  severity: 'warning',
  isEnabled: true,
  condition: (p) => p.amount > 1000000 && !p.approvedBy,
  message: (p) => `Payment of $${p.amount.toLocaleString()} requires approval`,
});

rulesEngine.register<Payment>({
  id: 'payment_wire_reference',
  name: 'Wire Reference Number',
  description: 'Wire transfers should have reference numbers',
  category: 'operational',
  severity: 'warning',
  isEnabled: true,
  condition: (p) => p.method === 'wire' && !p.referenceNumber,
  message: () => 'Wire transfer missing reference number',
});

rulesEngine.register<Payment>({
  id: 'payment_destination_required',
  name: 'Destination Bank Required',
  description: 'Payment must have destination bank account',
  category: 'operational',
  severity: 'error',
  isEnabled: true,
  condition: (p) => !p.destinationBankAccount && p.method !== 'check',
  message: () => 'Payment missing destination bank account',
});

// ============================================================================
// AGGREGATE RULES (require context)
// ============================================================================

rulesEngine.register<Stakeholder[]>({
  id: 'ownership_total_100',
  name: 'Ownership Totals 100%',
  description: 'Total stakeholder ownership must equal 100%',
  category: 'financial',
  severity: 'error',
  isEnabled: true,
  condition: (stakeholders) => {
    const total = stakeholders.reduce((sum, s) => sum + s.ownershipPercentage, 0);
    return Math.abs(total - 100) > 0.01;
  },
  message: (stakeholders) => {
    const total = stakeholders.reduce((sum, s) => sum + s.ownershipPercentage, 0);
    return `Total ownership is ${total.toFixed(4)}%, expected 100%`;
  },
});

rulesEngine.register<Payment[]>({
  id: 'payments_match_consideration',
  name: 'Payments Match Consideration',
  description: 'Total payments must match deal consideration',
  category: 'financial',
  severity: 'error',
  isEnabled: true,
  condition: (payments, context) => {
    if (!context?.deal) return false;
    const total = payments.reduce((sum, p) => sum + p.amount, 0);
    return Math.abs(total - context.deal.totalConsideration) > 0.01;
  },
  message: (payments, context) => {
    const total = payments.reduce((sum, p) => sum + p.amount, 0);
    return `Total payments ($${total.toLocaleString()}) do not match consideration ($${context?.deal?.totalConsideration.toLocaleString()})`;
  },
});

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Evaluate deal rules
 */
export function evaluateDealRules(
  deal: Deal,
  context?: RuleContext
): RuleEvaluationResult {
  return rulesEngine.evaluate(deal, context);
}

/**
 * Evaluate stakeholder rules
 */
export function evaluateStakeholderRules(
  stakeholder: Stakeholder,
  context?: RuleContext
): RuleEvaluationResult {
  return rulesEngine.evaluate(stakeholder, context);
}

/**
 * Evaluate all stakeholders
 */
export function evaluateAllStakeholders(
  stakeholders: Stakeholder[],
  context?: RuleContext
): RuleEvaluationResult {
  // Evaluate individual stakeholder rules
  const individualResults = stakeholders.map(s => 
    rulesEngine.evaluate(s, context)
  );

  // Evaluate aggregate rules
  const aggregateResult = rulesEngine.evaluate(stakeholders, context);

  // Combine results
  return {
    passed: individualResults.every(r => r.passed) && aggregateResult.passed,
    violations: [
      ...individualResults.flatMap(r => r.violations),
      ...aggregateResult.violations,
    ],
    warnings: [
      ...individualResults.flatMap(r => r.warnings),
      ...aggregateResult.warnings,
    ],
    info: [
      ...individualResults.flatMap(r => r.info),
      ...aggregateResult.info,
    ],
  };
}

/**
 * Evaluate payment rules
 */
export function evaluatePaymentRules(
  payment: Payment,
  context?: RuleContext
): RuleEvaluationResult {
  return rulesEngine.evaluate(payment, context);
}

/**
 * Evaluate all payments
 */
export function evaluateAllPayments(
  payments: Payment[],
  context?: RuleContext
): RuleEvaluationResult {
  const individualResults = payments.map(p => 
    rulesEngine.evaluate(p, context)
  );

  const aggregateResult = rulesEngine.evaluate(payments, context);

  return {
    passed: individualResults.every(r => r.passed) && aggregateResult.passed,
    violations: [
      ...individualResults.flatMap(r => r.violations),
      ...aggregateResult.violations,
    ],
    warnings: [
      ...individualResults.flatMap(r => r.warnings),
      ...aggregateResult.warnings,
    ],
    info: [
      ...individualResults.flatMap(r => r.info),
      ...aggregateResult.info,
    ],
  };
}

/**
 * Check if deal is ready for closing
 */
export function evaluateClosingReadiness(
  deal: Deal,
  stakeholders: Stakeholder[],
  payments: Payment[]
): RuleEvaluationResult {
  const context: RuleContext = { deal, stakeholders, payments };

  const dealResult = evaluateDealRules(deal, context);
  const stakeholderResult = evaluateAllStakeholders(stakeholders, context);
  const paymentResult = evaluateAllPayments(payments, context);

  return {
    passed: dealResult.passed && stakeholderResult.passed && paymentResult.passed,
    violations: [
      ...dealResult.violations,
      ...stakeholderResult.violations,
      ...paymentResult.violations,
    ],
    warnings: [
      ...dealResult.warnings,
      ...stakeholderResult.warnings,
      ...paymentResult.warnings,
    ],
    info: [
      ...dealResult.info,
      ...stakeholderResult.info,
      ...paymentResult.info,
    ],
  };
}
