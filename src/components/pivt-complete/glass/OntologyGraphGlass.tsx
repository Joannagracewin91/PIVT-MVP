import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { springConfig } from '@/lib/animations';
import { TrustShield, TrustBadge, ShieldStatus } from '../shared/TrustShield';
import { X, ZoomIn, ZoomOut, Maximize2, Filter, Search, Info, ChevronRight, DollarSign, Users, FileText, Building } from 'lucide-react';

interface OntologyNode {
  id: string;
  type: 'deal' | 'stakeholder' | 'payment' | 'document' | 'escrow' | 'agent';
  label: string;
  status: string;
  amount?: number;
  x: number;
  y: number;
  connections: string[];
  metadata?: Record<string, any>;
}

interface OntologyGraphGlassProps {
  selectedDeal: string;
}

// Generate mock ontology data
const generateOntologyData = (dealId: string): OntologyNode[] => {
  const centerX = 400;
  const centerY = 300;
  
  return [
    // Central deal node
    { id: 'deal-atlas', type: 'deal', label: 'Project ATLAS', status: 'active', amount: 142500000, x: centerX, y: centerY, connections: ['escrow-main', 'stakeholder-apex', 'stakeholder-meridian', 'doc-spa', 'agent-diligence'] },
    
    // Escrow
    { id: 'escrow-main', type: 'escrow', label: 'Main Escrow', status: 'funded', amount: 142500000, x: centerX, y: centerY - 150, connections: ['payment-1', 'payment-2', 'payment-3'] },
    
    // Stakeholders
    { id: 'stakeholder-apex', type: 'stakeholder', label: 'Apex Capital', status: 'verified', amount: 52000000, x: centerX - 200, y: centerY - 80, connections: ['payment-1'] },
    { id: 'stakeholder-meridian', type: 'stakeholder', label: 'Meridian Partners', status: 'verified', amount: 38000000, x: centerX + 200, y: centerY - 80, connections: ['payment-2'] },
    { id: 'stakeholder-thornwood', type: 'stakeholder', label: 'Thornwood Holdings', status: 'pending', amount: 28500000, x: centerX - 180, y: centerY + 120, connections: ['payment-3'] },
    { id: 'stakeholder-acme', type: 'stakeholder', label: 'Acme Ventures', status: 'blocked', amount: 24000000, x: centerX + 180, y: centerY + 120, connections: [] },
    
    // Payments
    { id: 'payment-1', type: 'payment', label: 'Secured Debt', status: 'ready', amount: 45000000, x: centerX - 100, y: centerY - 200, connections: [] },
    { id: 'payment-2', type: 'payment', label: 'Transaction Fees', status: 'executed', amount: 2500000, x: centerX + 100, y: centerY - 200, connections: [] },
    { id: 'payment-3', type: 'payment', label: 'Preferred Equity', status: 'pending', amount: 62000000, x: centerX, y: centerY - 250, connections: [] },
    
    // Documents
    { id: 'doc-spa', type: 'document', label: 'Stock Purchase Agreement', status: 'executed', x: centerX + 250, y: centerY, connections: [] },
    { id: 'doc-escrow', type: 'document', label: 'Escrow Agreement', status: 'executed', x: centerX + 280, y: centerY + 60, connections: [] },
    
    // Agents
    { id: 'agent-diligence', type: 'agent', label: 'Diligence Agent', status: 'complete', x: centerX - 250, y: centerY, connections: ['agent-compliance'] },
    { id: 'agent-compliance', type: 'agent', label: 'Compliance Agent', status: 'complete', x: centerX - 280, y: centerY + 60, connections: ['agent-paying'] },
    { id: 'agent-paying', type: 'agent', label: 'Paying Agent', status: 'ready', x: centerX - 250, y: centerY + 120, connections: [] },
  ];
};

export const OntologyGraphGlass: React.FC<OntologyGraphGlassProps> = ({ selectedDeal }) => {
  const [nodes, setNodes] = useState<OntologyNode[]>([]);
  const [selectedNode, setSelectedNode] = useState<OntologyNode | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [filterType, setFilterType] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);
  const lastPos = useRef({ x: 0, y: 0 });

  // Load ontology data
  useEffect(() => {
    setNodes(generateOntologyData(selectedDeal));
  }, [selectedDeal]);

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
      blocked: '#FF3B30',
    };
    
    return statusColors[status] || '#8E8E93';
  };

  // Get node icon
  const getNodeIcon = (type: string) => {
    switch (type) {
      case 'deal':
        return '◉';
      case 'stakeholder':
        return '◎';
      case 'payment':
        return '◆';
      case 'document':
        return '◳';
      case 'escrow':
        return '◈';
      case 'agent':
        return '⚙';
      default:
        return '○';
    }
  };

  // Format amount
  const formatAmount = (n: number) => {
    if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
    if (n >= 1e6) return `$${(n / 1e6).toFixed(1)}M`;
    if (n >= 1e3) return `$${(n / 1e3).toFixed(0)}K`;
    return `$${n.toLocaleString()}`;
  };

  // Handle pan
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.target === svgRef.current || (e.target as Element).tagName === 'svg') {
      isDragging.current = true;
      lastPos.current = { x: e.clientX, y: e.clientY };
    }
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (isDragging.current) {
      const dx = e.clientX - lastPos.current.x;
      const dy = e.clientY - lastPos.current.y;
      setPan(prev => ({ x: prev.x + dx, y: prev.y + dy }));
      lastPos.current = { x: e.clientX, y: e.clientY };
    }
  }, []);

  const handleMouseUp = useCallback(() => {
    isDragging.current = false;
  }, []);

  // Handle zoom
  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    setZoom(prev => Math.min(Math.max(prev * delta, 0.5), 2));
  }, []);

  return (
    <div className="h-[calc(100vh-200px)] flex flex-col">
      {/* Toolbar */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ontology..."
              className="pl-10 pr-4 py-2 rounded-xl bg-white/5 border border-white/10 text-white text-sm outline-none focus:border-white/20 transition-colors placeholder:text-white/40 w-64"
            />
          </div>

          {/* Type filters */}
          <div className="flex items-center gap-1 p-1 bg-white/5 rounded-xl">
            {['deal', 'stakeholder', 'payment', 'document', 'agent'].map(type => (
              <button
                key={type}
                onClick={() => setFilterType(filterType === type ? null : type)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  filterType === type
                    ? 'bg-white text-black'
                    : 'text-white/60 hover:text-white hover:bg-white/5'
                }`}
              >
                {getNodeIcon(type)} {type}
              </button>
            ))}
          </div>
        </div>

        {/* Zoom controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setZoom(prev => Math.min(prev * 1.2, 2))}
            className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors"
          >
            <ZoomIn className="w-4 h-4 text-white/60" />
          </button>
          <span className="text-xs text-white/40 w-12 text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            onClick={() => setZoom(prev => Math.max(prev * 0.8, 0.5))}
            className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors"
          >
            <ZoomOut className="w-4 h-4 text-white/60" />
          </button>
          <button
            onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }}
            className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors"
          >
            <Maximize2 className="w-4 h-4 text-white/60" />
          </button>
        </div>
      </div>

      {/* Graph Canvas */}
      <div
        ref={containerRef}
        className="flex-1 bg-[#0A0A0A] rounded-2xl border border-white/10 overflow-hidden relative"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
      >
        <svg
          ref={svgRef}
          className="w-full h-full"
          style={{ cursor: isDragging.current ? 'grabbing' : 'grab' }}
        >
          <defs>
            {/* Glow filter */}
            <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="4" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            
            {/* Arrow marker */}
            <marker
              id="arrowhead"
              markerWidth="10"
              markerHeight="7"
              refX="10"
              refY="3.5"
              orient="auto"
            >
              <polygon points="0 0, 10 3.5, 0 7" fill="rgba(255,255,255,0.2)" />
            </marker>
          </defs>

          <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
            {/* Connections */}
            {filteredNodes.map(node =>
              node.connections.map(targetId => {
                const target = nodes.find(n => n.id === targetId);
                if (!target) return null;
                
                const isHighlighted = hoveredNode === node.id || hoveredNode === targetId;
                
                return (
                  <motion.line
                    key={`${node.id}-${targetId}`}
                    x1={node.x}
                    y1={node.y}
                    x2={target.x}
                    y2={target.y}
                    stroke={isHighlighted ? 'rgba(255,255,255,0.4)' : 'rgba(255,255,255,0.1)'}
                    strokeWidth={isHighlighted ? 2 : 1}
                    markerEnd="url(#arrowhead)"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.5 }}
                  />
                );
              })
            )}

            {/* Nodes */}
            {filteredNodes.map((node, index) => {
              const color = getNodeColor(node.type, node.status);
              const isHovered = hoveredNode === node.id;
              const isSelected = selectedNode?.id === node.id;
              
              return (
                <motion.g
                  key={node.id}
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ ...springConfig.standard, delay: index * 0.02 }}
                  style={{ cursor: 'pointer' }}
                  onMouseEnter={() => setHoveredNode(node.id)}
                  onMouseLeave={() => setHoveredNode(null)}
                  onClick={() => setSelectedNode(node)}
                >
                  {/* Node glow */}
                  {(isHovered || isSelected) && (
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={35}
                      fill={color}
                      opacity={0.2}
                      filter="url(#glow)"
                    />
                  )}
                  
                  {/* Node background */}
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={isHovered || isSelected ? 28 : 24}
                    fill="#1A1A1A"
                    stroke={color}
                    strokeWidth={isSelected ? 3 : 2}
                  />
                  
                  {/* Node icon */}
                  <text
                    x={node.x}
                    y={node.y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill={color}
                    fontSize={16}
                    fontWeight="bold"
                  >
                    {getNodeIcon(node.type)}
                  </text>
                  
                  {/* Node label */}
                  <text
                    x={node.x}
                    y={node.y + 40}
                    textAnchor="middle"
                    fill="rgba(255,255,255,0.8)"
                    fontSize={11}
                    fontWeight="500"
                  >
                    {node.label}
                  </text>
                  
                  {/* Amount (if applicable) */}
                  {node.amount && (
                    <text
                      x={node.x}
                      y={node.y + 54}
                      textAnchor="middle"
                      fill="rgba(255,255,255,0.4)"
                      fontSize={10}
                      fontFamily="SF Mono, monospace"
                    >
                      {formatAmount(node.amount)}
                    </text>
                  )}
                </motion.g>
              );
            })}
          </g>
        </svg>

        {/* Legend */}
        <div className="absolute bottom-4 left-4 bg-black/60 backdrop-blur-sm rounded-xl p-4 border border-white/10">
          <p className="text-[10px] text-white/40 uppercase tracking-wide mb-2">Legend</p>
          <div className="space-y-2">
            {[
              { color: '#00C853', label: 'Verified / Complete' },
              { color: '#007AFF', label: 'Active / Ready' },
              { color: '#FF9500', label: 'Pending' },
              { color: '#FF3B30', label: 'Blocked' },
            ].map(item => (
              <div key={item.label} className="flex items-center gap-2">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-[11px] text-white/60">{item.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Stats */}
        <div className="absolute top-4 right-4 bg-black/60 backdrop-blur-sm rounded-xl p-4 border border-white/10">
          <p className="text-[10px] text-white/40 uppercase tracking-wide mb-2">Ontology Stats</p>
          <div className="space-y-1">
            <p className="text-[13px] text-white">{nodes.length} nodes</p>
            <p className="text-[13px] text-white">
              {nodes.reduce((sum, n) => sum + n.connections.length, 0)} connections
            </p>
          </div>
        </div>
      </div>

      {/* Node Detail Panel */}
      <AnimatePresence>
        {selectedNode && (
          <NodeDetailPanel
            node={selectedNode}
            onClose={() => setSelectedNode(null)}
            formatAmount={formatAmount}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

// Node Detail Panel
const NodeDetailPanel: React.FC<{
  node: OntologyNode;
  onClose: () => void;
  formatAmount: (n: number) => string;
}> = ({ node, onClose, formatAmount }) => {
  const getShieldStatus = (): ShieldStatus => {
    if (['verified', 'complete', 'executed', 'funded'].includes(node.status)) return 'verified';
    if (node.status === 'blocked') return 'flagged';
    return 'checking';
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 300 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 300 }}
      transition={springConfig.standard}
      className="absolute top-0 right-0 w-80 h-full bg-[#111111] border-l border-white/10 overflow-y-auto"
    >
      {/* Header */}
      <div className="p-4 border-b border-white/10 flex items-center justify-between">
        <h3 className="text-white font-medium">Node Details</h3>
        <button
          onClick={onClose}
          className="w-8 h-8 rounded-lg hover:bg-white/5 flex items-center justify-center transition-colors"
        >
          <X className="w-4 h-4 text-white/60" />
        </button>
      </div>

      {/* Content */}
      <div className="p-4 space-y-6">
        {/* Trust Shield */}
        <div className="flex justify-center">
          <TrustShield
            status={getShieldStatus()}
            label={node.status}
            size="lg"
          />
        </div>

        {/* Basic Info */}
        <div>
          <p className="text-[10px] text-white/40 uppercase tracking-wide mb-2">
            {node.type}
          </p>
          <h2 className="text-xl font-semibold text-white">{node.label}</h2>
          {node.amount && (
            <p className="text-2xl font-semibold text-white/80 pivt-financial-number mt-2">
              {formatAmount(node.amount)}
            </p>
          )}
        </div>

        {/* Status */}
        <div>
          <p className="text-[10px] text-white/40 uppercase tracking-wide mb-2">Status</p>
          <TrustBadge status={getShieldStatus()} label={node.status} />
        </div>

        {/* Connections */}
        <div>
          <p className="text-[10px] text-white/40 uppercase tracking-wide mb-2">
            Connections ({node.connections.length})
          </p>
          <div className="space-y-2">
            {node.connections.map(connId => (
              <div
                key={connId}
                className="flex items-center justify-between p-3 bg-white/5 rounded-xl"
              >
                <span className="text-[13px] text-white/80">{connId}</span>
                <ChevronRight className="w-4 h-4 text-white/20" />
              </div>
            ))}
            {node.connections.length === 0 && (
              <p className="text-[13px] text-white/40">No connections</p>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="space-y-2">
          <button className="w-full py-3 rounded-xl bg-white text-black text-[13px] font-medium hover:bg-white/90 transition-colors">
            View Full Details
          </button>
          <button className="w-full py-3 rounded-xl bg-white/5 text-white/60 text-[13px] font-medium hover:bg-white/10 transition-colors">
            Trace Lineage
          </button>
        </div>
      </div>
    </motion.div>
  );
};
