/**
 * Real-Time Verification Progress Gauge
 * Live closing readiness visualization - the screenshot PMs send to partners
 */

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle2,
  AlertTriangle,
  Clock,
  Users,
  CreditCard,
  FileText,
  Shield,
  TrendingUp,
  AlertCircle,
  ChevronRight,
  Zap,
  Calendar,
  Target,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';

// Progress category
interface ProgressCategory {
  id: string;
  label: string;
  icon: React.ReactNode;
  completed: number;
  total: number;
  status: 'complete' | 'in_progress' | 'blocked' | 'not_started';
  blockers?: string[];
  trend?: 'up' | 'down' | 'stable';
  lastActivity?: Date;
}

// Blocker item
interface Blocker {
  id: string;
  category: string;
  description: string;
  severity: 'critical' | 'high' | 'medium';
  entity?: string;
  daysBlocked: number;
  action?: string;
}

// Props
interface VerificationProgressGaugeProps {
  dealName?: string;
  categories?: ProgressCategory[];
  blockers?: Blocker[];
  targetCloseDate?: Date;
  onCategoryClick?: (categoryId: string) => void;
  onBlockerClick?: (blockerId: string) => void;
  compact?: boolean;
}

// Calculate time estimate based on current pace
function calculateTimeEstimate(
  categories: ProgressCategory[],
  targetDate?: Date
): { days: number; confidence: 'high' | 'medium' | 'low'; onTrack: boolean } {
  const totalItems = categories.reduce((sum, c) => sum + c.total, 0);
  const completedItems = categories.reduce((sum, c) => sum + c.completed, 0);
  const remainingItems = totalItems - completedItems;
  
  // Assume average of 3 items per day based on historical data
  const itemsPerDay = 3;
  const estimatedDays = Math.ceil(remainingItems / itemsPerDay);
  
  // Check if we have blockers
  const hasBlockers = categories.some(c => c.status === 'blocked');
  
  // Calculate confidence
  let confidence: 'high' | 'medium' | 'low' = 'high';
  if (hasBlockers) confidence = 'low';
  else if (remainingItems > 10) confidence = 'medium';
  
  // Check if on track for target date
  let onTrack = true;
  if (targetDate) {
    const daysUntilTarget = Math.ceil((targetDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    onTrack = estimatedDays <= daysUntilTarget;
  }
  
  return { days: estimatedDays, confidence, onTrack };
}

// Animated progress ring
const ProgressRing: React.FC<{
  progress: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
}> = ({ progress, size = 200, strokeWidth = 12, color = '#3b82f6' }) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (progress / 100) * circumference;
  
  // Determine color based on progress
  const getColor = () => {
    if (progress >= 90) return '#10b981'; // emerald
    if (progress >= 70) return '#3b82f6'; // blue
    if (progress >= 50) return '#f59e0b'; // amber
    return '#ef4444'; // red
  };
  
  return (
    <div className="relative" style={{ width: size, height: size }}>
      {/* Background ring */}
      <svg className="absolute" width={size} height={size}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-zinc-800"
        />
      </svg>
      
      {/* Progress ring */}
      <svg className="absolute -rotate-90" width={size} height={size}>
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={getColor()}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.5, ease: 'easeOut' }}
        />
      </svg>
      
      {/* Glow effect */}
      <svg className="absolute -rotate-90 blur-sm opacity-50" width={size} height={size}>
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={getColor()}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.5, ease: 'easeOut' }}
        />
      </svg>
      
      {/* Center content */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span
          className="text-4xl font-bold text-zinc-100"
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5, duration: 0.5 }}
        >
          {Math.round(progress)}%
        </motion.span>
        <span className="text-sm text-zinc-500">Ready to Close</span>
      </div>
    </div>
  );
};

// Category progress bar
const CategoryProgressBar: React.FC<{
  category: ProgressCategory;
  onClick?: () => void;
}> = ({ category, onClick }) => {
  const percentage = category.total > 0 ? (category.completed / category.total) * 100 : 0;
  
  const statusColors = {
    complete: 'bg-emerald-500',
    in_progress: 'bg-blue-500',
    blocked: 'bg-red-500',
    not_started: 'bg-zinc-600',
  };
  
  return (
    <button
      onClick={onClick}
      className="w-full p-3 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-zinc-700 transition-all group"
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className={`p-1.5 rounded ${
            category.status === 'complete' ? 'bg-emerald-500/20 text-emerald-400' :
            category.status === 'blocked' ? 'bg-red-500/20 text-red-400' :
            'bg-zinc-800 text-zinc-400'
          }`}>
            {category.icon}
          </div>
          <span className="text-sm font-medium text-zinc-300">{category.label}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-zinc-400">
            {category.completed}/{category.total}
          </span>
          {category.trend && (
            <span className={`text-xs ${
              category.trend === 'up' ? 'text-emerald-400' :
              category.trend === 'down' ? 'text-red-400' :
              'text-zinc-500'
            }`}>
              {category.trend === 'up' ? <ArrowUp className="w-3 h-3" /> :
               category.trend === 'down' ? <ArrowDown className="w-3 h-3" /> : null}
            </span>
          )}
          <ChevronRight className="w-4 h-4 text-zinc-600 group-hover:text-zinc-400 transition-colors" />
        </div>
      </div>
      
      {/* Progress bar */}
      <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
        <motion.div
          className={`h-full ${statusColors[category.status]} rounded-full`}
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 1, ease: 'easeOut' }}
        />
      </div>
      
      {/* Blockers indicator */}
      {category.blockers && category.blockers.length > 0 && (
        <div className="mt-2 flex items-center gap-1 text-xs text-red-400">
          <AlertCircle className="w-3 h-3" />
          {category.blockers.length} blocker{category.blockers.length > 1 ? 's' : ''}
        </div>
      )}
    </button>
  );
};

// Blocker card
const BlockerCard: React.FC<{
  blocker: Blocker;
  onClick?: () => void;
}> = ({ blocker, onClick }) => {
  const severityColors = {
    critical: 'border-l-red-500 bg-red-500/5',
    high: 'border-l-orange-500 bg-orange-500/5',
    medium: 'border-l-yellow-500 bg-yellow-500/5',
  };
  
  return (
    <button
      onClick={onClick}
      className={`w-full text-left p-3 rounded-lg border-l-4 ${severityColors[blocker.severity]} hover:bg-zinc-800/50 transition-colors`}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className={`text-xs font-medium px-1.5 py-0.5 rounded ${
              blocker.severity === 'critical' ? 'bg-red-500/20 text-red-400' :
              blocker.severity === 'high' ? 'bg-orange-500/20 text-orange-400' :
              'bg-yellow-500/20 text-yellow-400'
            }`}>
              {blocker.severity.toUpperCase()}
            </span>
            <span className="text-xs text-zinc-500">{blocker.category}</span>
          </div>
          <p className="text-sm text-zinc-300">{blocker.description}</p>
          {blocker.entity && (
            <p className="text-xs text-zinc-500 mt-1">Entity: {blocker.entity}</p>
          )}
        </div>
        <div className="text-right">
          <div className="text-xs text-zinc-500">{blocker.daysBlocked}d blocked</div>
          {blocker.action && (
            <div className="text-xs text-blue-400 mt-1">{blocker.action}</div>
          )}
        </div>
      </div>
    </button>
  );
};

// Default demo data
const DEFAULT_CATEGORIES: ProgressCategory[] = [
  {
    id: 'kyc',
    label: 'KYC Verification',
    icon: <Shield className="w-4 h-4" />,
    completed: 12,
    total: 15,
    status: 'in_progress',
    blockers: ['Missing W-9 for Innovation Ventures'],
    trend: 'up',
    lastActivity: new Date(Date.now() - 2 * 60 * 60 * 1000),
  },
  {
    id: 'wire',
    label: 'Wire Instructions',
    icon: <CreditCard className="w-4 h-4" />,
    completed: 14,
    total: 15,
    status: 'in_progress',
    trend: 'up',
    lastActivity: new Date(Date.now() - 30 * 60 * 1000),
  },
  {
    id: 'discrepancies',
    label: 'Discrepancies Resolved',
    icon: <AlertTriangle className="w-4 h-4" />,
    completed: 3,
    total: 6,
    status: 'blocked',
    blockers: ['Bank account mismatch - Sarah Chen', 'Name variation - M. Rodriguez'],
    trend: 'stable',
    lastActivity: new Date(Date.now() - 4 * 60 * 60 * 1000),
  },
  {
    id: 'documents',
    label: 'Documents Processed',
    icon: <FileText className="w-4 h-4" />,
    completed: 8,
    total: 8,
    status: 'complete',
    trend: 'stable',
    lastActivity: new Date(Date.now() - 24 * 60 * 60 * 1000),
  },
];

const DEFAULT_BLOCKERS: Blocker[] = [
  {
    id: 'b1',
    category: 'Bank Verification',
    description: 'Account number mismatch between cap table and wire instructions',
    severity: 'critical',
    entity: 'Sarah Chen',
    daysBlocked: 2,
    action: 'Request updated wire instructions',
  },
  {
    id: 'b2',
    category: 'KYC',
    description: 'Missing W-9 form',
    severity: 'high',
    entity: 'Innovation Ventures LLC',
    daysBlocked: 5,
    action: 'Send reminder email',
  },
  {
    id: 'b3',
    category: 'Discrepancy',
    description: 'Name variation needs manual verification',
    severity: 'medium',
    entity: 'Michael Rodriguez',
    daysBlocked: 1,
    action: 'Review in diff view',
  },
];

export const VerificationProgressGauge: React.FC<VerificationProgressGaugeProps> = ({
  dealName = 'TechCorp Acquisition',
  categories = DEFAULT_CATEGORIES,
  blockers = DEFAULT_BLOCKERS,
  targetCloseDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  onCategoryClick,
  onBlockerClick,
  compact = false,
}) => {
  const [animatedProgress, setAnimatedProgress] = useState(0);
  
  // Calculate overall progress
  const overallProgress = useMemo(() => {
    const totalItems = categories.reduce((sum, c) => sum + c.total, 0);
    const completedItems = categories.reduce((sum, c) => sum + c.completed, 0);
    return totalItems > 0 ? (completedItems / totalItems) * 100 : 0;
  }, [categories]);
  
  // Calculate time estimate
  const timeEstimate = useMemo(() => 
    calculateTimeEstimate(categories, targetCloseDate),
    [categories, targetCloseDate]
  );
  
  // Animate progress on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      setAnimatedProgress(overallProgress);
    }, 100);
    return () => clearTimeout(timer);
  }, [overallProgress]);
  
  // Count blockers by severity
  const blockerCounts = useMemo(() => ({
    critical: blockers.filter(b => b.severity === 'critical').length,
    high: blockers.filter(b => b.severity === 'high').length,
    medium: blockers.filter(b => b.severity === 'medium').length,
  }), [blockers]);
  
  if (compact) {
    return (
      <div className="p-4 rounded-xl bg-zinc-900 border border-zinc-800">
        <div className="flex items-center gap-4">
          <ProgressRing progress={animatedProgress} size={80} strokeWidth={8} />
          <div className="flex-1">
            <h3 className="font-semibold text-zinc-100">{dealName}</h3>
            <p className="text-sm text-zinc-400">
              {timeEstimate.days} days to close-ready
            </p>
            {blockerCounts.critical > 0 && (
              <p className="text-xs text-red-400 mt-1">
                {blockerCounts.critical} critical blocker{blockerCounts.critical > 1 ? 's' : ''}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }
  
  return (
    <div className="bg-zinc-950 rounded-2xl border border-zinc-800 overflow-hidden">
      {/* Header */}
      <div className="p-6 border-b border-zinc-800">
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-lg font-semibold text-zinc-100">Closing Readiness</h2>
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-zinc-500" />
            <span className="text-sm text-zinc-400">
              Target: {targetCloseDate.toLocaleDateString()}
            </span>
          </div>
        </div>
        <p className="text-sm text-zinc-500">{dealName}</p>
      </div>
      
      {/* Main progress section */}
      <div className="p-6">
        <div className="flex items-start gap-8">
          {/* Progress ring */}
          <div className="flex-shrink-0">
            <ProgressRing progress={animatedProgress} />
          </div>
          
          {/* Categories */}
          <div className="flex-1 space-y-3">
            {categories.map(category => (
              <CategoryProgressBar
                key={category.id}
                category={category}
                onClick={() => onCategoryClick?.(category.id)}
              />
            ))}
          </div>
        </div>
      </div>
      
      {/* Time estimate */}
      <div className="px-6 py-4 bg-zinc-900/50 border-t border-zinc-800">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${
              timeEstimate.onTrack ? 'bg-emerald-500/20' : 'bg-red-500/20'
            }`}>
              {timeEstimate.onTrack ? (
                <TrendingUp className="w-5 h-5 text-emerald-400" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-red-400" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-zinc-200">
                  Projected close-ready: {timeEstimate.days} days
                </span>
                <span className={`px-2 py-0.5 rounded text-xs ${
                  timeEstimate.confidence === 'high' ? 'bg-emerald-500/20 text-emerald-400' :
                  timeEstimate.confidence === 'medium' ? 'bg-yellow-500/20 text-yellow-400' :
                  'bg-red-500/20 text-red-400'
                }`}>
                  {timeEstimate.confidence} confidence
                </span>
              </div>
              <p className="text-xs text-zinc-500">
                {timeEstimate.onTrack 
                  ? 'On track to meet target close date'
                  : 'Behind schedule - action required'}
              </p>
            </div>
          </div>
          
          <div className="text-right">
            <div className="text-2xl font-bold text-zinc-100">
              {Math.round(100 - overallProgress)}%
            </div>
            <div className="text-xs text-zinc-500">remaining</div>
          </div>
        </div>
      </div>
      
      {/* Blockers section */}
      {blockers.length > 0 && (
        <div className="p-6 border-t border-zinc-800">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-medium text-zinc-200">
              Blockers ({blockers.length})
            </h3>
            <div className="flex items-center gap-2">
              {blockerCounts.critical > 0 && (
                <span className="px-2 py-0.5 rounded text-xs bg-red-500/20 text-red-400">
                  {blockerCounts.critical} critical
                </span>
              )}
              {blockerCounts.high > 0 && (
                <span className="px-2 py-0.5 rounded text-xs bg-orange-500/20 text-orange-400">
                  {blockerCounts.high} high
                </span>
              )}
            </div>
          </div>
          
          <div className="space-y-2">
            {blockers.map(blocker => (
              <BlockerCard
                key={blocker.id}
                blocker={blocker}
                onClick={() => onBlockerClick?.(blocker.id)}
              />
            ))}
          </div>
        </div>
      )}
      
      {/* Footer */}
      <div className="px-6 py-3 bg-zinc-900/30 border-t border-zinc-800 flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs text-zinc-500">
          <Zap className="w-3 h-3" />
          Last updated: {new Date().toLocaleTimeString()}
        </div>
        <button className="text-xs text-blue-400 hover:text-blue-300 transition-colors">
          View full report →
        </button>
      </div>
    </div>
  );
};

// Mini version for embedding
export const ProgressGaugeMini: React.FC<{
  progress: number;
  label?: string;
}> = ({ progress, label = 'Ready' }) => {
  return (
    <div className="flex items-center gap-2">
      <div className="relative w-10 h-10">
        <svg className="w-10 h-10 -rotate-90">
          <circle
            cx="20"
            cy="20"
            r="16"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            className="text-zinc-800"
          />
          <motion.circle
            cx="20"
            cy="20"
            r="16"
            fill="none"
            stroke={progress >= 70 ? '#10b981' : progress >= 40 ? '#f59e0b' : '#ef4444'}
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={100}
            initial={{ strokeDashoffset: 100 }}
            animate={{ strokeDashoffset: 100 - progress }}
            transition={{ duration: 1, ease: 'easeOut' }}
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-xs font-medium text-zinc-300">
          {Math.round(progress)}%
        </span>
      </div>
      <span className="text-xs text-zinc-500">{label}</span>
    </div>
  );
};

export default VerificationProgressGauge;
