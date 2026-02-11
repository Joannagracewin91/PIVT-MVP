/**
 * Enterprise Custom Assertions
 * 
 * Domain-specific assertions for:
 * - Deal validation
 * - Stakeholder validation
 * - Waterfall validation
 * - Financial calculations
 */

import { MockDeal, MockStakeholder, MockWaterfall, MockPayment } from './mockFactories';

// ============================================================================
// TYPES
// ============================================================================

export interface AssertionResult {
  passed: boolean;
  message: string;
  expected?: unknown;
  actual?: unknown;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

// ============================================================================
// DEAL ASSERTIONS
// ============================================================================

export function assertValidDeal(deal: MockDeal): AssertionResult {
  const errors: string[] = [];

  if (!deal.id) {
    errors.push('Deal must have an ID');
  }

  if (!deal.name || deal.name.trim().length === 0) {
    errors.push('Deal must have a name');
  }

  if (deal.totalConsideration <= 0) {
    errors.push('Total consideration must be positive');
  }

  if (!['draft', 'active', 'closing', 'closed', 'archived'].includes(deal.status)) {
    errors.push(`Invalid deal status: ${deal.status}`);
  }

  if (!['acquisition', 'merger', 'recapitalization', 'exit'].includes(deal.type)) {
    errors.push(`Invalid deal type: ${deal.type}`);
  }

  if (deal.status === 'closed' && !deal.closingDate) {
    errors.push('Closed deal must have a closing date');
  }

  return {
    passed: errors.length === 0,
    message: errors.length === 0 ? 'Deal is valid' : errors.join('; '),
  };
}

export function assertDealStatus(deal: MockDeal, expectedStatus: MockDeal['status']): AssertionResult {
  return {
    passed: deal.status === expectedStatus,
    message: deal.status === expectedStatus
      ? `Deal status is ${expectedStatus}`
      : `Expected deal status ${expectedStatus}, got ${deal.status}`,
    expected: expectedStatus,
    actual: deal.status,
  };
}

export function assertDealConsideration(
  deal: MockDeal,
  minAmount: number,
  maxAmount?: number
): AssertionResult {
  const inRange = deal.totalConsideration >= minAmount &&
    (maxAmount === undefined || deal.totalConsideration <= maxAmount);

  return {
    passed: inRange,
    message: inRange
      ? `Deal consideration ${deal.totalConsideration} is within range`
      : `Deal consideration ${deal.totalConsideration} is outside range [${minAmount}, ${maxAmount || '∞'}]`,
    expected: { min: minAmount, max: maxAmount },
    actual: deal.totalConsideration,
  };
}

// ============================================================================
// STAKEHOLDER ASSERTIONS
// ============================================================================

export function assertValidStakeholder(stakeholder: MockStakeholder): AssertionResult {
  const errors: string[] = [];

  if (!stakeholder.id) {
    errors.push('Stakeholder must have an ID');
  }

  if (!stakeholder.name || stakeholder.name.trim().length === 0) {
    errors.push('Stakeholder must have a name');
  }

  if (!stakeholder.email || !stakeholder.email.includes('@')) {
    errors.push('Stakeholder must have a valid email');
  }

  if (stakeholder.ownershipPercentage < 0 || stakeholder.ownershipPercentage > 100) {
    errors.push('Ownership percentage must be between 0 and 100');
  }

  if (stakeholder.sharesOwned < 0) {
    errors.push('Shares owned cannot be negative');
  }

  return {
    passed: errors.length === 0,
    message: errors.length === 0 ? 'Stakeholder is valid' : errors.join('; '),
  };
}

export function assertStakeholderKYCStatus(
  stakeholder: MockStakeholder,
  expectedStatus: MockStakeholder['kycStatus']
): AssertionResult {
  return {
    passed: stakeholder.kycStatus === expectedStatus,
    message: stakeholder.kycStatus === expectedStatus
      ? `Stakeholder KYC status is ${expectedStatus}`
      : `Expected KYC status ${expectedStatus}, got ${stakeholder.kycStatus}`,
    expected: expectedStatus,
    actual: stakeholder.kycStatus,
  };
}

export function assertStakeholdersOwnershipTotal(
  stakeholders: MockStakeholder[],
  expectedTotal: number = 100,
  tolerance: number = 0.01
): AssertionResult {
  const total = stakeholders.reduce((sum, s) => sum + s.ownershipPercentage, 0);
  const diff = Math.abs(total - expectedTotal);

  return {
    passed: diff <= tolerance,
    message: diff <= tolerance
      ? `Total ownership ${total.toFixed(4)}% equals expected ${expectedTotal}%`
      : `Total ownership ${total.toFixed(4)}% differs from expected ${expectedTotal}% by ${diff.toFixed(4)}%`,
    expected: expectedTotal,
    actual: total,
  };
}

export function assertUniqueStakeholderEmails(stakeholders: MockStakeholder[]): AssertionResult {
  const emails = stakeholders.map(s => s.email.toLowerCase());
  const uniqueEmails = new Set(emails);

  return {
    passed: emails.length === uniqueEmails.size,
    message: emails.length === uniqueEmails.size
      ? 'All stakeholder emails are unique'
      : `Found ${emails.length - uniqueEmails.size} duplicate emails`,
    expected: emails.length,
    actual: uniqueEmails.size,
  };
}

// ============================================================================
// WATERFALL ASSERTIONS
// ============================================================================

export function assertValidWaterfall(waterfall: MockWaterfall): AssertionResult {
  const errors: string[] = [];

  if (!waterfall.id) {
    errors.push('Waterfall must have an ID');
  }

  if (!waterfall.dealId) {
    errors.push('Waterfall must be associated with a deal');
  }

  if (waterfall.tiers.length === 0) {
    errors.push('Waterfall must have at least one tier');
  }

  if (waterfall.totalProceeds <= 0) {
    errors.push('Total proceeds must be positive');
  }

  // Check tier ordering
  const orders = waterfall.tiers.map(t => t.order);
  const sortedOrders = [...orders].sort((a, b) => a - b);
  if (JSON.stringify(orders) !== JSON.stringify(sortedOrders)) {
    errors.push('Waterfall tiers must be in order');
  }

  // Check for duplicate orders
  const uniqueOrders = new Set(orders);
  if (orders.length !== uniqueOrders.size) {
    errors.push('Waterfall tiers must have unique order values');
  }

  return {
    passed: errors.length === 0,
    message: errors.length === 0 ? 'Waterfall is valid' : errors.join('; '),
  };
}

export function assertWaterfallDistribution(
  waterfall: MockWaterfall,
  distributions: Map<string, number>,
  tolerance: number = 0.01
): AssertionResult {
  const totalDistributed = Array.from(distributions.values()).reduce((sum, v) => sum + v, 0);
  const diff = Math.abs(totalDistributed - waterfall.totalProceeds);

  return {
    passed: diff <= tolerance * waterfall.totalProceeds,
    message: diff <= tolerance * waterfall.totalProceeds
      ? `Total distributed ${totalDistributed} matches proceeds ${waterfall.totalProceeds}`
      : `Total distributed ${totalDistributed} differs from proceeds ${waterfall.totalProceeds}`,
    expected: waterfall.totalProceeds,
    actual: totalDistributed,
  };
}

export function assertLiquidationPreferenceSatisfied(
  tier: MockWaterfall['tiers'][0],
  allocated: number
): AssertionResult {
  if (tier.type !== 'liquidation_preference' || !tier.amount) {
    return {
      passed: true,
      message: 'Not a liquidation preference tier',
    };
  }

  return {
    passed: allocated >= tier.amount,
    message: allocated >= tier.amount
      ? `Liquidation preference of ${tier.amount} satisfied with ${allocated}`
      : `Liquidation preference of ${tier.amount} not satisfied, only ${allocated} allocated`,
    expected: tier.amount,
    actual: allocated,
  };
}

// ============================================================================
// PAYMENT ASSERTIONS
// ============================================================================

export function assertValidPayment(payment: MockPayment): AssertionResult {
  const errors: string[] = [];

  if (!payment.id) {
    errors.push('Payment must have an ID');
  }

  if (!payment.dealId) {
    errors.push('Payment must be associated with a deal');
  }

  if (!payment.stakeholderId) {
    errors.push('Payment must be associated with a stakeholder');
  }

  if (payment.amount <= 0) {
    errors.push('Payment amount must be positive');
  }

  if (!['pending', 'processing', 'completed', 'failed', 'cancelled'].includes(payment.status)) {
    errors.push(`Invalid payment status: ${payment.status}`);
  }

  if (payment.status === 'completed' && !payment.processedDate) {
    errors.push('Completed payment must have a processed date');
  }

  return {
    passed: errors.length === 0,
    message: errors.length === 0 ? 'Payment is valid' : errors.join('; '),
  };
}

export function assertPaymentStatus(
  payment: MockPayment,
  expectedStatus: MockPayment['status']
): AssertionResult {
  return {
    passed: payment.status === expectedStatus,
    message: payment.status === expectedStatus
      ? `Payment status is ${expectedStatus}`
      : `Expected payment status ${expectedStatus}, got ${payment.status}`,
    expected: expectedStatus,
    actual: payment.status,
  };
}

export function assertPaymentsTotal(
  payments: MockPayment[],
  expectedTotal: number,
  tolerance: number = 0.01
): AssertionResult {
  const total = payments.reduce((sum, p) => sum + p.amount, 0);
  const diff = Math.abs(total - expectedTotal);

  return {
    passed: diff <= tolerance * expectedTotal,
    message: diff <= tolerance * expectedTotal
      ? `Total payments ${total} matches expected ${expectedTotal}`
      : `Total payments ${total} differs from expected ${expectedTotal}`,
    expected: expectedTotal,
    actual: total,
  };
}

// ============================================================================
// FINANCIAL ASSERTIONS
// ============================================================================

export function assertMoneyEquals(
  actual: number,
  expected: number,
  currency: string = 'USD',
  tolerance: number = 0.01
): AssertionResult {
  const diff = Math.abs(actual - expected);

  return {
    passed: diff <= tolerance,
    message: diff <= tolerance
      ? `${currency} ${actual.toFixed(2)} equals ${currency} ${expected.toFixed(2)}`
      : `${currency} ${actual.toFixed(2)} differs from ${currency} ${expected.toFixed(2)} by ${diff.toFixed(2)}`,
    expected,
    actual,
  };
}

export function assertPercentageEquals(
  actual: number,
  expected: number,
  tolerance: number = 0.0001
): AssertionResult {
  const diff = Math.abs(actual - expected);

  return {
    passed: diff <= tolerance,
    message: diff <= tolerance
      ? `${actual.toFixed(4)}% equals ${expected.toFixed(4)}%`
      : `${actual.toFixed(4)}% differs from ${expected.toFixed(4)}% by ${diff.toFixed(4)}%`,
    expected,
    actual,
  };
}

export function assertProRataDistribution(
  stakeholders: MockStakeholder[],
  distributions: Map<string, number>,
  totalAmount: number,
  tolerance: number = 0.01
): AssertionResult {
  const errors: string[] = [];

  for (const stakeholder of stakeholders) {
    const expectedShare = (stakeholder.ownershipPercentage / 100) * totalAmount;
    const actualShare = distributions.get(stakeholder.id) || 0;
    const diff = Math.abs(actualShare - expectedShare);

    if (diff > tolerance * expectedShare) {
      errors.push(
        `${stakeholder.name}: expected ${expectedShare.toFixed(2)}, got ${actualShare.toFixed(2)}`
      );
    }
  }

  return {
    passed: errors.length === 0,
    message: errors.length === 0
      ? 'Pro-rata distribution is correct'
      : `Pro-rata distribution errors: ${errors.join('; ')}`,
  };
}

// ============================================================================
// VALIDATION HELPERS
// ============================================================================

export function validateDealScenario(scenario: {
  deal: MockDeal;
  stakeholders: MockStakeholder[];
  waterfall: MockWaterfall;
  payments: MockPayment[];
}): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Validate deal
  const dealResult = assertValidDeal(scenario.deal);
  if (!dealResult.passed) {
    errors.push(`Deal: ${dealResult.message}`);
  }

  // Validate stakeholders
  for (const stakeholder of scenario.stakeholders) {
    const stakeholderResult = assertValidStakeholder(stakeholder);
    if (!stakeholderResult.passed) {
      errors.push(`Stakeholder ${stakeholder.name}: ${stakeholderResult.message}`);
    }

    if (stakeholder.dealId !== scenario.deal.id) {
      errors.push(`Stakeholder ${stakeholder.name} has mismatched deal ID`);
    }
  }

  // Validate ownership total
  const ownershipResult = assertStakeholdersOwnershipTotal(scenario.stakeholders);
  if (!ownershipResult.passed) {
    warnings.push(`Ownership: ${ownershipResult.message}`);
  }

  // Validate unique emails
  const emailResult = assertUniqueStakeholderEmails(scenario.stakeholders);
  if (!emailResult.passed) {
    warnings.push(`Emails: ${emailResult.message}`);
  }

  // Validate waterfall
  const waterfallResult = assertValidWaterfall(scenario.waterfall);
  if (!waterfallResult.passed) {
    errors.push(`Waterfall: ${waterfallResult.message}`);
  }

  if (scenario.waterfall.dealId !== scenario.deal.id) {
    errors.push('Waterfall has mismatched deal ID');
  }

  // Validate payments
  for (const payment of scenario.payments) {
    const paymentResult = assertValidPayment(payment);
    if (!paymentResult.passed) {
      errors.push(`Payment ${payment.id}: ${paymentResult.message}`);
    }

    if (payment.dealId !== scenario.deal.id) {
      errors.push(`Payment ${payment.id} has mismatched deal ID`);
    }

    const stakeholder = scenario.stakeholders.find(s => s.id === payment.stakeholderId);
    if (!stakeholder) {
      errors.push(`Payment ${payment.id} references non-existent stakeholder`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

// ============================================================================
// JEST MATCHERS
// ============================================================================

export const customMatchers = {
  toBeValidDeal(received: MockDeal) {
    const result = assertValidDeal(received);
    return {
      pass: result.passed,
      message: () => result.message,
    };
  },

  toBeValidStakeholder(received: MockStakeholder) {
    const result = assertValidStakeholder(received);
    return {
      pass: result.passed,
      message: () => result.message,
    };
  },

  toBeValidWaterfall(received: MockWaterfall) {
    const result = assertValidWaterfall(received);
    return {
      pass: result.passed,
      message: () => result.message,
    };
  },

  toBeValidPayment(received: MockPayment) {
    const result = assertValidPayment(received);
    return {
      pass: result.passed,
      message: () => result.message,
    };
  },

  toEqualMoney(received: number, expected: number, tolerance: number = 0.01) {
    const result = assertMoneyEquals(received, expected, 'USD', tolerance);
    return {
      pass: result.passed,
      message: () => result.message,
    };
  },

  toEqualPercentage(received: number, expected: number, tolerance: number = 0.0001) {
    const result = assertPercentageEquals(received, expected, tolerance);
    return {
      pass: result.passed,
      message: () => result.message,
    };
  },
};

// Extend Jest matchers
declare global {
  namespace jest {
    interface Matchers<R> {
      toBeValidDeal(): R;
      toBeValidStakeholder(): R;
      toBeValidWaterfall(): R;
      toBeValidPayment(): R;
      toEqualMoney(expected: number, tolerance?: number): R;
      toEqualPercentage(expected: number, tolerance?: number): R;
    }
  }
}
