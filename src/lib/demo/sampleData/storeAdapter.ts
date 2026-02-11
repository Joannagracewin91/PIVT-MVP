/**
 * Store Adapter - Converts Enhanced Deal Data to pivtStore Format
 * 
 * This module transforms the comprehensive real-world deal data
 * into the format expected by the pivtStore for use throughout the platform.
 */

import { PROJECT_ATLAS, RealWorldDeal, DealParty, DealDocument, CapTableEntry, WaterfallTier as RealWaterfallTier } from './realWorldDeals';
import { PROJECT_BEACON } from './beaconDeal';
import { PROJECT_CIPHER } from './cipherDeal';

// Import store types (we'll define compatible interfaces)
export interface StoreDeal {
  id: string;
  name: string;
  codeName: string;
  consideration: number;
  status: 'drafting' | 'diligence' | 'closing' | 'completed' | 'terminated';
  closingDate?: string;
  stakeholderCount: number;
  documentCount: number;
  readyPercentage: number;
  buyer?: string;
  seller?: string;
  escrowAgent?: string;
  description?: string;
  // Enhanced fields
  type?: string;
  subType?: string;
  sector?: string;
  targetCompany?: string;
  enterpriseValue?: number;
  ltmRevenue?: number;
  ltmEbitda?: number;
  ebitdaMultiple?: number;
}

export interface StoreStakeholder {
  id: string;
  name: string;
  type: 'buyer' | 'seller' | 'shareholder' | 'advisor' | 'escrow_agent' | 'founder' | 'investor' | 'counsel' | 'lender' | 'agent';
  amount: number;
  status: 'verified' | 'pending' | 'blocked';
  email: string;
  phone?: string;
  kycComplete: boolean;
  bankConnected: boolean;
  missing?: string[];
  dealId: string;
  role?: string;
  company?: string;
  address?: string;
  bankName?: string;
  accountLast4?: string;
  // Enhanced fields
  category?: string;
  jurisdiction?: string;
  ownershipPercentage?: number;
}

export interface StoreDocument {
  id: string;
  name: string;
  type: 'agreement' | 'kyc' | 'wire' | 'tax' | 'cap_table' | 'escrow' | 'other' | 'disclosure' | 'corporate' | 'due_diligence' | 'regulatory' | 'financing';
  status: 'verified' | 'pending' | 'missing' | 'rejected' | 'draft' | 'executed' | 'filed';
  uploadedAt?: string;
  stakeholderId?: string;
  dealId: string;
  size?: string;
  confidence?: number;
  extractedData?: Record<string, unknown>;
  // Enhanced fields
  category?: string;
  subcategory?: string;
  pages?: number;
  version?: string;
  description?: string;
}

export interface StorePayment {
  id: string;
  recipientId: string;
  recipientName: string;
  amount: number;
  status: 'pending' | 'approved' | 'processing' | 'completed' | 'failed' | 'kyc_pending';
  tier: number;
  tierName?: string;
  approvedAt?: string;
  approvedBy?: string;
  dealId: string;
  bankName?: string;
  accountLast4?: string;
  wireRef?: string;
  scheduledDate?: string;
}

export interface StoreWaterfallTier {
  id: string;
  name: string;
  order: number;
  amount: number;
  percentage: number;
  status: 'ready' | 'pending' | 'blocked' | 'complete';
  recipients: string[];
  dealId: string;
  // Enhanced fields
  type?: string;
  description?: string;
  paymentMethod?: string;
  expectedPaymentDate?: string;
}

// Status mapping
function mapDealStatus(status: string): 'drafting' | 'diligence' | 'closing' | 'completed' | 'terminated' {
  switch (status) {
    case 'setup': return 'drafting';
    case 'active': return 'closing';
    case 'ready': return 'closing';
    case 'closed': return 'completed';
    default: return 'diligence';
  }
}

function mapKycStatus(status: string): 'verified' | 'pending' | 'blocked' {
  switch (status) {
    case 'verified': return 'verified';
    case 'pending': return 'pending';
    case 'flagged': return 'blocked';
    case 'failed': return 'blocked';
    case 'not_started': return 'pending';
    default: return 'pending';
  }
}

function mapDocStatus(status: string): 'verified' | 'pending' | 'missing' | 'rejected' | 'draft' | 'executed' | 'filed' {
  switch (status) {
    case 'executed': return 'executed';
    case 'filed': return 'filed';
    case 'final': return 'verified';
    case 'review': return 'pending';
    case 'draft': return 'draft';
    default: return 'pending';
  }
}

function mapDocType(category: string): StoreDocument['type'] {
  switch (category) {
    case 'transaction': return 'agreement';
    case 'disclosure': return 'disclosure';
    case 'corporate': return 'corporate';
    case 'due_diligence': return 'due_diligence';
    case 'financial': return 'cap_table';
    case 'legal': return 'agreement';
    case 'regulatory': return 'regulatory';
    case 'perfection': return 'wire';
    case 'financing': return 'financing';
    case 'tax': return 'tax';
    case 'employment': return 'agreement';
    default: return 'other';
  }
}

function mapPartyType(type: string): StoreStakeholder['type'] {
  switch (type) {
    case 'buyer': return 'buyer';
    case 'seller': return 'seller';
    case 'target': return 'seller';
    case 'lender': return 'lender';
    case 'agent': return 'agent';
    case 'counsel': return 'counsel';
    case 'advisor': return 'advisor';
    case 'consultant': return 'advisor';
    case 'investor': return 'investor';
    case 'guarantor': return 'shareholder';
    case 'escrow_agent': return 'escrow_agent';
    case 'paying_agent': return 'agent';
    default: return 'advisor';
  }
}

function mapWaterfallStatus(status: string): 'ready' | 'pending' | 'blocked' | 'complete' {
  switch (status) {
    case 'verified': return 'ready';
    case 'active': return 'ready';
    case 'pending': return 'pending';
    case 'blocked': return 'blocked';
    case 'complete': return 'complete';
    default: return 'pending';
  }
}

// Convert a RealWorldDeal to StoreDeal
export function convertDeal(deal: RealWorldDeal): StoreDeal {
  return {
    id: deal.code.toLowerCase(),
    name: deal.name,
    codeName: deal.code,
    consideration: deal.totalValue,
    status: mapDealStatus(deal.status),
    closingDate: deal.closingDate,
    stakeholderCount: deal.parties.length,
    documentCount: deal.documents.length,
    readyPercentage: deal.readyPercentage,
    buyer: deal.buyer.name,
    seller: deal.targetCompany.name,
    escrowAgent: deal.parties.find(p => p.type === 'escrow_agent' || p.role.toLowerCase().includes('escrow'))?.name,
    description: deal.description,
    type: deal.type,
    subType: deal.subType,
    sector: deal.sector,
    targetCompany: deal.targetCompany.legalName,
    enterpriseValue: deal.financials.enterpriseValue,
    ltmRevenue: deal.financials.ltmRevenue,
    ltmEbitda: deal.financials.ltmEbitda,
    ebitdaMultiple: deal.financials.ebitdaMultiple,
  };
}

// Convert DealParty to StoreStakeholder
export function convertParty(party: DealParty, dealId: string, capTableEntry?: CapTableEntry): StoreStakeholder {
  const amount = capTableEntry?.netProceeds || 0;
  return {
    id: party.id,
    name: party.name,
    type: mapPartyType(party.type),
    amount,
    status: mapKycStatus(party.kycStatus),
    email: party.contactEmail || `contact@${party.name.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`,
    phone: party.contactPhone,
    kycComplete: party.kycStatus === 'verified',
    bankConnected: capTableEntry?.bankVerified || party.kycStatus === 'verified',
    dealId,
    role: party.role,
    company: party.legalName,
    address: party.address,
    category: party.category,
    jurisdiction: party.jurisdiction,
    ownershipPercentage: party.ownershipPercentage || capTableEntry?.ownershipPercentage,
    missing: party.kycStatus !== 'verified' ? ['KYC Documentation'] : undefined,
  };
}

// Convert CapTableEntry to StoreStakeholder
export function convertCapTableEntry(entry: CapTableEntry, dealId: string): StoreStakeholder {
  return {
    id: entry.id,
    name: entry.name,
    type: entry.type === 'founder' ? 'founder' : entry.type === 'executive' ? 'founder' : entry.type === 'institutional' ? 'investor' : 'shareholder',
    amount: entry.netProceeds,
    status: mapKycStatus(entry.kycStatus),
    email: `${entry.name.toLowerCase().replace(/[^a-z0-9]/g, '')}@company.com`,
    kycComplete: entry.kycStatus === 'verified',
    bankConnected: entry.bankVerified,
    dealId,
    role: entry.role || entry.type,
    company: entry.legalName,
    ownershipPercentage: entry.ownershipPercentage,
    missing: entry.kycStatus !== 'verified' ? ['KYC Documentation', 'Bank Verification'] : undefined,
  };
}

// Convert DealDocument to StoreDocument
export function convertDocument(doc: DealDocument, dealId: string): StoreDocument {
  return {
    id: doc.id,
    name: doc.name,
    type: mapDocType(doc.category),
    status: mapDocStatus(doc.status),
    uploadedAt: doc.uploadedDate,
    dealId,
    size: `${Math.round(doc.pages * 0.15 * 10) / 10} MB`,
    confidence: doc.status === 'executed' || doc.status === 'final' ? 98 : doc.status === 'filed' ? 95 : 85,
    category: doc.category,
    subcategory: doc.subcategory,
    pages: doc.pages,
    version: doc.version,
    description: doc.description,
  };
}

// Convert WaterfallTier to StoreWaterfallTier
export function convertWaterfallTier(tier: RealWaterfallTier, dealId: string): StoreWaterfallTier {
  return {
    id: tier.id,
    name: tier.name,
    order: tier.priority,
    amount: tier.amount,
    percentage: tier.percentage,
    status: mapWaterfallStatus(tier.status),
    recipients: Array(tier.recipients).fill('').map((_, i) => `recipient-${tier.id}-${i}`),
    dealId,
    type: tier.type,
    description: tier.description,
    paymentMethod: tier.paymentMethod,
    expectedPaymentDate: tier.expectedPaymentDate,
  };
}

// Generate payments from cap table and waterfall
export function generatePayments(deal: RealWorldDeal, dealId: string): StorePayment[] {
  const payments: StorePayment[] = [];
  
  deal.capTable.forEach((entry, index) => {
    const tier = deal.waterfall.find(t => 
      t.type === 'common' || 
      (t.type === 'preferred' && entry.securityType.startsWith('preferred'))
    );
    
    payments.push({
      id: `pay-${dealId}-${index}`,
      recipientId: entry.id,
      recipientName: entry.name,
      amount: entry.netProceeds,
      status: entry.kycStatus === 'verified' && entry.bankVerified ? 'approved' : 
              entry.kycStatus === 'verified' ? 'pending' : 'kyc_pending',
      tier: tier?.priority || 5,
      tierName: tier?.name || 'Common Equity',
      dealId,
      bankName: entry.bankVerified ? 'Verified Bank' : undefined,
      accountLast4: entry.bankVerified ? '****' : undefined,
    });
  });
  
  return payments;
}

// Convert full deal with all related data
export function convertFullDeal(deal: RealWorldDeal): {
  deal: StoreDeal;
  stakeholders: StoreStakeholder[];
  documents: StoreDocument[];
  waterfallTiers: StoreWaterfallTier[];
  payments: StorePayment[];
} {
  const dealId = deal.code.toLowerCase();
  
  // Convert parties to stakeholders
  const partyStakeholders = deal.parties.map(party => {
    const capEntry = deal.capTable.find(c => 
      c.name.toLowerCase().includes(party.name.toLowerCase().split(' ')[0]) ||
      party.name.toLowerCase().includes(c.name.toLowerCase().split(' ')[0])
    );
    return convertParty(party, dealId, capEntry);
  });
  
  // Convert cap table entries that aren't already parties
  const capTableStakeholders = deal.capTable
    .filter(entry => !partyStakeholders.some(p => 
      p.name.toLowerCase().includes(entry.name.toLowerCase().split(' ')[0]) ||
      entry.name.toLowerCase().includes(p.name.toLowerCase().split(' ')[0])
    ))
    .map(entry => convertCapTableEntry(entry, dealId));
  
  return {
    deal: convertDeal(deal),
    stakeholders: [...partyStakeholders, ...capTableStakeholders],
    documents: deal.documents.map(doc => convertDocument(doc, dealId)),
    waterfallTiers: deal.waterfall.map(tier => convertWaterfallTier(tier, dealId)),
    payments: generatePayments(deal, dealId),
  };
}

// Export all converted deals
export const CONVERTED_ATLAS = convertFullDeal(PROJECT_ATLAS);
export const CONVERTED_BEACON = convertFullDeal(PROJECT_BEACON);
export const CONVERTED_CIPHER = convertFullDeal(PROJECT_CIPHER);

// Aggregate all data for store initialization
export const ALL_STORE_DEALS: StoreDeal[] = [
  CONVERTED_ATLAS.deal,
  CONVERTED_BEACON.deal,
  CONVERTED_CIPHER.deal,
];

export const ALL_STORE_STAKEHOLDERS: StoreStakeholder[] = [
  ...CONVERTED_ATLAS.stakeholders,
  ...CONVERTED_BEACON.stakeholders,
  ...CONVERTED_CIPHER.stakeholders,
];

export const ALL_STORE_DOCUMENTS: StoreDocument[] = [
  ...CONVERTED_ATLAS.documents,
  ...CONVERTED_BEACON.documents,
  ...CONVERTED_CIPHER.documents,
];

export const ALL_STORE_WATERFALL_TIERS: StoreWaterfallTier[] = [
  ...CONVERTED_ATLAS.waterfallTiers,
  ...CONVERTED_BEACON.waterfallTiers,
  ...CONVERTED_CIPHER.waterfallTiers,
];

export const ALL_STORE_PAYMENTS: StorePayment[] = [
  ...CONVERTED_ATLAS.payments,
  ...CONVERTED_BEACON.payments,
  ...CONVERTED_CIPHER.payments,
];

// Summary statistics
export const STORE_DATA_SUMMARY = {
  totalDeals: ALL_STORE_DEALS.length,
  totalStakeholders: ALL_STORE_STAKEHOLDERS.length,
  totalDocuments: ALL_STORE_DOCUMENTS.length,
  totalWaterfallTiers: ALL_STORE_WATERFALL_TIERS.length,
  totalPayments: ALL_STORE_PAYMENTS.length,
  totalValue: ALL_STORE_DEALS.reduce((sum, d) => sum + d.consideration, 0),
};

console.log('PIVT Store Data Summary:', STORE_DATA_SUMMARY);
