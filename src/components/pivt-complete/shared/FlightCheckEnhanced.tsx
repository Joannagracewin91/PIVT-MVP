import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Loader2, AlertCircle, X, RefreshCw, Clock, Shield, Building2, Wallet, User } from 'lucide-react';
import { springConfig } from '@/lib/animations';

export type CheckStatus = 'pending' | 'checking' | 'verified' | 'failed';

export interface FlightCheckItem {
  id: string;
  label: string;
  status: CheckStatus;
  system?: string;
  provider?: string;
  details?: string;
  verifiedAt?: string;
  verificationId?: string;
  rawResponse?: Record<string, unknown>;
}

interface FlightCheckProps {
  checks: FlightCheckItem[];
  onCheckClick?: (checkId: string) => void;
  onReVerify?: (checkId: string) => void;
  className?: string;
  compact?: boolean;
}

// Verification detail modal
const VerificationDetailModal: React.FC<{
  check: FlightCheckItem;
  onClose: () => void;
  onReVerify?: (checkId: string) => void;
}> = ({ check, onClose, onReVerify }) => {
  const [isReVerifying, setIsReVerifying] = useState(false);

  const handleReVerify = async () => {
    setIsReVerifying(true);
    // Simulate re-verification
    await new Promise(resolve => setTimeout(resolve, 2000));
    setIsReVerifying(false);
    onReVerify?.(check.id);
  };

  const getProviderIcon = (provider?: string) => {
    switch (provider?.toLowerCase()) {
      case 'alloy':
        return <User className="w-5 h-5" />;
      case 'agent':
        return <Shield className="w-5 h-5" />;
      case 'certifid':
        return <Building2 className="w-5 h-5" />;
      case 'ledger':
        return <Wallet className="w-5 h-5" />;
      default:
        return <Check className="w-5 h-5" />;
    }
  };

  const getStatusBadge = (status: CheckStatus) => {
    switch (status) {
      case 'verified':
        return (
          <span className="px-3 py-1 bg-[#00C853]/10 text-[#00C853] rounded-full text-sm font-medium flex items-center gap-1">
            <Check className="w-4 h-4" /> Verified
          </span>
        );
      case 'pending':
        return (
          <span className="px-3 py-1 bg-yellow-500/10 text-yellow-600 rounded-full text-sm font-medium flex items-center gap-1">
            <Clock className="w-4 h-4" /> Pending
          </span>
        );
      case 'checking':
        return (
          <span className="px-3 py-1 bg-blue-500/10 text-blue-600 rounded-full text-sm font-medium flex items-center gap-1">
            <Loader2 className="w-4 h-4 animate-spin" /> Checking
          </span>
        );
      case 'failed':
        return (
          <span className="px-3 py-1 bg-red-500/10 text-red-600 rounded-full text-sm font-medium flex items-center gap-1">
            <AlertCircle className="w-4 h-4" /> Failed
          </span>
        );
    }
  };

  // Mock verification details based on check type
  const getVerificationDetails = (checkId: string) => {
    const details: Record<string, { title: string; fields: Array<{ label: string; value: string }> }> = {
      identity: {
        title: 'Identity Verification',
        fields: [
          { label: 'Full Name Match', value: '100% Match' },
          { label: 'Document Type', value: 'Passport' },
          { label: 'Document Number', value: '***-***-4521' },
          { label: 'Issuing Country', value: 'United States' },
          { label: 'Expiration', value: '2028-06-15' },
          { label: 'Liveness Check', value: 'Passed' },
          { label: 'Fraud Score', value: '0.02 (Low Risk)' },
        ],
      },
      compliance: {
        title: 'Compliance Screening',
        fields: [
          { label: 'AML Check', value: 'Clear' },
          { label: 'PEP Status', value: 'Not a PEP' },
          { label: 'Sanctions List', value: 'No matches' },
          { label: 'Adverse Media', value: 'No findings' },
          { label: 'Risk Rating', value: 'Low' },
          { label: 'Last Screened', value: new Date().toLocaleDateString() },
        ],
      },
      bank: {
        title: 'Bank Account Verification',
        fields: [
          { label: 'Account Holder', value: 'Name Matched' },
          { label: 'Bank Name', value: 'First National Bank' },
          { label: 'Account Type', value: 'Business Checking' },
          { label: 'Routing Number', value: '***-***-789' },
          { label: 'Account Number', value: '****-****-4521' },
          { label: 'Account Status', value: 'Active' },
          { label: 'Micro-deposit', value: 'Verified' },
        ],
      },
      funds: {
        title: 'Funds Reservation',
        fields: [
          { label: 'Reserved Amount', value: '$28,500,000.00' },
          { label: 'Source Account', value: 'Escrow Trust ****4521' },
          { label: 'Reservation ID', value: 'RES-2025-0119-001' },
          { label: 'Hold Type', value: 'Irrevocable' },
          { label: 'Expiration', value: '2025-01-25 5:00 PM EST' },
          { label: 'Ledger Balance', value: 'Confirmed' },
        ],
      },
    };
    return details[checkId] || { title: 'Verification Details', fields: [] };
  };

  const verificationDetails = getVerificationDetails(check.id);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        transition={springConfig.standard}
        className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[80vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 border-b border-black/5">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-black/5 flex items-center justify-center">
                {getProviderIcon(check.provider)}
              </div>
              <div>
                <h2 className="text-lg font-semibold text-black">{check.label}</h2>
                <p className="text-sm text-black/60">via {check.provider || check.system}</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-black/5 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-black/60" />
            </button>
          </div>
          
          <div className="mt-4 flex items-center justify-between">
            {getStatusBadge(check.status)}
            {check.verifiedAt && (
              <span className="text-xs text-black/60 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {new Date(check.verifiedAt).toLocaleString()}
              </span>
            )}
          </div>
        </div>

        {/* Verification Details */}
        <div className="p-6 overflow-y-auto max-h-[50vh]">
          <h3 className="text-sm font-semibold text-black/60 uppercase tracking-wide mb-4">
            {verificationDetails.title}
          </h3>
          
          <div className="space-y-3">
            {verificationDetails.fields.map((field, index) => (
              <motion.div
                key={field.label}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                className="flex items-center justify-between py-2 border-b border-black/5 last:border-0"
              >
                <span className="text-sm text-black/60">{field.label}</span>
                <span className="text-sm font-medium text-black">{field.value}</span>
              </motion.div>
            ))}
          </div>

          {/* Verification ID */}
          {check.verificationId && (
            <div className="mt-6 p-3 bg-black/5 rounded-lg">
              <p className="text-xs text-black/60">Verification ID</p>
              <p className="text-sm font-mono text-black">{check.verificationId}</p>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="p-6 border-t border-black/5 bg-black/[0.02]">
          <div className="flex gap-3">
            <button
              onClick={handleReVerify}
              disabled={isReVerifying}
              className="flex-1 py-3 px-4 bg-black text-white rounded-xl text-sm font-medium hover:bg-black/90 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isReVerifying ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Re-verifying...
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4" />
                  Re-verify
                </>
              )}
            </button>
            <button
              onClick={onClose}
              className="px-6 py-3 bg-black/5 text-black rounded-xl text-sm font-medium hover:bg-black/10 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

export const FlightCheckEnhanced: React.FC<FlightCheckProps> = ({
  checks,
  onCheckClick,
  onReVerify,
  className = '',
  compact = false,
}) => {
  const [selectedCheck, setSelectedCheck] = useState<FlightCheckItem | null>(null);
  
  const allVerified = checks.every(check => check.status === 'verified');
  const anyFailed = checks.some(check => check.status === 'failed');
  const verifiedCount = checks.filter(c => c.status === 'verified').length;
  
  const getStatusIcon = (status: CheckStatus) => {
    switch (status) {
      case 'verified':
        return <Check className="w-4 h-4 text-[#00C853]" strokeWidth={3} />;
      case 'checking':
        return <Loader2 className="w-4 h-4 text-[#007AFF] animate-spin" />;
      case 'failed':
        return <AlertCircle className="w-4 h-4 text-[#FF3B30]" />;
      default:
        return <div className="w-4 h-4 rounded-full border-2 border-black/20" />;
    }
  };
  
  const getStatusColor = (status: CheckStatus) => {
    switch (status) {
      case 'verified':
        return 'bg-[#00C853]/10 border-[#00C853]/20 hover:bg-[#00C853]/20';
      case 'checking':
        return 'bg-[#007AFF]/10 border-[#007AFF]/20';
      case 'failed':
        return 'bg-[#FF3B30]/10 border-[#FF3B30]/20 hover:bg-[#FF3B30]/20';
      default:
        return 'bg-black/5 border-black/10 hover:bg-black/10';
    }
  };

  const handleCheckClick = (check: FlightCheckItem) => {
    setSelectedCheck(check);
    onCheckClick?.(check.id);
  };

  // Compact mode - horizontal layout
  if (compact) {
    return (
      <>
        <div className={`${className}`}>
          {/* Header */}
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-black/60">
              Flight Check
            </h3>
            {allVerified && (
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={springConfig.standard}
                className="flex items-center gap-1 text-[#00C853] text-xs font-medium"
              >
                <Check className="w-3 h-3" strokeWidth={3} />
                <span>All Clear</span>
              </motion.div>
            )}
            {anyFailed && (
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={springConfig.standard}
                className="flex items-center gap-1 text-[#FF3B30] text-xs font-medium"
              >
                <AlertCircle className="w-3 h-3" />
                <span>Action Required</span>
              </motion.div>
            )}
          </div>
          
          {/* Compact checks grid - now clickable */}
          <div className="grid grid-cols-2 gap-2">
            {checks.map((check, index) => (
              <motion.button
                key={check.id}
                onClick={() => handleCheckClick(check)}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...springConfig.standard, delay: index * 0.03 }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className={`flex items-center gap-2 p-2.5 rounded-lg border cursor-pointer transition-all ${getStatusColor(check.status)}`}
              >
                {getStatusIcon(check.status)}
                <div className="flex-1 min-w-0 text-left">
                  <p className="text-xs font-medium text-black truncate">
                    {check.label}
                  </p>
                  <p className="text-[10px] text-black/60">
                    via {check.provider || check.system}
                  </p>
                </div>
                <span className="text-[10px] text-black/40">→</span>
              </motion.button>
            ))}
          </div>
          
          {/* Progress indicator */}
          <div className="mt-3 flex items-center gap-2">
            <div className="flex-1 h-1 bg-black/5 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${(verifiedCount / checks.length) * 100}%` }}
                transition={springConfig.standard}
                className="h-full bg-[#00C853] rounded-full"
              />
            </div>
            <span className="text-[10px] text-black/60">
              {verifiedCount}/{checks.length}
            </span>
          </div>
        </div>

        {/* Detail Modal */}
        <AnimatePresence>
          {selectedCheck && (
            <VerificationDetailModal
              check={selectedCheck}
              onClose={() => setSelectedCheck(null)}
              onReVerify={onReVerify}
            />
          )}
        </AnimatePresence>
      </>
    );
  }
  
  // Full mode - vertical layout
  return (
    <>
      <div className={`space-y-4 ${className}`}>
        {/* Header */}
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-black/60">
            Flight Check
          </h3>
          {allVerified && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={springConfig.standard}
              className="flex items-center gap-1.5 text-[#00C853] text-sm font-medium"
            >
              <Check className="w-4 h-4" strokeWidth={3} />
              <span>All Clear</span>
            </motion.div>
          )}
          {anyFailed && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={springConfig.standard}
              className="flex items-center gap-1.5 text-[#FF3B30] text-sm font-medium"
            >
              <AlertCircle className="w-4 h-4" />
              <span>Action Required</span>
            </motion.div>
          )}
        </div>
        
        {/* Checks list - now clickable with drill-down */}
        <div className="space-y-2">
          {checks.map((check, index) => (
            <motion.button
              key={check.id}
              onClick={() => handleCheckClick(check)}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ ...springConfig.standard, delay: index * 0.05 }}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              className={`w-full flex items-center justify-between p-4 rounded-xl border transition-all cursor-pointer ${getStatusColor(check.status)}`}
            >
              <div className="flex items-center gap-3">
                {/* Status icon */}
                <motion.div
                  initial={false}
                  animate={{
                    scale: check.status === 'verified' ? [1, 1.2, 1] : 1,
                  }}
                  transition={{ duration: 0.3 }}
                >
                  {getStatusIcon(check.status)}
                </motion.div>
                
                {/* Label and system */}
                <div className="text-left">
                  <p className="text-sm font-medium text-black">
                    {check.label}
                  </p>
                  {(check.system || check.provider) && (
                    <p className="text-xs text-black/60">
                      via {check.provider || check.system}
                    </p>
                  )}
                </div>
              </div>
              
              {/* Status badge and arrow */}
              <div className="flex items-center gap-3">
                {check.status === 'verified' && (
                  <span className="text-xs font-medium text-[#00C853]">
                    Verified
                  </span>
                )}
                {check.status === 'checking' && (
                  <span className="text-xs font-medium text-[#007AFF]">
                    Checking...
                  </span>
                )}
                {check.status === 'failed' && (
                  <span className="text-xs font-medium text-[#FF3B30]">
                    Failed
                  </span>
                )}
                {check.status === 'pending' && (
                  <span className="text-xs font-medium text-black/60">
                    Pending
                  </span>
                )}
                <span className="text-black/40">→</span>
              </div>
            </motion.button>
          ))}
        </div>
        
        {/* Progress bar */}
        <div className="pt-2">
          <div className="h-1.5 bg-black/5 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{
                width: `${(verifiedCount / checks.length) * 100}%`,
              }}
              transition={springConfig.standard}
              className="h-full bg-gradient-to-r from-[#00C853] to-[#00FFC2] rounded-full"
            />
          </div>
          <div className="flex items-center justify-between mt-2">
            <span className="text-xs text-black/60">
              {verifiedCount} of {checks.length} verified
            </span>
            <span className="text-xs text-blue-600 cursor-pointer hover:underline">
              Click any check for details
            </span>
          </div>
        </div>
      </div>

      {/* Detail Modal */}
      <AnimatePresence>
        {selectedCheck && (
          <VerificationDetailModal
            check={selectedCheck}
            onClose={() => setSelectedCheck(null)}
            onReVerify={onReVerify}
          />
        )}
      </AnimatePresence>
    </>
  );
};

export default FlightCheckEnhanced;
