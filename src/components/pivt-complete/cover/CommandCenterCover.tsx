import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { springConfig } from '@/lib/animations';
import { AgentCard, AgentType, AgentStatus } from '../shared/AgentCard';
import { FlightCheckEnhanced, FlightCheckItem } from '../shared/FlightCheckEnhanced';
import { SlideToConfirmEnhanced } from '../shared/SlideToConfirmEnhanced';
import { ChevronRight, TrendingUp, Clock, AlertCircle, Shield, Zap, ChevronDown, Users, FileText, DollarSign, Building } from 'lucide-react';
import { toast } from 'sonner';
import { usePIVTStore, useSelectedDeal, useStakeholdersByDeal, useDocumentsByDeal, usePaymentsByDeal, usePendingPayments } from '@/stores/pivtStore';

interface AgentState {
  status: AgentStatus;
  progress: number;
  message?: string;
}

interface CommandCenterCoverProps {
  selectedDeal: string;
  agents: Record<AgentType, AgentState>;
  formatAmount: (n: number) => string;
  onNavigate?: (section: string) => void;
}

// Use store data instead of mock data

// Agent Decision Card interface
interface AgentDecision {
  id: string;
  agentType: AgentType;
  agentName: string;
  action: string;
  amount?: number;
  recipient?: string;
  confidence: number;
  timestamp: string;
  flightChecks: FlightCheckItem[];
  canSlide: boolean;
}

const agentDecisions: AgentDecision[] = [
  {
    id: 'ad1',
    agentType: 'paying',
    agentName: 'Paying Agent',
    action: 'Prepared payment for approval',
    amount: 45000000,
    recipient: 'First National Bank',
    confidence: 97,
    timestamp: '2 min ago',
    flightChecks: [
      { id: 'identity', label: 'Identity Verified', provider: 'Alloy', status: 'verified' },
      { id: 'compliance', label: 'Compliance Cleared', provider: 'Agent', status: 'verified' },
      { id: 'bank', label: 'Bank Authenticated', provider: 'CertifID', status: 'verified' },
      { id: 'funds', label: 'Funds Reserved', provider: 'Ledger', status: 'verified' },
    ],
    canSlide: true,
  },
  {
    id: 'ad2',
    agentType: 'compliance',
    agentName: 'Compliance Agent',
    action: 'Flagged stakeholder for review',
    confidence: 72,
    timestamp: '15 min ago',
    flightChecks: [
      { id: 'identity', label: 'Identity Verified', provider: 'Alloy', status: 'verified' },
      { id: 'compliance', label: 'Compliance Check', provider: 'Agent', status: 'pending' },
      { id: 'sanctions', label: 'Sanctions Screening', provider: 'Dow Jones', status: 'checking' },
    ],
    canSlide: false,
  },
];

export const CommandCenterCover: React.FC<CommandCenterCoverProps> = ({
  selectedDeal,
  agents,
  formatAmount,
  onNavigate,
}) => {
  // Use store data
  const deal = useSelectedDeal();
  const stakeholders = useStakeholdersByDeal(deal?.id || 'atlas');
  const documents = useDocumentsByDeal(deal?.id || 'atlas');
  const payments = usePaymentsByDeal(deal?.id || 'atlas');
  const pendingPayments = usePendingPayments();
  const { pendingApprovals, approvePayment, selectEntityById, setActiveSection } = usePIVTStore();
  
  // Calculate stats from real data
  const pendingKYC = stakeholders.filter(s => !s.kycComplete).length;
  const verifiedDocs = documents.filter(d => d.status === 'verified').length;
  const totalDocs = documents.length;
  const approvedPayments = payments.filter(p => p.status === 'approved' || p.status === 'completed');
  const readyAmount = approvedPayments.reduce((sum, p) => sum + p.amount, 0);
  const readyPercentage = deal ? Math.round((deal.readyPercentage || 0)) : 0;
  
  // Handle entity clicks
  const handleStakeholderClick = (stakeholderId: string) => {
    selectEntityById(stakeholderId, 'stakeholder');
  };
  
  const handlePaymentClick = (paymentId: string) => {
    selectEntityById(paymentId, 'payment');
  };
  
  const handleApprovePayment = (paymentId: string) => {
    approvePayment(paymentId, 'Current User');
    toast.success('Payment approved successfully!');
  };
  const [expandedDecision, setExpandedDecision] = useState<string | null>('ad1');
  const [completedDecisions, setCompletedDecisions] = useState<string[]>([]);

  const handleDecisionApprove = (decision: AgentDecision) => {
    setCompletedDecisions([...completedDecisions, decision.id]);
    toast.success(`Payment of ${formatAmount(decision.amount || 0)} approved and sent!`);
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 95) return '#00C853';
    if (confidence >= 70) return '#FF9500';
    return '#FF3B30';
  };

  const activeDecisions = agentDecisions.filter(d => !completedDecisions.includes(d.id));

  return (
    <div className="space-y-8">
      {/* Hero Stats */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={springConfig.standard}
        className="bg-white rounded-3xl p-8 shadow-sm"
      >
        <div className="flex items-start justify-between mb-6">
          <div>
            <p className="text-sm text-black/60 uppercase tracking-wide mb-1">
              {deal?.name || 'Project ATLAS'}
            </p>
            <h1 className="text-5xl font-semibold text-black pivt-financial-number">
              {formatAmount(deal?.consideration || 142500000)}
            </h1>
            <p className="text-lg text-black/60 mt-2">
              Total Deal Value
            </p>
          </div>
          <div className="text-right">
            <div className="flex items-center gap-2 text-[#00C853]">
              <TrendingUp className="w-5 h-5" />
              <span className="text-lg font-medium text-black">{readyPercentage}% Ready</span>
            </div>
            <p className="text-sm text-black/60 mt-1">
              {formatAmount(readyAmount)} cleared
            </p>
          </div>
        </div>

        {/* Progress bar */}
        <div className="space-y-2">
          <div className="h-3 bg-black/5 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${readyPercentage}%` }}
              transition={{ ...springConfig.standard, delay: 0.2 }}
              className="h-full bg-gradient-to-r from-[#00C853] to-[#00FFC2] rounded-full"
            />
          </div>
          <div className="flex items-center justify-between text-sm text-black">
            <span className="text-black/60">Closing: {deal?.closingDate || '2025-01-15'}</span>
            <span className="text-black/60">{deal?.status === 'closing' ? 'M&A' : 'Deal'}</span>
          </div>
        </div>
      </motion.div>

      {/* Quick Actions Grid */}
      <div className="grid grid-cols-3 gap-6">
        {/* Pending Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...springConfig.standard, delay: 0.1 }}
          className="bg-white rounded-2xl p-6 shadow-sm cursor-pointer hover:shadow-md transition-shadow"
          onClick={() => onNavigate?.('approvals')}
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-[#FF9500]/10 flex items-center justify-center">
              <Clock className="w-5 h-5 text-[#FF9500]" />
            </div>
            <div>
              <p className="text-2xl font-semibold text-black">{pendingApprovals.length}</p>
              <p className="text-sm text-black/60">Pending Approvals</p>
            </div>
          </div>
          <button className="w-full flex items-center justify-between py-2 text-[#007AFF] text-sm font-medium text-black">
            <span>View all</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </motion.div>

        {/* KYC Status */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...springConfig.standard, delay: 0.15 }}
          className="bg-white rounded-2xl p-6 shadow-sm cursor-pointer hover:shadow-md transition-shadow"
          onClick={() => onNavigate?.('stakeholders')}
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-[#FF3B30]/10 flex items-center justify-center">
              <AlertCircle className="w-5 h-5 text-[#FF3B30]" />
            </div>
            <div>
              <p className="text-2xl font-semibold text-black">{pendingKYC}</p>
              <p className="text-sm text-black/60">KYC Pending</p>
            </div>
          </div>
          <button className="w-full flex items-center justify-between py-2 text-[#007AFF] text-sm font-medium text-black">
            <span>Review</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </motion.div>

        {/* Documents */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...springConfig.standard, delay: 0.2 }}
          className="bg-white rounded-2xl p-6 shadow-sm cursor-pointer hover:shadow-md transition-shadow"
          onClick={() => onNavigate?.('documents')}
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-[#00C853]/10 flex items-center justify-center">
              <span className="text-lg text-black">📄</span>
            </div>
            <div>
              <p className="text-2xl font-semibold text-black">{verifiedDocs}/{totalDocs}</p>
              <p className="text-sm text-black/60">Documents Verified</p>
            </div>
          </div>
          <button className="w-full flex items-center justify-between py-2 text-[#007AFF] text-sm font-medium text-black">
            <span>Manage</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </motion.div>
      </div>

      {/* Agent Decision Cards */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-black">Agent Decisions</h2>
          <span className="text-xs text-black/60">{activeDecisions.length} pending</span>
        </div>

        {activeDecisions.map((decision, index) => {
          const isExpanded = expandedDecision === decision.id;
          const allChecksVerified = decision.flightChecks.every(c => c.status === 'verified');

          return (
            <motion.div
              key={decision.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...springConfig.standard, delay: 0.25 + index * 0.05 }}
              className="bg-white rounded-2xl shadow-sm overflow-hidden"
            >
              {/* Card Header */}
              <div 
                className="p-5 cursor-pointer"
                onClick={() => setExpandedDecision(isExpanded ? null : decision.id)}
              >
                <div className="flex items-start gap-4">
                  {/* Confidence Ring */}
                  <div className="relative w-12 h-12 flex-shrink-0">
                    <svg className="w-12 h-12 -rotate-90">
                      <circle
                        cx="24"
                        cy="24"
                        r="20"
                        fill="none"
                        stroke="rgba(0,0,0,0.05)"
                        strokeWidth="4"
                      />
                      <circle
                        cx="24"
                        cy="24"
                        r="20"
                        fill="none"
                        stroke={getConfidenceColor(decision.confidence)}
                        strokeWidth="4"
                        strokeDasharray={`${decision.confidence * 1.25} 125`}
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-[10px] font-semibold text-black">{decision.confidence}%</span>
                    </div>
                  </div>

                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs px-2 py-0.5 bg-black/5 rounded-full text-black/60 flex items-center gap-1">
                        <Zap className="w-3 h-3" />
                        {decision.agentName}
                      </span>
                      <span className="text-xs text-black/50">{decision.timestamp}</span>
                    </div>
                    <p className="text-sm font-medium text-black/80">{decision.action}</p>
                    {decision.amount && (
                      <p className="text-2xl font-semibold text-black pivt-financial-number mt-1">
                        {formatAmount(decision.amount)}
                        {decision.recipient && (
                          <span className="text-sm font-normal text-black/60 ml-2">
                            to {decision.recipient}
                          </span>
                        )}
                      </p>
                    )}
                  </div>

                  <motion.div
                    animate={{ rotate: isExpanded ? 180 : 0 }}
                    transition={springConfig.standard}
                  >
                    <ChevronDown className="w-5 h-5 text-black/50" />
                  </motion.div>
                </div>
              </div>

              {/* Expanded Content */}
              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={springConfig.standard}
                    className="overflow-hidden"
                  >
                    <div className="px-5 pb-5 border-t border-black/5 pt-4">
                      {/* Flight Check */}
                      <FlightCheckEnhanced checks={decision.flightChecks} compact />

                      {/* Action Area */}
                      <div className="mt-4">
                        {decision.canSlide && allChecksVerified ? (
                          <SlideToConfirmEnhanced
                            onConfirm={() => handleDecisionApprove(decision)}
                            amount={decision.amount}
                            recipient={decision.recipient}
                          />
                        ) : (
                          <div className="p-4 bg-black/[0.02] rounded-xl border border-black/5">
                            <div className="flex items-center gap-2 text-black/60">
                              <Shield className="w-4 h-4" />
                              <span className="text-sm text-black">
                                {!allChecksVerified 
                                  ? 'Complete flight check to enable approval'
                                  : 'Review required before action'}
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>

      {/* Recent Activity */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...springConfig.standard, delay: 0.35 }}
        className="bg-white rounded-2xl p-6 shadow-sm"
      >
        <h3 className="text-lg font-semibold text-black mb-4">Recent Activity</h3>
        <div className="space-y-4">
          {[
            { action: 'KYC Document Received', actor: 'Thornwood Holdings', time: '10 min ago', icon: '📋' },
            { action: 'Payment Approved', actor: 'Mike Ross', time: '2 hours ago', icon: '✅' },
            { action: 'Document Uploaded', actor: 'Legal Team', time: '1 day ago', icon: '📄' },
          ].map((activity, i) => (
            <div key={i} className="flex items-center gap-4 py-3 border-b border-black/5 last:border-0 cursor-pointer hover:bg-black/[0.01] -mx-2 px-2 rounded-lg transition-colors">
              <div className="w-10 h-10 rounded-xl bg-black/5 flex items-center justify-center">
                <span className="text-lg text-black">{activity.icon}</span>
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-black">{activity.action}</p>
                <p className="text-xs text-black/60">{activity.actor}</p>
              </div>
              <span className="text-xs text-black/50">{activity.time}</span>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
};
