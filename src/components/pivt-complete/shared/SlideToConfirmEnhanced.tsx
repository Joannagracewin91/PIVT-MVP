import React, { useState, useRef, useEffect } from 'react';
import { motion, useMotionValue, useTransform, AnimatePresence } from 'framer-motion';
import { springConfig } from '@/lib/animations';
import { Check, ArrowRight, Loader2 } from 'lucide-react';

interface SlideToConfirmEnhancedProps {
  onConfirm: () => void;
  amount?: number;
  recipient?: string;
  disabled?: boolean;
  className?: string;
  confirmText?: string;
  processingText?: string;
  successText?: string;
}

export const SlideToConfirmEnhanced: React.FC<SlideToConfirmEnhancedProps> = ({
  onConfirm,
  amount,
  recipient,
  disabled = false,
  className = '',
  confirmText = 'Slide to confirm payment',
  processingText = 'Processing...',
  successText = 'Payment Confirmed!',
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(300);
  
  const x = useMotionValue(0);
  const handleSize = 48;
  const padding = 8;
  const maxDrag = containerWidth - handleSize - (padding * 2);
  const threshold = 0.85; // 85% threshold
  
  // Update container width on mount and resize
  useEffect(() => {
    const updateWidth = () => {
      if (containerRef.current) {
        setContainerWidth(containerRef.current.offsetWidth);
      }
    };
    updateWidth();
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);
  
  // Calculate progress (0 to 1)
  const progress = useTransform(x, [0, maxDrag], [0, 1]);
  
  // Background fill
  const fillWidth = useTransform(x, [0, maxDrag], [0, containerWidth]);
  
  // Text opacity transitions
  const instructionOpacity = useTransform(progress, [0, 0.5], [1, 0]);
  const releaseOpacity = useTransform(progress, [0.7, 0.9], [0, 1]);
  
  // Handle scale for visual feedback
  const handleScale = useTransform(progress, [0, 0.8, 1], [1, 1.05, 1.1]);
  
  // Glow effect
  const glowOpacity = useTransform(progress, [0.5, 1], [0, 0.5]);
  
  const handleDragStart = () => {
    if (!disabled && !isComplete && !isProcessing) {
      setIsDragging(true);
    }
  };
  
  // Double-click to confirm (fallback for demos)
  const handleDoubleClick = () => {
    if (disabled || isComplete || isProcessing) return;
    
    // Animate to end position
    x.set(maxDrag);
    setIsProcessing(true);
    
    // Simulate processing delay
    setTimeout(() => {
      setIsProcessing(false);
      setIsComplete(true);
      
      // Execute callback
      setTimeout(() => {
        onConfirm();
      }, 500);
    }, 1500);
  };
  
  const handleDragEnd = () => {
    if (disabled || isComplete || isProcessing) return;
    
    setIsDragging(false);
    const currentX = x.get();
    const currentProgress = currentX / maxDrag;
    
    if (currentProgress >= threshold) {
      // Success - lock in position
      x.set(maxDrag);
      setIsProcessing(true);
      
      // Simulate processing delay
      setTimeout(() => {
        setIsProcessing(false);
        setIsComplete(true);
        
        // Execute callback
        setTimeout(() => {
          onConfirm();
        }, 500);
      }, 1500);
    } else {
      // Snap back with spring animation
      x.set(0);
    }
  };

  // Reset function for external control
  const reset = () => {
    setIsComplete(false);
    setIsProcessing(false);
    x.set(0);
  };
  
  return (
    <div className={`relative ${className}`}>
      {/* Amount and recipient info */}
      {(amount !== undefined || recipient) && (
        <div className="mb-3 text-center">
          {amount !== undefined && (
            <p className="text-2xl font-semibold text-black pivt-financial-number">
              ${(amount / 1000000).toFixed(1)}M
            </p>
          )}
          {recipient && (
            <p className="text-sm text-black/60">{recipient}</p>
          )}
        </div>
      )}
      
      {/* Slider container */}
      <div
        ref={containerRef}
        onDoubleClick={handleDoubleClick}
        className="relative h-16 rounded-2xl overflow-hidden cursor-pointer"
        style={{
          background: isComplete
            ? '#00C853'
            : isProcessing
            ? '#007AFF'
            : 'rgba(0, 0, 0, 0.05)',
        }}
      >
        {/* Animated background fill */}
        {!isComplete && !isProcessing && (
          <motion.div
            className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#00C853]/30 to-[#00C853]/10 pointer-events-none"
            style={{ width: fillWidth }}
          />
        )}
        
        {/* Glow effect when near completion */}
        {!isComplete && !isProcessing && (
          <motion.div
            className="absolute inset-0 pointer-events-none"
            style={{
              opacity: glowOpacity,
              background: 'radial-gradient(circle at right, rgba(0,200,83,0.3) 0%, transparent 70%)',
            }}
          />
        )}
        
        {/* Instruction text */}
        {!isComplete && !isProcessing && (
          <>
            <motion.div
              className="absolute inset-0 flex items-center justify-center pointer-events-none"
              style={{ opacity: instructionOpacity }}
            >
              <span className="text-sm font-medium text-black/60 ml-12">
                {confirmText}
              </span>
            </motion.div>
            
            <motion.div
              className="absolute inset-0 flex items-center justify-center pointer-events-none"
              style={{ opacity: releaseOpacity }}
            >
              <span className="text-sm font-medium text-[#00C853]">
                Release to send
              </span>
            </motion.div>
          </>
        )}
        
        {/* Processing state */}
        {isProcessing && (
          <motion.div
            className="absolute inset-0 flex items-center justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <Loader2 className="w-6 h-6 text-white animate-spin mr-2" />
            <span className="text-sm font-medium text-white">{processingText}</span>
          </motion.div>
        )}
        
        {/* Success state */}
        <AnimatePresence>
          {isComplete && (
            <motion.div
              className="absolute inset-0 flex items-center justify-center"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={springConfig.lock}
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              >
                <Check className="w-8 h-8 text-white" strokeWidth={3} />
              </motion.div>
              <span className="text-sm font-medium text-white ml-2">{successText}</span>
            </motion.div>
          )}
        </AnimatePresence>
        
        {/* Draggable handle */}
        {!isComplete && !isProcessing && (
          <motion.div
            drag="x"
            dragConstraints={{ left: 0, right: maxDrag }}
            dragElastic={0}
            dragMomentum={false}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            style={{
              x,
              scale: handleScale,
            }}
            className={`absolute left-2 top-2 w-12 h-12 rounded-xl bg-white shadow-lg flex items-center justify-center cursor-grab active:cursor-grabbing select-none ${
              disabled ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            <motion.div
              animate={{
                x: isDragging ? 0 : [0, 4, 0],
              }}
              transition={{
                duration: 1.5,
                repeat: isDragging ? 0 : Infinity,
                ease: 'easeInOut',
              }}
            >
              <ArrowRight className="w-5 h-5 text-black" />
            </motion.div>
          </motion.div>
        )}
        
        {/* Shimmer effect on idle */}
        {!isComplete && !isProcessing && !isDragging && (
          <motion.div
            className="absolute inset-0 pointer-events-none"
            initial={{ x: '-100%' }}
            animate={{ x: '200%' }}
            transition={{
              duration: 2,
              repeat: Infinity,
              repeatDelay: 3,
              ease: 'easeInOut',
            }}
            style={{
              background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent)',
              width: '50%',
            }}
          />
        )}
      </div>
      
      {/* Helper text */}
      {disabled ? (
        <p className="mt-2 text-xs text-center text-black/60">
          Complete flight check to enable
        </p>
      ) : !isComplete && !isProcessing && (
        <p className="mt-2 text-xs text-center text-black/40">
          Drag to slide or double-click to confirm
        </p>
      )}
    </div>
  );
};

export default SlideToConfirmEnhanced;
