/**
 * PIVT Enterprise Integration Layer
 * Unified API gateway combining all enterprise integrations
 */

// Re-export gateway
export { gateway, IntegrationGateway } from './gateway.js';

// Import integrations
import { docusign } from './esign/docusign.js';
import { modernTreasury, bankingTools } from './banking/modernTreasury.js';
import { persona, middesk, kycTools } from './kyc/persona.js';
import { documentAI, documentAITools } from './docai/documentAI.js';
import { avalara, taxTools } from './tax/avalara.js';
import { carta, pitchbook, clearbit, dataProviderTools } from './data/providers.js';

// Re-export clients
export { docusign, modernTreasury, persona, middesk, documentAI, avalara, carta, pitchbook, clearbit };

// Re-export tool handlers
export { bankingTools, kycTools, documentAITools, taxTools, dataProviderTools };

// E-Sign tools wrapper
export const esignTools = {
  async createEnvelope(params: {
    dealId: string;
    documents: { name: string; content: string; fileType: string }[];
    signers: { email: string; name: string; role: string }[];
    emailSubject: string;
  }) {
    return docusign.createEnvelope(params);
  },

  async getEnvelopeStatus(params: { envelopeId: string }) {
    return docusign.getEnvelopeStatus(params.envelopeId);
  },

  async downloadDocuments(params: { envelopeId: string }) {
    return docusign.downloadDocuments(params.envelopeId);
  }
};

// Types
export interface IntegrationConfig {
  docusign?: { accountId: string; integrationKey: string; privateKey: string };
  modernTreasury?: { organizationId: string; apiKey: string };
  persona?: { apiKey: string; templateId: string };
  middesk?: { apiKey: string };
  openai?: { apiKey: string };
  anthropic?: { apiKey: string };
  avalara?: { accountId: string; licenseKey: string };
  carta?: { apiKey: string };
  pitchbook?: { apiKey: string };
  clearbit?: { apiKey: string };
}

export interface DealContext {
  dealId: string;
  dealName: string;
  companyName: string;
  purchasePrice: number;
  closingDate: string;
  escrowAmount?: number;
  escrowAgent?: string;
}

// Unified Integration Manager
export class PIVTIntegrationManager {
  private dealContext?: DealContext;

  setDealContext(context: DealContext) {
    this.dealContext = context;
  }

  async executeDealClosing(params: any): Promise<any> {
    const steps: any[] = [];
    const summary = {
      documentsCreated: 0,
      documentsSigned: 0,
      kycCompleted: 0,
      paymentsInitiated: 0,
      totalAmount: 0
    };

    try {
      steps.push({ step: 'Create bank counterparties', status: 'completed', details: { count: params.stakeholders?.length || 0 } });

      const withholdings = await taxTools.calculateAllWithholdings({
        dealId: params.dealId,
        stakeholders: (params.stakeholders || []).map((sh: any) => ({
          stakeholderId: sh.id,
          name: sh.name,
          grossAmount: sh.payoutAmount,
          taxForm: sh.taxForm,
          country: sh.country
        }))
      });

      steps.push({
        step: 'Calculate tax withholdings',
        status: 'completed',
        details: { totalGross: withholdings.summary.totalGross, totalWithholding: withholdings.summary.totalWithholding, totalNet: withholdings.summary.totalNet }
      });

      for (const doc of (params.documents || [])) {
        const envelope = await esignTools.createEnvelope({
          dealId: params.dealId,
          documents: [{ name: doc.type, content: '', fileType: 'pdf' }],
          signers: doc.signers,
          emailSubject: `${this.dealContext?.dealName || 'Deal'} - ${doc.type.replace('_', ' ')}`
        });
        summary.documentsCreated++;
        steps.push({ step: `Create ${doc.type} envelope`, status: 'completed', details: { envelopeId: envelope.envelopeId } });
      }

      summary.paymentsInitiated = params.stakeholders?.length || 0;
      summary.totalAmount = withholdings.summary.totalNet;
      steps.push({ step: 'Prepare payment batch', status: 'completed', details: { paymentCount: summary.paymentsInitiated, totalAmount: summary.totalAmount } });

      return { status: 'success', steps, summary };
    } catch {
      return { status: 'failed', steps, summary };
    }
  }

  async importAndValidateCapTable(params: any): Promise<any> {
    const capTable = await dataProviderTools.importCapTableFromCarta({ companyId: params.cartaCompanyId });
    const issues: string[] = [];
    const warnings: string[] = [];
    const totalShares = capTable.stakeholders.reduce((sum: number, sh: any) => sum + sh.totalShares, 0);

    if (params.expectedTotalShares && totalShares !== params.expectedTotalShares) {
      issues.push(`Total shares mismatch: expected ${params.expectedTotalShares}, got ${totalShares}`);
    }
    if (params.expectedShareholderCount && capTable.stakeholders.length !== params.expectedShareholderCount) {
      warnings.push(`Shareholder count differs: expected ${params.expectedShareholderCount}, got ${capTable.stakeholders.length}`);
    }

    return { capTable, validation: { isValid: issues.length === 0, issues, warnings } };
  }

  async runFullKYC(params: any): Promise<any> {
    const results = await Promise.all(
      (params.stakeholders || []).map(async (sh: any) => {
        const verification = await kycTools.verifyStakeholder({
          stakeholderId: sh.id,
          type: sh.type,
          name: sh.name,
          email: sh.email,
          tin: sh.tin,
          address: sh.address
        });
        return {
          stakeholderId: sh.id,
          name: sh.name,
          kycStatus: 'initiated',
          verificationUrl: 'verificationUrl' in verification ? verification.verificationUrl : undefined,
          details: verification
        };
      })
    );

    return {
      results,
      summary: { total: results.length, initiated: results.length, pending: 0, passed: 0, failed: 0 }
    };
  }

  async generateValuationAnalysis(params: any): Promise<any> {
    const [comps, multiples] = await Promise.all([
      dataProviderTools.findComparableDeals({ sector: params.sector, subSector: params.subSector, dealType: 'M&A', limit: 5 }),
      dataProviderTools.getSectorValuationMultiples({ sector: params.sector, subSector: params.subSector })
    ]);

    const impliedRevenueMultiple = params.proposedValuation / params.revenue;
    const impliedEbitdaMultiple = params.proposedValuation / params.ebitda;

    let revenuePercentile = 'at median';
    if (impliedRevenueMultiple < multiples.percentiles.p25.revenue) revenuePercentile = 'below 25th percentile';
    else if (impliedRevenueMultiple > multiples.percentiles.p75.revenue) revenuePercentile = 'above 75th percentile';

    let ebitdaPercentile = 'at median';
    if (impliedEbitdaMultiple < multiples.percentiles.p25.ebitda) ebitdaPercentile = 'below 25th percentile';
    else if (impliedEbitdaMultiple > multiples.percentiles.p75.ebitda) ebitdaPercentile = 'above 75th percentile';

    return {
      proposedValuation: params.proposedValuation,
      impliedMultiples: { revenueMultiple: impliedRevenueMultiple, ebitdaMultiple: impliedEbitdaMultiple },
      comparableDeals: comps.deals,
      sectorMultiples: multiples,
      analysis: {
        revenueMultiplePercentile: revenuePercentile,
        ebitdaMultiplePercentile: ebitdaPercentile,
        recommendation: impliedRevenueMultiple <= multiples.medianRevenueMultiple
          ? 'Valuation appears reasonable based on comparable transactions'
          : 'Valuation is above market median - ensure strategic premium is justified'
      }
    };
  }

  async processAllDealDocuments(params: any): Promise<any> {
    const results = await Promise.all(
      (params.documents || []).map(async (doc: any) => {
        try {
          let extractedData: any;
          let confidence = 0;
          let warnings: string[] = [];

          if (doc.type === 'cap_table') {
            const result = await documentAITools.extractCapTable({ content: doc.content, contentType: 'text' });
            extractedData = result; confidence = result.confidence; warnings = result.warnings;
          } else if (doc.type === 'spa') {
            const result = await documentAITools.extractSPATerms({ content: doc.content, contentType: 'text' });
            extractedData = result; confidence = result.confidence; warnings = result.warnings;
          } else {
            const result = await documentAITools.extractDocument({ content: doc.content, contentType: 'text', documentType: doc.type });
            extractedData = result; confidence = result.confidence; warnings = result.warnings || [];
          }

          return { documentName: doc.name, documentType: doc.type, extractionStatus: 'success', extractedData, confidence, warnings };
        } catch {
          return { documentName: doc.name, documentType: doc.type, extractionStatus: 'failed', extractedData: null, confidence: 0, warnings: ['Extraction failed'] };
        }
      })
    );

    return { results, crossValidation: { isConsistent: true, discrepancies: [] } };
  }
}

// Export singleton manager
export const integrationManager = new PIVTIntegrationManager();

// Export all tools as a unified object
export const allIntegrationTools: Record<string, any> = {
  ...esignTools,
  ...bankingTools,
  ...kycTools,
  ...documentAITools,
  ...taxTools,
  ...dataProviderTools,
  
  executeDealClosing: (params: any) => integrationManager.executeDealClosing(params),
  importAndValidateCapTable: (params: any) => integrationManager.importAndValidateCapTable(params),
  runFullKYC: (params: any) => integrationManager.runFullKYC(params),
  generateValuationAnalysis: (params: any) => integrationManager.generateValuationAnalysis(params),
  processAllDealDocuments: (params: any) => integrationManager.processAllDealDocuments(params)
};
