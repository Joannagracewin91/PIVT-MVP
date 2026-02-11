/**
 * ApprovalsCoverEnhanced - Cover Mode Approvals with SlideToConfirm and Entity Sync
 * 
 * This component shows pending approvals and integrates SlideToConfirm for payment approvals.
 * Actions sync with the unified store, so approvals reflect in both Cover and Glass modes.
 */

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { springConfig } from '@/lib/animations';
import { usePIVTStore, usePendingPayments } from '@/stores/pivtStore';
import { SlideToConfirm } from '../shared/SlideToConfirm';
import { FlightCheck, defaultFlightChecks } from '../shared/FlightCheck';
import { 
  Clock, 
  Check, 
  AlertCircle, 
  DollarSign, 
  ChevronRight,
  Shield,
  FileCheck,
  Banknote
} from 'lucide-react';

interface ApprovalsCoverEnhancedProps {
  formatAmount: (n: number) => string;
}

export const ApprovalsCoverEnhanced: React.FC<ApprovalsCoverEnhancedProps> = ({
  formatAmount,
}) => {
  const pendingPayments = usePendingPayments();
  const { 
    pendingApprovals, 
    approvePayment, 
    selectEntityById,
    selectedEntity 
  } = usePIVTStore();

  // Get the first pending payment for the main approval card
  const primaryApproval = pendingPayments[0];
  const otherApprovals = pendingPayments.slice(1);

  // Handle payment selection
  const handlePaymentClick = (paymentId: string) => {
    selectEntityById(paymentId, 'payment');
  };

  // Handle approval
  const handleApprove = (paymentId: string) => {
    approvePayment(paymentId, 'Current User');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-black">Pending Approvals</h1>
          <p className="text-sm text-black/60 mt-1">
            {pendingPayments.length} payment{pendingPayments.length !== 1 ? 's' : ''} awaiting approval
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-full bg-[#FF9500]/10 text-[#FF9500] text-sm font-medium text-black">
            {pendingPayments.length} Pending
          </span>
        </div>
      </div>

      {/* Primary Approval Card with SlideToConfirm */}
      {primaryApproval && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={springConfig.standard}
          className="bg-white rounded-2xl shadow-sm overflow-hidden"
        >
          {/* Header */}
          <div className="p-6 border-b border-black/5">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#007AFF] to-[#00C853] flex items-center justify-center">
                  <DollarSign className="w-7 h-7 text-white" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-black">{primaryApproval.recipientName}</h2>
                  <p className="text-sm text-black/60 mt-1">Tier {primaryApproval.tier} Payment</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-3xl font-semibold text-black pivt-financial-number">
                  {formatAmount(primaryApproval.amount)}
                </p>
                <p className="text-sm text-black/60 mt-1">Disbursement Amount</p>
              </div>
            </div>
          </div>

          {/* Flight Check */}
          <div className="p-6 border-b border-black/5">
            <FlightCheck
              checks={defaultFlightChecks}
              onAllComplete={() => {}}
            />
          </div>

          {/* SlideToConfirm */}
          <div className="p-6">
            <SlideToConfirm
              onConfirm={() => handleApprove(primaryApproval.id)}
              amount={primaryApproval.amount}
              recipient={primaryApproval.recipientName}
            />
          </div>
        </motion.div>
      )}

      {/* Other Pending Approvals */}
      {otherApprovals.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-sm font-medium text-black/60 uppercase tracking-wider">
            Queue ({otherApprovals.length} more)
          </h3>
          
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...springConfig.standard, delay: 0.1 }}
            className="bg-white rounded-2xl shadow-sm overflow-hidden"
          >
            {otherApprovals.map((payment, index) => {
              const isSelected = selectedEntity?.id === payment.id;
              
              return (
                <motion.button
                  key={payment.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: index * 0.05 }}
                  onClick={() => handlePaymentClick(payment.id)}
                  className={`w-full p-5 flex items-center justify-between border-b border-black/5 last:border-0 transition-colors text-left ${
                    isSelected ? 'bg-black/5' : 'hover:bg-black/[0.02]'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                      isSelected ? 'bg-black text-white' : 'bg-[#FF9500]/10'
                    }`}>
                      <Banknote className={`w-5 h-5 ${isSelected ? 'text-white' : 'text-[#FF9500]'}`} />
                    </div>
                    <div>
                      <p className="text-[15px] font-medium text-black">{payment.recipientName}</p>
                      <p className="text-xs text-black/60 mt-1">Tier {payment.tier} • Pending Approval</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-lg font-semibold text-black pivt-financial-number">
                        {formatAmount(payment.amount)}
                      </p>
                    </div>
                    <ChevronRight className="w-5 h-5 text-black/40" />
                  </div>
                </motion.button>
              );
            })}
          </motion.div>
        </div>
      )}

      {/* Empty State */}
      {pendingPayments.length === 0 && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white rounded-2xl shadow-sm p-12 text-center"
        >
          <div className="w-16 h-16 rounded-full bg-[#00C853]/10 flex items-center justify-center mx-auto mb-4">
            <Check className="w-8 h-8 text-[#00C853]" />
          </div>
          <h3 className="text-xl font-semibold text-black">All Caught Up!</h3>
          <p className="text-sm text-black/60 mt-2">
            No pending approvals at this time. All payments have been processed.
          </p>
        </motion.div>
      )}

      {/* Recent Activity */}
      <div className="space-y-4">
        <h3 className="text-sm font-medium text-black/60 uppercase tracking-wider">
          Recent Activity
        </h3>
        
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...springConfig.standard, delay: 0.2 }}
          className="bg-white rounded-2xl shadow-sm p-6"
        >
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-[#00C853]/10 flex items-center justify-center flex-shrink-0">
                <Check className="w-4 h-4 text-[#00C853]" />
              </div>
              <div>
                <p className="text-sm text-black">
                  <span className="font-medium text-black">Payment approved</span> for Apex Capital
                </p>
                <p className="text-xs text-black/60 mt-1">2 hours ago by John Smith</p>
              </div>
            </div>
            
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-[#007AFF]/10 flex items-center justify-center flex-shrink-0">
                <FileCheck className="w-4 h-4 text-[#007AFF]" />
              </div>
              <div>
                <p className="text-sm text-black">
                  <span className="font-medium text-black">Document verified</span> for Meridian Partners
                </p>
                <p className="text-xs text-black/60 mt-1">5 hours ago by System</p>
              </div>
            </div>
            
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-[#FF9500]/10 flex items-center justify-center flex-shrink-0">
                <Shield className="w-4 h-4 text-[#FF9500]" />
              </div>
              <div>
                <p className="text-sm text-black">
                  <span className="font-medium text-black">KYC review requested</span> for Thornwood Holdings
                </p>
                <p className="text-xs text-black/60 mt-1">1 day ago by Compliance Agent</p>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default ApprovalsCoverEnhanced;
