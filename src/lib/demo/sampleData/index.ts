/**
 * PIVT Sample Data Index
 * 
 * This module exports all mock deal data for the PIVT platform.
 * Deals are modeled after real upper middle market transactions
 * from SEC filings and public announcements.
 */

// Export the original apex deal for backwards compatibility
export * from './apexDeal';
export * from './additionalDeals';
export * from './enhancedDeals';

// Export the new real-world based deals
export * from './realWorldDeals';
export * from './beaconDeal';
export * from './cipherDeal';

// Import all deals for aggregation
import { PROJECT_ATLAS, ATLAS_SUMMARY, RealWorldDeal } from './realWorldDeals';
import { PROJECT_BEACON, BEACON_SUMMARY } from './beaconDeal';
import { PROJECT_CIPHER, CIPHER_SUMMARY } from './cipherDeal';

// Aggregate all deals
export const ALL_DEALS: RealWorldDeal[] = [
  PROJECT_ATLAS,
  PROJECT_BEACON,
  PROJECT_CIPHER,
];

// Export individual deals
export { PROJECT_ATLAS, PROJECT_BEACON, PROJECT_CIPHER };

// Export summaries
export { ATLAS_SUMMARY, BEACON_SUMMARY, CIPHER_SUMMARY };

// Helper functions
export const getAllDeals = (): RealWorldDeal[] => ALL_DEALS;

export const getDealByCodeFromAll = (code: string): RealWorldDeal | undefined => {
  return ALL_DEALS.find(deal => deal.code === code);
};

export const getDealByIdFromAll = (id: string): RealWorldDeal | undefined => {
  return ALL_DEALS.find(deal => deal.id === id);
};

// Summary statistics
export const DEALS_SUMMARY = {
  totalDeals: ALL_DEALS.length,
  totalValue: ALL_DEALS.reduce((sum, deal) => sum + deal.totalValue, 0),
  totalParties: ALL_DEALS.reduce((sum, deal) => sum + deal.parties.length, 0),
  totalDocuments: ALL_DEALS.reduce((sum, deal) => sum + deal.documents.length, 0),
  totalCapTableEntries: ALL_DEALS.reduce((sum, deal) => sum + deal.capTable.length, 0),
  byType: ALL_DEALS.reduce((acc, deal) => {
    acc[deal.type] = (acc[deal.type] || 0) + 1;
    return acc;
  }, {} as Record<string, number>),
  byStatus: ALL_DEALS.reduce((acc, deal) => {
    acc[deal.status] = (acc[deal.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>),
};

// Deal cards summary for UI display
export const DEAL_CARDS = ALL_DEALS.map(deal => ({
  id: deal.id,
  name: deal.name,
  code: deal.code,
  type: deal.type,
  status: deal.status,
  totalValue: deal.totalValue,
  readyToDisburse: deal.readyToDisburse,
  readyPercentage: deal.readyPercentage,
  closingDate: deal.closingDate,
  partiesCount: deal.parties.length,
  documentsCount: deal.documents.length,
  sector: deal.sector,
}));
