/**
 * PIVT 2.0 Ontology UI
 * Export all components and utilities
 */

// Main canvas
export { OntologyCanvas, default as OntologyCanvasDefault } from './OntologyCanvas';

// Components
export { Header } from './components/Header';
export { Sidebar } from './components/Sidebar';
export { DetailPanel } from './components/DetailPanel';
export { CommandPalette } from './components/CommandPalette';

// Node types - updated to match new node components
export { 
  nodeTypes, 
  FundNode, 
  DealNode, 
  StakeholderNode,
  KYCBundleNode,
  KYCCheckNode,
  WaterfallNode,
  TrancheNode,
  DistributionNode,
  PaymentNode,
} from './nodes';

// Store
export {
  useOntologyGraphStore,
  type EntityType,
  type EntityStatus,
  type StakeholderRole,
  type KYCCheckType,
  type BaseEntity,
  type FundEntity,
  type DealEntity,
  type StakeholderEntity,
  type KYCBundleEntity,
  type KYCCheckEntity,
  type WaterfallEntity,
  type TrancheEntity,
  type DistributionEntity,
  type PaymentEntity,
  type DocumentEntity,
  type AnyEntity,
  type OntologyNodeData,
  type OntologyNode,
  type OntologyEdge,
} from './ontology-graph-store';

// Design tokens
export {
  colors,
  typography,
  shadows,
  glass,
  animations,
  layout,
  zoomLevels,
  getStatusColor,
  getEntityColor,
  getZoomLevel,
  formatCurrency,
} from './design-tokens';
