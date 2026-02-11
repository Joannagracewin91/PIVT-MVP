import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Circle,
  CheckCircle,
  AlertTriangle,
  XCircle,
  ChevronDown,
  ChevronRight,
  RefreshCw,
  Clock,
  FileText,
  Users,
  DollarSign,
  Scale,
  Shield,
  Zap,
  ArrowRight,
  ExternalLink,
  Lock,
  Unlock,
} from 'lucide-react';

// Types
interface Blocker {
  code: string;
  message: string;
  resolution: string;
  count?: number;
  items?: Array<{ id: string; name: string }>;
  mismatches?: any[];
}

interface GreenLightStatus {
  status: 'red' | 'yellow' | 'green';
  computed_at: string;
  blockers: {
    critical: Blocker[];
    warning: Blocker[];
    info: Blocker[];
  };
  summary: {
    funds_flow_balanced: boolean;
    spa_reconciled: boolean;
    conditions_satisfied: number;
    conditions_total: number;
    stakeholders_verified: number;
    stakeholders_total: number;
    wire_verified: number;
    wire_total: number;
    approvals_complete: boolean;
  };
}

// Demo data
const DEMO_GREEN_LIGHT: GreenLightStatus = {
  status: 'yellow',
  computed_at: new Date().toISOString(),
  blockers: {
    critical: [
      {
        code: 'TAX_FORMS_MISSING',
        message: '3 stakeholders, $3,111,000 blocked',
        resolution: 'Collect and verify tax forms',
        count: 3,
        items: [
          { id: 's-14', name: 'John Smith' },
          { id: 's-15', name: 'Robert Johnson' },
          { id: 's-16', name: 'Lisa Wang' },
        ],
      },
      {
        code: 'WIRE_MISSING',
        message: '2 stakeholders, $1,419,000 blocked',
        resolution: 'Collect and verify wire instructions',
        count: 2,
        items: [
          { id: 's-17', name: 'William Davis' },
          { id: 's-18', name: 'Susan Miller' },
        ],
      },
    ],
    warning: [
      {
        code: 'NAME_MISMATCH',
        message: 'Patricia Taylor: Wire name "Pat Taylor" differs from legal name',
        resolution: 'Verify name or request correction',
      },
      {
        code: 'KYC_INCOMPLETE',
        message: 'TechVentures Holdings LLC: KYC pending',
        resolution: 'Complete entity KYC verification',
      },
    ],
    info: [
      {
        code: 'INTERNATIONAL_WITHHOLDING',
        message: 'Yuki Tanaka: 30% NRA withholding will be applied',
        resolution: 'Confirm withholding rate with tax counsel',
      },
    ],
  },
  summary: {
    funds_flow_balanced: true,
    spa_reconciled: true,
    conditions_satisfied: 12,
    conditions_total: 15,
    stakeholders_verified: 13,
    stakeholders_total: 25,
    wire_verified: 20,
    wire_total: 25,
    approvals_complete: false,
  },
};

const formatCurrency = (cents: number): string => {
  const dollars = cents / 100;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(dollars);
};

// Traffic Light Component
const TrafficLight: React.FC<{ status: 'red' | 'yellow' | 'green' }> = ({ status }) => {
  return (
    <div className="flex flex-col items-center gap-2 p-4 bg-slate-900 rounded-xl border border-slate-700">
      <motion.div
        className={`w-16 h-16 rounded-full ${
          status === 'red' ? 'bg-red-500 shadow-lg shadow-red-500/50' : 'bg-slate-700'
        }`}
        animate={status === 'red' ? { scale: [1, 1.05, 1] } : {}}
        transition={{ repeat: Infinity, duration: 2 }}
      />
      <motion.div
        className={`w-16 h-16 rounded-full ${
          status === 'yellow' ? 'bg-amber-500 shadow-lg shadow-amber-500/50' : 'bg-slate-700'
        }`}
        animate={status === 'yellow' ? { scale: [1, 1.05, 1] } : {}}
        transition={{ repeat: Infinity, duration: 2 }}
      />
      <motion.div
        className={`w-16 h-16 rounded-full ${
          status === 'green' ? 'bg-green-500 shadow-lg shadow-green-500/50' : 'bg-slate-700'
        }`}
        animate={status === 'green' ? { scale: [1, 1.05, 1] } : {}}
        transition={{ repeat: Infinity, duration: 2 }}
      />
    </div>
  );
};

// Status Badge Component
const StatusBadge: React.FC<{ status: 'red' | 'yellow' | 'green' }> = ({ status }) => {
  const config = {
    red: {
      bg: 'bg-red-500/20',
      text: 'text-red-400',
      border: 'border-red-500/30',
      label: 'CANNOT PROCEED',
      icon: XCircle,
    },
    yellow: {
      bg: 'bg-amber-500/20',
      text: 'text-amber-400',
      border: 'border-amber-500/30',
      label: 'WARNINGS PRESENT',
      icon: AlertTriangle,
    },
    green: {
      bg: 'bg-green-500/20',
      text: 'text-green-400',
      border: 'border-green-500/30',
      label: 'READY TO EXECUTE',
      icon: CheckCircle,
    },
  };

  const { bg, text, border, label, icon: Icon } = config[status];

  return (
    <div className={`flex items-center gap-2 px-4 py-2 ${bg} ${text} border ${border} rounded-lg`}>
      <Icon className="w-5 h-5" />
      <span className="font-semibold">{label}</span>
    </div>
  );
};

// Blocker Card Component
const BlockerCard: React.FC<{
  blocker: Blocker;
  severity: 'critical' | 'warning' | 'info';
  onResolve?: () => void;
}> = ({ blocker, severity, onResolve }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const severityConfig = {
    critical: {
      bg: 'bg-red-500/10',
      border: 'border-red-500/30',
      icon: XCircle,
      iconColor: 'text-red-400',
      badge: 'bg-red-500/20 text-red-400',
    },
    warning: {
      bg: 'bg-amber-500/10',
      border: 'border-amber-500/30',
      icon: AlertTriangle,
      iconColor: 'text-amber-400',
      badge: 'bg-amber-500/20 text-amber-400',
    },
    info: {
      bg: 'bg-blue-500/10',
      border: 'border-blue-500/30',
      icon: Circle,
      iconColor: 'text-blue-400',
      badge: 'bg-blue-500/20 text-blue-400',
    },
  };

  const config = severityConfig[severity];
  const Icon = config.icon;

  return (
    <motion.div
      layout
      className={`${config.bg} border ${config.border} rounded-lg overflow-hidden`}
    >
      <div
        className="flex items-start gap-3 p-4 cursor-pointer"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <Icon className={`w-5 h-5 ${config.iconColor} flex-shrink-0 mt-0.5`} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className={`px-2 py-0.5 ${config.badge} rounded text-xs font-medium`}>
              {blocker.code.replace(/_/g, ' ')}
            </span>
            {blocker.count && (
              <span className="text-slate-400 text-sm">({blocker.count} items)</span>
            )}
          </div>
          <p className="text-white">{blocker.message}</p>
          <p className="text-slate-400 text-sm mt-1">
            <span className="text-slate-500">Resolution:</span> {blocker.resolution}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onResolve?.();
            }}
            className="px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg text-sm transition-colors"
          >
            Resolve
          </button>
          {blocker.items && blocker.items.length > 0 && (
            isExpanded ? (
              <ChevronDown className="w-5 h-5 text-slate-400" />
            ) : (
              <ChevronRight className="w-5 h-5 text-slate-400" />
            )
          )}
        </div>
      </div>

      <AnimatePresence>
        {isExpanded && blocker.items && blocker.items.length > 0 && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="border-t border-slate-700"
          >
            <div className="p-4 space-y-2">
              {blocker.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-2 bg-slate-800/50 rounded-lg"
                >
                  <span className="text-slate-300">{item.name}</span>
                  <button className="flex items-center gap-1 text-blue-400 hover:text-blue-300 text-sm">
                    View <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

// Summary Card Component
const SummaryCard: React.FC<{
  icon: React.ElementType;
  label: string;
  value: string;
  status: 'good' | 'warning' | 'bad';
  detail?: string;
}> = ({ icon: Icon, label, value, status, detail }) => {
  const statusConfig = {
    good: { bg: 'bg-green-500/10', border: 'border-green-500/30', icon: 'text-green-400' },
    warning: { bg: 'bg-amber-500/10', border: 'border-amber-500/30', icon: 'text-amber-400' },
    bad: { bg: 'bg-red-500/10', border: 'border-red-500/30', icon: 'text-red-400' },
  };

  const config = statusConfig[status];

  return (
    <div className={`${config.bg} border ${config.border} rounded-lg p-4`}>
      <div className="flex items-center gap-3">
        <div className={`p-2 bg-slate-800 rounded-lg ${config.icon}`}>
          <Icon className="w-5 h-5" />
        </div>
        <div className="flex-1">
          <div className="text-slate-400 text-sm">{label}</div>
          <div className="text-white font-semibold">{value}</div>
          {detail && <div className="text-slate-500 text-xs mt-0.5">{detail}</div>}
        </div>
        {status === 'good' && <CheckCircle className="w-5 h-5 text-green-400" />}
        {status === 'warning' && <AlertTriangle className="w-5 h-5 text-amber-400" />}
        {status === 'bad' && <XCircle className="w-5 h-5 text-red-400" />}
      </div>
    </div>
  );
};

// Main Component
export const GreenLightGating: React.FC<{ dealId: string }> = ({ dealId }) => {
  const [greenLight, setGreenLight] = useState<GreenLightStatus>(DEMO_GREEN_LIGHT);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    setGreenLight({
      ...greenLight,
      computed_at: new Date().toISOString(),
    });
    setIsRefreshing(false);
  };

  const totalBlockers = 
    greenLight.blockers.critical.length + 
    greenLight.blockers.warning.length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Green Light Status</h2>
          <p className="text-slate-400 mt-1">
            Deal readiness check • Last computed: {new Date(greenLight.computed_at).toLocaleString()}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="flex items-center gap-2 px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg hover:bg-slate-700 transition-colors text-slate-300 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          {greenLight.status === 'green' && (
            <button className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 rounded-lg transition-colors text-white font-medium">
              <Zap className="w-4 h-4" />
              Execute Closing
            </button>
          )}
          {greenLight.status === 'yellow' && (
            <button className="flex items-center gap-2 px-4 py-2 bg-amber-600 hover:bg-amber-700 rounded-lg transition-colors text-white font-medium">
              <Unlock className="w-4 h-4" />
              Override & Proceed
            </button>
          )}
        </div>
      </div>

      {/* Main Status Display */}
      <div className="grid grid-cols-[auto_1fr] gap-6">
        {/* Traffic Light */}
        <TrafficLight status={greenLight.status} />

        {/* Status Details */}
        <div className="space-y-4">
          <StatusBadge status={greenLight.status} />
          
          <div className="p-4 bg-slate-800/50 border border-slate-700 rounded-lg">
            <div className="text-slate-400 text-sm mb-2">Status Explanation</div>
            {greenLight.status === 'red' && (
              <p className="text-white">
                <span className="text-red-400 font-semibold">{greenLight.blockers.critical.length} critical blockers</span> must be resolved before the deal can proceed. 
                These are hard requirements that cannot be overridden.
              </p>
            )}
            {greenLight.status === 'yellow' && (
              <p className="text-white">
                All critical requirements are met, but there are <span className="text-amber-400 font-semibold">{greenLight.blockers.warning.length} warnings</span> that 
                should be reviewed. You can proceed with an override if authorized.
              </p>
            )}
            {greenLight.status === 'green' && (
              <p className="text-white">
                <span className="text-green-400 font-semibold">All requirements satisfied.</span> The deal is ready for execution. 
                Click "Execute Closing" to proceed.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Summary Grid */}
      <div className="grid grid-cols-4 gap-4">
        <SummaryCard
          icon={Scale}
          label="Funds Flow"
          value={greenLight.summary.funds_flow_balanced ? 'Balanced' : 'Unbalanced'}
          status={greenLight.summary.funds_flow_balanced ? 'good' : 'bad'}
          detail="Sources = Uses"
        />
        <SummaryCard
          icon={FileText}
          label="SPA Reconciliation"
          value={greenLight.summary.spa_reconciled ? 'Reconciled' : 'Mismatched'}
          status={greenLight.summary.spa_reconciled ? 'good' : 'bad'}
          detail="vs. Purchase Agreement"
        />
        <SummaryCard
          icon={Shield}
          label="Closing Conditions"
          value={`${greenLight.summary.conditions_satisfied}/${greenLight.summary.conditions_total}`}
          status={
            greenLight.summary.conditions_satisfied === greenLight.summary.conditions_total
              ? 'good'
              : greenLight.summary.conditions_satisfied >= greenLight.summary.conditions_total * 0.8
              ? 'warning'
              : 'bad'
          }
          detail={`${greenLight.summary.conditions_total - greenLight.summary.conditions_satisfied} pending`}
        />
        <SummaryCard
          icon={Users}
          label="Stakeholder Verification"
          value={`${greenLight.summary.stakeholders_verified}/${greenLight.summary.stakeholders_total}`}
          status={
            greenLight.summary.stakeholders_verified === greenLight.summary.stakeholders_total
              ? 'good'
              : greenLight.summary.stakeholders_verified >= greenLight.summary.stakeholders_total * 0.8
              ? 'warning'
              : 'bad'
          }
          detail={`${greenLight.summary.stakeholders_total - greenLight.summary.stakeholders_verified} incomplete`}
        />
      </div>

      {/* Blockers */}
      {totalBlockers > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-white">
            Blockers ({totalBlockers})
          </h3>

          {/* Critical Blockers */}
          {greenLight.blockers.critical.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-red-400">
                <XCircle className="w-4 h-4" />
                <span className="font-medium">Critical ({greenLight.blockers.critical.length})</span>
              </div>
              {greenLight.blockers.critical.map((blocker, index) => (
                <BlockerCard key={index} blocker={blocker} severity="critical" />
              ))}
            </div>
          )}

          {/* Warning Blockers */}
          {greenLight.blockers.warning.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-amber-400">
                <AlertTriangle className="w-4 h-4" />
                <span className="font-medium">Warnings ({greenLight.blockers.warning.length})</span>
              </div>
              {greenLight.blockers.warning.map((blocker, index) => (
                <BlockerCard key={index} blocker={blocker} severity="warning" />
              ))}
            </div>
          )}

          {/* Info Blockers */}
          {greenLight.blockers.info.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-blue-400">
                <Circle className="w-4 h-4" />
                <span className="font-medium">Information ({greenLight.blockers.info.length})</span>
              </div>
              {greenLight.blockers.info.map((blocker, index) => (
                <BlockerCard key={index} blocker={blocker} severity="info" />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Green Light - Ready State */}
      {greenLight.status === 'green' && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-6 bg-gradient-to-r from-green-500/20 to-emerald-500/20 border border-green-500/30 rounded-xl"
        >
          <div className="flex items-center gap-4">
            <div className="p-4 bg-green-500/20 rounded-full">
              <CheckCircle className="w-8 h-8 text-green-400" />
            </div>
            <div className="flex-1">
              <h3 className="text-xl font-bold text-green-400">Ready to Execute</h3>
              <p className="text-slate-300 mt-1">
                All requirements have been satisfied. The deal is ready for closing execution.
              </p>
            </div>
            <button className="flex items-center gap-2 px-6 py-3 bg-green-600 hover:bg-green-700 rounded-lg transition-colors text-white font-semibold">
              <Zap className="w-5 h-5" />
              Execute Closing
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default GreenLightGating;
