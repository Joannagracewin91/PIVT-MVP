import React from 'react';
import { motion } from 'framer-motion';
import { useViewMode } from '@/contexts/ViewModeContext';
import { springConfig } from '@/lib/animations';
import { Eye, Layers } from 'lucide-react';

interface ModeToggleProps {
  className?: string;
  showLabel?: boolean;
}

export const ModeToggle: React.FC<ModeToggleProps> = ({ 
  className = '', 
  showLabel = false 
}) => {
  const { viewMode, toggleViewMode } = useViewMode();
  
  return (
    <motion.button
      onClick={toggleViewMode}
      className={`relative flex items-center gap-2 px-4 py-2 rounded-xl transition-colors ${
        viewMode === 'cover'
          ? 'bg-black/5 hover:bg-black/10'
          : 'bg-white/10 hover:bg-white/15'
      } ${className}`}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      transition={springConfig.standard}
      title={`Switch to ${viewMode === 'cover' ? 'Glass' : 'Cover'} Mode (⌘G)`}
    >
      {/* Icon container */}
      <div className="relative w-5 h-5">
        <motion.div
          initial={false}
          animate={{
            opacity: viewMode === 'cover' ? 1 : 0,
            scale: viewMode === 'cover' ? 1 : 0.5,
            rotate: viewMode === 'cover' ? 0 : 180,
          }}
          transition={springConfig.standard}
          className="absolute inset-0"
        >
          <Eye className="w-5 h-5" />
        </motion.div>
        
        <motion.div
          initial={false}
          animate={{
            opacity: viewMode === 'glass' ? 1 : 0,
            scale: viewMode === 'glass' ? 1 : 0.5,
            rotate: viewMode === 'glass' ? 0 : -180,
          }}
          transition={springConfig.standard}
          className="absolute inset-0"
        >
          <Layers className="w-5 h-5" />
        </motion.div>
      </div>
      
      {/* Label */}
      {showLabel && (
        <motion.span
          initial={false}
          animate={{ opacity: 1 }}
          className="text-sm font-medium"
        >
          {viewMode === 'cover' ? 'Glass Mode' : 'Cover Mode'}
        </motion.span>
      )}
      
      {/* Keyboard shortcut hint */}
      <span className="hidden lg:inline-flex items-center gap-1 ml-2 px-2 py-0.5 rounded bg-black/10 text-xs font-mono">
        <span>⌘</span>
        <span>G</span>
      </span>
    </motion.button>
  );
};

export const ModeToggleCompact: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { viewMode, toggleViewMode } = useViewMode();
  
  return (
    <motion.button
      onClick={toggleViewMode}
      className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
        viewMode === 'cover'
          ? 'bg-black/5 hover:bg-black/10'
          : 'bg-white/10 hover:bg-white/15'
      } ${className}`}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      transition={springConfig.standard}
      title={`Switch to ${viewMode === 'cover' ? 'Glass' : 'Cover'} Mode (⌘G)`}
    >
      <div className="relative w-5 h-5">
        <motion.div
          initial={false}
          animate={{
            opacity: viewMode === 'cover' ? 1 : 0,
            scale: viewMode === 'cover' ? 1 : 0.5,
            rotate: viewMode === 'cover' ? 0 : 180,
          }}
          transition={springConfig.standard}
          className="absolute inset-0"
        >
          <Eye className="w-5 h-5" />
        </motion.div>
        
        <motion.div
          initial={false}
          animate={{
            opacity: viewMode === 'glass' ? 1 : 0,
            scale: viewMode === 'glass' ? 1 : 0.5,
            rotate: viewMode === 'glass' ? 0 : -180,
          }}
          transition={springConfig.standard}
          className="absolute inset-0"
        >
          <Layers className="w-5 h-5" />
        </motion.div>
      </div>
    </motion.button>
  );
};
