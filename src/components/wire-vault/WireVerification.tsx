import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Shield,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
  Eye,
  EyeOff,
  Lock,
  History,
  User,
  Building,
  Phone,
  Mail,
  FileText,
  ChevronDown,
  ChevronRight,
  Check,
  X,
  RefreshCw,
  AlertCircle,
  Bell,
  ExternalLink,
  Copy,
  Banknote,
  ArrowRight,
  Calendar,
} from 'lucide-react';

// Types
interface WireInstruction {
  id: string;
  stakeholder_id: string;
  stakeholder_name: string;
  stakeholder_type: 'individual' | 'entity';
  bank_name: string;
  routing_number_masked: string;
  account_number_masked: string;
  account_holder_name: string;
  amount_cents: number;
  status: 'pending' | 'verified' | 'rejected';
  submitted_at: string;
  verified_at?: string;
  verified_by?: string;
  version_number: number;
  has_alerts: boolean;
  alert_count?: number;
}

interface WireChangeAlert {
  id: string;
  wire_instruction_id: string;
  stakeholder_name: string;
  alert_type: 'new_submission' | 'bank_changed' | 'account_changed' | 'post_verification_change' | 'name_mismatch' | 'rapid_change';
  severity: 'info' | 'warning' | 'critical';
  message: string;
  risk_score: number;
  risk_factors: string[];
  status: 'open' | 'acknowledged' | 'resolved';
  created_at: string;
}

interface WireVersion {
  version_number: number;
  bank_name: string;
  routing_masked: string;
  account_masked: string;
  change_type: string;
  changed_by: string;
  changed_at: string;
  verification_status: string;
}

// Demo data
const DEMO_WIRES: WireInstruction[] = [
  {
    id: 'wire-1',
    stakeholder_id: 'stk-1',
    stakeholder_name: 'Sarah Chen',
    stakeholder_type: 'individual',
    bank_name: 'JPMorgan Chase',
    routing_number_masked: '•••••4521',
    account_number_masked: '••••••••7890',
    account_holder_name: 'Sarah Chen',
    amount_cents: 1847000000,
    status: 'verified',
    submitted_at: '2025-01-08T10:30:00Z',
    verified_at: '2025-01-08T14:45:00Z',
    verified_by: 'john.smith@apexgrowth.com',
    version_number: 1,
    has_alerts: false,
  },
  {
    id: 'wire-2',
    stakeholder_id: 'stk-2',
    stakeholder_name: 'Michael Park',
    stakeholder_type: 'individual',
    bank_name: 'Bank of America',
    routing_number_masked: '•••••8834',
    account_number_masked: '••••••••4567',
    account_holder_name: 'M. Park',
    amount_cents: 1423000000,
    status: 'pending',
    submitted_at: '2025-01-09T09:15:00Z',
    version_number: 2,
    has_alerts: true,
    alert_count: 2,
  },
  {
    id: 'wire-3',
    stakeholder_id: 'stk-3',
    stakeholder_name: 'Sequoia Capital Fund XV',
    stakeholder_type: 'entity',
    bank_name: 'Goldman Sachs',
    routing_number_masked: '•••••2211',
    account_number_masked: '••••••••8901',
    account_holder_name: 'Sequoia Capital Fund XV LP',
    amount_cents: 5234000000,
    status: 'verified',
    submitted_at: '2025-01-07T11:00:00Z',
    verified_at: '2025-01-07T15:30:00Z',
    verified_by: 'jane.doe@apexgrowth.com',
    version_number: 1,
    has_alerts: false,
  },
  {
    id: 'wire-4',
    stakeholder_id: 'stk-4',
    stakeholder_name: 'Patricia Taylor',
    stakeholder_type: 'individual',
    bank_name: 'Wells Fargo',
    routing_number_masked: '•••••5566',
    account_number_masked: '••••••••2345',
    account_holder_name: 'Pat Taylor',
    amount_cents: 987000000,
    status: 'pending',
    submitted_at: '2025-01-09T14:20:00Z',
    version_number: 1,
    has_alerts: true,
    alert_count: 1,
  },
];

const DEMO_ALERTS: WireChangeAlert[] = [
  {
    id: 'alert-1',
    wire_instruction_id: 'wire-2',
    stakeholder_name: 'Michael Park',
    alert_type: 'bank_changed',
    severity: 'critical',
    message: 'Bank changed from "Chase" to "Bank of America" after initial verification',
    risk_score: 85,
    risk_factors: ['Post-verification change', 'Different bank', 'Large payout amount'],
    status: 'open',
    created_at: '2025-01-09T09:15:00Z',
  },
  {
    id: 'alert-2',
    wire_instruction_id: 'wire-2',
    stakeholder_name: 'Michael Park',
    alert_type: 'name_mismatch',
    severity: 'warning',
    message: 'Account holder name "M. Park" differs from legal name "Michael Park"',
    risk_score: 45,
    risk_factors: ['Name abbreviation', 'Common pattern'],
    status: 'open',
    created_at: '2025-01-09T09:15:00Z',
  },
  {
    id: 'alert-3',
    wire_instruction_id: 'wire-4',
    stakeholder_name: 'Patricia Taylor',
    alert_type: 'name_mismatch',
    severity: 'warning',
    message: 'Account holder name "Pat Taylor" differs from legal name "Patricia Taylor"',
    risk_score: 35,
    risk_factors: ['Nickname used', 'Common pattern'],
    status: 'open',
    created_at: '2025-01-09T14:20:00Z',
  },
];

const DEMO_VERSIONS: WireVersion[] = [
  {
    version_number: 2,
    bank_name: 'Bank of America',
    routing_masked: '•••••8834',
    account_masked: '••••••••4567',
    change_type: 'bank_changed',
    changed_by: 'Michael Park (Portal)',
    changed_at: '2025-01-09T09:15:00Z',
    verification_status: 'pending',
  },
  {
    version_number: 1,
    bank_name: 'Chase',
    routing_masked: '•••••1234',
    account_masked: '••••••••9876',
    change_type: 'created',
    changed_by: 'Michael Park (Portal)',
    changed_at: '2025-01-05T10:30:00Z',
    verification_status: 'verified',
  },
];

const formatCurrency = (cents: number): string => {
  const dollars = cents / 100;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(dollars);
};

// Alert Card Component
const AlertCard: React.FC<{
  alert: WireChangeAlert;
  onAcknowledge: () => void;
  onResolve: () => void;
}> = ({ alert, onAcknowledge, onResolve }) => {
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
      icon: AlertCircle,
      iconColor: 'text-blue-400',
      badge: 'bg-blue-500/20 text-blue-400',
    },
  };

  const config = severityConfig[alert.severity];
  const Icon = config.icon;

  return (
    <div className={`${config.bg} border ${config.border} rounded-lg p-4`}>
      <div className="flex items-start gap-3">
        <Icon className={`w-5 h-5 ${config.iconColor} flex-shrink-0 mt-0.5`} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className={`px-2 py-0.5 ${config.badge} rounded text-xs font-medium`}>
              {alert.alert_type.replace(/_/g, ' ').toUpperCase()}
            </span>
            <span className="text-slate-400 text-sm">{alert.stakeholder_name}</span>
          </div>
          <p className="text-white">{alert.message}</p>
          
          <div className="flex items-center gap-4 mt-2">
            <div className="flex items-center gap-1 text-sm">
              <span className="text-slate-500">Risk Score:</span>
              <span className={`font-medium ${
                alert.risk_score >= 70 ? 'text-red-400' :
                alert.risk_score >= 40 ? 'text-amber-400' :
                'text-green-400'
              }`}>
                {alert.risk_score}/100
              </span>
            </div>
            <div className="text-slate-500 text-sm">
              {new Date(alert.created_at).toLocaleString()}
            </div>
          </div>

          {alert.risk_factors.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {alert.risk_factors.map((factor, index) => (
                <span key={index} className="px-2 py-0.5 bg-slate-700 text-slate-400 rounded text-xs">
                  {factor}
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          {alert.status === 'open' && (
            <>
              <button
                onClick={onAcknowledge}
                className="px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg text-sm transition-colors"
              >
                Acknowledge
              </button>
              <button
                onClick={onResolve}
                className="px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm transition-colors"
              >
                Resolve
              </button>
            </>
          )}
          {alert.status === 'acknowledged' && (
            <span className="px-2 py-1 bg-amber-500/20 text-amber-400 rounded text-xs">
              Acknowledged
            </span>
          )}
          {alert.status === 'resolved' && (
            <span className="px-2 py-1 bg-green-500/20 text-green-400 rounded text-xs">
              Resolved
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

// Wire Card Component
const WireCard: React.FC<{
  wire: WireInstruction;
  onVerify: () => void;
  onReject: () => void;
  onViewHistory: () => void;
}> = ({ wire, onVerify, onReject, onViewHistory }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [showFullDetails, setShowFullDetails] = useState(false);

  return (
    <div className="bg-slate-800/50 border border-slate-700 rounded-lg overflow-hidden">
      <div
        className="p-4 cursor-pointer hover:bg-slate-700/30 transition-colors"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-4">
          <div className={`p-2 rounded-lg ${
            wire.stakeholder_type === 'individual' ? 'bg-blue-500/20' : 'bg-purple-500/20'
          }`}>
            {wire.stakeholder_type === 'individual' ? (
              <User className={`w-5 h-5 ${wire.stakeholder_type === 'individual' ? 'text-blue-400' : 'text-purple-400'}`} />
            ) : (
              <Building className="w-5 h-5 text-purple-400" />
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-white font-medium">{wire.stakeholder_name}</span>
              {wire.has_alerts && (
                <span className="flex items-center gap-1 px-2 py-0.5 bg-red-500/20 text-red-400 rounded text-xs">
                  <Bell className="w-3 h-3" />
                  {wire.alert_count} Alert{wire.alert_count !== 1 ? 's' : ''}
                </span>
              )}
              {wire.version_number > 1 && (
                <span className="px-2 py-0.5 bg-amber-500/20 text-amber-400 rounded text-xs">
                  v{wire.version_number}
                </span>
              )}
            </div>
            <div className="text-slate-400 text-sm">
              {wire.bank_name} • {wire.account_number_masked}
            </div>
          </div>

          <div className="text-right">
            <div className="text-white font-mono font-medium">{formatCurrency(wire.amount_cents)}</div>
            <div className="text-slate-500 text-xs">
              {new Date(wire.submitted_at).toLocaleDateString()}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {wire.status === 'verified' && (
              <span className="flex items-center gap-1 px-2 py-1 bg-green-500/20 text-green-400 rounded text-xs">
                <CheckCircle className="w-3 h-3" />
                Verified
              </span>
            )}
            {wire.status === 'pending' && (
              <span className="flex items-center gap-1 px-2 py-1 bg-amber-500/20 text-amber-400 rounded text-xs">
                <Clock className="w-3 h-3" />
                Pending
              </span>
            )}
            {wire.status === 'rejected' && (
              <span className="flex items-center gap-1 px-2 py-1 bg-red-500/20 text-red-400 rounded text-xs">
                <XCircle className="w-3 h-3" />
                Rejected
              </span>
            )}
            {isExpanded ? (
              <ChevronDown className="w-5 h-5 text-slate-400" />
            ) : (
              <ChevronRight className="w-5 h-5 text-slate-400" />
            )}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="border-t border-slate-700"
          >
            <div className="p-4 space-y-4">
              {/* Wire Details */}
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <div className="text-slate-500 text-sm mb-1">Bank Name</div>
                  <div className="text-white">{wire.bank_name}</div>
                </div>
                <div>
                  <div className="text-slate-500 text-sm mb-1">Routing Number</div>
                  <div className="text-white font-mono">{wire.routing_number_masked}</div>
                </div>
                <div>
                  <div className="text-slate-500 text-sm mb-1">Account Number</div>
                  <div className="flex items-center gap-2">
                    <span className="text-white font-mono">{wire.account_number_masked}</span>
                    <button
                      onClick={() => setShowFullDetails(!showFullDetails)}
                      className="p-1 hover:bg-slate-700 rounded transition-colors"
                    >
                      {showFullDetails ? (
                        <EyeOff className="w-4 h-4 text-slate-400" />
                      ) : (
                        <Eye className="w-4 h-4 text-slate-400" />
                      )}
                    </button>
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 text-sm mb-1">Account Holder</div>
                  <div className="text-white">{wire.account_holder_name}</div>
                </div>
                <div>
                  <div className="text-slate-500 text-sm mb-1">Submitted</div>
                  <div className="text-white">{new Date(wire.submitted_at).toLocaleString()}</div>
                </div>
                {wire.verified_at && (
                  <div>
                    <div className="text-slate-500 text-sm mb-1">Verified By</div>
                    <div className="text-white">{wire.verified_by}</div>
                  </div>
                )}
              </div>

              {/* Name Mismatch Warning */}
              {wire.account_holder_name !== wire.stakeholder_name && (
                <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-amber-400 text-sm font-medium">Name Mismatch</p>
                      <p className="text-slate-400 text-sm">
                        Account holder "{wire.account_holder_name}" differs from legal name "{wire.stakeholder_name}"
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex items-center gap-3 pt-2 border-t border-slate-700">
                <button
                  onClick={onViewHistory}
                  className="flex items-center gap-2 px-3 py-2 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg text-sm transition-colors"
                >
                  <History className="w-4 h-4" />
                  View History
                </button>
                {wire.status === 'pending' && (
                  <>
                    <button
                      onClick={onVerify}
                      className="flex items-center gap-2 px-3 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm transition-colors"
                    >
                      <Check className="w-4 h-4" />
                      Verify
                    </button>
                    <button
                      onClick={onReject}
                      className="flex items-center gap-2 px-3 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm transition-colors"
                    >
                      <X className="w-4 h-4" />
                      Reject
                    </button>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// Version History Modal
const VersionHistoryModal: React.FC<{
  versions: WireVersion[];
  onClose: () => void;
}> = ({ versions, onClose }) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-slate-800 border border-slate-700 rounded-xl p-6 max-w-2xl w-full mx-4 max-h-[80vh] overflow-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
            <History className="w-5 h-5 text-blue-400" />
            Wire Instruction History
          </h3>
          <button
            onClick={onClose}
            className="p-1 hover:bg-slate-700 rounded transition-colors"
          >
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>

        <div className="space-y-4">
          {versions.map((version, index) => (
            <div
              key={version.version_number}
              className={`p-4 rounded-lg border ${
                index === 0
                  ? 'bg-blue-500/10 border-blue-500/30'
                  : 'bg-slate-700/50 border-slate-600'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 bg-slate-600 text-slate-300 rounded text-xs font-medium">
                    v{version.version_number}
                  </span>
                  <span className="text-slate-400 text-sm">
                    {version.change_type.replace(/_/g, ' ')}
                  </span>
                </div>
                <span className={`px-2 py-0.5 rounded text-xs ${
                  version.verification_status === 'verified'
                    ? 'bg-green-500/20 text-green-400'
                    : 'bg-amber-500/20 text-amber-400'
                }`}>
                  {version.verification_status}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <div className="text-slate-500 mb-1">Bank</div>
                  <div className="text-white">{version.bank_name}</div>
                </div>
                <div>
                  <div className="text-slate-500 mb-1">Routing</div>
                  <div className="text-white font-mono">{version.routing_masked}</div>
                </div>
                <div>
                  <div className="text-slate-500 mb-1">Account</div>
                  <div className="text-white font-mono">{version.account_masked}</div>
                </div>
              </div>

              <div className="flex items-center gap-4 mt-3 pt-3 border-t border-slate-600 text-xs text-slate-400">
                <span>{version.changed_by}</span>
                <span>{new Date(version.changed_at).toLocaleString()}</span>
              </div>
            </div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
};

// Main Component
export const WireVerification: React.FC<{ dealId: string }> = ({ dealId }) => {
  const [wires] = useState<WireInstruction[]>(DEMO_WIRES);
  const [alerts] = useState<WireChangeAlert[]>(DEMO_ALERTS);
  const [activeTab, setActiveTab] = useState<'pending' | 'alerts' | 'verified'>('alerts');
  const [showHistoryModal, setShowHistoryModal] = useState(false);

  const pendingCount = wires.filter(w => w.status === 'pending').length;
  const alertCount = alerts.filter(a => a.status === 'open').length;
  const verifiedCount = wires.filter(w => w.status === 'verified').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Shield className="w-6 h-6 text-blue-400" />
            Wire Verification
          </h2>
          <p className="text-slate-400 mt-1">Four-eyes control for wire instruction changes</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg hover:bg-slate-700 transition-colors text-slate-300">
            <History className="w-4 h-4" />
            Access Log
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-4">
          <div className="flex items-center gap-3">
            <Clock className="w-5 h-5 text-amber-400" />
            <div>
              <div className="text-2xl font-bold text-white">{pendingCount}</div>
              <div className="text-amber-400 text-sm">Pending Review</div>
            </div>
          </div>
        </div>
        <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4">
          <div className="flex items-center gap-3">
            <Bell className="w-5 h-5 text-red-400" />
            <div>
              <div className="text-2xl font-bold text-white">{alertCount}</div>
              <div className="text-red-400 text-sm">Open Alerts</div>
            </div>
          </div>
        </div>
        <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4">
          <div className="flex items-center gap-3">
            <CheckCircle className="w-5 h-5 text-green-400" />
            <div>
              <div className="text-2xl font-bold text-white">{verifiedCount}</div>
              <div className="text-green-400 text-sm">Verified</div>
            </div>
          </div>
        </div>
        <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
          <div className="flex items-center gap-3">
            <Banknote className="w-5 h-5 text-blue-400" />
            <div>
              <div className="text-2xl font-bold text-white">{wires.length}</div>
              <div className="text-blue-400 text-sm">Total Wires</div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-800 rounded-lg w-fit">
        <button
          onClick={() => setActiveTab('alerts')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            activeTab === 'alerts'
              ? 'bg-red-500/20 text-red-400'
              : 'text-slate-400 hover:text-slate-300'
          }`}
        >
          Alerts ({alertCount})
        </button>
        <button
          onClick={() => setActiveTab('pending')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            activeTab === 'pending'
              ? 'bg-amber-500/20 text-amber-400'
              : 'text-slate-400 hover:text-slate-300'
          }`}
        >
          Pending ({pendingCount})
        </button>
        <button
          onClick={() => setActiveTab('verified')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            activeTab === 'verified'
              ? 'bg-green-500/20 text-green-400'
              : 'text-slate-400 hover:text-slate-300'
          }`}
        >
          Verified ({verifiedCount})
        </button>
      </div>

      {/* Content */}
      <AnimatePresence mode="wait">
        {activeTab === 'alerts' && (
          <motion.div
            key="alerts"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-4"
          >
            {alerts.filter(a => a.status === 'open').length === 0 ? (
              <div className="p-8 bg-slate-800/50 border border-slate-700 rounded-lg text-center">
                <CheckCircle className="w-12 h-12 text-green-400 mx-auto mb-3" />
                <p className="text-slate-300">No open alerts</p>
                <p className="text-slate-500 text-sm mt-1">All wire change alerts have been resolved</p>
              </div>
            ) : (
              alerts
                .filter(a => a.status === 'open')
                .map(alert => (
                  <AlertCard
                    key={alert.id}
                    alert={alert}
                    onAcknowledge={() => console.log('Acknowledge', alert.id)}
                    onResolve={() => console.log('Resolve', alert.id)}
                  />
                ))
            )}
          </motion.div>
        )}

        {activeTab === 'pending' && (
          <motion.div
            key="pending"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-4"
          >
            {wires
              .filter(w => w.status === 'pending')
              .map(wire => (
                <WireCard
                  key={wire.id}
                  wire={wire}
                  onVerify={() => console.log('Verify', wire.id)}
                  onReject={() => console.log('Reject', wire.id)}
                  onViewHistory={() => setShowHistoryModal(true)}
                />
              ))}
          </motion.div>
        )}

        {activeTab === 'verified' && (
          <motion.div
            key="verified"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-4"
          >
            {wires
              .filter(w => w.status === 'verified')
              .map(wire => (
                <WireCard
                  key={wire.id}
                  wire={wire}
                  onVerify={() => {}}
                  onReject={() => {}}
                  onViewHistory={() => setShowHistoryModal(true)}
                />
              ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Version History Modal */}
      <AnimatePresence>
        {showHistoryModal && (
          <VersionHistoryModal
            versions={DEMO_VERSIONS}
            onClose={() => setShowHistoryModal(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default WireVerification;
