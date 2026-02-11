import React from 'react';
import { motion } from 'framer-motion';
import { Shield, ShieldCheck, ShieldAlert, Loader2 } from 'lucide-react';
import { springConfig } from '@/lib/animations';

export type ShieldStatus = 'checking' | 'verified' | 'flagged';

interface TrustShieldProps {
  status: ShieldStatus;
  label?: string;
  details?: string;
  onClick?: () => void;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const TrustShield: React.FC<TrustShieldProps> = ({
  status,
  label,
  details,
  onClick,
  size = 'md',
  className = '',
}) => {
  const sizeClasses = {
    sm: 'w-12 h-12',
    md: 'w-16 h-16',
    lg: 'w-24 h-24',
  };
  
  const iconSizes = {
    sm: 'w-6 h-6',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
  };
  
  const getColors = () => {
    switch (status) {
      case 'checking':
        return {
          bg: 'bg-gradient-to-br from-[#007AFF] to-[#00BFFF]',
          glow: '0 0 30px rgba(0, 122, 255, 0.4)',
          text: 'text-[#007AFF]',
        };
      case 'verified':
        return {
          bg: 'bg-gradient-to-br from-[#FFD700] to-[#FFA500]',
          glow: '0 0 30px rgba(255, 215, 0, 0.4)',
          text: 'text-[#FFD700]',
        };
      case 'flagged':
        return {
          bg: 'bg-gradient-to-br from-[#FF3B30] to-[#FF6B6B]',
          glow: '0 0 30px rgba(255, 59, 48, 0.4)',
          text: 'text-[#FF3B30]',
        };
    }
  };
  
  const colors = getColors();
  
  const ShieldIcon = () => {
    switch (status) {
      case 'checking':
        return (
          <div className="relative">
            <Shield className={`${iconSizes[size]} text-white`} />
            <motion.div
              className="absolute inset-0 flex items-center justify-center"
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
            >
              <Loader2 className={`${iconSizes[size]} text-white/50`} />
            </motion.div>
          </div>
        );
      case 'verified':
        return <ShieldCheck className={`${iconSizes[size]} text-white`} />;
      case 'flagged':
        return <ShieldAlert className={`${iconSizes[size]} text-white`} />;
    }
  };
  
  return (
    <motion.button
      onClick={onClick}
      disabled={!onClick}
      className={`flex flex-col items-center gap-2 ${onClick ? 'cursor-pointer' : 'cursor-default'} ${className}`}
      whileHover={onClick ? { scale: 1.05 } : {}}
      whileTap={onClick ? { scale: 0.95 } : {}}
      transition={springConfig.standard}
    >
      {/* Shield container */}
      <motion.div
        className={`${sizeClasses[size]} rounded-2xl ${colors.bg} flex items-center justify-center relative overflow-hidden`}
        style={{ boxShadow: colors.glow }}
        animate={
          status === 'checking'
            ? {
                boxShadow: [
                  '0 0 20px rgba(0, 122, 255, 0.3)',
                  '0 0 40px rgba(0, 122, 255, 0.5)',
                  '0 0 20px rgba(0, 122, 255, 0.3)',
                ],
              }
            : {}
        }
        transition={
          status === 'checking'
            ? { duration: 2, repeat: Infinity, ease: 'easeInOut' }
            : springConfig.standard
        }
      >
        {/* Shine effect for verified */}
        {status === 'verified' && (
          <motion.div
            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent"
            initial={{ x: '-100%' }}
            animate={{ x: '100%' }}
            transition={{
              duration: 2,
              repeat: Infinity,
              repeatDelay: 3,
              ease: 'easeInOut',
            }}
          />
        )}
        
        {/* Crack effect for flagged */}
        {status === 'flagged' && (
          <motion.svg
            className="absolute inset-0 w-full h-full"
            initial={{ opacity: 0, pathLength: 0 }}
            animate={{ opacity: 1, pathLength: 1 }}
            transition={{ duration: 0.5 }}
          >
            <motion.path
              d="M 50% 0 L 45% 30% L 55% 50% L 40% 70% L 50% 100%"
              stroke="rgba(0,0,0,0.3)"
              strokeWidth="2"
              fill="none"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.8, delay: 0.2 }}
            />
          </motion.svg>
        )}
        
        <ShieldIcon />
      </motion.div>
      
      {/* Label */}
      {label && (
        <span className={`text-sm font-medium ${colors.text}`}>{label}</span>
      )}
      
      {/* Details */}
      {details && (
        <span className="text-xs text-black/60/40 text-center max-w-[120px]">
          {details}
        </span>
      )}
    </motion.button>
  );
};

// Inline trust badge for compact display
interface TrustBadgeProps {
  status: ShieldStatus;
  label?: string;
  className?: string;
}

export const TrustBadge: React.FC<TrustBadgeProps> = ({
  status,
  label,
  className = '',
}) => {
  const getStyles = () => {
    switch (status) {
      case 'checking':
        return 'bg-[#007AFF]/10 text-[#007AFF] border-[#007AFF]/20';
      case 'verified':
        return 'bg-[#00C853]/10 text-[#00C853] border-[#00C853]/20';
      case 'flagged':
        return 'bg-[#FF3B30]/10 text-[#FF3B30] border-[#FF3B30]/20';
    }
  };
  
  const getIcon = () => {
    switch (status) {
      case 'checking':
        return <Loader2 className="w-3 h-3 animate-spin" />;
      case 'verified':
        return <ShieldCheck className="w-3 h-3" />;
      case 'flagged':
        return <ShieldAlert className="w-3 h-3" />;
    }
  };
  
  const getLabel = () => {
    if (label) return label;
    switch (status) {
      case 'checking':
        return 'Checking';
      case 'verified':
        return 'Verified';
      case 'flagged':
        return 'Flagged';
    }
  };
  
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={springConfig.standard}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-medium ${getStyles()} ${className}`}
    >
      {getIcon()}
      <span>{getLabel()}</span>
    </motion.div>
  );
};
