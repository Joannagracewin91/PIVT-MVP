/**
 * PIVT Deal Command Center
 * Unified dashboard showing deal status, verification progress, discrepancies, and blockers
 */

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  AlertOctagon,
  CheckCircle2,
  Clock,
  DollarSign,
  FileText,
  Users,
  User,
  Building,
  Shield,
  Zap,
  TrendingUp,
  ArrowRight,
  ChevronRight,
  ExternalLink,
  RefreshCw,
  Play,
  Pause,
  MoreHorizontal,
  Target,
  Layers,
  GitBranch,
  Upload,
  Search,
  Filter,
  Settings,
  Bell,
  Eye,
  Lock,
  Unlock,
  Timer,
  Loader2,
  XCircle,
  Info,
} from 'lucide-react';
import { useDiscrepancyStore, DiscrepancySeverity } from '@/stores/discrepancyStore';
import { useDataIngestionStore } from '@/stores/dataIngestionStore';
import { DiscrepancyDetector } from '@/components/discrepancy';

// Types
interface DealStatus {
  id: string;
  name: string;
  value: number;
  status: 'active' | 'pending' | 'blocked' | 'complete';
  progress: number;
  stakeholders: {
    total: number;
    verified: number;
    pending: number;
    blocked: number;
  };
  payments: {
    total: number;
    ready: number;
    pending: number;
    amount: number;
  };
  documents: {
    total: number;
    processed: number;
    issues: number;
  };
  blockers: Blocker[];
  timeline: TimelineEvent[];
}

interface Blocker {
  id: string;
  type: 'kyc' | 'approval' | 'discrepancy' | 'document' | 'payment';
  severity: 'critical' | 'high' | 'medium';
  title: string;
  description: string;
  assignee?: string;
  dueDate?: Date;
  autoEscalateAt?: Date;
}

interface TimelineEvent {
  id: string;
  type: 'upload' | 'verification' | 'approval' | 'payment' | 'discrepancy' | 'resolution';
  title: string;
  timestamp: Date;
  actor?: string;
}

// Mock deal data generator
function generateMockDeal(): DealStatus {
  return {
    id: 'deal_001',
    name: 'TechCorp Acquisition',
    value: 125000000,
    status: 'active',
    progress: 68,
    stakeholders: {
      total: 15,
      verified: 12,
      pending: 2,
      blocked: 1,
    },
    payments: {
      total: 15,
      ready: 10,
      pending: 5,
      amount: 125000000,
    },
    documents: {
      total: 8,
      processed: 6,
      issues: 2,
    },
    blockers: [
      {
        id: 'blocker_1',
        type: 'kyc',
        severity: 'critical',
        title: 'KYC Verification Pending',
        description: 'Apex Capital Partners requires additional documentation',
        assignee: 'Sarah Chen',
        autoEscalateAt: new Date(Date.now() + 2 * 60 * 60 * 1000),
      },
      {
        id: 'blocker_2',
        type: 'discrepancy',
        severity: 'high',
        title: 'Bank Account Mismatch',
        description: 'Wire instructions do not match SPA for John Smith',
        assignee: 'Mike Johnson',
      },
      {
        id: 'blocker_3',
        type: 'approval',
        severity: 'medium',
        title: 'Legal Review Pending',
        description: 'Final waterfall approval from legal team',
        dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    ],
    timeline: [
      { id: 't1', type: 'upload', title: 'Cap table uploaded', timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000), actor: 'Sarah Chen' },
      { id: 't2', type: 'verification', title: '5 stakeholders verified', timestamp: new Date(Date.now() - 1.5 * 60 * 60 * 1000), actor: 'System' },
      { id: 't3', type: 'discrepancy', title: 'Name mismatch detected', timestamp: new Date(Date.now() - 1 * 60 * 60 * 1000), actor: 'System' },
      { id: 't4', type: 'resolution', title: 'Amount discrepancy resolved', timestamp: new Date(Date.now() - 30 * 60 * 1000), actor: 'Mike Johnson' },
    ],
  };
}

// Progress Ring Component
const ProgressRing: React.FC<{ progress: number; size?: number; strokeWidth?: number }> = ({
  progress,
  size = 120,
  strokeWidth = 8,
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (progress / 100) * circumference;

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="transform -rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-zinc-800"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#progressGradient)"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-500"
        />
        <defs>
          <linearGradient id="progressGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#3b82f6" />
            <stop offset="100%" stopColor="#8b5cf6" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold text-zinc-100">{progress}%</span>
        <span className="text-xs text-zinc-500">Complete</span>
      </div>
    </div>
  );
};

// Stat Card Component
interface StatCardProps {
  icon: React.ElementType;
  label: string;
  value: string | number;
  subValue?: string;
  trend?: 'up' | 'down' | 'neutral';
  color: 'blue' | 'emerald' | 'purple' | 'amber' | 'red';
  onClick?: () => void;
}

const StatCard: React.FC<StatCardProps> = ({
  icon: Icon,
  label,
  value,
  subValue,
  trend,
  color,
  onClick,
}) => {
  const colorClasses = {
    blue: 'from-blue-500/20 to-blue-600/10 border-blue-500/30 text-blue-400',
    emerald: 'from-emerald-500/20 to-emerald-600/10 border-emerald-500/30 text-emerald-400',
    purple: 'from-purple-500/20 to-purple-600/10 border-purple-500/30 text-purple-400',
    amber: 'from-amber-500/20 to-amber-600/10 border-amber-500/30 text-amber-400',
    red: 'from-red-500/20 to-red-600/10 border-red-500/30 text-red-400',
  };

  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      onClick={onClick}
      className={`
        p-4 rounded-xl border bg-gradient-to-br cursor-pointer
        ${colorClasses[color]}
      `}
    >
      <div className="flex items-start justify-between mb-3">
        <Icon className="w-5 h-5" />
        {trend && (
          <TrendingUp className={`w-4 h-4 ${trend === 'up' ? 'text-emerald-400' : 'text-red-400 rotate-180'}`} />
        )}
      </div>
      <div className="text-2xl font-bold text-zinc-100">{value}</div>
      <div className="text-sm text-zinc-400">{label}</div>
      {subValue && <div className="text-xs text-zinc-500 mt-1">{subValue}</div>}
    </motion.div>
  );
};

// Blocker Card Component
const BlockerCard: React.FC<{ blocker: Blocker; onResolve: () => void }> = ({ blocker, onResolve }) => {
  const severityColors = {
    critical: 'border-red-500/50 bg-red-500/10',
    high: 'border-orange-500/50 bg-orange-500/10',
    medium: 'border-yellow-500/50 bg-yellow-500/10',
  };

  const typeIcons = {
    kyc: Shield,
    approval: CheckCircle2,
    discrepancy: AlertTriangle,
    document: FileText,
    payment: DollarSign,
  };

  const Icon = typeIcons[blocker.type];

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      className={`p-4 rounded-lg border ${severityColors[blocker.severity]}`}
    >
      <div className="flex items-start gap-3">
        <div className={`p-2 rounded-lg ${severityColors[blocker.severity]}`}>
          <Icon className="w-4 h-4 text-zinc-300" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className={`text-xs font-medium px-2 py-0.5 rounded capitalize ${
              blocker.severity === 'critical' ? 'bg-red-500/20 text-red-400' :
              blocker.severity === 'high' ? 'bg-orange-500/20 text-orange-400' :
              'bg-yellow-500/20 text-yellow-400'
            }`}>
              {blocker.severity}
            </span>
            <span className="text-xs text-zinc-500 capitalize">{blocker.type}</span>
          </div>
          <h4 className="font-medium text-zinc-200 text-sm">{blocker.title}</h4>
          <p className="text-xs text-zinc-500 mt-1">{blocker.description}</p>
          
          <div className="flex items-center gap-4 mt-3">
            {blocker.assignee && (
              <span className="text-xs text-zinc-400">
                Assigned: {blocker.assignee}
              </span>
            )}
            {blocker.autoEscalateAt && (
              <span className="text-xs text-amber-400 flex items-center gap-1">
                <Timer className="w-3 h-3" />
                Auto-escalates in {Math.round((blocker.autoEscalateAt.getTime() - Date.now()) / (60 * 60 * 1000))}h
              </span>
            )}
          </div>
        </div>
        <button
          onClick={onResolve}
          className="p-2 rounded-lg hover:bg-zinc-800 text-zinc-500 hover:text-zinc-300 transition-colors"
        >
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </motion.div>
  );
};

// Timeline Event Component
const TimelineEventItem: React.FC<{ event: TimelineEvent; isLast: boolean }> = ({ event, isLast }) => {
  const typeIcons = {
    upload: Upload,
    verification: CheckCircle2,
    approval: Shield,
    payment: DollarSign,
    discrepancy: AlertTriangle,
    resolution: CheckCircle2,
  };

  const typeColors = {
    upload: 'text-blue-400 bg-blue-500/20',
    verification: 'text-emerald-400 bg-emerald-500/20',
    approval: 'text-purple-400 bg-purple-500/20',
    payment: 'text-cyan-400 bg-cyan-500/20',
    discrepancy: 'text-red-400 bg-red-500/20',
    resolution: 'text-emerald-400 bg-emerald-500/20',
  };

  const Icon = typeIcons[event.type];

  return (
    <div className="flex gap-3">
      <div className="flex flex-col items-center">
        <div className={`p-1.5 rounded-full ${typeColors[event.type]}`}>
          <Icon className="w-3 h-3" />
        </div>
        {!isLast && <div className="w-px h-full bg-zinc-800 my-1" />}
      </div>
      <div className="pb-4">
        <div className="text-sm text-zinc-200">{event.title}</div>
        <div className="text-xs text-zinc-500 flex items-center gap-2">
          <span>{event.timestamp.toLocaleTimeString()}</span>
          {event.actor && <span>• {event.actor}</span>}
        </div>
      </div>
    </div>
  );
};

// Main Command Center Component
export const DealCommandCenter: React.FC = () => {
  const [deal, setDeal] = useState<DealStatus | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'discrepancies' | 'stakeholders' | 'payments'>('overview');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const { discrepancies, getStats, runFullScan, isScanning } = useDiscrepancyStore();
  const { files, entityCache, getProcessingStats } = useDataIngestionStore();

  const discrepancyStats = getStats();
  const processingStats = getProcessingStats();

  // Initialize with mock data
  useEffect(() => {
    setDeal(generateMockDeal());
  }, []);

  // Auto-refresh
  const handleRefresh = async () => {
    setIsRefreshing(true);
    await runFullScan();
    setIsRefreshing(false);
  };

  if (!deal) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-zinc-950">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-zinc-800 bg-zinc-900/50">
        <div className="flex items-center gap-4">
          <div className="p-3 rounded-xl bg-gradient-to-br from-blue-500/20 to-purple-500/20">
            <Target className="w-6 h-6 text-blue-400" />
          </div>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-semibold text-zinc-100">{deal.name}</h1>
              <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                deal.status === 'active' ? 'bg-emerald-500/20 text-emerald-400' :
                deal.status === 'blocked' ? 'bg-red-500/20 text-red-400' :
                'bg-zinc-700 text-zinc-400'
              }`}>
                {deal.status.toUpperCase()}
              </span>
            </div>
            <p className="text-sm text-zinc-500">
              ${(deal.value / 1000000).toFixed(1)}M • {deal.stakeholders.total} stakeholders
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleRefresh}
            disabled={isRefreshing || isScanning}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${(isRefreshing || isScanning) ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button className="p-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition-colors">
            <Bell className="w-5 h-5" />
          </button>
          <button className="p-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition-colors">
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Tab Navigation */}
      <div className="flex items-center gap-1 px-6 py-2 border-b border-zinc-800">
        {[
          { id: 'overview', label: 'Overview', icon: Activity },
          { id: 'approvals', label: 'Pending Approvals (5)', icon: Clock },
          { id: 'kyc', label: 'KYC Pending (3)', icon: Shield },
          { id: 'documents', label: 'Documents (105/108)', icon: FileText },
          { id: 'discrepancies', label: `Discrepancies (${discrepancyStats.total})`, icon: AlertTriangle },
          { id: 'stakeholders', label: 'Stakeholders', icon: Users },
          { id: 'payments', label: 'Payments', icon: DollarSign },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`
              flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors
              ${activeTab === tab.id 
                ? 'bg-blue-500/20 text-blue-400' 
                : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800'}
            `}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-hidden">
        <AnimatePresence mode="wait">
          {activeTab === 'overview' && (
            <motion.div
              key="overview"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="h-full overflow-y-auto"
            >
              <div className="p-6 space-y-6">
                {/* Top Stats Row */}
                <div className="grid grid-cols-5 gap-4">
                  {/* Progress Ring */}
                  <div className="col-span-1 flex items-center justify-center p-4 rounded-xl border border-zinc-800 bg-zinc-900/50">
                    <ProgressRing progress={deal.progress} />
                  </div>

                  {/* Stats */}
                  <div className="col-span-4 grid grid-cols-4 gap-4">
                    <StatCard
                      icon={Users}
                      label="Stakeholders"
                      value={`${deal.stakeholders.verified}/${deal.stakeholders.total}`}
                      subValue={`${deal.stakeholders.pending} pending, ${deal.stakeholders.blocked} blocked`}
                      color="purple"
                    />
                    <StatCard
                      icon={DollarSign}
                      label="Payments Ready"
                      value={`${deal.payments.ready}/${deal.payments.total}`}
                      subValue={`$${(deal.payments.amount / 1000000).toFixed(1)}M total`}
                      color="emerald"
                    />
                    <StatCard
                      icon={FileText}
                      label="Documents"
                      value={`${deal.documents.processed}/${deal.documents.total}`}
                      subValue={`${deal.documents.issues} with issues`}
                      color="blue"
                    />
                    <StatCard
                      icon={AlertTriangle}
                      label="Discrepancies"
                      value={discrepancyStats.total}
                      subValue={`${discrepancyStats.critical} critical`}
                      color={discrepancyStats.critical > 0 ? 'red' : 'amber'}
                    />
                  </div>
                </div>

                {/* Blockers and Timeline */}
                <div className="grid grid-cols-3 gap-6">
                  {/* Blockers */}
                  <div className="col-span-2 space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-lg font-semibold text-zinc-100 flex items-center gap-2">
                        <Lock className="w-5 h-5 text-red-400" />
                        Blockers ({deal.blockers.length})
                      </h2>
                      <button className="text-sm text-blue-400 hover:text-blue-300 transition-colors">
                        View All
                      </button>
                    </div>
                    
                    {deal.blockers.length === 0 ? (
                      <div className="p-8 rounded-xl border border-zinc-800 bg-zinc-900/50 text-center">
                        <Unlock className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
                        <h3 className="text-lg font-medium text-zinc-200">No Blockers</h3>
                        <p className="text-sm text-zinc-500">Deal is ready to proceed</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {deal.blockers.map(blocker => (
                          <BlockerCard
                            key={blocker.id}
                            blocker={blocker}
                            onResolve={() => {}}
                          />
                        ))}
                      </div>
                    )}

                    {/* Discrepancy Summary */}
                    {discrepancyStats.total > 0 && (
                      <div className="p-4 rounded-xl border border-zinc-800 bg-zinc-900/50">
                        <div className="flex items-center justify-between mb-4">
                          <h3 className="font-medium text-zinc-200 flex items-center gap-2">
                            <Shield className="w-4 h-4 text-amber-400" />
                            Document Discrepancies
                          </h3>
                          <button
                            onClick={() => setActiveTab('discrepancies')}
                            className="text-sm text-blue-400 hover:text-blue-300 transition-colors flex items-center gap-1"
                          >
                            View All <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                        
                        <div className="grid grid-cols-4 gap-3">
                          <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20">
                            <div className="text-2xl font-bold text-red-400">{discrepancyStats.critical}</div>
                            <div className="text-xs text-zinc-500">Critical</div>
                          </div>
                          <div className="p-3 rounded-lg bg-orange-500/10 border border-orange-500/20">
                            <div className="text-2xl font-bold text-orange-400">{discrepancyStats.high}</div>
                            <div className="text-xs text-zinc-500">High</div>
                          </div>
                          <div className="p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/20">
                            <div className="text-2xl font-bold text-yellow-400">{discrepancyStats.medium}</div>
                            <div className="text-xs text-zinc-500">Medium</div>
                          </div>
                          <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                            <div className="text-2xl font-bold text-emerald-400">{discrepancyStats.resolved}</div>
                            <div className="text-xs text-zinc-500">Resolved</div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Timeline */}
                  <div className="col-span-1">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-lg font-semibold text-zinc-100 flex items-center gap-2">
                        <Clock className="w-5 h-5 text-blue-400" />
                        Activity
                      </h2>
                    </div>
                    
                    <div className="p-4 rounded-xl border border-zinc-800 bg-zinc-900/50">
                      {deal.timeline.map((event, idx) => (
                        <TimelineEventItem
                          key={event.id}
                          event={event}
                          isLast={idx === deal.timeline.length - 1}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Interactive Dashboard Cards */}
                <div className="grid grid-cols-3 gap-6 mb-6">
                  {/* Pending Approvals Card */}
                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    className="p-6 rounded-xl border border-zinc-800 bg-gradient-to-br from-amber-500/10 to-orange-500/5 hover:border-amber-500/50 cursor-pointer transition-all"
                    onClick={() => setActiveTab('approvals')}
                  >
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold text-zinc-100">Pending Approvals</h3>
                      <button className="text-sm text-amber-400 hover:text-amber-300 transition-colors flex items-center gap-1">
                        View all
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-full bg-amber-500/20 flex items-center justify-center">
                        <span className="text-3xl font-bold text-amber-400">5</span>
                      </div>
                      <div className="flex-1">
                        <p className="text-sm text-zinc-400 mb-2">Awaiting approval from legal and finance teams</p>
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-amber-400" />
                          <span className="text-xs text-zinc-500">2 urgent</span>
                        </div>
                      </div>
                    </div>
                  </motion.div>

                  {/* KYC Pending Card */}
                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    className="p-6 rounded-xl border border-zinc-800 bg-gradient-to-br from-blue-500/10 to-cyan-500/5 hover:border-blue-500/50 cursor-pointer transition-all"
                    onClick={() => setActiveTab('kyc')}
                  >
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold text-zinc-100">KYC Pending</h3>
                      <button className="text-sm text-blue-400 hover:text-blue-300 transition-colors flex items-center gap-1">
                        Review
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-full bg-blue-500/20 flex items-center justify-center">
                        <Shield className="w-8 h-8 text-blue-400" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm text-zinc-400 mb-2">3 stakeholders require KYC verification</p>
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4 text-blue-400" />
                          <span className="text-xs text-zinc-500">$12.5M blocked</span>
                        </div>
                      </div>
                    </div>
                  </motion.div>

                  {/* Documents Verified Card */}
                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    className="p-6 rounded-xl border border-zinc-800 bg-gradient-to-br from-emerald-500/10 to-green-500/5 hover:border-emerald-500/50 cursor-pointer transition-all"
                    onClick={() => setActiveTab('documents')}
                  >
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold text-zinc-100">Documents Verified</h3>
                      <button className="text-sm text-emerald-400 hover:text-emerald-300 transition-colors flex items-center gap-1">
                        Manage
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-full bg-emerald-500/20 flex items-center justify-center relative">
                        <FileText className="w-8 h-8 text-emerald-400" />
                        <span className="absolute -top-1 -right-1 text-xl">📄</span>
                      </div>
                      <div className="flex-1">
                        <div className="text-2xl font-bold text-emerald-400 mb-1">105/108</div>
                        <p className="text-sm text-zinc-400">3 documents pending review</p>
                      </div>
                    </div>
                  </motion.div>
                </div>

                {/* Quick Actions */}
                <div className="grid grid-cols-4 gap-4">
                  <QuickActionButton
                    icon={Upload}
                    label="Upload Documents"
                    description="Add SPA, cap table, wire instructions"
                    onClick={() => {}}
                  />
                  <QuickActionButton
                    icon={Shield}
                    label="Run Verification"
                    description="Scan for discrepancies"
                    onClick={handleRefresh}
                    loading={isScanning}
                  />
                  <QuickActionButton
                    icon={Users}
                    label="Request KYC"
                    description="Send collection requests"
                    onClick={() => {}}
                  />
                  <QuickActionButton
                    icon={Play}
                    label="Execute Payments"
                    description="Process ready payments"
                    onClick={() => {}}
                    disabled={deal.payments.ready === 0}
                  />
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'discrepancies' && (
            <motion.div
              key="discrepancies"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="h-full"
            >
              <DiscrepancyDetector />
            </motion.div>
          )}

          {activeTab === 'stakeholders' && (
            <motion.div
              key="stakeholders"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="h-full p-6"
            >
              <StakeholderGrid />
            </motion.div>
          )}

          {activeTab === 'approvals' && (
            <motion.div
              key="approvals"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="h-full p-6"
            >
              <ApprovalsView />
            </motion.div>
          )}

          {activeTab === 'kyc' && (
            <motion.div
              key="kyc"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="h-full p-6"
            >
              <KYCView />
            </motion.div>
          )}

          {activeTab === 'documents' && (
            <motion.div
              key="documents"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="h-full p-6"
            >
              <DocumentsView />
            </motion.div>
          )}

          {activeTab === 'payments' && (
            <motion.div
              key="payments"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="h-full p-6"
            >
              <PaymentQueue />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

// Quick Action Button
interface QuickActionButtonProps {
  icon: React.ElementType;
  label: string;
  description: string;
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
}

const QuickActionButton: React.FC<QuickActionButtonProps> = ({
  icon: Icon,
  label,
  description,
  onClick,
  disabled,
  loading,
}) => (
  <button
    onClick={onClick}
    disabled={disabled || loading}
    className={`
      p-4 rounded-xl border border-zinc-800 bg-zinc-900/50 text-left
      hover:border-blue-500/50 hover:bg-blue-500/5 transition-all
      disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:border-zinc-800 disabled:hover:bg-zinc-900/50
    `}
  >
    <div className="flex items-center gap-3 mb-2">
      {loading ? (
        <Loader2 className="w-5 h-5 text-blue-400 animate-spin" />
      ) : (
        <Icon className="w-5 h-5 text-blue-400" />
      )}
      <span className="font-medium text-zinc-200">{label}</span>
    </div>
    <p className="text-xs text-zinc-500">{description}</p>
  </button>
);

// Stakeholder Grid Component
const StakeholderGrid: React.FC = () => {
  const { entityCache } = useDataIngestionStore();
  const stakeholders = Array.from(entityCache.values()).filter(e => e.type === 'stakeholder');

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-zinc-100">Stakeholders</h2>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
            <input
              type="text"
              placeholder="Search stakeholders..."
              className="pl-10 pr-4 py-2 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>
      </div>

      {stakeholders.length === 0 ? (
        <div className="p-12 rounded-xl border border-zinc-800 bg-zinc-900/50 text-center">
          <Users className="w-12 h-12 text-zinc-700 mx-auto mb-3" />
          <h3 className="text-lg font-medium text-zinc-200 mb-2">No Stakeholders Yet</h3>
          <p className="text-sm text-zinc-500 mb-4">Upload a cap table or stakeholder list to get started</p>
          <button className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white transition-colors">
            Upload Documents
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-4">
          {stakeholders.map(s => (
            <div key={s.id} className="p-4 rounded-xl border border-zinc-800 bg-zinc-900/50">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-purple-500/20 flex items-center justify-center text-purple-400 font-medium">
                  {(s.data.name || s.data.legal_name || '?').charAt(0)}
                </div>
                <div>
                  <div className="font-medium text-zinc-200">{s.data.name || s.data.legal_name || 'Unknown'}</div>
                  <div className="text-xs text-zinc-500">{s.data.role || 'Stakeholder'}</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className={`px-2 py-0.5 rounded text-xs ${
                  s.status === 'verified' ? 'bg-emerald-500/20 text-emerald-400' :
                  s.status === 'rejected' ? 'bg-red-500/20 text-red-400' :
                  'bg-zinc-700 text-zinc-400'
                }`}>
                  {s.status}
                </span>
                {s.data.ownership_percentage && (
                  <span className="text-xs text-zinc-500">{s.data.ownership_percentage}% ownership</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// Payment Queue Component
const PaymentQueue: React.FC = () => {
  const { entityCache } = useDataIngestionStore();
  const payments = Array.from(entityCache.values()).filter(e => e.type === 'payment');

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-zinc-100">Payment Queue</h2>
        <button className="flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition-colors">
          <Play className="w-4 h-4" />
          Execute All Ready
        </button>
      </div>

      {payments.length === 0 ? (
        <div className="p-12 rounded-xl border border-zinc-800 bg-zinc-900/50 text-center">
          <DollarSign className="w-12 h-12 text-zinc-700 mx-auto mb-3" />
          <h3 className="text-lg font-medium text-zinc-200 mb-2">No Payments Yet</h3>
          <p className="text-sm text-zinc-500 mb-4">Upload a payout schedule to populate the payment queue</p>
          <button className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white transition-colors">
            Upload Payout Schedule
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {payments.map(p => (
            <div key={p.id} className="flex items-center gap-4 p-4 rounded-xl border border-zinc-800 bg-zinc-900/50">
              <div className={`p-2 rounded-lg ${
                p.status === 'verified' ? 'bg-emerald-500/20' : 'bg-zinc-800'
              }`}>
                <DollarSign className={`w-5 h-5 ${
                  p.status === 'verified' ? 'text-emerald-400' : 'text-zinc-500'
                }`} />
              </div>
              <div className="flex-1">
                <div className="font-medium text-zinc-200">
                  {p.data.recipient_name || p.data.recipient || 'Unknown Recipient'}
                </div>
                <div className="text-sm text-zinc-500">
                  {p.data.bank_name} • ****{p.data.account_number?.slice(-4) || '****'}
                </div>
              </div>
              <div className="text-right">
                <div className="font-semibold text-emerald-400">
                  ${((p.data.payment_amount || p.data.amount || 0) / 1000000).toFixed(2)}M
                </div>
                <div className={`text-xs ${
                  p.status === 'verified' ? 'text-emerald-400' : 'text-zinc-500'
                }`}>
                  {p.status === 'verified' ? 'Ready' : 'Pending Verification'}
                </div>
              </div>
              <button className="p-2 rounded-lg hover:bg-zinc-800 text-zinc-500 hover:text-zinc-300 transition-colors">
                <MoreHorizontal className="w-5 h-5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// Approvals View Component
const ApprovalsView: React.FC = () => {
  const [approvals] = useState([
    { id: 'app-1', type: 'Legal Review', stakeholder: 'TechCorp Acquisition', amount: 50000000, status: 'urgent', assignee: 'Sarah Chen', dueDate: '2 hours' },
    { id: 'app-2', type: 'Finance Approval', stakeholder: 'Waterfall Distribution', amount: 125000000, status: 'pending', assignee: 'Mike Johnson', dueDate: '1 day' },
    { id: 'app-3', type: 'Compliance Check', stakeholder: 'Wire Instructions', amount: 0, status: 'pending', assignee: 'Legal Team', dueDate: '3 days' },
    { id: 'app-4', type: 'Board Approval', stakeholder: 'Final Closing Documents', amount: 0, status: 'urgent', assignee: 'Board', dueDate: '4 hours' },
    { id: 'app-5', type: 'Tax Review', stakeholder: 'Tax Forms Bundle', amount: 0, status: 'pending', assignee: 'Tax Team', dueDate: '2 days' },
  ]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-zinc-100">Pending Approvals</h2>
        <div className="flex items-center gap-2">
          <span className="text-sm text-zinc-500">5 items awaiting approval</span>
        </div>
      </div>

      <div className="space-y-3">
        {approvals.map(approval => (
          <motion.div
            key={approval.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`p-5 rounded-xl border ${
              approval.status === 'urgent'
                ? 'border-red-500/30 bg-red-500/5'
                : 'border-zinc-800 bg-zinc-900/50'
            } hover:border-amber-500/50 transition-all cursor-pointer`}
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className="text-base font-semibold text-zinc-100">{approval.type}</h3>
                  {approval.status === 'urgent' && (
                    <span className="px-2 py-0.5 rounded text-xs font-medium bg-red-500/20 text-red-400 flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" />
                      Urgent
                    </span>
                  )}
                </div>
                <p className="text-sm text-zinc-400 mb-3">{approval.stakeholder}</p>
                <div className="flex items-center gap-4 text-xs text-zinc-500">
                  <span className="flex items-center gap-1">
                    <User className="w-3 h-3" />
                    {approval.assignee}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    Due in {approval.dueDate}
                  </span>
                  {approval.amount > 0 && (
                    <span className="flex items-center gap-1">
                      <DollarSign className="w-3 h-3" />
                      ${(approval.amount / 1000000).toFixed(1)}M
                    </span>
                  )}
                </div>
              </div>
              <div className="flex gap-2">
                <button className="px-4 py-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-400 text-sm font-medium transition-colors">
                  Reject
                </button>
                <button className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium transition-colors">
                  Approve
                </button>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

// KYC View Component
const KYCView: React.FC = () => {
  const [kycItems] = useState([
    { id: 'kyc-1', name: 'Apex Capital Partners', type: 'Institutional', amount: 52000000, status: 'pending', documents: ['Passport', 'Proof of Address'], missing: ['Bank Statement'] },
    { id: 'kyc-2', name: 'John Smith', type: 'Individual', amount: 8500000, status: 'review', documents: ['Driver License', 'W-9'], missing: [] },
    { id: 'kyc-3', name: 'Global Ventures LLC', type: 'Entity', amount: 15000000, status: 'pending', documents: ['Articles of Incorporation'], missing: ['Beneficial Ownership', 'Tax ID'] },
  ]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-zinc-100">KYC Pending Review</h2>
        <div className="flex items-center gap-3">
          <span className="text-sm text-zinc-500">3 stakeholders • $75.5M blocked</span>
          <button className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors">
            Send Reminders
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {kycItems.map(item => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-5 rounded-xl border border-zinc-800 bg-zinc-900/50 hover:border-blue-500/50 transition-all"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-blue-500/20 flex items-center justify-center">
                  <Shield className="w-6 h-6 text-blue-400" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-zinc-100 mb-1">{item.name}</h3>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="px-2 py-0.5 rounded text-xs bg-zinc-800 text-zinc-400">{item.type}</span>
                    <span className={`px-2 py-0.5 rounded text-xs ${
                      item.status === 'review' ? 'bg-amber-500/20 text-amber-400' : 'bg-blue-500/20 text-blue-400'
                    }`}>
                      {item.status === 'review' ? 'In Review' : 'Pending'}
                    </span>
                  </div>
                  <p className="text-sm text-zinc-500">${(item.amount / 1000000).toFixed(1)}M payout blocked</p>
                </div>
              </div>
              <button className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors">
                Review KYC
              </button>
            </div>
            
            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-zinc-800">
              <div>
                <p className="text-xs text-zinc-500 mb-2">Documents Submitted</p>
                <div className="flex flex-wrap gap-1">
                  {item.documents.map((doc, idx) => (
                    <span key={idx} className="px-2 py-1 rounded text-xs bg-emerald-500/20 text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      {doc}
                    </span>
                  ))}
                </div>
              </div>
              {item.missing.length > 0 && (
                <div>
                  <p className="text-xs text-zinc-500 mb-2">Missing Documents</p>
                  <div className="flex flex-wrap gap-1">
                    {item.missing.map((doc, idx) => (
                      <span key={idx} className="px-2 py-1 rounded text-xs bg-red-500/20 text-red-400 flex items-center gap-1">
                        <XCircle className="w-3 h-3" />
                        {doc}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

// Documents View Component
const DocumentsView: React.FC = () => {
  const [documents] = useState([
    { id: 'doc-1', name: 'Stock Purchase Agreement', type: 'SPA', status: 'verified', pages: 87, uploadedBy: 'Sarah Chen', date: '2 hours ago' },
    { id: 'doc-2', name: 'Cap Table - Final', type: 'Cap Table', status: 'verified', pages: 12, uploadedBy: 'Mike Johnson', date: '5 hours ago' },
    { id: 'doc-3', name: 'Wire Instructions - Batch 1', type: 'Wire', status: 'verified', pages: 45, uploadedBy: 'System', date: '1 day ago' },
    { id: 'doc-4', name: 'Tax Forms - W9 Collection', type: 'Tax', status: 'pending', pages: 23, uploadedBy: 'Legal Team', date: '2 days ago' },
    { id: 'doc-5', name: 'Board Resolution', type: 'Legal', status: 'pending', pages: 8, uploadedBy: 'Sarah Chen', date: '3 days ago' },
    { id: 'doc-6', name: 'Waterfall Schedule', type: 'Financial', status: 'pending', pages: 5, uploadedBy: 'Finance', date: '3 days ago' },
  ]);

  const verified = documents.filter(d => d.status === 'verified').length;
  const pending = documents.filter(d => d.status === 'pending').length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-zinc-100">Document Management</h2>
          <p className="text-sm text-zinc-500 mt-1">
            {verified} verified • {pending} pending review
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
            <input
              type="text"
              placeholder="Search documents..."
              className="pl-10 pr-4 py-2 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-blue-500"
            />
          </div>
          <button className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors flex items-center gap-2">
            <Upload className="w-4 h-4" />
            Upload Document
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {documents.map(doc => (
          <motion.div
            key={doc.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-5 rounded-xl border border-zinc-800 bg-zinc-900/50 hover:border-emerald-500/50 transition-all cursor-pointer"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-start gap-3">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                  doc.status === 'verified' ? 'bg-emerald-500/20' : 'bg-amber-500/20'
                }`}>
                  <FileText className={`w-5 h-5 ${
                    doc.status === 'verified' ? 'text-emerald-400' : 'text-amber-400'
                  }`} />
                </div>
                <div className="flex-1">
                  <h3 className="text-sm font-semibold text-zinc-100 mb-1">{doc.name}</h3>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-xs bg-zinc-800 text-zinc-400">{doc.type}</span>
                    <span className={`px-2 py-0.5 rounded text-xs ${
                      doc.status === 'verified'
                        ? 'bg-emerald-500/20 text-emerald-400'
                        : 'bg-amber-500/20 text-amber-400'
                    }`}>
                      {doc.status === 'verified' ? '✓ Verified' : 'Pending Review'}
                    </span>
                  </div>
                </div>
              </div>
              <button className="p-2 rounded-lg hover:bg-zinc-800 text-zinc-500 hover:text-zinc-300 transition-colors">
                <Eye className="w-4 h-4" />
              </button>
            </div>
            
            <div className="flex items-center justify-between text-xs text-zinc-500 pt-3 border-t border-zinc-800">
              <span>{doc.pages} pages</span>
              <span>•</span>
              <span>{doc.uploadedBy}</span>
              <span>•</span>
              <span>{doc.date}</span>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="mt-6 p-4 rounded-xl border border-zinc-800 bg-zinc-900/50">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-zinc-100 mb-1">Document Verification Progress</h3>
            <p className="text-xs text-zinc-500">105 of 108 documents verified</p>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-emerald-400">97%</div>
            <p className="text-xs text-zinc-500">Complete</p>
          </div>
        </div>
        <div className="mt-3 h-2 bg-zinc-800 rounded-full overflow-hidden">
          <div className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400" style={{ width: '97%' }} />
        </div>
      </div>
    </div>
  );
};

export default DealCommandCenter;
