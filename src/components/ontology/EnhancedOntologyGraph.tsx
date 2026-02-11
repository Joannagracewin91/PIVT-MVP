/**
 * Enhanced Ontology Graph for Complex Deals
 * Handles 100+ entities with clustering, filtering, and performance optimizations
 */

import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import {
  Users,
  DollarSign,
  FileText,
  AlertTriangle,
  Building,
  CreditCard,
  Layers,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Filter,
  Search,
  Eye,
  EyeOff,
  ChevronDown,
  ChevronRight,
  X,
  Download,
  RefreshCw,
  Target,
  Grid3X3,
  GitBranch,
  Circle,
  Square,
  Triangle,
  Hexagon,
  Settings,
  Minimize2,
  Move,
  Lock,
  Unlock,
} from 'lucide-react';
import { OntologyGraph, OntologyNode, OntologyEdge, useOntologyStore } from '../../lib/extraction/ontologyPopulator';

// ============================================================================
// TYPES
// ============================================================================

interface ViewportState {
  x: number;
  y: number;
  zoom: number;
}

interface ClusterConfig {
  enabled: boolean;
  threshold: number; // Min nodes to form cluster
  maxDistance: number; // Max distance between nodes in cluster
}

interface FilterConfig {
  nodeTypes: Set<OntologyNode['type']>;
  statuses: Set<OntologyNode['status']>;
  minConfidence: number;
  searchQuery: string;
  showOrphans: boolean;
}

interface LayoutConfig {
  type: 'hierarchical' | 'force' | 'radial' | 'grid';
  spacing: number;
  animated: boolean;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const NODE_COLORS: Record<OntologyNode['type'], { bg: string; border: string; text: string }> = {
  deal: { bg: '#3B82F6', border: '#60A5FA', text: '#FFFFFF' },
  stakeholder: { bg: '#8B5CF6', border: '#A78BFA', text: '#FFFFFF' },
  payment: { bg: '#10B981', border: '#34D399', text: '#FFFFFF' },
  document: { bg: '#F59E0B', border: '#FBBF24', text: '#000000' },
  tranche: { bg: '#EC4899', border: '#F472B6', text: '#FFFFFF' },
  wire_instruction: { bg: '#06B6D4', border: '#22D3EE', text: '#000000' },
  company: { bg: '#6366F1', border: '#818CF8', text: '#FFFFFF' },
  discrepancy: { bg: '#EF4444', border: '#F87171', text: '#FFFFFF' },
};

const STATUS_COLORS: Record<OntologyNode['status'], string> = {
  verified: '#10B981',
  pending: '#F59E0B',
  problem: '#EF4444',
  blocked: '#DC2626',
};

const NODE_ICONS: Record<OntologyNode['type'], React.FC<{ className?: string }>> = {
  deal: ({ className }) => <Target className={className} />,
  stakeholder: ({ className }) => <Users className={className} />,
  payment: ({ className }) => <DollarSign className={className} />,
  document: ({ className }) => <FileText className={className} />,
  tranche: ({ className }) => <Layers className={className} />,
  wire_instruction: ({ className }) => <CreditCard className={className} />,
  company: ({ className }) => <Building className={className} />,
  discrepancy: ({ className }) => <AlertTriangle className={className} />,
};

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

function clusterNodes(
  nodes: OntologyNode[],
  config: ClusterConfig
): { clusters: Map<string, OntologyNode[]>; unclustered: OntologyNode[] } {
  if (!config.enabled) {
    return { clusters: new Map(), unclustered: nodes };
  }

  const clusters = new Map<string, OntologyNode[]>();
  const unclustered: OntologyNode[] = [];

  // Group by type first
  const byType = new Map<string, OntologyNode[]>();
  nodes.forEach(node => {
    const existing = byType.get(node.type) || [];
    existing.push(node);
    byType.set(node.type, existing);
  });

  // Create clusters for types with many nodes
  byType.forEach((typeNodes, type) => {
    if (typeNodes.length >= config.threshold) {
      // Further cluster by position proximity
      const positionClusters: OntologyNode[][] = [];
      const assigned = new Set<string>();

      typeNodes.forEach(node => {
        if (assigned.has(node.id)) return;

        const cluster: OntologyNode[] = [node];
        assigned.add(node.id);

        typeNodes.forEach(other => {
          if (assigned.has(other.id)) return;
          if (!node.position || !other.position) return;

          const dist = Math.sqrt(
            Math.pow(node.position.x - other.position.x, 2) +
            Math.pow(node.position.y - other.position.y, 2)
          );

          if (dist <= config.maxDistance) {
            cluster.push(other);
            assigned.add(other.id);
          }
        });

        if (cluster.length >= config.threshold) {
          positionClusters.push(cluster);
        } else {
          unclustered.push(...cluster);
        }
      });

      positionClusters.forEach((cluster, idx) => {
        clusters.set(`${type}-cluster-${idx}`, cluster);
      });
    } else {
      unclustered.push(...typeNodes);
    }
  });

  return { clusters, unclustered };
}

function filterNodes(nodes: OntologyNode[], config: FilterConfig): OntologyNode[] {
  return nodes.filter(node => {
    if (!config.nodeTypes.has(node.type)) return false;
    if (!config.statuses.has(node.status)) return false;
    if (node.metadata.confidence < config.minConfidence) return false;
    
    if (config.searchQuery) {
      const query = config.searchQuery.toLowerCase();
      const label = node.label.toLowerCase();
      const matchesSearch = label.includes(query) ||
        node.type.includes(query) ||
        Object.values(node.properties).some(v => 
          String(v).toLowerCase().includes(query)
        );
      if (!matchesSearch) return false;
    }

    return true;
  });
}

function filterEdges(
  edges: OntologyEdge[],
  visibleNodeIds: Set<string>
): OntologyEdge[] {
  return edges.filter(edge => 
    visibleNodeIds.has(edge.source) && visibleNodeIds.has(edge.target)
  );
}

// ============================================================================
// SUB-COMPONENTS
// ============================================================================

const MiniMap: React.FC<{
  nodes: OntologyNode[];
  viewport: ViewportState;
  width: number;
  height: number;
  onViewportChange: (viewport: ViewportState) => void;
}> = ({ nodes, viewport, width, height, onViewportChange }) => {
  const scale = 0.1;
  const miniWidth = width * scale;
  const miniHeight = height * scale;

  return (
    <div 
      className="absolute bottom-4 right-4 bg-zinc-900/90 border border-zinc-700 rounded-lg overflow-hidden"
      style={{ width: miniWidth + 20, height: miniHeight + 20 }}
    >
      <svg width={miniWidth} height={miniHeight} className="m-2">
        {/* Nodes */}
        {nodes.map(node => {
          if (!node.position) return null;
          const colors = NODE_COLORS[node.type];
          return (
            <circle
              key={node.id}
              cx={node.position.x * scale}
              cy={node.position.y * scale}
              r={3}
              fill={colors.bg}
            />
          );
        })}
        
        {/* Viewport indicator */}
        <rect
          x={-viewport.x * scale / viewport.zoom}
          y={-viewport.y * scale / viewport.zoom}
          width={(width / viewport.zoom) * scale}
          height={(height / viewport.zoom) * scale}
          fill="none"
          stroke="#3B82F6"
          strokeWidth={1}
        />
      </svg>
    </div>
  );
};

const NodeComponent: React.FC<{
  node: OntologyNode;
  isSelected: boolean;
  isHighlighted: boolean;
  onClick: () => void;
  onDragStart: (e: React.MouseEvent) => void;
}> = ({ node, isSelected, isHighlighted, onClick, onDragStart }) => {
  const colors = NODE_COLORS[node.type];
  const statusColor = STATUS_COLORS[node.status];
  const Icon = NODE_ICONS[node.type];

  return (
    <g
      transform={`translate(${node.position?.x || 0}, ${node.position?.y || 0})`}
      onClick={onClick}
      onMouseDown={onDragStart}
      style={{ cursor: 'pointer' }}
    >
      {/* Status ring */}
      <circle
        r={32}
        fill="none"
        stroke={statusColor}
        strokeWidth={3}
        opacity={0.5}
        className={node.status === 'blocked' ? 'animate-pulse' : ''}
      />
      
      {/* Selection ring */}
      {isSelected && (
        <circle
          r={36}
          fill="none"
          stroke="#3B82F6"
          strokeWidth={2}
          strokeDasharray="4 2"
        />
      )}

      {/* Highlight ring */}
      {isHighlighted && !isSelected && (
        <circle
          r={34}
          fill="none"
          stroke="#F59E0B"
          strokeWidth={2}
        />
      )}

      {/* Main circle */}
      <circle
        r={28}
        fill={colors.bg}
        stroke={colors.border}
        strokeWidth={2}
      />

      {/* Icon */}
      <foreignObject x={-12} y={-12} width={24} height={24}>
        <div className="flex items-center justify-center w-full h-full">
          <Icon className="w-5 h-5" style={{ color: colors.text }} />
        </div>
      </foreignObject>

      {/* Label */}
      <text
        y={45}
        textAnchor="middle"
        fill="#E4E4E7"
        fontSize={12}
        fontWeight={500}
      >
        {node.label.length > 15 ? node.label.slice(0, 15) + '...' : node.label}
      </text>

      {/* Confidence indicator */}
      <text
        y={60}
        textAnchor="middle"
        fill="#71717A"
        fontSize={10}
      >
        {(node.metadata.confidence * 100).toFixed(0)}%
      </text>
    </g>
  );
};

const ClusterComponent: React.FC<{
  id: string;
  nodes: OntologyNode[];
  isExpanded: boolean;
  onClick: () => void;
}> = ({ id, nodes, isExpanded, onClick }) => {
  const type = nodes[0]?.type || 'stakeholder';
  const colors = NODE_COLORS[type];
  const Icon = NODE_ICONS[type];

  // Calculate cluster center
  const centerX = nodes.reduce((sum, n) => sum + (n.position?.x || 0), 0) / nodes.length;
  const centerY = nodes.reduce((sum, n) => sum + (n.position?.y || 0), 0) / nodes.length;

  if (isExpanded) return null;

  return (
    <g
      transform={`translate(${centerX}, ${centerY})`}
      onClick={onClick}
      style={{ cursor: 'pointer' }}
    >
      {/* Cluster background */}
      <circle
        r={45}
        fill={colors.bg}
        opacity={0.3}
      />
      <circle
        r={35}
        fill={colors.bg}
        stroke={colors.border}
        strokeWidth={2}
      />

      {/* Icon */}
      <foreignObject x={-12} y={-20} width={24} height={24}>
        <div className="flex items-center justify-center w-full h-full">
          <Icon className="w-5 h-5" style={{ color: colors.text }} />
        </div>
      </foreignObject>

      {/* Count */}
      <text
        y={10}
        textAnchor="middle"
        fill={colors.text}
        fontSize={14}
        fontWeight={700}
      >
        {nodes.length}
      </text>

      {/* Label */}
      <text
        y={55}
        textAnchor="middle"
        fill="#E4E4E7"
        fontSize={11}
      >
        {type.replace(/_/g, ' ')}s
      </text>
    </g>
  );
};

const EdgeComponent: React.FC<{
  edge: OntologyEdge;
  sourceNode: OntologyNode;
  targetNode: OntologyNode;
  isHighlighted: boolean;
}> = ({ edge, sourceNode, targetNode, isHighlighted }) => {
  if (!sourceNode.position || !targetNode.position) return null;

  const x1 = sourceNode.position.x;
  const y1 = sourceNode.position.y;
  const x2 = targetNode.position.x;
  const y2 = targetNode.position.y;

  // Calculate edge color based on type
  const edgeColors: Record<OntologyEdge['type'], string> = {
    owns: '#8B5CF6',
    receives: '#10B981',
    verified_by: '#3B82F6',
    flagged_in: '#F59E0B',
    references: '#6B7280',
    blocks: '#EF4444',
    belongs_to: '#EC4899',
    part_of: '#06B6D4',
  };

  const color = edgeColors[edge.type] || '#6B7280';
  const isBlocking = edge.type === 'blocks';

  return (
    <g>
      {/* Edge line */}
      <line
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke={color}
        strokeWidth={isHighlighted ? 3 : 2}
        strokeDasharray={isBlocking ? '8 4' : undefined}
        opacity={isHighlighted ? 1 : 0.6}
        markerEnd="url(#arrowhead)"
      />

      {/* Edge label on hover */}
      {isHighlighted && (
        <text
          x={(x1 + x2) / 2}
          y={(y1 + y2) / 2 - 10}
          textAnchor="middle"
          fill="#E4E4E7"
          fontSize={10}
          className="pointer-events-none"
        >
          {edge.label}
        </text>
      )}
    </g>
  );
};

const FilterPanel: React.FC<{
  config: FilterConfig;
  onChange: (config: FilterConfig) => void;
  nodeTypeCounts: Record<string, number>;
  statusCounts: Record<string, number>;
}> = ({ config, onChange, nodeTypeCounts, statusCounts }) => {
  const [isExpanded, setIsExpanded] = useState(true);

  const allNodeTypes: OntologyNode['type'][] = [
    'deal', 'stakeholder', 'payment', 'document', 'tranche', 'wire_instruction', 'company', 'discrepancy'
  ];
  const allStatuses: OntologyNode['status'][] = ['verified', 'pending', 'problem', 'blocked'];

  const toggleNodeType = (type: OntologyNode['type']) => {
    const newTypes = new Set(config.nodeTypes);
    if (newTypes.has(type)) {
      newTypes.delete(type);
    } else {
      newTypes.add(type);
    }
    onChange({ ...config, nodeTypes: newTypes });
  };

  const toggleStatus = (status: OntologyNode['status']) => {
    const newStatuses = new Set(config.statuses);
    if (newStatuses.has(status)) {
      newStatuses.delete(status);
    } else {
      newStatuses.add(status);
    }
    onChange({ ...config, statuses: newStatuses });
  };

  return (
    <div className="absolute top-4 left-4 bg-zinc-900/95 border border-zinc-700 rounded-xl overflow-hidden w-64">
      <div
        className="p-3 flex items-center justify-between cursor-pointer hover:bg-zinc-800/50"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-zinc-400" />
          <span className="font-medium text-zinc-200">Filters</span>
        </div>
        {isExpanded ? (
          <ChevronDown className="w-4 h-4 text-zinc-400" />
        ) : (
          <ChevronRight className="w-4 h-4 text-zinc-400" />
        )}
      </div>

      {isExpanded && (
        <div className="p-3 pt-0 space-y-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
            <input
              type="text"
              placeholder="Search nodes..."
              value={config.searchQuery}
              onChange={e => onChange({ ...config, searchQuery: e.target.value })}
              className="w-full pl-8 pr-3 py-2 bg-zinc-800 border border-zinc-700 rounded-lg text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Node Types */}
          <div>
            <div className="text-xs font-medium text-zinc-400 mb-2">Node Types</div>
            <div className="grid grid-cols-2 gap-1">
              {allNodeTypes.map(type => {
                const Icon = NODE_ICONS[type];
                const colors = NODE_COLORS[type];
                const count = nodeTypeCounts[type] || 0;
                const isActive = config.nodeTypes.has(type);

                return (
                  <button
                    key={type}
                    onClick={() => toggleNodeType(type)}
                    className={`flex items-center gap-1.5 px-2 py-1.5 rounded text-xs transition-colors ${
                      isActive
                        ? 'bg-zinc-700 text-zinc-100'
                        : 'bg-zinc-800/50 text-zinc-500 hover:bg-zinc-800'
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                    <span className="truncate capitalize">{type.replace(/_/g, ' ')}</span>
                    <span className="ml-auto text-zinc-500">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Statuses */}
          <div>
            <div className="text-xs font-medium text-zinc-400 mb-2">Status</div>
            <div className="flex flex-wrap gap-1">
              {allStatuses.map(status => {
                const color = STATUS_COLORS[status];
                const count = statusCounts[status] || 0;
                const isActive = config.statuses.has(status);

                return (
                  <button
                    key={status}
                    onClick={() => toggleStatus(status)}
                    className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs transition-colors ${
                      isActive
                        ? 'bg-zinc-700 text-zinc-100'
                        : 'bg-zinc-800/50 text-zinc-500 hover:bg-zinc-800'
                    }`}
                  >
                    <div
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: color }}
                    />
                    <span className="capitalize">{status}</span>
                    <span className="text-zinc-500">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Confidence Threshold */}
          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-medium text-zinc-400">Min Confidence</span>
              <span className="text-zinc-300">{(config.minConfidence * 100).toFixed(0)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={config.minConfidence * 100}
              onChange={e => onChange({ ...config, minConfidence: Number(e.target.value) / 100 })}
              className="w-full h-1 bg-zinc-700 rounded-full appearance-none cursor-pointer"
            />
          </div>

          {/* Reset */}
          <button
            onClick={() => onChange({
              nodeTypes: new Set(allNodeTypes),
              statuses: new Set(allStatuses),
              minConfidence: 0,
              searchQuery: '',
              showOrphans: true,
            })}
            className="w-full py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-lg text-xs font-medium transition-colors"
          >
            Reset Filters
          </button>
        </div>
      )}
    </div>
  );
};

const NodeDetailPanel: React.FC<{
  node: OntologyNode;
  connectedNodes: OntologyNode[];
  onClose: () => void;
  onStatusChange: (status: OntologyNode['status']) => void;
}> = ({ node, connectedNodes, onClose, onStatusChange }) => {
  const colors = NODE_COLORS[node.type];
  const Icon = NODE_ICONS[node.type];

  return (
    <div className="absolute top-4 right-4 w-80 bg-zinc-900/95 border border-zinc-700 rounded-xl overflow-hidden">
      <div className="p-4 border-b border-zinc-700" style={{ backgroundColor: colors.bg + '20' }}>
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div
              className="p-2 rounded-lg"
              style={{ backgroundColor: colors.bg }}
            >
              <Icon className="w-5 h-5" style={{ color: colors.text }} />
            </div>
            <div>
              <h3 className="font-semibold text-zinc-100">{node.label}</h3>
              <p className="text-sm text-zinc-400 capitalize">{node.type.replace(/_/g, ' ')}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-zinc-700 rounded text-zinc-400"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="p-4 space-y-4 max-h-96 overflow-y-auto">
        {/* Status */}
        <div>
          <div className="text-xs font-medium text-zinc-400 mb-2">Status</div>
          <div className="flex gap-2">
            {(['verified', 'pending', 'problem', 'blocked'] as const).map(status => (
              <button
                key={status}
                onClick={() => onStatusChange(status)}
                className={`px-3 py-1.5 rounded text-xs font-medium transition-colors ${
                  node.status === status
                    ? 'ring-2 ring-offset-2 ring-offset-zinc-900'
                    : 'opacity-50 hover:opacity-100'
                }`}
                style={{
                  backgroundColor: STATUS_COLORS[status] + '30',
                  color: STATUS_COLORS[status],
                  ringColor: STATUS_COLORS[status],
                }}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {/* Confidence */}
        <div>
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="font-medium text-zinc-400">Confidence</span>
            <span className="text-zinc-300">{(node.metadata.confidence * 100).toFixed(0)}%</span>
          </div>
          <div className="h-2 bg-zinc-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-500"
              style={{ width: `${node.metadata.confidence * 100}%` }}
            />
          </div>
        </div>

        {/* Properties */}
        <div>
          <div className="text-xs font-medium text-zinc-400 mb-2">Properties</div>
          <div className="space-y-2">
            {Object.entries(node.properties).map(([key, value]) => (
              <div key={key} className="flex justify-between text-sm">
                <span className="text-zinc-500 capitalize">{key.replace(/_/g, ' ')}</span>
                <span className="text-zinc-200 truncate ml-2 max-w-[150px]">
                  {String(value)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Sources */}
        <div>
          <div className="text-xs font-medium text-zinc-400 mb-2">Sources</div>
          <div className="flex flex-wrap gap-1">
            {node.metadata.sources.map((source, idx) => (
              <span
                key={idx}
                className="px-2 py-1 bg-zinc-800 text-zinc-300 text-xs rounded"
              >
                {source}
              </span>
            ))}
          </div>
        </div>

        {/* Connected Nodes */}
        {connectedNodes.length > 0 && (
          <div>
            <div className="text-xs font-medium text-zinc-400 mb-2">
              Connected ({connectedNodes.length})
            </div>
            <div className="space-y-1 max-h-32 overflow-y-auto">
              {connectedNodes.map(connected => {
                const ConnectedIcon = NODE_ICONS[connected.type];
                return (
                  <div
                    key={connected.id}
                    className="flex items-center gap-2 p-2 bg-zinc-800/50 rounded text-sm"
                  >
                    <ConnectedIcon className="w-4 h-4 text-zinc-400" />
                    <span className="text-zinc-200 truncate">{connected.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Review Reasons */}
        {node.metadata.reviewReasons.length > 0 && (
          <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg">
            <div className="text-xs font-medium text-amber-400 mb-2">Review Required</div>
            <ul className="space-y-1">
              {node.metadata.reviewReasons.map((reason, idx) => (
                <li key={idx} className="text-xs text-amber-300 flex items-start gap-2">
                  <AlertTriangle className="w-3 h-3 mt-0.5 flex-shrink-0" />
                  {reason}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export const EnhancedOntologyGraph: React.FC<{
  graph?: OntologyGraph;
  width?: number;
  height?: number;
  onNodeSelect?: (node: OntologyNode | null) => void;
}> = ({
  graph: propGraph,
  width = 1200,
  height = 800,
  onNodeSelect,
}) => {
  const storeGraph = useOntologyStore(state => state.graph);
  const updateNodeStatus = useOntologyStore(state => state.updateNodeStatus);
  const graph = propGraph || storeGraph;

  const svgRef = useRef<SVGSVGElement>(null);
  const [viewport, setViewport] = useState<ViewportState>({ x: 0, y: 0, zoom: 1 });
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [hoveredEdgeId, setHoveredEdgeId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [expandedClusters, setExpandedClusters] = useState<Set<string>>(new Set());

  const [filterConfig, setFilterConfig] = useState<FilterConfig>({
    nodeTypes: new Set(['deal', 'stakeholder', 'payment', 'document', 'tranche', 'wire_instruction', 'company', 'discrepancy']),
    statuses: new Set(['verified', 'pending', 'problem', 'blocked']),
    minConfidence: 0,
    searchQuery: '',
    showOrphans: true,
  });

  const [clusterConfig] = useState<ClusterConfig>({
    enabled: true,
    threshold: 5,
    maxDistance: 200,
  });

  const [layoutConfig, setLayoutConfig] = useState<LayoutConfig>({
    type: 'hierarchical',
    spacing: 150,
    animated: true,
  });

  // Filter and cluster nodes
  const { visibleNodes, visibleEdges, clusters, nodeTypeCounts, statusCounts } = useMemo(() => {
    if (!graph) {
      return {
        visibleNodes: [],
        visibleEdges: [],
        clusters: new Map<string, OntologyNode[]>(),
        nodeTypeCounts: {},
        statusCounts: {},
      };
    }

    const filtered = filterNodes(graph.nodes, filterConfig);
    const { clusters, unclustered } = clusterNodes(filtered, clusterConfig);
    
    // Get visible node IDs (unclustered + expanded cluster nodes)
    const visibleNodeIds = new Set<string>();
    unclustered.forEach(n => visibleNodeIds.add(n.id));
    expandedClusters.forEach(clusterId => {
      clusters.get(clusterId)?.forEach(n => visibleNodeIds.add(n.id));
    });

    const edges = filterEdges(graph.edges, visibleNodeIds);

    // Calculate counts
    const typeCounts: Record<string, number> = {};
    const statCounts: Record<string, number> = {};
    graph.nodes.forEach(node => {
      typeCounts[node.type] = (typeCounts[node.type] || 0) + 1;
      statCounts[node.status] = (statCounts[node.status] || 0) + 1;
    });

    return {
      visibleNodes: unclustered,
      visibleEdges: edges,
      clusters,
      nodeTypeCounts: typeCounts,
      statusCounts: statCounts,
    };
  }, [graph, filterConfig, clusterConfig, expandedClusters]);

  // Get selected node and its connections
  const selectedNode = useMemo(() => {
    if (!selectedNodeId || !graph) return null;
    return graph.nodes.find(n => n.id === selectedNodeId) || null;
  }, [selectedNodeId, graph]);

  const connectedNodes = useMemo(() => {
    if (!selectedNode || !graph) return [];
    
    const connectedIds = new Set<string>();
    graph.edges.forEach(edge => {
      if (edge.source === selectedNode.id) connectedIds.add(edge.target);
      if (edge.target === selectedNode.id) connectedIds.add(edge.source);
    });

    return graph.nodes.filter(n => connectedIds.has(n.id));
  }, [selectedNode, graph]);

  // Handlers
  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    setViewport(v => ({
      ...v,
      zoom: Math.max(0.1, Math.min(3, v.zoom * delta)),
    }));
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.target === svgRef.current) {
      setIsDragging(true);
      setDragStart({ x: e.clientX - viewport.x, y: e.clientY - viewport.y });
    }
  }, [viewport]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (isDragging) {
      setViewport(v => ({
        ...v,
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y,
      }));
    }
  }, [isDragging, dragStart]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleNodeClick = useCallback((nodeId: string) => {
    setSelectedNodeId(prev => prev === nodeId ? null : nodeId);
    const node = graph?.nodes.find(n => n.id === nodeId) || null;
    onNodeSelect?.(node);
  }, [graph, onNodeSelect]);

  const handleZoom = useCallback((direction: 'in' | 'out' | 'reset') => {
    setViewport(v => {
      if (direction === 'reset') return { x: 0, y: 0, zoom: 1 };
      const delta = direction === 'in' ? 1.2 : 0.8;
      return { ...v, zoom: Math.max(0.1, Math.min(3, v.zoom * delta)) };
    });
  }, []);

  const handleFitToView = useCallback(() => {
    if (!graph || graph.nodes.length === 0) return;

    const xs = graph.nodes.map(n => n.position?.x || 0);
    const ys = graph.nodes.map(n => n.position?.y || 0);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);

    const graphWidth = maxX - minX + 100;
    const graphHeight = maxY - minY + 100;

    const zoom = Math.min(width / graphWidth, height / graphHeight, 1);
    const x = (width - graphWidth * zoom) / 2 - minX * zoom;
    const y = (height - graphHeight * zoom) / 2 - minY * zoom;

    setViewport({ x, y, zoom });
  }, [graph, width, height]);

  // Fit to view on initial load
  useEffect(() => {
    if (graph && graph.nodes.length > 0) {
      handleFitToView();
    }
  }, [graph?.id]);

  if (!graph) {
    return (
      <div className="flex items-center justify-center h-full bg-zinc-900 text-zinc-500">
        <div className="text-center">
          <GitBranch className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p>No ontology graph loaded</p>
          <p className="text-sm mt-1">Upload documents to generate the graph</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full bg-zinc-950 overflow-hidden">
      {/* Main SVG Canvas */}
      <svg
        ref={svgRef}
        width={width}
        height={height}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
      >
        {/* Defs */}
        <defs>
          <marker
            id="arrowhead"
            markerWidth="10"
            markerHeight="7"
            refX="9"
            refY="3.5"
            orient="auto"
          >
            <polygon points="0 0, 10 3.5, 0 7" fill="#6B7280" />
          </marker>
          
          {/* Grid pattern */}
          <pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse">
            <path
              d="M 50 0 L 0 0 0 50"
              fill="none"
              stroke="#27272A"
              strokeWidth="0.5"
            />
          </pattern>
        </defs>

        {/* Background grid */}
        <rect width="100%" height="100%" fill="url(#grid)" />

        {/* Transform group */}
        <g transform={`translate(${viewport.x}, ${viewport.y}) scale(${viewport.zoom})`}>
          {/* Edges */}
          {visibleEdges.map(edge => {
            const sourceNode = visibleNodes.find(n => n.id === edge.source);
            const targetNode = visibleNodes.find(n => n.id === edge.target);
            if (!sourceNode || !targetNode) return null;

            return (
              <EdgeComponent
                key={edge.id}
                edge={edge}
                sourceNode={sourceNode}
                targetNode={targetNode}
                isHighlighted={
                  hoveredEdgeId === edge.id ||
                  selectedNodeId === edge.source ||
                  selectedNodeId === edge.target
                }
              />
            );
          })}

          {/* Clusters */}
          {Array.from(clusters.entries()).map(([clusterId, clusterNodes]) => (
            <ClusterComponent
              key={clusterId}
              id={clusterId}
              nodes={clusterNodes}
              isExpanded={expandedClusters.has(clusterId)}
              onClick={() => {
                setExpandedClusters(prev => {
                  const next = new Set(prev);
                  if (next.has(clusterId)) {
                    next.delete(clusterId);
                  } else {
                    next.add(clusterId);
                  }
                  return next;
                });
              }}
            />
          ))}

          {/* Nodes */}
          {visibleNodes.map(node => (
            <NodeComponent
              key={node.id}
              node={node}
              isSelected={selectedNodeId === node.id}
              isHighlighted={connectedNodes.some(n => n.id === node.id)}
              onClick={() => handleNodeClick(node.id)}
              onDragStart={() => {}}
            />
          ))}
        </g>
      </svg>

      {/* Filter Panel */}
      <FilterPanel
        config={filterConfig}
        onChange={setFilterConfig}
        nodeTypeCounts={nodeTypeCounts}
        statusCounts={statusCounts}
      />

      {/* Node Detail Panel */}
      {selectedNode && (
        <NodeDetailPanel
          node={selectedNode}
          connectedNodes={connectedNodes}
          onClose={() => {
            setSelectedNodeId(null);
            onNodeSelect?.(null);
          }}
          onStatusChange={(status) => {
            updateNodeStatus(selectedNode.id, status);
          }}
        />
      )}

      {/* Zoom Controls */}
      <div className="absolute bottom-4 left-4 flex items-center gap-2 bg-zinc-900/90 border border-zinc-700 rounded-lg p-1">
        <button
          onClick={() => handleZoom('in')}
          className="p-2 hover:bg-zinc-700 rounded text-zinc-400 transition-colors"
          title="Zoom In"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          onClick={() => handleZoom('out')}
          className="p-2 hover:bg-zinc-700 rounded text-zinc-400 transition-colors"
          title="Zoom Out"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <div className="w-px h-6 bg-zinc-700" />
        <button
          onClick={handleFitToView}
          className="p-2 hover:bg-zinc-700 rounded text-zinc-400 transition-colors"
          title="Fit to View"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
        <button
          onClick={() => handleZoom('reset')}
          className="p-2 hover:bg-zinc-700 rounded text-zinc-400 transition-colors"
          title="Reset View"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
        <div className="px-2 text-xs text-zinc-500">
          {(viewport.zoom * 100).toFixed(0)}%
        </div>
      </div>

      {/* Stats Bar */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 flex items-center gap-4 bg-zinc-900/90 border border-zinc-700 rounded-lg px-4 py-2">
        <div className="text-sm">
          <span className="text-zinc-500">Nodes:</span>
          <span className="text-zinc-200 ml-1 font-medium">{graph.metadata.totalEntities}</span>
        </div>
        <div className="w-px h-4 bg-zinc-700" />
        <div className="text-sm">
          <span className="text-zinc-500">Edges:</span>
          <span className="text-zinc-200 ml-1 font-medium">{graph.metadata.totalRelationships}</span>
        </div>
        <div className="w-px h-4 bg-zinc-700" />
        <div className="text-sm">
          <span className="text-zinc-500">Confidence:</span>
          <span className="text-zinc-200 ml-1 font-medium">
            {(graph.metadata.averageConfidence * 100).toFixed(0)}%
          </span>
        </div>
        <div className="w-px h-4 bg-zinc-700" />
        <div className="text-sm">
          <span className="text-zinc-500">Visible:</span>
          <span className="text-zinc-200 ml-1 font-medium">{visibleNodes.length}</span>
        </div>
      </div>

      {/* Mini Map */}
      <MiniMap
        nodes={graph.nodes}
        viewport={viewport}
        width={width}
        height={height}
        onViewportChange={setViewport}
      />
    </div>
  );
};

export default EnhancedOntologyGraph;
