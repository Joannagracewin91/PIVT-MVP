import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, CheckCircle2, AlertCircle, X } from 'lucide-react';
import { springConfig } from '@/lib/animations';

export type IslandStatus = 'idle' | 'working' | 'success' | 'error';

interface DynamicIslandProps {
  status: IslandStatus;
  message?: string;
  onDismiss?: () => void;
  className?: string;
}

export const DynamicIsland: React.FC<DynamicIslandProps> = ({
  status,
  message,
  onDismiss,
  className = '',
}) => {
  const getIcon = () => {
    switch (status) {
      case 'working':
        return <Loader2 className="w-4 h-4 animate-spin" />;
      case 'success':
        return <CheckCircle2 className="w-4 h-4" />;
      case 'error':
        return <AlertCircle className="w-4 h-4" />;
      default:
        return null;
    }
  };
  
  const getColors = () => {
    switch (status) {
      case 'working':
        return 'bg-black/80 text-white';
      case 'success':
        return 'bg-[#00C853] text-white';
      case 'error':
        return 'bg-[#FF3B30] text-white';
      default:
        return 'bg-black/80 text-white';
    }
  };
  
  return (
    <AnimatePresence>
      {status !== 'idle' && (
        <motion.div
          initial={{ width: 0, opacity: 0, scale: 0.8 }}
          animate={{ width: 'auto', opacity: 1, scale: 1 }}
          exit={{ width: 0, opacity: 0, scale: 0.8 }}
          transition={springConfig.standard}
          className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 ${className}`}
        >
          <motion.div
            className={`flex items-center gap-2 px-4 py-2.5 rounded-full shadow-lg ${getColors()}`}
            layout
            transition={springConfig.standard}
          >
            {/* Icon */}
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={springConfig.standard}
            >
              {getIcon()}
            </motion.div>
            
            {/* Message */}
            {message && (
              <motion.span
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: 'auto' }}
                exit={{ opacity: 0, width: 0 }}
                transition={springConfig.standard}
                className="text-sm font-medium whitespace-nowrap"
              >
                {message}
              </motion.span>
            )}
            
            {/* Dismiss button (only for error state) */}
            {status === 'error' && onDismiss && (
              <motion.button
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={springConfig.standard}
                onClick={onDismiss}
                className="ml-2 p-1 rounded-full hover:bg-white/20 transition-colors"
              >
                <X className="w-3 h-3" />
              </motion.button>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

// Hook for managing Dynamic Island state
export const useDynamicIsland = () => {
  const [status, setStatus] = React.useState<IslandStatus>('idle');
  const [message, setMessage] = React.useState<string>('');
  
  const show = (newStatus: IslandStatus, newMessage: string, duration?: number) => {
    setStatus(newStatus);
    setMessage(newMessage);
    
    // Auto-dismiss success messages after duration
    if (newStatus === 'success' && duration) {
      setTimeout(() => {
        setStatus('idle');
        setMessage('');
      }, duration);
    }
  };
  
  const showWorking = (msg: string) => show('working', msg);
  const showSuccess = (msg: string, duration = 2000) => show('success', msg, duration);
  const showError = (msg: string) => show('error', msg);
  const dismiss = () => {
    setStatus('idle');
    setMessage('');
  };
  
  return {
    status,
    message,
    show,
    showWorking,
    showSuccess,
    showError,
    dismiss,
  };
};

// Activity Rail Component (bottom ticker)
interface ActivityRailProps {
  activities: Array<{
    id: string;
    icon: string;
    message: string;
    status: 'active' | 'complete';
  }>;
  className?: string;
}

export const ActivityRail: React.FC<ActivityRailProps> = ({
  activities,
  className = '',
}) => {
  if (activities.length === 0) return null;
  
  return (
    <motion.div
      initial={{ y: 100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 100, opacity: 0 }}
      transition={springConfig.standard}
      className={`fixed bottom-0 left-0 right-0 bg-black/80 backdrop-blur-lg border-t border-white/10 z-40 ${className}`}
    >
      <div className="max-w-7xl mx-auto px-6 py-3">
        <div className="flex items-center gap-6 overflow-x-auto scrollbar-hide">
          {activities.map((activity, index) => (
            <motion.div
              key={activity.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ ...springConfig.standard, delay: index * 0.1 }}
              className="flex items-center gap-2 whitespace-nowrap"
            >
              <span className="text-lg text-black">{activity.icon}</span>
              <span className="text-sm text-white/80">{activity.message}</span>
              {activity.status === 'active' && (
                <Loader2 className="w-3 h-3 text-white/60 animate-spin" />
              )}
              {activity.status === 'complete' && (
                <CheckCircle2 className="w-3 h-3 text-[#00C853]" />
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  );
};
