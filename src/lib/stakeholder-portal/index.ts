/**
 * Stakeholder Portal Library
 */

export {
  generateMagicLink,
  validateMagicLink,
  markLinkUsed,
  revokeMagicLink,
  getLinksForDeal,
  generateBulkMagicLinks,
  generateMagicLinkEmail,
} from './magicLinks';

export type {
  MagicLinkConfig,
  StakeholderPrefill,
  MagicLink,
} from './magicLinks';

export {
  performOFACScreening,
  performBatchScreening,
  isHighRiskCountry,
  getScreeningStatusBadge,
  generateComplianceReport,
} from './ofacScreening';

export type {
  OFACScreeningResult,
  OFACMatch,
  ScreeningRequest,
} from './ofacScreening';
