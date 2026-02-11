import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Zap,
  Scale,
  Users,
  Shield,
  Banknote,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Clock,
  ArrowRight,
  ChevronRight,
  RefreshCw,
  Download,
  FileText,
  Package,
  Lock,
  Unlock,
  Eye,
  Bell,
  Activity,
  TrendingUp,
  Calendar,
  DollarSign,
  Building,
  User,
  Inbox,
  Settings,
  History,
  Play,
  Pause,
  RotateCcw,
} from 'lucide-react';

// Import components
import { VersionedFundsFlow } from '../components/funds-flow/VersionedFundsFlow';
import { GreenLightGating } from '../components/green-light/GreenLightGating';
import { ReconciliationInbox } from '../components/reconciliation/ReconciliationInbox';
import { AuditPackGenerator } from '../components/audit/AuditPackGenerator';
import { WireVerification } from '../components/wire-vault/WireVerification';

// Types
interface DealSummary {
  id: string;
  name: string;
  deal_value_cents: number;
  expected_close: string;
  status: 'setup' | 'verification' | 'approval' | 'execution' | 'reconciliation' | 'closed';
  green_light_status: 'red' | 'yellow' | 'green';
}

interface StakeholderStats {
  total: number;
  verified: number;
  pending: number;
  blocked: number;
}

interface PaymentStats {
  total_amount_cents: number;
  total_count: number;
  released_count: number;
  confirmed_count: number;
  pending_count: number;
  blocked_count: number;
}

interface ConditionStats {
  total: number;
  satisfied: number;
  pending: number;
  blocked: number;
}

// Demo data - 25 stakeholders as per spec
const DEMO_DEAL: DealSummary = {
  id: 'deal-techcorp',
  name: 'TechCorp Acquisition',
  deal_value_cents: 5000000000, // $50M
  expected_close: '2025-01-15',
  status: 'execution',
  green_light_status: 'yellow',
};

const DEMO_STAKEHOLDER_STATS: StakeholderStats = {
  total: 25,
  verified: 20,
  pending: 3,
  blocked: 2,
};

const DEMO_PAYMENT_STATS: PaymentStats = {
  total_amount_cents: 5000000000,
  total_count: 25,
  released_count: 18,
  confirmed_count: 15,
  pending_count: 5,
  blocked_count: 2,
};

const DEMO_CONDITION_STATS: ConditionStats = {
  total: 15,
  satisfied: 12,
  pending: 2,
  blocked: 1,
};

const DEMO_BLOCKERS = [
  {
    id: 'blocker-1',
    type: 'tax_form',
    stakeholder: 'John Smith',
    message: 'W-9 not submitted',
    amount_cents: 987000000,
    severity: 'critical' as const,
  },
  {
    id: 'blocker-2',
    type: 'wire_change',
    stakeholder: 'Michael Park',
    message: 'Bank changed post-verification',
    amount_cents: 1423000000,
    severity: 'critical' as const,
  },
  {
    id: 'blocker-3',
    type: 'name_mismatch',
    stakeholder: 'Patricia Taylor',
    message: 'Wire name "Pat Taylor" differs from legal name',
    amount_cents: 987000000,
    severity: 'warning' as const,
  },
];

const DEMO_ACTIVITY = [
  { id: 'act-1', action: 'Payment confirmed', entity: 'Sarah Chen', amount: '$18,470,000', time: '2 min ago', type: 'success' },
  { id: 'act-2', action: 'Wire verified', entity: 'Sequoia Capital', amount: '$52,340,000', time: '15 min ago', type: 'success' },
  { id: 'act-3', action: 'Wire change alert', entity: 'Michael Park', amount: '$14,230,000', time: '1 hour ago', type: 'warning' },
  { id: 'act-4', action: 'Tax form uploaded', entity: 'Jennifer Walsh', amount: '', time: '2 hours ago', type: 'info' },
  { id: 'act-5', action: 'Payment released', entity: 'Andreessen Horowitz', amount: '$31,250,000', time: '3 hours ago', type: 'success' },
];

const formatCurrency = (cents: number): string => {
  const dollars = cents / 100;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(dollars);
};

// Phase Progress Component
const PhaseProgress: React.FC<{ currentPhase: string }> = ({ currentPhase }) => {
  const phases = [
    { id: 'setup', label: 'Setup', icon: Settings },
    { id: 'verification', label: 'Verification', icon: Shield },
    { id: 'approval', label: 'Approval', icon: CheckCircle },
    { id: 'execution', label: 'Execution', icon: Play },
    { id: 'reconciliation', label: 'Reconciliation', icon: Inbox },
    { id: 'closed', label: 'Closed', icon: Lock },
  ];

  const currentIndex = phases.findIndex(p => p.id === currentPhase);

  return (
    <div className="flex items-center justify-between">
      {phases.map((phase, index) => {
        const Icon = phase.icon;
        const isComplete = index < currentIndex;
        const isCurrent = index === currentIndex;
        const isPending = index > currentIndex;

        return (
          <React.Fragment key={phase.id}>
            <div className="flex flex-col items-center">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center ${
                  isComplete
                    ? 'bg-green-500'
                    : isCurrent
                    ? 'bg-blue-500'
                    : 'bg-slate-700'
                }`}
              >
                {isComplete ? (
                  <CheckCircle className="w-5 h-5 text-white" />
                ) : (
                  <Icon className={`w-5 h-5 ${isCurrent ? 'text-white' : 'text-slate-400'}`} />
                )}
              </div>
              <span
                className={`text-xs mt-2 ${
                  isComplete
                    ? 'text-green-400'
                    : isCurrent
                    ? 'text-blue-400'
                    : 'text-slate-500'
                }`}
              >
                {phase.label}
              </span>
            </div>
            {index < phases.length - 1 && (
              <div
                className={`flex-1 h-0.5 mx-2 ${
                  index < currentIndex ? 'bg-green-500' : 'bg-slate-700'
                }`}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};

// Traffic Light Widget
const TrafficLightWidget: React.FC<{ status: 'red' | 'yellow' | 'green' }> = ({ status }) => {
  return (
    <div className="flex items-center gap-2">
      <motion.div
        className={`w-4 h-4 rounded-full ${
          status === 'red' ? 'bg-red-500 shadow-lg shadow-red-500/50' : 'bg-slate-600'
        }`}
        animate={status === 'red' ? { scale: [1, 1.1, 1] } : {}}
        transition={{ repeat: Infinity, duration: 1.5 }}
      />
      <motion.div
        className={`w-4 h-4 rounded-full ${
          status === 'yellow' ? 'bg-amber-500 shadow-lg shadow-amber-500/50' : 'bg-slate-600'
        }`}
        animate={status === 'yellow' ? { scale: [1, 1.1, 1] } : {}}
        transition={{ repeat: Infinity, duration: 1.5 }}
      />
      <motion.div
        className={`w-4 h-4 rounded-full ${
          status === 'green' ? 'bg-green-500 shadow-lg shadow-green-500/50' : 'bg-slate-600'
        }`}
        animate={status === 'green' ? { scale: [1, 1.1, 1] } : {}}
        transition={{ repeat: Infinity, duration: 1.5 }}
      />
    </div>
  );
};

// Stats Card Component
const StatsCard: React.FC<{
  icon: React.ElementType;
  label: string;
  value: string | number;
  subValue?: string;
  trend?: 'up' | 'down' | 'neutral';
  color: 'green' | 'amber' | 'red' | 'blue' | 'purple';
  onClick?: () => void;
}> = ({ icon: Icon, label, value, subValue, trend, color, onClick }) => {
  const colorConfig = {
    green: 'bg-green-500/10 border-green-500/30 text-green-400',
    amber: 'bg-amber-500/10 border-amber-500/30 text-amber-400',
    red: 'bg-red-500/10 border-red-500/30 text-red-400',
    blue: 'bg-blue-500/10 border-blue-500/30 text-blue-400',
    purple: 'bg-purple-500/10 border-purple-500/30 text-purple-400',
  };

  return (
    <div
      className={`${colorConfig[color]} border rounded-xl p-4 ${onClick ? 'cursor-pointer hover:bg-opacity-20 transition-colors' : ''}`}
      onClick={onClick}
    >
      <div className="flex items-start justify-between">
        <div>
          <div className="text-3xl font-bold text-white">{value}</div>
          <div className="text-sm mt-1">{label}</div>
          {subValue && <div className="text-xs text-slate-500 mt-0.5">{subValue}</div>}
        </div>
        <div className="p-2 bg-slate-800 rounded-lg">
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
};

// Blocker Card Component
const BlockerCard: React.FC<{
  blocker: typeof DEMO_BLOCKERS[0];
  onResolve: () => void;
}> = ({ blocker, onResolve }) => {
  return (
    <div
      className={`p-3 rounded-lg border ${
        blocker.severity === 'critical'
          ? 'bg-red-500/10 border-red-500/30'
          : 'bg-amber-500/10 border-amber-500/30'
      }`}
    >
      <div className="flex items-start gap-3">
        {blocker.severity === 'critical' ? (
          <XCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
        ) : (
          <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
        )}
        <div className="flex-1 min-w-0">
          <div className="text-white text-sm font-medium">{blocker.stakeholder}</div>
          <div className="text-slate-400 text-xs">{blocker.message}</div>
          {blocker.amount_cents > 0 && (
            <div className="text-slate-500 text-xs mt-0.5">
              {formatCurrency(blocker.amount_cents)} blocked
            </div>
          )}
        </div>
        <button
          onClick={onResolve}
          className="px-2 py-1 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded text-xs transition-colors"
        >
          Resolve
        </button>
      </div>
    </div>
  );
};

// Activity Item Component
const ActivityItem: React.FC<{ activity: typeof DEMO_ACTIVITY[0] }> = ({ activity }) => {
  const typeConfig = {
    success: { icon: CheckCircle, color: 'text-green-400' },
    warning: { icon: AlertTriangle, color: 'text-amber-400' },
    info: { icon: Activity, color: 'text-blue-400' },
    error: { icon: XCircle, color: 'text-red-400' },
  };

  const config = typeConfig[activity.type as keyof typeof typeConfig] || typeConfig.info;
  const Icon = config.icon;

  return (
    <div className="flex items-center gap-3 py-2">
      <Icon className={`w-4 h-4 ${config.color} flex-shrink-0`} />
      <div className="flex-1 min-w-0">
        <div className="text-slate-300 text-sm">
          <span className="font-medium">{activity.action}</span>
          {activity.entity && <span className="text-slate-400"> • {activity.entity}</span>}
        </div>
      </div>
      {activity.amount && (
        <div className="text-slate-400 text-sm font-mono">{activity.amount}</div>
      )}
      <div className="text-slate-500 text-xs">{activity.time}</div>
    </div>
  );
};

// Main Component
export const ClosingCommandCenter: React.FC = () => {
  const [deal] = useState<DealSummary>(DEMO_DEAL);
  const [stakeholderStats] = useState<StakeholderStats>(DEMO_STAKEHOLDER_STATS);
  const [paymentStats] = useState<PaymentStats>(DEMO_PAYMENT_STATS);
  const [conditionStats] = useState<ConditionStats>(DEMO_CONDITION_STATS);
  const [activeTab, setActiveTab] = useState<'overview' | 'funds-flow' | 'verification' | 'green-light' | 'reconciliation' | 'audit'>('overview');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await new Promise(resolve => setTimeout(resolve, 1000));
    setIsRefreshing(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Header */}
      <header className="border-b border-slate-700 bg-slate-900/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
                <Zap className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">{deal.name}</h1>
                <div className="flex items-center gap-3 mt-1">
                  <span className="text-slate-400">{formatCurrency(deal.deal_value_cents)}</span>
                  <span className="text-slate-600">•</span>
                  <span className="text-slate-400">Close: {new Date(deal.expected_close).toLocaleDateString()}</span>
                  <span className="text-slate-600">•</span>
                  <TrafficLightWidget status={deal.green_light_status} />
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="flex items-center gap-2 px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg hover:bg-slate-700 transition-colors text-slate-300"
              >
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                Refresh
              </button>
              {deal.green_light_status === 'green' && (
                <button className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 rounded-lg transition-colors text-white font-medium">
                  <Play className="w-4 h-4" />
                  Execute Closing
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Phase Progress */}
      <div className="max-w-7xl mx-auto px-6 py-6">
        <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
          <PhaseProgress currentPhase={deal.status} />
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex items-center gap-1 p-1 bg-slate-800 rounded-lg w-fit">
          {[
            { id: 'overview', label: 'Overview', icon: Activity },
            { id: 'funds-flow', label: 'Funds Flow', icon: Scale },
            { id: 'verification', label: 'Verification', icon: Shield },
            { id: 'green-light', label: 'Green Light', icon: CheckCircle },
            { id: 'reconciliation', label: 'Reconciliation', icon: Inbox },
            { id: 'audit', label: 'Audit Pack', icon: Package },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'bg-blue-500/20 text-blue-400'
                    : 'text-slate-400 hover:text-slate-300'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-6">
        <AnimatePresence mode="wait">
          {activeTab === 'overview' && (
            <motion.div
              key="overview"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              {/* Stats Grid */}
              <div className="grid grid-cols-5 gap-4">
                <StatsCard
                  icon={Users}
                  label="Stakeholders"
                  value={`${stakeholderStats.verified}/${stakeholderStats.total}`}
                  subValue={`${stakeholderStats.blocked} blocked`}
                  color={stakeholderStats.blocked > 0 ? 'amber' : 'green'}
                  onClick={() => setActiveTab('verification')}
                />
                <StatsCard
                  icon={Scale}
                  label="Funds Flow"
                  value="Balanced"
                  subValue={formatCurrency(deal.deal_value_cents)}
                  color="green"
                  onClick={() => setActiveTab('funds-flow')}
                />
                <StatsCard
                  icon={Banknote}
                  label="Payments"
                  value={`${paymentStats.confirmed_count}/${paymentStats.total_count}`}
                  subValue={`${paymentStats.blocked_count} blocked`}
                  color={paymentStats.blocked_count > 0 ? 'amber' : 'green'}
                  onClick={() => setActiveTab('reconciliation')}
                />
                <StatsCard
                  icon={Shield}
                  label="Conditions"
                  value={`${conditionStats.satisfied}/${conditionStats.total}`}
                  subValue={`${conditionStats.blocked} blocked`}
                  color={conditionStats.blocked > 0 ? 'red' : 'green'}
                />
                <StatsCard
                  icon={CheckCircle}
                  label="Green Light"
                  value={deal.green_light_status.toUpperCase()}
                  subValue="Click to view details"
                  color={deal.green_light_status === 'green' ? 'green' : deal.green_light_status === 'yellow' ? 'amber' : 'red'}
                  onClick={() => setActiveTab('green-light')}
                />
              </div>

              {/* Two Column Layout */}
              <div className="grid grid-cols-3 gap-6">
                {/* Blockers */}
                <div className="col-span-2 bg-slate-800/50 border border-slate-700 rounded-xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                      <AlertTriangle className="w-5 h-5 text-amber-400" />
                      Active Blockers ({DEMO_BLOCKERS.length})
                    </h3>
                    <button className="text-blue-400 hover:text-blue-300 text-sm">
                      View All
                    </button>
                  </div>
                  <div className="space-y-3">
                    {DEMO_BLOCKERS.map((blocker) => (
                      <BlockerCard
                        key={blocker.id}
                        blocker={blocker}
                        onResolve={() => console.log('Resolve', blocker.id)}
                      />
                    ))}
                  </div>
                </div>

                {/* Activity Feed */}
                <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                      <Activity className="w-5 h-5 text-blue-400" />
                      Recent Activity
                    </h3>
                    <button className="text-blue-400 hover:text-blue-300 text-sm">
                      View All
                    </button>
                  </div>
                  <div className="divide-y divide-slate-700">
                    {DEMO_ACTIVITY.map((activity) => (
                      <ActivityItem key={activity.id} activity={activity} />
                    ))}
                  </div>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Quick Actions</h3>
                <div className="grid grid-cols-4 gap-4">
                  <button
                    onClick={() => setActiveTab('funds-flow')}
                    className="flex items-center gap-3 p-4 bg-slate-700/50 hover:bg-slate-700 rounded-lg transition-colors"
                  >
                    <Scale className="w-6 h-6 text-blue-400" />
                    <div className="text-left">
                      <div className="text-white font-medium">Review Funds Flow</div>
                      <div className="text-slate-400 text-sm">Sources & Uses</div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-slate-400 ml-auto" />
                  </button>
                  <button
                    onClick={() => setActiveTab('verification')}
                    className="flex items-center gap-3 p-4 bg-slate-700/50 hover:bg-slate-700 rounded-lg transition-colors"
                  >
                    <Shield className="w-6 h-6 text-green-400" />
                    <div className="text-left">
                      <div className="text-white font-medium">Wire Verification</div>
                      <div className="text-slate-400 text-sm">3 pending review</div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-slate-400 ml-auto" />
                  </button>
                  <button
                    onClick={() => setActiveTab('reconciliation')}
                    className="flex items-center gap-3 p-4 bg-slate-700/50 hover:bg-slate-700 rounded-lg transition-colors"
                  >
                    <Inbox className="w-6 h-6 text-amber-400" />
                    <div className="text-left">
                      <div className="text-white font-medium">Reconciliation</div>
                      <div className="text-slate-400 text-sm">2 exceptions</div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-slate-400 ml-auto" />
                  </button>
                  <button
                    onClick={() => setActiveTab('audit')}
                    className="flex items-center gap-3 p-4 bg-slate-700/50 hover:bg-slate-700 rounded-lg transition-colors"
                  >
                    <Package className="w-6 h-6 text-purple-400" />
                    <div className="text-left">
                      <div className="text-white font-medium">Generate Audit Pack</div>
                      <div className="text-slate-400 text-sm">Full documentation</div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-slate-400 ml-auto" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'funds-flow' && (
            <motion.div
              key="funds-flow"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <VersionedFundsFlow dealId={deal.id} />
            </motion.div>
          )}

          {activeTab === 'verification' && (
            <motion.div
              key="verification"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <WireVerification dealId={deal.id} />
            </motion.div>
          )}

          {activeTab === 'green-light' && (
            <motion.div
              key="green-light"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <GreenLightGating dealId={deal.id} />
            </motion.div>
          )}

          {activeTab === 'reconciliation' && (
            <motion.div
              key="reconciliation"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <ReconciliationInbox dealId={deal.id} />
            </motion.div>
          )}

          {activeTab === 'audit' && (
            <motion.div
              key="audit"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <AuditPackGenerator dealId={deal.id} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
};

export default ClosingCommandCenter;
