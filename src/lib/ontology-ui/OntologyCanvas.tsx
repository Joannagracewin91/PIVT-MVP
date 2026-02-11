/**
 * PIVT 2.0 Ontology Canvas
 * Main React Flow canvas with semantic zoom, interactive sidebar, and premium features
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  useReactFlow,
  ReactFlowProvider,
  BackgroundVariant,
  Node,
  Edge,
  NodeMouseHandler,
  EdgeMouseHandler,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { motion, AnimatePresence } from 'framer-motion';

import { colors, layout, getZoomLevel, formatCurrency } from './design-tokens';
import { nodeTypes } from './nodes';
import {
  useOntologyGraphStore,
  OntologyNode,
  OntologyEdge,
} from './ontology-graph-store';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { DetailPanel } from './components/DetailPanel';
import { CommandPalette } from './components/CommandPalette';
import { AddDealModal } from './components/AddDealModal';

// ═══════════════════════════════════════════════════════════════
// TOAST NOTIFICATION COMPONENT
// ═══════════════════════════════════════════════════════════════

interface Toast {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

const ToastContainer: React.FC<{ toasts: Toast[]; onDismiss: (id: string) => void }> = ({ toasts, onDismiss }) => {
  return (
    <div style={{
      position: 'fixed',
      bottom: 24,
      right: 24,
      zIndex: 1000,
      display: 'flex',
      flexDirection: 'column',
      gap: 8,
    }}>
      <AnimatePresence>
        {toasts.map(toast => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            onClick={() => onDismiss(toast.id)}
            style={{
              padding: '12px 16px',
              background: toast.type === 'success' ? colors.status.success.bg
                : toast.type === 'error' ? colors.status.danger.bg
                : colors.background.elevated,
              border: `1px solid ${toast.type === 'success' ? colors.status.success.base
                : toast.type === 'error' ? colors.status.danger.base
                : colors.border.default}`,
              borderRadius: 8,
              color: colors.text.primary,
              fontSize: 13,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              minWidth: 200,
            }}
          >
            <span style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: toast.type === 'success' ? colors.status.success.base
                : toast.type === 'error' ? colors.status.danger.base
                : colors.status.info.base,
            }} />
            {toast.message}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// EDGE INFO TOOLTIP
// ═══════════════════════════════════════════════════════════════

interface EdgeTooltipProps {
  edge: Edge | null;
  position: { x: number; y: number } | null;
}

const EdgeTooltip: React.FC<EdgeTooltipProps> = ({ edge, position }) => {
  if (!edge || !position) return null;

  const label = edge.label || edge.data?.label || 'Connection';
  const amount = edge.data?.amount;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      style={{
        position: 'fixed',
        left: position.x + 10,
        top: position.y + 10,
        padding: '8px 12px',
        background: colors.background.elevated,
        border: `1px solid ${colors.border.default}`,
        borderRadius: 8,
        zIndex: 100,
        pointerEvents: 'none',
      }}
    >
      <div style={{ fontSize: 12, fontWeight: 500, color: colors.text.primary }}>
        {label}
      </div>
      {amount && (
        <div style={{ fontSize: 11, color: colors.status.success.base, marginTop: 2 }}>
          {formatCurrency(amount)}
        </div>
      )}
    </motion.div>
  );
};

// ═══════════════════════════════════════════════════════════════
// MAIN CANVAS COMPONENT
// ═══════════════════════════════════════════════════════════════

const OntologyCanvasInner: React.FC = () => {
  const reactFlowInstance = useReactFlow();
  const initialized = useRef(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [hoveredEdge, setHoveredEdge] = useState<Edge | null>(null);
  const [edgeTooltipPosition, setEdgeTooltipPosition] = useState<{ x: number; y: number } | null>(null);

  const {
    sidebarExpanded,
    toggleSidebar,
    commandPaletteOpen,
    toggleCommandPalette,
    setViewport,
    setNodes: setStoreNodes,
    setEdges: setStoreEdges,
    setEntities,
    openDetailPanel,
    selectEntity,
    hoverEntity,
    xRayMode,
    setXRayMode,
    zoomLevel,
    focusedEntityId,
    selectedEntityId,
    nodes: storeNodes,
  } = useOntologyGraphStore();

  // React Flow state
  const [nodes, setNodes, onNodesChange] = useNodesState<OntologyNode['data']>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Toast helpers
  const addToast = useCallback((type: Toast['type'], message: string) => {
    const id = Math.random().toString(36).slice(2);
    setToasts(prev => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3000);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  // Initialize with sample data
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    // Use the store's initialization function
    const store = useOntologyGraphStore.getState();
    store.initializeSampleData();
    
    // Get the initialized data from store
    const { nodes: storeNodesData, edges: storeEdgesData } = useOntologyGraphStore.getState();
    setNodes(storeNodesData);
    setEdges(storeEdgesData);

    // Center on deal node
    setTimeout(() => {
      reactFlowInstance.fitView({ padding: 0.2, duration: 500 });
      addToast('info', 'Ontology graph loaded');
    }, 100);
  }, [setNodes, setEdges, reactFlowInstance, addToast]);

  // Pan to focused entity when it changes
  useEffect(() => {
    if (!focusedEntityId || !reactFlowInstance) return;

    // Find the node for this entity
    const node = nodes.find(n => n.id === focusedEntityId);
    if (node && node.position) {
      // Pan to the node with animation
      reactFlowInstance.setCenter(
        node.position.x + (node.width || 200) / 2,
        node.position.y + (node.height || 100) / 2,
        { duration: 500, zoom: Math.max(zoomLevel, 0.8) }
      );
    }
  }, [focusedEntityId, nodes, reactFlowInstance, zoomLevel]);

  // Update node selection state
  useEffect(() => {
    setNodes(nds => 
      nds.map(node => ({
        ...node,
        selected: node.id === selectedEntityId,
        data: {
          ...node.data,
          selected: node.id === selectedEntityId,
          focused: node.id === focusedEntityId,
        },
      }))
    );
  }, [selectedEntityId, focusedEntityId, setNodes]);

  // Handle viewport changes
  const onMoveEnd = useCallback(
    (event: any, viewport: { x: number; y: number; zoom: number }) => {
      setViewport(viewport);
    },
    [setViewport]
  );

  // Handle node click
  const onNodeClick: NodeMouseHandler = useCallback(
    (event, node) => {
      selectEntity(node.id);
      openDetailPanel(node.id);
      addToast('info', `Selected: ${node.data?.entity?.displayName || node.id}`);
    },
    [selectEntity, openDetailPanel, addToast]
  );

  // Handle node double click - zoom in
  const onNodeDoubleClick: NodeMouseHandler = useCallback(
    (event, node) => {
      if (node.position) {
        reactFlowInstance.setCenter(
          node.position.x + (node.width || 200) / 2,
          node.position.y + (node.height || 100) / 2,
          { duration: 500, zoom: 1.5 }
        );
      }
    },
    [reactFlowInstance]
  );

  // Handle node hover
  const onNodeMouseEnter: NodeMouseHandler = useCallback(
    (event, node) => {
      hoverEntity(node.id);
    },
    [hoverEntity]
  );

  const onNodeMouseLeave: NodeMouseHandler = useCallback(() => {
    hoverEntity(null);
  }, [hoverEntity]);

  // Handle edge hover
  const onEdgeMouseEnter: EdgeMouseHandler = useCallback((event, edge) => {
    setHoveredEdge(edge);
    setEdgeTooltipPosition({ x: event.clientX, y: event.clientY });
  }, []);

  const onEdgeMouseLeave: EdgeMouseHandler = useCallback(() => {
    setHoveredEdge(null);
    setEdgeTooltipPosition(null);
  }, []);

  // Handle edge click
  const onEdgeClick = useCallback((event: React.MouseEvent, edge: Edge) => {
    const label = edge.label || edge.data?.label || 'Connection';
    const amount = edge.data?.amount;
    const message = amount ? `${label}: ${formatCurrency(amount)}` : label;
    addToast('info', message as string);
  }, [addToast]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Cmd+K for command palette
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        toggleCommandPalette();
      }
      // Spacebar for X-Ray mode
      if (e.code === 'Space' && !e.repeat && document.activeElement?.tagName !== 'INPUT') {
        e.preventDefault();
        setXRayMode(true);
      }
      // Escape to close panels
      if (e.key === 'Escape') {
        if (commandPaletteOpen) {
          toggleCommandPalette();
        }
      }
      // Arrow keys for navigation
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        if (document.activeElement?.tagName !== 'INPUT') {
          e.preventDefault();
          // Pan the viewport
          const panAmount = 100;
          const { x, y, zoom } = reactFlowInstance.getViewport();
          const newX = e.key === 'ArrowLeft' ? x + panAmount : e.key === 'ArrowRight' ? x - panAmount : x;
          const newY = e.key === 'ArrowUp' ? y + panAmount : e.key === 'ArrowDown' ? y - panAmount : y;
          reactFlowInstance.setViewport({ x: newX, y: newY, zoom }, { duration: 200 });
        }
      }
      // Plus/Minus for zoom
      if (e.key === '=' || e.key === '+') {
        e.preventDefault();
        reactFlowInstance.zoomIn({ duration: 200 });
      }
      if (e.key === '-') {
        e.preventDefault();
        reactFlowInstance.zoomOut({ duration: 200 });
      }
      // 0 to fit view
      if (e.key === '0') {
        e.preventDefault();
        reactFlowInstance.fitView({ duration: 500, padding: 0.2 });
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setXRayMode(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [toggleCommandPalette, setXRayMode, commandPaletteOpen, reactFlowInstance]);

  // Get current zoom level name
  const currentZoomLevel = getZoomLevel(zoomLevel);

  return (
    <div
      style={{
        width: '100vw',
        height: '100vh',
        background: colors.background.deep,
        fontFamily: 'Inter, system-ui, sans-serif',
      }}
    >
      {/* Header */}
      <Header onMenuClick={toggleSidebar} onSearchClick={toggleCommandPalette} />

      {/* Sidebar */}
      <Sidebar expanded={sidebarExpanded} />

      {/* Main Canvas */}
      <div
        style={{
          position: 'absolute',
          top: layout.headerHeight,
          left: sidebarExpanded ? layout.sidebarExpanded : layout.sidebarCollapsed,
          right: 0,
          bottom: 0,
          transition: 'left 0.25s ease',
        }}
      >
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onMoveEnd={onMoveEnd}
          onNodeClick={onNodeClick}
          onNodeDoubleClick={onNodeDoubleClick}
          onNodeMouseEnter={onNodeMouseEnter}
          onNodeMouseLeave={onNodeMouseLeave}
          onEdgeMouseEnter={onEdgeMouseEnter}
          onEdgeMouseLeave={onEdgeMouseLeave}
          onEdgeClick={onEdgeClick}
          nodeTypes={nodeTypes}
          fitView
          minZoom={0.1}
          maxZoom={3}
          defaultViewport={{ x: 0, y: 0, zoom: 0.5 }}
          proOptions={{ hideAttribution: true }}
          style={{
            background: colors.background.deep,
          }}
        >
          {/* Background */}
          <Background
            variant={BackgroundVariant.Dots}
            gap={24}
            size={1}
            color={colors.border.subtle}
          />

          {/* Controls */}
          <Controls
            style={{
              background: colors.background.surface,
              border: `1px solid ${colors.border.subtle}`,
              borderRadius: 8,
            }}
          />

          {/* Minimap */}
          <MiniMap
            style={{
              background: colors.background.surface,
              border: `1px solid ${colors.border.subtle}`,
              borderRadius: 8,
            }}
            nodeColor={(node) => {
              const type = node.type;
              if (type === 'dealNode') return colors.entity.deal;
              if (type === 'partyNode') return colors.entity.party;
              if (type === 'documentNode') return colors.entity.document;
              if (type === 'moneyNode') return colors.entity.money;
              if (type === 'discrepancyNode') return colors.entity.discrepancy;
              if (type === 'fundNode') return colors.entity.fund;
              return colors.text.tertiary;
            }}
            maskColor="rgba(10, 10, 11, 0.8)"
          />
        </ReactFlow>

        {/* Zoom Level Indicator */}
        <div
          style={{
            position: 'absolute',
            bottom: 24,
            left: 24,
            padding: '8px 16px',
            background: colors.background.surface,
            border: `1px solid ${colors.border.subtle}`,
            borderRadius: 8,
            fontSize: 12,
            color: colors.text.secondary,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <span style={{ color: colors.text.tertiary }}>Zoom:</span>
          <span style={{ fontWeight: 500, color: colors.text.primary, textTransform: 'capitalize' }}>
            {currentZoomLevel}
          </span>
          <span style={{ color: colors.text.tertiary }}>({Math.round(zoomLevel * 100)}%)</span>
        </div>

        {/* Keyboard Shortcuts Help */}
        <div
          style={{
            position: 'absolute',
            bottom: 24,
            left: 180,
            padding: '8px 12px',
            background: colors.background.surface,
            border: `1px solid ${colors.border.subtle}`,
            borderRadius: 8,
            fontSize: 11,
            color: colors.text.tertiary,
            display: 'flex',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <span><kbd style={{ padding: '2px 6px', background: colors.background.elevated, borderRadius: 4 }}>⌘K</kbd> Search</span>
          <span><kbd style={{ padding: '2px 6px', background: colors.background.elevated, borderRadius: 4 }}>Space</kbd> X-Ray</span>
          <span><kbd style={{ padding: '2px 6px', background: colors.background.elevated, borderRadius: 4 }}>0</kbd> Fit</span>
        </div>

        {/* X-Ray Mode Overlay */}
        <AnimatePresence>
          {xRayMode && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              style={{
                position: 'absolute',
                inset: 0,
                background: 'rgba(10, 10, 11, 0.6)',
                backdropFilter: 'blur(8px)',
                pointerEvents: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <motion.div
                initial={{ scale: 0.9 }}
                animate={{ scale: 1 }}
                style={{
                  padding: '24px 32px',
                  background: colors.background.surface,
                  borderRadius: 16,
                  border: `1px solid ${colors.border.subtle}`,
                  textAlign: 'center',
                  boxShadow: '0 20px 40px rgba(0,0,0,0.4)',
                }}
              >
                <div style={{ 
                  fontSize: 24, 
                  fontWeight: 600, 
                  color: colors.text.primary, 
                  marginBottom: 8,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 12,
                }}>
                  <span style={{
                    width: 12,
                    height: 12,
                    borderRadius: '50%',
                    background: colors.status.info.base,
                    animation: 'pulse 1.5s infinite',
                  }} />
                  X-Ray Mode Active
                </div>
                <div style={{ fontSize: 14, color: colors.text.tertiary }}>
                  Analyzing entity relationships...
                </div>
                <div style={{ 
                  marginTop: 16, 
                  display: 'flex', 
                  gap: 16, 
                  justifyContent: 'center',
                  fontSize: 12,
                  color: colors.text.secondary,
                }}>
                  <div>
                    <div style={{ fontSize: 20, fontWeight: 600, color: colors.entity.deal }}>
                      {nodes.filter(n => n.type === 'dealNode').length}
                    </div>
                    <div>Deals</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 20, fontWeight: 600, color: colors.entity.party }}>
                      {nodes.filter(n => n.type === 'partyNode').length}
                    </div>
                    <div>Parties</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 20, fontWeight: 600, color: colors.status.danger.base }}>
                      {nodes.filter(n => n.type === 'discrepancyNode').length}
                    </div>
                    <div>Issues</div>
                  </div>
                </div>
                <div style={{ marginTop: 16, fontSize: 12, color: colors.text.tertiary }}>
                  Release <kbd style={{ padding: '2px 6px', background: colors.background.elevated, borderRadius: 4 }}>Spacebar</kbd> to exit
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Detail Panel */}
      <DetailPanel />

      {/* Command Palette */}
      <CommandPalette open={commandPaletteOpen} onClose={toggleCommandPalette} />

      {/* Add Deal Modal */}
      <AddDealModal />

      {/* Edge Tooltip */}
      <AnimatePresence>
        {hoveredEdge && <EdgeTooltip edge={hoveredEdge} position={edgeTooltipPosition} />}
      </AnimatePresence>

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      {/* CSS for pulse animation */}
      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.5; transform: scale(1.2); }
        }
      `}</style>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// WRAPPED COMPONENT WITH PROVIDER
// ═══════════════════════════════════════════════════════════════

export const OntologyCanvas: React.FC = () => {
  return (
    <ReactFlowProvider>
      <OntologyCanvasInner />
    </ReactFlowProvider>
  );
};

export default OntologyCanvas;
