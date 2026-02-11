import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { springConfig } from '@/lib/animations';
import { TrustShield, TrustBadge, ShieldStatus } from '../shared/TrustShield';
import { 
  X, ZoomIn, ZoomOut, Maximize2, Filter, Search, Info, ChevronRight, 
  DollarSign, Users, FileText, Building, Zap, Brain, Lightbulb,
  AlertTriangle, CheckCircle2, Clock, TrendingUp, Network, Layers
} from 'lucide-react';
import { PROJECT_ATLAS, PROJECT_BEACON, PROJECT_CIPHER } from '@/stores/enhancedDemoData';

interface OntologyNode {
  id: string;
  type: 'deal' | 'stakeholder' | 'payment' | 'document' | 'escrow' | 'agent' | 'waterfall' | 'party';
  label: string;
  status: string;
  amount?: number;
  x: number;
  y: number;
  connections: string[];
  metadata?: Record<string, any>;
}

interface NewtonInsight {
  id: string;
  type: 'risk' | 'opportunity' | 'action' | 'info';
  title: string;
  description: string;
  confidence: number;
  relatedNodes: string[];
  priority: 'high' | 'medium' | 'low';
}

interface OntologyGraphGlassEnhancedProps {
  selectedDeal: string;
  onNavigate?: (section: string) => void;
}

const allDeals = [PROJECT_ATLAS, PROJECT_BEACON, PROJECT_CIPHER];

// Generate comprehensive ontology data from enhanced deals
const generateOntologyData = (dealCode: string): OntologyNode[] => {
  const deal = allDeals.find(d => d.code.toLowerCase() === dealCode.toLowerCase()) || PROJECT_ATLAS;
  const centerX = 400;
  const centerY = 300;
  const nodes: OntologyNode[] = [];
  
  // Central deal node
  nodes.push({
    id: `deal-${deal.code.toLowerCase()}`,
    type: 'deal',
    label: deal.name,
    status: deal.status,
    amount: deal.totalValue,
    x: centerX,
    y: centerY,
    connections: [],
    metadata: { type: deal.type, parties: deal.parties.length, documents: deal.documents.length }
  });

  // Party nodes (arranged in a circle around the deal)
  const partyRadius = 200;
  deal.parties.slice(0, 12).forEach((party, idx) => {
    const angle = (idx / Math.min(12, deal.parties.length)) * 2 * Math.PI - Math.PI / 2;
    nodes.push({
      id: `party-${party.id}`,
      type: 'party',
      label: party.name,
      status: party.kycStatus,
      x: centerX + Math.cos(angle) * partyRadius,
      y: centerY + Math.sin(angle) * partyRadius,
      connections: [`deal-${deal.code.toLowerCase()}`],
      metadata: { type: party.type, role: party.role }
    });
    nodes[0].connections.push(`party-${party.id}`);
  });

  // Waterfall tier nodes (arranged below the deal)
  deal.waterfall.slice(0, 6).forEach((tier, idx) => {
    const xOffset = (idx - (deal.waterfall.length - 1) / 2) * 100;
    nodes.push({
      id: `waterfall-${tier.id}`,
      type: 'waterfall',
      label: tier.name,
      status: tier.priority <= 2 ? 'funded' : tier.priority <= 4 ? 'pending' : 'queued',
      amount: tier.amount,
      x: centerX + xOffset,
      y: centerY + 280,
      connections: [`deal-${deal.code.toLowerCase()}`],
      metadata: { priority: tier.priority, recipients: tier.recipients }
    });
    nodes[0].connections.push(`waterfall-${tier.id}`);
  });

  // Document category nodes (arranged to the right)
  const docCategories = Array.from(new Set(deal.documents.map(d => d.category))).slice(0, 5);
  docCategories.forEach((cat, idx) => {
    const docs = deal.documents.filter(d => d.category === cat);
    const verified = docs.filter(d => d.status === 'verified' || d.status === 'executed').length;
    nodes.push({
      id: `doc-cat-${cat.replace(/\s+/g, '-').toLowerCase()}`,
      type: 'document',
      label: cat,
      status: verified === docs.length ? 'complete' : verified > 0 ? 'partial' : 'pending',
      x: centerX + 320,
      y: centerY - 100 + idx * 60,
      connections: [`deal-${deal.code.toLowerCase()}`],
      metadata: { count: docs.length, verified }
    });
    nodes[0].connections.push(`doc-cat-${cat.replace(/\s+/g, '-').toLowerCase()}`);
  });

  // AI Agent nodes (arranged to the left)
  const agents = [
    { id: 'agent-diligence', label: 'Diligence Agent', status: 'complete' },
    { id: 'agent-compliance', label: 'Compliance Agent', status: deal.parties.filter(p => p.kycStatus === 'verified').length === deal.parties.length ? 'complete' : 'active' },
    { id: 'agent-paying', label: 'Paying Agent', status: deal.readyPercentage === 100 ? 'ready' : 'pending' },
    { id: 'agent-newton', label: 'Newton AI', status: 'active' },
  ];
  agents.forEach((agent, idx) => {
    nodes.push({
      id: agent.id,
      type: 'agent',
      label: agent.label,
      status: agent.status,
      x: centerX - 320,
      y: centerY - 80 + idx * 60,
      connections: [`deal-${deal.code.toLowerCase()}`],
      metadata: {}
    });
    nodes[0].connections.push(agent.id);
  });

  return nodes;
};

// Generate Newton AI insights based on deal data
const generateNewtonInsights = (dealCode: string): NewtonInsight[] => {
  const deal = allDeals.find(d => d.code.toLowerCase() === dealCode.toLowerCase()) || PROJECT_ATLAS;
  const insights: NewtonInsight[] = [];

  // KYC-related insights
  const pendingKYC = deal.parties.filter(p => p.kycStatus === 'pending');
  if (pendingKYC.length > 0) {
    insights.push({
      id: 'insight-kyc',
      type: 'action',
      title: 'KYC Verification Required',
      description: `${pendingKYC.length} parties require KYC verification before disbursement can proceed. Priority: ${pendingKYC.slice(0, 3).map(p => p.name).join(', ')}`,
      confidence: 0.95,
      relatedNodes: pendingKYC.slice(0, 3).map(p => `party-${p.id}`),
      priority: 'high'
    });
  }

  // Document completion insights
  const missingDocs = deal.documents.filter(d => d.status === 'missing');
  const pendingDocs = deal.documents.filter(d => d.status === 'pending' || d.status === 'review');
  if (missingDocs.length > 0) {
    insights.push({
      id: 'insight-docs-missing',
      type: 'risk',
      title: 'Missing Critical Documents',
      description: `${missingDocs.length} documents are missing and required for closing. This may delay the transaction by 5-7 business days.`,
      confidence: 0.92,
      relatedNodes: [],
      priority: 'high'
    });
  }
  if (pendingDocs.length > 0) {
    insights.push({
      id: 'insight-docs-pending',
      type: 'info',
      title: 'Documents Under Review',
      description: `${pendingDocs.length} documents are currently under review. Expected completion: 2-3 business days.`,
      confidence: 0.88,
      relatedNodes: [],
      priority: 'medium'
    });
  }

  // Waterfall optimization insights
  const totalWaterfall = deal.waterfall.reduce((sum, t) => sum + t.amount, 0);
  const topTierPercent = (deal.waterfall[0]?.amount || 0) / totalWaterfall * 100;
  if (topTierPercent > 40) {
    insights.push({
      id: 'insight-waterfall',
      type: 'info',
      title: 'Waterfall Concentration',
      description: `${topTierPercent.toFixed(1)}% of proceeds are allocated to the first tier. Consider reviewing distribution structure for optimization.`,
      confidence: 0.85,
      relatedNodes: ['waterfall-1'],
      priority: 'low'
    });
  }

  // Deal readiness insight
  if (deal.readyPercentage >= 90) {
    insights.push({
      id: 'insight-ready',
      type: 'opportunity',
      title: 'Near Closing Readiness',
      description: `Deal is ${deal.readyPercentage}% ready for disbursement. ${deal.readyPercentage === 100 ? 'All conditions met - ready to execute.' : 'Final approvals pending.'}`,
      confidence: 0.97,
      relatedNodes: [`deal-${deal.code.toLowerCase()}`],
      priority: deal.readyPercentage === 100 ? 'high' : 'medium'
    });
  }

  // Party count insight
  if (deal.parties.length > 20) {
    insights.push({
      id: 'insight-complexity',
      type: 'info',
      title: 'Complex Party Structure',
      description: `This deal involves ${deal.parties.length} parties across multiple roles. Automated coordination is recommended.`,
      confidence: 0.90,
      relatedNodes: [],
      priority: 'medium'
    });
  }

  // Value-based insight
  if (deal.totalValue > 150000000) {
    insights.push({
      id: 'insight-value',
      type: 'info',
      title: 'Large Transaction Alert',
      description: `Transaction value of $${(deal.totalValue / 1000000).toFixed(1)}M exceeds standard thresholds. Enhanced due diligence protocols active.`,
      confidence: 0.99,
      relatedNodes: [`deal-${deal.code.toLowerCase()}`],
      priority: 'medium'
    });
  }

  return insights.slice(0, 5);
};

export const OntologyGraphGlassEnhanced: React.FC<OntologyGraphGlassEnhancedProps> = ({ 
  selectedDeal,
  onNavigate 
}) => {
  const [nodes, setNodes] = useState<OntologyNode[]>([]);
  const [insights, setInsights] = useState<NewtonInsight[]>([]);
  const [selectedNode, setSelectedNode] = useState<OntologyNode | null>(null);
  const [selectedInsight, setSelectedInsight] = useState<NewtonInsight | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [filterType, setFilterType] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [showInsights, setShowInsights] = useState(true);
  const [activeDeal, setActiveDeal] = useState(selectedDeal);
  
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);
  const lastPos = useRef({ x: 0, y: 0 });

  // Load ontology data
  useEffect(() => {
    setNodes(generateOntologyData(activeDeal));
    setInsights(generateNewtonInsights(activeDeal));
  }, [activeDeal]);

  // Filter nodes
  const filteredNodes = useMemo(() => {
    return nodes.filter(node => {
      const matchesFilter = !filterType || node.type === filterType;
      const matchesSearch = !searchQuery || 
        node.label.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesFilter && matchesSearch;
    });
  }, [nodes, filterType, searchQuery]);

  // Get node color based on type
  const getNodeColor = (type: string, status: string) => {
    const statusColors: Record<string, string> = {
      verified: '#00C853',
      complete: '#00C853',
      executed: '#00C853',
      funded: '#00C853',
      ready: '#007AFF',
      active: '#007AFF',
      pending: '#FF9500',
      partial: '#FF9500',
      queued: '#8E8E93',
      blocked: '#FF3B30',
      missing: '#FF3B30',
    };
    
    return statusColors[status] || '#8E8E93';
  };

  // Get node icon
  const getNodeIcon = (type: string) => {
    switch (type) {
      case 'deal': return Building;
      case 'party':
      case 'stakeholder': return Users;
      case 'payment': return DollarSign;
      case 'document': return FileText;
      case 'waterfall': return Layers;
      case 'agent': return Brain;
      default: return Info;
    }
  };

  // Get insight icon
  const getInsightIcon = (type: string) => {
    switch (type) {
      case 'risk': return AlertTriangle;
      case 'opportunity': return TrendingUp;
      case 'action': return Zap;
      default: return Lightbulb;
    }
  };

  // Get insight color
  const getInsightColor = (type: string) => {
    switch (type) {
      case 'risk': return '#FF3B30';
      case 'opportunity': return '#00C853';
      case 'action': return '#FF9500';
      default: return '#007AFF';
    }
  };

  // Format amount
  const formatAmount = (amount: number) => {
    if (amount >= 1000000) return `$${(amount / 1000000).toFixed(1)}M`;
    if (amount >= 1000) return `$${(amount / 1000).toFixed(0)}K`;
    return `$${amount}`;
  };

  // Handle mouse events for panning
  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.target === svgRef.current || (e.target as Element).tagName === 'svg') {
      isDragging.current = true;
      lastPos.current = { x: e.clientX, y: e.clientY };
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging.current) {
      const dx = e.clientX - lastPos.current.x;
      const dy = e.clientY - lastPos.current.y;
      setPan(prev => ({ x: prev.x + dx, y: prev.y + dy }));
      lastPos.current = { x: e.clientX, y: e.clientY };
    }
  };

  const handleMouseUp = () => {
    isDragging.current = false;
  };

  // Render connections
  const renderConnections = () => {
    const lines: JSX.Element[] = [];
    
    filteredNodes.forEach(node => {
      node.connections.forEach(targetId => {
        const target = nodes.find(n => n.id === targetId);
        if (target && filteredNodes.includes(target)) {
          const isHighlighted = hoveredNode === node.id || hoveredNode === targetId;
          lines.push(
            <motion.line
              key={`${node.id}-${targetId}`}
              x1={node.x}
              y1={node.y}
              x2={target.x}
              y2={target.y}
              stroke={isHighlighted ? '#007AFF' : 'rgba(255,255,255,0.15)'}
              strokeWidth={isHighlighted ? 2 : 1}
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.5 }}
            />
          );
        }
      });
    });
    
    return lines;
  };

  return (
    <div className="h-full flex bg-[#0a0a0a] rounded-2xl overflow-hidden">
      {/* Main Graph Area */}
      <div className="flex-1 relative" ref={containerRef}>
        {/* Controls */}
        <div className="absolute top-4 left-4 z-20 flex gap-2">
          {/* Deal Selector */}
          <div className="flex gap-1 p-1 bg-white/5 backdrop-blur-xl rounded-xl border border-white/10">
            {allDeals.map(deal => (
              <button
                key={deal.code}
                onClick={() => setActiveDeal(deal.code.toLowerCase())}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  activeDeal === deal.code.toLowerCase()
                    ? 'bg-white text-black'
                    : 'text-white/60 hover:text-white hover:bg-white/10'
                }`}
              >
                {deal.code}
              </button>
            ))}
          </div>
          
          {/* Zoom Controls */}
          <div className="flex gap-1 p-1 bg-white/5 backdrop-blur-xl rounded-xl border border-white/10">
            <button 
              onClick={() => setZoom(z => Math.min(z + 0.2, 2))}
              className="p-2 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button 
              onClick={() => setZoom(z => Math.max(z - 0.2, 0.5))}
              className="p-2 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button 
              onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }}
              className="p-2 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="absolute top-4 right-4 z-20 flex gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
            <input
              type="text"
              placeholder="Search nodes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-4 py-2 bg-white/5 backdrop-blur-xl border border-white/10 rounded-xl text-sm text-white placeholder-white/40 focus:outline-none focus:border-white/30 w-48"
            />
          </div>
          <button
            onClick={() => setShowInsights(!showInsights)}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-all ${
              showInsights
                ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
                : 'bg-white/5 text-white/60 border border-white/10 hover:text-white'
            }`}
          >
            <Brain className="w-4 h-4" />
            Newton AI
          </button>
        </div>

        {/* Type Filters */}
        <div className="absolute bottom-4 left-4 z-20 flex gap-2">
          {['deal', 'party', 'document', 'waterfall', 'agent'].map(type => (
            <button
              key={type}
              onClick={() => setFilterType(filterType === type ? null : type)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                filterType === type
                  ? 'bg-white text-black'
                  : 'bg-white/5 text-white/60 border border-white/10 hover:text-white hover:bg-white/10'
              }`}
            >
              {type.charAt(0).toUpperCase() + type.slice(1)}
            </button>
          ))}
        </div>

        {/* SVG Graph */}
        <svg
          ref={svgRef}
          className="w-full h-full cursor-grab active:cursor-grabbing"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
            {/* Connections */}
            {renderConnections()}
            
            {/* Nodes */}
            {filteredNodes.map(node => {
              const Icon = getNodeIcon(node.type);
              const color = getNodeColor(node.type, node.status);
              const isHovered = hoveredNode === node.id;
              const size = node.type === 'deal' ? 50 : 35;
              
              return (
                <g
                  key={node.id}
                  transform={`translate(${node.x}, ${node.y})`}
                  onMouseEnter={() => setHoveredNode(node.id)}
                  onMouseLeave={() => setHoveredNode(null)}
                  onClick={() => setSelectedNode(node)}
                  style={{ cursor: 'pointer' }}
                >
                  {/* Glow effect */}
                  <motion.circle
                    r={size + 10}
                    fill={color}
                    opacity={isHovered ? 0.2 : 0}
                    animate={{ opacity: isHovered ? 0.2 : 0 }}
                  />
                  
                  {/* Main circle */}
                  <motion.circle
                    r={size}
                    fill={`${color}20`}
                    stroke={color}
                    strokeWidth={isHovered ? 3 : 2}
                    animate={{ scale: isHovered ? 1.1 : 1 }}
                    transition={springConfig.standard}
                  />
                  
                  {/* Icon */}
                  <foreignObject
                    x={-size/2}
                    y={-size/2}
                    width={size}
                    height={size}
                    style={{ pointerEvents: 'none' }}
                  >
                    <div className="w-full h-full flex items-center justify-center">
                      <Icon className="w-5 h-5" style={{ color }} />
                    </div>
                  </foreignObject>
                  
                  {/* Label */}
                  <text
                    y={size + 16}
                    textAnchor="middle"
                    fill="white"
                    fontSize="11"
                    fontWeight="500"
                    opacity={0.8}
                  >
                    {node.label.length > 20 ? node.label.slice(0, 18) + '...' : node.label}
                  </text>
                  
                  {/* Amount badge */}
                  {node.amount && (
                    <text
                      y={size + 30}
                      textAnchor="middle"
                      fill={color}
                      fontSize="10"
                      fontWeight="600"
                    >
                      {formatAmount(node.amount)}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        </svg>

        {/* Node Detail Panel */}
        <AnimatePresence>
          {selectedNode && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="absolute bottom-4 right-4 w-80 bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-4 z-30"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div 
                    className="w-10 h-10 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: `${getNodeColor(selectedNode.type, selectedNode.status)}20` }}
                  >
                    {React.createElement(getNodeIcon(selectedNode.type), {
                      className: 'w-5 h-5',
                      style: { color: getNodeColor(selectedNode.type, selectedNode.status) }
                    })}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">{selectedNode.label}</p>
                    <p className="text-xs text-white/50">{selectedNode.type}</p>
                  </div>
                </div>
                <button 
                  onClick={() => setSelectedNode(null)}
                  className="p-1 rounded-lg hover:bg-white/10 transition-colors"
                >
                  <X className="w-4 h-4 text-white/50" />
                </button>
              </div>
              
              <div className="space-y-2">
                <div className="flex items-center justify-between p-2 bg-white/5 rounded-lg">
                  <span className="text-xs text-white/50">Status</span>
                  <span 
                    className="text-xs font-medium px-2 py-0.5 rounded-full"
                    style={{ 
                      backgroundColor: `${getNodeColor(selectedNode.type, selectedNode.status)}20`,
                      color: getNodeColor(selectedNode.type, selectedNode.status)
                    }}
                  >
                    {selectedNode.status}
                  </span>
                </div>
                {selectedNode.amount && (
                  <div className="flex items-center justify-between p-2 bg-white/5 rounded-lg">
                    <span className="text-xs text-white/50">Amount</span>
                    <span className="text-xs font-medium text-white">{formatAmount(selectedNode.amount)}</span>
                  </div>
                )}
                <div className="flex items-center justify-between p-2 bg-white/5 rounded-lg">
                  <span className="text-xs text-white/50">Connections</span>
                  <span className="text-xs font-medium text-white">{selectedNode.connections.length}</span>
                </div>
                {selectedNode.metadata && Object.entries(selectedNode.metadata).map(([key, value]) => (
                  <div key={key} className="flex items-center justify-between p-2 bg-white/5 rounded-lg">
                    <span className="text-xs text-white/50">{key}</span>
                    <span className="text-xs font-medium text-white">{String(value)}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Newton AI Insights Panel */}
      <AnimatePresence>
        {showInsights && (
          <motion.div
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 320, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={springConfig.standard}
            className="border-l border-white/10 bg-white/[0.02] overflow-hidden"
          >
            <div className="p-4 h-full overflow-auto">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-xl bg-purple-500/20 flex items-center justify-center">
                  <Brain className="w-4 h-4 text-purple-400" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">Newton AI Insights</h3>
                  <p className="text-xs text-white/50">{insights.length} insights generated</p>
                </div>
              </div>

              <div className="space-y-3">
                {insights.map((insight, idx) => {
                  const Icon = getInsightIcon(insight.type);
                  const color = getInsightColor(insight.type);
                  return (
                    <motion.div
                      key={insight.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.1 }}
                      className={`p-3 rounded-xl border cursor-pointer transition-all ${
                        selectedInsight?.id === insight.id
                          ? 'bg-white/10 border-white/20'
                          : 'bg-white/5 border-white/5 hover:border-white/10'
                      }`}
                      onClick={() => setSelectedInsight(selectedInsight?.id === insight.id ? null : insight)}
                    >
                      <div className="flex items-start gap-3">
                        <div 
                          className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                          style={{ backgroundColor: `${color}20` }}
                        >
                          <Icon className="w-4 h-4" style={{ color }} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="text-sm font-medium text-white">{insight.title}</p>
                            <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                              insight.priority === 'high' ? 'bg-red-500/20 text-red-400' :
                              insight.priority === 'medium' ? 'bg-amber-500/20 text-amber-400' :
                              'bg-white/10 text-white/50'
                            }`}>
                              {insight.priority}
                            </span>
                          </div>
                          <p className="text-xs text-white/60 line-clamp-2">{insight.description}</p>
                          <div className="flex items-center gap-2 mt-2">
                            <div className="h-1 flex-1 bg-white/10 rounded-full overflow-hidden">
                              <div 
                                className="h-full rounded-full"
                                style={{ width: `${insight.confidence * 100}%`, backgroundColor: color }}
                              />
                            </div>
                            <span className="text-[10px] text-white/40">{(insight.confidence * 100).toFixed(0)}%</span>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              {/* Stats */}
              <div className="mt-6 p-4 bg-white/5 rounded-xl border border-white/5">
                <p className="text-xs text-white/50 uppercase tracking-wider mb-3">Analysis Summary</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-lg font-semibold text-white">{nodes.length}</p>
                    <p className="text-xs text-white/50">Entities</p>
                  </div>
                  <div>
                    <p className="text-lg font-semibold text-white">
                      {nodes.reduce((sum, n) => sum + n.connections.length, 0)}
                    </p>
                    <p className="text-xs text-white/50">Connections</p>
                  </div>
                  <div>
                    <p className="text-lg font-semibold text-green-400">
                      {nodes.filter(n => ['verified', 'complete', 'executed', 'funded'].includes(n.status)).length}
                    </p>
                    <p className="text-xs text-white/50">Verified</p>
                  </div>
                  <div>
                    <p className="text-lg font-semibold text-amber-400">
                      {nodes.filter(n => ['pending', 'partial', 'queued'].includes(n.status)).length}
                    </p>
                    <p className="text-xs text-white/50">Pending</p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default OntologyGraphGlassEnhanced;
