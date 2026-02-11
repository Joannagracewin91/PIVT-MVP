/**
 * PIVT MCP Server - Enterprise Type Definitions
 * Elite-grade type system for M&A deal automation
 */

import { z } from 'zod';

// ============================================================================
// AUTHENTICATION & AUTHORIZATION
// ============================================================================

export const UserRoleSchema = z.enum([
  'admin',
  'deal_lead',
  'finance',
  'legal',
  'compliance',
  'viewer',
  'stakeholder'
]);

export type UserRole = z.infer<typeof UserRoleSchema>;

export const PermissionSchema = z.enum([
  // Deal permissions
  'deal:read',
  'deal:write',
  'deal:delete',
  'deal:admin',
  
  // Document permissions
  'document:read',
  'document:write',
  'document:delete',
  'document:extract',
  
  // Cap table permissions
  'captable:read',
  'captable:write',
  'captable:calculate',
  
  // Waterfall permissions
  'waterfall:read',
  'waterfall:write',
  'waterfall:calculate',
  'waterfall:approve',
  
  // Payment permissions
  'payment:read',
  'payment:create',
  'payment:approve',
  'payment:release',
  'payment:reconcile',
  
  // Wire permissions
  'wire:read',
  'wire:write',
  'wire:verify',
  'wire:decrypt',
  
  // Stakeholder permissions
  'stakeholder:read',
  'stakeholder:write',
  'stakeholder:verify',
  'stakeholder:portal',
  
  // Audit permissions
  'audit:read',
  'audit:export',
  
  // Integration permissions
  'integration:docusign',
  'integration:banking',
  'integration:kyc'
]);

export type Permission = z.infer<typeof PermissionSchema>;

export interface AuthContext {
  userId: string;
  organizationId: string;
  dealId?: string;
  role: UserRole;
  permissions: Permission[];
  sessionId: string;
  expiresAt: Date;
}

export interface APIKey {
  id: string;
  name: string;
  keyHash: string;
  organizationId: string;
  permissions: Permission[];
  rateLimit: number;
  createdAt: Date;
  lastUsedAt?: Date;
  expiresAt?: Date;
}

// ============================================================================
// DEAL ENTITIES
// ============================================================================

export const DealStatusSchema = z.enum([
  'draft',
  'setup',
  'verification',
  'approval',
  'execution',
  'reconciliation',
  'closed',
  'cancelled'
]);

export type DealStatus = z.infer<typeof DealStatusSchema>;

export interface Deal {
  id: string;
  name: string;
  code: string;
  organizationId: string;
  status: DealStatus;
  dealValue: number;
  currency: string;
  targetCompany: string;
  acquirer: string;
  expectedCloseDate: Date;
  actualCloseDate?: Date;
  createdAt: Date;
  updatedAt: Date;
  metadata: Record<string, unknown>;
}

// ============================================================================
// STAKEHOLDER ENTITIES
// ============================================================================

export const StakeholderTypeSchema = z.enum([
  'founder',
  'employee',
  'investor_institutional',
  'investor_angel',
  'trust',
  'estate',
  'entity',
  'advisor'
]);

export type StakeholderType = z.infer<typeof StakeholderTypeSchema>;

export const VerificationStatusSchema = z.enum([
  'pending',
  'submitted',
  'verified',
  'rejected',
  'expired'
]);

export type VerificationStatus = z.infer<typeof VerificationStatusSchema>;

export interface Stakeholder {
  id: string;
  dealId: string;
  legalName: string;
  displayName: string;
  email: string;
  type: StakeholderType;
  taxId?: string;
  taxIdType?: 'ssn' | 'ein' | 'itin' | 'foreign';
  kycStatus: VerificationStatus;
  taxFormStatus: VerificationStatus;
  wireStatus: VerificationStatus;
  totalShares: number;
  ownershipPercent: number;
  expectedPayout: number;
  blockers: string[];
  createdAt: Date;
  updatedAt: Date;
}

// ============================================================================
// CAP TABLE ENTITIES
// ============================================================================

export const ShareClassTypeSchema = z.enum([
  'common',
  'preferred_series_seed',
  'preferred_series_a',
  'preferred_series_b',
  'preferred_series_c',
  'preferred_series_d',
  'options_iso',
  'options_nso',
  'warrants',
  'convertible_notes',
  'safe'
]);

export type ShareClassType = z.infer<typeof ShareClassTypeSchema>;

export interface ShareClass {
  id: string;
  dealId: string;
  name: string;
  type: ShareClassType;
  totalShares: number;
  pricePerShare: number;
  liquidationPreference: number;
  liquidationMultiple: number;
  participating: boolean;
  participationCap?: number;
  conversionRatio: number;
  seniorityRank: number;
  createdAt: Date;
}

export interface Holding {
  id: string;
  dealId: string;
  stakeholderId: string;
  shareClassId: string;
  shares: number;
  vestingScheduleId?: string;
  vestedShares: number;
  exercisePrice?: number;
  grantDate?: Date;
  createdAt: Date;
}

// ============================================================================
// WATERFALL ENTITIES
// ============================================================================

export const WaterfallStepTypeSchema = z.enum([
  'expense',
  'escrow',
  'debt_payoff',
  'liquidation_preference',
  'participation',
  'common_distribution',
  'carveout',
  'adjustment'
]);

export type WaterfallStepType = z.infer<typeof WaterfallStepTypeSchema>;

export interface WaterfallStep {
  id: string;
  waterfallId: string;
  order: number;
  name: string;
  type: WaterfallStepType;
  shareClassId?: string;
  inputAmount: number;
  outputAmount: number;
  distributedAmount: number;
  formula: string;
  recipients: WaterfallRecipient[];
  lineage: DataLineage[];
}

export interface WaterfallRecipient {
  stakeholderId: string;
  stakeholderName: string;
  shares: number;
  sharePercent: number;
  amount: number;
  perShareAmount: number;
}

export interface DataLineage {
  sourceType: 'document' | 'cap_table' | 'term_sheet' | 'manual';
  sourceId: string;
  sourceName: string;
  field: string;
  value: string;
  confidence: number;
  extractedAt: Date;
}

export interface WaterfallScenario {
  id: string;
  dealId: string;
  name: string;
  exitValue: number;
  isBaseline: boolean;
  steps: WaterfallStep[];
  totalDistributed: number;
  createdAt: Date;
  calculatedAt: Date;
}

// ============================================================================
// DOCUMENT ENTITIES
// ============================================================================

export const DocumentTypeSchema = z.enum([
  'cap_table',
  'spa',
  'term_sheet',
  'funds_flow',
  'wire_instructions',
  'w9',
  'w8ben',
  'w8bene',
  'kyc',
  'certificate_of_incorporation',
  'bylaws',
  'board_consent',
  'stockholder_consent',
  'legal_opinion',
  'closing_checklist',
  'other'
]);

export type DocumentType = z.infer<typeof DocumentTypeSchema>;

export const ExtractionStatusSchema = z.enum([
  'pending',
  'processing',
  'completed',
  'failed',
  'needs_review'
]);

export type ExtractionStatus = z.infer<typeof ExtractionStatusSchema>;

export interface Document {
  id: string;
  dealId: string;
  name: string;
  type: DocumentType;
  mimeType: string;
  size: number;
  storageKey: string;
  extractionStatus: ExtractionStatus;
  extractionConfidence?: number;
  extractedData?: Record<string, unknown>;
  validationErrors?: ValidationError[];
  uploadedBy: string;
  uploadedAt: Date;
  processedAt?: Date;
}

export interface ValidationError {
  field: string;
  message: string;
  severity: 'error' | 'warning' | 'info';
  suggestion?: string;
}

// ============================================================================
// PAYMENT ENTITIES
// ============================================================================

export const PaymentStatusSchema = z.enum([
  'draft',
  'pending_approval',
  'approved',
  'pending_release',
  'released',
  'processing',
  'confirmed',
  'failed',
  'reversed'
]);

export type PaymentStatus = z.infer<typeof PaymentStatusSchema>;

export interface PaymentBatch {
  id: string;
  dealId: string;
  name: string;
  status: PaymentStatus;
  totalAmount: number;
  paymentCount: number;
  createdBy: string;
  approvedBy?: string;
  releasedBy?: string;
  createdAt: Date;
  approvedAt?: Date;
  releasedAt?: Date;
}

export interface Payment {
  id: string;
  batchId: string;
  stakeholderId: string;
  amount: number;
  currency: string;
  wireInstructionId: string;
  status: PaymentStatus;
  reference: string;
  blockers: string[];
  confirmedAt?: Date;
  bankReference?: string;
}

// ============================================================================
// WIRE INSTRUCTION ENTITIES
// ============================================================================

export interface WireInstruction {
  id: string;
  stakeholderId: string;
  bankName: string;
  bankAddress?: string;
  routingNumber: string; // Encrypted
  accountNumber: string; // Encrypted
  accountHolderName: string;
  accountType: 'checking' | 'savings';
  swiftCode?: string;
  iban?: string;
  intermediaryBank?: string;
  intermediaryRouting?: string;
  status: VerificationStatus;
  verifiedBy?: string;
  verifiedAt?: Date;
  changeHistory: WireChangeEvent[];
  createdAt: Date;
  updatedAt: Date;
}

export interface WireChangeEvent {
  id: string;
  field: string;
  oldValue: string;
  newValue: string;
  changedBy: string;
  changedAt: Date;
  reason?: string;
  acknowledged: boolean;
  acknowledgedBy?: string;
  acknowledgedAt?: Date;
}

// ============================================================================
// AUDIT ENTITIES
// ============================================================================

export const AuditActionSchema = z.enum([
  'create',
  'read',
  'update',
  'delete',
  'approve',
  'reject',
  'verify',
  'release',
  'export',
  'calculate',
  'extract',
  'login',
  'logout'
]);

export type AuditAction = z.infer<typeof AuditActionSchema>;

export interface AuditLogEntry {
  id: string;
  dealId?: string;
  userId: string;
  action: AuditAction;
  entityType: string;
  entityId: string;
  changes?: Record<string, { old: unknown; new: unknown }>;
  metadata?: Record<string, unknown>;
  ipAddress: string;
  userAgent: string;
  timestamp: Date;
}

// ============================================================================
// MCP TOOL SCHEMAS
// ============================================================================

// Document Tools
export const ExtractDocumentSchema = z.object({
  documentId: z.string().uuid(),
  extractionType: z.enum(['auto', 'cap_table', 'funds_flow', 'wire', 'kyc']).default('auto'),
  options: z.object({
    validateResults: z.boolean().default(true),
    linkToCapTable: z.boolean().default(true),
    detectAnomalies: z.boolean().default(true)
  }).optional()
});

export const UploadDocumentSchema = z.object({
  dealId: z.string().uuid(),
  name: z.string(),
  type: DocumentTypeSchema,
  content: z.string().describe('Base64 encoded file content'),
  mimeType: z.string()
});

// Cap Table Tools
export const GetCapTableSchema = z.object({
  dealId: z.string().uuid(),
  asOfDate: z.string().datetime().optional(),
  includeOptions: z.boolean().default(true),
  includeVesting: z.boolean().default(false)
});

export const UpdateHoldingSchema = z.object({
  holdingId: z.string().uuid(),
  shares: z.number().positive().optional(),
  vestedShares: z.number().nonnegative().optional(),
  exercisePrice: z.number().positive().optional()
});

// Waterfall Tools
export const CalculateWaterfallSchema = z.object({
  dealId: z.string().uuid(),
  exitValue: z.number().positive(),
  scenarioName: z.string().optional(),
  expenses: z.object({
    transactionExpenses: z.number().nonnegative().default(0),
    escrowAmount: z.number().nonnegative().default(0),
    debtPayoff: z.number().nonnegative().default(0)
  }).optional(),
  options: z.object({
    includeLineage: z.boolean().default(true),
    calculatePerShare: z.boolean().default(true),
    saveScenario: z.boolean().default(false)
  }).optional()
});

export const CompareWaterfallScenariosSchema = z.object({
  dealId: z.string().uuid(),
  scenarioIds: z.array(z.string().uuid()).min(2).max(5),
  compareBy: z.enum(['total_payout', 'per_share', 'ownership_change']).default('total_payout')
});

// Stakeholder Tools
export const GetStakeholderSchema = z.object({
  stakeholderId: z.string().uuid().optional(),
  dealId: z.string().uuid().optional(),
  email: z.string().email().optional(),
  includeHoldings: z.boolean().default(true),
  includeWire: z.boolean().default(false),
  includeBlockers: z.boolean().default(true)
});

export const VerifyStakeholderSchema = z.object({
  stakeholderId: z.string().uuid(),
  verificationType: z.enum(['kyc', 'tax_form', 'wire']),
  status: VerificationStatusSchema,
  notes: z.string().optional(),
  documentId: z.string().uuid().optional()
});

export const SendPortalInviteSchema = z.object({
  stakeholderId: z.string().uuid(),
  customMessage: z.string().optional(),
  expiresInHours: z.number().positive().default(72)
});

// Payment Tools
export const CreatePaymentBatchSchema = z.object({
  dealId: z.string().uuid(),
  name: z.string(),
  stakeholderIds: z.array(z.string().uuid()).optional().describe('If not provided, includes all eligible stakeholders'),
  excludeBlockedStakeholders: z.boolean().default(true)
});

export const ApprovePaymentBatchSchema = z.object({
  batchId: z.string().uuid(),
  notes: z.string().optional()
});

export const ReleasePaymentBatchSchema = z.object({
  batchId: z.string().uuid(),
  executionMode: z.enum(['simulated', 'manual', 'automated']).default('simulated'),
  notes: z.string().optional()
});

// Wire Tools
export const GetWireInstructionsSchema = z.object({
  stakeholderId: z.string().uuid(),
  decrypt: z.boolean().default(false).describe('Requires wire:decrypt permission')
});

export const VerifyWireInstructionsSchema = z.object({
  wireId: z.string().uuid(),
  status: VerificationStatusSchema,
  notes: z.string().optional()
});

// Deal Tools
export const GetDealStatusSchema = z.object({
  dealId: z.string().uuid(),
  includeMetrics: z.boolean().default(true),
  includeBlockers: z.boolean().default(true),
  includeTimeline: z.boolean().default(false)
});

export const AdvanceDealPhaseSchema = z.object({
  dealId: z.string().uuid(),
  targetPhase: DealStatusSchema,
  force: z.boolean().default(false).describe('Force advance even with blockers (requires admin)'),
  notes: z.string().optional()
});

// Audit Tools
export const GetAuditLogSchema = z.object({
  dealId: z.string().uuid().optional(),
  entityType: z.string().optional(),
  entityId: z.string().uuid().optional(),
  action: AuditActionSchema.optional(),
  userId: z.string().uuid().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  limit: z.number().positive().max(1000).default(100)
});

export const GenerateAuditPackSchema = z.object({
  dealId: z.string().uuid(),
  redactionLevel: z.enum(['none', 'wire_masked', 'full']).default('wire_masked'),
  includeDocuments: z.boolean().default(true),
  includeAuditTrail: z.boolean().default(true),
  includeLineage: z.boolean().default(true),
  format: z.enum(['zip', 'pdf']).default('zip')
});

// Integration Tools
export const DocuSignSendEnvelopeSchema = z.object({
  dealId: z.string().uuid(),
  documentIds: z.array(z.string().uuid()),
  signers: z.array(z.object({
    stakeholderId: z.string().uuid(),
    role: z.string(),
    order: z.number().positive()
  })),
  emailSubject: z.string(),
  emailBody: z.string().optional()
});

export const BankingInitiateWireSchema = z.object({
  paymentId: z.string().uuid(),
  bankingProvider: z.enum(['svb', 'jpmorgan', 'bofa', 'first_republic', 'simulated']).default('simulated')
});

export const KYCVerifyIdentitySchema = z.object({
  stakeholderId: z.string().uuid(),
  provider: z.enum(['persona', 'jumio', 'onfido', 'simulated']).default('simulated'),
  documentType: z.enum(['passport', 'drivers_license', 'national_id']).optional()
});

// ============================================================================
// MCP RESOURCE SCHEMAS
// ============================================================================

export interface MCPResource {
  uri: string;
  name: string;
  description: string;
  mimeType: string;
}

export interface MCPPrompt {
  name: string;
  description: string;
  arguments: Array<{
    name: string;
    description: string;
    required: boolean;
  }>;
}

// ============================================================================
// RATE LIMITING
// ============================================================================

export interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
  keyPrefix: string;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: Date;
  retryAfter?: number;
}

// ============================================================================
// ERROR TYPES
// ============================================================================

export class PIVTError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 500,
    public details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'PIVTError';
  }
}

export class AuthenticationError extends PIVTError {
  constructor(message: string = 'Authentication required') {
    super(message, 'AUTH_REQUIRED', 401);
    this.name = 'AuthenticationError';
  }
}

export class AuthorizationError extends PIVTError {
  constructor(message: string = 'Insufficient permissions') {
    super(message, 'FORBIDDEN', 403);
    this.name = 'AuthorizationError';
  }
}

export class ValidationError extends PIVTError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, 'VALIDATION_ERROR', 400, details);
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends PIVTError {
  constructor(entityType: string, entityId: string) {
    super(`${entityType} not found: ${entityId}`, 'NOT_FOUND', 404);
    this.name = 'NotFoundError';
  }
}

export class RateLimitError extends PIVTError {
  constructor(retryAfter: number) {
    super('Rate limit exceeded', 'RATE_LIMITED', 429, { retryAfter });
    this.name = 'RateLimitError';
  }
}
