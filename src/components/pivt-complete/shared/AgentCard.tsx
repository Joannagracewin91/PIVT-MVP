import React from 'react';
import { motion } from 'framer-motion';
import { springConfig } from '@/lib/animations';
import { Check, AlertCircle, Loader2, ChevronRight } from 'lucide-react';
import { SlideToConfirm } from './SlideToConfirm';
import { TrustBadge, ShieldStatus } from './TrustShield';

export type AgentType = 'diligence' | 'compliance' | 'paying';
export type AgentStatus = 'idle' | 'working' | 'ready' | 'complete' | 'blocked';

interface AgentInfo {
  type: AgentType;
  name: string;
  icon: string;
  color: string;
}

const agentConfig: Record<AgentType, AgentInfo> = {
  diligence: {
    type: 'diligence',
    name: 'Diligence Agent',
    icon: '🔍',
    color: '#007AFF',
  },
  compliance: {
    type: 'compliance',
    name: 'Compliance Agent',
    icon: '🛡️',
    color: '#00C853',
  },
  paying: {
    type: 'paying',
    name: 'Paying Agent',
    icon: '💸',
    color: '#FFD700',
  },
};

interface AgentCardProps {
  type: AgentType;
  status: AgentStatus;
  progress?: number;
  message?: string;
  action?: {
    type: 'payment' | 'approval' | 'review';
    amount?: number;
    recipient?: string;
    tranche?: string;
    confidence?: number;
  };
  verificationChain?: Array<{
    id: string;
    label: string;
    status: ShieldStatus;
  }>;
  onAction?: () => void;
  onDismiss?: () => void;
  className?: string;
}

export const AgentCard: React.FC<AgentCardProps> = ({
  type,
  status,
  progress = 0,
  message,
  action,
  verificationChain,
  onAction,
  onDismiss,
  className = '',
}) => {
  const agent = agentConfig[type];
  
  const getStatusColor = () => {
    switch (status) {
      case 'complete':
        return '#00C853';
      case 'ready':
        return '#007AFF';
      case 'working':
        return '#FF9500';
      case 'blocked':
        return '#FF3B30';
      default:
        return '#8E8E93';
    }
  };
  
  const getStatusIcon = () => {
    switch (status) {
      case 'complete':
        return <Check className="w-4 h-4" />;
      case 'ready':
        return <ChevronRight className="w-4 h-4" />;
      case 'working':
        return <Loader2 className="w-4 h-4 animate-spin" />;
      case 'blocked':
        return <AlertCircle className="w-4 h-4" />;
      default:
        return null;
    }
  };
  
  const formatAmount = (n: number) => {
    if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
    if (n >= 1e6) return `$${(n / 1e6).toFixed(1)}M`;
    if (n >= 1e3) return `$${(n / 1e3).toFixed(0)}K`;
    return `$${n.toLocaleString()}`;
  };
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={springConfig.standard}
      className={`bg-white rounded-2xl shadow-lg border border-black/5 overflow-hidden ${className}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-black/5">
        <div className="flex items-center gap-3">
          {/* Agent icon */}
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ backgroundColor: `${agent.color}15` }}
          >
            <span className="text-xl text-black">{agent.icon}</span>
          </div>
          
          {/* Agent name and status */}
          <div>
            <p className="text-sm font-medium text-black">
              {agent.name}
            </p>
            <div className="flex items-center gap-1.5">
              <div
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: getStatusColor() }}
              />
              <span
                className="text-xs font-medium capitalize"
                style={{ color: getStatusColor() }}
              >
                {status}
              </span>
            </div>
          </div>
        </div>
        
        {/* Status icon */}
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center"
          style={{
            backgroundColor: `${getStatusColor()}15`,
            color: getStatusColor(),
          }}
        >
          {getStatusIcon()}
        </div>
      </div>
      
      {/* Progress bar (for working status) */}
      {status === 'working' && (
        <div className="px-4 py-2 bg-black/[0.02]">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-black/60/40">
              {message || 'Processing...'}
            </span>
            <span className="text-xs font-medium text-black/60/60">
              {progress}%
            </span>
          </div>
          <div className="h-1.5 bg-black/10 rounded-full overflow-hidden">
            <motion.div
              className="h-full rounded-full"
              style={{ backgroundColor: agent.color }}
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={springConfig.standard}
            />
          </div>
        </div>
      )}
      
      {/* Action content (for ready status) */}
      {status === 'ready' && action && (
        <div className="p-4">
          {/* Proposed action */}
          {action.type === 'payment' && (
            <div className="mb-4">
              <p className="text-xs text-black/60/40 uppercase tracking-wide mb-2">
                Proposed Payment
              </p>
              <p className="text-3xl font-semibold pivt-financial-number text-black">
                {action.amount ? formatAmount(action.amount) : '$0'}
              </p>
              {action.recipient && (
                <p className="text-sm text-black/60/60 mt-1">
                  to {action.recipient}
                </p>
              )}
              {action.tranche && (
                <p className="text-xs text-black/60/40 mt-1">
                  Tranche: {action.tranche}
                </p>
              )}
            </div>
          )}
          
          {/* Verification chain */}
          {verificationChain && verificationChain.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
              {verificationChain.map((check) => (
                <TrustBadge
                  key={check.id}
                  status={check.status}
                  label={check.label}
                />
              ))}
            </div>
          )}
          
          {/* Confidence indicator */}
          {action.confidence !== undefined && (
            <div className="flex items-center gap-2 mb-4 p-2 bg-black/[0.02] rounded-lg">
              <span className="text-xs text-black/60/40">
                Confidence:
              </span>
              <div className="flex-1 h-1.5 bg-black/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#00C853] rounded-full"
                  style={{ width: `${action.confidence * 100}%` }}
                />
              </div>
              <span className="text-xs font-medium text-black/60/60">
                {Math.round(action.confidence * 100)}%
              </span>
            </div>
          )}
          
          {/* Slide to confirm */}
          {onAction && (
            <SlideToConfirm
              onConfirm={onAction}
              amount={action.amount}
              recipient={action.recipient}
            />
          )}
        </div>
      )}
      
      {/* Blocked message */}
      {status === 'blocked' && message && (
        <div className="p-4 bg-[#FF3B30]/5">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-[#FF3B30] flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-[#FF3B30]">Blocked</p>
              <p className="text-sm text-black/60/60 mt-1">
                {message}
              </p>
            </div>
          </div>
        </div>
      )}
      
      {/* Complete message */}
      {status === 'complete' && message && (
        <div className="p-4 bg-[#00C853]/5">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-[#00C853]" />
            <p className="text-sm text-[#00C853]">{message}</p>
          </div>
        </div>
      )}
    </motion.div>
  );
};

// Agent status dot for sidebar/compact display
interface AgentStatusDotProps {
  type: AgentType;
  status: AgentStatus;
  size?: 'sm' | 'md';
  showLabel?: boolean;
  className?: string;
}

export const AgentStatusDot: React.FC<AgentStatusDotProps> = ({
  type,
  status,
  size = 'md',
  showLabel = false,
  className = '',
}) => {
  const agent = agentConfig[type];
  
  const getStatusColor = () => {
    switch (status) {
      case 'complete':
        return '#00C853';
      case 'ready':
        return '#007AFF';
      case 'working':
        return '#FF9500';
      case 'blocked':
        return '#FF3B30';
      default:
        return '#8E8E93';
    }
  };
  
  const dotSize = size === 'sm' ? 'w-2 h-2' : 'w-3 h-3';
  
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <motion.div
        className={`${dotSize} rounded-full`}
        style={{ backgroundColor: getStatusColor() }}
        animate={
          status === 'working'
            ? { scale: [1, 1.2, 1], opacity: [1, 0.7, 1] }
            : {}
        }
        transition={
          status === 'working'
            ? { duration: 1.5, repeat: Infinity, ease: 'easeInOut' }
            : {}
        }
      />
      {showLabel && (
        <span className="text-xs text-black/60/60">
          {agent.name}
        </span>
      )}
    </div>
  );
};
