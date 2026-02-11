/**
 * PIVT Waterfall Calculator
 * Real-time, auditable waterfall calculations with full lineage tracking
 * 
 * Supports:
 * - Standard liquidation preference waterfalls
 * - Participating preferred
 * - Capped participation
 * - Carve-outs (management, transaction bonuses)
 * - Escrow holdbacks
 * - Tax withholding
 * - Multiple scenarios
 */

import { v4 as uuidv4 } from 'uuid';
import type { CapTable, ShareClass, Shareholder } from './capTableParser';

// Waterfall calculation step
export interface WaterfallStep {
  id: string;
  order: number;
  name: string;
  type: WaterfallStepType;
  
  // Amounts
  inputAmount: number;
  allocatedAmount: number;
  remainingAmount: number;
  
  // Recipients
  recipients: WaterfallRecipient[];
  
  // Lineage
  lineage: LineageRecord;
  
  // Metadata
  description: string;
  formula?: string;
}

export type WaterfallStepType = 
  | 'transaction_expenses'
  | 'debt_payoff'
  | 'escrow_holdback'
  | 'carveout'
  | 'liquidation_preference'
  | 'participation'
  | 'common_distribution'
  | 'option_exercise'
  | 'tax_withholding';

// Recipient in a waterfall step
export interface WaterfallRecipient {
  id: string;
  shareholderId: string;
  shareholderName: string;
  shareClassId?: string;
  shareClassName?: string;
  
  // Allocation
  shares: number;
  grossAmount: number;
  netAmount: number;
  
  // Deductions
  exerciseCost?: number;
  taxWithholding?: number;
  escrowHoldback?: number;
  
  // Calculation details
  pricePerShare?: number;
  ownershipPercent?: number;
  
  // Lineage
  calculationSteps: string[];
}

// Lineage record for audit trail
export interface LineageRecord {
  id: string;
  timestamp: string;
  
  // Source data
  sourceDocuments: {
    documentId: string;
    documentName: string;
    field: string;
    value: any;
  }[];
  
  // Calculation
  formula: string;
  inputs: Record<string, number>;
  output: number;
  
  // Verification
  verifiedBy?: string;
  verifiedAt?: string;
  notes?: string;
}

// Full waterfall result
export interface WaterfallResult {
  id: string;
  dealId: string;
  capTableId: string;
  version: number;
  versionName: string;
  
  // Deal terms
  dealTerms: DealTerms;
  
  // Calculation
  steps: WaterfallStep[];
  
  // Summary
  summary: WaterfallSummary;
  
  // By shareholder
  shareholderPayouts: ShareholderPayout[];
  
  // Validation
  validationStatus: 'valid' | 'warnings' | 'errors';
  validationIssues: WaterfallValidationIssue[];
  
  // Audit
  calculatedAt: string;
  calculatedBy?: string;
  approvedAt?: string;
  approvedBy?: string;
}

// Deal terms for waterfall
export interface DealTerms {
  purchasePrice: number;
  
  // Deductions from purchase price
  transactionExpenses: number;
  debtPayoff: number;
  escrowAmount: number;
  escrowPeriod?: string;
  
  // Carve-outs
  managementCarveout?: number;
  transactionBonuses?: number;
  
  // Options
  treatOptionsAsExercised: boolean;
  optionExerciseMethod: 'net_exercise' | 'cash_exercise';
  
  // Tax
  defaultWithholdingRate: number;
  
  // Assumptions
  closingDate: string;
  vestingCutoffDate?: string;
}

// Waterfall summary
export interface WaterfallSummary {
  grossProceeds: number;
  netProceeds: number;
  
  totalToPreferred: number;
  totalToCommon: number;
  totalToOptions: number;
  totalToCarveouts: number;
  
  totalEscrow: number;
  totalTaxWithholding: number;
  totalExerciseCosts: number;
  
  effectivePricePerShare: number;
  impliedValuation: number;
  
  preferredMultiple: number;
  commonMultiple?: number;
}

// Individual shareholder payout
export interface ShareholderPayout {
  shareholderId: string;
  shareholderName: string;
  shareholderType: string;
  email?: string;
  
  // Holdings
  totalShares: number;
  vestedShares: number;
  
  // Gross payout
  grossPayout: number;
  
  // Deductions
  exerciseCost: number;
  escrowHoldback: number;
  taxWithholding: number;
  
  // Net payout
  netPayout: number;
  
  // Breakdown by source
  fromLiquidationPreference: number;
  fromParticipation: number;
  fromCommonDistribution: number;
  fromCarveout: number;
  
  // Per share metrics
  grossPerShare: number;
  netPerShare: number;
  
  // Lineage
  lineageIds: string[];
}

// Validation issue
export interface WaterfallValidationIssue {
  id: string;
  severity: 'error' | 'warning' | 'info';
  category: string;
  message: string;
  suggestion?: string;
  affectedShareholderIds?: string[];
}

/**
 * Calculate waterfall from cap table and deal terms
 */
export function calculateWaterfall(
  capTable: CapTable,
  dealTerms: DealTerms
): WaterfallResult {
  const id = uuidv4();
  const steps: WaterfallStep[] = [];
  const shareholderPayouts = new Map<string, ShareholderPayout>();
  const validationIssues: WaterfallValidationIssue[] = [];
  
  // Initialize shareholder payouts
  for (const shareholder of capTable.shareholders) {
    shareholderPayouts.set(shareholder.id, {
      shareholderId: shareholder.id,
      shareholderName: shareholder.name,
      shareholderType: shareholder.type,
      email: shareholder.email,
      totalShares: shareholder.totalShares,
      vestedShares: shareholder.totalVestedShares,
      grossPayout: 0,
      exerciseCost: 0,
      escrowHoldback: 0,
      taxWithholding: 0,
      netPayout: 0,
      fromLiquidationPreference: 0,
      fromParticipation: 0,
      fromCommonDistribution: 0,
      fromCarveout: 0,
      grossPerShare: 0,
      netPerShare: 0,
      lineageIds: [],
    });
  }
  
  let remainingProceeds = dealTerms.purchasePrice;
  let stepOrder = 0;
  
  // Step 1: Transaction Expenses
  if (dealTerms.transactionExpenses > 0) {
    const step = createStep(
      ++stepOrder,
      'Transaction Expenses',
      'transaction_expenses',
      remainingProceeds,
      dealTerms.transactionExpenses,
      `Deduct transaction expenses: legal, banking, accounting fees`,
      `${formatCurrency(dealTerms.purchasePrice)} - ${formatCurrency(dealTerms.transactionExpenses)} = ${formatCurrency(remainingProceeds - dealTerms.transactionExpenses)}`
    );
    remainingProceeds -= dealTerms.transactionExpenses;
    step.remainingAmount = remainingProceeds;
    steps.push(step);
  }
  
  // Step 2: Debt Payoff
  if (dealTerms.debtPayoff > 0) {
    const step = createStep(
      ++stepOrder,
      'Existing Debt Payoff',
      'debt_payoff',
      remainingProceeds,
      dealTerms.debtPayoff,
      `Pay off existing debt obligations`,
      `${formatCurrency(remainingProceeds)} - ${formatCurrency(dealTerms.debtPayoff)} = ${formatCurrency(remainingProceeds - dealTerms.debtPayoff)}`
    );
    remainingProceeds -= dealTerms.debtPayoff;
    step.remainingAmount = remainingProceeds;
    steps.push(step);
  }
  
  // Step 3: Escrow Holdback
  if (dealTerms.escrowAmount > 0) {
    const step = createStep(
      ++stepOrder,
      'Escrow Holdback',
      'escrow_holdback',
      remainingProceeds,
      dealTerms.escrowAmount,
      `Hold ${formatCurrency(dealTerms.escrowAmount)} in escrow for ${dealTerms.escrowPeriod || '12 months'}`,
      `${formatCurrency(remainingProceeds)} - ${formatCurrency(dealTerms.escrowAmount)} = ${formatCurrency(remainingProceeds - dealTerms.escrowAmount)}`
    );
    remainingProceeds -= dealTerms.escrowAmount;
    step.remainingAmount = remainingProceeds;
    steps.push(step);
  }
  
  // Step 4: Management Carveout
  if (dealTerms.managementCarveout && dealTerms.managementCarveout > 0) {
    const step = createStep(
      ++stepOrder,
      'Management Carveout',
      'carveout',
      remainingProceeds,
      dealTerms.managementCarveout,
      `Allocate management incentive pool`,
      `${formatCurrency(remainingProceeds)} - ${formatCurrency(dealTerms.managementCarveout)} = ${formatCurrency(remainingProceeds - dealTerms.managementCarveout)}`
    );
    remainingProceeds -= dealTerms.managementCarveout;
    step.remainingAmount = remainingProceeds;
    steps.push(step);
  }
  
  // Step 5: Liquidation Preferences (by seniority)
  const preferredClasses = capTable.shareClasses
    .filter(sc => sc.type.startsWith('preferred') && sc.liquidationPreference > 0)
    .sort((a, b) => a.seniorityRank - b.seniorityRank);
  
  for (const shareClass of preferredClasses) {
    const prefAmount = shareClass.liquidationPreferenceAmount;
    const actualPayout = Math.min(prefAmount, remainingProceeds);
    
    const step = createStep(
      ++stepOrder,
      `${shareClass.name} Liquidation Preference`,
      'liquidation_preference',
      remainingProceeds,
      actualPayout,
      `${shareClass.liquidationPreference}x liquidation preference for ${shareClass.name}`,
      `Min(${formatCurrency(prefAmount)}, ${formatCurrency(remainingProceeds)}) = ${formatCurrency(actualPayout)}`
    );
    
    // Allocate to shareholders
    const classHolders = capTable.shareholders.filter(s =>
      s.holdings.some(h => h.shareClassId === shareClass.id)
    );
    
    const totalClassShares = classHolders.reduce((sum, s) =>
      sum + s.holdings.filter(h => h.shareClassId === shareClass.id).reduce((hSum, h) => hSum + h.shares, 0), 0
    );
    
    for (const holder of classHolders) {
      const holderShares = holder.holdings
        .filter(h => h.shareClassId === shareClass.id)
        .reduce((sum, h) => sum + h.shares, 0);
      
      const holderPayout = totalClassShares > 0 
        ? (holderShares / totalClassShares) * actualPayout 
        : 0;
      
      const payout = shareholderPayouts.get(holder.id)!;
      payout.grossPayout += holderPayout;
      payout.fromLiquidationPreference += holderPayout;
      
      step.recipients.push({
        id: uuidv4(),
        shareholderId: holder.id,
        shareholderName: holder.name,
        shareClassId: shareClass.id,
        shareClassName: shareClass.name,
        shares: holderShares,
        grossAmount: holderPayout,
        netAmount: holderPayout,
        ownershipPercent: totalClassShares > 0 ? (holderShares / totalClassShares) * 100 : 0,
        calculationSteps: [
          `Shares: ${holderShares.toLocaleString()}`,
          `Class total: ${totalClassShares.toLocaleString()}`,
          `Pro-rata: ${((holderShares / totalClassShares) * 100).toFixed(2)}%`,
          `Payout: ${formatCurrency(holderPayout)}`,
        ],
      });
    }
    
    remainingProceeds -= actualPayout;
    step.remainingAmount = remainingProceeds;
    steps.push(step);
    
    // Check if we've exhausted proceeds
    if (remainingProceeds <= 0) {
      validationIssues.push({
        id: uuidv4(),
        severity: 'warning',
        category: 'proceeds',
        message: `Proceeds exhausted at ${shareClass.name} liquidation preference`,
        suggestion: 'Common shareholders will receive $0',
      });
      break;
    }
  }
  
  // Step 6: Participation (if applicable and proceeds remain)
  if (remainingProceeds > 0) {
    const participatingClasses = preferredClasses.filter(sc => sc.participatingPreferred);
    
    if (participatingClasses.length > 0) {
      // Calculate participation pool
      const totalParticipatingShares = capTable.shareholders.reduce((sum, s) => {
        return sum + s.holdings
          .filter(h => participatingClasses.some(pc => pc.id === h.shareClassId))
          .reduce((hSum, h) => hSum + h.shares, 0);
      }, 0);
      
      const commonShares = capTable.shareholders.reduce((sum, s) => {
        return sum + s.holdings
          .filter(h => {
            const sc = capTable.shareClasses.find(c => c.id === h.shareClassId);
            return sc?.type === 'common';
          })
          .reduce((hSum, h) => hSum + h.shares, 0);
      }, 0);
      
      const totalParticipatingPool = totalParticipatingShares + commonShares;
      
      if (totalParticipatingPool > 0) {
        const step = createStep(
          ++stepOrder,
          'Participating Preferred Distribution',
          'participation',
          remainingProceeds,
          remainingProceeds, // Will be split
          `Participating preferred shares in remaining proceeds pro-rata with common`,
          `Remaining ${formatCurrency(remainingProceeds)} split among ${totalParticipatingPool.toLocaleString()} participating shares`
        );
        
        const pricePerShare = remainingProceeds / totalParticipatingPool;
        
        for (const holder of capTable.shareholders) {
          const participatingHoldings = holder.holdings.filter(h =>
            participatingClasses.some(pc => pc.id === h.shareClassId)
          );
          
          const participatingShares = participatingHoldings.reduce((sum, h) => sum + h.shares, 0);
          
          if (participatingShares > 0) {
            const holderPayout = participatingShares * pricePerShare;
            
            const payout = shareholderPayouts.get(holder.id)!;
            payout.grossPayout += holderPayout;
            payout.fromParticipation += holderPayout;
            
            step.recipients.push({
              id: uuidv4(),
              shareholderId: holder.id,
              shareholderName: holder.name,
              shares: participatingShares,
              grossAmount: holderPayout,
              netAmount: holderPayout,
              pricePerShare,
              calculationSteps: [
                `Participating shares: ${participatingShares.toLocaleString()}`,
                `Price per share: ${formatCurrency(pricePerShare)}`,
                `Payout: ${formatCurrency(holderPayout)}`,
              ],
            });
          }
        }
        
        // Reduce remaining by participating preferred portion
        const participatingPortion = (totalParticipatingShares / totalParticipatingPool) * remainingProceeds;
        remainingProceeds -= participatingPortion;
        step.remainingAmount = remainingProceeds;
        step.allocatedAmount = participatingPortion;
        steps.push(step);
      }
    }
  }
  
  // Step 7: Common Distribution
  if (remainingProceeds > 0) {
    const commonClasses = capTable.shareClasses.filter(sc => sc.type === 'common');
    const totalCommonShares = capTable.shareholders.reduce((sum, s) => {
      return sum + s.holdings
        .filter(h => commonClasses.some(cc => cc.id === h.shareClassId))
        .reduce((hSum, h) => hSum + h.shares, 0);
    }, 0);
    
    if (totalCommonShares > 0) {
      const step = createStep(
        ++stepOrder,
        'Common Stock Distribution',
        'common_distribution',
        remainingProceeds,
        remainingProceeds,
        `Distribute remaining proceeds to common shareholders`,
        `${formatCurrency(remainingProceeds)} / ${totalCommonShares.toLocaleString()} shares = ${formatCurrency(remainingProceeds / totalCommonShares)} per share`
      );
      
      const pricePerShare = remainingProceeds / totalCommonShares;
      
      for (const holder of capTable.shareholders) {
        const commonHoldings = holder.holdings.filter(h =>
          commonClasses.some(cc => cc.id === h.shareClassId)
        );
        
        const commonShares = commonHoldings.reduce((sum, h) => sum + h.shares, 0);
        
        if (commonShares > 0) {
          const holderPayout = commonShares * pricePerShare;
          
          const payout = shareholderPayouts.get(holder.id)!;
          payout.grossPayout += holderPayout;
          payout.fromCommonDistribution += holderPayout;
          
          step.recipients.push({
            id: uuidv4(),
            shareholderId: holder.id,
            shareholderName: holder.name,
            shares: commonShares,
            grossAmount: holderPayout,
            netAmount: holderPayout,
            pricePerShare,
            calculationSteps: [
              `Common shares: ${commonShares.toLocaleString()}`,
              `Price per share: ${formatCurrency(pricePerShare)}`,
              `Payout: ${formatCurrency(holderPayout)}`,
            ],
          });
        }
      }
      
      remainingProceeds = 0;
      step.remainingAmount = remainingProceeds;
      steps.push(step);
    }
  }
  
  // Step 8: Option Exercise (if treating as exercised)
  if (dealTerms.treatOptionsAsExercised) {
    const optionClasses = capTable.shareClasses.filter(sc => 
      sc.type === 'options' || sc.type === 'rsu'
    );
    
    for (const holder of capTable.shareholders) {
      const optionHoldings = holder.holdings.filter(h =>
        optionClasses.some(oc => oc.id === h.shareClassId) && h.vestedShares > 0
      );
      
      for (const holding of optionHoldings) {
        if (holding.exercisePrice && holding.exercisePrice > 0) {
          const payout = shareholderPayouts.get(holder.id)!;
          const exerciseCost = holding.vestedShares * holding.exercisePrice;
          payout.exerciseCost += exerciseCost;
        }
      }
    }
  }
  
  // Step 9: Apply Escrow Holdback (pro-rata)
  if (dealTerms.escrowAmount > 0) {
    const totalGrossPayout = Array.from(shareholderPayouts.values())
      .reduce((sum, p) => sum + p.grossPayout, 0);
    
    for (const payout of shareholderPayouts.values()) {
      if (totalGrossPayout > 0) {
        payout.escrowHoldback = (payout.grossPayout / totalGrossPayout) * dealTerms.escrowAmount;
      }
    }
  }
  
  // Step 10: Apply Tax Withholding
  for (const payout of shareholderPayouts.values()) {
    const taxableAmount = payout.grossPayout - payout.exerciseCost;
    payout.taxWithholding = Math.max(0, taxableAmount * dealTerms.defaultWithholdingRate);
  }
  
  // Calculate net payouts
  for (const payout of shareholderPayouts.values()) {
    payout.netPayout = payout.grossPayout - payout.exerciseCost - payout.escrowHoldback - payout.taxWithholding;
    payout.grossPerShare = payout.totalShares > 0 ? payout.grossPayout / payout.totalShares : 0;
    payout.netPerShare = payout.totalShares > 0 ? payout.netPayout / payout.totalShares : 0;
  }
  
  // Calculate summary
  const payoutArray = Array.from(shareholderPayouts.values());
  const summary: WaterfallSummary = {
    grossProceeds: dealTerms.purchasePrice,
    netProceeds: dealTerms.purchasePrice - dealTerms.transactionExpenses - dealTerms.debtPayoff,
    totalToPreferred: payoutArray.reduce((sum, p) => sum + p.fromLiquidationPreference + p.fromParticipation, 0),
    totalToCommon: payoutArray.reduce((sum, p) => sum + p.fromCommonDistribution, 0),
    totalToOptions: 0,
    totalToCarveouts: dealTerms.managementCarveout || 0,
    totalEscrow: dealTerms.escrowAmount,
    totalTaxWithholding: payoutArray.reduce((sum, p) => sum + p.taxWithholding, 0),
    totalExerciseCosts: payoutArray.reduce((sum, p) => sum + p.exerciseCost, 0),
    effectivePricePerShare: 0,
    impliedValuation: dealTerms.purchasePrice,
    preferredMultiple: 0,
  };
  
  // Calculate effective price per share
  const totalShares = capTable.summary.totalOutstandingShares;
  if (totalShares > 0) {
    summary.effectivePricePerShare = summary.netProceeds / totalShares;
  }
  
  // Calculate preferred multiple
  const totalPreferredInvested = capTable.shareClasses
    .filter(sc => sc.type.startsWith('preferred'))
    .reduce((sum, sc) => sum + (sc.originalIssuePrice * sc.outstandingShares), 0);
  
  if (totalPreferredInvested > 0) {
    summary.preferredMultiple = summary.totalToPreferred / totalPreferredInvested;
  }
  
  return {
    id,
    dealId: capTable.dealId,
    capTableId: capTable.id,
    version: 1,
    versionName: 'Initial Calculation',
    dealTerms,
    steps,
    summary,
    shareholderPayouts: payoutArray.sort((a, b) => b.netPayout - a.netPayout),
    validationStatus: validationIssues.some(i => i.severity === 'error') ? 'errors' :
                      validationIssues.some(i => i.severity === 'warning') ? 'warnings' : 'valid',
    validationIssues,
    calculatedAt: new Date().toISOString(),
  };
}

// Helper function to create a waterfall step
function createStep(
  order: number,
  name: string,
  type: WaterfallStepType,
  inputAmount: number,
  allocatedAmount: number,
  description: string,
  formula: string
): WaterfallStep {
  return {
    id: uuidv4(),
    order,
    name,
    type,
    inputAmount,
    allocatedAmount,
    remainingAmount: inputAmount - allocatedAmount,
    recipients: [],
    lineage: {
      id: uuidv4(),
      timestamp: new Date().toISOString(),
      sourceDocuments: [],
      formula,
      inputs: { inputAmount, allocatedAmount },
      output: allocatedAmount,
    },
    description,
    formula,
  };
}

// Format currency
function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Run multiple scenarios
 */
export function runScenarios(
  capTable: CapTable,
  baseTerms: DealTerms,
  scenarios: { name: string; purchasePrice: number }[]
): { name: string; result: WaterfallResult }[] {
  return scenarios.map(scenario => ({
    name: scenario.name,
    result: calculateWaterfall(capTable, {
      ...baseTerms,
      purchasePrice: scenario.purchasePrice,
    }),
  }));
}

/**
 * Export waterfall to Excel-compatible format
 */
export function exportWaterfallToCSV(result: WaterfallResult): string {
  const lines: string[] = [];
  
  // Header
  lines.push('PIVT Waterfall Analysis');
  lines.push(`Generated: ${new Date().toISOString()}`);
  lines.push('');
  
  // Deal Terms
  lines.push('DEAL TERMS');
  lines.push(`Purchase Price,${result.dealTerms.purchasePrice}`);
  lines.push(`Transaction Expenses,${result.dealTerms.transactionExpenses}`);
  lines.push(`Debt Payoff,${result.dealTerms.debtPayoff}`);
  lines.push(`Escrow Amount,${result.dealTerms.escrowAmount}`);
  lines.push('');
  
  // Summary
  lines.push('SUMMARY');
  lines.push(`Gross Proceeds,${result.summary.grossProceeds}`);
  lines.push(`Net Proceeds,${result.summary.netProceeds}`);
  lines.push(`To Preferred,${result.summary.totalToPreferred}`);
  lines.push(`To Common,${result.summary.totalToCommon}`);
  lines.push(`Effective Price/Share,${result.summary.effectivePricePerShare}`);
  lines.push('');
  
  // Shareholder Payouts
  lines.push('SHAREHOLDER PAYOUTS');
  lines.push('Name,Type,Total Shares,Gross Payout,Exercise Cost,Escrow,Tax Withholding,Net Payout,Per Share');
  
  for (const payout of result.shareholderPayouts) {
    lines.push([
      payout.shareholderName,
      payout.shareholderType,
      payout.totalShares,
      payout.grossPayout,
      payout.exerciseCost,
      payout.escrowHoldback,
      payout.taxWithholding,
      payout.netPayout,
      payout.netPerShare.toFixed(4),
    ].join(','));
  }
  
  return lines.join('\n');
}

export default {
  calculateWaterfall,
  runScenarios,
  exportWaterfallToCSV,
};
