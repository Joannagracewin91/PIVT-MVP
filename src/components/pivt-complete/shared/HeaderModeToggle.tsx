/**
 * HeaderModeToggle - Persistent Mode Toggle for Header
 * 
 * A visually prominent toggle switch that sits in the header.
 * Shows current mode and allows seamless switching between Cover and Glass modes.
 * 
 * Design: [Cover ○━● Glass] style toggle
 */

import React from 'react';
import { motion } from 'framer-motion';
import { springConfig } from '@/lib/animations';
import { usePIVTStore, useMode } from '@/stores/pivtStore';
import { Eye, Layers } from 'lucide-react';

interface HeaderModeToggleProps {
  className?: string;
}

export const HeaderModeToggle: React.FC<HeaderModeToggleProps> = ({ className = '' }) => {
  const mode = useMode();
  const toggleMode = usePIVTStore((state) => state.toggleMode);
  
  const isCover = mode === 'cover';
  
  return (
    <motion.button
      onClick={toggleMode}
      className={`relative flex items-center gap-1 p-1 rounded-full transition-colors ${
        isCover
          ? 'bg-black/5 hover:bg-black/10'
          : 'bg-white/10 hover:bg-white/15'
      } ${className}`}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      transition={springConfig.standard}
      title={`Switch to ${isCover ? 'Glass' : 'Cover'} Mode (⌘G)`}
    >
      {/* Cover label */}
      <div 
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
          isCover 
            ? 'bg-black text-white' 
            : 'text-white/40'
        }`}
      >
        <Eye className="w-3.5 h-3.5" />
        <span>Cover</span>
      </div>
      
      {/* Glass label */}
      <div 
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
          !isCover 
            ? 'bg-[#05F4B7] text-black' 
            : isCover ? 'text-black/60' : 'text-white/40'
        }`}
      >
        <Layers className="w-3.5 h-3.5" />
        <span>Glass</span>
      </div>
    </motion.button>
  );
};

/**
 * Compact version for mobile/smaller screens
 */
export const HeaderModeToggleCompact: React.FC<{ className?: string }> = ({ className = '' }) => {
  const mode = useMode();
  const toggleMode = usePIVTStore((state) => state.toggleMode);
  
  const isCover = mode === 'cover';
  
  return (
    <motion.button
      onClick={toggleMode}
      className={`relative w-14 h-8 rounded-full transition-colors ${
        isCover
          ? 'bg-black/10'
          : 'bg-[#05F4B7]/20'
      } ${className}`}
      whileTap={{ scale: 0.95 }}
      transition={springConfig.standard}
      title={`Switch to ${isCover ? 'Glass' : 'Cover'} Mode (⌘G)`}
    >
      {/* Track */}
      <div className="absolute inset-1 rounded-full overflow-hidden">
        {/* Animated knob */}
        <motion.div
          className={`absolute top-0 w-6 h-6 rounded-full flex items-center justify-center shadow-sm ${
            isCover ? 'bg-black' : 'bg-[#05F4B7]'
          }`}
          animate={{
            x: isCover ? 0 : 20,
          }}
          transition={springConfig.standard}
        >
          {isCover ? (
            <Eye className="w-3.5 h-3.5 text-white" />
          ) : (
            <Layers className="w-3.5 h-3.5 text-black" />
          )}
        </motion.div>
      </div>
    </motion.button>
  );
};

export default HeaderModeToggle;
