/**
 * PIVT Enterprise Waterfall Calculation Engine
 * Production-grade waterfall distribution calculations for PE and Law Firm pilots
 * 
 * Features:
 * - American and European waterfall models
 * - Multi-tier distribution with configurable priorities
 * - IRR-based hurdle calculations (Newton-Raphson with Brent's method fallback)
 * - GP catch-up with configurable percentages
 * - Carried interest with multiple hurdle tiers
 * - Clawback tracking and calculation
 * - Management fee integration
 * - Complete audit trail with formula transparency
 * - Real-time recalculation
 * - Tax withholding calculations
 */

// ============================================================================
// TYPES
// ============================================================================

export type WaterfallModel = 'american' | 'european';

export type TierType = 
  | 'return_of_capital'
  | 'preferred_return'
  | 'gp_catchup'
  | 'carried_interest'
  | 'residual_split'
  | 'management_fee'
  | 'custom';

export type HurdleCalculationMethod = 'irr' | 'simple_interest' | 'compound_interest' | 'moic';

export type AllocationMethod = 'pro_rata' | 'pari_passu' | 'sequential' | 'custom';

export interface CashFlow {
  id: string;
  date: Date;
  amount: number; // Negative for contributions, positive for distributions
  type: 'contribution' | 'distribution' | 'fee' | 'expense';
  description: string;
  dealId?: string;
  dealName?: string;
  participantId?: string;
}

export interface WaterfallParticipant {
  id: string;
  name: string;
  type: 'lp' | 'gp' | 'co_invest' | 'management';
  commitmentAmount: number;
  contributedCapital: number;
  distributedCapital: number;
  unfundedCommitment: number;
  ownershipPercentage: number;
  carryPercentage?: number; // For GP
  managementFeeRate?: number;
  cashFlows: CashFlow[];
  wireInstructions?: {
    bankName: string;
    accountNumber: string;
    routingNumber: string;
    swiftCode?: string;
    verified: boolean;
  };
  taxWithholdingRate: number;
  taxId?: string;
  isExemptFromWithholding: boolean;
}

export interface WaterfallTier {
  id: string;
  type: TierType;
  priority: number; // Lower = higher priority
  name: string;
  description?: string;
  
  // Return of Capital
  targetMultiple?: number; // e.g., 1.0 for 100% ROC
  
  // Preferred Return / Hurdle
  hurdleRate?: number; // Annual rate (e.g., 0.08 for 8%)
  hurdleCalculationMethod?: HurdleCalculationMethod;
  compoundingFrequency?: 'annual' | 'quarterly' | 'monthly' | 'continuous';
  isCompounding?: boolean;
  
  // GP Catch-up
  catchupPercentage?: number; // e.g., 1.0 for 100% to GP, 0.8 for 80%
  catchupTarget?: number; // Target carry percentage to achieve
  
  // Carried Interest / Split
  lpAllocationPercentage: number;
  gpAllocationPercentage: number;
  
  // Custom tier
  customFormula?: string;
  customCondition?: string;
  
  // Tier limits
  tierCap?: number; // Maximum amount for this tier
  tierFloor?: number; // Minimum threshold to activate
  
  // Participation
  participatingClasses?: string[]; // Which share classes participate
  excludedParticipants?: string[]; // Excluded participant IDs
}

export interface WaterfallDefinition {
  id: string;
  name: string;
  model: WaterfallModel;
  tiers: WaterfallTier[];
  participants: WaterfallParticipant[];
  
  // Fund-level settings
  totalCommitment: number;
  totalContributions: number;
  totalDistributions: number;
  fundInceptionDate: Date;
  investmentPeriodEndDate?: Date;
  fundTermDate?: Date;
  
  // Fee settings
  managementFeeRate: number;
  managementFeeBasis: 'commitment' | 'invested_capital' | 'nav';
  organizationalExpenses: number;
  
  // Clawback settings
  clawbackEnabled: boolean;
  clawbackThreshold?: number;
  clawbackEscrowPercentage?: number;
  
  // Tax settings
  defaultWithholdingRate: number;
  
  // Metadata
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface TierAllocationResult {
  tierId: string;
  tierName: string;
  tierType: TierType;
  tierPriority: number;
  
  amountAvailable: number;
  amountAllocated: number;
  amountRemaining: number;
  
  lpAllocation: number;
  gpAllocation: number;
  
  isTierFilled: boolean;
  fillPercentage: number;
  
  formula: string;
  calculationSteps: string[];
  
  byParticipant: Array<{
    participantId: string;
    participantName: string;
    participantType: 'lp' | 'gp';
    allocation: number;
    proRataPercentage: number;
  }>;
}

export interface ParticipantDistribution {
  participantId: string;
  participantName: string;
  participantType: 'lp' | 'gp' | 'co_invest' | 'management';
  
  grossDistribution: number;
  taxWithholding: number;
  netDistribution: number;
  
  byTier: Array<{
    tierId: string;
    tierName: string;
    tierType: TierType;
    amount: number;
  }>;
  
  carriedInterestEarned: number;
  managementFeeEarned: number;
  
  // Running totals
  totalContributed: number;
  totalDistributed: number;
  totalDistributedAfterThis: number;
  netPosition: number;
  moic: number;
  irr: number;
  
  // Clawback
  clawbackLiability: number;
  clawbackReserve: number;
}

export interface IRRCalculationResult {
  participantId: string;
  irr: number;
  iterations: number;
  converged: boolean;
  method: 'newton_raphson' | 'brent' | 'bisection';
  cashFlows: CashFlow[];
  hurdleMet: boolean;
  hurdleShortfall: number;
  targetIRR: number;
}

export interface ClawbackEntry {
  dealId: string;
  dealName: string;
  distributionDate: Date;
  gpCarryReceived: number;
  dealProfit: number;
  dealLoss: number;
  cumulativeCarry: number;
  potentialClawback: number;
  realizedClawback: number;
  isRealized: boolean;
  realizedDate?: Date;
}

export interface WaterfallExecutionResult {
  executionId: string;
  waterfallId: string;
  executionTimestamp: Date;
  asOfDate: Date;
  
  model: WaterfallModel;
  totalDistributable: number;
  
  tierAllocations: TierAllocationResult[];
  participantDistributions: ParticipantDistribution[];
  irrCalculations: IRRCalculationResult[];
  
  // Clawback
  clawbackLedger: ClawbackEntry[];
  totalClawbackLiability: number;
  clawbackReserveRequired: number;
  
  // Summary
  summary: {
    totalToLPs: number;
    totalToGP: number;
    totalCarriedInterest: number;
    totalManagementFees: number;
    totalTaxWithholding: number;
    totalNetDistributed: number;
    fundMOIC: number;
    fundIRR: number;
  };
  
  // Validation
  validationErrors: ValidationError[];
  validationWarnings: ValidationWarning[];
  isValid: boolean;
  
  // Audit
  auditTrail: AuditEntry[];
}

export interface ValidationError {
  code: string;
  message: string;
  severity: 'critical' | 'error';
  tier?: string;
  participant?: string;
  field?: string;
}

export interface ValidationWarning {
  code: string;
  message: string;
  severity: 'warning' | 'info';
  suggestion?: string;
}

export interface AuditEntry {
  timestamp: Date;
  step: string;
  tier?: string;
  input: Record<string, any>;
  output: Record<string, any>;
  formula: string;
  notes?: string;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const MAX_IRR_ITERATIONS = 200;
const IRR_TOLERANCE = 1e-12;
const DAYS_PER_YEAR = 365.25;
const BRENT_TOLERANCE = 1e-10;

// ============================================================================
// WATERFALL ENGINE CLASS
// ============================================================================

export class EnterpriseWaterfallEngine {
  private auditTrail: AuditEntry[] = [];
  private clawbackLedger: ClawbackEntry[] = [];

  /**
   * Execute waterfall distribution calculation
   */
  execute(
    definition: WaterfallDefinition,
    distributionAmount: number,
    asOfDate: Date = new Date(),
    options: {
      includeTaxWithholding?: boolean;
      includeClawbackReserve?: boolean;
      recalculateIRR?: boolean;
    } = {}
  ): WaterfallExecutionResult {
    const {
      includeTaxWithholding = true,
      includeClawbackReserve = true,
      recalculateIRR = true,
    } = options;

    this.auditTrail = [];
    this.clawbackLedger = [];

    const executionId = this.generateId();

    this.log('execution_start', undefined, {
      distributionAmount,
      asOfDate: asOfDate.toISOString(),
      model: definition.model,
      participantCount: definition.participants.length,
      tierCount: definition.tiers.length,
    }, {}, 'Starting waterfall execution');

    // Validate inputs
    const { errors: validationErrors, warnings: validationWarnings } = this.validateDefinition(definition);
    
    if (validationErrors.some(e => e.severity === 'critical')) {
      return this.createErrorResult(executionId, definition, distributionAmount, asOfDate, validationErrors, validationWarnings);
    }

    // Calculate LP contributed capital for ROC
    const lpParticipants = definition.participants.filter(p => p.type === 'lp');
    const gpParticipants = definition.participants.filter(p => p.type === 'gp');
    
    const totalLPContributions = lpParticipants.reduce((sum, p) => sum + p.contributedCapital, 0);
    const totalLPDistributions = lpParticipants.reduce((sum, p) => sum + p.distributedCapital, 0);

    // Calculate IRR for each participant
    const irrCalculations: IRRCalculationResult[] = recalculateIRR
      ? this.calculateAllIRRs(definition.participants, asOfDate, definition.tiers)
      : [];

    // Execute tiers sequentially
    const tierAllocations: TierAllocationResult[] = [];
    let remainingDistributable = distributionAmount;

    const sortedTiers = [...definition.tiers].sort((a, b) => a.priority - b.priority);

    for (const tier of sortedTiers) {
      if (remainingDistributable <= 0.01) { // Use small threshold to avoid floating point issues
        tierAllocations.push(this.createEmptyTierAllocation(tier, definition.participants));
        continue;
      }

      const allocation = this.executeTier(
        tier,
        remainingDistributable,
        totalLPContributions,
        totalLPDistributions,
        irrCalculations,
        definition,
        asOfDate
      );

      tierAllocations.push(allocation);
      remainingDistributable -= allocation.amountAllocated;

      this.log('tier_complete', tier.name, {
        availableBefore: remainingDistributable + allocation.amountAllocated,
        tierType: tier.type,
      }, {
        allocated: allocation.amountAllocated,
        remaining: remainingDistributable,
        lpShare: allocation.lpAllocation,
        gpShare: allocation.gpAllocation,
      }, allocation.formula);
    }

    // Calculate per-participant distributions
    const participantDistributions = this.calculateParticipantDistributions(
      definition.participants,
      tierAllocations,
      definition,
      includeTaxWithholding,
      asOfDate
    );

    // Calculate clawback (American waterfall)
    if (definition.model === 'american' && definition.clawbackEnabled) {
      this.calculateClawback(participantDistributions, definition);
    }

    // Calculate clawback reserve
    const totalClawbackLiability = this.clawbackLedger.reduce((sum, e) => sum + e.potentialClawback, 0);
    const clawbackReserveRequired = includeClawbackReserve && definition.clawbackEscrowPercentage
      ? totalClawbackLiability * definition.clawbackEscrowPercentage
      : 0;

    // Calculate summary
    const summary = this.calculateSummary(participantDistributions, definition, asOfDate);

    this.log('execution_complete', undefined, {
      totalDistributed: distributionAmount - remainingDistributable,
    }, summary, 'Waterfall execution completed');

    return {
      executionId,
      waterfallId: definition.id,
      executionTimestamp: new Date(),
      asOfDate,
      model: definition.model,
      totalDistributable: distributionAmount,
      tierAllocations,
      participantDistributions,
      irrCalculations,
      clawbackLedger: this.clawbackLedger,
      totalClawbackLiability,
      clawbackReserveRequired,
      summary,
      validationErrors,
      validationWarnings,
      isValid: validationErrors.length === 0,
      auditTrail: this.auditTrail,
    };
  }

  /**
   * Execute a single tier
   */
  private executeTier(
    tier: WaterfallTier,
    available: number,
    totalLPContributions: number,
    totalLPDistributions: number,
    irrCalcs: IRRCalculationResult[],
    definition: WaterfallDefinition,
    asOfDate: Date
  ): TierAllocationResult {
    switch (tier.type) {
      case 'return_of_capital':
        return this.executeReturnOfCapitalTier(tier, available, totalLPContributions, totalLPDistributions, definition);
      
      case 'preferred_return':
        return this.executePreferredReturnTier(tier, available, irrCalcs, definition, asOfDate);
      
      case 'gp_catchup':
        return this.executeGPCatchupTier(tier, available, definition);
      
      case 'carried_interest':
      case 'residual_split':
        return this.executeCarriedInterestTier(tier, available, definition);
      
      case 'management_fee':
        return this.executeManagementFeeTier(tier, available, definition, asOfDate);
      
      case 'custom':
        return this.executeCustomTier(tier, available, definition);
      
      default:
        return this.createEmptyTierAllocation(tier, definition.participants);
    }
  }

  /**
   * Return of Capital Tier
   */
  private executeReturnOfCapitalTier(
    tier: WaterfallTier,
    available: number,
    totalLPContributions: number,
    totalLPDistributions: number,
    definition: WaterfallDefinition
  ): TierAllocationResult {
    const targetMultiple = tier.targetMultiple || 1.0;
    const targetAmount = totalLPContributions * targetMultiple;
    const alreadyReturned = totalLPDistributions;
    const stillNeeded = Math.max(0, targetAmount - alreadyReturned);
    const allocated = Math.min(available, stillNeeded);

    const lpParticipants = definition.participants.filter(p => p.type === 'lp');
    const totalLPCommitment = lpParticipants.reduce((sum, p) => sum + p.commitmentAmount, 0);

    const byParticipant = lpParticipants.map(p => ({
      participantId: p.id,
      participantName: p.name,
      participantType: 'lp' as const,
      allocation: totalLPCommitment > 0 ? allocated * (p.commitmentAmount / totalLPCommitment) : 0,
      proRataPercentage: totalLPCommitment > 0 ? (p.commitmentAmount / totalLPCommitment) * 100 : 0,
    }));

    const formula = `min(${this.formatCurrency(available)}, ${this.formatCurrency(targetAmount)} × ${targetMultiple} - ${this.formatCurrency(alreadyReturned)}) = ${this.formatCurrency(allocated)}`;

    return {
      tierId: tier.id,
      tierName: tier.name,
      tierType: tier.type,
      tierPriority: tier.priority,
      amountAvailable: available,
      amountAllocated: allocated,
      amountRemaining: available - allocated,
      lpAllocation: allocated,
      gpAllocation: 0,
      isTierFilled: allocated >= stillNeeded,
      fillPercentage: stillNeeded > 0 ? (allocated / stillNeeded) * 100 : 100,
      formula,
      calculationSteps: [
        `Target: ${this.formatCurrency(targetAmount)} (${targetMultiple}x contributions)`,
        `Already returned: ${this.formatCurrency(alreadyReturned)}`,
        `Still needed: ${this.formatCurrency(stillNeeded)}`,
        `Allocated: ${this.formatCurrency(allocated)}`,
      ],
      byParticipant,
    };
  }

  /**
   * Preferred Return Tier (IRR Hurdle)
   */
  private executePreferredReturnTier(
    tier: WaterfallTier,
    available: number,
    irrCalcs: IRRCalculationResult[],
    definition: WaterfallDefinition,
    asOfDate: Date
  ): TierAllocationResult {
    const hurdleRate = tier.hurdleRate || 0.08;
    const lpParticipants = definition.participants.filter(p => p.type === 'lp');
    
    let totalPreferredOwed = 0;
    const participantPreferred: Map<string, number> = new Map();

    for (const lp of lpParticipants) {
      const irrCalc = irrCalcs.find(c => c.participantId === lp.id);
      
      if (irrCalc && !irrCalc.hurdleMet) {
        participantPreferred.set(lp.id, irrCalc.hurdleShortfall);
        totalPreferredOwed += irrCalc.hurdleShortfall;
      } else {
        // Calculate using compound interest as fallback
        const yearsHeld = this.calculateYearsHeld(lp.cashFlows, asOfDate);
        const compoundingFactor = tier.isCompounding !== false
          ? Math.pow(1 + hurdleRate, yearsHeld)
          : 1 + (hurdleRate * yearsHeld);
        
        const targetValue = lp.contributedCapital * compoundingFactor;
        const currentValue = lp.contributedCapital + lp.distributedCapital;
        const shortfall = Math.max(0, targetValue - currentValue);
        
        participantPreferred.set(lp.id, shortfall);
        totalPreferredOwed += shortfall;
      }
    }

    const allocated = Math.min(available, totalPreferredOwed);
    const allocationRatio = totalPreferredOwed > 0 ? allocated / totalPreferredOwed : 0;

    const byParticipant = lpParticipants.map(p => {
      const preferred = participantPreferred.get(p.id) || 0;
      return {
        participantId: p.id,
        participantName: p.name,
        participantType: 'lp' as const,
        allocation: preferred * allocationRatio,
        proRataPercentage: totalPreferredOwed > 0 ? (preferred / totalPreferredOwed) * 100 : 0,
      };
    });

    const formula = `Preferred Return @ ${(hurdleRate * 100).toFixed(1)}% ${tier.isCompounding !== false ? 'compounded' : 'simple'}: ${this.formatCurrency(allocated)} of ${this.formatCurrency(totalPreferredOwed)} owed`;

    return {
      tierId: tier.id,
      tierName: tier.name,
      tierType: tier.type,
      tierPriority: tier.priority,
      amountAvailable: available,
      amountAllocated: allocated,
      amountRemaining: available - allocated,
      lpAllocation: allocated,
      gpAllocation: 0,
      isTierFilled: allocated >= totalPreferredOwed,
      fillPercentage: totalPreferredOwed > 0 ? (allocated / totalPreferredOwed) * 100 : 100,
      formula,
      calculationSteps: [
        `Hurdle rate: ${(hurdleRate * 100).toFixed(1)}%`,
        `Total preferred owed: ${this.formatCurrency(totalPreferredOwed)}`,
        `Allocated: ${this.formatCurrency(allocated)}`,
      ],
      byParticipant,
    };
  }

  /**
   * GP Catch-up Tier
   */
  private executeGPCatchupTier(
    tier: WaterfallTier,
    available: number,
    definition: WaterfallDefinition
  ): TierAllocationResult {
    const catchupPercentage = tier.catchupPercentage || 1.0; // 100% to GP by default
    const targetCarryPercentage = tier.catchupTarget || 0.20; // 20% carry target

    // Calculate total profit distributed to LPs so far
    const lpParticipants = definition.participants.filter(p => p.type === 'lp');
    const gpParticipants = definition.participants.filter(p => p.type === 'gp');

    const totalLPProfit = lpParticipants.reduce((sum, p) => {
      const profit = p.distributedCapital - p.contributedCapital;
      return sum + Math.max(0, profit);
    }, 0);

    // GP should have targetCarryPercentage of total profits
    // If LPs got 80% of profits, GP should have 20%
    // So GP target = LP profit * (targetCarry / (1 - targetCarry))
    const totalProfitIncludingAvailable = totalLPProfit + available;
    const targetGPProfit = totalProfitIncludingAvailable * targetCarryPercentage / (1 - targetCarryPercentage);

    // Current GP distributions
    const currentGPDistributions = gpParticipants.reduce((sum, p) => sum + p.distributedCapital, 0);

    const gpCatchupNeeded = Math.max(0, targetGPProfit - currentGPDistributions);
    const allocated = Math.min(available, gpCatchupNeeded);

    const lpShare = allocated * (1 - catchupPercentage);
    const gpShare = allocated * catchupPercentage;

    // Distribute GP share among GPs
    const totalGPCommitment = gpParticipants.reduce((sum, p) => sum + (p.commitmentAmount || 1), 0);

    const byParticipant = [
      ...lpParticipants.map(p => ({
        participantId: p.id,
        participantName: p.name,
        participantType: 'lp' as const,
        allocation: 0, // LPs don't get catch-up (or minimal if catchupPercentage < 1)
        proRataPercentage: 0,
      })),
      ...gpParticipants.map(p => ({
        participantId: p.id,
        participantName: p.name,
        participantType: 'gp' as const,
        allocation: totalGPCommitment > 0 ? gpShare * ((p.commitmentAmount || 1) / totalGPCommitment) : gpShare / gpParticipants.length,
        proRataPercentage: totalGPCommitment > 0 ? ((p.commitmentAmount || 1) / totalGPCommitment) * 100 : 100 / gpParticipants.length,
      })),
    ];

    const formula = `GP Catch-up @ ${(catchupPercentage * 100).toFixed(0)}% until ${(targetCarryPercentage * 100).toFixed(0)}% carry achieved: ${this.formatCurrency(allocated)}`;

    return {
      tierId: tier.id,
      tierName: tier.name,
      tierType: tier.type,
      tierPriority: tier.priority,
      amountAvailable: available,
      amountAllocated: allocated,
      amountRemaining: available - allocated,
      lpAllocation: lpShare,
      gpAllocation: gpShare,
      isTierFilled: allocated >= gpCatchupNeeded,
      fillPercentage: gpCatchupNeeded > 0 ? (allocated / gpCatchupNeeded) * 100 : 100,
      formula,
      calculationSteps: [
        `Target GP carry: ${(targetCarryPercentage * 100).toFixed(0)}%`,
        `Catch-up percentage: ${(catchupPercentage * 100).toFixed(0)}%`,
        `GP catch-up needed: ${this.formatCurrency(gpCatchupNeeded)}`,
        `Allocated: ${this.formatCurrency(allocated)}`,
      ],
      byParticipant,
    };
  }

  /**
   * Carried Interest / Residual Split Tier
   */
  private executeCarriedInterestTier(
    tier: WaterfallTier,
    available: number,
    definition: WaterfallDefinition
  ): TierAllocationResult {
    const lpPercentage = tier.lpAllocationPercentage / 100;
    const gpPercentage = tier.gpAllocationPercentage / 100;

    const lpShare = available * lpPercentage;
    const gpShare = available * gpPercentage;

    const lpParticipants = definition.participants.filter(p => p.type === 'lp');
    const gpParticipants = definition.participants.filter(p => p.type === 'gp');

    const totalLPCommitment = lpParticipants.reduce((sum, p) => sum + p.commitmentAmount, 0);
    const totalGPCommitment = gpParticipants.reduce((sum, p) => sum + (p.commitmentAmount || 1), 0);

    const byParticipant = [
      ...lpParticipants.map(p => ({
        participantId: p.id,
        participantName: p.name,
        participantType: 'lp' as const,
        allocation: totalLPCommitment > 0 ? lpShare * (p.commitmentAmount / totalLPCommitment) : 0,
        proRataPercentage: totalLPCommitment > 0 ? (p.commitmentAmount / totalLPCommitment) * 100 : 0,
      })),
      ...gpParticipants.map(p => ({
        participantId: p.id,
        participantName: p.name,
        participantType: 'gp' as const,
        allocation: totalGPCommitment > 0 ? gpShare * ((p.commitmentAmount || 1) / totalGPCommitment) : gpShare / gpParticipants.length,
        proRataPercentage: totalGPCommitment > 0 ? ((p.commitmentAmount || 1) / totalGPCommitment) * 100 : 100 / gpParticipants.length,
      })),
    ];

    const formula = `Split ${tier.lpAllocationPercentage}% LP / ${tier.gpAllocationPercentage}% GP: LP=${this.formatCurrency(lpShare)}, GP=${this.formatCurrency(gpShare)}`;

    return {
      tierId: tier.id,
      tierName: tier.name,
      tierType: tier.type,
      tierPriority: tier.priority,
      amountAvailable: available,
      amountAllocated: available,
      amountRemaining: 0,
      lpAllocation: lpShare,
      gpAllocation: gpShare,
      isTierFilled: true,
      fillPercentage: 100,
      formula,
      calculationSteps: [
        `LP allocation: ${tier.lpAllocationPercentage}% = ${this.formatCurrency(lpShare)}`,
        `GP allocation: ${tier.gpAllocationPercentage}% = ${this.formatCurrency(gpShare)}`,
      ],
      byParticipant,
    };
  }

  /**
   * Management Fee Tier
   */
  private executeManagementFeeTier(
    tier: WaterfallTier,
    available: number,
    definition: WaterfallDefinition,
    asOfDate: Date
  ): TierAllocationResult {
    // Management fees typically go to GP
    const feeRate = definition.managementFeeRate || 0.02;
    const basis = definition.managementFeeBasis || 'commitment';

    let feeBase = 0;
    switch (basis) {
      case 'commitment':
        feeBase = definition.totalCommitment;
        break;
      case 'invested_capital':
        feeBase = definition.totalContributions;
        break;
      case 'nav':
        feeBase = definition.totalContributions - definition.totalDistributions;
        break;
    }

    const annualFee = feeBase * feeRate;
    const allocated = Math.min(available, annualFee);

    const gpParticipants = definition.participants.filter(p => p.type === 'gp');

    const byParticipant = gpParticipants.map(p => ({
      participantId: p.id,
      participantName: p.name,
      participantType: 'gp' as const,
      allocation: allocated / gpParticipants.length,
      proRataPercentage: 100 / gpParticipants.length,
    }));

    const formula = `Management Fee: ${(feeRate * 100).toFixed(2)}% of ${basis} = ${this.formatCurrency(allocated)}`;

    return {
      tierId: tier.id,
      tierName: tier.name,
      tierType: tier.type,
      tierPriority: tier.priority,
      amountAvailable: available,
      amountAllocated: allocated,
      amountRemaining: available - allocated,
      lpAllocation: 0,
      gpAllocation: allocated,
      isTierFilled: allocated >= annualFee,
      fillPercentage: annualFee > 0 ? (allocated / annualFee) * 100 : 100,
      formula,
      calculationSteps: [
        `Fee rate: ${(feeRate * 100).toFixed(2)}%`,
        `Fee basis: ${basis} = ${this.formatCurrency(feeBase)}`,
        `Annual fee: ${this.formatCurrency(annualFee)}`,
      ],
      byParticipant,
    };
  }

  /**
   * Custom Tier
   */
  private executeCustomTier(
    tier: WaterfallTier,
    available: number,
    definition: WaterfallDefinition
  ): TierAllocationResult {
    // For custom tiers, use the LP/GP allocation percentages
    const lpPercentage = tier.lpAllocationPercentage / 100;
    const gpPercentage = tier.gpAllocationPercentage / 100;

    const tierCap = tier.tierCap || available;
    const allocated = Math.min(available, tierCap);

    const lpShare = allocated * lpPercentage;
    const gpShare = allocated * gpPercentage;

    const lpParticipants = definition.participants.filter(p => p.type === 'lp');
    const gpParticipants = definition.participants.filter(p => p.type === 'gp');

    const totalLPCommitment = lpParticipants.reduce((sum, p) => sum + p.commitmentAmount, 0);
    const totalGPCommitment = gpParticipants.reduce((sum, p) => sum + (p.commitmentAmount || 1), 0);

    const byParticipant = [
      ...lpParticipants.map(p => ({
        participantId: p.id,
        participantName: p.name,
        participantType: 'lp' as const,
        allocation: totalLPCommitment > 0 ? lpShare * (p.commitmentAmount / totalLPCommitment) : 0,
        proRataPercentage: totalLPCommitment > 0 ? (p.commitmentAmount / totalLPCommitment) * 100 : 0,
      })),
      ...gpParticipants.map(p => ({
        participantId: p.id,
        participantName: p.name,
        participantType: 'gp' as const,
        allocation: totalGPCommitment > 0 ? gpShare * ((p.commitmentAmount || 1) / totalGPCommitment) : gpShare / gpParticipants.length,
        proRataPercentage: totalGPCommitment > 0 ? ((p.commitmentAmount || 1) / totalGPCommitment) * 100 : 100 / gpParticipants.length,
      })),
    ];

    const formula = tier.customFormula || `Custom: ${tier.lpAllocationPercentage}% LP / ${tier.gpAllocationPercentage}% GP`;

    return {
      tierId: tier.id,
      tierName: tier.name,
      tierType: tier.type,
      tierPriority: tier.priority,
      amountAvailable: available,
      amountAllocated: allocated,
      amountRemaining: available - allocated,
      lpAllocation: lpShare,
      gpAllocation: gpShare,
      isTierFilled: allocated >= tierCap,
      fillPercentage: tierCap > 0 ? (allocated / tierCap) * 100 : 100,
      formula,
      calculationSteps: [tier.description || 'Custom tier allocation'],
      byParticipant,
    };
  }

  /**
   * Create empty tier allocation
   */
  private createEmptyTierAllocation(tier: WaterfallTier, participants: WaterfallParticipant[]): TierAllocationResult {
    return {
      tierId: tier.id,
      tierName: tier.name,
      tierType: tier.type,
      tierPriority: tier.priority,
      amountAvailable: 0,
      amountAllocated: 0,
      amountRemaining: 0,
      lpAllocation: 0,
      gpAllocation: 0,
      isTierFilled: false,
      fillPercentage: 0,
      formula: 'No funds available for this tier',
      calculationSteps: ['Insufficient funds to reach this tier'],
      byParticipant: participants.map(p => ({
        participantId: p.id,
        participantName: p.name,
        participantType: p.type as 'lp' | 'gp',
        allocation: 0,
        proRataPercentage: 0,
      })),
    };
  }

  /**
   * Calculate distributions per participant
   */
  private calculateParticipantDistributions(
    participants: WaterfallParticipant[],
    tierAllocations: TierAllocationResult[],
    definition: WaterfallDefinition,
    includeTaxWithholding: boolean,
    asOfDate: Date
  ): ParticipantDistribution[] {
    return participants.map(participant => {
      const byTier: ParticipantDistribution['byTier'] = [];
      let grossDistribution = 0;
      let carriedInterestEarned = 0;
      let managementFeeEarned = 0;

      for (const tierAlloc of tierAllocations) {
        const participantAlloc = tierAlloc.byParticipant.find(p => p.participantId === participant.id);
        const amount = participantAlloc?.allocation || 0;

        byTier.push({
          tierId: tierAlloc.tierId,
          tierName: tierAlloc.tierName,
          tierType: tierAlloc.tierType,
          amount,
        });

        grossDistribution += amount;

        if (participant.type === 'gp') {
          if (tierAlloc.tierType === 'carried_interest' || tierAlloc.tierType === 'gp_catchup') {
            carriedInterestEarned += amount;
          }
          if (tierAlloc.tierType === 'management_fee') {
            managementFeeEarned += amount;
          }
        }
      }

      // Calculate tax withholding
      const taxWithholding = includeTaxWithholding && !participant.isExemptFromWithholding
        ? grossDistribution * participant.taxWithholdingRate
        : 0;

      const netDistribution = grossDistribution - taxWithholding;

      // Calculate running totals
      const totalDistributedAfterThis = participant.distributedCapital + grossDistribution;
      const netPosition = totalDistributedAfterThis - participant.contributedCapital;
      const moic = participant.contributedCapital > 0
        ? totalDistributedAfterThis / participant.contributedCapital
        : 0;

      // Calculate IRR for this participant
      const irr = this.calculateSingleIRR(participant, grossDistribution, asOfDate);

      // Clawback liability (for GP)
      const clawbackLiability = participant.type === 'gp' ? carriedInterestEarned : 0;
      const clawbackReserve = definition.clawbackEscrowPercentage
        ? clawbackLiability * definition.clawbackEscrowPercentage
        : 0;

      return {
        participantId: participant.id,
        participantName: participant.name,
        participantType: participant.type,
        grossDistribution,
        taxWithholding,
        netDistribution,
        byTier,
        carriedInterestEarned,
        managementFeeEarned,
        totalContributed: participant.contributedCapital,
        totalDistributed: participant.distributedCapital,
        totalDistributedAfterThis,
        netPosition,
        moic,
        irr,
        clawbackLiability,
        clawbackReserve,
      };
    });
  }

  /**
   * Calculate clawback
   */
  private calculateClawback(
    distributions: ParticipantDistribution[],
    definition: WaterfallDefinition
  ): void {
    const gpDistributions = distributions.filter(d => d.participantType === 'gp');

    for (const gp of gpDistributions) {
      if (gp.carriedInterestEarned > 0) {
        this.clawbackLedger.push({
          dealId: 'current_distribution',
          dealName: 'Current Distribution',
          distributionDate: new Date(),
          gpCarryReceived: gp.carriedInterestEarned,
          dealProfit: gp.grossDistribution,
          dealLoss: 0,
          cumulativeCarry: gp.carriedInterestEarned,
          potentialClawback: gp.carriedInterestEarned,
          realizedClawback: 0,
          isRealized: false,
        });
      }
    }
  }

  /**
   * Calculate all IRRs
   */
  private calculateAllIRRs(
    participants: WaterfallParticipant[],
    asOfDate: Date,
    tiers: WaterfallTier[]
  ): IRRCalculationResult[] {
    const hurdleTier = tiers.find(t => t.type === 'preferred_return');
    const targetIRR = hurdleTier?.hurdleRate || 0.08;

    return participants
      .filter(p => p.type === 'lp' && p.cashFlows.length > 0)
      .map(p => this.calculateIRR(p, asOfDate, targetIRR));
  }

  /**
   * Calculate IRR using Newton-Raphson with Brent's method fallback
   */
  private calculateIRR(
    participant: WaterfallParticipant,
    asOfDate: Date,
    targetIRR: number
  ): IRRCalculationResult {
    const cashFlows = [...participant.cashFlows];

    // Add current value as terminal cash flow if needed
    if (participant.distributedCapital < participant.contributedCapital) {
      cashFlows.push({
        id: 'terminal',
        date: asOfDate,
        amount: participant.contributedCapital - participant.distributedCapital,
        type: 'distribution',
        description: 'Remaining Value',
      });
    }

    if (cashFlows.length < 2) {
      return {
        participantId: participant.id,
        irr: 0,
        iterations: 0,
        converged: false,
        method: 'newton_raphson',
        cashFlows,
        hurdleMet: false,
        hurdleShortfall: participant.contributedCapital * targetIRR,
        targetIRR,
      };
    }

    // Sort by date
    cashFlows.sort((a, b) => a.date.getTime() - b.date.getTime());
    const firstDate = cashFlows[0].date;

    // Convert to years from first cash flow
    const flows = cashFlows.map(cf => ({
      years: (cf.date.getTime() - firstDate.getTime()) / (DAYS_PER_YEAR * 24 * 60 * 60 * 1000),
      amount: cf.amount,
    }));

    // Try Newton-Raphson first
    let result = this.newtonRaphsonIRR(flows);

    // If Newton-Raphson fails, try Brent's method
    if (!result.converged) {
      result = this.brentIRR(flows);
    }

    const hurdleMet = result.irr >= targetIRR;

    // Calculate hurdle shortfall
    let hurdleShortfall = 0;
    if (!hurdleMet) {
      const yearsHeld = flows[flows.length - 1].years;
      const targetValue = Math.abs(flows[0].amount) * Math.pow(1 + targetIRR, yearsHeld);
      const currentValue = flows.reduce((sum, f) => sum + (f.amount > 0 ? f.amount : 0), 0);
      hurdleShortfall = Math.max(0, targetValue - currentValue);
    }

    return {
      participantId: participant.id,
      irr: result.irr,
      iterations: result.iterations,
      converged: result.converged,
      method: result.method,
      cashFlows,
      hurdleMet,
      hurdleShortfall,
      targetIRR,
    };
  }

  /**
   * Newton-Raphson IRR calculation
   */
  private newtonRaphsonIRR(flows: Array<{ years: number; amount: number }>): {
    irr: number;
    iterations: number;
    converged: boolean;
    method: 'newton_raphson' | 'brent';
  } {
    let rate = 0.1; // Initial guess
    let converged = false;
    let iterations = 0;

    for (let i = 0; i < MAX_IRR_ITERATIONS; i++) {
      iterations = i + 1;
      const { npv, derivative } = this.calculateNPVAndDerivative(flows, rate);

      if (Math.abs(npv) < IRR_TOLERANCE) {
        converged = true;
        break;
      }

      if (Math.abs(derivative) < IRR_TOLERANCE) {
        break; // Avoid division by zero
      }

      const newRate = rate - npv / derivative;

      // Bound the rate to avoid divergence
      rate = Math.max(-0.99, Math.min(10, newRate));

      // Check for convergence
      if (Math.abs(newRate - rate) < IRR_TOLERANCE) {
        converged = true;
        break;
      }
    }

    return {
      irr: converged ? rate : 0,
      iterations,
      converged,
      method: 'newton_raphson',
    };
  }

  /**
   * Brent's method IRR calculation (fallback)
   */
  private brentIRR(flows: Array<{ years: number; amount: number }>): {
    irr: number;
    iterations: number;
    converged: boolean;
    method: 'newton_raphson' | 'brent';
  } {
    let a = -0.99;
    let b = 10;
    let fa = this.calculateNPV(flows, a);
    let fb = this.calculateNPV(flows, b);

    if (fa * fb > 0) {
      return { irr: 0, iterations: 0, converged: false, method: 'brent' };
    }

    if (Math.abs(fa) < Math.abs(fb)) {
      [a, b] = [b, a];
      [fa, fb] = [fb, fa];
    }

    let c = a;
    let fc = fa;
    let mflag = true;
    let d = 0;
    let iterations = 0;

    for (let i = 0; i < MAX_IRR_ITERATIONS; i++) {
      iterations = i + 1;

      if (Math.abs(fb) < BRENT_TOLERANCE || Math.abs(b - a) < BRENT_TOLERANCE) {
        return { irr: b, iterations, converged: true, method: 'brent' };
      }

      let s: number;
      if (fa !== fc && fb !== fc) {
        // Inverse quadratic interpolation
        s = (a * fb * fc) / ((fa - fb) * (fa - fc)) +
            (b * fa * fc) / ((fb - fa) * (fb - fc)) +
            (c * fa * fb) / ((fc - fa) * (fc - fb));
      } else {
        // Secant method
        s = b - fb * (b - a) / (fb - fa);
      }

      const condition1 = s < (3 * a + b) / 4 || s > b;
      const condition2 = mflag && Math.abs(s - b) >= Math.abs(b - c) / 2;
      const condition3 = !mflag && Math.abs(s - b) >= Math.abs(c - d) / 2;
      const condition4 = mflag && Math.abs(b - c) < BRENT_TOLERANCE;
      const condition5 = !mflag && Math.abs(c - d) < BRENT_TOLERANCE;

      if (condition1 || condition2 || condition3 || condition4 || condition5) {
        s = (a + b) / 2;
        mflag = true;
      } else {
        mflag = false;
      }

      const fs = this.calculateNPV(flows, s);
      d = c;
      c = b;
      fc = fb;

      if (fa * fs < 0) {
        b = s;
        fb = fs;
      } else {
        a = s;
        fa = fs;
      }

      if (Math.abs(fa) < Math.abs(fb)) {
        [a, b] = [b, a];
        [fa, fb] = [fb, fa];
      }
    }

    return { irr: b, iterations, converged: false, method: 'brent' };
  }

  /**
   * Calculate NPV
   */
  private calculateNPV(flows: Array<{ years: number; amount: number }>, rate: number): number {
    return flows.reduce((npv, flow) => {
      return npv + flow.amount * Math.pow(1 + rate, -flow.years);
    }, 0);
  }

  /**
   * Calculate NPV and derivative
   */
  private calculateNPVAndDerivative(
    flows: Array<{ years: number; amount: number }>,
    rate: number
  ): { npv: number; derivative: number } {
    let npv = 0;
    let derivative = 0;

    for (const flow of flows) {
      const discountFactor = Math.pow(1 + rate, -flow.years);
      npv += flow.amount * discountFactor;
      derivative -= flow.years * flow.amount * discountFactor / (1 + rate);
    }

    return { npv, derivative };
  }

  /**
   * Calculate single participant IRR
   */
  private calculateSingleIRR(
    participant: WaterfallParticipant,
    additionalDistribution: number,
    asOfDate: Date
  ): number {
    const cashFlows = [...participant.cashFlows];
    
    if (additionalDistribution > 0) {
      cashFlows.push({
        id: 'additional',
        date: asOfDate,
        amount: additionalDistribution,
        type: 'distribution',
        description: 'Current Distribution',
      });
    }

    if (cashFlows.length < 2) return 0;

    cashFlows.sort((a, b) => a.date.getTime() - b.date.getTime());
    const firstDate = cashFlows[0].date;

    const flows = cashFlows.map(cf => ({
      years: (cf.date.getTime() - firstDate.getTime()) / (DAYS_PER_YEAR * 24 * 60 * 60 * 1000),
      amount: cf.amount,
    }));

    const result = this.newtonRaphsonIRR(flows);
    return result.converged ? result.irr : 0;
  }

  /**
   * Calculate years held
   */
  private calculateYearsHeld(cashFlows: CashFlow[], asOfDate: Date): number {
    if (cashFlows.length === 0) return 1;
    const firstContribution = cashFlows.find(cf => cf.amount < 0);
    if (!firstContribution) return 1;
    return (asOfDate.getTime() - firstContribution.date.getTime()) / (DAYS_PER_YEAR * 24 * 60 * 60 * 1000);
  }

  /**
   * Calculate summary
   */
  private calculateSummary(
    distributions: ParticipantDistribution[],
    definition: WaterfallDefinition,
    asOfDate: Date
  ): WaterfallExecutionResult['summary'] {
    const totalToLPs = distributions
      .filter(d => d.participantType === 'lp')
      .reduce((sum, d) => sum + d.grossDistribution, 0);

    const totalToGP = distributions
      .filter(d => d.participantType === 'gp')
      .reduce((sum, d) => sum + d.grossDistribution, 0);

    const totalCarriedInterest = distributions
      .reduce((sum, d) => sum + d.carriedInterestEarned, 0);

    const totalManagementFees = distributions
      .reduce((sum, d) => sum + d.managementFeeEarned, 0);

    const totalTaxWithholding = distributions
      .reduce((sum, d) => sum + d.taxWithholding, 0);

    const totalNetDistributed = distributions
      .reduce((sum, d) => sum + d.netDistribution, 0);

    // Calculate fund-level MOIC
    const totalDistributed = definition.totalDistributions + totalToLPs + totalToGP;
    const fundMOIC = definition.totalContributions > 0
      ? totalDistributed / definition.totalContributions
      : 0;

    // Calculate fund-level IRR (simplified)
    const fundIRR = this.calculateFundIRR(definition, totalToLPs + totalToGP, asOfDate);

    return {
      totalToLPs,
      totalToGP,
      totalCarriedInterest,
      totalManagementFees,
      totalTaxWithholding,
      totalNetDistributed,
      fundMOIC,
      fundIRR,
    };
  }

  /**
   * Calculate fund-level IRR
   */
  private calculateFundIRR(
    definition: WaterfallDefinition,
    additionalDistribution: number,
    asOfDate: Date
  ): number {
    // Aggregate all cash flows
    const allCashFlows: Array<{ date: Date; amount: number }> = [];

    for (const participant of definition.participants) {
      for (const cf of participant.cashFlows) {
        allCashFlows.push({ date: cf.date, amount: cf.amount });
      }
    }

    if (additionalDistribution > 0) {
      allCashFlows.push({ date: asOfDate, amount: additionalDistribution });
    }

    if (allCashFlows.length < 2) return 0;

    allCashFlows.sort((a, b) => a.date.getTime() - b.date.getTime());
    const firstDate = allCashFlows[0].date;

    const flows = allCashFlows.map(cf => ({
      years: (cf.date.getTime() - firstDate.getTime()) / (DAYS_PER_YEAR * 24 * 60 * 60 * 1000),
      amount: cf.amount,
    }));

    const result = this.newtonRaphsonIRR(flows);
    return result.converged ? result.irr : 0;
  }

  /**
   * Validate waterfall definition
   */
  private validateDefinition(definition: WaterfallDefinition): {
    errors: ValidationError[];
    warnings: ValidationWarning[];
  } {
    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];

    // Check for participants
    if (definition.participants.length === 0) {
      errors.push({
        code: 'NO_PARTICIPANTS',
        message: 'Waterfall must have at least one participant',
        severity: 'critical',
      });
    }

    // Check for tiers
    if (definition.tiers.length === 0) {
      errors.push({
        code: 'NO_TIERS',
        message: 'Waterfall must have at least one tier',
        severity: 'critical',
      });
    }

    // Check tier priorities are unique
    const priorities = definition.tiers.map(t => t.priority);
    const uniquePriorities = new Set(priorities);
    if (priorities.length !== uniquePriorities.size) {
      warnings.push({
        code: 'DUPLICATE_PRIORITIES',
        message: 'Multiple tiers have the same priority',
        severity: 'warning',
        suggestion: 'Ensure each tier has a unique priority',
      });
    }

    // Check LP/GP allocation percentages
    for (const tier of definition.tiers) {
      if (tier.type === 'carried_interest' || tier.type === 'residual_split') {
        const total = tier.lpAllocationPercentage + tier.gpAllocationPercentage;
        if (Math.abs(total - 100) > 0.01) {
          errors.push({
            code: 'INVALID_ALLOCATION',
            message: `Tier "${tier.name}" allocations sum to ${total}%, expected 100%`,
            severity: 'error',
            tier: tier.id,
          });
        }
      }
    }

    // Check for LP participants
    const hasLP = definition.participants.some(p => p.type === 'lp');
    if (!hasLP) {
      warnings.push({
        code: 'NO_LP_PARTICIPANTS',
        message: 'No LP participants defined',
        severity: 'warning',
      });
    }

    // Check for GP participants
    const hasGP = definition.participants.some(p => p.type === 'gp');
    if (!hasGP) {
      warnings.push({
        code: 'NO_GP_PARTICIPANTS',
        message: 'No GP participants defined',
        severity: 'warning',
      });
    }

    // Check commitment vs contributions
    const totalCommitment = definition.participants.reduce((sum, p) => sum + p.commitmentAmount, 0);
    const totalContributions = definition.participants.reduce((sum, p) => sum + p.contributedCapital, 0);

    if (totalContributions > totalCommitment) {
      warnings.push({
        code: 'OVER_CONTRIBUTED',
        message: `Total contributions (${this.formatCurrency(totalContributions)}) exceed total commitment (${this.formatCurrency(totalCommitment)})`,
        severity: 'warning',
      });
    }

    return { errors, warnings };
  }

  /**
   * Create error result
   */
  private createErrorResult(
    executionId: string,
    definition: WaterfallDefinition,
    distributionAmount: number,
    asOfDate: Date,
    errors: ValidationError[],
    warnings: ValidationWarning[]
  ): WaterfallExecutionResult {
    return {
      executionId,
      waterfallId: definition.id,
      executionTimestamp: new Date(),
      asOfDate,
      model: definition.model,
      totalDistributable: distributionAmount,
      tierAllocations: [],
      participantDistributions: [],
      irrCalculations: [],
      clawbackLedger: [],
      totalClawbackLiability: 0,
      clawbackReserveRequired: 0,
      summary: {
        totalToLPs: 0,
        totalToGP: 0,
        totalCarriedInterest: 0,
        totalManagementFees: 0,
        totalTaxWithholding: 0,
        totalNetDistributed: 0,
        fundMOIC: 0,
        fundIRR: 0,
      },
      validationErrors: errors,
      validationWarnings: warnings,
      isValid: false,
      auditTrail: this.auditTrail,
    };
  }

  /**
   * Format currency
   */
  private formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  }

  /**
   * Generate unique ID
   */
  private generateId(): string {
    return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Log audit entry
   */
  private log(
    step: string,
    tier: string | undefined,
    input: Record<string, any>,
    output: Record<string, any>,
    formula: string
  ): void {
    this.auditTrail.push({
      timestamp: new Date(),
      step,
      tier,
      input,
      output,
      formula,
    });
  }
}

// ============================================================================
// CONVENIENCE FUNCTIONS
// ============================================================================

export const createWaterfallEngine = () => new EnterpriseWaterfallEngine();

export function executeWaterfall(
  definition: WaterfallDefinition,
  distributionAmount: number,
  asOfDate?: Date
): WaterfallExecutionResult {
  const engine = new EnterpriseWaterfallEngine();
  return engine.execute(definition, distributionAmount, asOfDate);
}

export default EnterpriseWaterfallEngine;
