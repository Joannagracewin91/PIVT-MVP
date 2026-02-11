/**
 * PIVT Discrepancy Summary Widget
 * Compact widget for embedding discrepancy status in other views
 */

import React from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  AlertOctagon,
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Shield,
  Zap,
} from 'lucide-react';
import { useDiscrepancyStore } from '@/stores/discrepancyStore';
import { Link } from 'react-router-dom';

interface DiscrepancySummaryWidgetProps {
  compact?: boolean;
  showLink?: boolean;
  onViewAll?: () => void;
}

export const DiscrepancySummaryWidget: React.FC<DiscrepancySummaryWidgetProps> = ({
  compact = false,
  showLink = true,
  onViewAll,
}) => {
  const { discrepancies, getStats, isScanning } = useDiscrepancyStore();
  const stats = getStats();

  const criticalDiscrepancies = Array.from(discrepancies.values())
    .filter(d => d.severity === 'critical' && !d.resolvedAt)
    .slice(0, 3);

  if (compact) {
    return (
      <div className="flex items-center gap-3 p-3 rounded-lg bg-zinc-900/50 border border-zinc-800">
        <div className={`p-2 rounded-lg ${stats.critical > 0 ? 'bg-red-500/20' : 'bg-emerald-500/20'}`}>
          {stats.critical > 0 ? (
            <AlertOctagon className="w-4 h-4 text-red-400" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          )}
        </div>
        <div className="flex-1">
          <div className="text-sm font-medium text-zinc-200">
            {stats.total === 0 ? 'No Discrepancies' : `${stats.total} Discrepancies`}
          </div>
          <div className="text-xs text-zinc-500">
            {stats.critical > 0 && <span className="text-red-400">{stats.critical} critical</span>}
            {stats.critical > 0 && stats.high > 0 && ' • '}
            {stats.high > 0 && <span className="text-orange-400">{stats.high} high</span>}
          </div>
        </div>
        {showLink && (
          <Link
            to="/deal-command"
            className="p-1.5 rounded hover:bg-zinc-800 text-zinc-500 hover:text-zinc-300 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </Link>
        )}
      </div>
    );
  }

  return (
    <div className="p-4 rounded-xl bg-zinc-900/50 border border-zinc-800">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-amber-400" />
          <h3 className="font-medium text-zinc-200">Document Verification</h3>
        </div>
        {showLink && (
          <button
            onClick={onViewAll}
            className="text-sm text-blue-400 hover:text-blue-300 transition-colors flex items-center gap-1"
          >
            View All <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-4 gap-2 mb-4">
        <StatBox count={stats.critical} label="Critical" color="red" />
        <StatBox count={stats.high} label="High" color="orange" />
        <StatBox count={stats.medium} label="Medium" color="yellow" />
        <StatBox count={stats.resolved} label="Resolved" color="emerald" />
      </div>

      {/* Critical Issues Preview */}
      {criticalDiscrepancies.length > 0 && (
        <div className="space-y-2">
          <div className="text-xs font-medium text-zinc-500 uppercase tracking-wider">
            Critical Issues
          </div>
          {criticalDiscrepancies.map(disc => (
            <motion.div
              key={disc.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex items-start gap-2 p-2 rounded-lg bg-red-500/10 border border-red-500/20"
            >
              <AlertOctagon className="w-4 h-4 text-red-400 mt-0.5 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="text-sm text-zinc-200 truncate">{disc.title}</div>
                <div className="text-xs text-zinc-500 truncate">{disc.description}</div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* All Clear State */}
      {stats.total === 0 && (
        <div className="flex items-center gap-3 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <div>
            <div className="text-sm font-medium text-emerald-400">All Clear</div>
            <div className="text-xs text-zinc-500">No discrepancies detected</div>
          </div>
        </div>
      )}

      {/* Scanning Indicator */}
      {isScanning && (
        <div className="flex items-center gap-2 mt-3 text-xs text-blue-400">
          <Zap className="w-3 h-3 animate-pulse" />
          Scanning documents...
        </div>
      )}
    </div>
  );
};

// Stat Box Component
const StatBox: React.FC<{ count: number; label: string; color: 'red' | 'orange' | 'yellow' | 'emerald' }> = ({
  count,
  label,
  color,
}) => {
  const colorClasses = {
    red: 'bg-red-500/10 border-red-500/20 text-red-400',
    orange: 'bg-orange-500/10 border-orange-500/20 text-orange-400',
    yellow: 'bg-yellow-500/10 border-yellow-500/20 text-yellow-400',
    emerald: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400',
  };

  return (
    <div className={`p-2 rounded-lg border text-center ${colorClasses[color]}`}>
      <div className="text-lg font-bold">{count}</div>
      <div className="text-xs text-zinc-500">{label}</div>
    </div>
  );
};

export default DiscrepancySummaryWidget;
