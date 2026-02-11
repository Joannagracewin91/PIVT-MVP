import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { springConfig } from '@/lib/animations';
import { SlideToConfirmEnhanced } from '../shared/SlideToConfirmEnhanced';
import { FlightCheckEnhanced, FlightCheckItem } from '../shared/FlightCheckEnhanced';
import { Check, Clock, User, Shield, ChevronDown } from 'lucide-react';
import { toast } from 'sonner';
import { usePIVTStore } from '@/stores/pivtStore';

interface Approval {
  id: string;
  type: string;
  amount: number;
  recipient: string;
  recipientId: string;
  deal: string;
  dealId: string;
  requestedBy: string;
  requestedAt: string;
  approvals: Array<{ user: string; status: string; at: string }>;
  required: number;
  confidence: number;
  flightChecks: FlightCheckItem[];
}

interface ApprovalsCoverProps {
  formatAmount: (n: number) => string;
}

export const ApprovalsCover: React.FC<ApprovalsCoverProps> = ({ formatAmount }) => {
  const [expandedApproval, setExpandedApproval] = useState<string | null>(null);
  
  // Connect to store
  const { 
    payments, 
    stakeholders,
    deals,
    approvePayment, 
    processPayment,
    completePayment,
    addActivity,
    addTimelineEvent,
    setActiveSection
  } = usePIVTStore();

  // Build approvals from store payments that are pending
  const pendingPayments = payments.filter(p => p.status === 'pending' || p.status === 'kyc_pending');
  
  const pendingApprovalsList: Approval[] = pendingPayments.map(payment => {
    const stakeholder = stakeholders.find(s => s.id === payment.recipientId);
    const deal = deals.find(d => d.id === payment.dealId);
    
    // Generate flight checks based on stakeholder status
    const flightChecks: FlightCheckItem[] = [
      { 
        id: 'identity', 
        label: 'Identity Verified', 
        provider: 'Alloy', 
        status: stakeholder?.kycComplete ? 'verified' : 'pending',
        verifiedAt: stakeholder?.kycComplete ? new Date().toISOString() : undefined,
        verificationId: stakeholder?.kycComplete ? `VER-${payment.id.slice(0, 8).toUpperCase()}` : undefined,
      },
      { 
        id: 'compliance', 
        label: 'Compliance Cleared', 
        provider: 'Agent', 
        status: payment.status !== 'kyc_pending' ? 'verified' : 'pending',
        verifiedAt: payment.status !== 'kyc_pending' ? new Date().toISOString() : undefined,
        verificationId: payment.status !== 'kyc_pending' ? `CMP-${payment.id.slice(0, 8).toUpperCase()}` : undefined,
      },
      { 
        id: 'bank', 
        label: 'Bank Authenticated', 
        provider: 'CertifID', 
        status: stakeholder?.bankConnected ? 'verified' : 'pending',
        verifiedAt: stakeholder?.bankConnected ? new Date().toISOString() : undefined,
        verificationId: stakeholder?.bankConnected ? `BNK-${payment.id.slice(0, 8).toUpperCase()}` : undefined,
      },
      { 
        id: 'funds', 
        label: 'Funds Reserved', 
        provider: 'Ledger', 
        status: 'verified',
        verifiedAt: new Date().toISOString(),
        verificationId: `FND-${payment.id.slice(0, 8).toUpperCase()}`,
      },
    ];
    
    const verifiedCount = flightChecks.filter(c => c.status === 'verified').length;
    const confidence = Math.round((verifiedCount / flightChecks.length) * 100);
    
    return {
      id: payment.id,
      type: 'payment',
      amount: payment.amount,
      recipient: payment.recipientName,
      recipientId: payment.recipientId,
      deal: deal?.codeName || 'ATLAS',
      dealId: payment.dealId,
      requestedBy: 'System',
      requestedAt: payment.scheduledDate || 'Just now',
      approvals: [],
      required: 1,
      confidence,
      flightChecks,
    };
  });

  // Set first approval as expanded by default
  React.useEffect(() => {
    if (pendingApprovalsList.length > 0 && !expandedApproval) {
      setExpandedApproval(pendingApprovalsList[0].id);
    }
  }, [pendingApprovalsList.length]);

  const handleApprove = async (approval: Approval) => {
    // First approve the payment in the store
    approvePayment(approval.id, 'Current User');
    
    // Then process it
    processPayment(approval.id);
    
    // Simulate wire transfer completion after a delay
    setTimeout(() => {
      const wireRef = `WIRE-${Date.now().toString(36).toUpperCase()}`;
      completePayment(approval.id, wireRef);
      
      toast.success(
        <div className="flex flex-col">
          <span className="font-semibold">Payment Completed!</span>
          <span className="text-sm text-gray-600">
            {formatAmount(approval.amount)} sent to {approval.recipient}
          </span>
          <span className="text-xs text-gray-500 mt-1">Wire Ref: {wireRef}</span>
        </div>,
        { duration: 5000 }
      );
    }, 2000);
    
    toast.success(`Payment of ${formatAmount(approval.amount)} to ${approval.recipient} approved!`);
  };

  const handleReject = (approval: Approval) => {
    addActivity({
      icon: '❌',
      message: `Payment to ${approval.recipient} rejected`,
      status: 'error',
    });
    toast.error(`Payment to ${approval.recipient} rejected`);
  };

  const handleReVerify = (checkId: string) => {
    toast.success(`Re-verification initiated for ${checkId}`);
    addActivity({
      icon: '🔄',
      message: `Re-verifying ${checkId}...`,
      status: 'active',
    });
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 95) return '#00C853';
    if (confidence >= 70) return '#FF9500';
    return '#FF3B30';
  };

  const allChecksVerified = (checks: FlightCheckItem[]) => {
    return checks.every(c => c.status === 'verified');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-black">Pending Approvals</h1>
          <p className="text-sm text-black/60 mt-1">{pendingApprovalsList.length} awaiting your action</p>
        </div>
        {/* Batch Approve Button */}
        {pendingApprovalsList.filter(a => a.confidence >= 95 && allChecksVerified(a.flightChecks)).length > 1 && (
          <button 
            onClick={() => {
              const highConfidence = pendingApprovalsList.filter(a => a.confidence >= 95 && allChecksVerified(a.flightChecks));
              highConfidence.forEach(a => handleApprove(a));
            }}
            className="px-4 py-2 bg-[#00C853] text-white rounded-xl text-sm font-medium hover:bg-[#00C853]/90 transition-colors"
          >
            Approve All High-Confidence ({pendingApprovalsList.filter(a => a.confidence >= 95 && allChecksVerified(a.flightChecks)).length})
          </button>
        )}
      </div>

      {/* Approvals List */}
      <div className="space-y-4">
        {pendingApprovalsList.map((approval, index) => {
          const isExpanded = expandedApproval === approval.id;
          const canApprove = allChecksVerified(approval.flightChecks);
          
          return (
            <motion.div
              key={approval.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ ...springConfig.standard, delay: index * 0.05 }}
              className="bg-white rounded-2xl shadow-sm overflow-hidden"
            >
              {/* Card Header - Always Visible */}
              <div 
                className="p-6 cursor-pointer hover:bg-black/[0.01] transition-colors"
                onClick={() => setExpandedApproval(isExpanded ? null : approval.id)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4">
                    {/* Confidence Ring */}
                    <div className="relative w-14 h-14 flex-shrink-0">
                      <svg className="w-14 h-14 -rotate-90">
                        <circle
                          cx="28"
                          cy="28"
                          r="24"
                          fill="none"
                          stroke="rgba(0,0,0,0.05)"
                          strokeWidth="4"
                        />
                        <motion.circle
                          cx="28"
                          cy="28"
                          r="24"
                          fill="none"
                          stroke={getConfidenceColor(approval.confidence)}
                          strokeWidth="4"
                          strokeLinecap="round"
                          initial={{ strokeDasharray: '0 150' }}
                          animate={{ strokeDasharray: `${approval.confidence * 1.5} 150` }}
                          transition={{ duration: 1, ease: 'easeOut' }}
                        />
                      </svg>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-xs font-semibold text-black">{approval.confidence}%</span>
                      </div>
                    </div>
                    
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs px-2 py-0.5 bg-black/5 rounded-full text-black/60">
                          💸 Paying Agent
                        </span>
                        <span className="text-xs text-black/60">
                          {approval.deal}
                        </span>
                      </div>
                      <p className="text-[28px] font-semibold text-black pivt-financial-number">
                        {formatAmount(approval.amount)}
                      </p>
                      <p className="text-[14px] text-black/60">to {approval.recipient}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    {/* Approval Progress */}
                    <div className="text-right mr-2">
                      <p className="text-xs text-black/60">
                        {approval.approvals.length}/{approval.required} approvals
                      </p>
                      <div className="flex gap-1 mt-1 justify-end">
                        {[...Array(approval.required)].map((_, i) => (
                          <div
                            key={i}
                            className={`w-6 h-1.5 rounded-full transition-colors ${
                              i < approval.approvals.length ? 'bg-[#00C853]' : 'bg-black/10'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    
                    {/* Expand/Collapse */}
                    <motion.div
                      animate={{ rotate: isExpanded ? 180 : 0 }}
                      transition={springConfig.standard}
                    >
                      <ChevronDown className="w-5 h-5 text-black/60" />
                    </motion.div>
                  </div>
                </div>
                
                {/* Previous Approvers */}
                {approval.approvals.length > 0 && (
                  <div className="mt-3 flex items-center gap-2">
                    {approval.approvals.map((a, i) => (
                      <div key={i} className="flex items-center gap-1.5 text-xs text-black/60 bg-[#00C853]/10 px-2 py-1 rounded-full">
                        <Check className="w-3 h-3 text-[#00C853]" />
                        <span>{a.user} approved {a.at}</span>
                      </div>
                    ))}
                  </div>
                )}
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
                    <div className="px-6 pb-6 border-t border-black/5 pt-4">
                      {/* Request Info */}
                      <div className="flex items-center gap-4 mb-4 text-xs text-black/60">
                        <div className="flex items-center gap-1">
                          <User className="w-3 h-3" />
                          <span>Requested by {approval.requestedBy}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          <span>{approval.requestedAt}</span>
                        </div>
                      </div>

                      {/* Enhanced Flight Check with drill-down */}
                      <div className="mb-4">
                        <FlightCheckEnhanced 
                          checks={approval.flightChecks} 
                          compact 
                          onReVerify={handleReVerify}
                        />
                      </div>

                      {/* Enhanced Slide to Confirm or Actions */}
                      {canApprove ? (
                        <SlideToConfirmEnhanced
                          onConfirm={() => handleApprove(approval)}
                          amount={approval.amount}
                          recipient={approval.recipient}
                        />
                      ) : (
                        <div className="space-y-3">
                          <div className="p-4 bg-[#FF9500]/10 rounded-xl border border-[#FF9500]/20">
                            <div className="flex items-center gap-2 text-[#FF9500]">
                              <Shield className="w-4 h-4" />
                              <span className="text-sm font-medium text-black">Flight Check Incomplete</span>
                            </div>
                            <p className="text-xs text-black/60 mt-1">
                              Complete all verification steps before approving this payment. Click on any check above for details.
                            </p>
                          </div>
                          <div className="flex gap-3">
                            <button 
                              className="flex-1 py-3 rounded-xl bg-black/5 text-black/60 text-[14px] font-medium cursor-not-allowed"
                              disabled
                            >
                              Approve (Locked)
                            </button>
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                handleReject(approval);
                              }}
                              className="flex-1 py-3 rounded-xl bg-[#FF3B30]/10 text-[#FF3B30] text-[14px] font-medium hover:bg-[#FF3B30]/20 transition-colors"
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>

      {/* Empty State */}
      {pendingApprovalsList.length === 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="bg-white rounded-2xl p-12 text-center"
        >
          <p className="text-4xl mb-4">✅</p>
          <p className="text-lg font-medium text-black">All caught up!</p>
          <p className="text-sm text-black/60 mt-1">No pending approvals</p>
          <button
            onClick={() => setActiveSection('payment-history')}
            className="mt-4 px-4 py-2 bg-black/5 rounded-xl text-sm font-medium text-black hover:bg-black/10 transition-colors"
          >
            View Payment History
          </button>
        </motion.div>
      )}
    </div>
  );
};
