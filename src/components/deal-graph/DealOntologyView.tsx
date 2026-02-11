/**
 * Deal Ontology View - The "God View"
 * Interactive knowledge graph showing how all entities in a deal connect
 */

import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User,
  DollarSign,
  FileText,
  AlertTriangle,
  Building,
  X,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Filter,
  Eye,
  EyeOff,
  ChevronRight,
  CheckCircle2,
  Clock,
  AlertCircle,
  Link2,
  ArrowRight,
  RefreshCw,
  Download,
  Search,
  Layers,
  Target,
  Sparkles,
} from 'lucide-react';

// =============================================================================
// TYPES
// =============================================================================

type EntityType = 'stakeholder' | 'payment' | 'document' | 'discrepancy' | 'wire';
type EntityStatus = 'verified' | 'pending' | 'critical' | 'resolved';
type RelationType = 'owns' | 'flagged_in' | 'verified_by' | 'receives' | 'references' | 'blocks';

interface GraphNode {
  id: string;
  type: EntityType;
  label: string;
  status: EntityStatus;
  data: Record<string, any>;
  x?: number;
  y?: number;
  vx?: number;
  vy?: number;
}

interface GraphEdge {
  id: string;
  source: string;
  target: string;
  relation: RelationType;
  label?: string;
}

interface DealGraphData {
  dealId: string;
  dealName: string;
  nodes: GraphNode[];
  edges: GraphEdge[];
}

// =============================================================================
// CONSTANTS
// =============================================================================

const ENTITY_CONFIG: Record<EntityType, { icon: React.ElementType; color: string; bgColor: string }> = {
  stakeholder: { icon: User, color: '#60A5FA', bgColor: 'rgba(96, 165, 250, 0.2)' },
  payment: { icon: DollarSign, color: '#34D399', bgColor: 'rgba(52, 211, 153, 0.2)' },
  document: { icon: FileText, color: '#A78BFA', bgColor: 'rgba(167, 139, 250, 0.2)' },
  discrepancy: { icon: AlertTriangle, color: '#FBBF24', bgColor: 'rgba(251, 191, 36, 0.2)' },
  wire: { icon: Building, color: '#F472B6', bgColor: 'rgba(244, 114, 182, 0.2)' },
};

const STATUS_COLORS: Record<EntityStatus, { fill: string; stroke: string; glow: string }> = {
  verified: { fill: '#10B981', stroke: '#059669', glow: 'rgba(16, 185, 129, 0.5)' },
  pending: { fill: '#F59E0B', stroke: '#D97706', glow: 'rgba(245, 158, 11, 0.5)' },
  critical: { fill: '#EF4444', stroke: '#DC2626', glow: 'rgba(239, 68, 68, 0.5)' },
  resolved: { fill: '#6B7280', stroke: '#4B5563', glow: 'rgba(107, 114, 128, 0.3)' },
};

const RELATION_LABELS: Record<RelationType, string> = {
  owns: 'owns',
  flagged_in: 'flagged in',
  verified_by: 'verified by',
  receives: 'receives',
  references: 'references',
  blocks: 'blocks',
};

// =============================================================================
// DEMO DATA
// =============================================================================

function generateDemoData(): DealGraphData {
  const nodes: GraphNode[] = [
    // Stakeholders
    { id: 'sh-1', type: 'stakeholder', label: 'Sarah Chen', status: 'verified', data: { role: 'Founder', ownership: '35.2%', email: 'sarah@techcorp.com', verified: true } },
    { id: 'sh-2', type: 'stakeholder', label: 'Michael Rodriguez', status: 'critical', data: { role: 'Co-Founder', ownership: '28.5%', email: 'michael@techcorp.com', verified: false, issue: 'Name mismatch in cap table' } },
    { id: 'sh-3', type: 'stakeholder', label: 'Apex Capital', status: 'verified', data: { role: 'Series A Lead', ownership: '18.3%', email: 'admin@apex.vc', verified: true } },
    { id: 'sh-4', type: 'stakeholder', label: 'Innovation Ventures', status: 'pending', data: { role: 'Seed Investor', ownership: '8.7%', email: 'ops@innovation.vc', verified: false, issue: 'Missing tax ID' } },
    { id: 'sh-5', type: 'stakeholder', label: 'James Wilson', status: 'verified', data: { role: 'Angel Investor', ownership: '4.2%', email: 'jwilson@email.com', verified: true } },
    { id: 'sh-6', type: 'stakeholder', label: 'Emily Park', status: 'verified', data: { role: 'Employee', ownership: '2.1%', email: 'emily@techcorp.com', verified: true } },
    { id: 'sh-7', type: 'stakeholder', label: 'David Kim', status: 'pending', data: { role: 'Advisor', ownership: '1.5%', email: 'david.kim@advisory.com', verified: false } },
    { id: 'sh-8', type: 'stakeholder', label: 'TechStart Fund', status: 'verified', data: { role: 'Pre-Seed', ownership: '1.5%', email: 'fund@techstart.io', verified: true } },
    
    // Payments
    { id: 'pay-1', type: 'payment', label: '$35.6M Payment', status: 'critical', data: { amount: 35600000, recipient: 'Sarah Chen', status: 'blocked', issue: 'Bank account mismatch' } },
    { id: 'pay-2', type: 'payment', label: '$28.8M Payment', status: 'pending', data: { amount: 28800000, recipient: 'Michael Rodriguez', status: 'pending_verification' } },
    { id: 'pay-3', type: 'payment', label: '$18.5M Payment', status: 'verified', data: { amount: 18500000, recipient: 'Apex Capital', status: 'ready' } },
    { id: 'pay-4', type: 'payment', label: '$8.8M Payment', status: 'pending', data: { amount: 8800000, recipient: 'Innovation Ventures', status: 'pending_kyc' } },
    { id: 'pay-5', type: 'payment', label: '$4.2M Payment', status: 'verified', data: { amount: 4200000, recipient: 'James Wilson', status: 'ready' } },
    
    // Documents
    { id: 'doc-1', type: 'document', label: 'Cap Table v3', status: 'verified', data: { type: 'Cap Table', uploaded: '2024-01-15', pages: 12 } },
    { id: 'doc-2', type: 'document', label: 'Payout Schedule', status: 'critical', data: { type: 'Payout Schedule', uploaded: '2024-01-16', pages: 8, issue: 'Amount discrepancy' } },
    { id: 'doc-3', type: 'document', label: 'SPA Agreement', status: 'verified', data: { type: 'SPA', uploaded: '2024-01-10', pages: 45 } },
    { id: 'doc-4', type: 'document', label: 'Wire Instructions', status: 'pending', data: { type: 'Wire Instructions', uploaded: '2024-01-17', pages: 3 } },
    { id: 'doc-5', type: 'document', label: 'KYC Package', status: 'verified', data: { type: 'KYC', uploaded: '2024-01-12', pages: 24 } },
    
    // Discrepancies
    { id: 'disc-1', type: 'discrepancy', label: 'Name Mismatch', status: 'critical', data: { severity: 'critical', field: 'name', valueA: 'Michael Rodriguez', valueB: 'M. Rodriguez', source: 'Cap Table vs Wire' } },
    { id: 'disc-2', type: 'discrepancy', label: 'Amount Discrepancy', status: 'critical', data: { severity: 'critical', field: 'amount', valueA: '$28,846,875', valueB: '$28,800,000', source: 'Payout vs Cap Table' } },
    { id: 'disc-3', type: 'discrepancy', label: 'Bank Account Changed', status: 'critical', data: { severity: 'critical', field: 'bank_account', valueA: '****4567', valueB: '****4568', source: 'Wire Instructions' } },
    { id: 'disc-4', type: 'discrepancy', label: 'Missing Tax ID', status: 'pending', data: { severity: 'medium', field: 'tax_id', entity: 'Innovation Ventures', source: 'KYC Package' } },
    
    // Wire Instructions
    { id: 'wire-1', type: 'wire', label: 'Sarah Chen Wire', status: 'critical', data: { bank: 'Chase Bank', routing: '021000021', account: '****4568', status: 'flagged' } },
    { id: 'wire-2', type: 'wire', label: 'Michael Rodriguez Wire', status: 'pending', data: { bank: 'Bank of America', routing: '026009593', account: '****7890', status: 'pending' } },
    { id: 'wire-3', type: 'wire', label: 'Apex Capital Wire', status: 'verified', data: { bank: 'Wells Fargo', routing: '121000248', account: '****3456', status: 'verified' } },
    { id: 'wire-4', type: 'wire', label: 'Innovation Ventures Wire', status: 'pending', data: { bank: 'Citibank', routing: '021000089', account: '****2345', status: 'pending' } },
  ];
  
  const edges: GraphEdge[] = [
    // Stakeholder → Payment (owns)
    { id: 'e1', source: 'sh-1', target: 'pay-1', relation: 'receives' },
    { id: 'e2', source: 'sh-2', target: 'pay-2', relation: 'receives' },
    { id: 'e3', source: 'sh-3', target: 'pay-3', relation: 'receives' },
    { id: 'e4', source: 'sh-4', target: 'pay-4', relation: 'receives' },
    { id: 'e5', source: 'sh-5', target: 'pay-5', relation: 'receives' },
    
    // Stakeholder → Wire (owns)
    { id: 'e6', source: 'sh-1', target: 'wire-1', relation: 'owns' },
    { id: 'e7', source: 'sh-2', target: 'wire-2', relation: 'owns' },
    { id: 'e8', source: 'sh-3', target: 'wire-3', relation: 'owns' },
    { id: 'e9', source: 'sh-4', target: 'wire-4', relation: 'owns' },
    
    // Discrepancy → Document (flagged_in)
    { id: 'e10', source: 'disc-1', target: 'doc-1', relation: 'flagged_in' },
    { id: 'e11', source: 'disc-2', target: 'doc-2', relation: 'flagged_in' },
    { id: 'e12', source: 'disc-3', target: 'doc-4', relation: 'flagged_in' },
    { id: 'e13', source: 'disc-4', target: 'doc-5', relation: 'flagged_in' },
    
    // Discrepancy → Stakeholder (blocks)
    { id: 'e14', source: 'disc-1', target: 'sh-2', relation: 'blocks' },
    { id: 'e15', source: 'disc-3', target: 'sh-1', relation: 'blocks' },
    { id: 'e16', source: 'disc-4', target: 'sh-4', relation: 'blocks' },
    
    // Discrepancy → Payment (blocks)
    { id: 'e17', source: 'disc-1', target: 'pay-2', relation: 'blocks' },
    { id: 'e18', source: 'disc-3', target: 'pay-1', relation: 'blocks' },
    
    // Wire → Document (verified_by)
    { id: 'e19', source: 'wire-3', target: 'doc-4', relation: 'verified_by' },
    
    // Document → Document (references)
    { id: 'e20', source: 'doc-2', target: 'doc-1', relation: 'references' },
    { id: 'e21', source: 'doc-3', target: 'doc-1', relation: 'references' },
    
    // Stakeholder → Document (references)
    { id: 'e22', source: 'sh-1', target: 'doc-1', relation: 'references' },
    { id: 'e23', source: 'sh-2', target: 'doc-1', relation: 'references' },
    { id: 'e24', source: 'sh-3', target: 'doc-1', relation: 'references' },
  ];
  
  return {
    dealId: 'deal-001',
    dealName: 'TechCorp Acquisition',
    nodes,
    edges,
  };
}

// =============================================================================
// FORCE SIMULATION
// =============================================================================

function useForceSimulation(
  nodes: GraphNode[],
  edges: GraphEdge[],
  width: number,
  height: number
) {
  const [positions, setPositions] = useState<Map<string, { x: number; y: number }>>(new Map());
  const animationRef = useRef<number>();
  const nodesRef = useRef<GraphNode[]>([]);
  
  useEffect(() => {
    // Initialize positions
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = Math.min(width, height) * 0.35;
    
    // Group nodes by type for better layout
    const nodesByType = new Map<EntityType, GraphNode[]>();
    nodes.forEach(node => {
      const group = nodesByType.get(node.type) || [];
      group.push(node);
      nodesByType.set(node.type, group);
    });
    
    // Position nodes in clusters by type
    const typeAngles: Record<EntityType, number> = {
      stakeholder: 0,
      payment: Math.PI * 0.4,
      wire: Math.PI * 0.8,
      document: Math.PI * 1.2,
      discrepancy: Math.PI * 1.6,
    };
    
    nodesRef.current = nodes.map(node => {
      const typeNodes = nodesByType.get(node.type) || [];
      const index = typeNodes.indexOf(node);
      const count = typeNodes.length;
      const baseAngle = typeAngles[node.type];
      const spread = Math.PI * 0.3;
      const angle = baseAngle + (index - count / 2) * (spread / Math.max(count, 1));
      const r = radius * (0.7 + Math.random() * 0.3);
      
      return {
        ...node,
        x: centerX + Math.cos(angle) * r,
        y: centerY + Math.sin(angle) * r,
        vx: 0,
        vy: 0,
      };
    });
    
    // Create edge lookup
    const edgeMap = new Map<string, string[]>();
    edges.forEach(edge => {
      const sources = edgeMap.get(edge.source) || [];
      sources.push(edge.target);
      edgeMap.set(edge.source, sources);
      
      const targets = edgeMap.get(edge.target) || [];
      targets.push(edge.source);
      edgeMap.set(edge.target, targets);
    });
    
    // Force simulation
    let iteration = 0;
    const maxIterations = 100;
    
    const simulate = () => {
      if (iteration >= maxIterations) {
        const newPositions = new Map<string, { x: number; y: number }>();
        nodesRef.current.forEach(node => {
          newPositions.set(node.id, { x: node.x!, y: node.y! });
        });
        setPositions(newPositions);
        return;
      }
      
      const alpha = 1 - iteration / maxIterations;
      const nodes = nodesRef.current;
      
      // Repulsion between all nodes
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[j].x! - nodes[i].x!;
          const dy = nodes[j].y! - nodes[i].y!;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          const force = (150 * alpha) / dist;
          
          const fx = (dx / dist) * force;
          const fy = (dy / dist) * force;
          
          nodes[i].vx! -= fx;
          nodes[i].vy! -= fy;
          nodes[j].vx! += fx;
          nodes[j].vy! += fy;
        }
      }
      
      // Attraction along edges
      edges.forEach(edge => {
        const source = nodes.find(n => n.id === edge.source);
        const target = nodes.find(n => n.id === edge.target);
        if (!source || !target) return;
        
        const dx = target.x! - source.x!;
        const dy = target.y! - source.y!;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const force = (dist - 120) * 0.05 * alpha;
        
        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;
        
        source.vx! += fx;
        source.vy! += fy;
        target.vx! -= fx;
        target.vy! -= fy;
      });
      
      // Center gravity
      nodes.forEach(node => {
        node.vx! += (centerX - node.x!) * 0.01 * alpha;
        node.vy! += (centerY - node.y!) * 0.01 * alpha;
      });
      
      // Apply velocities
      nodes.forEach(node => {
        node.vx! *= 0.8;
        node.vy! *= 0.8;
        node.x! += node.vx!;
        node.y! += node.vy!;
        
        // Bounds
        node.x = Math.max(50, Math.min(width - 50, node.x!));
        node.y = Math.max(50, Math.min(height - 50, node.y!));
      });
      
      iteration++;
      
      // Update positions periodically
      if (iteration % 10 === 0 || iteration >= maxIterations) {
        const newPositions = new Map<string, { x: number; y: number }>();
        nodes.forEach(node => {
          newPositions.set(node.id, { x: node.x!, y: node.y! });
        });
        setPositions(newPositions);
      }
      
      animationRef.current = requestAnimationFrame(simulate);
    };
    
    simulate();
    
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [nodes, edges, width, height]);
  
  return positions;
}

// =============================================================================
// GRAPH NODE COMPONENT
// =============================================================================

interface GraphNodeProps {
  node: GraphNode;
  x: number;
  y: number;
  isSelected: boolean;
  isHighlighted: boolean;
  isDimmed: boolean;
  onClick: () => void;
  onHover: (hovering: boolean) => void;
}

const GraphNodeComponent: React.FC<GraphNodeProps> = ({
  node,
  x,
  y,
  isSelected,
  isHighlighted,
  isDimmed,
  onClick,
  onHover,
}) => {
  const config = ENTITY_CONFIG[node.type];
  const statusColor = STATUS_COLORS[node.status];
  const Icon = config.icon;
  const nodeSize = 24;
  
  const hasCriticalIssue = node.status === 'critical';
  
  return (
    <g
      transform={`translate(${x}, ${y})`}
      onClick={onClick}
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
      style={{ cursor: 'pointer' }}
      opacity={isDimmed ? 0.3 : 1}
    >
      {/* Glow effect for critical/selected */}
      {(hasCriticalIssue || isSelected) && (
        <circle
          r={nodeSize + 8}
          fill="none"
          stroke={isSelected ? '#3B82F6' : statusColor.glow}
          strokeWidth={isSelected ? 3 : 2}
          opacity={0.6}
        >
          {hasCriticalIssue && !isSelected && (
            <animate
              attributeName="r"
              values={`${nodeSize + 6};${nodeSize + 12};${nodeSize + 6}`}
              dur="2s"
              repeatCount="indefinite"
            />
          )}
          {hasCriticalIssue && !isSelected && (
            <animate
              attributeName="opacity"
              values="0.6;0.2;0.6"
              dur="2s"
              repeatCount="indefinite"
            />
          )}
        </circle>
      )}
      
      {/* Status ring */}
      <circle
        r={nodeSize + 2}
        fill="none"
        stroke={statusColor.stroke}
        strokeWidth={3}
      />
      
      {/* Main circle */}
      <circle
        r={nodeSize}
        fill={config.bgColor}
        stroke={config.color}
        strokeWidth={2}
      />
      
      {/* Icon */}
      <Icon
        x={-12}
        y={-12}
        width={24}
        height={24}
        color={config.color}
      />
      
      {/* Label */}
      <text
        y={nodeSize + 16}
        textAnchor="middle"
        fill="#E4E4E7"
        fontSize={11}
        fontWeight={500}
      >
        {node.label.length > 15 ? node.label.slice(0, 15) + '...' : node.label}
      </text>
      
      {/* Status indicator */}
      <circle
        cx={nodeSize - 4}
        cy={-nodeSize + 4}
        r={6}
        fill={statusColor.fill}
        stroke="#18181B"
        strokeWidth={2}
      />
    </g>
  );
};

// =============================================================================
// GRAPH EDGE COMPONENT
// =============================================================================

interface GraphEdgeProps {
  edge: GraphEdge;
  sourceX: number;
  sourceY: number;
  targetX: number;
  targetY: number;
  isHighlighted: boolean;
  isDimmed: boolean;
  showLabel: boolean;
}

const GraphEdgeComponent: React.FC<GraphEdgeProps> = ({
  edge,
  sourceX,
  sourceY,
  targetX,
  targetY,
  isHighlighted,
  isDimmed,
  showLabel,
}) => {
  const dx = targetX - sourceX;
  const dy = targetY - sourceY;
  const dist = Math.sqrt(dx * dx + dy * dy);
  
  // Shorten line to not overlap with nodes
  const nodeRadius = 26;
  const ratio = nodeRadius / dist;
  const startX = sourceX + dx * ratio;
  const startY = sourceY + dy * ratio;
  const endX = targetX - dx * ratio;
  const endY = targetY - dy * ratio;
  
  // Midpoint for label
  const midX = (startX + endX) / 2;
  const midY = (startY + endY) / 2;
  
  // Edge color based on relation
  const edgeColors: Record<RelationType, string> = {
    owns: '#60A5FA',
    receives: '#34D399',
    flagged_in: '#FBBF24',
    verified_by: '#10B981',
    references: '#A78BFA',
    blocks: '#EF4444',
  };
  
  const color = edgeColors[edge.relation];
  
  return (
    <g opacity={isDimmed ? 0.15 : isHighlighted ? 1 : 0.4}>
      {/* Edge line */}
      <line
        x1={startX}
        y1={startY}
        x2={endX}
        y2={endY}
        stroke={color}
        strokeWidth={isHighlighted ? 2 : 1}
        strokeDasharray={edge.relation === 'blocks' ? '4,4' : undefined}
      />
      
      {/* Arrow */}
      <polygon
        points={`0,-4 8,0 0,4`}
        fill={color}
        transform={`translate(${endX}, ${endY}) rotate(${Math.atan2(dy, dx) * 180 / Math.PI})`}
      />
      
      {/* Label */}
      {showLabel && isHighlighted && (
        <g transform={`translate(${midX}, ${midY})`}>
          <rect
            x={-30}
            y={-10}
            width={60}
            height={20}
            rx={4}
            fill="#27272A"
            stroke="#3F3F46"
          />
          <text
            textAnchor="middle"
            dominantBaseline="middle"
            fill="#A1A1AA"
            fontSize={10}
          >
            {RELATION_LABELS[edge.relation]}
          </text>
        </g>
      )}
    </g>
  );
};

// =============================================================================
// DETAILS PANEL
// =============================================================================

interface DetailsPanelProps {
  node: GraphNode | null;
  connectedNodes: GraphNode[];
  connectedEdges: GraphEdge[];
  onClose: () => void;
  onNodeClick: (nodeId: string) => void;
}

const DetailsPanel: React.FC<DetailsPanelProps> = ({
  node,
  connectedNodes,
  connectedEdges,
  onClose,
  onNodeClick,
}) => {
  if (!node) return null;
  
  const config = ENTITY_CONFIG[node.type];
  const statusColor = STATUS_COLORS[node.status];
  const Icon = config.icon;
  
  const statusLabels: Record<EntityStatus, string> = {
    verified: 'Verified',
    pending: 'Pending',
    critical: 'Critical Issue',
    resolved: 'Resolved',
  };
  
  return (
    <motion.div
      initial={{ x: 400, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 400, opacity: 0 }}
      className="absolute right-0 top-0 bottom-0 w-96 bg-zinc-900 border-l border-zinc-800 overflow-y-auto"
    >
      {/* Header */}
      <div className="p-4 border-b border-zinc-800 sticky top-0 bg-zinc-900 z-10">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div
              className="p-2 rounded-lg"
              style={{ backgroundColor: config.bgColor }}
            >
              <Icon className="w-5 h-5" style={{ color: config.color }} />
            </div>
            <div>
              <h3 className="font-semibold text-zinc-100">{node.label}</h3>
              <p className="text-sm text-zinc-500 capitalize">{node.type}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded hover:bg-zinc-800 text-zinc-400"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        
        {/* Status badge */}
        <div className="mt-3">
          <span
            className="px-2 py-1 rounded-lg text-xs font-medium"
            style={{
              backgroundColor: `${statusColor.fill}20`,
              color: statusColor.fill,
            }}
          >
            {statusLabels[node.status]}
          </span>
        </div>
      </div>
      
      {/* Data */}
      <div className="p-4 space-y-4">
        <div>
          <h4 className="text-sm font-medium text-zinc-400 mb-2">Details</h4>
          <div className="space-y-2">
            {Object.entries(node.data).map(([key, value]) => (
              <div key={key} className="flex justify-between text-sm">
                <span className="text-zinc-500 capitalize">{key.replace(/_/g, ' ')}</span>
                <span className={`text-zinc-200 ${key === 'issue' ? 'text-red-400' : ''}`}>
                  {typeof value === 'boolean' ? (value ? 'Yes' : 'No') : String(value)}
                </span>
              </div>
            ))}
          </div>
        </div>
        
        {/* Connected entities */}
        <div>
          <h4 className="text-sm font-medium text-zinc-400 mb-2">
            Connected Entities ({connectedNodes.length})
          </h4>
          <div className="space-y-2">
            {connectedNodes.map(connected => {
              const connConfig = ENTITY_CONFIG[connected.type];
              const connStatus = STATUS_COLORS[connected.status];
              const ConnIcon = connConfig.icon;
              const edge = connectedEdges.find(
                e => e.source === connected.id || e.target === connected.id
              );
              
              return (
                <button
                  key={connected.id}
                  onClick={() => onNodeClick(connected.id)}
                  className="w-full flex items-center gap-3 p-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors text-left"
                >
                  <div
                    className="p-1.5 rounded"
                    style={{ backgroundColor: connConfig.bgColor }}
                  >
                    <ConnIcon className="w-4 h-4" style={{ color: connConfig.color }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm text-zinc-200 truncate">{connected.label}</div>
                    <div className="text-xs text-zinc-500">
                      {edge ? RELATION_LABELS[edge.relation] : 'connected'}
                    </div>
                  </div>
                  <div
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: connStatus.fill }}
                  />
                </button>
              );
            })}
          </div>
        </div>
        
        {/* Actions */}
        {node.status === 'critical' && (
          <div className="pt-4 border-t border-zinc-800">
            <button className="w-full py-2 rounded-lg bg-red-500/20 text-red-400 text-sm font-medium hover:bg-red-500/30 transition-colors">
              Resolve Issue
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
};

// =============================================================================
// MAIN COMPONENT
// =============================================================================

interface DealOntologyViewProps {
  dealId?: string;
  data?: DealGraphData;
}

export const DealOntologyView: React.FC<DealOntologyViewProps> = ({
  dealId,
  data: externalData,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 1200, height: 800 });
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [showLabels, setShowLabels] = useState(true);
  const [filters, setFilters] = useState<Set<EntityType>>(new Set(['stakeholder', 'payment', 'document', 'discrepancy', 'wire']));
  const [statusFilter, setStatusFilter] = useState<EntityStatus | 'all'>('all');
  
  // Use demo data if none provided
  const graphData = useMemo(() => externalData || generateDemoData(), [externalData]);
  
  // Filter nodes
  const filteredNodes = useMemo(() => {
    return graphData.nodes.filter(node => {
      if (!filters.has(node.type)) return false;
      if (statusFilter !== 'all' && node.status !== statusFilter) return false;
      return true;
    });
  }, [graphData.nodes, filters, statusFilter]);
  
  // Filter edges to only show connections between visible nodes
  const filteredEdges = useMemo(() => {
    const nodeIds = new Set(filteredNodes.map(n => n.id));
    return graphData.edges.filter(edge => 
      nodeIds.has(edge.source) && nodeIds.has(edge.target)
    );
  }, [graphData.edges, filteredNodes]);
  
  // Run force simulation
  const positions = useForceSimulation(filteredNodes, filteredEdges, dimensions.width, dimensions.height);
  
  // Get selected node and connections
  const selectedNode = selectedNodeId ? filteredNodes.find(n => n.id === selectedNodeId) : null;
  const connectedEdges = useMemo(() => {
    if (!selectedNodeId) return [];
    return filteredEdges.filter(e => e.source === selectedNodeId || e.target === selectedNodeId);
  }, [selectedNodeId, filteredEdges]);
  const connectedNodeIds = useMemo(() => {
    const ids = new Set<string>();
    connectedEdges.forEach(e => {
      ids.add(e.source);
      ids.add(e.target);
    });
    return ids;
  }, [connectedEdges]);
  const connectedNodes = filteredNodes.filter(n => connectedNodeIds.has(n.id) && n.id !== selectedNodeId);
  
  // Resize observer
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    
    const observer = new ResizeObserver(entries => {
      const entry = entries[0];
      if (entry) {
        setDimensions({
          width: entry.contentRect.width,
          height: entry.contentRect.height,
        });
      }
    });
    
    observer.observe(container);
    return () => observer.disconnect();
  }, []);
  
  // Toggle filter
  const toggleFilter = (type: EntityType) => {
    const newFilters = new Set(filters);
    if (newFilters.has(type)) {
      newFilters.delete(type);
    } else {
      newFilters.add(type);
    }
    setFilters(newFilters);
  };
  
  // Stats
  const stats = useMemo(() => ({
    total: filteredNodes.length,
    critical: filteredNodes.filter(n => n.status === 'critical').length,
    pending: filteredNodes.filter(n => n.status === 'pending').length,
    verified: filteredNodes.filter(n => n.status === 'verified').length,
  }), [filteredNodes]);
  
  return (
    <div className="h-full flex flex-col bg-zinc-950">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-zinc-800">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-blue-400" />
            <h2 className="text-lg font-semibold text-zinc-100">Deal Relationship Graph</h2>
          </div>
          <span className="text-sm text-zinc-500">{graphData.dealName}</span>
        </div>
        
        {/* Stats */}
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-red-500" />
            <span className="text-sm text-zinc-400">{stats.critical} Critical</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-amber-500" />
            <span className="text-sm text-zinc-400">{stats.pending} Pending</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="text-sm text-zinc-400">{stats.verified} Verified</span>
          </div>
        </div>
      </div>
      
      {/* Toolbar */}
      <div className="flex items-center justify-between p-3 border-b border-zinc-800 bg-zinc-900/50">
        {/* Entity type filters */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-zinc-500 mr-2">Filter:</span>
          {(Object.keys(ENTITY_CONFIG) as EntityType[]).map(type => {
            const config = ENTITY_CONFIG[type];
            const Icon = config.icon;
            const isActive = filters.has(type);
            
            return (
              <button
                key={type}
                onClick={() => toggleFilter(type)}
                className={`flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs transition-colors ${
                  isActive
                    ? 'bg-zinc-800 text-zinc-200'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                <Icon className="w-3.5 h-3.5" style={{ color: isActive ? config.color : undefined }} />
                <span className="capitalize">{type}</span>
              </button>
            );
          })}
        </div>
        
        {/* Status filter */}
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value as EntityStatus | 'all')}
            className="px-2 py-1 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs focus:outline-none"
          >
            <option value="all">All Status</option>
            <option value="critical">Critical</option>
            <option value="pending">Pending</option>
            <option value="verified">Verified</option>
            <option value="resolved">Resolved</option>
          </select>
          
          {/* Zoom controls */}
          <div className="flex items-center gap-1 ml-4">
            <button
              onClick={() => setZoom(z => Math.max(0.5, z - 0.1))}
              className="p-1.5 rounded hover:bg-zinc-800 text-zinc-400"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="text-xs text-zinc-500 w-12 text-center">{Math.round(zoom * 100)}%</span>
            <button
              onClick={() => setZoom(z => Math.min(2, z + 0.1))}
              className="p-1.5 rounded hover:bg-zinc-800 text-zinc-400"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }}
              className="p-1.5 rounded hover:bg-zinc-800 text-zinc-400 ml-1"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
      
      {/* Graph container */}
      <div className="flex-1 relative overflow-hidden" ref={containerRef}>
        <svg
          width="100%"
          height="100%"
          viewBox={`${-pan.x} ${-pan.y} ${dimensions.width / zoom} ${dimensions.height / zoom}`}
          className="cursor-grab active:cursor-grabbing"
        >
          {/* Background grid */}
          <defs>
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#27272A" strokeWidth="0.5" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />
          
          {/* Edges */}
          <g>
            {filteredEdges.map(edge => {
              const sourcePos = positions.get(edge.source);
              const targetPos = positions.get(edge.target);
              if (!sourcePos || !targetPos) return null;
              
              const isHighlighted = selectedNodeId === edge.source || selectedNodeId === edge.target ||
                                   hoveredNodeId === edge.source || hoveredNodeId === edge.target;
              const isDimmed = selectedNodeId !== null && !isHighlighted;
              
              return (
                <GraphEdgeComponent
                  key={edge.id}
                  edge={edge}
                  sourceX={sourcePos.x}
                  sourceY={sourcePos.y}
                  targetX={targetPos.x}
                  targetY={targetPos.y}
                  isHighlighted={isHighlighted}
                  isDimmed={isDimmed}
                  showLabel={showLabels}
                />
              );
            })}
          </g>
          
          {/* Nodes */}
          <g>
            {filteredNodes.map(node => {
              const pos = positions.get(node.id);
              if (!pos) return null;
              
              const isSelected = selectedNodeId === node.id;
              const isHighlighted = connectedNodeIds.has(node.id) || hoveredNodeId === node.id;
              const isDimmed = selectedNodeId !== null && !isSelected && !connectedNodeIds.has(node.id);
              
              return (
                <GraphNodeComponent
                  key={node.id}
                  node={node}
                  x={pos.x}
                  y={pos.y}
                  isSelected={isSelected}
                  isHighlighted={isHighlighted}
                  isDimmed={isDimmed}
                  onClick={() => setSelectedNodeId(isSelected ? null : node.id)}
                  onHover={hovering => setHoveredNodeId(hovering ? node.id : null)}
                />
              );
            })}
          </g>
        </svg>
        
        {/* Legend */}
        <div className="absolute bottom-4 left-4 bg-zinc-900/90 backdrop-blur-sm rounded-xl border border-zinc-800 p-3">
          <div className="text-xs text-zinc-500 mb-2">Legend</div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1">
            {(Object.entries(ENTITY_CONFIG) as [EntityType, typeof ENTITY_CONFIG[EntityType]][]).map(([type, config]) => {
              const Icon = config.icon;
              return (
                <div key={type} className="flex items-center gap-2 text-xs">
                  <Icon className="w-3 h-3" style={{ color: config.color }} />
                  <span className="text-zinc-400 capitalize">{type}</span>
                </div>
              );
            })}
          </div>
          <div className="mt-2 pt-2 border-t border-zinc-800 grid grid-cols-2 gap-x-4 gap-y-1">
            {(Object.entries(STATUS_COLORS) as [EntityStatus, typeof STATUS_COLORS[EntityStatus]][]).map(([status, colors]) => (
              <div key={status} className="flex items-center gap-2 text-xs">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: colors.fill }} />
                <span className="text-zinc-400 capitalize">{status}</span>
              </div>
            ))}
          </div>
        </div>
        
        {/* Details panel */}
        <AnimatePresence>
          {selectedNode && (
            <DetailsPanel
              node={selectedNode}
              connectedNodes={connectedNodes}
              connectedEdges={connectedEdges}
              onClose={() => setSelectedNodeId(null)}
              onNodeClick={setSelectedNodeId}
            />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default DealOntologyView;
