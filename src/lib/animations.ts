/**
 * PIVT Animation System - Spring Physics
 * 
 * DO NOT use default CSS ease-in-out. All interactions use Spring Physics.
 * Based on MANUS_DIRECTIVE.md specifications.
 */

import { Transition } from 'framer-motion';

export const springConfig = {
  // Standard interactions (cards, panels, buttons)
  standard: {
    type: 'spring' as const,
    stiffness: 300,
    damping: 30,
    mass: 1,
  },
  
  // Money-moving actions (heavy, precise)
  heavy: {
    type: 'spring' as const,
    stiffness: 200,
    damping: 25,
    mass: 1.5,
  },
  
  // Snap-back (failed slide, cancel)
  snapBack: {
    type: 'spring' as const,
    stiffness: 500,
    damping: 35,
    mass: 0.8,
  },
  
  // Success state (lock in)
  lock: {
    type: 'spring' as const,
    stiffness: 400,
    damping: 40,
    mass: 1,
  },

  // Mode transitions (Cover <-> Glass)
  modeTransition: {
    type: 'spring' as const,
    stiffness: 250,
    damping: 28,
    mass: 1.2,
  },

  // Smooth reveal
  reveal: {
    type: 'spring' as const,
    stiffness: 350,
    damping: 32,
    mass: 0.9,
  },
};

export const fadeInUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -20 },
  transition: springConfig.standard,
};

export const fadeIn = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: springConfig.standard,
};

export const scaleIn = {
  initial: { opacity: 0, scale: 0.95 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.95 },
  transition: springConfig.standard,
};

export const slideInRight = {
  initial: { opacity: 0, x: 100 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: 100 },
  transition: springConfig.standard,
};

export const slideInLeft = {
  initial: { opacity: 0, x: -100 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -100 },
  transition: springConfig.standard,
};

// Mode transition variants
export const modeTransitionVariants = {
  cover: {
    backgroundColor: '#F5F5F7',
    color: '#000000',
    transition: springConfig.modeTransition,
  },
  glass: {
    backgroundColor: '#0B0B0B',
    color: '#FFFFFF',
    transition: springConfig.modeTransition,
  },
};

// Shared element transition for expanding cards
export const expandCardVariants = {
  compact: {
    scale: 1,
    opacity: 1,
  },
  expanded: {
    scale: 1.02,
    opacity: 1,
    transition: springConfig.standard,
  },
};

// Slide-to-confirm resistance calculation
export const calculateSlideResistance = (progress: number): number => {
  // Exponential resistance: increases as user slides further
  return Math.pow(progress, 1.5);
};

// Haptic feedback patterns (for future implementation)
export const hapticPatterns = {
  light: 'light',
  medium: 'medium',
  heavy: 'heavy',
  success: 'success',
  warning: 'warning',
  error: 'error',
};

// Animation durations (in milliseconds)
export const durations = {
  fast: 150,
  normal: 300,
  slow: 500,
  verySlow: 800,
};

// Easing functions (for non-spring animations if needed)
export const easings = {
  easeOut: [0.0, 0.0, 0.2, 1],
  easeIn: [0.4, 0.0, 1, 1],
  easeInOut: [0.4, 0.0, 0.2, 1],
  sharp: [0.4, 0.0, 0.6, 1],
};
