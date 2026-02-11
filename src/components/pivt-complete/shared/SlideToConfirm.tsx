import React, { useState, useRef } from 'react';
import { motion, useMotionValue, useTransform, PanInfo } from 'framer-motion';
import { springConfig, calculateSlideResistance } from '@/lib/animations';
import { Check } from 'lucide-react';

interface SlideToConfirmProps {
  onConfirm: () => void;
  amount?: number;
  recipient?: string;
  disabled?: boolean;
  className?: string;
}

export const SlideToConfirm: React.FC<SlideToConfirmProps> = ({
  onConfirm,
  amount,
  recipient,
  disabled = false,
  className = '',
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const constraintsRef = useRef<HTMLDivElement>(null);
  
  const x = useMotionValue(0);
  const maxWidth = 300; // Adjust based on container width
  const threshold = 0.9; // 90% threshold
  
  // Calculate progress (0 to 1)
  const progress = useTransform(x, [0, maxWidth], [0, 1]);
  
  // Background fill gradient
  const backgroundGradient = useTransform(
    progress,
    [0, 0.5, 1],
    [
      'linear-gradient(90deg, rgba(0,200,83,0.1) 0%, rgba(0,200,83,0) 0%)',
      'linear-gradient(90deg, rgba(0,200,83,0.3) 0%, rgba(0,200,83,0) 50%)',
      'linear-gradient(90deg, rgba(0,200,83,0.5) 0%, rgba(0,200,83,0.2) 100%)',
    ]
  );
  
  // Handle scale for visual feedback
  const handleScale = useTransform(progress, [0, 0.8, 1], [1, 1.05, 1.1]);
  
  // Text opacity transitions
  const instructionOpacity = useTransform(progress, [0, 0.8], [1, 0]);
  const releaseOpacity = useTransform(progress, [0.8, 1], [0, 1]);
  
  const handleDragStart = () => {
    if (!disabled && !isComplete) {
      setIsDragging(true);
    }
  };
  
  const handleDrag = (event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (disabled || isComplete) return;
    
    const currentProgress = info.point.x / maxWidth;
    
    // Apply exponential resistance
    const resistance = calculateSlideResistance(currentProgress);
    
    // Haptic feedback simulation (would trigger actual haptics on mobile)
    if (currentProgress > 0.8 && currentProgress < 0.85) {
      // Trigger light haptic
      console.log('Haptic: light pulse');
    }
  };
  
  const handleDragEnd = (event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (disabled || isComplete) return;
    
    const currentProgress = info.point.x / maxWidth;
    
    setIsDragging(false);
    
    if (currentProgress >= threshold) {
      // Success - lock in and execute
      setIsComplete(true);
      x.set(maxWidth);
      
      // Play success sound (would trigger actual sound)
      console.log('Sound: vault lock thud');
      
      // Trigger heavy haptic
      console.log('Haptic: heavy pulse');
      
      // Execute callback after animation
      setTimeout(() => {
        onConfirm();
      }, 300);
    } else {
      // Snap back
      x.set(0);
    }
  };
  
  return (
    <div className={`relative ${className}`}>
      {/* Amount and recipient info */}
      {(amount || recipient) && (
        <div className="mb-3 text-center">
          {amount && (
            <p className="text-2xl font-semibold text-black pivt-financial-number">
              ${(amount / 1000000).toFixed(1)}M
            </p>
          )}
          {recipient && (
            <p className="text-sm text-black/60/60">{recipient}</p>
          )}
        </div>
      )}
      
      {/* Slider container */}
      <div
        ref={constraintsRef}
        className="relative h-16 rounded-2xl overflow-hidden"
        style={{
          background: isComplete
            ? '#00C853'
            : 'rgba(0, 0, 0, 0.05)',
        }}
      >
        {/* Animated background fill */}
        {!isComplete && (
          <motion.div
            className="absolute inset-0 pointer-events-none"
            style={{ background: backgroundGradient }}
          />
        )}
        
        {/* Instruction text */}
        {!isComplete && (
          <>
            <motion.div
              className="absolute inset-0 flex items-center justify-center pointer-events-none"
              style={{ opacity: instructionOpacity }}
            >
              <span className="text-sm font-medium text-black/60">
                Slide to confirm payment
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
        
        {/* Success state */}
        {isComplete && (
          <motion.div
            className="absolute inset-0 flex items-center justify-center"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={springConfig.lock}
          >
            <Check className="w-8 h-8 text-white" strokeWidth={3} />
          </motion.div>
        )}
        
        {/* Draggable handle */}
        {!isComplete && (
          <motion.div
            drag="x"
            dragConstraints={{ left: 0, right: maxWidth }}
            dragElastic={0.1}
            dragMomentum={false}
            onDragStart={handleDragStart}
            onDrag={handleDrag}
            onDragEnd={handleDragEnd}
            style={{
              x,
              scale: handleScale,
            }}
            transition={springConfig.heavy}
            className={`absolute left-2 top-2 w-12 h-12 rounded-xl bg-white shadow-lg flex items-center justify-center cursor-grab active:cursor-grabbing ${
              disabled ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            <motion.div
              animate={{
                x: isDragging ? [0, 3, 0] : 0,
              }}
              transition={{
                duration: 0.6,
                repeat: isDragging ? Infinity : 0,
                ease: 'easeInOut',
              }}
            >
              <span className="text-xl text-black">→</span>
            </motion.div>
          </motion.div>
        )}
      </div>
      
      {/* Helper text */}
      {disabled && (
        <p className="mt-2 text-xs text-center text-black/60">
          Complete flight check to enable
        </p>
      )}
    </div>
  );
};
