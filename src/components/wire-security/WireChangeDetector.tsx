/**
 * Wire Change Detection System
 * Catches wire fraud attempts by detecting changes in wire instructions
 * The "oh shit" moment that makes ops leads say yes
 */

import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Clock,
  User,
  CreditCard,
  Building,
  CheckCircle2,
  XCircle,
  Eye,
  FileText,
  History,
  Lock,
  Unlock,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Phone,
  Mail,
  ExternalLink,
} from 'lucide-react';

// Wire instruction record
interface WireInstruction {
  id: string;
  stakeholderId: string;
  stakeholderName: string;
  version: number;
  submittedAt: Date;
  submittedBy: string;
  submissionMethod: 'portal' | 'email' | 'manual';
  ipAddress?: string;
  
  // Bank details
  bankName: string;
  routingNumber: string;
  accountNumber: string;
  accountType: 'checking' | 'savings';
  swiftCode?: string;
  
  // Verification
  verified: boolean;
  verifiedAt?: Date;
  verifiedBy?: string;
}

// Change detection result
interface WireChange {
  id: string;
  stakeholderId: string;
  stakeholderName: string;
  previousVersion: WireInstruction;
  newVersion: WireInstruction;
  changedFields: {
    field: string;
    oldValue: string;
    newValue: string;
    riskLevel: 'critical' | 'high' | 'medium' | 'low';
  }[];
  overallRisk: 'critical' | 'high' | 'medium' | 'low';
  daysBeforeClosing: number;
  requiresApproval: boolean;
  approved?: boolean;
  approvedBy?: string;
  approvedAt?: Date;
  rejectedReason?: string;
}

// Risk assessment
function assessFieldChangeRisk(
  field: string,
  oldValue: string,
  newValue: string
): 'critical' | 'high' | 'medium' | 'low' {
  // Account/routing number changes are always critical
  if (field === 'accountNumber' || field === 'routingNumber') {
    return 'critical';
  }
  
  // Bank name change is high risk
  if (field === 'bankName') {
    return 'high';
  }
  
  // SWIFT code change is high risk for international
  if (field === 'swiftCode') {
    return 'high';
  }
  
  // Account type change is medium risk
  if (field === 'accountType') {
    return 'medium';
  }
  
  return 'low';
}

// Detect changes between two wire instructions
function detectChanges(
  previous: WireInstruction,
  current: WireInstruction,
  daysBeforeClosing: number
): WireChange {
  const changedFields: WireChange['changedFields'] = [];
  
  // Compare fields
  const fieldsToCompare = [
    { key: 'bankName', label: 'Bank Name' },
    { key: 'routingNumber', label: 'Routing Number' },
    { key: 'accountNumber', label: 'Account Number' },
    { key: 'accountType', label: 'Account Type' },
    { key: 'swiftCode', label: 'SWIFT Code' },
  ];
  
  for (const { key, label } of fieldsToCompare) {
    const oldVal = (previous as any)[key] || '';
    const newVal = (current as any)[key] || '';
    
    if (oldVal !== newVal) {
      changedFields.push({
        field: label,
        oldValue: oldVal,
        newValue: newVal,
        riskLevel: assessFieldChangeRisk(key, oldVal, newVal),
      });
    }
  }
  
  // Determine overall risk
  let overallRisk: WireChange['overallRisk'] = 'low';
  if (changedFields.some(f => f.riskLevel === 'critical')) {
    overallRisk = 'critical';
  } else if (changedFields.some(f => f.riskLevel === 'high')) {
    overallRisk = 'high';
  } else if (changedFields.some(f => f.riskLevel === 'medium')) {
    overallRisk = 'medium';
  }
  
  // Increase risk if close to closing
  if (daysBeforeClosing <= 3 && overallRisk !== 'critical') {
    overallRisk = overallRisk === 'low' ? 'medium' : 
                  overallRisk === 'medium' ? 'high' : 'critical';
  }
  
  return {
    id: `change-${Date.now()}`,
    stakeholderId: current.stakeholderId,
    stakeholderName: current.stakeholderName,
    previousVersion: previous,
    newVersion: current,
    changedFields,
    overallRisk,
    daysBeforeClosing,
    requiresApproval: overallRisk === 'critical' || overallRisk === 'high',
  };
}

// Props
interface WireChangeDetectorProps {
  changes?: WireChange[];
  onApprove?: (changeId: string, note?: string) => void;
  onReject?: (changeId: string, reason: string) => void;
  onViewHistory?: (stakeholderId: string) => void;
  onContactStakeholder?: (stakeholderId: string) => void;
}

// Sample data for demo
const SAMPLE_CHANGES: WireChange[] = [
  {
    id: 'change-1',
    stakeholderId: 'sh-1',
    stakeholderName: 'Sarah Chen',
    previousVersion: {
      id: 'wire-1-v1',
      stakeholderId: 'sh-1',
      stakeholderName: 'Sarah Chen',
      version: 1,
      submittedAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000),
      submittedBy: 'Sarah Chen',
      submissionMethod: 'portal',
      bankName: 'Chase Bank',
      routingNumber: '021000021',
      accountNumber: '****4567',
      accountType: 'checking',
      verified: true,
      verifiedAt: new Date(Date.now() - 13 * 24 * 60 * 60 * 1000),
      verifiedBy: 'Deal Team',
    },
    newVersion: {
      id: 'wire-1-v2',
      stakeholderId: 'sh-1',
      stakeholderName: 'Sarah Chen',
      version: 2,
      submittedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      submittedBy: 'Sarah Chen',
      submissionMethod: 'email',
      ipAddress: '192.168.1.100',
      bankName: 'Chase Bank',
      routingNumber: '021000021',
      accountNumber: '****4568', // Changed!
      accountType: 'checking',
      verified: false,
    },
    changedFields: [
      {
        field: 'Account Number',
        oldValue: '****4567',
        newValue: '****4568',
        riskLevel: 'critical',
      },
    ],
    overallRisk: 'critical',
    daysBeforeClosing: 3,
    requiresApproval: true,
  },
  {
    id: 'change-2',
    stakeholderId: 'sh-2',
    stakeholderName: 'Apex Capital Partners',
    previousVersion: {
      id: 'wire-2-v1',
      stakeholderId: 'sh-2',
      stakeholderName: 'Apex Capital Partners',
      version: 1,
      submittedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
      submittedBy: 'John Miller',
      submissionMethod: 'portal',
      bankName: 'Bank of America',
      routingNumber: '026009593',
      accountNumber: '****8901',
      accountType: 'checking',
      verified: true,
    },
    newVersion: {
      id: 'wire-2-v2',
      stakeholderId: 'sh-2',
      stakeholderName: 'Apex Capital Partners',
      version: 2,
      submittedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
      submittedBy: 'Unknown',
      submissionMethod: 'email',
      ipAddress: '45.33.32.156',
      bankName: 'First National Bank',
      routingNumber: '091000019',
      accountNumber: '****2345',
      accountType: 'checking',
      verified: false,
    },
    changedFields: [
      {
        field: 'Bank Name',
        oldValue: 'Bank of America',
        newValue: 'First National Bank',
        riskLevel: 'high',
      },
      {
        field: 'Routing Number',
        oldValue: '026009593',
        newValue: '091000019',
        riskLevel: 'critical',
      },
      {
        field: 'Account Number',
        oldValue: '****8901',
        newValue: '****2345',
        riskLevel: 'critical',
      },
    ],
    overallRisk: 'critical',
    daysBeforeClosing: 2,
    requiresApproval: true,
  },
];

// Change card component
const WireChangeCard: React.FC<{
  change: WireChange;
  onApprove?: (note?: string) => void;
  onReject?: (reason: string) => void;
  onViewHistory?: () => void;
  onContact?: () => void;
}> = ({ change, onApprove, onReject, onViewHistory, onContact }) => {
  const [expanded, setExpanded] = useState(true);
  const [showApproveDialog, setShowApproveDialog] = useState(false);
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [approvalNote, setApprovalNote] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  
  const riskColors = {
    critical: 'border-red-500 bg-red-500/10',
    high: 'border-orange-500 bg-orange-500/10',
    medium: 'border-yellow-500 bg-yellow-500/10',
    low: 'border-zinc-500 bg-zinc-500/10',
  };
  
  const riskBadgeColors = {
    critical: 'bg-red-500/20 text-red-400',
    high: 'bg-orange-500/20 text-orange-400',
    medium: 'bg-yellow-500/20 text-yellow-400',
    low: 'bg-zinc-500/20 text-zinc-400',
  };
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`rounded-xl border-2 ${riskColors[change.overallRisk]} overflow-hidden`}
    >
      {/* Header */}
      <div className="p-4 border-b border-zinc-800">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-3">
            <div className={`p-2 rounded-lg ${
              change.overallRisk === 'critical' ? 'bg-red-500/20' : 'bg-orange-500/20'
            }`}>
              <ShieldAlert className={`w-6 h-6 ${
                change.overallRisk === 'critical' ? 'text-red-400' : 'text-orange-400'
              }`} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-zinc-100">{change.stakeholderName}</h3>
                <span className={`px-2 py-0.5 rounded text-xs font-medium ${riskBadgeColors[change.overallRisk]}`}>
                  {change.overallRisk.toUpperCase()} RISK
                </span>
              </div>
              <p className="text-sm text-zinc-400 mt-0.5">
                Wire instructions changed {change.daysBeforeClosing} days before closing
              </p>
            </div>
          </div>
          
          <button
            onClick={() => setExpanded(!expanded)}
            className="p-2 rounded-lg hover:bg-zinc-800 text-zinc-400 transition-colors"
          >
            {expanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
          </button>
        </div>
        
        {/* Alert banner */}
        {change.daysBeforeClosing <= 3 && (
          <div className="mt-3 p-3 rounded-lg bg-red-500/20 border border-red-500/30 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0" />
            <span className="text-sm text-red-300">
              ⚠️ Bank account changed {change.daysBeforeClosing} days before closing - verify with stakeholder directly
            </span>
          </div>
        )}
      </div>
      
      {/* Changes detail */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
          >
            {/* Side by side comparison */}
            <div className="grid grid-cols-2 divide-x divide-zinc-800">
              {/* Previous */}
              <div className="p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Clock className="w-4 h-4 text-zinc-500" />
                  <span className="text-sm text-zinc-400">Previous (v{change.previousVersion.version})</span>
                </div>
                <div className="space-y-2">
                  {change.changedFields.map((field, i) => (
                    <div key={i} className="p-2 rounded bg-zinc-900">
                      <div className="text-xs text-zinc-500 mb-1">{field.field}</div>
                      <div className="text-sm font-mono text-zinc-300 bg-red-500/10 px-2 py-1 rounded">
                        {field.oldValue || '(empty)'}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-3 text-xs text-zinc-500">
                  Submitted: {change.previousVersion.submittedAt.toLocaleDateString()}
                  {change.previousVersion.verified && (
                    <span className="ml-2 text-emerald-400">✓ Verified</span>
                  )}
                </div>
              </div>
              
              {/* New */}
              <div className="p-4">
                <div className="flex items-center gap-2 mb-3">
                  <AlertCircle className="w-4 h-4 text-orange-400" />
                  <span className="text-sm text-zinc-400">New (v{change.newVersion.version})</span>
                </div>
                <div className="space-y-2">
                  {change.changedFields.map((field, i) => (
                    <div key={i} className="p-2 rounded bg-zinc-900">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs text-zinc-500">{field.field}</span>
                        <span className={`text-xs px-1.5 py-0.5 rounded ${riskBadgeColors[field.riskLevel]}`}>
                          {field.riskLevel}
                        </span>
                      </div>
                      <div className="text-sm font-mono text-zinc-300 bg-emerald-500/10 px-2 py-1 rounded">
                        {field.newValue || '(empty)'}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-3 text-xs text-zinc-500">
                  Submitted: {change.newVersion.submittedAt.toLocaleDateString()}
                  <span className="ml-2">via {change.newVersion.submissionMethod}</span>
                </div>
              </div>
            </div>
            
            {/* Submission details */}
            <div className="p-4 bg-zinc-900/50 border-t border-zinc-800">
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <div className="text-xs text-zinc-500 mb-1">Submitted By</div>
                  <div className="text-zinc-300">{change.newVersion.submittedBy}</div>
                </div>
                <div>
                  <div className="text-xs text-zinc-500 mb-1">Method</div>
                  <div className="text-zinc-300 capitalize">{change.newVersion.submissionMethod}</div>
                </div>
                {change.newVersion.ipAddress && (
                  <div>
                    <div className="text-xs text-zinc-500 mb-1">IP Address</div>
                    <div className="text-zinc-300 font-mono text-xs">{change.newVersion.ipAddress}</div>
                  </div>
                )}
              </div>
            </div>
            
            {/* Actions */}
            {change.requiresApproval && !change.approved && (
              <div className="p-4 border-t border-zinc-800">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={onViewHistory}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-sm transition-colors"
                    >
                      <History className="w-4 h-4" />
                      View History
                    </button>
                    <button
                      onClick={onContact}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-sm transition-colors"
                    >
                      <Phone className="w-4 h-4" />
                      Contact Stakeholder
                    </button>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setShowRejectDialog(true)}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-400 text-sm transition-colors"
                    >
                      <XCircle className="w-4 h-4" />
                      Reject Change
                    </button>
                    <button
                      onClick={() => setShowApproveDialog(true)}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm transition-colors"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Approve Change
                    </button>
                  </div>
                </div>
              </div>
            )}
            
            {/* Approval status */}
            {change.approved !== undefined && (
              <div className={`p-4 border-t ${change.approved ? 'bg-emerald-500/10' : 'bg-red-500/10'}`}>
                <div className="flex items-center gap-2">
                  {change.approved ? (
                    <>
                      <ShieldCheck className="w-5 h-5 text-emerald-400" />
                      <span className="text-sm text-emerald-400">
                        Approved by {change.approvedBy} on {change.approvedAt?.toLocaleDateString()}
                      </span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-5 h-5 text-red-400" />
                      <span className="text-sm text-red-400">
                        Rejected: {change.rejectedReason}
                      </span>
                    </>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* Approve Dialog */}
      <AnimatePresence>
        {showApproveDialog && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
            onClick={() => setShowApproveDialog(false)}
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="bg-zinc-900 rounded-xl border border-zinc-700 p-6 max-w-md w-full mx-4"
              onClick={e => e.stopPropagation()}
            >
              <h3 className="text-lg font-semibold text-zinc-100 mb-2">Approve Wire Change</h3>
              <p className="text-sm text-zinc-400 mb-4">
                Please confirm you have verified this change with the stakeholder directly.
              </p>
              <textarea
                value={approvalNote}
                onChange={e => setApprovalNote(e.target.value)}
                placeholder="Add verification note (e.g., 'Confirmed via phone call with Sarah Chen')"
                rows={3}
                className="w-full px-3 py-2 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-200 text-sm focus:outline-none focus:border-emerald-500 resize-none mb-4"
              />
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setShowApproveDialog(false)}
                  className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-sm"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    onApprove?.(approvalNote);
                    setShowApproveDialog(false);
                  }}
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm"
                >
                  Confirm Approval
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* Reject Dialog */}
      <AnimatePresence>
        {showRejectDialog && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
            onClick={() => setShowRejectDialog(false)}
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="bg-zinc-900 rounded-xl border border-zinc-700 p-6 max-w-md w-full mx-4"
              onClick={e => e.stopPropagation()}
            >
              <h3 className="text-lg font-semibold text-zinc-100 mb-2">Reject Wire Change</h3>
              <p className="text-sm text-zinc-400 mb-4">
                Please provide a reason for rejecting this change.
              </p>
              <textarea
                value={rejectReason}
                onChange={e => setRejectReason(e.target.value)}
                placeholder="Reason for rejection..."
                rows={3}
                className="w-full px-3 py-2 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-200 text-sm focus:outline-none focus:border-red-500 resize-none mb-4"
              />
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setShowRejectDialog(false)}
                  className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-sm"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    onReject?.(rejectReason);
                    setShowRejectDialog(false);
                  }}
                  disabled={!rejectReason.trim()}
                  className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-sm disabled:opacity-50"
                >
                  Confirm Rejection
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

// Main component
export const WireChangeDetector: React.FC<WireChangeDetectorProps> = ({
  changes = SAMPLE_CHANGES,
  onApprove,
  onReject,
  onViewHistory,
  onContactStakeholder,
}) => {
  const stats = useMemo(() => ({
    total: changes.length,
    critical: changes.filter(c => c.overallRisk === 'critical').length,
    high: changes.filter(c => c.overallRisk === 'high').length,
    pending: changes.filter(c => c.requiresApproval && c.approved === undefined).length,
  }), [changes]);
  
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-zinc-100">Wire Change Detection</h2>
          <p className="text-sm text-zinc-400 mt-1">
            Monitor and approve changes to wire instructions
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          {stats.critical > 0 && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-red-500/20 border border-red-500/30">
              <ShieldAlert className="w-4 h-4 text-red-400" />
              <span className="text-sm text-red-400">{stats.critical} Critical</span>
            </div>
          )}
          {stats.pending > 0 && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-orange-500/20 border border-orange-500/30">
              <Clock className="w-4 h-4 text-orange-400" />
              <span className="text-sm text-orange-400">{stats.pending} Pending Approval</span>
            </div>
          )}
        </div>
      </div>
      
      {/* Info banner */}
      <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-start gap-3">
        <Shield className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
        <div>
          <h3 className="font-medium text-blue-300">Wire Fraud Prevention</h3>
          <p className="text-sm text-blue-400/80 mt-1">
            Wire fraud costs businesses $2.7B annually. PIVT automatically detects changes to wire instructions
            and requires explicit approval for high-risk modifications, especially close to closing dates.
          </p>
        </div>
      </div>
      
      {/* Changes list */}
      {changes.length === 0 ? (
        <div className="p-8 rounded-xl bg-zinc-900 border border-zinc-800 text-center">
          <ShieldCheck className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
          <h3 className="font-medium text-zinc-200">No Wire Changes Detected</h3>
          <p className="text-sm text-zinc-500 mt-1">
            All wire instructions are unchanged since initial verification.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {changes.map(change => (
            <WireChangeCard
              key={change.id}
              change={change}
              onApprove={(note) => onApprove?.(change.id, note)}
              onReject={(reason) => onReject?.(change.id, reason)}
              onViewHistory={() => onViewHistory?.(change.stakeholderId)}
              onContact={() => onContactStakeholder?.(change.stakeholderId)}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default WireChangeDetector;
