/**
 * Enterprise Validation Schemas
 * 
 * Comprehensive Zod schemas for all domain entities.
 * These schemas ensure data integrity throughout the application.
 */

import { z } from 'zod';

// ============================================================================
// COMMON SCHEMAS
// ============================================================================

export const UUIDSchema = z.string().uuid('Invalid UUID format');

export const EmailSchema = z
  .string()
  .email('Invalid email format')
  .max(255, 'Email must be less than 255 characters')
  .transform((email) => email.toLowerCase().trim());

export const PhoneSchema = z
  .string()
  .regex(/^\+?[\d\s\-()]+$/, 'Invalid phone number format')
  .min(10, 'Phone number must be at least 10 digits')
  .max(20, 'Phone number must be less than 20 characters')
  .transform((phone) => phone.replace(/\s/g, ''));

export const URLSchema = z
  .string()
  .url('Invalid URL format')
  .max(2048, 'URL must be less than 2048 characters');

export const DateSchema = z.coerce.date();

export const DateStringSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format');

export const TimestampSchema = z.coerce.date();

export const MoneySchema = z
  .number()
  .min(0, 'Amount cannot be negative')
  .max(999999999999.99, 'Amount exceeds maximum allowed value')
  .transform((val) => Math.round(val * 100) / 100); // Round to 2 decimal places

export const PercentageSchema = z
  .number()
  .min(0, 'Percentage cannot be negative')
  .max(100, 'Percentage cannot exceed 100')
  .transform((val) => Math.round(val * 10000) / 10000); // 4 decimal precision

export const OwnershipPercentageSchema = z
  .number()
  .min(0, 'Ownership cannot be negative')
  .max(100, 'Ownership cannot exceed 100%')
  .transform((val) => Math.round(val * 1000000) / 1000000); // 6 decimal precision

export const PositiveIntegerSchema = z
  .number()
  .int('Must be a whole number')
  .positive('Must be a positive number');

export const NonNegativeIntegerSchema = z
  .number()
  .int('Must be a whole number')
  .nonnegative('Cannot be negative');

// ============================================================================
// ADDRESS SCHEMA
// ============================================================================

export const AddressSchema = z.object({
  street1: z.string().min(1, 'Street address is required').max(255),
  street2: z.string().max(255).optional(),
  city: z.string().min(1, 'City is required').max(100),
  state: z.string().min(1, 'State is required').max(100),
  postalCode: z.string().min(1, 'Postal code is required').max(20),
  country: z.string().min(2, 'Country is required').max(100).default('United States'),
});

export type Address = z.infer<typeof AddressSchema>;

// ============================================================================
// BANK ACCOUNT SCHEMA
// ============================================================================

export const BankAccountSchema = z.object({
  accountHolderName: z.string().min(1, 'Account holder name is required').max(255),
  bankName: z.string().min(1, 'Bank name is required').max(255),
  accountNumber: z
    .string()
    .min(4, 'Account number must be at least 4 digits')
    .max(17, 'Account number must be less than 17 digits')
    .regex(/^\d+$/, 'Account number must contain only digits'),
  routingNumber: z
    .string()
    .length(9, 'Routing number must be exactly 9 digits')
    .regex(/^\d+$/, 'Routing number must contain only digits'),
  accountType: z.enum(['checking', 'savings'], {
    errorMap: () => ({ message: 'Account type must be checking or savings' }),
  }),
  isVerified: z.boolean().default(false),
  verifiedAt: TimestampSchema.optional(),
});

export type BankAccount = z.infer<typeof BankAccountSchema>;

// ============================================================================
// STAKEHOLDER SCHEMAS
// ============================================================================

export const StakeholderTypeSchema = z.enum([
  'individual',
  'entity',
  'trust',
  'estate',
  'partnership',
  'llc',
  'corporation',
  'other',
]);

export const StakeholderStatusSchema = z.enum([
  'pending',
  'active',
  'verified',
  'suspended',
  'inactive',
]);

export const KYCStatusSchema = z.enum([
  'not_started',
  'in_progress',
  'pending_review',
  'approved',
  'rejected',
  'expired',
]);

export const StakeholderSchema = z.object({
  id: UUIDSchema.optional(),
  dealId: UUIDSchema,
  type: StakeholderTypeSchema,
  status: StakeholderStatusSchema.default('pending'),
  
  // Identity
  name: z.string().min(1, 'Name is required').max(255),
  legalName: z.string().max(255).optional(),
  displayName: z.string().max(255).optional(),
  
  // Contact
  email: EmailSchema.optional(),
  phone: PhoneSchema.optional(),
  address: AddressSchema.optional(),
  
  // Tax Information
  taxId: z
    .string()
    .regex(/^\d{2}-\d{7}$|^\d{3}-\d{2}-\d{4}$/, 'Invalid tax ID format (EIN or SSN)')
    .optional(),
  taxIdType: z.enum(['ein', 'ssn', 'itin', 'foreign']).optional(),
  
  // Ownership
  ownershipPercentage: OwnershipPercentageSchema,
  shareClass: z.string().max(100).optional(),
  numberOfShares: NonNegativeIntegerSchema.optional(),
  vestingSchedule: z.string().max(500).optional(),
  
  // Banking
  bankAccount: BankAccountSchema.optional(),
  
  // KYC/AML
  kycStatus: KYCStatusSchema.default('not_started'),
  kycCompletedAt: TimestampSchema.optional(),
  kycExpiresAt: TimestampSchema.optional(),
  
  // Metadata
  notes: z.string().max(5000).optional(),
  tags: z.array(z.string().max(50)).max(20).optional(),
  customFields: z.record(z.string(), z.unknown()).optional(),
  
  // Timestamps
  createdAt: TimestampSchema.optional(),
  updatedAt: TimestampSchema.optional(),
});

export type Stakeholder = z.infer<typeof StakeholderSchema>;

export const StakeholderCreateSchema = StakeholderSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const StakeholderUpdateSchema = StakeholderSchema.partial().required({
  id: true,
});

// ============================================================================
// DEAL SCHEMAS
// ============================================================================

export const DealTypeSchema = z.enum([
  'acquisition',
  'merger',
  'divestiture',
  'recapitalization',
  'secondary',
  'ipo',
  'spac',
  'other',
]);

export const DealStatusSchema = z.enum([
  'draft',
  'active',
  'pending_approval',
  'approved',
  'closing',
  'closed',
  'cancelled',
  'on_hold',
]);

export const DealSchema = z.object({
  id: UUIDSchema.optional(),
  organizationId: UUIDSchema,
  
  // Basic Info
  name: z.string().min(1, 'Deal name is required').max(255),
  description: z.string().max(5000).optional(),
  type: DealTypeSchema,
  status: DealStatusSchema.default('draft'),
  
  // Financial
  totalConsideration: MoneySchema,
  currency: z.string().length(3).default('USD'),
  escrowAmount: MoneySchema.optional(),
  escrowReleaseDate: DateSchema.optional(),
  
  // Dates
  announcementDate: DateSchema.optional(),
  signingDate: DateSchema.optional(),
  expectedCloseDate: DateSchema.optional(),
  actualCloseDate: DateSchema.optional(),
  
  // Parties
  buyerName: z.string().max(255).optional(),
  sellerName: z.string().max(255).optional(),
  targetCompanyName: z.string().max(255).optional(),
  
  // Legal
  governingLaw: z.string().max(100).optional(),
  jurisdiction: z.string().max(100).optional(),
  
  // Settings
  requireDualApproval: z.boolean().default(false),
  autoCalculateWaterfall: z.boolean().default(true),
  
  // Metadata
  tags: z.array(z.string().max(50)).max(20).optional(),
  customFields: z.record(z.string(), z.unknown()).optional(),
  
  // Timestamps
  createdAt: TimestampSchema.optional(),
  updatedAt: TimestampSchema.optional(),
  createdBy: UUIDSchema.optional(),
});

export type Deal = z.infer<typeof DealSchema>;

export const DealCreateSchema = DealSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const DealUpdateSchema = DealSchema.partial().required({
  id: true,
});

// ============================================================================
// PAYMENT SCHEMAS
// ============================================================================

export const PaymentStatusSchema = z.enum([
  'pending',
  'approved',
  'processing',
  'completed',
  'failed',
  'cancelled',
  'reversed',
]);

export const PaymentMethodSchema = z.enum([
  'wire',
  'ach',
  'check',
  'escrow',
  'other',
]);

export const PaymentSchema = z.object({
  id: UUIDSchema.optional(),
  dealId: UUIDSchema,
  stakeholderId: UUIDSchema,
  
  // Amount
  amount: MoneySchema,
  currency: z.string().length(3).default('USD'),
  
  // Status
  status: PaymentStatusSchema.default('pending'),
  
  // Method
  method: PaymentMethodSchema,
  
  // Banking
  sourceBankAccount: BankAccountSchema.optional(),
  destinationBankAccount: BankAccountSchema.optional(),
  
  // Reference
  referenceNumber: z.string().max(100).optional(),
  externalId: z.string().max(255).optional(),
  
  // Dates
  scheduledDate: DateSchema.optional(),
  processedDate: DateSchema.optional(),
  completedDate: DateSchema.optional(),
  
  // Approval
  approvedBy: UUIDSchema.optional(),
  approvedAt: TimestampSchema.optional(),
  
  // Notes
  memo: z.string().max(500).optional(),
  internalNotes: z.string().max(2000).optional(),
  
  // Timestamps
  createdAt: TimestampSchema.optional(),
  updatedAt: TimestampSchema.optional(),
});

export type Payment = z.infer<typeof PaymentSchema>;

export const PaymentCreateSchema = PaymentSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// ============================================================================
// DOCUMENT SCHEMAS
// ============================================================================

export const DocumentTypeSchema = z.enum([
  'cap_table',
  'merger_agreement',
  'stock_purchase_agreement',
  'letter_of_transmittal',
  'w9',
  'w8ben',
  'bank_verification',
  'kyc_document',
  'other',
]);

export const DocumentStatusSchema = z.enum([
  'uploaded',
  'processing',
  'processed',
  'verified',
  'rejected',
  'archived',
]);

export const DocumentSchema = z.object({
  id: UUIDSchema.optional(),
  dealId: UUIDSchema.optional(),
  stakeholderId: UUIDSchema.optional(),
  
  // File Info
  name: z.string().min(1, 'Document name is required').max(255),
  type: DocumentTypeSchema,
  mimeType: z.string().max(100),
  size: PositiveIntegerSchema.max(104857600, 'File size cannot exceed 100MB'),
  
  // Storage
  storageKey: z.string().max(500),
  storageProvider: z.enum(['supabase', 's3', 'azure', 'gcs']).default('supabase'),
  
  // Status
  status: DocumentStatusSchema.default('uploaded'),
  
  // Processing
  extractedData: z.record(z.string(), z.unknown()).optional(),
  processingErrors: z.array(z.string()).optional(),
  
  // Verification
  verifiedBy: UUIDSchema.optional(),
  verifiedAt: TimestampSchema.optional(),
  
  // Metadata
  tags: z.array(z.string().max(50)).max(20).optional(),
  
  // Timestamps
  createdAt: TimestampSchema.optional(),
  updatedAt: TimestampSchema.optional(),
  uploadedBy: UUIDSchema.optional(),
});

export type Document = z.infer<typeof DocumentSchema>;

// ============================================================================
// WATERFALL SCHEMAS
// ============================================================================

export const WaterfallTierTypeSchema = z.enum([
  'liquidation_preference',
  'participation',
  'common',
  'carveout',
  'escrow',
  'expense',
  'other',
]);

export const WaterfallTierSchema = z.object({
  id: UUIDSchema.optional(),
  name: z.string().min(1, 'Tier name is required').max(255),
  type: WaterfallTierTypeSchema,
  priority: PositiveIntegerSchema,
  
  // Allocation
  allocationMethod: z.enum(['pro_rata', 'fixed', 'percentage', 'formula']),
  allocationValue: z.number().optional(),
  allocationFormula: z.string().max(1000).optional(),
  
  // Caps
  capAmount: MoneySchema.optional(),
  capMultiple: z.number().min(0).max(100).optional(),
  
  // Participation
  participationRate: PercentageSchema.optional(),
  participationCap: MoneySchema.optional(),
  
  // Stakeholders
  eligibleStakeholders: z.array(UUIDSchema).optional(),
  eligibleShareClasses: z.array(z.string()).optional(),
});

export type WaterfallTier = z.infer<typeof WaterfallTierSchema>;

export const WaterfallConfigSchema = z.object({
  id: UUIDSchema.optional(),
  dealId: UUIDSchema,
  name: z.string().min(1, 'Waterfall name is required').max(255),
  description: z.string().max(2000).optional(),
  
  // Configuration
  tiers: z.array(WaterfallTierSchema).min(1, 'At least one tier is required'),
  
  // Settings
  roundingMethod: z.enum(['floor', 'ceil', 'round', 'banker']).default('round'),
  roundingPrecision: z.number().int().min(0).max(6).default(2),
  
  // Status
  isActive: z.boolean().default(true),
  isApproved: z.boolean().default(false),
  approvedBy: UUIDSchema.optional(),
  approvedAt: TimestampSchema.optional(),
  
  // Timestamps
  createdAt: TimestampSchema.optional(),
  updatedAt: TimestampSchema.optional(),
});

export type WaterfallConfig = z.infer<typeof WaterfallConfigSchema>;

export const WaterfallResultSchema = z.object({
  stakeholderId: UUIDSchema,
  stakeholderName: z.string(),
  tierAllocations: z.array(z.object({
    tierId: UUIDSchema,
    tierName: z.string(),
    amount: MoneySchema,
  })),
  totalAllocation: MoneySchema,
  ownershipPercentage: OwnershipPercentageSchema,
  effectivePercentage: PercentageSchema,
});

export type WaterfallResult = z.infer<typeof WaterfallResultSchema>;

// ============================================================================
// USER SCHEMAS
// ============================================================================

export const UserRoleSchema = z.enum([
  'super_admin',
  'org_admin',
  'deal_lead',
  'deal_manager',
  'analyst',
  'viewer',
  'external_counsel',
  'stakeholder',
]);

export const UserSchema = z.object({
  id: UUIDSchema.optional(),
  email: EmailSchema,
  firstName: z.string().min(1, 'First name is required').max(100),
  lastName: z.string().min(1, 'Last name is required').max(100),
  role: UserRoleSchema.default('viewer'),
  organizationId: UUIDSchema.optional(),
  
  // Profile
  phone: PhoneSchema.optional(),
  title: z.string().max(100).optional(),
  department: z.string().max(100).optional(),
  
  // Settings
  isActive: z.boolean().default(true),
  mfaEnabled: z.boolean().default(false),
  
  // Timestamps
  createdAt: TimestampSchema.optional(),
  updatedAt: TimestampSchema.optional(),
  lastLoginAt: TimestampSchema.optional(),
});

export type User = z.infer<typeof UserSchema>;

// ============================================================================
// ORGANIZATION SCHEMAS
// ============================================================================

export const OrganizationSchema = z.object({
  id: UUIDSchema.optional(),
  name: z.string().min(1, 'Organization name is required').max(255),
  legalName: z.string().max(255).optional(),
  
  // Contact
  email: EmailSchema.optional(),
  phone: PhoneSchema.optional(),
  website: URLSchema.optional(),
  address: AddressSchema.optional(),
  
  // Settings
  timezone: z.string().max(50).default('America/New_York'),
  dateFormat: z.string().max(20).default('MM/DD/YYYY'),
  currency: z.string().length(3).default('USD'),
  
  // Subscription
  plan: z.enum(['free', 'starter', 'professional', 'enterprise']).default('free'),
  planExpiresAt: TimestampSchema.optional(),
  
  // Timestamps
  createdAt: TimestampSchema.optional(),
  updatedAt: TimestampSchema.optional(),
});

export type Organization = z.infer<typeof OrganizationSchema>;

// ============================================================================
// API REQUEST/RESPONSE SCHEMAS
// ============================================================================

export const PaginationSchema = z.object({
  page: PositiveIntegerSchema.default(1),
  pageSize: z.number().int().min(1).max(100).default(20),
  sortBy: z.string().max(50).optional(),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export type Pagination = z.infer<typeof PaginationSchema>;

export const SearchSchema = z.object({
  query: z.string().max(255).optional(),
  filters: z.record(z.string(), z.unknown()).optional(),
}).merge(PaginationSchema);

export type Search = z.infer<typeof SearchSchema>;

export const ApiResponseSchema = <T extends z.ZodType>(dataSchema: T) =>
  z.object({
    success: z.boolean(),
    data: dataSchema.optional(),
    error: z.object({
      code: z.string(),
      message: z.string(),
      details: z.record(z.string(), z.unknown()).optional(),
    }).optional(),
    meta: z.object({
      page: z.number().optional(),
      pageSize: z.number().optional(),
      total: z.number().optional(),
      hasMore: z.boolean().optional(),
    }).optional(),
  });

// ============================================================================
// BULK OPERATION SCHEMAS
// ============================================================================

export const BulkCreateStakeholdersSchema = z.object({
  dealId: UUIDSchema,
  stakeholders: z.array(StakeholderCreateSchema).min(1).max(1000),
  skipValidation: z.boolean().default(false),
  continueOnError: z.boolean().default(false),
});

export const BulkUpdateStakeholdersSchema = z.object({
  updates: z.array(StakeholderUpdateSchema).min(1).max(1000),
  skipValidation: z.boolean().default(false),
  continueOnError: z.boolean().default(false),
});

export const BulkPaymentSchema = z.object({
  dealId: UUIDSchema,
  payments: z.array(PaymentCreateSchema).min(1).max(1000),
  requireApproval: z.boolean().default(true),
});
