import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Network, Search, Filter, ChevronRight, Eye, Maximize2, Minimize2,
  FileText, Users, Building2, DollarSign, Layers, Link2,
  GitBranch, Circle, ArrowRight, Zap, Target, X, RefreshCw,
  ZoomIn, ZoomOut, Move, AlertTriangle, CheckCircle2, Clock,
  Shield, CreditCard, Briefcase, Scale, FileCheck, Landmark,
  ArrowDownRight, ArrowUpRight, Wallet, UserCheck, FileSignature
} from 'lucide-react';
import { PROJECT_ATLAS, PROJECT_BEACON, PROJECT_CIPHER } from '@/stores/enhancedDemoData';

// ============================================================================
// TYPES
// ============================================================================

interface KnowledgeGraphProps {
  selectedDeal: string;
  onSelectDeal: (dealId: string) => void;
  formatAmount: (n: number) => string;
  statusColor: (status: string) => string;
  onNavigate?: (section: string) => void;
}

interface OntologyNode {
  id: string;
  type: EntityType;
  name: string;
  shortName?: string;
  connections: string[]; // IDs of connected nodes
  status?: string;
  value?: number;
  x: number;
  y: number;
  radius: number;
  details?: Record<string, any>;
  category?: string;
  role?: string;
}

interface OntologyEdge {
  id: string;
  source: string;
  target: string;
  label: string;
  type: RelationshipType;
  strength?: number; // 1-3 for visual weight
  animated?: boolean;
}

type EntityType = 
  | 'Deal' 
  | 'Party' 
  | 'Document' 
  | 'Waterfall' 
  | 'Payment' 
  | 'Stakeholder' 
  | 'Cap Table' 
  | 'Escrow' 
  | 'Bank Account'
  | 'Compliance';

type RelationshipType =
  | 'participates_in'
  | 'governs'
  | 'signs'
  | 'owns'
  | 'receives'
  | 'authorizes'
  | 'funds'
  | 'holds'
  | 'verifies'
  | 'distributes'
  | 'secures'
  | 'releases'
  | 'advises'
  | 'lends_to'
  | 'represents'
  | 'employs';

// ============================================================================
// CONSTANTS
// ============================================================================

const allDeals = [PROJECT_ATLAS, PROJECT_BEACON, PROJECT_CIPHER];

// Entity type colors - Palantir-inspired palette
const entityColors: Record<EntityType, string> = {
  'Deal': '#3b82f6',
  'Party': '#8b5cf6',
  'Document': '#10b981',
  'Waterfall': '#f59e0b',
  'Payment': '#ef4444',
  'Stakeholder': '#06b6d4',
  'Cap Table': '#ec4899',
  'Escrow': '#6366f1',
  'Bank Account': '#14b8a6',
  'Compliance': '#84cc16',
};

// Relationship type colors
const relationshipColors: Record<RelationshipType, string> = {
  'participates_in': '#8b5cf6',
  'governs': '#10b981',
  'signs': '#10b981',
  'owns': '#ec4899',
  'receives': '#ef4444',
  'authorizes': '#f59e0b',
  'funds': '#f59e0b',
  'holds': '#6366f1',
  'verifies': '#84cc16',
  'distributes': '#f59e0b',
  'secures': '#6366f1',
  'releases': '#ef4444',
  'advises': '#8b5cf6',
  'lends_to': '#14b8a6',
  'represents': '#06b6d4',
  'employs': '#06b6d4',
};

// Entity type icons
const entityIcons: Record<EntityType, React.ElementType> = {
  'Deal': Briefcase,
  'Party': Building2,
  'Document': FileText,
  'Waterfall': Layers,
  'Payment': DollarSign,
  'Stakeholder': Users,
  'Cap Table': Scale,
  'Escrow': Shield,
  'Bank Account': Landmark,
  'Compliance': UserCheck,
};

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

// Position nodes in a force-directed-like layout
function calculateNodePositions(
  nodes: OntologyNode[],
  centerX: number,
  centerY: number,
  width: number,
  height: number
): OntologyNode[] {
  const positioned = [...nodes];
  const dealNode = positioned.find(n => n.type === 'Deal');
  
  if (dealNode) {
    dealNode.x = centerX;
    dealNode.y = centerY;
    dealNode.radius = 50;
  }

  // Group nodes by type
  const nodesByType: Record<string, OntologyNode[]> = {};
  positioned.forEach(node => {
    if (node.type !== 'Deal') {
      if (!nodesByType[node.type]) nodesByType[node.type] = [];
      nodesByType[node.type].push(node);
    }
  });

  // Position each type in concentric rings
  const typeOrder: EntityType[] = [
    'Party', 'Document', 'Waterfall', 'Cap Table', 
    'Escrow', 'Bank Account', 'Payment', 'Stakeholder', 'Compliance'
  ];

  let ringIndex = 0;
  typeOrder.forEach(type => {
    const typeNodes = nodesByType[type];
    if (!typeNodes || typeNodes.length === 0) return;

    const ringRadius = 120 + ringIndex * 80;
    const angleStep = (2 * Math.PI) / typeNodes.length;
    const startAngle = (ringIndex * Math.PI) / 6; // Offset each ring

    typeNodes.forEach((node, i) => {
      const angle = startAngle + i * angleStep;
      node.x = centerX + Math.cos(angle) * ringRadius;
      node.y = centerY + Math.sin(angle) * ringRadius;
      node.radius = Math.max(20, Math.min(40, 15 + node.connections.length * 3));
    });

    ringIndex++;
  });

  return positioned;
}

// Truncate text for display
function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength - 3) + '...';
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export const DealOntologyKnowledgeGraph: React.FC<KnowledgeGraphProps> = ({
  selectedDeal,
  onSelectDeal,
  formatAmount,
  statusColor,
  onNavigate,
}) => {
  const [activeDeal, setActiveDeal] = useState<string>('atlas');
  const [selectedNode, setSelectedNode] = useState<OntologyNode | null>(null);
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [hoveredEdge, setHoveredEdge] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'graph' | 'list' | 'hierarchy'>('graph');
  const [searchQuery, setSearchQuery] = useState('');
  const [isFullScreen, setIsFullScreen] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [filterTypes, setFilterTypes] = useState<Set<EntityType>>(new Set(Object.keys(entityColors) as EntityType[]));
  const [filterRelationships, setFilterRelationships] = useState<Set<RelationshipType>>(new Set(Object.keys(relationshipColors) as RelationshipType[]));
  const [showLabels, setShowLabels] = useState(true);
  const [showEdgeLabels, setShowEdgeLabels] = useState(true);
  const svgRef = useRef<SVGSVGElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  const currentDeal = allDeals.find(d => d.code.toLowerCase() === activeDeal) || PROJECT_ATLAS;

  // ============================================================================
  // BUILD KNOWLEDGE GRAPH
  // ============================================================================

  const { nodes, edges } = useMemo(() => {
    const nodeList: OntologyNode[] = [];
    const edgeList: OntologyEdge[] = [];
    const nodeConnections: Record<string, string[]> = {};

    // Helper to add connection
    const addConnection = (sourceId: string, targetId: string) => {
      if (!nodeConnections[sourceId]) nodeConnections[sourceId] = [];
      if (!nodeConnections[targetId]) nodeConnections[targetId] = [];
      if (!nodeConnections[sourceId].includes(targetId)) nodeConnections[sourceId].push(targetId);
      if (!nodeConnections[targetId].includes(sourceId)) nodeConnections[targetId].push(sourceId);
    };

    // 1. DEAL NODE (Central Hub)
    const dealId = 'deal-central';
    nodeList.push({
      id: dealId,
      type: 'Deal',
      name: currentDeal.name,
      shortName: currentDeal.code,
      connections: [],
      status: currentDeal.status,
      value: currentDeal.totalValue,
      x: 0, y: 0, radius: 50,
      details: {
        code: currentDeal.code,
        type: currentDeal.type,
        subType: currentDeal.subType,
        status: currentDeal.status,
        closingDate: currentDeal.closingDate,
        totalValue: currentDeal.totalValue,
        readyToDisburse: currentDeal.readyToDisburse,
        readyPercentage: currentDeal.readyPercentage,
      }
    });

    // 2. PARTY NODES
    const partyCategories = ['Principal', 'Advisor', 'Agent', 'Lender'];
    currentDeal.parties.forEach((party, idx) => {
      const partyId = `party-${party.id}`;
      nodeList.push({
        id: partyId,
        type: 'Party',
        name: party.name,
        shortName: truncateText(party.name, 15),
        connections: [],
        status: party.kycStatus,
        x: 0, y: 0, radius: 25,
        category: party.category,
        role: party.role,
        details: {
          legalName: party.legalName,
          type: party.type,
          role: party.role,
          category: party.category,
          kycStatus: party.kycStatus,
          jurisdiction: party.jurisdiction,
          contactName: party.contactName,
          contactEmail: party.contactEmail,
        }
      });

      // Edge: Party participates in Deal
      addConnection(partyId, dealId);
      edgeList.push({
        id: `edge-${partyId}-${dealId}`,
        source: partyId,
        target: dealId,
        label: party.role || 'participates',
        type: 'participates_in',
        strength: party.category === 'Principal' ? 3 : party.category === 'Lender' ? 2 : 1,
      });

      // Connect advisors to principals they advise
      if (party.category === 'Advisor' && party.role?.includes('Buyer')) {
        const buyer = nodeList.find(n => n.type === 'Party' && n.role?.includes('Lead Buyer'));
        if (buyer) {
          addConnection(partyId, buyer.id);
          edgeList.push({
            id: `edge-${partyId}-${buyer.id}`,
            source: partyId,
            target: buyer.id,
            label: 'advises',
            type: 'advises',
            strength: 1,
          });
        }
      }
    });

    // 3. DOCUMENT NODES (grouped by category)
    const docCategories = Array.from(new Set(currentDeal.documents.map(d => d.category)));
    docCategories.forEach((category, idx) => {
      const docs = currentDeal.documents.filter(d => d.category === category);
      const docCatId = `doc-cat-${category}`;
      
      nodeList.push({
        id: docCatId,
        type: 'Document',
        name: category.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
        shortName: truncateText(category, 12),
        connections: [],
        value: docs.length,
        x: 0, y: 0, radius: 20 + docs.length,
        category: category,
        details: {
          category: category,
          documentCount: docs.length,
          documents: docs.map(d => ({ name: d.name, status: d.status, pages: d.pages })),
          totalPages: docs.reduce((sum, d) => sum + d.pages, 0),
        }
      });

      // Edge: Document governs Deal
      addConnection(docCatId, dealId);
      edgeList.push({
        id: `edge-${docCatId}-${dealId}`,
        source: docCatId,
        target: dealId,
        label: 'governs',
        type: 'governs',
        strength: category === 'transaction' ? 3 : 2,
      });

      // Connect documents to relevant parties (signatories)
      docs.forEach(doc => {
        if (doc.signatories) {
          doc.signatories.forEach(signatory => {
            const sigParty = nodeList.find(n => 
              n.type === 'Party' && 
              (n.name.includes(signatory.split(' ')[0]) || n.details?.legalName?.includes(signatory))
            );
            if (sigParty && !edgeList.find(e => e.source === docCatId && e.target === sigParty.id)) {
              addConnection(docCatId, sigParty.id);
              edgeList.push({
                id: `edge-${docCatId}-${sigParty.id}`,
                source: docCatId,
                target: sigParty.id,
                label: 'signed by',
                type: 'signs',
                strength: 1,
              });
            }
          });
        }
      });
    });

    // 4. WATERFALL NODES
    currentDeal.waterfall.forEach((tier, idx) => {
      const tierId = `waterfall-${tier.id}`;
      nodeList.push({
        id: tierId,
        type: 'Waterfall',
        name: tier.name,
        shortName: truncateText(tier.name, 15),
        connections: [],
        status: tier.status,
        value: tier.amount,
        x: 0, y: 0, radius: 20 + Math.log10(tier.amount) * 3,
        details: {
          priority: tier.priority,
          type: tier.type,
          amount: tier.amount,
          percentage: tier.percentage,
          recipients: tier.recipients,
          status: tier.status,
          description: tier.description,
          paymentMethod: tier.paymentMethod,
        }
      });

      // Edge: Waterfall distributes from Deal
      addConnection(tierId, dealId);
      edgeList.push({
        id: `edge-${tierId}-${dealId}`,
        source: dealId,
        target: tierId,
        label: `Tier ${tier.priority}`,
        type: 'distributes',
        strength: tier.type === 'escrow' ? 3 : 2,
        animated: tier.status === 'active',
      });

      // Connect escrow tiers to escrow agent
      if (tier.type === 'escrow' || tier.type === 'holdback') {
        const escrowAgent = nodeList.find(n => n.type === 'Party' && n.role?.includes('Escrow'));
        if (escrowAgent) {
          addConnection(tierId, escrowAgent.id);
          edgeList.push({
            id: `edge-${tierId}-${escrowAgent.id}`,
            source: tierId,
            target: escrowAgent.id,
            label: 'held by',
            type: 'holds',
            strength: 2,
          });
        }
      }
    });

    // 5. CAP TABLE NODES (grouped by type)
    if (currentDeal.capTable) {
      const capTypes = Array.from(new Set(currentDeal.capTable.map(c => c.type)));
      capTypes.forEach((type, idx) => {
        const entries = currentDeal.capTable.filter(c => c.type === type);
        const capId = `cap-${type}`;
        const totalValue = entries.reduce((sum, e) => sum + e.grossProceeds, 0);
        
        nodeList.push({
          id: capId,
          type: 'Cap Table',
          name: type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
          shortName: truncateText(type, 12),
          connections: [],
          value: totalValue,
          x: 0, y: 0, radius: 20 + entries.length * 2,
          category: type,
          details: {
            type: type,
            holderCount: entries.length,
            totalShares: entries.reduce((sum, e) => sum + e.sharesOwned, 0),
            totalOwnership: entries.reduce((sum, e) => sum + e.ownershipPercentage, 0),
            grossProceeds: totalValue,
            holders: entries.map(e => ({ name: e.name, shares: e.sharesOwned, percentage: e.ownershipPercentage })),
          }
        });

        // Edge: Cap Table determines Waterfall distribution
        const commonWaterfall = nodeList.find(n => n.type === 'Waterfall' && n.name.toLowerCase().includes('common'));
        if (commonWaterfall && type === 'founder' || type === 'executive' || type === 'employee') {
          addConnection(capId, commonWaterfall.id);
          edgeList.push({
            id: `edge-${capId}-${commonWaterfall.id}`,
            source: capId,
            target: commonWaterfall.id,
            label: 'entitled to',
            type: 'receives',
            strength: 2,
          });
        }

        // Edge: Cap Table linked to Deal
        addConnection(capId, dealId);
        edgeList.push({
          id: `edge-${capId}-${dealId}`,
          source: capId,
          target: dealId,
          label: 'ownership in',
          type: 'owns',
          strength: type === 'institutional' ? 3 : 2,
        });
      });
    }

    // 6. ESCROW NODES
    const escrowTiers = currentDeal.waterfall.filter(t => t.type === 'escrow' || t.type === 'holdback');
    escrowTiers.forEach((tier, idx) => {
      const escrowId = `escrow-${tier.id}`;
      nodeList.push({
        id: escrowId,
        type: 'Escrow',
        name: tier.name,
        shortName: truncateText(tier.name, 12),
        connections: [],
        status: tier.status,
        value: tier.amount,
        x: 0, y: 0, radius: 25,
        details: {
          amount: tier.amount,
          purpose: tier.description,
          status: tier.status,
          releaseConditions: tier.conditions,
        }
      });

      // Connect to waterfall tier
      const waterfallTier = nodeList.find(n => n.id === `waterfall-${tier.id}`);
      if (waterfallTier) {
        addConnection(escrowId, waterfallTier.id);
        edgeList.push({
          id: `edge-${escrowId}-${waterfallTier.id}`,
          source: waterfallTier.id,
          target: escrowId,
          label: 'funds',
          type: 'funds',
          strength: 2,
        });
      }

      // Connect to escrow agent
      const escrowAgent = nodeList.find(n => n.type === 'Party' && n.role?.includes('Escrow'));
      if (escrowAgent) {
        addConnection(escrowId, escrowAgent.id);
        edgeList.push({
          id: `edge-${escrowId}-${escrowAgent.id}`,
          source: escrowId,
          target: escrowAgent.id,
          label: 'managed by',
          type: 'holds',
          strength: 2,
        });
      }
    });

    // 7. BANK ACCOUNT NODES (for key parties)
    const keyParties = currentDeal.parties.filter(p => 
      p.category === 'Principal' || p.type === 'escrow_agent' || p.type === 'paying_agent'
    );
    keyParties.slice(0, 5).forEach((party, idx) => {
      const bankId = `bank-${party.id}`;
      nodeList.push({
        id: bankId,
        type: 'Bank Account',
        name: `${party.name} Account`,
        shortName: truncateText(party.name, 10) + ' Acct',
        connections: [],
        status: 'verified',
        x: 0, y: 0, radius: 18,
        details: {
          owner: party.name,
          type: party.type === 'escrow_agent' ? 'Escrow Account' : 'Operating Account',
          verified: true,
        }
      });

      // Connect to party
      const partyNode = nodeList.find(n => n.id === `party-${party.id}`);
      if (partyNode) {
        addConnection(bankId, partyNode.id);
        edgeList.push({
          id: `edge-${bankId}-${partyNode.id}`,
          source: partyNode.id,
          target: bankId,
          label: 'owns',
          type: 'owns',
          strength: 1,
        });
      }
    });

    // 8. COMPLIANCE NODE
    const complianceId = 'compliance-kyc';
    nodeList.push({
      id: complianceId,
      type: 'Compliance',
      name: 'KYC/AML Verification',
      shortName: 'KYC/AML',
      connections: [],
      status: currentDeal.kycSummary.verified === currentDeal.kycSummary.total ? 'verified' : 'pending',
      x: 0, y: 0, radius: 30,
      details: {
        total: currentDeal.kycSummary.total,
        verified: currentDeal.kycSummary.verified,
        pending: currentDeal.kycSummary.pending,
        flagged: currentDeal.kycSummary.flagged,
        failed: currentDeal.kycSummary.failed,
        pep: currentDeal.kycSummary.pep,
        sanctionsHits: currentDeal.kycSummary.sanctionsHits,
      }
    });

    // Connect compliance to all parties
    nodeList.filter(n => n.type === 'Party').forEach(party => {
      addConnection(complianceId, party.id);
      edgeList.push({
        id: `edge-${complianceId}-${party.id}`,
        source: complianceId,
        target: party.id,
        label: 'verifies',
        type: 'verifies',
        strength: 1,
      });
    });

    // Update node connections
    nodeList.forEach(node => {
      node.connections = nodeConnections[node.id] || [];
    });

    // Position nodes
    const positionedNodes = calculateNodePositions(nodeList, 400, 300, 800, 600);

    return { nodes: positionedNodes, edges: edgeList };
  }, [currentDeal]);

  // ============================================================================
  // FILTERING
  // ============================================================================

  const filteredNodes = useMemo(() => {
    return nodes.filter(node => {
      const matchesSearch = searchQuery === '' || 
        node.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        node.type.toLowerCase().includes(searchQuery.toLowerCase()) ||
        node.role?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesFilter = filterTypes.has(node.type);
      return matchesSearch && matchesFilter;
    });
  }, [nodes, searchQuery, filterTypes]);

  const filteredEdges = useMemo(() => {
    const visibleNodeIds = new Set(filteredNodes.map(n => n.id));
    return edges.filter(edge => 
      visibleNodeIds.has(edge.source) && 
      visibleNodeIds.has(edge.target) &&
      filterRelationships.has(edge.type)
    );
  }, [edges, filteredNodes, filterRelationships]);

  // ============================================================================
  // STATS
  // ============================================================================

  const stats = useMemo(() => ({
    totalNodes: nodes.length,
    totalEdges: edges.length,
    entityTypes: new Set(nodes.map(n => n.type)).size,
    relationshipTypes: new Set(edges.map(e => e.type)).size,
    verifiedCount: nodes.filter(n => n.status === 'verified' || n.status === 'approved').length,
    pendingCount: nodes.filter(n => n.status === 'pending' || n.status === 'pending_review').length,
  }), [nodes, edges]);

  // ============================================================================
  // HANDLERS
  // ============================================================================

  const handleNodeClick = useCallback((node: OntologyNode) => {
    setSelectedNode(node);
  }, []);

  const handleZoomIn = () => setZoom(z => Math.min(z * 1.2, 3));
  const handleZoomOut = () => setZoom(z => Math.max(z / 1.2, 0.3));
  const handleResetView = () => { setZoom(1); setPan({ x: 0, y: 0 }); };

  const toggleFilterType = (type: EntityType) => {
    setFilterTypes(prev => {
      const newSet = new Set(prev);
      if (newSet.has(type)) newSet.delete(type);
      else newSet.add(type);
      return newSet;
    });
  };

  // ============================================================================
  // RENDER GRAPH
  // ============================================================================

  const renderGraph = () => {
    const viewBox = `${-pan.x / zoom} ${-pan.y / zoom} ${800 / zoom} ${600 / zoom}`;
    
    return (
      <div className="relative w-full h-full overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
        {/* SVG Graph */}
        <svg 
          ref={svgRef}
          width="100%" 
          height="100%" 
          viewBox="0 0 800 600"
          className="cursor-grab active:cursor-grabbing"
          style={{ 
            transform: `scale(${zoom}) translate(${pan.x}px, ${pan.y}px)`,
            transformOrigin: 'center'
          }}
        >
          <defs>
            {/* Glow filter for nodes */}
            <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
              <feMerge>
                <feMergeNode in="coloredBlur"/>
                <feMergeNode in="SourceGraphic"/>
              </feMerge>
            </filter>
            
            {/* Arrow markers for edges */}
            {Object.entries(relationshipColors).map(([type, color]) => (
              <marker
                key={type}
                id={`arrow-${type}`}
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 0 L 10 5 L 0 10 z" fill={color} opacity="0.7" />
              </marker>
            ))}
          </defs>

          {/* Grid background */}
          <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.03)" strokeWidth="1"/>
          </pattern>
          <rect width="100%" height="100%" fill="url(#grid)" />

          {/* Edges */}
          <g className="edges">
            {filteredEdges.map(edge => {
              const sourceNode = filteredNodes.find(n => n.id === edge.source);
              const targetNode = filteredNodes.find(n => n.id === edge.target);
              if (!sourceNode || !targetNode) return null;

              const isHovered = hoveredEdge === edge.id || 
                hoveredNode === edge.source || 
                hoveredNode === edge.target;
              const isSelected = selectedNode?.id === edge.source || 
                selectedNode?.id === edge.target;

              // Calculate control point for curved edges
              const midX = (sourceNode.x + targetNode.x) / 2;
              const midY = (sourceNode.y + targetNode.y) / 2;
              const dx = targetNode.x - sourceNode.x;
              const dy = targetNode.y - sourceNode.y;
              const curvature = 0.2;
              const controlX = midX - dy * curvature;
              const controlY = midY + dx * curvature;

              return (
                <g key={edge.id}>
                  <path
                    d={`M ${sourceNode.x} ${sourceNode.y} Q ${controlX} ${controlY} ${targetNode.x} ${targetNode.y}`}
                    fill="none"
                    stroke={relationshipColors[edge.type]}
                    strokeWidth={isHovered || isSelected ? (edge.strength || 1) + 1 : edge.strength || 1}
                    strokeOpacity={isHovered || isSelected ? 0.9 : 0.4}
                    markerEnd={`url(#arrow-${edge.type})`}
                    className="transition-all duration-200"
                    onMouseEnter={() => setHoveredEdge(edge.id)}
                    onMouseLeave={() => setHoveredEdge(null)}
                    style={{
                      strokeDasharray: edge.animated ? '5,5' : 'none',
                      animation: edge.animated ? 'dash 1s linear infinite' : 'none',
                    }}
                  />
                  {showEdgeLabels && (isHovered || isSelected) && (
                    <text
                      x={controlX}
                      y={controlY}
                      textAnchor="middle"
                      fill="white"
                      fontSize="8"
                      className="pointer-events-none"
                      style={{ textShadow: '0 0 3px rgba(0,0,0,0.8)' }}
                    >
                      {edge.label}
                    </text>
                  )}
                </g>
              );
            })}
          </g>

          {/* Nodes */}
          <g className="nodes">
            {filteredNodes.map(node => {
              const isHovered = hoveredNode === node.id;
              const isSelected = selectedNode?.id === node.id;
              const isConnected = selectedNode?.connections.includes(node.id);
              const Icon = entityIcons[node.type];

              return (
                <g
                  key={node.id}
                  transform={`translate(${node.x}, ${node.y})`}
                  className="cursor-pointer"
                  onClick={() => handleNodeClick(node)}
                  onMouseEnter={() => setHoveredNode(node.id)}
                  onMouseLeave={() => setHoveredNode(null)}
                >
                  {/* Node glow effect */}
                  {(isHovered || isSelected || isConnected) && (
                    <circle
                      r={node.radius + 8}
                      fill={entityColors[node.type]}
                      opacity={0.2}
                      filter="url(#glow)"
                    />
                  )}
                  
                  {/* Node circle */}
                  <circle
                    r={node.radius}
                    fill={entityColors[node.type]}
                    fillOpacity={isSelected ? 1 : isHovered ? 0.9 : 0.7}
                    stroke={isSelected ? 'white' : entityColors[node.type]}
                    strokeWidth={isSelected ? 3 : 2}
                    strokeOpacity={isSelected ? 1 : 0.8}
                    className="transition-all duration-200"
                  />

                  {/* Status indicator */}
                  {node.status && (
                    <circle
                      cx={node.radius * 0.7}
                      cy={-node.radius * 0.7}
                      r={6}
                      fill={
                        node.status === 'verified' || node.status === 'approved' ? '#10b981' :
                        node.status === 'pending' || node.status === 'pending_review' ? '#f59e0b' :
                        node.status === 'flagged' || node.status === 'failed' ? '#ef4444' :
                        '#6b7280'
                      }
                      stroke="rgba(0,0,0,0.3)"
                      strokeWidth={1}
                    />
                  )}

                  {/* Node label */}
                  {showLabels && (
                    <text
                      y={node.radius + 14}
                      textAnchor="middle"
                      fill="white"
                      fontSize="10"
                      fontWeight={isSelected ? 'bold' : 'normal'}
                      className="pointer-events-none"
                      style={{ textShadow: '0 0 4px rgba(0,0,0,0.9)' }}
                    >
                      {node.shortName || truncateText(node.name, 12)}
                    </text>
                  )}

                  {/* Node type label */}
                  <text
                    y={4}
                    textAnchor="middle"
                    fill="white"
                    fontSize="8"
                    fontWeight="bold"
                    className="pointer-events-none"
                    opacity={0.9}
                  >
                    {node.type === 'Deal' ? node.shortName : ''}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>

        {/* Zoom controls */}
        <div className="absolute bottom-4 right-4 flex flex-col gap-2">
          <button
            onClick={handleZoomIn}
            className="p-2 bg-white/10 hover:bg-white/20 rounded-lg backdrop-blur-sm transition-colors"
          >
            <ZoomIn className="w-5 h-5 text-white" />
          </button>
          <div className="text-center text-white/60 text-xs">
            {Math.round(zoom * 100)}%
          </div>
          <button
            onClick={handleZoomOut}
            className="p-2 bg-white/10 hover:bg-white/20 rounded-lg backdrop-blur-sm transition-colors"
          >
            <ZoomOut className="w-5 h-5 text-white" />
          </button>
          <button
            onClick={handleResetView}
            className="p-2 bg-white/10 hover:bg-white/20 rounded-lg backdrop-blur-sm transition-colors"
          >
            <RefreshCw className="w-5 h-5 text-white" />
          </button>
        </div>

        {/* Legend */}
        <div className="absolute bottom-4 left-4 bg-black/40 backdrop-blur-sm rounded-xl p-4 max-w-xs">
          <h4 className="text-white/80 text-xs font-semibold mb-2">Entity Types</h4>
          <div className="grid grid-cols-2 gap-1">
            {(Object.keys(entityColors) as EntityType[]).map(type => (
              <button
                key={type}
                onClick={() => toggleFilterType(type)}
                className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs transition-all ${
                  filterTypes.has(type) ? 'opacity-100' : 'opacity-40'
                }`}
              >
                <div 
                  className="w-3 h-3 rounded-full" 
                  style={{ backgroundColor: entityColors[type] }}
                />
                <span className="text-white/80">{type}</span>
              </button>
            ))}
          </div>
          <div className="mt-3 pt-2 border-t border-white/10">
            <div className="flex justify-between text-xs text-white/60">
              <span>Nodes</span>
              <span className="text-white">{filteredNodes.length}</span>
            </div>
            <div className="flex justify-between text-xs text-white/60">
              <span>Connections</span>
              <span className="text-white">{filteredEdges.length}</span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // ============================================================================
  // RENDER DETAIL PANEL
  // ============================================================================

  const renderDetailPanel = () => {
    if (!selectedNode) return null;

    const Icon = entityIcons[selectedNode.type];
    const connectedNodes = filteredNodes.filter(n => selectedNode.connections.includes(n.id));
    const connectedEdges = filteredEdges.filter(e => 
      e.source === selectedNode.id || e.target === selectedNode.id
    );

    return (
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 20 }}
        className="absolute top-4 right-4 w-80 bg-white rounded-2xl shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div 
          className="p-4 text-white"
          style={{ backgroundColor: entityColors[selectedNode.type] }}
        >
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white/20 rounded-lg">
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold">{selectedNode.name}</h3>
                <p className="text-sm text-white/80">{selectedNode.type}</p>
              </div>
            </div>
            <button
              onClick={() => setSelectedNode(null)}
              className="p-1 hover:bg-white/20 rounded-lg transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {selectedNode.role && (
            <p className="mt-2 text-sm text-white/90">{selectedNode.role}</p>
          )}
        </div>

        {/* Content */}
        <div className="p-4 max-h-96 overflow-y-auto">
          {/* Status */}
          {selectedNode.status && (
            <div className="mb-4">
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                selectedNode.status === 'verified' || selectedNode.status === 'approved' 
                  ? 'bg-emerald-100 text-emerald-700' 
                  : selectedNode.status === 'pending' || selectedNode.status === 'pending_review'
                  ? 'bg-amber-100 text-amber-700'
                  : 'bg-red-100 text-red-700'
              }`}>
                {selectedNode.status === 'verified' || selectedNode.status === 'approved' 
                  ? <CheckCircle2 className="w-3 h-3" />
                  : selectedNode.status === 'pending' || selectedNode.status === 'pending_review'
                  ? <Clock className="w-3 h-3" />
                  : <AlertTriangle className="w-3 h-3" />
                }
                {selectedNode.status.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
              </span>
            </div>
          )}

          {/* Value */}
          {selectedNode.value !== undefined && (
            <div className="mb-4 p-3 bg-slate-50 rounded-xl">
              <p className="text-xs text-slate-500 mb-1">
                {selectedNode.type === 'Document' ? 'Document Count' : 'Value'}
              </p>
              <p className="text-lg font-semibold text-slate-900">
                {selectedNode.type === 'Document' 
                  ? selectedNode.value 
                  : formatAmount(selectedNode.value)
                }
              </p>
            </div>
          )}

          {/* Details */}
          {selectedNode.details && (
            <div className="mb-4">
              <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                Details
              </h4>
              <div className="space-y-2">
                {Object.entries(selectedNode.details).map(([key, value]) => {
                  if (Array.isArray(value) || typeof value === 'object') return null;
                  return (
                    <div key={key} className="flex justify-between text-sm">
                      <span className="text-slate-500">
                        {key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                      </span>
                      <span className="text-slate-900 font-medium">
                        {typeof value === 'number' && key.toLowerCase().includes('amount') 
                          ? formatAmount(value)
                          : String(value)
                        }
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Connections */}
          <div>
            <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
              Connections ({connectedNodes.length})
            </h4>
            <div className="space-y-1 max-h-40 overflow-y-auto">
              {connectedEdges.map(edge => {
                const isSource = edge.source === selectedNode.id;
                const connectedId = isSource ? edge.target : edge.source;
                const connectedNode = filteredNodes.find(n => n.id === connectedId);
                if (!connectedNode) return null;

                return (
                  <button
                    key={edge.id}
                    onClick={() => setSelectedNode(connectedNode)}
                    className="w-full flex items-center gap-2 p-2 hover:bg-slate-50 rounded-lg transition-colors text-left"
                  >
                    <div 
                      className="w-3 h-3 rounded-full flex-shrink-0"
                      style={{ backgroundColor: entityColors[connectedNode.type] }}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-slate-900 truncate">{connectedNode.name}</p>
                      <p className="text-xs text-slate-500">
                        {isSource ? '→' : '←'} {edge.label}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 flex-shrink-0" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </motion.div>
    );
  };

  // ============================================================================
  // MAIN RENDER
  // ============================================================================

  const containerClass = isFullScreen 
    ? "fixed inset-0 z-50 bg-slate-900 flex flex-col"
    : "space-y-6";

  return (
    <div className={containerClass}>
      {/* Header */}
      <div className={`flex items-center justify-between ${isFullScreen ? 'px-6 py-4 border-b border-white/10 bg-slate-900' : ''}`}>
        <div>
          <h1 className="text-2xl font-semibold text-white">Deal Ontology</h1>
          <p className="text-white/60 mt-1">
            {stats.totalNodes} entities · {stats.totalEdges} connections · {stats.entityTypes} types
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* Status Summary */}
          <div className="flex items-center gap-4 mr-4">
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-emerald-500" />
              <span className="text-sm text-white/60">{stats.verifiedCount} Verified</span>
            </div>
            {stats.pendingCount > 0 && (
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-amber-500" />
                <span className="text-sm text-white/60">{stats.pendingCount} Pending</span>
              </div>
            )}
          </div>
          
          <button 
            onClick={() => setIsFullScreen(!isFullScreen)}
            className="flex items-center gap-2 px-4 py-2.5 bg-white/10 border border-white/20 rounded-xl text-sm font-medium text-white hover:bg-white/20 transition-colors"
          >
            {isFullScreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            {isFullScreen ? 'Exit Full Screen' : 'Full Screen'}
          </button>
          <button 
            onClick={() => window.open('/ontology', '_blank')}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-medium hover:bg-blue-700 transition-colors"
          >
            <Network className="w-4 h-4" />
            Open Graph View
          </button>
        </div>
      </div>

      {/* Deal Selector */}
      <div className={`flex items-center gap-4 ${isFullScreen ? 'px-6 py-3 border-b border-white/10' : ''}`}>
        {allDeals.map(deal => (
          <button
            key={deal.code}
            onClick={() => setActiveDeal(deal.code.toLowerCase())}
            className={`flex-1 max-w-xs p-4 rounded-xl border-2 transition-all ${
              activeDeal === deal.code.toLowerCase()
                ? 'border-blue-500 bg-blue-500/10'
                : 'border-white/10 bg-white/5 hover:border-white/30'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-white/60">{deal.type}</span>
              <span className="text-xs text-white/40">{deal.parties.length} nodes</span>
            </div>
            <h3 className="text-white font-semibold">{deal.name}</h3>
            <p className="text-white/60 text-sm">{formatAmount(deal.totalValue)}</p>
          </button>
        ))}
      </div>

      {/* View Mode & Search */}
      <div className={`flex items-center justify-between ${isFullScreen ? 'px-6 py-3' : ''}`}>
        <div className="flex items-center gap-2 bg-white/5 rounded-xl p-1">
          {(['graph', 'list', 'hierarchy'] as const).map(mode => (
            <button
              key={mode}
              onClick={() => setViewMode(mode)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                viewMode === mode
                  ? 'bg-white text-slate-900'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              {mode.charAt(0).toUpperCase() + mode.slice(1)}
            </button>
          ))}
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
          <input
            type="text"
            placeholder="Search entities..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 pr-4 py-2 bg-white/10 border border-white/20 rounded-xl text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-white/40 focus:ring-2 focus:ring-white/10 w-64"
          />
        </div>
      </div>

      {/* Content */}
      <div className={isFullScreen ? 'flex-1 overflow-hidden relative' : ''}>
        <AnimatePresence mode="wait">
          {viewMode === 'graph' && (
            <motion.div
              key="graph"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="h-full"
            >
              {renderGraph()}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Detail Panel */}
        <AnimatePresence>
          {selectedNode && renderDetailPanel()}
        </AnimatePresence>
      </div>

      {/* CSS for animations */}
      <style>{`
        @keyframes dash {
          to {
            stroke-dashoffset: -10;
          }
        }
      `}</style>
    </div>
  );
};

export default DealOntologyKnowledgeGraph;
