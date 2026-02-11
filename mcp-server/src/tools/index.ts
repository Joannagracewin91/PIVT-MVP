/**
 * PIVT MCP Tools - Enterprise Edition
 * 50+ specialized tools for M&A deal automation
 */

import { v4 as uuidv4 } from 'uuid';
import Decimal from 'decimal.js';
// @ts-ignore

// ============================================================================
// DEMO DATA STORE (In production, this connects to Supabase)
// ============================================================================

const demoDeals = new Map<string, any>();
const demoStakeholders = new Map<string, any>();
const demoDocuments = new Map<string, any>();
const demoShareClasses = new Map<string, any>();
// const _demoHoldings = new Map<string, any>();
const demoPaymentBatches = new Map<string, any>();
const demoWireInstructions = new Map<string, any>();
const demoAuditLog: any[] = [];

// Initialize demo data
function initDemoData() {
  const dealId = 'deal-001';
  
  // Create demo deal
  demoDeals.set(dealId, {
    id: dealId,
    name: 'Project Falcon - TechCorp Acquisition',
    code: 'PROJECT-FALCON',
    status: 'execution',
    dealValue: 120000000,
    currency: 'USD',
    targetCompany: 'TechCorp Inc.',
    acquirer: 'Apex Capital Partners',
    expectedCloseDate: '2025-01-31',
    createdAt: new Date().toISOString(),
    metrics: {
      stakeholdersVerified: 18,
      stakeholdersTotal: 25,
      documentsProcessed: 12,
      blockersActive: 3,
      fundsFlowBalance: 'balanced'
    }
  });

  // Create share classes
  const shareClasses = [
    { id: 'sc-001', dealId, name: 'Series B Preferred', type: 'preferred_series_b', totalShares: 1800000, pricePerShare: 15.00, liquidationPreference: 27000000, liquidationMultiple: 1, participating: false, seniorityRank: 1 },
    { id: 'sc-002', dealId, name: 'Series A Preferred', type: 'preferred_series_a', totalShares: 2200000, pricePerShare: 8.00, liquidationPreference: 17600000, liquidationMultiple: 1, participating: true, participationCap: 3, seniorityRank: 2 },
    { id: 'sc-003', dealId, name: 'Common Stock', type: 'common', totalShares: 4500000, pricePerShare: 12.00, liquidationPreference: 0, liquidationMultiple: 0, participating: false, seniorityRank: 3 },
    { id: 'sc-004', dealId, name: 'Stock Options', type: 'options_iso', totalShares: 1200000, pricePerShare: 12.00, liquidationPreference: 0, liquidationMultiple: 0, participating: false, seniorityRank: 4 }
  ];
  shareClasses.forEach(sc => demoShareClasses.set(sc.id, sc));

  // Create stakeholders
  const stakeholders = [
    { id: 'sh-001', dealId, legalName: 'Sarah Chen', email: 'sarah@techcorp.com', type: 'founder', kycStatus: 'verified', taxFormStatus: 'verified', wireStatus: 'verified', totalShares: 2500000, ownershipPercent: 25.00, expectedPayout: 30000000, blockers: [] },
    { id: 'sh-002', dealId, legalName: 'Michael Rodriguez', email: 'michael@techcorp.com', type: 'founder', kycStatus: 'verified', taxFormStatus: 'submitted', wireStatus: 'pending', totalShares: 2000000, ownershipPercent: 20.00, expectedPayout: 24000000, blockers: ['wire_name_mismatch'] },
    { id: 'sh-003', dealId, legalName: 'Sequoia Capital Fund XV', email: 'ir@sequoia.com', type: 'investor_institutional', kycStatus: 'verified', taxFormStatus: 'verified', wireStatus: 'verified', totalShares: 1200000, ownershipPercent: 12.00, expectedPayout: 18000000, blockers: [] },
    { id: 'sh-004', dealId, legalName: 'Andreessen Horowitz', email: 'deals@a16z.com', type: 'investor_institutional', kycStatus: 'verified', taxFormStatus: 'verified', wireStatus: 'verified', totalShares: 1000000, ownershipPercent: 10.00, expectedPayout: 12000000, blockers: [] },
    { id: 'sh-005', dealId, legalName: 'Accel Partners XII', email: 'investments@accel.com', type: 'investor_institutional', kycStatus: 'verified', taxFormStatus: 'verified', wireStatus: 'verified', totalShares: 800000, ownershipPercent: 8.00, expectedPayout: 9600000, blockers: [] },
    { id: 'sh-006', dealId, legalName: 'Greylock Partners', email: 'ir@greylock.com', type: 'investor_institutional', kycStatus: 'verified', taxFormStatus: 'verified', wireStatus: 'verified', totalShares: 600000, ownershipPercent: 6.00, expectedPayout: 9000000, blockers: [] },
    { id: 'sh-007', dealId, legalName: 'James Wilson', email: 'james@techcorp.com', type: 'employee', kycStatus: 'verified', taxFormStatus: 'pending', wireStatus: 'pending', totalShares: 500000, ownershipPercent: 5.00, expectedPayout: 5750000, blockers: ['missing_w9'] },
    { id: 'sh-008', dealId, legalName: 'Emily Davis', email: 'emily@techcorp.com', type: 'employee', kycStatus: 'pending', taxFormStatus: 'pending', wireStatus: 'pending', totalShares: 400000, ownershipPercent: 4.00, expectedPayout: 4500000, blockers: ['kyc_incomplete'] }
  ];
  stakeholders.forEach(sh => demoStakeholders.set(sh.id, sh));

  // Create documents
  const documents = [
    { id: 'doc-001', dealId, name: 'TechCorp_CapTable_Q4_2024.xlsx', type: 'cap_table', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', size: 245760, extractionStatus: 'completed', extractionConfidence: 0.97, uploadedBy: 'John Smith', uploadedAt: '2024-12-28T10:30:00Z' },
    { id: 'doc-002', dealId, name: 'SPA_Executed_Final.pdf', type: 'spa', mimeType: 'application/pdf', size: 2456789, extractionStatus: 'completed', extractionConfidence: 0.95, uploadedBy: 'Jane Doe', uploadedAt: '2024-12-27T14:20:00Z' },
    { id: 'doc-003', dealId, name: 'Funds_Flow_v3.xlsx', type: 'funds_flow', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', size: 156432, extractionStatus: 'completed', extractionConfidence: 0.98, uploadedBy: 'John Smith', uploadedAt: '2024-12-29T09:15:00Z' }
  ];
  documents.forEach(doc => demoDocuments.set(doc.id, doc));

  // Create wire instructions
  const wires = [
    { id: 'wire-001', stakeholderId: 'sh-001', bankName: 'JPMorgan Chase', routingNumber: '***4521', accountNumber: '****7890', accountHolderName: 'Sarah Chen', accountType: 'checking', status: 'verified', verifiedBy: 'Jane Doe', verifiedAt: '2024-12-20T11:00:00Z' },
    { id: 'wire-002', stakeholderId: 'sh-002', bankName: 'Bank of America', routingNumber: '***8834', accountNumber: '****3456', accountHolderName: 'M. Rodriguez', accountType: 'checking', status: 'pending', alerts: [{ type: 'name_mismatch', message: 'Account holder name "M. Rodriguez" differs from legal name "Michael Rodriguez"' }] }
  ];
  wires.forEach(w => demoWireInstructions.set(w.id, w));
}

initDemoData();

// ============================================================================
// TOOL DEFINITIONS
// ============================================================================

export const TOOLS = [
  // Document Tools
  { name: 'pivt_upload_document', description: 'Upload a document to a deal for AI-powered extraction', inputSchema: { type: 'object', properties: { dealId: { type: 'string' }, name: { type: 'string' }, type: { type: 'string', enum: ['cap_table', 'spa', 'term_sheet', 'funds_flow', 'wire_instructions', 'w9', 'w8ben', 'kyc', 'other'] }, content: { type: 'string' }, mimeType: { type: 'string' } }, required: ['dealId', 'name', 'type', 'content', 'mimeType'] } },
  { name: 'pivt_extract_document', description: 'Extract structured data from a document using AI', inputSchema: { type: 'object', properties: { documentId: { type: 'string' }, extractionType: { type: 'string', enum: ['auto', 'cap_table', 'funds_flow', 'wire', 'kyc'] } }, required: ['documentId'] } },
  { name: 'pivt_get_document', description: 'Get document details and extracted data', inputSchema: { type: 'object', properties: { documentId: { type: 'string' }, includeExtractedData: { type: 'boolean', default: true } }, required: ['documentId'] } },
  { name: 'pivt_list_documents', description: 'List all documents for a deal', inputSchema: { type: 'object', properties: { dealId: { type: 'string' }, type: { type: 'string' }, status: { type: 'string' } }, required: ['dealId'] } },
  { name: 'pivt_validate_document', description: 'Validate extracted document data', inputSchema: { type: 'object', properties: { documentId: { type: 'string' }, crossReference: { type: 'boolean', default: true } }, required: ['documentId'] } },

  // Cap Table Tools
  { name: 'pivt_get_cap_table', description: 'Get full cap table with ownership percentages', inputSchema: { type: 'object', properties: { dealId: { type: 'string' }, asOfDate: { type: 'string' }, includeOptions: { type: 'boolean', default: true }, fullyDiluted: { type: 'boolean', default: true } }, required: ['dealId'] } },
  { name: 'pivt_get_share_classes', description: 'Get all share classes with liquidation terms', inputSchema: { type: 'object', properties: { dealId: { type: 'string' }, includeTerms: { type: 'boolean', default: true } }, required: ['dealId'] } },
  { name: 'pivt_create_share_class', description: 'Create a new share class', inputSchema: { type: 'object', properties: { dealId: { type: 'string' }, name: { type: 'string' }, type: { type: 'string' }, totalShares: { type: 'number' }, pricePerShare: { type: 'number' }, liquidationPreference: { type: 'number' }, participating: { type: 'boolean' } }, required: ['dealId', 'name', 'type', 'totalShares', 'pricePerShare'] } },
  { name: 'pivt_update_holding', description: 'Update stakeholder holding', inputSchema: { type: 'object', properties: { holdingId: { type: 'string' }, shares: { type: 'number' }, vestedShares: { type: 'number' } }, required: ['holdingId'] } },
  { name: 'pivt_reconcile_cap_table', description: 'Reconcile cap table against source documents', inputSchema: { type: 'object', properties: { dealId: { type: 'string' }, sourceDocumentId: { type: 'string' } }, required: ['dealId'] } },

  // Waterfall Tools
  { name: 'pivt_calculate_waterfall', description: 'Calculate full waterfall distribution with lineage', inputSchema: { type: 'object', properties: { dealId: { type: 'string' }, exitValue: { type: 'number' }, scenarioName: { type: 'string' }, transactionExpenses: { type: 'number' }, escrowAmount: { type: 'number' }, debtPayoff: { type: 'number' }, includeLineage: { type: 'boolean', default: true } }, required: ['dealId', 'exitValue'] } },
  { name: 'pivt_get_waterfall_scenarios', description: 'Get saved waterfall scenarios', inputSchema: { type: 'object', properties: { dealId: { type: 'string' }, includeSteps: { type: 'boolean' } }, required: ['dealId'] } },
  { name: 'pivt_compare_waterfall_scenarios', description: 'Compare multiple scenarios side-by-side', inputSchema: { type: 'object', properties: { dealId: { type: 'string' }, scenarioIds: { type: 'array', items: { type: 'string' } }, compareBy: { type: 'string', enum: ['total_payout', 'per_share'] } }, required: ['dealId', 'scenarioIds'] } },
  { name: 'pivt_get_stakeholder_payout', description: 'Get detailed payout for a stakeholder', inputSchema: { type: 'object', properties: { dealId: { type: 'string' }, stakeholderId: { type: 'string' }, exitValue: { type: 'number' } }, required: ['dealId', 'stakeholderId', 'exitValue'] } },
  { name: 'pivt_sensitivity_analysis', description: 'Run sensitivity analysis across exit values', inputSchema: { type: 'object', properties: { dealId: { type: 'string' }, minExitValue: { type: 'number' }, maxExitValue: { type: 'number' }, steps: { type: 'number', default: 10 } }, required: ['dealId', 'minExitValue', 'maxExitValue'] } },

  // Stakeholder Tools
  { name: 'pivt_get_stakeholder', description: 'Get stakeholder details with holdings and blockers', inputSchema: { type: 'object', properties: { stakeholderId: { type: 'string' }, includeHoldings: { type: 'boolean', default: true }, includeWire: { type: 'boolean' }, includeBlockers: { type: 'boolean', default: true } }, required: ['stakeholderId'] } },
  { name: 'pivt_list_stakeholders', description: 'List all stakeholders for a deal', inputSchema: { type: 'object', properties: { dealId: { type: 'string' }, type: { type: 'string' }, verificationStatus: { type: 'string' }, hasBlockers: { type: 'boolean' }, sortBy: { type: 'string' } }, required: ['dealId'] } },
  { name: 'pivt_create_stakeholder', description: 'Create a new stakeholder', inputSchema: { type: 'object', properties: { dealId: { type: 'string' }, legalName: { type: 'string' }, email: { type: 'string' }, type: { type: 'string' } }, required: ['dealId', 'legalName', 'email', 'type'] } },
  { name: 'pivt_verify_stakeholder', description: 'Update verification status', inputSchema: { type: 'object', properties: { stakeholderId: { type: 'string' }, verificationType: { type: 'string', enum: ['kyc', 'tax_form', 'wire'] }, status: { type: 'string', enum: ['pending', 'submitted', 'verified', 'rejected'] }, notes: { type: 'string' } }, required: ['stakeholderId', 'verificationType', 'status'] } },
  { name: 'pivt_send_portal_invite', description: 'Send portal invite for self-service', inputSchema: { type: 'object', properties: { stakeholderId: { type: 'string' }, customMessage: { type: 'string' }, expiresInHours: { type: 'number', default: 72 } }, required: ['stakeholderId'] } },
  { name: 'pivt_get_blockers', description: 'Get active blockers', inputSchema: { type: 'object', properties: { dealId: { type: 'string' }, stakeholderId: { type: 'string' }, severity: { type: 'string' } }, required: ['dealId'] } },
  { name: 'pivt_resolve_blocker', description: 'Resolve a blocker', inputSchema: { type: 'object', properties: { blockerId: { type: 'string' }, resolution: { type: 'string' } }, required: ['blockerId', 'resolution'] } },

  // Payment Tools
  { name: 'pivt_create_payment_batch', description: 'Create payment batch with maker/checker workflow', inputSchema: { type: 'object', properties: { dealId: { type: 'string' }, name: { type: 'string' }, stakeholderIds: { type: 'array', items: { type: 'string' } }, excludeBlockedStakeholders: { type: 'boolean', default: true } }, required: ['dealId', 'name'] } },
  { name: 'pivt_get_payment_batch', description: 'Get payment batch details', inputSchema: { type: 'object', properties: { batchId: { type: 'string' }, includePayments: { type: 'boolean', default: true } }, required: ['batchId'] } },
  { name: 'pivt_approve_payment_batch', description: 'Approve batch (four-eyes principle)', inputSchema: { type: 'object', properties: { batchId: { type: 'string' }, notes: { type: 'string' } }, required: ['batchId'] } },
  { name: 'pivt_release_payment_batch', description: 'Release batch for execution', inputSchema: { type: 'object', properties: { batchId: { type: 'string' }, executionMode: { type: 'string', enum: ['simulated', 'manual', 'automated'] }, notes: { type: 'string' } }, required: ['batchId'] } },
  { name: 'pivt_reconcile_payments', description: 'Reconcile against bank statement', inputSchema: { type: 'object', properties: { batchId: { type: 'string' }, bankStatementId: { type: 'string' }, autoMatch: { type: 'boolean', default: true } }, required: ['batchId'] } },

  // Wire Tools
  { name: 'pivt_get_wire_instructions', description: 'Get wire instructions (masked by default)', inputSchema: { type: 'object', properties: { stakeholderId: { type: 'string' }, decrypt: { type: 'boolean', default: false } }, required: ['stakeholderId'] } },
  { name: 'pivt_verify_wire_instructions', description: 'Verify wire instructions', inputSchema: { type: 'object', properties: { wireId: { type: 'string' }, status: { type: 'string', enum: ['pending', 'verified', 'rejected'] }, notes: { type: 'string' } }, required: ['wireId', 'status'] } },
  { name: 'pivt_get_wire_alerts', description: 'Get wire change alerts', inputSchema: { type: 'object', properties: { dealId: { type: 'string' }, acknowledged: { type: 'boolean' } }, required: ['dealId'] } },
  { name: 'pivt_acknowledge_wire_alert', description: 'Acknowledge wire alert', inputSchema: { type: 'object', properties: { alertId: { type: 'string' }, notes: { type: 'string' } }, required: ['alertId'] } },

  // Deal Tools
  { name: 'pivt_get_deal', description: 'Get deal details with metrics', inputSchema: { type: 'object', properties: { dealId: { type: 'string' }, includeMetrics: { type: 'boolean', default: true }, includeBlockers: { type: 'boolean', default: true } }, required: ['dealId'] } },
  { name: 'pivt_list_deals', description: 'List all deals', inputSchema: { type: 'object', properties: { status: { type: 'string' }, limit: { type: 'number', default: 50 } } } },
  { name: 'pivt_create_deal', description: 'Create a new deal', inputSchema: { type: 'object', properties: { name: { type: 'string' }, dealValue: { type: 'number' }, targetCompany: { type: 'string' }, acquirer: { type: 'string' }, expectedCloseDate: { type: 'string' } }, required: ['name', 'dealValue', 'targetCompany', 'acquirer', 'expectedCloseDate'] } },
  { name: 'pivt_advance_deal_phase', description: 'Advance deal to next phase', inputSchema: { type: 'object', properties: { dealId: { type: 'string' }, targetPhase: { type: 'string', enum: ['setup', 'verification', 'approval', 'execution', 'reconciliation', 'closed'] }, force: { type: 'boolean', default: false } }, required: ['dealId', 'targetPhase'] } },
  { name: 'pivt_get_green_light_status', description: 'Get green light gating status', inputSchema: { type: 'object', properties: { dealId: { type: 'string' } }, required: ['dealId'] } },

  // Audit Tools
  { name: 'pivt_get_audit_log', description: 'Get audit log entries', inputSchema: { type: 'object', properties: { dealId: { type: 'string' }, entityType: { type: 'string' }, action: { type: 'string' }, startDate: { type: 'string' }, endDate: { type: 'string' }, limit: { type: 'number', default: 100 } } } },
  { name: 'pivt_generate_audit_pack', description: 'Generate comprehensive audit pack', inputSchema: { type: 'object', properties: { dealId: { type: 'string' }, redactionLevel: { type: 'string', enum: ['none', 'wire_masked', 'full'] }, includeDocuments: { type: 'boolean', default: true }, format: { type: 'string', enum: ['zip', 'pdf'] } }, required: ['dealId'] } },

  // Integration Tools
  { name: 'pivt_docusign_send_envelope', description: 'Send documents for signature via DocuSign', inputSchema: { type: 'object', properties: { dealId: { type: 'string' }, documentIds: { type: 'array', items: { type: 'string' } }, signers: { type: 'array' }, emailSubject: { type: 'string' } }, required: ['dealId', 'documentIds', 'signers', 'emailSubject'] } },
  { name: 'pivt_docusign_get_status', description: 'Get DocuSign envelope status', inputSchema: { type: 'object', properties: { envelopeId: { type: 'string' } }, required: ['envelopeId'] } },
  { name: 'pivt_banking_initiate_wire', description: 'Initiate wire transfer', inputSchema: { type: 'object', properties: { paymentId: { type: 'string' }, bankingProvider: { type: 'string', enum: ['svb', 'jpmorgan', 'bofa', 'simulated'] } }, required: ['paymentId'] } },
  { name: 'pivt_kyc_verify_identity', description: 'Initiate KYC verification', inputSchema: { type: 'object', properties: { stakeholderId: { type: 'string' }, provider: { type: 'string', enum: ['persona', 'jumio', 'onfido', 'simulated'] } }, required: ['stakeholderId'] } },

  // AI Analysis Tools
  { name: 'pivt_analyze_deal', description: 'AI analysis of deal status and recommendations', inputSchema: { type: 'object', properties: { dealId: { type: 'string' }, analysisType: { type: 'string', enum: ['full', 'blockers', 'timeline', 'risk'] } }, required: ['dealId'] } },
  { name: 'pivt_explain_waterfall', description: 'Plain language waterfall explanation', inputSchema: { type: 'object', properties: { dealId: { type: 'string' }, exitValue: { type: 'number' }, stakeholderId: { type: 'string' } }, required: ['dealId', 'exitValue'] } },
  { name: 'pivt_suggest_resolution', description: 'AI-suggested blocker resolution', inputSchema: { type: 'object', properties: { blockerId: { type: 'string' } }, required: ['blockerId'] } }
];

// ============================================================================
// TOOL HANDLERS
// ============================================================================

export async function handleToolCall(name: string, args: Record<string, any>): Promise<any> {
  // Log the call
  demoAuditLog.push({
    id: uuidv4(),
    action: 'tool_call',
    tool: name,
    args,
    timestamp: new Date().toISOString()
  });

  switch (name) {
    // -------------------------------------------------------------------------
    // DOCUMENT TOOLS
    // -------------------------------------------------------------------------
    case 'pivt_upload_document': {
      const doc = {
        id: uuidv4(),
        dealId: args.dealId,
        name: args.name,
        type: args.type,
        mimeType: args.mimeType,
        size: args.content.length,
        extractionStatus: 'pending',
        uploadedBy: 'API User',
        uploadedAt: new Date().toISOString()
      };
      demoDocuments.set(doc.id, doc);
      return { success: true, document: doc, message: 'Document uploaded successfully. Use pivt_extract_document to process.' };
    }

    case 'pivt_extract_document': {
      const doc = demoDocuments.get(args.documentId);
      if (!doc) throw new Error('Document not found');
      
      // Simulate extraction
      doc.extractionStatus = 'completed';
      doc.extractionConfidence = 0.95 + Math.random() * 0.04;
      doc.extractedData = {
        type: doc.type,
        fields: doc.type === 'cap_table' ? {
          totalShares: 10000000,
          shareClasses: 4,
          stakeholders: 14,
          asOfDate: '2024-12-31'
        } : { extracted: true },
        processingTimeMs: Math.floor(Math.random() * 2000) + 500
      };
      
      return { success: true, document: doc, extractedData: doc.extractedData };
    }

    case 'pivt_get_document': {
      const doc = demoDocuments.get(args.documentId);
      if (!doc) throw new Error('Document not found');
      return doc;
    }

    case 'pivt_list_documents': {
      const docs = Array.from(demoDocuments.values()).filter(d => d.dealId === args.dealId);
      return { documents: docs, total: docs.length };
    }

    case 'pivt_validate_document': {
      const doc = demoDocuments.get(args.documentId);
      if (!doc) throw new Error('Document not found');
      return {
        documentId: args.documentId,
        valid: true,
        issues: [],
        warnings: [{ field: 'stakeholder_count', message: 'Consider verifying all 14 stakeholders are accounted for' }],
        crossReferenceResults: args.crossReference ? { matched: 12, unmatched: 2 } : null
      };
    }

    // -------------------------------------------------------------------------
    // CAP TABLE TOOLS
    // -------------------------------------------------------------------------
    case 'pivt_get_cap_table': {
      const shareClasses = Array.from(demoShareClasses.values()).filter(sc => sc.dealId === args.dealId);
      const stakeholders = Array.from(demoStakeholders.values()).filter(sh => sh.dealId === args.dealId);
      
      const totalShares = shareClasses.reduce((sum, sc) => sum + sc.totalShares, 0);
      
      return {
        dealId: args.dealId,
        asOfDate: args.asOfDate || new Date().toISOString(),
        totalShares,
        fullyDiluted: args.fullyDiluted !== false,
        shareClasses: shareClasses.map(sc => ({
          ...sc,
          percentOfTotal: ((sc.totalShares / totalShares) * 100).toFixed(2) + '%'
        })),
        stakeholders: stakeholders.map(sh => ({
          id: sh.id,
          name: sh.legalName,
          type: sh.type,
          shares: sh.totalShares,
          ownership: sh.ownershipPercent.toFixed(2) + '%',
          fullyDilutedOwnership: ((sh.totalShares / totalShares) * 100).toFixed(2) + '%',
          expectedPayout: sh.expectedPayout,
          verificationStatus: { kyc: sh.kycStatus, taxForm: sh.taxFormStatus, wire: sh.wireStatus }
        })),
        summary: {
          totalStakeholders: stakeholders.length,
          totalLiquidationPreference: shareClasses.reduce((sum, sc) => sum + (sc.liquidationPreference || 0), 0),
          commonShares: shareClasses.find(sc => sc.type === 'common')?.totalShares || 0,
          preferredShares: shareClasses.filter(sc => sc.type.includes('preferred')).reduce((sum, sc) => sum + sc.totalShares, 0)
        }
      };
    }

    case 'pivt_get_share_classes': {
      const shareClasses = Array.from(demoShareClasses.values()).filter(sc => sc.dealId === args.dealId);
      return { shareClasses, total: shareClasses.length };
    }

    case 'pivt_create_share_class': {
      const sc = {
        id: uuidv4(),
        ...args,
        createdAt: new Date().toISOString()
      };
      demoShareClasses.set(sc.id, sc);
      return { success: true, shareClass: sc };
    }

    case 'pivt_reconcile_cap_table': {
      return {
        dealId: args.dealId,
        reconciled: true,
        matches: 12,
        discrepancies: [
          { stakeholder: 'Chen Family Trust', field: 'shares', capTableValue: 350000, documentValue: 345000, difference: 5000 }
        ],
        recommendations: ['Verify Chen Family Trust share count with legal counsel']
      };
    }

    // -------------------------------------------------------------------------
    // WATERFALL TOOLS
    // -------------------------------------------------------------------------
    case 'pivt_calculate_waterfall': {
      const exitValue = new (Decimal as any)(args.exitValue);
      const expenses = new (Decimal as any)(args.transactionExpenses || 3500000);
      const escrow = new (Decimal as any)(args.escrowAmount || 5000000);
      const debt = new (Decimal as any)(args.debtPayoff || 0);
      
      let remaining = exitValue.minus(expenses).minus(escrow).minus(debt);
      
      const steps = [];
      
      // Step 1: Transaction Expenses
      steps.push({
        order: 1,
        name: 'Transaction Expenses',
        type: 'expense',
        inputAmount: exitValue.toNumber(),
        outputAmount: exitValue.minus(expenses).toNumber(),
        distributedAmount: expenses.toNumber(),
        formula: `Exit Value ($${exitValue.toNumber().toLocaleString()}) - Expenses ($${expenses.toNumber().toLocaleString()})`,
        recipients: [{ name: 'Transaction Costs', amount: expenses.toNumber() }],
        lineage: [{ source: 'Funds Flow Memo', field: 'transaction_expenses', confidence: 0.98 }]
      });
      
      // Step 2: Escrow
      steps.push({
        order: 2,
        name: 'Escrow Holdback',
        type: 'escrow',
        inputAmount: exitValue.minus(expenses).toNumber(),
        outputAmount: remaining.toNumber(),
        distributedAmount: escrow.toNumber(),
        formula: `Remaining - Escrow ($${escrow.toNumber().toLocaleString()})`,
        recipients: [{ name: 'Indemnity Escrow', amount: escrow.toNumber() }],
        lineage: [{ source: 'SPA Section 2.5', field: 'escrow_amount', confidence: 0.97 }]
      });
      
      // Step 3: Series B Liquidation Preference
      const seriesBPref = 27000000;
      const seriesBDistributed = Math.min(remaining.toNumber(), seriesBPref);
      remaining = remaining.minus(seriesBDistributed);
      
      steps.push({
        order: 3,
        name: 'Series B Liquidation Preference',
        type: 'liquidation_preference',
        shareClass: 'Series B Preferred',
        inputAmount: remaining.plus(seriesBDistributed).toNumber(),
        outputAmount: remaining.toNumber(),
        distributedAmount: seriesBDistributed,
        formula: `MIN(Remaining ($${remaining.plus(seriesBDistributed).toNumber().toLocaleString()}), Liq Pref ($${seriesBPref.toLocaleString()})) = $${seriesBDistributed.toLocaleString()}`,
        recipients: [
          { stakeholderId: 'sh-003', name: 'Sequoia Capital Fund XV', shares: 1200000, sharePercent: 66.67, amount: seriesBDistributed * 0.6667, perShareAmount: (seriesBDistributed * 0.6667) / 1200000 },
          { stakeholderId: 'sh-006', name: 'Greylock Partners', shares: 600000, sharePercent: 33.33, amount: seriesBDistributed * 0.3333, perShareAmount: (seriesBDistributed * 0.3333) / 600000 }
        ],
        lineage: [
          { source: 'Series B Term Sheet', field: 'liquidation_preference', value: '1x Non-Participating', confidence: 0.99 },
          { source: 'Cap Table', field: 'series_b_shares', value: '1,800,000', confidence: 1.0 }
        ]
      });
      
      // Step 4: Series A Liquidation Preference
      const seriesAPref = 17600000;
      const seriesADistributed = Math.min(remaining.toNumber(), seriesAPref);
      remaining = remaining.minus(seriesADistributed);
      
      steps.push({
        order: 4,
        name: 'Series A Liquidation Preference',
        type: 'liquidation_preference',
        shareClass: 'Series A Preferred',
        inputAmount: remaining.plus(seriesADistributed).toNumber(),
        outputAmount: remaining.toNumber(),
        distributedAmount: seriesADistributed,
        formula: `MIN(Remaining, Liq Pref ($${seriesAPref.toLocaleString()}))`,
        recipients: [
          { stakeholderId: 'sh-004', name: 'Andreessen Horowitz', shares: 1000000, sharePercent: 45.45, amount: seriesADistributed * 0.4545, perShareAmount: (seriesADistributed * 0.4545) / 1000000 },
          { stakeholderId: 'sh-005', name: 'Accel Partners XII', shares: 800000, sharePercent: 36.36, amount: seriesADistributed * 0.3636, perShareAmount: (seriesADistributed * 0.3636) / 800000 }
        ],
        lineage: [{ source: 'Series A Term Sheet', field: 'liquidation_preference', value: '1x Participating (3x cap)', confidence: 0.98 }]
      });
      
      // Step 5: Series A Participation
      const participationPool = remaining.toNumber() * 0.22; // 22% of remaining
      const seriesAParticipation = Math.min(participationPool, seriesAPref * 2); // Capped at 3x total
      remaining = remaining.minus(seriesAParticipation);
      
      steps.push({
        order: 5,
        name: 'Series A Participation',
        type: 'participation',
        shareClass: 'Series A Preferred',
        inputAmount: remaining.plus(seriesAParticipation).toNumber(),
        outputAmount: remaining.toNumber(),
        distributedAmount: seriesAParticipation,
        formula: `Series A participates pro-rata in remaining proceeds (capped at 3x)`,
        recipients: [
          { stakeholderId: 'sh-004', name: 'Andreessen Horowitz', amount: seriesAParticipation * 0.4545 },
          { stakeholderId: 'sh-005', name: 'Accel Partners XII', amount: seriesAParticipation * 0.3636 }
        ],
        lineage: [{ source: 'Series A Term Sheet', field: 'participation', value: 'Participating with 3x cap', confidence: 0.98 }]
      });
      
      // Step 6: Common Distribution
      const commonDistribution = remaining.toNumber();
      
      steps.push({
        order: 6,
        name: 'Common Stock Distribution',
        type: 'common_distribution',
        shareClass: 'Common Stock',
        inputAmount: commonDistribution,
        outputAmount: 0,
        distributedAmount: commonDistribution,
        formula: `Remaining ($${commonDistribution.toLocaleString()}) distributed pro-rata to Common holders`,
        recipients: [
          { stakeholderId: 'sh-001', name: 'Sarah Chen', shares: 2500000, sharePercent: 55.56, amount: commonDistribution * 0.5556, perShareAmount: (commonDistribution * 0.5556) / 2500000 },
          { stakeholderId: 'sh-002', name: 'Michael Rodriguez', shares: 2000000, sharePercent: 44.44, amount: commonDistribution * 0.4444, perShareAmount: (commonDistribution * 0.4444) / 2000000 }
        ],
        lineage: [{ source: 'Cap Table', field: 'common_shares', value: '4,500,000', confidence: 1.0 }]
      });
      
      return {
        dealId: args.dealId,
        scenarioName: args.scenarioName || 'Base Case',
        exitValue: exitValue.toNumber(),
        totalDistributed: exitValue.toNumber(),
        steps,
        summary: {
          transactionExpenses: expenses.toNumber(),
          escrowHoldback: escrow.toNumber(),
          preferredDistribution: seriesBDistributed + seriesADistributed + seriesAParticipation,
          commonDistribution,
          calculatedAt: new Date().toISOString()
        },
        stakeholderPayouts: [
          { stakeholderId: 'sh-001', name: 'Sarah Chen', totalPayout: commonDistribution * 0.5556, perShare: (commonDistribution * 0.5556) / 2500000 },
          { stakeholderId: 'sh-002', name: 'Michael Rodriguez', totalPayout: commonDistribution * 0.4444, perShare: (commonDistribution * 0.4444) / 2000000 },
          { stakeholderId: 'sh-003', name: 'Sequoia Capital Fund XV', totalPayout: seriesBDistributed * 0.6667, perShare: (seriesBDistributed * 0.6667) / 1200000 },
          { stakeholderId: 'sh-004', name: 'Andreessen Horowitz', totalPayout: seriesADistributed * 0.4545 + seriesAParticipation * 0.4545, perShare: 0 },
          { stakeholderId: 'sh-005', name: 'Accel Partners XII', totalPayout: seriesADistributed * 0.3636 + seriesAParticipation * 0.3636, perShare: 0 },
          { stakeholderId: 'sh-006', name: 'Greylock Partners', totalPayout: seriesBDistributed * 0.3333, perShare: (seriesBDistributed * 0.3333) / 600000 }
        ]
      };
    }

    case 'pivt_sensitivity_analysis': {
      const results = [];
      const step = (args.maxExitValue - args.minExitValue) / (args.steps || 10);
      
      for (let exitValue = args.minExitValue; exitValue <= args.maxExitValue; exitValue += step) {
        const waterfall = await handleToolCall('pivt_calculate_waterfall', { dealId: args.dealId, exitValue });
        results.push({
          exitValue,
          stakeholderPayouts: waterfall.stakeholderPayouts
        });
      }
      
      return { dealId: args.dealId, analysisType: 'sensitivity', dataPoints: results.length, results };
    }

    // -------------------------------------------------------------------------
    // STAKEHOLDER TOOLS
    // -------------------------------------------------------------------------
    case 'pivt_get_stakeholder': {
      const sh = demoStakeholders.get(args.stakeholderId);
      if (!sh) throw new Error('Stakeholder not found');
      
      const result: any = { ...sh };
      if (args.includeWire) {
        const wire = Array.from(demoWireInstructions.values()).find(w => w.stakeholderId === args.stakeholderId);
        result.wireInstructions = wire || null;
      }
      return result;
    }

    case 'pivt_list_stakeholders': {
      let stakeholders = Array.from(demoStakeholders.values()).filter(sh => sh.dealId === args.dealId);
      
      if (args.type) stakeholders = stakeholders.filter(sh => sh.type === args.type);
      if (args.hasBlockers !== undefined) stakeholders = stakeholders.filter(sh => args.hasBlockers ? sh.blockers.length > 0 : sh.blockers.length === 0);
      
      if (args.sortBy === 'payout') stakeholders.sort((a, b) => b.expectedPayout - a.expectedPayout);
      else if (args.sortBy === 'name') stakeholders.sort((a, b) => a.legalName.localeCompare(b.legalName));
      
      return { stakeholders, total: stakeholders.length };
    }

    case 'pivt_create_stakeholder': {
      const sh = {
        id: uuidv4(),
        ...args,
        kycStatus: 'pending',
        taxFormStatus: 'pending',
        wireStatus: 'pending',
        totalShares: 0,
        ownershipPercent: 0,
        expectedPayout: 0,
        blockers: [],
        createdAt: new Date().toISOString()
      };
      demoStakeholders.set(sh.id, sh);
      return { success: true, stakeholder: sh };
    }

    case 'pivt_verify_stakeholder': {
      const sh = demoStakeholders.get(args.stakeholderId);
      if (!sh) throw new Error('Stakeholder not found');
      
      if (args.verificationType === 'kyc') sh.kycStatus = args.status;
      else if (args.verificationType === 'tax_form') sh.taxFormStatus = args.status;
      else if (args.verificationType === 'wire') sh.wireStatus = args.status;
      
      return { success: true, stakeholder: sh, message: `${args.verificationType} status updated to ${args.status}` };
    }

    case 'pivt_send_portal_invite': {
      const sh = demoStakeholders.get(args.stakeholderId);
      if (!sh) throw new Error('Stakeholder not found');
      
      return {
        success: true,
        stakeholderId: args.stakeholderId,
        email: sh.email,
        portalUrl: `https://portal.pivt.com/invite/${uuidv4()}`,
        expiresAt: new Date(Date.now() + (args.expiresInHours || 72) * 3600000).toISOString(),
        message: `Portal invite sent to ${sh.email}`
      };
    }

    case 'pivt_get_blockers': {
      const stakeholders = Array.from(demoStakeholders.values()).filter(sh => sh.dealId === args.dealId && sh.blockers.length > 0);
      
      const blockers = stakeholders.flatMap(sh => sh.blockers.map((b: string) => ({
        id: uuidv4(),
        stakeholderId: sh.id,
        stakeholderName: sh.legalName,
        type: b,
        severity: b.includes('mismatch') ? 'critical' : 'warning',
        amountBlocked: sh.expectedPayout,
        createdAt: new Date().toISOString()
      })));
      
      return { blockers, total: blockers.length, totalAmountBlocked: blockers.reduce((sum, b) => sum + b.amountBlocked, 0) };
    }

    // -------------------------------------------------------------------------
    // PAYMENT TOOLS
    // -------------------------------------------------------------------------
    case 'pivt_create_payment_batch': {
      const stakeholders = Array.from(demoStakeholders.values())
        .filter(sh => sh.dealId === args.dealId)
        .filter(sh => !args.excludeBlockedStakeholders || sh.blockers.length === 0);
      
      const batch = {
        id: uuidv4(),
        dealId: args.dealId,
        name: args.name,
        status: 'draft',
        totalAmount: stakeholders.reduce((sum, sh) => sum + sh.expectedPayout, 0),
        paymentCount: stakeholders.length,
        payments: stakeholders.map(sh => ({
          id: uuidv4(),
          stakeholderId: sh.id,
          stakeholderName: sh.legalName,
          amount: sh.expectedPayout,
          status: 'pending'
        })),
        createdBy: 'API User',
        createdAt: new Date().toISOString()
      };
      
      demoPaymentBatches.set(batch.id, batch);
      return { success: true, batch };
    }

    case 'pivt_get_payment_batch': {
      const batch = demoPaymentBatches.get(args.batchId);
      if (!batch) throw new Error('Payment batch not found');
      return batch;
    }

    case 'pivt_approve_payment_batch': {
      const batch = demoPaymentBatches.get(args.batchId);
      if (!batch) throw new Error('Payment batch not found');
      
      batch.status = 'approved';
      batch.approvedBy = 'Approver User';
      batch.approvedAt = new Date().toISOString();
      
      return { success: true, batch, message: 'Payment batch approved. Ready for release.' };
    }

    case 'pivt_release_payment_batch': {
      const batch = demoPaymentBatches.get(args.batchId);
      if (!batch) throw new Error('Payment batch not found');
      
      batch.status = 'released';
      batch.releasedBy = 'Release User';
      batch.releasedAt = new Date().toISOString();
      batch.executionMode = args.executionMode || 'simulated';
      
      return { success: true, batch, message: `Payment batch released for ${args.executionMode || 'simulated'} execution.` };
    }

    // -------------------------------------------------------------------------
    // WIRE TOOLS
    // -------------------------------------------------------------------------
    case 'pivt_get_wire_instructions': {
      const wire = Array.from(demoWireInstructions.values()).find(w => w.stakeholderId === args.stakeholderId);
      if (!wire) throw new Error('Wire instructions not found');
      
      if (!args.decrypt) {
        return { ...wire, routingNumber: '***' + wire.routingNumber.slice(-4), accountNumber: '****' + wire.accountNumber.slice(-4) };
      }
      return wire;
    }

    case 'pivt_verify_wire_instructions': {
      const wire = demoWireInstructions.get(args.wireId);
      if (!wire) throw new Error('Wire instructions not found');
      
      wire.status = args.status;
      wire.verifiedBy = 'Verifier User';
      wire.verifiedAt = new Date().toISOString();
      
      return { success: true, wire };
    }

    case 'pivt_get_wire_alerts': {
      const wires = Array.from(demoWireInstructions.values()).filter(w => w.alerts && w.alerts.length > 0);
      return { alerts: wires.flatMap(w => w.alerts.map((a: any) => ({ ...a, wireId: w.id, stakeholderId: w.stakeholderId }))), total: wires.length };
    }

    // -------------------------------------------------------------------------
    // DEAL TOOLS
    // -------------------------------------------------------------------------
    case 'pivt_get_deal': {
      const deal = demoDeals.get(args.dealId);
      if (!deal) throw new Error('Deal not found');
      
      if (args.includeBlockers) {
        const blockers = await handleToolCall('pivt_get_blockers', { dealId: args.dealId });
        deal.blockers = blockers.blockers;
      }
      
      return deal;
    }

    case 'pivt_list_deals': {
      let deals = Array.from(demoDeals.values());
      if (args.status) deals = deals.filter(d => d.status === args.status);
      return { deals, total: deals.length };
    }

    case 'pivt_create_deal': {
      const deal = {
        id: uuidv4(),
        ...args,
        status: 'draft',
        createdAt: new Date().toISOString(),
        metrics: { stakeholdersVerified: 0, stakeholdersTotal: 0, documentsProcessed: 0, blockersActive: 0 }
      };
      demoDeals.set(deal.id, deal);
      return { success: true, deal };
    }

    case 'pivt_advance_deal_phase': {
      const deal = demoDeals.get(args.dealId);
      if (!deal) throw new Error('Deal not found');
      
      const phases = ['draft', 'setup', 'verification', 'approval', 'execution', 'reconciliation', 'closed'];
      const currentIndex = phases.indexOf(deal.status);
      const targetIndex = phases.indexOf(args.targetPhase);
      
      if (targetIndex <= currentIndex && !args.force) {
        throw new Error(`Cannot move from ${deal.status} to ${args.targetPhase}`);
      }
      
      deal.status = args.targetPhase;
      return { success: true, deal, message: `Deal advanced to ${args.targetPhase}` };
    }

    case 'pivt_get_green_light_status': {
      const deal = demoDeals.get(args.dealId);
      if (!deal) throw new Error('Deal not found');
      
      const blockers = await handleToolCall('pivt_get_blockers', { dealId: args.dealId });
      
      return {
        dealId: args.dealId,
        status: blockers.total > 0 ? 'yellow' : 'green',
        checks: [
          { name: 'Funds Flow', status: 'pass', message: 'Sources = Uses' },
          { name: 'Stakeholder Verification', status: blockers.total > 0 ? 'warning' : 'pass', message: `${deal.metrics.stakeholdersVerified}/${deal.metrics.stakeholdersTotal} verified` },
          { name: 'Documents', status: 'pass', message: `${deal.metrics.documentsProcessed} processed` },
          { name: 'Blockers', status: blockers.total > 0 ? 'fail' : 'pass', message: `${blockers.total} active blockers` }
        ],
        blockers: blockers.blockers,
        canProceed: blockers.total === 0,
        overrideAvailable: true
      };
    }

    // -------------------------------------------------------------------------
    // AUDIT TOOLS
    // -------------------------------------------------------------------------
    case 'pivt_get_audit_log': {
      let logs = [...demoAuditLog];
      if (args.dealId) logs = logs.filter(l => l.dealId === args.dealId);
      if (args.action) logs = logs.filter(l => l.action === args.action);
      return { entries: logs.slice(0, args.limit || 100), total: logs.length };
    }

    case 'pivt_generate_audit_pack': {
      return {
        dealId: args.dealId,
        generatedAt: new Date().toISOString(),
        redactionLevel: args.redactionLevel || 'wire_masked',
        format: args.format || 'zip',
        files: [
          { name: '00_Manifest.txt', size: 2048, sha256: 'abc123...' },
          { name: '01_Deal_Summary.pdf', size: 156432, sha256: 'def456...' },
          { name: '02_Funds_Flow.pdf', size: 89012, sha256: 'ghi789...' },
          { name: '03_Waterfall_Calculation.pdf', size: 234567, sha256: 'jkl012...' },
          { name: '04_Payment_Schedule.pdf', size: 178901, sha256: 'mno345...' },
          { name: '05_Stakeholder_Verification.pdf', size: 145678, sha256: 'pqr678...' },
          { name: '06_Audit_Trail.csv', size: 567890, sha256: 'stu901...' }
        ],
        downloadUrl: `https://api.pivt.com/audit-pack/${uuidv4()}`,
        expiresAt: new Date(Date.now() + 24 * 3600000).toISOString()
      };
    }

    // -------------------------------------------------------------------------
    // INTEGRATION TOOLS
    // -------------------------------------------------------------------------
    case 'pivt_docusign_send_envelope': {
      return {
        success: true,
        envelopeId: uuidv4(),
        status: 'sent',
        sentAt: new Date().toISOString(),
        signers: args.signers.map((s: any) => ({ ...s, status: 'pending' })),
        message: 'DocuSign envelope sent successfully'
      };
    }

    case 'pivt_docusign_get_status': {
      return {
        envelopeId: args.envelopeId,
        status: 'completed',
        completedAt: new Date().toISOString(),
        signers: [{ name: 'Sarah Chen', status: 'signed', signedAt: new Date().toISOString() }]
      };
    }

    case 'pivt_banking_initiate_wire': {
      return {
        success: true,
        paymentId: args.paymentId,
        provider: args.bankingProvider || 'simulated',
        wireReference: `WIRE-${Date.now()}`,
        status: 'initiated',
        initiatedAt: new Date().toISOString(),
        estimatedArrival: new Date(Date.now() + 24 * 3600000).toISOString()
      };
    }

    case 'pivt_kyc_verify_identity': {
      return {
        success: true,
        stakeholderId: args.stakeholderId,
        provider: args.provider || 'simulated',
        verificationId: uuidv4(),
        status: 'completed',
        result: 'pass',
        completedAt: new Date().toISOString(),
        details: { documentVerified: true, faceMatch: true, addressVerified: true }
      };
    }

    // -------------------------------------------------------------------------
    // AI ANALYSIS TOOLS
    // -------------------------------------------------------------------------
    case 'pivt_analyze_deal': {
      const deal = demoDeals.get(args.dealId);
      if (!deal) throw new Error('Deal not found');
      
      return {
        dealId: args.dealId,
        analysisType: args.analysisType || 'full',
        summary: `${deal.name} is currently in ${deal.status} phase with ${deal.metrics.stakeholdersVerified}/${deal.metrics.stakeholdersTotal} stakeholders verified.`,
        insights: [
          { type: 'progress', message: `Deal is ${Math.round((deal.metrics.stakeholdersVerified / deal.metrics.stakeholdersTotal) * 100)}% through verification` },
          { type: 'blocker', message: `${deal.metrics.blockersActive} active blockers need resolution before closing` },
          { type: 'timeline', message: `Expected close date is ${deal.expectedCloseDate}` }
        ],
        recommendations: [
          'Resolve wire name mismatch for Michael Rodriguez',
          'Follow up on missing W-9 for James Wilson',
          'Complete KYC for Emily Davis'
        ],
        riskScore: 35,
        riskFactors: ['3 active blockers', 'Wire verification pending for key stakeholder']
      };
    }

    case 'pivt_explain_waterfall': {
      const waterfall = await handleToolCall('pivt_calculate_waterfall', { dealId: args.dealId, exitValue: args.exitValue });
      
      return {
        dealId: args.dealId,
        exitValue: args.exitValue,
        explanation: `
At a $${(args.exitValue / 1000000).toFixed(0)}M exit value, here's how the proceeds are distributed:

1. **Transaction Expenses** ($3.5M): Legal, banking, and advisory fees are paid first.

2. **Escrow Holdback** ($5M): Set aside for potential indemnification claims.

3. **Series B Preferred** ($27M): Sequoia and Greylock receive their 1x liquidation preference. They do not participate further (non-participating preferred).

4. **Series A Preferred** ($17.6M): A16Z and Accel receive their 1x liquidation preference.

5. **Series A Participation**: A16Z and Accel participate pro-rata in remaining proceeds, capped at 3x total return.

6. **Common Stock**: Sarah Chen and Michael Rodriguez split the remaining proceeds based on their common share ownership (55.56% and 44.44% respectively).

**Key Takeaways:**
- Preferred investors receive their liquidation preferences before common shareholders
- Series A's participation feature gives them additional upside beyond their preference
- Common shareholders benefit most from exits above the preference stack
        `.trim(),
        stakeholderPayouts: waterfall.stakeholderPayouts
      };
    }

    case 'pivt_suggest_resolution': {
      return {
        blockerId: args.blockerId,
        suggestions: [
          { priority: 1, action: 'Contact stakeholder to verify legal name matches wire account holder name', effort: 'low', impact: 'high' },
          { priority: 2, action: 'Request updated wire instructions with correct account holder name', effort: 'medium', impact: 'high' },
          { priority: 3, action: 'Obtain letter of authorization if name variation is intentional', effort: 'medium', impact: 'high' }
        ],
        automatedActions: [
          { action: 'Send portal link for stakeholder to update wire instructions', available: true },
          { action: 'Generate name mismatch acknowledgment form', available: true }
        ]
      };
    }

    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}
