/**
 * PIVT 2.0 Ontology Graph Store
 * Zustand store for managing the ontology graph state
 */

import { create } from 'zustand';
import { Node, Edge, MarkerType } from 'reactflow';

// ═══════════════════════════════════════════════════════════════
// ENTITY TYPES
// ═══════════════════════════════════════════════════════════════

export type EntityType = 
  | 'deal' 
  | 'stakeholder' 
  | 'kyc_bundle'
  | 'kyc_check'
  | 'waterfall'
  | 'tranche'
  | 'distribution'
  | 'payment'
  | 'document' 
  | 'fund';

export type EntityStatus = 'verified' | 'pending' | 'problem' | 'inactive' | 'blocked';

export type StakeholderRole = 
  | 'buyer' 
  | 'seller' 
  | 'target' 
  | 'escrow_agent' 
  | 'paying_agent'
  | 'buyer_counsel'
  | 'seller_counsel'
  | 'lender'
  | 'guarantor'
  | 'indemnitor'
  | 'investor';

export type KYCCheckType = 'id_check' | 'accreditation' | 'ofac_screen' | 'bank_verification';

// Base entity interface
export interface BaseEntity {
  id: string;
  type: EntityType;
  displayName: string;
  status: EntityStatus;
  createdAt: Date;
  updatedAt: Date;
}

// Fund entity
export interface FundEntity extends BaseEntity {
  type: 'fund';
  aum?: number;
  dealCount?: number;
}

// Deal entity
export interface DealEntity extends BaseEntity {
  type: 'deal';
  value: number;
  currency: string;
  closingDate: Date;
  stage: 'diligence' | 'negotiation' | 'closing' | 'post_closing';
  healthScore: number;
}

// Stakeholder entity
export interface StakeholderEntity extends BaseEntity {
  type: 'stakeholder';
  role: StakeholderRole;
  legalName: string;
  paymentEligible: boolean;
  kycComplete: boolean;
  kycBundleId?: string;
}

// KYC Bundle entity
export interface KYCBundleEntity extends BaseEntity {
  type: 'kyc_bundle';
  stakeholderId: string;
  completionPercentage: number;
  checkCount: number;
  passedCount: number;
}

// KYC Check entity
export interface KYCCheckEntity extends BaseEntity {
  type: 'kyc_check';
  checkType: KYCCheckType;
  bundleId: string;
}

// Waterfall entity
export interface WaterfallEntity extends BaseEntity {
  type: 'waterfall';
  dealId: string;
  totalAmount: number;
  distributedAmount: number;
  trancheCount: number;
}

// Tranche entity
export interface TrancheEntity extends BaseEntity {
  type: 'tranche';
  priority: number;
  waterfallId: string;
  amount: number;
  distributedAmount: number;
}

// Distribution entity
export interface DistributionEntity extends BaseEntity {
  type: 'distribution';
  trancheId: string;
  stakeholderId: string;
  allocationPercent: number;
  amount: number;
  requiresKYC: boolean;
  kycComplete: boolean;
}

// Payment entity
export interface PaymentEntity extends BaseEntity {
  type: 'payment';
  amount: number;
  fromId: string;
  toId: string;
  distributionId: string;
}

// Document entity
export interface DocumentEntity extends BaseEntity {
  type: 'document';
  docType: 'contract' | 'amendment' | 'certificate' | 'invoice' | 'receipt';
  extractionConfidence: number;
  pageCount: number;
}

// Money flow entity (legacy support)
export interface MoneyFlowEntity extends BaseEntity {
  type: 'payment';
  amount: number;
  fromId: string;
  toId: string;
  purpose: string;
  distributionId: string;
}

// Discrepancy entity (legacy support)
export interface DiscrepancyEntity extends BaseEntity {
  type: 'document';
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  docType: 'contract' | 'amendment' | 'certificate' | 'invoice' | 'receipt';
  extractionConfidence: number;
  pageCount: number;
}

export type AnyEntity = 
  | FundEntity
  | DealEntity 
  | StakeholderEntity 
  | KYCBundleEntity
  | KYCCheckEntity
  | WaterfallEntity
  | TrancheEntity
  | DistributionEntity
  | PaymentEntity
  | DocumentEntity
  | MoneyFlowEntity
  | DiscrepancyEntity;

// ═══════════════════════════════════════════════════════════════
// EDGE TYPES
// ═══════════════════════════════════════════════════════════════

export type EdgeRelation = 
  | 'party_to'
  | 'requires_verification'
  | 'includes'
  | 'unlocks'
  | 'has_waterfall'
  | 'has_priority'
  | 'distributes_to'
  | 'requires_complete'
  | 'funds';

export interface OntologyEdge {
  id: string;
  source: string;
  target: string;
  relation: EdgeRelation;
  label?: string;
  animated?: boolean;
}

// ═══════════════════════════════════════════════════════════════
// NODE DATA TYPES
// ═══════════════════════════════════════════════════════════════

export interface OntologyNodeData {
  entity: AnyEntity;
  connectionCount?: number;
  primaryMetric?: string;
  secondaryMetric?: string;
  subgraph?: 'deal' | 'kyc' | 'waterfall';
  selected?: boolean;
  focused?: boolean;
}

export type OntologyNode = Node<OntologyNodeData>;

// ═══════════════════════════════════════════════════════════════
// NAVIGATION STATE
// ═══════════════════════════════════════════════════════════════

export interface NavigationState {
  entityId: string | null;
  zoomLevel: number;
  viewport: { x: number; y: number };
}

// ═══════════════════════════════════════════════════════════════
// STORE STATE
// ═══════════════════════════════════════════════════════════════

export interface OntologyGraphState {
  // Viewport state
  zoomLevel: number;
  viewport: { x: number; y: number; zoom: number };
  focusedEntityId: string | null;
  selectedEntityId: string | null;
  hoveredEntityId: string | null;
  
  // Data
  entities: Map<string, AnyEntity>;
  nodes: OntologyNode[];
  edges: OntologyEdge[];
  
  // UI state
  sidebarExpanded: boolean;
  detailPanelEntityId: string | null;
  commandPaletteOpen: boolean;
  xRayMode: boolean;
  searchQuery: string;
  activeSubgraph: 'all' | 'kyc' | 'waterfall';
  showAddDealModal: boolean;
  
  // Navigation
  navigationStack: NavigationState[];
  
  // Actions
  setZoom: (level: number) => void;
  setViewport: (viewport: { x: number; y: number; zoom: number }) => void;
  focusEntity: (id: string | null) => void;
  selectEntity: (id: string | null) => void;
  hoverEntity: (id: string | null) => void;
  toggleSidebar: () => void;
  openDetailPanel: (entityId: string) => void;
  closeDetailPanel: () => void;
  toggleCommandPalette: () => void;
  setXRayMode: (active: boolean) => void;
  setSearchQuery: (query: string) => void;
  setActiveSubgraph: (subgraph: 'all' | 'kyc' | 'waterfall') => void;
  toggleAddDealModal: () => void;
  
  // Data actions
  setEntities: (entities: AnyEntity[]) => void;
  setNodes: (nodes: OntologyNode[]) => void;
  setEdges: (edges: OntologyEdge[]) => void;
  addEntity: (entity: AnyEntity) => void;
  updateEntity: (id: string, updates: Partial<AnyEntity>) => void;
  removeEntity: (id: string) => void;
  addEdge: (edge: OntologyEdge) => void;
  
  // Deal actions
  addNewDeal: (name: string, value: number) => string;
  addStakeholderToDeal: (dealId: string, name: string, role: StakeholderRole) => string;
  initializeKYCForStakeholder: (stakeholderId: string) => void;
  initializeWaterfallForDeal: (dealId: string, tranches: { name: string; priority: number; amount: number }[]) => void;
  completeKYCCheck: (checkId: string) => void;
  processPayment: (distributionId: string) => void;
  
  // Computed
  getEntity: (id: string) => AnyEntity | undefined;
  getEntitiesByType: (type: EntityType) => AnyEntity[];
  getConnectedEntities: (id: string) => AnyEntity[];
  getKYCStatus: (stakeholderId: string) => { complete: boolean; percentage: number };
  
  // Layout
  regenerateLayout: () => void;
  
  // Navigation
  navigateBack: () => void;
  pushNavigation: (state: NavigationState) => void;
  
  // Initialization
  initializeSampleData: () => void;
}

// ═══════════════════════════════════════════════════════════════
// LAYOUT CONSTANTS
// ═══════════════════════════════════════════════════════════════

const LAYOUT = {
  centerX: 600,
  dealY: 100,
  stakeholderY: 300,
  kycBundleY: 480,
  kycCheckY: 640,
  waterfallY: 300,
  trancheY: 480,
  distributionY: 640,
  horizontalGap: 220,
  verticalGap: 160,
};

// ═══════════════════════════════════════════════════════════════
// STORE IMPLEMENTATION
// ═══════════════════════════════════════════════════════════════

export const useOntologyGraphStore = create<OntologyGraphState>((set, get) => ({
  // Initial state
  zoomLevel: 0.6,
  viewport: { x: 0, y: 0, zoom: 0.6 },
  focusedEntityId: null,
  selectedEntityId: null,
  hoveredEntityId: null,
  
  entities: new Map(),
  nodes: [],
  edges: [],
  
  sidebarExpanded: true,
  detailPanelEntityId: null,
  commandPaletteOpen: false,
  xRayMode: false,
  searchQuery: '',
  activeSubgraph: 'all',
  showAddDealModal: false,
  
  navigationStack: [],
  
  // Actions
  setZoom: (level) => set({ zoomLevel: level }),
  setViewport: (viewport) => set({ viewport, zoomLevel: viewport.zoom }),
  focusEntity: (id) => set({ focusedEntityId: id, selectedEntityId: id }),
  selectEntity: (id) => set({ selectedEntityId: id }),
  hoverEntity: (id) => set({ hoveredEntityId: id }),
  toggleSidebar: () => set((s) => ({ sidebarExpanded: !s.sidebarExpanded })),
  openDetailPanel: (entityId) => set({ detailPanelEntityId: entityId, selectedEntityId: entityId }),
  closeDetailPanel: () => set({ detailPanelEntityId: null }),
  toggleCommandPalette: () => set((s) => ({ commandPaletteOpen: !s.commandPaletteOpen })),
  setXRayMode: (active) => set({ xRayMode: active }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setActiveSubgraph: (subgraph) => set({ activeSubgraph: subgraph }),
  toggleAddDealModal: () => set((s) => ({ showAddDealModal: !s.showAddDealModal })),
  
  // Navigation
  navigateBack: () => set((s) => {
    const stack = [...s.navigationStack];
    const prev = stack.pop();
    return {
      navigationStack: stack,
      focusedEntityId: prev?.entityId || null,
      zoomLevel: prev?.zoomLevel || 0.6,
    };
  }),
  
  pushNavigation: (state) => set((s) => ({
    navigationStack: [...s.navigationStack, state],
  })),
  
  // Data actions
  setEntities: (entities) => {
    const map = new Map<string, AnyEntity>();
    entities.forEach((e) => map.set(e.id, e));
    set({ entities: map });
  },
  setNodes: (nodes) => set({ nodes }),
  setEdges: (edges) => set({ edges }),
  
  addEntity: (entity) => {
    const state = get();
    const newEntities = new Map(state.entities);
    newEntities.set(entity.id, entity);
    set({ entities: newEntities });
  },
  
  updateEntity: (id, updates) => {
    const state = get();
    const entity = state.entities.get(id);
    if (entity) {
      const newEntities = new Map(state.entities);
      newEntities.set(id, { ...entity, ...updates, updatedAt: new Date() } as AnyEntity);
      set({ entities: newEntities });
    }
  },
  
  removeEntity: (id) => {
    const state = get();
    const newEntities = new Map(state.entities);
    newEntities.delete(id);
    const newEdges = state.edges.filter(e => e.source !== id && e.target !== id);
    set({ entities: newEntities, edges: newEdges });
  },
  
  addEdge: (edge) => set((s) => ({ edges: [...s.edges, edge] })),
  
  // Deal creation
  addNewDeal: (name, value) => {
    const id = `deal-${Date.now()}`;
    const deal: DealEntity = {
      id,
      type: 'deal',
      displayName: name,
      status: 'pending',
      createdAt: new Date(),
      updatedAt: new Date(),
      value,
      currency: 'USD',
      closingDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      stage: 'diligence',
      healthScore: 50,
    };
    get().addEntity(deal);
    get().regenerateLayout();
    return id;
  },
  
  addStakeholderToDeal: (dealId, name, role) => {
    const id = `stakeholder-${Date.now()}-${role}`;
    const stakeholder: StakeholderEntity = {
      id,
      type: 'stakeholder',
      displayName: name,
      status: 'pending',
      createdAt: new Date(),
      updatedAt: new Date(),
      role,
      legalName: name,
      paymentEligible: false,
      kycComplete: false,
    };
    get().addEntity(stakeholder);
    get().addEdge({
      id: `edge-${dealId}-${id}`,
      source: dealId,
      target: id,
      relation: 'party_to',
      label: role.replace('_', ' '),
    });
    get().regenerateLayout();
    return id;
  },
  
  initializeKYCForStakeholder: (stakeholderId) => {
    const stakeholder = get().entities.get(stakeholderId) as StakeholderEntity;
    if (!stakeholder) return;
    
    const bundleId = `kyc-bundle-${stakeholderId}`;
    const bundle: KYCBundleEntity = {
      id: bundleId,
      type: 'kyc_bundle',
      displayName: `${stakeholder.displayName} KYC`,
      status: 'pending',
      createdAt: new Date(),
      updatedAt: new Date(),
      stakeholderId,
      completionPercentage: 0,
      checkCount: 4,
      passedCount: 0,
    };
    
    get().addEntity(bundle);
    get().updateEntity(stakeholderId, { kycBundleId: bundleId });
    get().addEdge({
      id: `edge-${stakeholderId}-${bundleId}`,
      source: stakeholderId,
      target: bundleId,
      relation: 'requires_verification',
      label: 'requires verification',
    });
    
    // Add checks
    const checkTypes: KYCCheckType[] = ['id_check', 'accreditation', 'ofac_screen', 'bank_verification'];
    const checkNames: Record<KYCCheckType, string> = {
      id_check: 'ID Verification',
      accreditation: 'Accreditation',
      ofac_screen: 'OFAC Screening',
      bank_verification: 'Bank Account',
    };
    
    checkTypes.forEach((checkType) => {
      const checkId = `kyc-check-${bundleId}-${checkType}`;
      get().addEntity({
        id: checkId,
        type: 'kyc_check',
        displayName: checkNames[checkType],
        status: 'pending',
        createdAt: new Date(),
        updatedAt: new Date(),
        checkType,
        bundleId,
      });
      
      get().addEdge({
        id: `edge-${bundleId}-${checkId}`,
        source: bundleId,
        target: checkId,
        relation: 'includes',
        label: 'includes',
      });
    });
    
    get().regenerateLayout();
  },
  
  initializeWaterfallForDeal: (dealId, tranches) => {
    const deal = get().entities.get(dealId) as DealEntity;
    if (!deal) return;
    
    const waterfallId = `waterfall-${dealId}`;
    const totalAmount = tranches.reduce((sum, t) => sum + t.amount, 0);
    
    get().addEntity({
      id: waterfallId,
      type: 'waterfall',
      displayName: `${deal.displayName} Waterfall`,
      status: 'pending',
      createdAt: new Date(),
      updatedAt: new Date(),
      dealId,
      totalAmount,
      distributedAmount: 0,
      trancheCount: tranches.length,
    });
    
    get().addEdge({
      id: `edge-${dealId}-${waterfallId}`,
      source: dealId,
      target: waterfallId,
      relation: 'has_waterfall',
      label: 'has waterfall',
    });
    
    tranches.forEach((t) => {
      const trancheId = `tranche-${waterfallId}-${t.priority}`;
      get().addEntity({
        id: trancheId,
        type: 'tranche',
        displayName: t.name,
        status: 'pending',
        createdAt: new Date(),
        updatedAt: new Date(),
        priority: t.priority,
        waterfallId,
        amount: t.amount,
        distributedAmount: 0,
      });
      
      get().addEdge({
        id: `edge-${waterfallId}-${trancheId}`,
        source: waterfallId,
        target: trancheId,
        relation: 'has_priority',
        label: `priority ${t.priority}`,
      });
    });
    
    get().regenerateLayout();
  },
  
  completeKYCCheck: (checkId) => {
    const check = get().entities.get(checkId) as KYCCheckEntity;
    if (!check) return;
    
    get().updateEntity(checkId, { status: 'verified' });
    
    const bundle = get().entities.get(check.bundleId) as KYCBundleEntity;
    if (!bundle) return;
    
    const passedCount = bundle.passedCount + 1;
    const completionPercentage = Math.round((passedCount / bundle.checkCount) * 100);
    const isComplete = passedCount === bundle.checkCount;
    
    get().updateEntity(check.bundleId, {
      passedCount,
      completionPercentage,
      status: isComplete ? 'verified' : 'pending',
    });
    
    if (isComplete) {
      get().updateEntity(bundle.stakeholderId, {
        kycComplete: true,
        paymentEligible: true,
        status: 'verified',
      });
      
      get().addEdge({
        id: `edge-unlock-${check.bundleId}`,
        source: check.bundleId,
        target: bundle.stakeholderId,
        relation: 'unlocks',
        label: 'unlocks payments',
        animated: true,
      });
    }
    
    get().regenerateLayout();
  },
  
  processPayment: (distributionId) => {
    const dist = get().entities.get(distributionId) as DistributionEntity;
    if (!dist) return;
    
    const stakeholder = get().entities.get(dist.stakeholderId) as StakeholderEntity;
    if (!stakeholder?.kycComplete) return;
    
    const paymentId = `payment-${distributionId}`;
    const payment: PaymentEntity = {
      id: paymentId,
      type: 'payment',
      displayName: `Payment to ${stakeholder.displayName}`,
      status: 'verified',
      createdAt: new Date(),
      updatedAt: new Date(),
      amount: dist.amount,
      fromId: dist.trancheId,
      toId: dist.stakeholderId,
      distributionId,
    };
    
    get().addEntity(payment);
    get().updateEntity(distributionId, { status: 'verified' });
    get().addEdge({
      id: `edge-${paymentId}-${dist.stakeholderId}`,
      source: paymentId,
      target: dist.stakeholderId,
      relation: 'funds',
      label: `$${(dist.amount / 1000000).toFixed(1)}M`,
      animated: true,
    });
    
    get().regenerateLayout();
  },
  
  // Computed
  getEntity: (id) => get().entities.get(id),
  
  getEntitiesByType: (type) => {
    const entities: AnyEntity[] = [];
    get().entities.forEach((e) => {
      if (e.type === type) entities.push(e);
    });
    return entities;
  },
  
  getConnectedEntities: (id) => {
    const state = get();
    const connectedIds = new Set<string>();
    state.edges.forEach((edge) => {
      if (edge.source === id) connectedIds.add(edge.target);
      if (edge.target === id) connectedIds.add(edge.source);
    });
    const connected: AnyEntity[] = [];
    connectedIds.forEach((connId) => {
      const entity = state.entities.get(connId);
      if (entity) connected.push(entity);
    });
    return connected;
  },
  
  getKYCStatus: (stakeholderId) => {
    const stakeholder = get().entities.get(stakeholderId) as StakeholderEntity;
    if (!stakeholder?.kycBundleId) return { complete: false, percentage: 0 };
    const bundle = get().entities.get(stakeholder.kycBundleId) as KYCBundleEntity;
    if (!bundle) return { complete: false, percentage: 0 };
    return { complete: bundle.status === 'verified', percentage: bundle.completionPercentage };
  },
  
  // Layout regeneration
  regenerateLayout: () => {
    const state = get();
    const nodes: OntologyNode[] = [];
    const edgeList: Edge[] = [];
    
    // Group entities by type
    const deals = Array.from(state.entities.values()).filter(e => e.type === 'deal') as DealEntity[];
    const stakeholders = Array.from(state.entities.values()).filter(e => e.type === 'stakeholder') as StakeholderEntity[];
    const kycBundles = Array.from(state.entities.values()).filter(e => e.type === 'kyc_bundle') as KYCBundleEntity[];
    const kycChecks = Array.from(state.entities.values()).filter(e => e.type === 'kyc_check') as KYCCheckEntity[];
    const waterfalls = Array.from(state.entities.values()).filter(e => e.type === 'waterfall') as WaterfallEntity[];
    const tranches = Array.from(state.entities.values()).filter(e => e.type === 'tranche') as TrancheEntity[];
    const distributions = Array.from(state.entities.values()).filter(e => e.type === 'distribution') as DistributionEntity[];
    const payments = Array.from(state.entities.values()).filter(e => e.type === 'payment') as PaymentEntity[];
    
    // Layout deals at top center
    deals.forEach((deal, i) => {
      nodes.push({
        id: deal.id,
        type: 'dealNode',
        position: { x: LAYOUT.centerX + (i * 400), y: LAYOUT.dealY },
        data: { 
          entity: deal, 
          connectionCount: stakeholders.filter(s => state.edges.some(e => e.source === deal.id && e.target === s.id)).length,
          primaryMetric: `$${(deal.value / 1000000).toFixed(0)}M`,
          secondaryMetric: `${deal.healthScore}% ready`,
          subgraph: 'deal',
        },
      });
    });
    
    // Layout stakeholders in a row below deal (KYC subgraph - left side)
    const kycStakeholders = stakeholders.slice(0, Math.ceil(stakeholders.length / 2));
    const waterfallStakeholders = stakeholders.slice(Math.ceil(stakeholders.length / 2));
    
    kycStakeholders.forEach((s, i) => {
      const x = 150 + (i * LAYOUT.horizontalGap);
      nodes.push({
        id: s.id,
        type: 'stakeholderNode',
        position: { x, y: LAYOUT.stakeholderY },
        data: { 
          entity: s, 
          subgraph: 'kyc',
        },
      });
    });
    
    // Layout KYC bundles below stakeholders
    kycBundles.forEach((bundle, i) => {
      const stakeholder = kycStakeholders.find(s => s.id === bundle.stakeholderId);
      const stakeholderIndex = stakeholder ? kycStakeholders.indexOf(stakeholder) : i;
      const x = 150 + (stakeholderIndex * LAYOUT.horizontalGap);
      nodes.push({
        id: bundle.id,
        type: 'kycBundleNode',
        position: { x, y: LAYOUT.kycBundleY },
        data: { 
          entity: bundle, 
          subgraph: 'kyc',
        },
      });
    });
    
    // Layout KYC checks below bundles
    kycChecks.forEach((check, i) => {
      const bundle = kycBundles.find(b => b.id === check.bundleId);
      const bundleIndex = bundle ? kycBundles.indexOf(bundle) : 0;
      const checksForBundle = kycChecks.filter(c => c.bundleId === check.bundleId);
      const checkIndex = checksForBundle.indexOf(check);
      const x = 100 + (bundleIndex * LAYOUT.horizontalGap) + (checkIndex * 55);
      nodes.push({
        id: check.id,
        type: 'kycCheckNode',
        position: { x, y: LAYOUT.kycCheckY },
        data: { 
          entity: check, 
          subgraph: 'kyc',
        },
      });
    });
    
    // Layout waterfall on right side
    waterfalls.forEach((w, i) => {
      nodes.push({
        id: w.id,
        type: 'waterfallNode',
        position: { x: 900 + (i * 400), y: LAYOUT.waterfallY },
        data: { 
          entity: w, 
          subgraph: 'waterfall',
        },
      });
    });
    
    // Layout tranches below waterfall
    tranches.forEach((t) => {
      const waterfallIndex = waterfalls.findIndex(w => w.id === t.waterfallId);
      const tranchesForWaterfall = tranches.filter(tr => tr.waterfallId === t.waterfallId);
      const trancheIndex = tranchesForWaterfall.indexOf(t);
      const x = 750 + (waterfallIndex * 400) + (trancheIndex * 180);
      nodes.push({
        id: t.id,
        type: 'trancheNode',
        position: { x, y: LAYOUT.trancheY },
        data: { 
          entity: t, 
          subgraph: 'waterfall',
        },
      });
    });
    
    // Layout distributions below tranches
    distributions.forEach((d, i) => {
      const tranche = tranches.find(t => t.id === d.trancheId);
      const trancheIndex = tranche ? tranches.indexOf(tranche) : i;
      const x = 750 + (trancheIndex * 180);
      nodes.push({
        id: d.id,
        type: 'distributionNode',
        position: { x, y: LAYOUT.distributionY },
        data: { 
          entity: d, 
          subgraph: 'waterfall',
        },
      });
    });
    
    // Layout waterfall stakeholders
    waterfallStakeholders.forEach((s, i) => {
      const x = 900 + (i * LAYOUT.horizontalGap);
      nodes.push({
        id: s.id,
        type: 'stakeholderNode',
        position: { x, y: LAYOUT.stakeholderY + 500 },
        data: { 
          entity: s, 
          subgraph: 'waterfall',
        },
      });
    });
    
    // Layout payments
    payments.forEach((p, i) => {
      nodes.push({
        id: p.id,
        type: 'paymentNode',
        position: { x: 900 + (i * 150), y: LAYOUT.distributionY + 150 },
        data: { 
          entity: p, 
          subgraph: 'waterfall',
        },
      });
    });
    
    // Convert edges with styling
    const getEdgeStyle = (relation: EdgeRelation) => {
      switch (relation) {
        case 'party_to':
          return { stroke: '#6B7280', strokeWidth: 2 };
        case 'requires_verification':
          return { stroke: '#F59E0B', strokeWidth: 2, strokeDasharray: '5,5' };
        case 'includes':
          return { stroke: '#6B7280', strokeWidth: 1 };
        case 'has_waterfall':
          return { stroke: '#8B5CF6', strokeWidth: 2 };
        case 'has_priority':
          return { stroke: '#8B5CF6', strokeWidth: 1.5 };
        case 'distributes_to':
          return { stroke: '#10B981', strokeWidth: 2 };
        case 'requires_complete':
          return { stroke: '#F59E0B', strokeWidth: 1.5, strokeDasharray: '3,3' };
        case 'unlocks':
          return { stroke: '#10B981', strokeWidth: 3 };
        case 'funds':
          return { stroke: '#10B981', strokeWidth: 2 };
        default:
          return { stroke: '#6B7280', strokeWidth: 1 };
      }
    };
    
    state.edges.forEach((edge) => {
      const style = getEdgeStyle(edge.relation);
      edgeList.push({
        id: edge.id,
        source: edge.source,
        target: edge.target,
        type: 'smoothstep',
        animated: edge.animated || edge.relation === 'unlocks' || edge.relation === 'funds',
        label: edge.label,
        labelStyle: { fill: '#9CA3AF', fontSize: 10, fontWeight: 500 },
        labelBgStyle: { fill: '#1C1C1F', fillOpacity: 0.9 },
        labelBgPadding: [4, 6] as [number, number],
        style,
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: style.stroke,
          width: 16,
          height: 16,
        },
      });
    });
    
    set({ nodes, edges: state.edges });
  },
  
  // Initialize sample data - FIXED VERSION
  initializeSampleData: () => {
    // Clear existing data first
    set({ entities: new Map(), edges: [], nodes: [] });
    
    // Helper to add entity and get fresh state
    const addEntityDirect = (entity: AnyEntity) => {
      const currentEntities = new Map(get().entities);
      currentEntities.set(entity.id, entity);
      set({ entities: currentEntities });
    };
    
    // Helper to add edge
    const addEdgeDirect = (edge: OntologyEdge) => {
      set((s) => ({ edges: [...s.edges, edge] }));
    };
    
    // Create Deal
    const dealId = 'deal-techcorp';
    addEntityDirect({
      id: dealId,
      type: 'deal',
      displayName: 'TechCorp Acquisition',
      status: 'pending',
      createdAt: new Date(),
      updatedAt: new Date(),
      value: 50000000,
      currency: 'USD',
      closingDate: new Date('2025-02-15'),
      stage: 'closing',
      healthScore: 72,
    } as DealEntity);
    
    // Create Stakeholders
    const stakeholderData = [
      { id: 'stakeholder-buyer', name: 'Apex Capital', role: 'buyer' as StakeholderRole, kycComplete: true },
      { id: 'stakeholder-seller', name: 'TechCorp Founders', role: 'seller' as StakeholderRole, kycComplete: false },
      { id: 'stakeholder-lender', name: 'First National Bank', role: 'lender' as StakeholderRole, kycComplete: false },
      { id: 'stakeholder-investor', name: 'Growth Partners LP', role: 'investor' as StakeholderRole, kycComplete: false },
    ];
    
    stakeholderData.forEach((s) => {
      addEntityDirect({
        id: s.id,
        type: 'stakeholder',
        displayName: s.name,
        status: s.kycComplete ? 'verified' : 'pending',
        createdAt: new Date(),
        updatedAt: new Date(),
        role: s.role,
        legalName: s.name,
        paymentEligible: s.kycComplete,
        kycComplete: s.kycComplete,
      } as StakeholderEntity);
      
      addEdgeDirect({
        id: `edge-deal-${s.id}`,
        source: dealId,
        target: s.id,
        relation: 'party_to',
        label: s.role,
      });
    });
    
    // Create KYC Bundles and Checks for first two stakeholders
    ['stakeholder-buyer', 'stakeholder-seller'].forEach((stakeholderId, sIndex) => {
      // Get fresh state to access the stakeholder
      const stakeholder = get().entities.get(stakeholderId) as StakeholderEntity;
      if (!stakeholder) {
        console.warn(`Stakeholder ${stakeholderId} not found`);
        return;
      }
      
      const bundleId = `kyc-bundle-${stakeholderId}`;
      const isComplete = sIndex === 0;
      
      addEntityDirect({
        id: bundleId,
        type: 'kyc_bundle',
        displayName: `${stakeholder.displayName} KYC`,
        status: isComplete ? 'verified' : 'pending',
        createdAt: new Date(),
        updatedAt: new Date(),
        stakeholderId,
        completionPercentage: isComplete ? 100 : 50,
        checkCount: 4,
        passedCount: isComplete ? 4 : 2,
      } as KYCBundleEntity);
      
      // Update stakeholder with kycBundleId
      const updatedStakeholder = get().entities.get(stakeholderId) as StakeholderEntity;
      if (updatedStakeholder) {
        const newEntities = new Map(get().entities);
        newEntities.set(stakeholderId, { ...updatedStakeholder, kycBundleId: bundleId });
        set({ entities: newEntities });
      }
      
      addEdgeDirect({
        id: `edge-${stakeholderId}-${bundleId}`,
        source: stakeholderId,
        target: bundleId,
        relation: 'requires_verification',
        label: 'requires verification',
      });
      
      // Add KYC checks
      const checks: KYCCheckType[] = ['id_check', 'accreditation', 'ofac_screen', 'bank_verification'];
      checks.forEach((checkType, cIndex) => {
        const checkId = `kyc-check-${bundleId}-${checkType}`;
        const checkComplete = isComplete || cIndex < 2;
        
        addEntityDirect({
          id: checkId,
          type: 'kyc_check',
          displayName: checkType.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
          status: checkComplete ? 'verified' : 'pending',
          createdAt: new Date(),
          updatedAt: new Date(),
          checkType,
          bundleId,
        } as KYCCheckEntity);
        
        addEdgeDirect({
          id: `edge-${bundleId}-${checkId}`,
          source: bundleId,
          target: checkId,
          relation: 'includes',
          label: 'includes',
        });
      });
      
      // Add unlocks edge for complete KYC
      if (isComplete) {
        addEdgeDirect({
          id: `edge-unlock-${bundleId}`,
          source: bundleId,
          target: stakeholderId,
          relation: 'unlocks',
          label: 'unlocks payments',
          animated: true,
        });
      }
    });
    
    // Create Waterfall
    const waterfallId = 'waterfall-techcorp';
    addEntityDirect({
      id: waterfallId,
      type: 'waterfall',
      displayName: 'TechCorp Waterfall',
      status: 'pending',
      createdAt: new Date(),
      updatedAt: new Date(),
      dealId,
      totalAmount: 50000000,
      distributedAmount: 0,
      trancheCount: 4,
    } as WaterfallEntity);
    
    addEdgeDirect({
      id: `edge-deal-waterfall`,
      source: dealId,
      target: waterfallId,
      relation: 'has_waterfall',
      label: 'has waterfall',
    });
    
    // Create Tranches
    const trancheData = [
      { name: 'Transaction Expenses', priority: 1, amount: 500000 },
      { name: 'Secured Debt', priority: 2, amount: 20000000 },
      { name: 'Seller Payment', priority: 3, amount: 25000000 },
      { name: 'Investor Returns', priority: 4, amount: 4500000 },
    ];
    
    trancheData.forEach((t) => {
      const trancheId = `tranche-${t.priority}`;
      addEntityDirect({
        id: trancheId,
        type: 'tranche',
        displayName: t.name,
        status: 'pending',
        createdAt: new Date(),
        updatedAt: new Date(),
        priority: t.priority,
        waterfallId,
        amount: t.amount,
        distributedAmount: 0,
      } as TrancheEntity);
      
      addEdgeDirect({
        id: `edge-waterfall-${trancheId}`,
        source: waterfallId,
        target: trancheId,
        relation: 'has_priority',
        label: `priority ${t.priority}`,
      });
    });
    
    // Create distributions linking tranches to stakeholders
    const distributionData = [
      { trancheId: 'tranche-2', stakeholderId: 'stakeholder-lender', allocation: 100 },
      { trancheId: 'tranche-3', stakeholderId: 'stakeholder-seller', allocation: 100 },
      { trancheId: 'tranche-4', stakeholderId: 'stakeholder-investor', allocation: 100 },
    ];
    
    distributionData.forEach((d, i) => {
      const tranche = get().entities.get(d.trancheId) as TrancheEntity;
      const stakeholder = get().entities.get(d.stakeholderId) as StakeholderEntity;
      
      if (!stakeholder) {
        console.warn(`Stakeholder ${d.stakeholderId} not found for distribution`);
        return;
      }
      
      const distId = `dist-${i}`;
      
      addEntityDirect({
        id: distId,
        type: 'distribution',
        displayName: `${d.allocation}% to ${stakeholder.displayName}`,
        status: stakeholder.kycComplete ? 'pending' : 'blocked',
        createdAt: new Date(),
        updatedAt: new Date(),
        trancheId: d.trancheId,
        stakeholderId: d.stakeholderId,
        allocationPercent: d.allocation,
        amount: tranche ? (tranche.amount * d.allocation) / 100 : 0,
        requiresKYC: true,
        kycComplete: stakeholder.kycComplete || false,
      } as DistributionEntity);
      
      addEdgeDirect({
        id: `edge-${d.trancheId}-${distId}`,
        source: d.trancheId,
        target: distId,
        relation: 'distributes_to',
        label: `${d.allocation}%`,
      });
      
      addEdgeDirect({
        id: `edge-${distId}-${d.stakeholderId}`,
        source: distId,
        target: d.stakeholderId,
        relation: 'distributes_to',
        label: 'to',
      });
      
      // Link to KYC requirement - get fresh stakeholder data
      const freshStakeholder = get().entities.get(d.stakeholderId) as StakeholderEntity;
      if (freshStakeholder?.kycBundleId) {
        addEdgeDirect({
          id: `edge-${distId}-kyc`,
          source: distId,
          target: freshStakeholder.kycBundleId,
          relation: 'requires_complete',
          label: 'requires KYC',
          animated: true,
        });
      }
    });
    
    // Regenerate layout
    get().regenerateLayout();
  },
}));
