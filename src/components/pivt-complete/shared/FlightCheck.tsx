import React from 'react';
import { motion } from 'framer-motion';
import { Check, Loader2, AlertCircle } from 'lucide-react';
import { springConfig } from '@/lib/animations';

export type CheckStatus = 'pending' | 'checking' | 'verified' | 'failed';

export interface FlightCheckItem {
  id: string;
  label: string;
  status: CheckStatus;
  system?: string;
  provider?: string;
  details?: string;
}

interface FlightCheckProps {
  checks: FlightCheckItem[];
  onCheckClick?: (checkId: string) => void;
  className?: string;
  compact?: boolean;
}

export const FlightCheck: React.FC<FlightCheckProps> = ({
  checks,
  onCheckClick,
  className = '',
  compact = false,
}) => {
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
        return 'bg-[#00C853]/10 border-[#00C853]/20';
      case 'checking':
        return 'bg-[#007AFF]/10 border-[#007AFF]/20';
      case 'failed':
        return 'bg-[#FF3B30]/10 border-[#FF3B30]/20';
      default:
        return 'bg-black/5 border-black/10';
    }
  };

  // Compact mode - horizontal layout
  if (compact) {
    return (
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
        
        {/* Compact checks grid */}
        <div className="grid grid-cols-2 gap-2">
          {checks.map((check, index) => (
            <motion.div
              key={check.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...springConfig.standard, delay: index * 0.03 }}
              className={`flex items-center gap-2 p-2.5 rounded-lg border ${getStatusColor(check.status)}`}
            >
              {getStatusIcon(check.status)}
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-black truncate">
                  {check.label}
                </p>
                <p className="text-[10px] text-black/60">
                  via {check.provider || check.system}
                </p>
              </div>
            </motion.div>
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
    );
  }
  
  // Full mode - vertical layout
  return (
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
      
      {/* Checks list */}
      <div className="space-y-2">
        {checks.map((check, index) => (
          <motion.button
            key={check.id}
            onClick={() => onCheckClick?.(check.id)}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ ...springConfig.standard, delay: index * 0.05 }}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
            className={`w-full flex items-center justify-between p-4 rounded-xl border transition-all ${getStatusColor(
              check.status
            )} ${onCheckClick ? 'cursor-pointer' : 'cursor-default'}`}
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
            
            {/* Status badge */}
            <div className="flex items-center gap-2">
              {check.details && (
                <span className="text-xs text-black/60">
                  {check.details}
                </span>
              )}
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
          {!allVerified && (
            <span className="text-xs text-black/60">
              {checks.length - verifiedCount} remaining
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

// Preset check configurations
export const defaultFlightChecks: FlightCheckItem[] = [
  {
    id: 'identity',
    label: 'Identity Verified',
    status: 'verified',
    system: 'Alloy',
    provider: 'Alloy',
  },
  {
    id: 'compliance',
    label: 'Compliance Cleared',
    status: 'verified',
    system: 'Agent',
    provider: 'Agent',
  },
  {
    id: 'bank',
    label: 'Bank Authenticated',
    status: 'verified',
    system: 'CertifID',
    provider: 'CertifID',
  },
  {
    id: 'funds',
    label: 'Funds Reserved',
    status: 'verified',
    system: 'Ledger',
    provider: 'Ledger',
  },
];
