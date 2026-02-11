/**
 * PIVT Waterfall Calculator
 * 
 * Enterprise-grade waterfall calculation engine with:
 * - Proper liquidation preference handling
 * - Participation caps
 * - Seniority tiers
 * - Pro-rata distributions
 * - Validation and audit trail
 * 
 * This is the core calculation engine used by both frontend and edge functions.
 */

// ============================================================================
// TYPES
// ============================================================================

export interface CapTableEntry {
  id: string;
  partyId: string;
  partyName: string;
  shareClass: string;
  sharesOwned: number;
  ownershipPercentage: number;
  liquidationPreferenceMultiple: number;
  isParticipating: boolean;
  participationCap: number | null;
  seniority: number; // 1 = most senior
  originalInvestment: number;
  conversionPrice: number | null;
}

export interface WaterfallAllocation {
  partyId: string;
  partyName: string;
  shareClass: string;
  preferencePaid: number;
  participationPaid: number;
  commonPaid: number;
  totalPayout: number;
  effectiveOwnership: number;
  payoutPercentage: number;
}

export interface WaterfallResult {
  allocations: WaterfallAllocation[];
  metadata: WaterfallMetadata;
  auditTrail: WaterfallAuditEntry[];
  validation: WaterfallValidation;
}

export interface WaterfallMetadata {
  totalProceeds: number;
  totalDistributed: number;
  remainder: number;
  pricePerShare: number;
  calculationTimestamp: string;
  tiersProcessed: number;
  totalShares: number;
  effectiveMultiple: number;
}

export interface WaterfallAuditEntry {
  step: string;
  tier: number;
  description: string;
  input: Record<string, number>;
  output: Record<string, number>;
  timestamp: string;
}

export interface WaterfallValidation {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  checksums: {
    totalOwnership: number;
    totalDistributed: number;
    distributionMatchesProceeds: boolean;
    allPartiesReceiveNonNegative: boolean;
  };
}

export interface WaterfallConfig {
  roundingPrecision: number;
  tolerancePercentage: number;
  enableAuditTrail: boolean;
  validateOwnership: boolean;
}

// ============================================================================
// DEFAULT CONFIG
// ============================================================================

const DEFAULT_CONFIG: WaterfallConfig = {
  roundingPrecision: 2,
  tolerancePercentage: 0.01, // 1% tolerance for rounding errors
  enableAuditTrail: true,
  validateOwnership: true,
};

// ============================================================================
// WATERFALL CALCULATOR CLASS
// ============================================================================

export class WaterfallCalculator {
  private config: WaterfallConfig;
  private auditTrail: WaterfallAuditEntry[] = [];

  constructor(config: Partial<WaterfallConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Calculate waterfall distribution
   */
  calculate(
    entries: CapTableEntry[],
    totalProceeds: number,
    pricePerShare?: number
  ): WaterfallResult {
    this.auditTrail = [];
    
    // Validate inputs
    if (!entries || entries.length === 0) {
      return this.createErrorResult('No cap table entries provided');
    }
    
    if (totalProceeds <= 0) {
      return this.createErrorResult('Total proceeds must be positive');
    }

    // Calculate total shares and effective price per share
    const totalShares = entries.reduce((sum, e) => sum + e.sharesOwned, 0);
    const effectivePricePerShare = pricePerShare || (totalProceeds / totalShares);

    this.log('initialization', 0, 'Initializing waterfall calculation', {
      totalProceeds,
      totalShares,
      effectivePricePerShare,
      entryCount: entries.length,
    }, {});

    // Sort by seniority (1 = most senior)
    const sortedEntries = [...entries].sort((a, b) => a.seniority - b.seniority);

    // Initialize allocations
    const allocations = new Map<string, WaterfallAllocation>();
    sortedEntries.forEach(entry => {
      const key = `${entry.partyId}_${entry.shareClass}`;
      allocations.set(key, {
        partyId: entry.partyId,
        partyName: entry.partyName,
        shareClass: entry.shareClass,
        preferencePaid: 0,
        participationPaid: 0,
        commonPaid: 0,
        totalPayout: 0,
        effectiveOwnership: entry.ownershipPercentage,
        payoutPercentage: 0,
      });
    });

    let remainingProceeds = totalProceeds;

    // Step 1: Liquidation Preferences by Seniority Tier
    const seniorityTiers = [...new Set(sortedEntries.map(e => e.seniority))].sort((a, b) => a - b);

    for (const tier of seniorityTiers) {
      if (remainingProceeds <= 0) break;

      const tierEntries = sortedEntries.filter(e => e.seniority === tier);
      
      // Calculate total preference for this tier
      const tierPreferences = tierEntries.map(entry => {
        const prefAmount = entry.originalInvestment * (entry.liquidationPreferenceMultiple || 1);
        return { entry, prefAmount };
      });

      const tierTotalPreference = tierPreferences.reduce((sum, p) => sum + p.prefAmount, 0);

      this.log('preference', tier, `Processing tier ${tier} liquidation preferences`, {
        tierEntries: tierEntries.length,
        tierTotalPreference,
        remainingProceeds,
      }, {});

      if (remainingProceeds >= tierTotalPreference) {
        // Full preference payment
        tierPreferences.forEach(({ entry, prefAmount }) => {
          const key = `${entry.partyId}_${entry.shareClass}`;
          const allocation = allocations.get(key)!;
          allocation.preferencePaid = this.round(prefAmount);
        });
        remainingProceeds -= tierTotalPreference;

        this.log('preference', tier, `Full preference paid for tier ${tier}`, {
          tierTotalPreference,
        }, {
          remainingProceeds,
        });
      } else {
        // Pro-rata within tier
        tierPreferences.forEach(({ entry, prefAmount }) => {
          const key = `${entry.partyId}_${entry.shareClass}`;
          const allocation = allocations.get(key)!;
          const proRataShare = tierTotalPreference > 0 ? prefAmount / tierTotalPreference : 0;
          allocation.preferencePaid = this.round(remainingProceeds * proRataShare);
        });

        this.log('preference', tier, `Pro-rata preference for tier ${tier} (insufficient proceeds)`, {
          tierTotalPreference,
          availableProceeds: remainingProceeds,
        }, {
          remainingProceeds: 0,
        });

        remainingProceeds = 0;
      }
    }

    // Step 2: Participation (for participating preferred)
    if (remainingProceeds > 0) {
      const participatingEntries = sortedEntries.filter(e => e.isParticipating);
      
      if (participatingEntries.length > 0) {
        const totalParticipatingOwnership = participatingEntries.reduce(
          (sum, e) => sum + (e.ownershipPercentage || 0), 0
        );

        this.log('participation', 0, 'Processing participation rights', {
          participatingEntries: participatingEntries.length,
          totalParticipatingOwnership,
          remainingProceeds,
        }, {});

        if (totalParticipatingOwnership > 0) {
          let totalParticipationPaid = 0;

          participatingEntries.forEach(entry => {
            const key = `${entry.partyId}_${entry.shareClass}`;
            const allocation = allocations.get(key)!;
            
            // Calculate pro-rata participation
            let participationAmount = (entry.ownershipPercentage / 100) * remainingProceeds;
            
            // Apply participation cap if set
            if (entry.participationCap !== null && entry.participationCap > 0) {
              const maxParticipation = entry.participationCap - allocation.preferencePaid;
              if (participationAmount > maxParticipation) {
                participationAmount = Math.max(0, maxParticipation);
              }
            }
            
            allocation.participationPaid = this.round(participationAmount);
            totalParticipationPaid += allocation.participationPaid;
          });

          remainingProceeds -= totalParticipationPaid;

          this.log('participation', 0, 'Participation distribution complete', {
            totalParticipationPaid,
          }, {
            remainingProceeds,
          });
        }
      }
    }

    // Step 3: Common Distribution
    if (remainingProceeds > 0) {
      // Calculate total ownership for common distribution
      // Non-participating preferred can choose to convert if pro-rata > preference
      const totalOwnership = sortedEntries.reduce((sum, e) => sum + (e.ownershipPercentage || 0), 0);

      this.log('common', 0, 'Processing common distribution', {
        remainingProceeds,
        totalOwnership,
      }, {});

      if (totalOwnership > 0) {
        sortedEntries.forEach(entry => {
          const key = `${entry.partyId}_${entry.shareClass}`;
          const allocation = allocations.get(key)!;
          
          const proRataAmount = (entry.ownershipPercentage / totalOwnership) * remainingProceeds;
          
          // For non-participating preferred, they get MAX(preference, pro_rata) not both
          if (!entry.isParticipating && allocation.preferencePaid > 0) {
            // Check if converting to common would be better
            const totalIfConvert = proRataAmount;
            const totalIfKeepPreference = allocation.preferencePaid;
            
            if (totalIfConvert > totalIfKeepPreference) {
              // Convert: give back preference, take pro-rata instead
              allocation.commonPaid = this.round(proRataAmount);
              allocation.preferencePaid = 0;
            }
            // Otherwise, keep preference and get nothing from common
          } else {
            // Common shareholders or participating preferred get their pro-rata share
            allocation.commonPaid = this.round(proRataAmount);
          }
        });

        // Recalculate remaining
        const totalCommon = Array.from(allocations.values()).reduce(
          (sum, a) => sum + a.commonPaid, 0
        );
        remainingProceeds -= totalCommon;

        this.log('common', 0, 'Common distribution complete', {
          totalCommon,
        }, {
          remainingProceeds,
        });
      }
    }

    // Step 4: Calculate totals and percentages
    const finalAllocations: WaterfallAllocation[] = Array.from(allocations.values()).map(a => {
      const totalPayout = a.preferencePaid + a.participationPaid + a.commonPaid;
      return {
        ...a,
        totalPayout: this.round(totalPayout),
        payoutPercentage: totalProceeds > 0 ? this.round((totalPayout / totalProceeds) * 100, 4) : 0,
      };
    });

    const totalDistributed = finalAllocations.reduce((sum, a) => sum + a.totalPayout, 0);

    // Step 5: Validation
    const validation = this.validate(finalAllocations, totalProceeds, totalDistributed, entries);

    // Build result
    const result: WaterfallResult = {
      allocations: finalAllocations,
      metadata: {
        totalProceeds,
        totalDistributed: this.round(totalDistributed),
        remainder: this.round(Math.abs(remainingProceeds) < 0.01 ? 0 : remainingProceeds),
        pricePerShare: this.round(effectivePricePerShare, 4),
        calculationTimestamp: new Date().toISOString(),
        tiersProcessed: seniorityTiers.length,
        totalShares,
        effectiveMultiple: totalShares > 0 ? this.round(totalProceeds / totalShares, 4) : 0,
      },
      auditTrail: this.config.enableAuditTrail ? this.auditTrail : [],
      validation,
    };

    return result;
  }

  /**
   * Validate waterfall calculation
   */
  private validate(
    allocations: WaterfallAllocation[],
    totalProceeds: number,
    totalDistributed: number,
    entries: CapTableEntry[]
  ): WaterfallValidation {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Check total ownership
    const totalOwnership = entries.reduce((sum, e) => sum + (e.ownershipPercentage || 0), 0);
    if (this.config.validateOwnership && Math.abs(totalOwnership - 100) > this.config.tolerancePercentage * 100) {
      warnings.push(`Total ownership (${totalOwnership.toFixed(2)}%) does not equal 100%`);
    }

    // Check distribution matches proceeds
    const distributionDiff = Math.abs(totalDistributed - totalProceeds);
    const distributionMatchesProceeds = distributionDiff <= totalProceeds * this.config.tolerancePercentage;
    
    if (!distributionMatchesProceeds) {
      errors.push(`Distribution ($${totalDistributed.toFixed(2)}) does not match proceeds ($${totalProceeds.toFixed(2)})`);
    }

    // Check all parties receive non-negative amounts
    const negativePayouts = allocations.filter(a => a.totalPayout < 0);
    const allPartiesReceiveNonNegative = negativePayouts.length === 0;
    
    if (!allPartiesReceiveNonNegative) {
      errors.push(`${negativePayouts.length} parties have negative payouts`);
    }

    // Check for zero payouts (warning only)
    const zeroPayouts = allocations.filter(a => a.totalPayout === 0);
    if (zeroPayouts.length > 0) {
      warnings.push(`${zeroPayouts.length} parties received zero payout`);
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      checksums: {
        totalOwnership,
        totalDistributed,
        distributionMatchesProceeds,
        allPartiesReceiveNonNegative,
      },
    };
  }

  /**
   * Create error result
   */
  private createErrorResult(message: string): WaterfallResult {
    return {
      allocations: [],
      metadata: {
        totalProceeds: 0,
        totalDistributed: 0,
        remainder: 0,
        pricePerShare: 0,
        calculationTimestamp: new Date().toISOString(),
        tiersProcessed: 0,
        totalShares: 0,
        effectiveMultiple: 0,
      },
      auditTrail: [],
      validation: {
        isValid: false,
        errors: [message],
        warnings: [],
        checksums: {
          totalOwnership: 0,
          totalDistributed: 0,
          distributionMatchesProceeds: false,
          allPartiesReceiveNonNegative: true,
        },
      },
    };
  }

  /**
   * Round to specified precision
   */
  private round(value: number, precision?: number): number {
    const p = precision ?? this.config.roundingPrecision;
    const factor = Math.pow(10, p);
    return Math.round(value * factor) / factor;
  }

  /**
   * Add audit log entry
   */
  private log(
    step: string,
    tier: number,
    description: string,
    input: Record<string, number>,
    output: Record<string, number>
  ): void {
    if (this.config.enableAuditTrail) {
      this.auditTrail.push({
        step,
        tier,
        description,
        input,
        output,
        timestamp: new Date().toISOString(),
      });
    }
  }
}

// ============================================================================
// CONVENIENCE FUNCTION
// ============================================================================

/**
 * Calculate waterfall distribution (convenience function)
 */
export function calculateWaterfall(
  entries: CapTableEntry[],
  totalProceeds: number,
  pricePerShare?: number,
  config?: Partial<WaterfallConfig>
): WaterfallResult {
  const calculator = new WaterfallCalculator(config);
  return calculator.calculate(entries, totalProceeds, pricePerShare);
}

// ============================================================================
// EXPORTS
// ============================================================================

export default WaterfallCalculator;
