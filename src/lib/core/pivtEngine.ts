/**
 * PIVT Core Engine
 * Unified integration of document ingestion, cap table parsing, and waterfall calculations
 * 
 * This is the main entry point for PE and Law Firm pilots
 * 
 * Features:
 * - Single unified API for all core operations
 * - Real-time cap table integration
 * - On-the-fly waterfall calculations
 * - Complete audit trail
 * - Enterprise-grade error handling
 * - Performance optimized for speed (Musk Speed Obsession)
 */

import { 
  EnterpriseIngestionEngine, 
  type IngestionResult,
  type DocumentCategory 
} from '../document-ingestion/enterpriseIngestionEngine';

import { 
  CapTableEngine, 
  type CapTable, 
  type ParsedCapTableResult,
  type LiquidationAnalysis,
  type ProRataCalculation,
  type Stakeholder,
  type ShareClass
} from '../cap-table/capTableEngine';

import { 
  EnterpriseWaterfallEngine, 
  type WaterfallDefinition, 
  type WaterfallExecutionResult,
  type WaterfallParticipant,
  type WaterfallTier
} from '../waterfall/enterpriseWaterfallEngine';

// ============================================================================
// TYPES
// ============================================================================

export interface PIVTDeal {
  id: string;
  name: string;
  status: 'draft' | 'active' | 'closing' | 'closed' | 'archived';
  createdAt: Date;
  updatedAt: Date;
  
  // Documents
  documents: PIVTDocument[];
  
  // Cap Table
  capTable?: CapTable;
  
  // Waterfall
  waterfallDefinition?: WaterfallDefinition;
  waterfallResults?: WaterfallExecutionResult[];
  
  // Deal terms
  purchasePrice?: number;
  closingDate?: Date;
  escrowAmount?: number;
  escrowReleaseDate?: Date;
  
  // Participants
  buyers: PIVTParty[];
  sellers: PIVTParty[];
  
  // Audit
  auditLog: PIVTAuditEntry[];
}

export interface PIVTDocument {
  id: string;
  name: string;
  type: DocumentCategory | 'unknown';
  uploadedAt: Date;
  processedAt?: Date;
  status: 'pending' | 'processing' | 'processed' | 'error';
  ingestionResult?: IngestionResult;
  confidence: number;
  errors: string[];
}

export interface PIVTParty {
  id: string;
  name: string;
  type: 'individual' | 'entity' | 'trust';
  role: 'buyer' | 'seller' | 'advisor' | 'counsel';
  email?: string;
  phone?: string;
  address?: string;
  taxId?: string;
  wireInstructions?: {
    bankName: string;
    accountNumber: string;
    routingNumber: string;
    swiftCode?: string;
    verified: boolean;
    verifiedAt?: Date;
  };
  kycStatus: 'pending' | 'in_progress' | 'verified' | 'failed';
  kycVerifiedAt?: Date;
}

export interface PIVTAuditEntry {
  timestamp: Date;
  action: string;
  userId?: string;
  details: Record<string, any>;
  ipAddress?: string;
}

export interface PIVTProcessingResult {
  success: boolean;
  deal: PIVTDeal;
  processingTime: number;
  warnings: string[];
  errors: string[];
}

export interface PIVTWaterfallScenario {
  name: string;
  exitValue: number;
  result: WaterfallExecutionResult;
  liquidationAnalysis?: LiquidationAnalysis;
}

export interface PIVTAnalytics {
  dealId: string;
  generatedAt: Date;
  
  // Cap Table Analytics
  capTableMetrics?: {
    totalStakeholders: number;
    totalShareClasses: number;
    totalOutstandingShares: number;
    largestStakeholder: {
      name: string;
      ownershipPercentage: number;
    };
    ownershipConcentration: number; // HHI index
  };
  
  // Waterfall Analytics
  waterfallMetrics?: {
    totalDistributable: number;
    lpShare: number;
    gpShare: number;
    carriedInterest: number;
    fundIRR: number;
    fundMOIC: number;
  };
  
  // Scenario Analysis
  scenarios?: PIVTWaterfallScenario[];
  
  // Breakeven Analysis
  breakevenAnalysis?: {
    lpBreakevenExitValue: number;
    gpCarryBreakevenExitValue: number;
    preferredReturnBreakevenExitValue: number;
  };
}

// ============================================================================
// PIVT ENGINE CLASS
// ============================================================================

export class PIVTEngine {
  private ingestionEngine: EnterpriseIngestionEngine;
  private capTableEngine: CapTableEngine;
  private waterfallEngine: EnterpriseWaterfallEngine;
  
  private deals: Map<string, PIVTDeal> = new Map();

  constructor() {
    this.ingestionEngine = new EnterpriseIngestionEngine();
    this.capTableEngine = new CapTableEngine();
    this.waterfallEngine = new EnterpriseWaterfallEngine();
  }

  // ==========================================================================
  // DEAL MANAGEMENT
  // ==========================================================================

  /**
   * Create a new deal
   */
  createDeal(name: string): PIVTDeal {
    const deal: PIVTDeal = {
      id: this.generateId(),
      name,
      status: 'draft',
      createdAt: new Date(),
      updatedAt: new Date(),
      documents: [],
      buyers: [],
      sellers: [],
      auditLog: [{
        timestamp: new Date(),
        action: 'deal_created',
        details: { name },
      }],
    };

    this.deals.set(deal.id, deal);
    return deal;
  }

  /**
   * Get a deal by ID
   */
  getDeal(dealId: string): PIVTDeal | undefined {
    return this.deals.get(dealId);
  }

  /**
   * Update deal status
   */
  updateDealStatus(dealId: string, status: PIVTDeal['status']): PIVTDeal | undefined {
    const deal = this.deals.get(dealId);
    if (!deal) return undefined;

    deal.status = status;
    deal.updatedAt = new Date();
    deal.auditLog.push({
      timestamp: new Date(),
      action: 'status_changed',
      details: { newStatus: status },
    });

    return deal;
  }

  // ==========================================================================
  // DOCUMENT INGESTION
  // ==========================================================================

  /**
   * Process a document and add to deal
   */
  async processDocument(
    dealId: string,
    file: File
  ): Promise<PIVTDocument> {
    const deal = this.deals.get(dealId);
    if (!deal) {
      throw new Error(`Deal ${dealId} not found`);
    }

    const doc: PIVTDocument = {
      id: this.generateId(),
      name: file.name,
      type: 'unknown',
      uploadedAt: new Date(),
      status: 'processing',
      confidence: 0,
      errors: [],
    };

    deal.documents.push(doc);

    try {
      const result = await this.ingestionEngine.ingestExcel(file);
      
      doc.processedAt = new Date();
      doc.status = result.success ? 'processed' : 'error';
      doc.ingestionResult = result;
      doc.type = result.metadata.category;
      doc.confidence = result.quality.overallScore;
      doc.errors = result.errors.map(e => e.message);

      // Auto-update cap table if cap table document
      if (result.metadata.category === 'cap_table' && result.success) {
        await this.updateCapTableFromDocument(dealId, result);
      }

      deal.auditLog.push({
        timestamp: new Date(),
        action: 'document_processed',
        details: {
          documentId: doc.id,
          documentName: doc.name,
          category: doc.type,
          confidence: doc.confidence,
        },
      });

    } catch (error) {
      doc.status = 'error';
      doc.errors.push(error instanceof Error ? error.message : 'Unknown error');
    }

    deal.updatedAt = new Date();
    return doc;
  }

  /**
   * Update cap table from ingested document
   */
  private async updateCapTableFromDocument(
    dealId: string,
    ingestionResult: IngestionResult
  ): Promise<void> {
    const deal = this.deals.get(dealId);
    if (!deal) return;

    // Convert ingestion result to cap table format
    // This would involve mapping the extracted data to stakeholders
    // For now, we'll create a basic cap table structure

    // Helper to get field value from entity
    const getFieldValue = (entity: any, fieldName: string): any => {
      return entity.fields?.[fieldName]?.normalizedValue ?? entity.fields?.[fieldName]?.value ?? null;
    };

    const stakeholders: Stakeholder[] = ingestionResult.entities
      .filter(entity => entity.type === 'stakeholder')
      .map((entity, index) => ({
        id: `stakeholder_${index}`,
        name: getFieldValue(entity, 'stakeholder_name') || `Stakeholder ${index + 1}`,
        type: 'investor' as const,
        holdings: [{
          id: `holding_${index}`,
          shareClassId: 'common',
          shareClassName: getFieldValue(entity, 'share_class') || 'Common',
          shares: parseFloat(getFieldValue(entity, 'shares')) || 0,
          vestedShares: parseFloat(getFieldValue(entity, 'vested_shares')) || parseFloat(getFieldValue(entity, 'shares')) || 0,
          unvestedShares: parseFloat(getFieldValue(entity, 'unvested_shares')) || 0,
          costBasis: parseFloat(getFieldValue(entity, 'cost_basis')) || 0,
          fairMarketValue: 0,
          transferRestrictions: false,
        }],
        totalShares: parseFloat(getFieldValue(entity, 'shares')) || 0,
        totalVestedShares: parseFloat(getFieldValue(entity, 'vested_shares')) || parseFloat(getFieldValue(entity, 'shares')) || 0,
        ownershipPercentage: parseFloat(getFieldValue(entity, 'ownership_percentage')) || 0,
        fullyDilutedPercentage: parseFloat(getFieldValue(entity, 'fully_diluted_percentage')) || parseFloat(getFieldValue(entity, 'ownership_percentage')) || 0,
        votingPercentage: parseFloat(getFieldValue(entity, 'ownership_percentage')) || 0,
        liquidationProceeds: 0,
        isAccreditedInvestor: true,
        kycVerified: false,
        email: getFieldValue(entity, 'email'),
      }));

    // Calculate totals
    const totalShares = stakeholders.reduce((sum, s) => sum + s.totalShares, 0);

    // Recalculate ownership percentages
    for (const stakeholder of stakeholders) {
      stakeholder.ownershipPercentage = totalShares > 0 
        ? (stakeholder.totalShares / totalShares) * 100 
        : 0;
      stakeholder.fullyDilutedPercentage = stakeholder.ownershipPercentage;
      stakeholder.votingPercentage = stakeholder.ownershipPercentage;
    }

    deal.capTable = {
      id: this.generateId(),
      companyName: deal.name,
      asOfDate: new Date(),
      shareClasses: [{
        id: 'common',
        name: 'Common',
        type: 'common',
        authorizedShares: totalShares * 1.5,
        issuedShares: totalShares,
        outstandingShares: totalShares,
        parValue: 0.0001,
        liquidationPreference: 0,
        liquidationParticipating: false,
        dividendCumulative: false,
        conversionRatio: 1,
        antidilutionProtection: 'none',
        votingRights: 1,
        seniorityRank: 100,
        originalIssuePrice: 0,
        conversionPrice: 0,
        isConvertible: false,
      }],
      stakeholders,
      totalAuthorizedShares: totalShares * 1.5,
      totalIssuedShares: totalShares,
      totalOutstandingShares: totalShares,
      totalFullyDilutedShares: totalShares,
      optionPoolAuthorized: 0,
      optionPoolIssued: 0,
      optionPoolAvailable: 0,
      version: 1,
      createdAt: new Date(),
      updatedAt: new Date(),
      source: 'document_ingestion',
      auditTrail: [{
        timestamp: new Date(),
        action: 'cap_table_created_from_document',
        details: { stakeholderCount: stakeholders.length },
      }],
    };
  }

  // ==========================================================================
  // CAP TABLE OPERATIONS
  // ==========================================================================

  /**
   * Parse cap table from Excel file
   */
  async parseCapTable(dealId: string, file: File): Promise<ParsedCapTableResult> {
    const deal = this.deals.get(dealId);
    if (!deal) {
      throw new Error(`Deal ${dealId} not found`);
    }

    const result = await this.capTableEngine.parseFromExcel(file);

    if (result.success && result.capTable) {
      deal.capTable = result.capTable;
      deal.updatedAt = new Date();
      deal.auditLog.push({
        timestamp: new Date(),
        action: 'cap_table_parsed',
        details: {
          stakeholderCount: result.capTable.stakeholders.length,
          shareClassCount: result.capTable.shareClasses.length,
          confidence: result.confidence,
        },
      });
    }

    return result;
  }

  /**
   * Validate cap table
   */
  validateCapTable(dealId: string): ReturnType<CapTableEngine['validateCapTable']> | undefined {
    const deal = this.deals.get(dealId);
    if (!deal?.capTable) return undefined;

    return this.capTableEngine.validateCapTable(deal.capTable);
  }

  /**
   * Calculate liquidation analysis
   */
  calculateLiquidation(dealId: string, exitValue: number): LiquidationAnalysis | undefined {
    const deal = this.deals.get(dealId);
    if (!deal?.capTable) return undefined;

    return this.capTableEngine.calculateLiquidation(deal.capTable, exitValue);
  }

  /**
   * Calculate pro-rata allocation
   */
  calculateProRata(
    dealId: string,
    totalAmount: number,
    options?: {
      basis?: 'outstanding' | 'fully_diluted' | 'custom';
      excludeClasses?: string[];
      includeUnvested?: boolean;
    }
  ): ProRataCalculation | undefined {
    const deal = this.deals.get(dealId);
    if (!deal?.capTable) return undefined;

    return this.capTableEngine.calculateProRata(deal.capTable, totalAmount, options);
  }

  // ==========================================================================
  // WATERFALL OPERATIONS
  // ==========================================================================

  /**
   * Create waterfall definition from cap table
   */
  createWaterfallFromCapTable(
    dealId: string,
    options: {
      model?: 'american' | 'european';
      preferredReturnRate?: number;
      carryPercentage?: number;
      managementFeeRate?: number;
    } = {}
  ): WaterfallDefinition | undefined {
    const deal = this.deals.get(dealId);
    if (!deal?.capTable) return undefined;

    const {
      model = 'european',
      preferredReturnRate = 0.08,
      carryPercentage = 0.20,
      managementFeeRate = 0.02,
    } = options;

    // Convert cap table stakeholders to waterfall participants
    const participants: WaterfallParticipant[] = deal.capTable.stakeholders.map(stakeholder => ({
      id: stakeholder.id,
      name: stakeholder.name,
      type: stakeholder.type === 'founder' || stakeholder.type === 'employee' ? 'gp' : 'lp',
      commitmentAmount: stakeholder.totalShares * (deal.capTable?.lastPricePerShare || 1),
      contributedCapital: stakeholder.totalShares * (deal.capTable?.lastPricePerShare || 1),
      distributedCapital: 0,
      unfundedCommitment: 0,
      ownershipPercentage: stakeholder.ownershipPercentage,
      cashFlows: [],
      taxWithholdingRate: 0,
      isExemptFromWithholding: true,
    }));

    // Create standard waterfall tiers
    const tiers: WaterfallTier[] = [
      {
        id: 'tier_1',
        type: 'return_of_capital',
        priority: 1,
        name: 'Return of Capital',
        targetMultiple: 1.0,
        lpAllocationPercentage: 100,
        gpAllocationPercentage: 0,
      },
      {
        id: 'tier_2',
        type: 'preferred_return',
        priority: 2,
        name: `${(preferredReturnRate * 100).toFixed(0)}% Preferred Return`,
        hurdleRate: preferredReturnRate,
        hurdleCalculationMethod: 'irr',
        isCompounding: true,
        lpAllocationPercentage: 100,
        gpAllocationPercentage: 0,
      },
      {
        id: 'tier_3',
        type: 'gp_catchup',
        priority: 3,
        name: 'GP Catch-up',
        catchupPercentage: 1.0,
        catchupTarget: carryPercentage,
        lpAllocationPercentage: 0,
        gpAllocationPercentage: 100,
      },
      {
        id: 'tier_4',
        type: 'carried_interest',
        priority: 4,
        name: `${((1 - carryPercentage) * 100).toFixed(0)}/${(carryPercentage * 100).toFixed(0)} Split`,
        lpAllocationPercentage: (1 - carryPercentage) * 100,
        gpAllocationPercentage: carryPercentage * 100,
      },
    ];

    const totalContributions = participants.reduce((sum, p) => sum + p.contributedCapital, 0);

    const definition: WaterfallDefinition = {
      id: this.generateId(),
      name: `${deal.name} Waterfall`,
      model,
      tiers,
      participants,
      totalCommitment: totalContributions,
      totalContributions,
      totalDistributions: 0,
      fundInceptionDate: deal.createdAt,
      managementFeeRate,
      managementFeeBasis: 'commitment',
      organizationalExpenses: 0,
      clawbackEnabled: model === 'american',
      clawbackEscrowPercentage: 0.15,
      defaultWithholdingRate: 0,
      version: 1,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    deal.waterfallDefinition = definition;
    deal.updatedAt = new Date();
    deal.auditLog.push({
      timestamp: new Date(),
      action: 'waterfall_created',
      details: {
        model,
        participantCount: participants.length,
        tierCount: tiers.length,
      },
    });

    return definition;
  }

  /**
   * Execute waterfall calculation
   */
  executeWaterfall(
    dealId: string,
    distributionAmount: number,
    asOfDate?: Date
  ): WaterfallExecutionResult | undefined {
    const deal = this.deals.get(dealId);
    if (!deal?.waterfallDefinition) return undefined;

    const result = this.waterfallEngine.execute(
      deal.waterfallDefinition,
      distributionAmount,
      asOfDate
    );

    // Store result
    if (!deal.waterfallResults) {
      deal.waterfallResults = [];
    }
    deal.waterfallResults.push(result);

    deal.updatedAt = new Date();
    deal.auditLog.push({
      timestamp: new Date(),
      action: 'waterfall_executed',
      details: {
        distributionAmount,
        totalToLPs: result.summary.totalToLPs,
        totalToGP: result.summary.totalToGP,
        fundIRR: result.summary.fundIRR,
      },
    });

    return result;
  }

  /**
   * Run scenario analysis
   */
  runScenarioAnalysis(
    dealId: string,
    exitValues: number[]
  ): PIVTWaterfallScenario[] {
    const deal = this.deals.get(dealId);
    if (!deal?.waterfallDefinition) return [];

    const scenarios: PIVTWaterfallScenario[] = [];

    for (const exitValue of exitValues) {
      const result = this.waterfallEngine.execute(
        deal.waterfallDefinition,
        exitValue
      );

      let liquidationAnalysis: LiquidationAnalysis | undefined;
      if (deal.capTable) {
        liquidationAnalysis = this.capTableEngine.calculateLiquidation(
          deal.capTable,
          exitValue
        );
      }

      scenarios.push({
        name: `Exit @ ${this.formatCurrency(exitValue)}`,
        exitValue,
        result,
        liquidationAnalysis,
      });
    }

    deal.auditLog.push({
      timestamp: new Date(),
      action: 'scenario_analysis_run',
      details: {
        scenarioCount: scenarios.length,
        exitValues,
      },
    });

    return scenarios;
  }

  // ==========================================================================
  // ANALYTICS
  // ==========================================================================

  /**
   * Generate comprehensive analytics for a deal
   */
  generateAnalytics(dealId: string): PIVTAnalytics | undefined {
    const deal = this.deals.get(dealId);
    if (!deal) return undefined;

    const analytics: PIVTAnalytics = {
      dealId,
      generatedAt: new Date(),
    };

    // Cap Table Metrics
    if (deal.capTable) {
      const stakeholders = deal.capTable.stakeholders;
      const sortedByOwnership = [...stakeholders].sort(
        (a, b) => b.ownershipPercentage - a.ownershipPercentage
      );

      // Calculate HHI (Herfindahl-Hirschman Index) for concentration
      const hhi = stakeholders.reduce(
        (sum, s) => sum + Math.pow(s.ownershipPercentage, 2),
        0
      );

      analytics.capTableMetrics = {
        totalStakeholders: stakeholders.length,
        totalShareClasses: deal.capTable.shareClasses.length,
        totalOutstandingShares: deal.capTable.totalOutstandingShares,
        largestStakeholder: {
          name: sortedByOwnership[0]?.name || 'N/A',
          ownershipPercentage: sortedByOwnership[0]?.ownershipPercentage || 0,
        },
        ownershipConcentration: hhi,
      };
    }

    // Waterfall Metrics
    if (deal.waterfallResults && deal.waterfallResults.length > 0) {
      const latestResult = deal.waterfallResults[deal.waterfallResults.length - 1];
      analytics.waterfallMetrics = {
        totalDistributable: latestResult.totalDistributable,
        lpShare: latestResult.summary.totalToLPs,
        gpShare: latestResult.summary.totalToGP,
        carriedInterest: latestResult.summary.totalCarriedInterest,
        fundIRR: latestResult.summary.fundIRR,
        fundMOIC: latestResult.summary.fundMOIC,
      };
    }

    // Run scenario analysis if waterfall is defined
    if (deal.waterfallDefinition) {
      const baseValue = deal.purchasePrice || 100000000;
      const exitValues = [
        baseValue * 0.5,
        baseValue * 0.75,
        baseValue,
        baseValue * 1.5,
        baseValue * 2,
        baseValue * 3,
      ];

      analytics.scenarios = this.runScenarioAnalysis(dealId, exitValues);

      // Calculate breakeven points
      analytics.breakevenAnalysis = this.calculateBreakevenPoints(deal);
    }

    return analytics;
  }

  /**
   * Calculate breakeven points
   */
  private calculateBreakevenPoints(deal: PIVTDeal): PIVTAnalytics['breakevenAnalysis'] {
    if (!deal.waterfallDefinition) return undefined;

    const totalContributions = deal.waterfallDefinition.totalContributions;
    const preferredTier = deal.waterfallDefinition.tiers.find(
      t => t.type === 'preferred_return'
    );
    const preferredRate = preferredTier?.hurdleRate || 0.08;

    // LP breakeven = return of capital
    const lpBreakevenExitValue = totalContributions;

    // GP carry breakeven = after preferred return is satisfied
    const yearsHeld = 3; // Assume 3 years for estimation
    const gpCarryBreakevenExitValue = totalContributions * Math.pow(1 + preferredRate, yearsHeld);

    // Preferred return breakeven
    const preferredReturnBreakevenExitValue = gpCarryBreakevenExitValue;

    return {
      lpBreakevenExitValue,
      gpCarryBreakevenExitValue,
      preferredReturnBreakevenExitValue,
    };
  }

  // ==========================================================================
  // EXPORT FUNCTIONS
  // ==========================================================================

  /**
   * Export cap table to CSV
   */
  exportCapTableToCSV(dealId: string): string | undefined {
    const deal = this.deals.get(dealId);
    if (!deal?.capTable) return undefined;

    return this.capTableEngine.exportToCSV(deal.capTable);
  }

  /**
   * Export cap table to JSON
   */
  exportCapTableToJSON(dealId: string): string | undefined {
    const deal = this.deals.get(dealId);
    if (!deal?.capTable) return undefined;

    return this.capTableEngine.exportToJSON(deal.capTable);
  }

  /**
   * Export waterfall result to JSON
   */
  exportWaterfallToJSON(dealId: string): string | undefined {
    const deal = this.deals.get(dealId);
    if (!deal?.waterfallResults || deal.waterfallResults.length === 0) return undefined;

    const latestResult = deal.waterfallResults[deal.waterfallResults.length - 1];
    return JSON.stringify(latestResult, null, 2);
  }

  /**
   * Export deal summary
   */
  exportDealSummary(dealId: string): string | undefined {
    const deal = this.deals.get(dealId);
    if (!deal) return undefined;

    const analytics = this.generateAnalytics(dealId);

    const summary = {
      deal: {
        id: deal.id,
        name: deal.name,
        status: deal.status,
        createdAt: deal.createdAt,
        updatedAt: deal.updatedAt,
        documentCount: deal.documents.length,
        buyerCount: deal.buyers.length,
        sellerCount: deal.sellers.length,
      },
      capTable: analytics?.capTableMetrics,
      waterfall: analytics?.waterfallMetrics,
      scenarios: analytics?.scenarios?.map(s => ({
        name: s.name,
        exitValue: s.exitValue,
        lpShare: s.result.summary.totalToLPs,
        gpShare: s.result.summary.totalToGP,
        fundIRR: s.result.summary.fundIRR,
      })),
      breakeven: analytics?.breakevenAnalysis,
    };

    return JSON.stringify(summary, null, 2);
  }

  // ==========================================================================
  // UTILITY FUNCTIONS
  // ==========================================================================

  private generateId(): string {
    return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  }
}

// ============================================================================
// EXPORTS
// ============================================================================

export const createPIVTEngine = () => new PIVTEngine();
export default PIVTEngine;
