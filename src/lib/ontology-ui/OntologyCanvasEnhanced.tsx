/**
 * PIVT Enhanced Ontology Canvas
 * Interactive ontology visualization with data binding and real-time updates
 */

import React, { useCallback, useEffect, useState, useMemo } from 'react';
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  Node,
  Edge,
  useNodesState,
  useEdgesState,
  addEdge,
  Connection,
  NodeTypes,
  EdgeTypes,
  Panel,
  useReactFlow,
  MarkerType,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Upload,
  Search,
  Filter,
  ZoomIn,
  ZoomOut,
  Maximize2,
  RefreshCw,
  Eye,
  EyeOff,
  Layers,
  GitBranch,
  Database,
  Plus,
  Settings,
  Download,
  Share2,
} from 'lucide-react';
import { useOntologyGraphStore, AnyEntity, OntologyNode } from './ontology-graph-store';
import { useDataIngestionStore, MappedEntity } from '@/stores/dataIngestionStore';
import { colors, getStatusColor, getEntityColor } from './design-tokens';
import { DataIngestionHub } from '@/components/data-ingestion';

// Custom Node Components
const DealNode: React.FC<{ data: any; selected: boolean }> = ({ data, selected }) => {
  const statusColor = getStatusColor(data.status);
  
  return (
    <motion.div
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className={`
        relative px-6 py-4 rounded-xl border-2 cursor-pointer
        bg-gradient-to-br from-zinc-900 to-zinc-950
        ${selected ? 'border-blue-500 shadow-lg shadow-blue-500/20' : 'border-zinc-700'}
        hover:border-blue-400 transition-all
      `}
      style={{ minWidth: 200 }}
    >
      <div className="absolute -top-2 -right-2 w-4 h-4 rounded-full" style={{ backgroundColor: statusColor.base }} />
      
      <div className="text-xs text-zinc-500 mb-1">Deal</div>
      <div className="font-semibold text-zinc-100 text-lg">{data.displayName}</div>
      
      {data.value && (
        <div className="text-emerald-400 font-medium mt-1">
          ${(data.value / 1000000).toFixed(1)}M
        </div>
      )}
      
      <div className="flex items-center gap-2 mt-2 text-xs text-zinc-500">
        <span>{data.stakeholderCount || 0} stakeholders</span>
        <span>•</span>
        <span className="capitalize">{data.status}</span>
      </div>
      
      {data.sourceFile && (
        <div className="mt-2 px-2 py-1 rounded bg-blue-500/10 text-blue-400 text-xs">
          From: {data.sourceFile}
        </div>
      )}
    </motion.div>
  );
};

const StakeholderNode: React.FC<{ data: any; selected: boolean }> = ({ data, selected }) => {
  const statusColor = getStatusColor(data.status);
  const kycComplete = data.kycComplete;
  
  return (
    <motion.div
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className={`
        relative px-4 py-3 rounded-lg border cursor-pointer
        bg-zinc-900/80 backdrop-blur
        ${selected ? 'border-purple-500 shadow-lg shadow-purple-500/20' : 'border-zinc-700'}
        hover:border-purple-400 transition-all
      `}
      style={{ minWidth: 160 }}
    >
      <div 
        className="absolute -top-1.5 -right-1.5 w-3 h-3 rounded-full border-2 border-zinc-900"
        style={{ backgroundColor: statusColor.base }}
      />
      
      <div className="flex items-center gap-2">
        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
          kycComplete ? 'bg-emerald-500/20 text-emerald-400' : 'bg-zinc-800 text-zinc-400'
        }`}>
          {data.displayName?.charAt(0) || '?'}
        </div>
        <div>
          <div className="font-medium text-zinc-200 text-sm">{data.displayName}</div>
          <div className="text-xs text-zinc-500 capitalize">{data.role || 'Stakeholder'}</div>
        </div>
      </div>
      
      {data.amount && (
        <div className="mt-2 text-xs text-emerald-400">
          ${(data.amount / 1000000).toFixed(2)}M
        </div>
      )}
      
      {kycComplete && (
        <div className="mt-2 flex items-center gap-1 text-xs text-emerald-400">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          KYC Verified
        </div>
      )}
    </motion.div>
  );
};

const WaterfallNode: React.FC<{ data: any; selected: boolean }> = ({ data, selected }) => {
  return (
    <motion.div
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className={`
        relative px-4 py-3 rounded-lg border cursor-pointer
        bg-gradient-to-br from-cyan-900/30 to-blue-900/30
        ${selected ? 'border-cyan-500 shadow-lg shadow-cyan-500/20' : 'border-cyan-700/50'}
        hover:border-cyan-400 transition-all
      `}
      style={{ minWidth: 180 }}
    >
      <div className="text-xs text-cyan-400 mb-1">Waterfall</div>
      <div className="font-medium text-zinc-200">{data.displayName}</div>
      
      {data.totalAmount && (
        <div className="mt-2 text-sm text-cyan-300">
          ${(data.totalAmount / 1000000).toFixed(1)}M total
        </div>
      )}
      
      <div className="mt-2 flex items-center gap-2 text-xs text-zinc-500">
        <span>{data.trancheCount || 0} tranches</span>
      </div>
    </motion.div>
  );
};

const TrancheNode: React.FC<{ data: any; selected: boolean }> = ({ data, selected }) => {
  const progress = data.amount > 0 ? (data.distributedAmount || 0) / data.amount : 0;
  
  return (
    <motion.div
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className={`
        relative px-3 py-2 rounded-lg border cursor-pointer
        bg-zinc-900/60
        ${selected ? 'border-amber-500 shadow-lg shadow-amber-500/20' : 'border-zinc-700'}
        hover:border-amber-400 transition-all
      `}
      style={{ minWidth: 140 }}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs text-amber-400">Priority {data.priority}</span>
        <span className="text-xs text-zinc-500">{Math.round(progress * 100)}%</span>
      </div>
      
      <div className="font-medium text-zinc-200 text-sm mt-1">{data.displayName}</div>
      
      {data.amount && (
        <div className="text-xs text-zinc-400 mt-1">
          ${(data.amount / 1000000).toFixed(2)}M
        </div>
      )}
      
      <div className="mt-2 h-1 bg-zinc-800 rounded-full overflow-hidden">
        <div 
          className="h-full bg-gradient-to-r from-amber-500 to-emerald-500 transition-all"
          style={{ width: `${progress * 100}%` }}
        />
      </div>
    </motion.div>
  );
};

const KYCBundleNode: React.FC<{ data: any; selected: boolean }> = ({ data, selected }) => {
  const progress = data.completionPercentage || 0;
  
  return (
    <motion.div
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className={`
        relative px-3 py-2 rounded-lg border cursor-pointer
        bg-zinc-900/60
        ${selected ? 'border-blue-500 shadow-lg shadow-blue-500/20' : 'border-zinc-700'}
        hover:border-blue-400 transition-all
      `}
      style={{ minWidth: 130 }}
    >
      <div className="text-xs text-blue-400 mb-1">KYC Bundle</div>
      <div className="font-medium text-zinc-200 text-sm">{data.displayName}</div>
      
      <div className="mt-2 flex items-center gap-2">
        <div className="flex-1 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
          <div 
            className={`h-full transition-all ${progress === 100 ? 'bg-emerald-500' : 'bg-blue-500'}`}
            style={{ width: `${progress}%` }}
          />
        </div>
        <span className="text-xs text-zinc-400">{progress}%</span>
      </div>
    </motion.div>
  );
};

const PaymentNode: React.FC<{ data: any; selected: boolean }> = ({ data, selected }) => {
  return (
    <motion.div
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className={`
        relative px-3 py-2 rounded-lg border cursor-pointer
        bg-gradient-to-br from-emerald-900/30 to-green-900/30
        ${selected ? 'border-emerald-500 shadow-lg shadow-emerald-500/20' : 'border-emerald-700/50'}
        hover:border-emerald-400 transition-all
      `}
      style={{ minWidth: 120 }}
    >
      <div className="text-xs text-emerald-400 mb-1">Payment</div>
      <div className="font-semibold text-emerald-300">
        ${(data.amount / 1000000).toFixed(2)}M
      </div>
      <div className="text-xs text-zinc-500 mt-1 capitalize">{data.status}</div>
    </motion.div>
  );
};

const nodeTypes: NodeTypes = {
  deal: DealNode,
  stakeholder: StakeholderNode,
  waterfall: WaterfallNode,
  tranche: TrancheNode,
  kyc_bundle: KYCBundleNode,
  kyc_check: KYCBundleNode,
  payment: PaymentNode,
  distribution: PaymentNode,
};

// Custom Edge
const AnimatedEdge: React.FC<any> = ({ 
  id, 
  sourceX, 
  sourceY, 
  targetX, 
  targetY, 
  style,
  data,
  markerEnd,
}) => {
  const edgePath = `M ${sourceX} ${sourceY} C ${sourceX + 50} ${sourceY} ${targetX - 50} ${targetY} ${targetX} ${targetY}`;
  
  return (
    <>
      <path
        id={id}
        className="react-flow__edge-path"
        d={edgePath}
        style={{
          ...style,
          strokeWidth: 2,
          stroke: data?.animated ? colors.accent.primary : colors.border.subtle,
        }}
        markerEnd={markerEnd}
      />
      {data?.label && (
        <text>
          <textPath
            href={`#${id}`}
            style={{ fontSize: 10, fill: colors.text.muted }}
            startOffset="50%"
            textAnchor="middle"
          >
            {data.label}
          </textPath>
        </text>
      )}
      {data?.animated && (
        <circle r="4" fill={colors.accent.primary}>
          <animateMotion dur="2s" repeatCount="indefinite">
            <mpath href={`#${id}`} />
          </animateMotion>
        </circle>
      )}
    </>
  );
};

const edgeTypes: EdgeTypes = {
  animated: AnimatedEdge,
};

// Main Component
export const OntologyCanvasEnhanced: React.FC = () => {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [showUploadHub, setShowUploadHub] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [visibleTypes, setVisibleTypes] = useState<Set<string>>(new Set([
    'deal', 'stakeholder', 'waterfall', 'tranche', 'kyc_bundle', 'payment'
  ]));

  const { 
    nodes: ontologyNodes, 
    edges: ontologyEdges, 
    entities,
    selectedEntityId,
    setSelectedEntity,
    initializeSampleData,
  } = useOntologyGraphStore();

  const { entityCache, files } = useDataIngestionStore();

  // Convert ontology store data to ReactFlow format
  useEffect(() => {
    const flowNodes: Node[] = ontologyNodes
      .filter(n => visibleTypes.has(n.type))
      .map(node => ({
        id: node.id,
        type: node.type,
        position: node.position,
        data: {
          ...node.data,
          displayName: node.data.displayName,
          status: node.data.status,
        },
        selected: node.id === selectedEntityId,
      }));

    const flowEdges: Edge[] = ontologyEdges.map(edge => ({
      id: edge.id,
      source: edge.source,
      target: edge.target,
      type: edge.animated ? 'animated' : 'default',
      data: { label: edge.label, animated: edge.animated },
      style: { stroke: colors.border.subtle },
      markerEnd: {
        type: MarkerType.ArrowClosed,
        color: colors.border.subtle,
      },
    }));

    setNodes(flowNodes);
    setEdges(flowEdges);
  }, [ontologyNodes, ontologyEdges, selectedEntityId, visibleTypes]);

  // Add imported entities to the graph
  useEffect(() => {
    const importedEntities = Array.from(entityCache.values()).filter(e => e.status === 'verified');
    // This would trigger updates in the ontology store
  }, [entityCache]);

  const onNodeClick = useCallback((event: React.MouseEvent, node: Node) => {
    setSelectedNode(node.id);
    setSelectedEntity(node.id);
  }, [setSelectedEntity]);

  const filteredNodes = useMemo(() => {
    if (!searchQuery) return nodes;
    const query = searchQuery.toLowerCase();
    return nodes.filter(node => 
      node.data.displayName?.toLowerCase().includes(query) ||
      node.type?.toLowerCase().includes(query)
    );
  }, [nodes, searchQuery]);

  const toggleTypeVisibility = (type: string) => {
    const newTypes = new Set(visibleTypes);
    if (newTypes.has(type)) {
      newTypes.delete(type);
    } else {
      newTypes.add(type);
    }
    setVisibleTypes(newTypes);
  };

  const stats = useMemo(() => {
    const counts: Record<string, number> = {};
    entities.forEach(entity => {
      counts[entity.type] = (counts[entity.type] || 0) + 1;
    });
    return counts;
  }, [entities]);

  return (
    <div className="w-full h-full bg-zinc-950 relative">
      <ReactFlow
        nodes={searchQuery ? filteredNodes : nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={onNodeClick}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        fitView
        minZoom={0.1}
        maxZoom={2}
        defaultViewport={{ x: 0, y: 0, zoom: 0.8 }}
      >
        <Background color={colors.border.subtle} gap={20} />
        <Controls 
          className="!bg-zinc-900 !border-zinc-700 !rounded-lg overflow-hidden"
          showInteractive={false}
        />
        <MiniMap 
          className="!bg-zinc-900 !border-zinc-700 !rounded-lg"
          nodeColor={(node) => getEntityColor(node.type as any).base}
          maskColor="rgba(0, 0, 0, 0.8)"
        />

        {/* Top Panel */}
        <Panel position="top-left" className="flex items-center gap-3">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
            <input
              type="text"
              placeholder="Search entities..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-4 py-2 w-64 rounded-lg bg-zinc-900 border border-zinc-700 text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Filter Toggle */}
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`
              flex items-center gap-2 px-3 py-2 rounded-lg border transition-colors
              ${showFilters ? 'bg-blue-600 border-blue-500 text-white' : 'bg-zinc-900 border-zinc-700 text-zinc-400 hover:border-zinc-600'}
            `}
          >
            <Filter className="w-4 h-4" />
            <span className="text-sm">Filters</span>
          </button>

          {/* Upload Button */}
          <button
            onClick={() => setShowUploadHub(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white transition-colors"
          >
            <Upload className="w-4 h-4" />
            <span className="text-sm font-medium">Import Data</span>
          </button>
        </Panel>

        {/* Filter Panel */}
        <AnimatePresence>
          {showFilters && (
            <Panel position="top-left" className="!top-16">
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="p-4 rounded-lg bg-zinc-900 border border-zinc-700 shadow-xl"
              >
                <div className="text-sm font-medium text-zinc-300 mb-3">Entity Types</div>
                <div className="space-y-2">
                  {Object.entries(stats).map(([type, count]) => (
                    <label key={type} className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={visibleTypes.has(type)}
                        onChange={() => toggleTypeVisibility(type)}
                        className="rounded border-zinc-600 bg-zinc-800 text-blue-500 focus:ring-blue-500"
                      />
                      <span className="text-sm text-zinc-300 capitalize">{type.replace('_', ' ')}</span>
                      <span className="text-xs text-zinc-500">({count})</span>
                    </label>
                  ))}
                </div>
              </motion.div>
            </Panel>
          )}
        </AnimatePresence>

        {/* Stats Panel */}
        <Panel position="top-right">
          <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-900/90 border border-zinc-700 backdrop-blur">
            <Database className="w-4 h-4 text-zinc-500" />
            <span className="text-sm text-zinc-400">
              {entities.size} entities
            </span>
            <span className="text-zinc-600">•</span>
            <span className="text-sm text-zinc-400">
              {ontologyEdges.length} connections
            </span>
            {files.size > 0 && (
              <>
                <span className="text-zinc-600">•</span>
                <span className="text-sm text-blue-400">
                  {files.size} files imported
                </span>
              </>
            )}
          </div>
        </Panel>

        {/* Legend */}
        <Panel position="bottom-left">
          <div className="flex items-center gap-4 px-4 py-2 rounded-lg bg-zinc-900/90 border border-zinc-700 backdrop-blur">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-blue-500" />
              <span className="text-xs text-zinc-400">Deal</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-purple-500" />
              <span className="text-xs text-zinc-400">Stakeholder</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-cyan-500" />
              <span className="text-xs text-zinc-400">Waterfall</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-emerald-500" />
              <span className="text-xs text-zinc-400">Payment</span>
            </div>
          </div>
        </Panel>
      </ReactFlow>

      {/* Upload Hub Modal */}
      <AnimatePresence>
        {showUploadHub && (
          <DataIngestionHub 
            onComplete={() => setShowUploadHub(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default OntologyCanvasEnhanced;
