/**
 * PIVT Discrepancy Detection Components
 */

export { DiscrepancyDetector } from './DiscrepancyDetector';
export { DiscrepancySummaryWidget } from './DiscrepancySummaryWidget';
export { DiscrepancyDiffView, DiscrepancyDiffPreview } from './DiscrepancyDiffView';
export { useDiscrepancyStore } from '@/stores/discrepancyStore';
export type { 
  Discrepancy, 
  DiscrepancySeverity, 
  DiscrepancyCategory,
  DiscrepancyStats,
} from '@/stores/discrepancyStore';
