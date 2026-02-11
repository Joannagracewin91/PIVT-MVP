import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Users,
  FileText,
  DollarSign,
  Shield,
  CreditCard,
  RefreshCw,
  FileCheck,
  Network,
  ChevronRight,
  AlertTriangle,
  CheckCircle,
  Clock,
  TrendingUp,
  Building2,
  Wallet,
  Eye,
  Lock,
  Unlock,
  Download,
  Upload,
  Search,
  Filter,
  MoreHorizontal,
  ExternalLink,
  Zap,
  Target,
  Activity,
  PieChart,
  BarChart3,
  GitBranch,
  Layers,
  Settings,
  Bell,
  HelpCircle,
  ChevronDown,
  X,
  Plus,
  Minus,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Share2,
  Sparkles
} from 'lucide-react';

// Types
interface Stakeholder {
  id: string;
  name: string;
  type: 'founder' | 'investor' | 'employee' | 'advisor' | 'entity';
  email: string;
  shares: number;
  shareClass: string;
  ownership: number;
  payout: number;
  kycStatus: 'verified' | 'pending' | 'missing';
  taxStatus: 'verified' | 'submitted' | 'missing';
  wireStatus: 'verified' | 'pending' | 'missing';
  hasBlocker: boolean;
  blockerType?: string;
}

interface OntologyNode {
  id: string;
  type: 'stakeholder' | 'document' | 'payment' | 'discrepancy' | 'wire' | 'condition';
  label: string;
  status: 'verified' | 'pending' | 'critical';
  data: Record<string, any>;
  x?: number;
  y?: number;
}

interface OntologyEdge {
  id: string;
  source: string;
  target: string;
  label: string;
  type: 'owns' | 'receives' | 'blocks' | 'references' | 'flagged_in';
}

// Generate demo data
const generateStakeholders = (): Stakeholder[] => {
  const types: Stakeholder['type'][] = ['founder', 'investor', 'employee', 'advisor', 'entity'];
  const shareClasses = ['Common', 'Series A', 'Series B', 'Series C', 'Options'];
  const names = [
    'Sarah Chen', 'Michael Rodriguez', 'Emily Davis', 'James Wilson', 'Jennifer Park',
    'David Kim', 'Lisa Thompson', 'Robert Garcia', 'Amanda Martinez', 'Christopher Lee',
    'Sequoia Capital', 'Andreessen Horowitz', 'Greylock Partners', 'Accel Partners',
    'Benchmark Capital', 'Index Ventures', 'Lightspeed Venture', 'NEA Partners',
    'Chen Family Trust', 'Rodriguez Holdings', 'Wilson Family Office', 'Park Investments',
    'TechVentures LLC', 'Innovation Capital', 'Growth Partners'
  ];
  
  return names.map((name, i) => {
    const type = name.includes('Capital') || name.includes('Ventures') || name.includes('Partners') 
      ? 'investor' 
      : name.includes('Trust') || name.includes('Holdings') || name.includes('LLC') || name.includes('Office')
        ? 'entity'
        : i < 3 ? 'founder' : i < 10 ? 'employee' : 'advisor';
    
    const shares = Math.floor(Math.random() * 2000000) + 100000;
    const shareClass = shareClasses[Math.floor(Math.random() * shareClasses.length)];
    const ownership = (shares / 10000000) * 100;
    const payout = shares * 12;
    
    const statuses: ('verified' | 'pending' | 'missing')[] = ['verified', 'pending', 'missing'];
    const kycStatus = statuses[Math.floor(Math.random() * 3)];
    const taxStatus = statuses[Math.floor(Math.random() * 3)];
    const wireStatus = statuses[Math.floor(Math.random() * 3)];
    const hasBlocker = kycStatus === 'missing' || taxStatus === 'missing' || wireStatus === 'missing';
    
    return {
      id: `stakeholder-${i}`,
      name,
      type,
      email: `${name.toLowerCase().replace(/\s+/g, '.').replace(/[^a-z.]/g, '')}@example.com`,
      shares,
      shareClass,
      ownership,
      payout,
      kycStatus,
      taxStatus,
      wireStatus,
      hasBlocker,
      blockerType: hasBlocker 
        ? kycStatus === 'missing' ? 'KYC Missing' 
          : taxStatus === 'missing' ? 'Tax Form Missing' 
          : 'Wire Missing'
        : undefined
    };
  });
};

const generateOntologyData = (stakeholders: Stakeholder[]): { nodes: OntologyNode[], edges: OntologyEdge[] } => {
  const nodes: OntologyNode[] = [];
  const edges: OntologyEdge[] = [];
  
  // Add stakeholder nodes
  stakeholders.slice(0, 15).forEach((s, i) => {
    const angle = (i / 15) * 2 * Math.PI;
    const radius = 250;
    nodes.push({
      id: s.id,
      type: 'stakeholder',
      label: s.name,
      status: s.hasBlocker ? 'critical' : s.kycStatus === 'verified' && s.taxStatus === 'verified' ? 'verified' : 'pending',
      data: s,
      x: 400 + Math.cos(angle) * radius,
      y: 300 + Math.sin(angle) * radius
    });
  });
  
  // Add document nodes
  const documents = [
    { id: 'doc-spa', label: 'SPA Agreement', status: 'verified' as const },
    { id: 'doc-captable', label: 'Cap Table v3', status: 'verified' as const },
    { id: 'doc-fundsflow', label: 'Funds Flow Memo', status: 'pending' as const },
    { id: 'doc-kyc', label: 'KYC Package', status: 'verified' as const },
    { id: 'doc-wire', label: 'Wire Instructions', status: 'pending' as const }
  ];
  
  documents.forEach((doc, i) => {
    nodes.push({
      id: doc.id,
      type: 'document',
      label: doc.label,
      status: doc.status,
      data: { type: 'document', ...doc },
      x: 150 + (i % 3) * 100,
      y: 100 + Math.floor(i / 3) * 100
    });
  });
  
  // Add payment nodes
  stakeholders.slice(0, 8).forEach((s, i) => {
    const paymentId = `payment-${i}`;
    nodes.push({
      id: paymentId,
      type: 'payment',
      label: `$${(s.payout / 1000000).toFixed(1)}M`,
      status: s.hasBlocker ? 'critical' : 'pending',
      data: { amount: s.payout, recipient: s.name },
      x: 600 + (i % 4) * 80,
      y: 100 + Math.floor(i / 4) * 80
    });
    
    // Connect stakeholder to payment
    edges.push({
      id: `edge-${s.id}-${paymentId}`,
      source: s.id,
      target: paymentId,
      label: 'receives',
      type: 'receives'
    });
  });
  
  // Add discrepancy nodes for blockers
  stakeholders.filter(s => s.hasBlocker).slice(0, 4).forEach((s, i) => {
    const discrepancyId = `discrepancy-${i}`;
    nodes.push({
      id: discrepancyId,
      type: 'discrepancy',
      label: s.blockerType || 'Issue',
      status: 'critical',
      data: { stakeholder: s.name, type: s.blockerType },
      x: 100 + i * 150,
      y: 500
    });
    
    edges.push({
      id: `edge-${discrepancyId}-${s.id}`,
      source: discrepancyId,
      target: s.id,
      label: 'blocks',
      type: 'blocks'
    });
  });
  
  // Connect documents to stakeholders
  nodes.filter(n => n.type === 'stakeholder').slice(0, 5).forEach((s, i) => {
    edges.push({
      id: `edge-doc-${i}`,
      source: 'doc-captable',
      target: s.id,
      label: 'references',
      type: 'references'
    });
  });
  
  return { nodes, edges };
};

// Components
const StatCard: React.FC<{
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  trend?: 'up' | 'down' | 'neutral';
  color?: string;
  onClick?: () => void;
}> = ({ title, value, subtitle, icon, trend, color = 'blue', onClick }) => (
  <motion.div
    whileHover={{ scale: 1.02 }}
    onClick={onClick}
    className={`bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-xl p-4 cursor-pointer hover:border-${color}-500/50 transition-all`}
  >
    <div className="flex items-start justify-between">
      <div>
        <p className="text-slate-400 text-sm">{title}</p>
        <p className="text-2xl font-bold text-white mt-1">{value}</p>
        {subtitle && <p className="text-slate-500 text-xs mt-1">{subtitle}</p>}
      </div>
      <div className={`p-2 rounded-lg bg-${color}-500/20`}>
        {icon}
      </div>
    </div>
    {trend && (
      <div className={`flex items-center gap-1 mt-2 text-xs ${trend === 'up' ? 'text-green-400' : trend === 'down' ? 'text-red-400' : 'text-slate-400'}`}>
        <TrendingUp className={`w-3 h-3 ${trend === 'down' ? 'rotate-180' : ''}`} />
        <span>{trend === 'up' ? '+5.2%' : trend === 'down' ? '-2.1%' : '0%'} from last week</span>
      </div>
    )}
  </motion.div>
);

const OntologyGraph: React.FC<{
  nodes: OntologyNode[];
  edges: OntologyEdge[];
  selectedNode: string | null;
  onNodeSelect: (id: string | null) => void;
}> = ({ nodes, edges, selectedNode, onNodeSelect }) => {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  
  const getNodeColor = (node: OntologyNode) => {
    if (node.status === 'critical') return '#ef4444';
    if (node.status === 'pending') return '#f59e0b';
    return '#22c55e';
  };
  
  const getNodeIcon = (type: OntologyNode['type']) => {
    switch (type) {
      case 'stakeholder': return '👤';
      case 'document': return '📄';
      case 'payment': return '💰';
      case 'discrepancy': return '⚠️';
      case 'wire': return '🏦';
      case 'condition': return '✓';
      default: return '•';
    }
  };
  
  return (
    <div className="relative w-full h-full bg-slate-900/50 rounded-xl overflow-hidden">
      {/* Controls */}
      <div className="absolute top-4 right-4 flex gap-2 z-10">
        <button
          onClick={() => setZoom(z => Math.min(z + 0.2, 2))}
          className="p-2 bg-slate-800 rounded-lg hover:bg-slate-700 transition-colors"
        >
          <ZoomIn className="w-4 h-4 text-slate-300" />
        </button>
        <button
          onClick={() => setZoom(z => Math.max(z - 0.2, 0.5))}
          className="p-2 bg-slate-800 rounded-lg hover:bg-slate-700 transition-colors"
        >
          <ZoomOut className="w-4 h-4 text-slate-300" />
        </button>
        <button
          onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }}
          className="p-2 bg-slate-800 rounded-lg hover:bg-slate-700 transition-colors"
        >
          <Maximize2 className="w-4 h-4 text-slate-300" />
        </button>
      </div>
      
      {/* Legend */}
      <div className="absolute top-4 left-4 bg-slate-800/90 rounded-lg p-3 z-10">
        <p className="text-xs text-slate-400 mb-2 font-medium">Legend</p>
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs">
            <span className="w-3 h-3 rounded-full bg-green-500"></span>
            <span className="text-slate-300">Verified</span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="w-3 h-3 rounded-full bg-amber-500"></span>
            <span className="text-slate-300">Pending</span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="w-3 h-3 rounded-full bg-red-500"></span>
            <span className="text-slate-300">Critical</span>
          </div>
        </div>
      </div>
      
      {/* SVG Graph */}
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 800 600"
        style={{ transform: `scale(${zoom}) translate(${pan.x}px, ${pan.y}px)` }}
      >
        {/* Edges */}
        {edges.map(edge => {
          const source = nodes.find(n => n.id === edge.source);
          const target = nodes.find(n => n.id === edge.target);
          if (!source || !target || !source.x || !source.y || !target.x || !target.y) return null;
          
          const isHighlighted = selectedNode === source.id || selectedNode === target.id;
          
          return (
            <g key={edge.id}>
              <line
                x1={source.x}
                y1={source.y}
                x2={target.x}
                y2={target.y}
                stroke={edge.type === 'blocks' ? '#ef4444' : isHighlighted ? '#3b82f6' : '#475569'}
                strokeWidth={isHighlighted ? 2 : 1}
                strokeDasharray={edge.type === 'blocks' ? '5,5' : undefined}
                opacity={selectedNode && !isHighlighted ? 0.2 : 1}
              />
              {isHighlighted && (
                <text
                  x={(source.x + target.x) / 2}
                  y={(source.y + target.y) / 2 - 5}
                  fill="#94a3b8"
                  fontSize="10"
                  textAnchor="middle"
                >
                  {edge.label}
                </text>
              )}
            </g>
          );
        })}
        
        {/* Nodes */}
        {nodes.map(node => {
          if (!node.x || !node.y) return null;
          const isSelected = selectedNode === node.id;
          const isConnected = selectedNode && edges.some(
            e => (e.source === selectedNode && e.target === node.id) ||
                 (e.target === selectedNode && e.source === node.id)
          );
          const opacity = selectedNode && !isSelected && !isConnected ? 0.3 : 1;
          
          return (
            <g
              key={node.id}
              onClick={() => onNodeSelect(isSelected ? null : node.id)}
              style={{ cursor: 'pointer', opacity }}
            >
              <motion.circle
                cx={node.x}
                cy={node.y}
                r={isSelected ? 28 : 24}
                fill={getNodeColor(node)}
                stroke={isSelected ? '#fff' : 'transparent'}
                strokeWidth={3}
                initial={false}
                animate={{ r: isSelected ? 28 : 24 }}
              />
              <text
                x={node.x}
                y={node.y + 5}
                textAnchor="middle"
                fontSize="16"
              >
                {getNodeIcon(node.type)}
              </text>
              <text
                x={node.x}
                y={node.y + 45}
                textAnchor="middle"
                fill="#e2e8f0"
                fontSize="11"
                fontWeight="500"
              >
                {node.label.length > 15 ? node.label.slice(0, 15) + '...' : node.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

const NodeDetailsPanel: React.FC<{
  node: OntologyNode | null;
  edges: OntologyEdge[];
  nodes: OntologyNode[];
  onClose: () => void;
  onNavigate: (id: string) => void;
}> = ({ node, edges, nodes, onClose, onNavigate }) => {
  if (!node) return null;
  
  const connectedEdges = edges.filter(e => e.source === node.id || e.target === node.id);
  const connectedNodes = connectedEdges.map(e => {
    const targetId = e.source === node.id ? e.target : e.source;
    return { edge: e, node: nodes.find(n => n.id === targetId) };
  }).filter(c => c.node);
  
  return (
    <motion.div
      initial={{ x: 300, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 300, opacity: 0 }}
      className="absolute right-0 top-0 bottom-0 w-80 bg-slate-800 border-l border-slate-700 overflow-y-auto"
    >
      <div className="p-4 border-b border-slate-700 flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-white">{node.label}</h3>
          <p className="text-sm text-slate-400 capitalize">{node.type}</p>
        </div>
        <button onClick={onClose} className="p-1 hover:bg-slate-700 rounded">
          <X className="w-5 h-5 text-slate-400" />
        </button>
      </div>
      
      <div className="p-4 space-y-4">
        {/* Status */}
        <div>
          <p className="text-xs text-slate-500 uppercase mb-2">Status</p>
          <span className={`px-2 py-1 rounded text-xs font-medium ${
            node.status === 'verified' ? 'bg-green-500/20 text-green-400' :
            node.status === 'pending' ? 'bg-amber-500/20 text-amber-400' :
            'bg-red-500/20 text-red-400'
          }`}>
            {node.status === 'critical' ? 'Critical Issue' : node.status === 'pending' ? 'Pending' : 'Verified'}
          </span>
        </div>
        
        {/* Details */}
        {node.data && (
          <div>
            <p className="text-xs text-slate-500 uppercase mb-2">Details</p>
            <div className="bg-slate-900/50 rounded-lg p-3 space-y-2">
              {Object.entries(node.data).slice(0, 6).map(([key, value]) => (
                <div key={key} className="flex justify-between text-sm">
                  <span className="text-slate-400 capitalize">{key.replace(/([A-Z])/g, ' $1')}</span>
                  <span className="text-white">
                    {typeof value === 'number' 
                      ? key.includes('payout') || key.includes('amount')
                        ? `$${(value / 1000000).toFixed(2)}M`
                        : key.includes('ownership')
                          ? `${value.toFixed(2)}%`
                          : value.toLocaleString()
                      : String(value)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {/* Connected Entities */}
        <div>
          <p className="text-xs text-slate-500 uppercase mb-2">Connected Entities ({connectedNodes.length})</p>
          <div className="space-y-2">
            {connectedNodes.map(({ edge, node: connectedNode }) => connectedNode && (
              <button
                key={connectedNode.id}
                onClick={() => onNavigate(connectedNode.id)}
                className="w-full flex items-center justify-between p-2 bg-slate-900/50 rounded-lg hover:bg-slate-700/50 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${
                    connectedNode.status === 'verified' ? 'bg-green-500' :
                    connectedNode.status === 'pending' ? 'bg-amber-500' : 'bg-red-500'
                  }`}></span>
                  <span className="text-sm text-white">{connectedNode.label}</span>
                </div>
                <span className="text-xs text-slate-500">{edge.label}</span>
              </button>
            ))}
          </div>
        </div>
        
        {/* Actions */}
        <div className="pt-4 border-t border-slate-700">
          <button className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors">
            {node.status === 'critical' ? 'Resolve Issue' : 'View Details'}
          </button>
        </div>
      </div>
    </motion.div>
  );
};

// Main Component
const UnifiedPlatform: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'overview' | 'stakeholders' | 'documents' | 'waterfall' | 'payments' | 'ontology'>('overview');
  const [stakeholders] = useState<Stakeholder[]>(() => generateStakeholders());
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showNewtonChat, setShowNewtonChat] = useState(false);
  
  const { nodes, edges } = useMemo(() => generateOntologyData(stakeholders), [stakeholders]);
  
  const stats = useMemo(() => {
    const verified = stakeholders.filter(s => s.kycStatus === 'verified' && s.taxStatus === 'verified' && s.wireStatus === 'verified').length;
    const blockers = stakeholders.filter(s => s.hasBlocker).length;
    const totalPayout = stakeholders.reduce((sum, s) => sum + s.payout, 0);
    
    return { verified, blockers, totalPayout, total: stakeholders.length };
  }, [stakeholders]);
  
  const filteredStakeholders = useMemo(() => {
    if (!searchQuery) return stakeholders;
    const q = searchQuery.toLowerCase();
    return stakeholders.filter(s => 
      s.name.toLowerCase().includes(q) || 
      s.email.toLowerCase().includes(q) ||
      s.shareClass.toLowerCase().includes(q)
    );
  }, [stakeholders, searchQuery]);
  
  const selectedOntologyNode = useMemo(() => 
    nodes.find(n => n.id === selectedNode) || null
  , [nodes, selectedNode]);
  
  const tabs = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'stakeholders', label: 'Stakeholders', icon: Users, count: stakeholders.length },
    { id: 'documents', label: 'Documents', icon: FileText, count: 12 },
    { id: 'waterfall', label: 'Waterfall', icon: GitBranch },
    { id: 'payments', label: 'Payments', icon: CreditCard, count: 8 },
    { id: 'ontology', label: 'Ontology', icon: Network }
  ];
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      {/* Header */}
      <header className="bg-slate-900/80 backdrop-blur border-b border-slate-800 sticky top-0 z-50">
        <div className="max-w-[1800px] mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
                  <Zap className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-white">PIVT</h1>
                  <p className="text-xs text-slate-500">M&A Closing Platform</p>
                </div>
              </div>
              <div className="h-8 w-px bg-slate-700"></div>
              <div>
                <h2 className="text-lg font-semibold text-white">Project Falcon - TechCorp Acquisition</h2>
                <p className="text-sm text-slate-400">$120,000,000 • Close: Jan 31, 2025</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  type="text"
                  placeholder="Search..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="pl-10 pr-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 w-64"
                />
              </div>
              <button className="p-2 hover:bg-slate-800 rounded-lg transition-colors relative">
                <Bell className="w-5 h-5 text-slate-400" />
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
              </button>
              <button className="p-2 hover:bg-slate-800 rounded-lg transition-colors">
                <Settings className="w-5 h-5 text-slate-400" />
              </button>
            </div>
          </div>
          
          {/* Tabs */}
          <div className="flex gap-1 mt-4 -mb-px">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-t-lg text-sm font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'bg-slate-800 text-white border-t border-l border-r border-slate-700'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
                {tab.count && (
                  <span className={`px-1.5 py-0.5 rounded text-xs ${
                    activeTab === tab.id ? 'bg-blue-500/20 text-blue-400' : 'bg-slate-700 text-slate-400'
                  }`}>
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </header>
      
      {/* Main Content */}
      <main className="max-w-[1800px] mx-auto px-6 py-6">
        <AnimatePresence mode="wait">
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <motion.div
              key="overview"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              {/* Stats Grid */}
              <div className="grid grid-cols-5 gap-4">
                <StatCard
                  title="Stakeholders"
                  value={`${stats.verified}/${stats.total}`}
                  subtitle={`${Math.round(stats.verified / stats.total * 100)}% verified`}
                  icon={<Users className="w-5 h-5 text-blue-400" />}
                  color="blue"
                  trend="up"
                />
                <StatCard
                  title="Total Payout"
                  value={`$${(stats.totalPayout / 1000000).toFixed(1)}M`}
                  subtitle={`${stats.total} recipients`}
                  icon={<DollarSign className="w-5 h-5 text-green-400" />}
                  color="green"
                />
                <StatCard
                  title="Blockers"
                  value={stats.blockers}
                  subtitle={`${Math.round(stats.blockers / stats.total * 100)}% of stakeholders`}
                  icon={<AlertTriangle className="w-5 h-5 text-red-400" />}
                  color="red"
                />
                <StatCard
                  title="Documents"
                  value="12"
                  subtitle="5 pending review"
                  icon={<FileText className="w-5 h-5 text-purple-400" />}
                  color="purple"
                />
                <StatCard
                  title="Green Light"
                  value="Yellow"
                  subtitle="3 items remaining"
                  icon={<Target className="w-5 h-5 text-amber-400" />}
                  color="amber"
                />
              </div>
              
              {/* Two Column Layout */}
              <div className="grid grid-cols-2 gap-6">
                {/* Funds Flow */}
                <div className="bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-white">Funds Flow Balance</h3>
                    <span className="px-2 py-1 bg-green-500/20 text-green-400 rounded text-xs font-medium">Balanced</span>
                  </div>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-3 h-3 rounded-full bg-green-500"></div>
                        <span className="text-slate-300">Sources</span>
                      </div>
                      <span className="text-white font-semibold">$120,000,000</span>
                    </div>
                    <div className="h-3 bg-slate-700 rounded-full overflow-hidden">
                      <div className="h-full bg-green-500 rounded-full" style={{ width: '100%' }}></div>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-3 h-3 rounded-full bg-red-500"></div>
                        <span className="text-slate-300">Uses</span>
                      </div>
                      <span className="text-white font-semibold">$120,000,000</span>
                    </div>
                    <div className="h-3 bg-slate-700 rounded-full overflow-hidden">
                      <div className="h-full bg-red-500 rounded-full" style={{ width: '100%' }}></div>
                    </div>
                  </div>
                </div>
                
                {/* Active Blockers */}
                <div className="bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-white">Active Blockers ({stats.blockers})</h3>
                    <button className="text-sm text-blue-400 hover:text-blue-300">View All</button>
                  </div>
                  <div className="space-y-3 max-h-48 overflow-y-auto">
                    {stakeholders.filter(s => s.hasBlocker).slice(0, 5).map(s => (
                      <div key={s.id} className="flex items-center justify-between p-3 bg-slate-900/50 rounded-lg">
                        <div className="flex items-center gap-3">
                          <AlertTriangle className="w-4 h-4 text-red-400" />
                          <div>
                            <p className="text-sm text-white font-medium">{s.name}</p>
                            <p className="text-xs text-slate-400">{s.blockerType}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm text-white">${(s.payout / 1000000).toFixed(2)}M</p>
                          <button className="text-xs text-blue-400 hover:text-blue-300">Resolve</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              
              {/* Waterfall Summary */}
              <div className="bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-white">Waterfall Summary</h3>
                  <button 
                    onClick={() => setActiveTab('waterfall')}
                    className="text-sm text-blue-400 hover:text-blue-300 flex items-center gap-1"
                  >
                    View Full Waterfall <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-5 gap-4">
                  {[
                    { class: 'Series C Preferred', amount: 15000000, holders: 2 },
                    { class: 'Series B Preferred', amount: 27000000, holders: 3 },
                    { class: 'Series A Preferred', amount: 17600000, holders: 4 },
                    { class: 'Common Stock', amount: 52200000, holders: 8 },
                    { class: 'Options (Vested)', amount: 8200000, holders: 12 }
                  ].map(item => (
                    <div key={item.class} className="bg-slate-900/50 rounded-lg p-4">
                      <p className="text-sm text-slate-400">{item.class}</p>
                      <p className="text-xl font-bold text-white mt-1">${(item.amount / 1000000).toFixed(1)}M</p>
                      <p className="text-xs text-slate-500 mt-1">{item.holders} holders</p>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
          
          {/* Stakeholders Tab */}
          {activeTab === 'stakeholders' && (
            <motion.div
              key="stakeholders"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <div className="bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-xl overflow-hidden">
                <div className="p-4 border-b border-slate-700 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <h3 className="text-lg font-semibold text-white">All Stakeholders</h3>
                    <span className="text-sm text-slate-400">{filteredStakeholders.length} of {stakeholders.length}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button className="px-3 py-1.5 bg-slate-700 hover:bg-slate-600 rounded-lg text-sm text-white flex items-center gap-2">
                      <Filter className="w-4 h-4" /> Filter
                    </button>
                    <button className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 rounded-lg text-sm text-white flex items-center gap-2">
                      <Download className="w-4 h-4" /> Export
                    </button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-slate-900/50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase">Stakeholder</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase">Type</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase">Shares</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase">Ownership</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase">Payout</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase">KYC</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase">Tax</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase">Wire</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-700/50">
                      {filteredStakeholders.map(s => (
                        <tr key={s.id} className="hover:bg-slate-700/30 transition-colors">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              {s.hasBlocker && <AlertTriangle className="w-4 h-4 text-red-400" />}
                              <div>
                                <p className="text-sm font-medium text-white">{s.name}</p>
                                <p className="text-xs text-slate-400">{s.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span className="px-2 py-1 bg-slate-700 rounded text-xs text-slate-300 capitalize">{s.type}</span>
                          </td>
                          <td className="px-4 py-3 text-sm text-white">{s.shares.toLocaleString()}</td>
                          <td className="px-4 py-3 text-sm text-white">{s.ownership.toFixed(2)}%</td>
                          <td className="px-4 py-3 text-sm text-white font-medium">${(s.payout / 1000000).toFixed(2)}M</td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-1 rounded text-xs ${
                              s.kycStatus === 'verified' ? 'bg-green-500/20 text-green-400' :
                              s.kycStatus === 'pending' ? 'bg-amber-500/20 text-amber-400' :
                              'bg-red-500/20 text-red-400'
                            }`}>{s.kycStatus}</span>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-1 rounded text-xs ${
                              s.taxStatus === 'verified' ? 'bg-green-500/20 text-green-400' :
                              s.taxStatus === 'submitted' ? 'bg-amber-500/20 text-amber-400' :
                              'bg-red-500/20 text-red-400'
                            }`}>{s.taxStatus}</span>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-1 rounded text-xs ${
                              s.wireStatus === 'verified' ? 'bg-green-500/20 text-green-400' :
                              s.wireStatus === 'pending' ? 'bg-amber-500/20 text-amber-400' :
                              'bg-red-500/20 text-red-400'
                            }`}>{s.wireStatus}</span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1">
                              <button className="p-1 hover:bg-slate-600 rounded"><Eye className="w-4 h-4 text-slate-400" /></button>
                              <button className="p-1 hover:bg-slate-600 rounded"><MoreHorizontal className="w-4 h-4 text-slate-400" /></button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          )}
          
          {/* Ontology Tab */}
          {activeTab === 'ontology' && (
            <motion.div
              key="ontology"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="relative"
            >
              <div className="bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-xl overflow-hidden" style={{ height: 'calc(100vh - 220px)' }}>
                <div className="p-4 border-b border-slate-700 flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-white">Deal Ontology Graph</h3>
                    <p className="text-sm text-slate-400">Interactive visualization of all deal relationships</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-slate-400">{nodes.length} nodes • {edges.length} connections</span>
                  </div>
                </div>
                <div className="relative h-full">
                  <OntologyGraph
                    nodes={nodes}
                    edges={edges}
                    selectedNode={selectedNode}
                    onNodeSelect={setSelectedNode}
                  />
                  <AnimatePresence>
                    {selectedOntologyNode && (
                      <NodeDetailsPanel
                        node={selectedOntologyNode}
                        edges={edges}
                        nodes={nodes}
                        onClose={() => setSelectedNode(null)}
                        onNavigate={setSelectedNode}
                      />
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          )}
          
          {/* Documents Tab */}
          {activeTab === 'documents' && (
            <motion.div
              key="documents"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <div className="bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-xl p-6">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-semibold text-white">Deal Documents</h3>
                  <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-sm text-white flex items-center gap-2">
                    <Upload className="w-4 h-4" /> Upload Document
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  {[
                    { name: 'SPA Agreement', type: 'PDF', size: '2.4 MB', status: 'verified', date: '2024-01-15' },
                    { name: 'Cap Table v3', type: 'Excel', size: '856 KB', status: 'verified', date: '2024-01-18' },
                    { name: 'Funds Flow Memo', type: 'PDF', size: '1.2 MB', status: 'pending', date: '2024-01-20' },
                    { name: 'KYC Package', type: 'ZIP', size: '15.8 MB', status: 'verified', date: '2024-01-12' },
                    { name: 'Wire Instructions', type: 'Excel', size: '124 KB', status: 'pending', date: '2024-01-22' },
                    { name: 'Disclosure Schedule', type: 'PDF', size: '8.6 MB', status: 'verified', date: '2024-01-10' }
                  ].map(doc => (
                    <div key={doc.name} className="bg-slate-900/50 rounded-lg p-4 hover:bg-slate-700/50 transition-colors cursor-pointer">
                      <div className="flex items-start justify-between">
                        <FileText className="w-8 h-8 text-blue-400" />
                        <span className={`px-2 py-0.5 rounded text-xs ${
                          doc.status === 'verified' ? 'bg-green-500/20 text-green-400' : 'bg-amber-500/20 text-amber-400'
                        }`}>{doc.status}</span>
                      </div>
                      <h4 className="text-white font-medium mt-3">{doc.name}</h4>
                      <p className="text-sm text-slate-400 mt-1">{doc.type} • {doc.size}</p>
                      <p className="text-xs text-slate-500 mt-2">{doc.date}</p>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
          
          {/* Waterfall Tab */}
          {activeTab === 'waterfall' && (
            <motion.div
              key="waterfall"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <div className="bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-xl p-6">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-lg font-semibold text-white">Waterfall Calculator</h3>
                    <p className="text-sm text-slate-400">Real-time calculation with full lineage tracking</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-slate-400">Exit Value:</span>
                      <input
                        type="text"
                        defaultValue="$120,000,000"
                        className="px-3 py-1.5 bg-slate-700 border border-slate-600 rounded-lg text-white text-sm w-40"
                      />
                    </div>
                    <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-sm text-white">
                      Recalculate
                    </button>
                  </div>
                </div>
                
                <div className="space-y-4">
                  {[
                    { step: 1, name: 'Transaction Expenses', input: 120000000, output: 116500000, distributed: 3500000 },
                    { step: 2, name: 'Escrow Holdback', input: 116500000, output: 111500000, distributed: 5000000 },
                    { step: 3, name: 'Series C Liquidation Preference', input: 111500000, output: 96500000, distributed: 15000000 },
                    { step: 4, name: 'Series B Liquidation Preference', input: 96500000, output: 69500000, distributed: 27000000 },
                    { step: 5, name: 'Series A Liquidation Preference', input: 69500000, output: 51900000, distributed: 17600000 },
                    { step: 6, name: 'Common Stock Distribution', input: 51900000, output: 0, distributed: 51900000 }
                  ].map(item => (
                    <div key={item.step} className="bg-slate-900/50 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <span className="w-8 h-8 bg-blue-500/20 text-blue-400 rounded-full flex items-center justify-center text-sm font-medium">
                            {item.step}
                          </span>
                          <div>
                            <p className="text-white font-medium">{item.name}</p>
                            <p className="text-sm text-slate-400">
                              ${(item.input / 1000000).toFixed(1)}M → ${(item.output / 1000000).toFixed(1)}M
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-lg font-bold text-green-400">${(item.distributed / 1000000).toFixed(2)}M</p>
                          <p className="text-xs text-slate-400">distributed</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
          
          {/* Payments Tab */}
          {activeTab === 'payments' && (
            <motion.div
              key="payments"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <div className="bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-xl p-6">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-lg font-semibold text-white">Payment Batch #PAY-2024-001</h3>
                    <p className="text-sm text-slate-400">Maker/Checker/Release Workflow</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1 bg-amber-500/20 text-amber-400 rounded-full text-sm">Pending Approval</span>
                  </div>
                </div>
                
                {/* Workflow Steps */}
                <div className="flex items-center justify-between mb-8 px-8">
                  {['Created', 'Pending Approval', 'Approved', 'Released', 'Confirmed'].map((step, i) => (
                    <div key={step} className="flex items-center">
                      <div className={`flex flex-col items-center ${i <= 1 ? 'text-blue-400' : 'text-slate-500'}`}>
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                          i < 1 ? 'bg-green-500' : i === 1 ? 'bg-blue-500' : 'bg-slate-700'
                        }`}>
                          {i < 1 ? <CheckCircle className="w-5 h-5 text-white" /> : <span className="text-white">{i + 1}</span>}
                        </div>
                        <span className="text-xs mt-2">{step}</span>
                      </div>
                      {i < 4 && <div className={`w-24 h-0.5 mx-2 ${i < 1 ? 'bg-green-500' : 'bg-slate-700'}`}></div>}
                    </div>
                  ))}
                </div>
                
                {/* Payment Summary */}
                <div className="grid grid-cols-4 gap-4 mb-6">
                  <div className="bg-slate-900/50 rounded-lg p-4">
                    <p className="text-sm text-slate-400">Total Amount</p>
                    <p className="text-2xl font-bold text-white mt-1">$92.6M</p>
                  </div>
                  <div className="bg-slate-900/50 rounded-lg p-4">
                    <p className="text-sm text-slate-400">Payments</p>
                    <p className="text-2xl font-bold text-white mt-1">12</p>
                  </div>
                  <div className="bg-slate-900/50 rounded-lg p-4">
                    <p className="text-sm text-slate-400">Ready</p>
                    <p className="text-2xl font-bold text-green-400 mt-1">10</p>
                  </div>
                  <div className="bg-slate-900/50 rounded-lg p-4">
                    <p className="text-sm text-slate-400">Blocked</p>
                    <p className="text-2xl font-bold text-red-400 mt-1">2</p>
                  </div>
                </div>
                
                {/* Action Buttons */}
                <div className="flex justify-end gap-3">
                  <button className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-white">
                    Reject
                  </button>
                  <button className="px-4 py-2 bg-green-600 hover:bg-green-700 rounded-lg text-white">
                    Approve Batch
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
      
      {/* Newton AI Chat Button */}
      <button
        onClick={() => setShowNewtonChat(!showNewtonChat)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full shadow-lg flex items-center justify-center hover:scale-110 transition-transform z-50"
      >
        <Sparkles className="w-6 h-6 text-white" />
      </button>
      
      {/* Newton Chat Panel */}
      <AnimatePresence>
        {showNewtonChat && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-24 right-6 w-96 bg-slate-800 border border-slate-700 rounded-xl shadow-2xl overflow-hidden z-50"
          >
            <div className="p-4 border-b border-slate-700 flex items-center justify-between bg-gradient-to-r from-blue-600 to-purple-600">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-white" />
                <span className="font-semibold text-white">Newton AI</span>
              </div>
              <button onClick={() => setShowNewtonChat(false)} className="text-white/80 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 h-80 overflow-y-auto">
              <div className="bg-slate-700/50 rounded-lg p-3 mb-4">
                <p className="text-sm text-slate-300">
                  Hi! I'm Newton, your AI closing coordinator. I can help you with:
                </p>
                <ul className="text-sm text-slate-400 mt-2 space-y-1">
                  <li>• Check deal status and blockers</li>
                  <li>• Calculate waterfall payouts</li>
                  <li>• Review stakeholder verification</li>
                  <li>• Generate audit packs</li>
                </ul>
              </div>
              <div className="flex flex-wrap gap-2">
                {['Check blockers', 'Deal status', 'Missing info', 'Ready to close?'].map(action => (
                  <button
                    key={action}
                    className="px-3 py-1.5 bg-slate-700 hover:bg-slate-600 rounded-lg text-sm text-slate-300"
                  >
                    {action}
                  </button>
                ))}
              </div>
            </div>
            <div className="p-4 border-t border-slate-700">
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Ask Newton anything..."
                  className="flex-1 px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-sm text-white placeholder-slate-400 focus:outline-none focus:border-blue-500"
                />
                <button className="p-2 bg-blue-600 hover:bg-blue-700 rounded-lg">
                  <ChevronRight className="w-5 h-5 text-white" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default UnifiedPlatform;
