/**
 * PIVT Discrepancy Detector Component
 * Visual interface for viewing and resolving cross-document discrepancies
 */

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle,
  AlertCircle,
  AlertOctagon,
  Info,
  Check,
  X,
  ChevronDown,
  ChevronRight,
  Search,
  Filter,
  RefreshCw,
  FileText,
  Users,
  DollarSign,
  Building,
  Percent,
  Copy,
  ExternalLink,
  Clock,
  CheckCircle2,
  XCircle,
  Loader2,
  Zap,
  Shield,
} from 'lucide-react';
import { useDiscrepancyStore, Discrepancy, DiscrepancySeverity, DiscrepancyCategory } from '@/stores/discrepancyStore';

// Severity config
const severityConfig: Record<DiscrepancySeverity, { 
  icon: React.ElementType; 
  color: string; 
  bgColor: string; 
  borderColor: string;
  label: string;
}> = {
  critical: {
    icon: AlertOctagon,
    color: 'text-red-400',
    bgColor: 'bg-red-500/10',
    borderColor: 'border-red-500/30',
    label: 'Critical',
  },
  high: {
    icon: AlertTriangle,
    color: 'text-orange-400',
    bgColor: 'bg-orange-500/10',
    borderColor: 'border-orange-500/30',
    label: 'High',
  },
  medium: {
    icon: AlertCircle,
    color: 'text-yellow-400',
    bgColor: 'bg-yellow-500/10',
    borderColor: 'border-yellow-500/30',
    label: 'Medium',
  },
  low: {
    icon: Info,
    color: 'text-blue-400',
    bgColor: 'bg-blue-500/10',
    borderColor: 'border-blue-500/30',
    label: 'Low',
  },
};

// Category config
const categoryConfig: Record<DiscrepancyCategory, {
  icon: React.ElementType;
  label: string;
}> = {
  name_mismatch: { icon: Users, label: 'Name Mismatch' },
  amount_mismatch: { icon: DollarSign, label: 'Amount Mismatch' },
  bank_inconsistency: { icon: Building, label: 'Bank Inconsistency' },
  waterfall_error: { icon: Percent, label: 'Waterfall Error' },
  missing_data: { icon: FileText, label: 'Missing Data' },
  duplicate_entry: { icon: Copy, label: 'Duplicate Entry' },
  ownership_mismatch: { icon: Percent, label: 'Ownership Mismatch' },
  calculation_error: { icon: AlertCircle, label: 'Calculation Error' },
};

// Discrepancy Card Component
interface DiscrepancyCardProps {
  discrepancy: Discrepancy;
  onResolve: (id: string, resolution: string) => void;
  onDismiss: (id: string) => void;
}

const DiscrepancyCard: React.FC<DiscrepancyCardProps> = ({
  discrepancy,
  onResolve,
  onDismiss,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [resolution, setResolution] = useState('');
  const [showResolveInput, setShowResolveInput] = useState(false);

  const severity = severityConfig[discrepancy.severity];
  const category = categoryConfig[discrepancy.category];
  const SeverityIcon = severity.icon;
  const CategoryIcon = category.icon;

  const handleResolve = () => {
    if (resolution.trim()) {
      onResolve(discrepancy.id, resolution);
      setShowResolveInput(false);
      setResolution('');
    }
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className={`
        rounded-xl border ${severity.borderColor} ${severity.bgColor}
        overflow-hidden transition-all
      `}
    >
      {/* Header */}
      <div
        className="flex items-start gap-3 p-4 cursor-pointer"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className={`p-2 rounded-lg ${severity.bgColor}`}>
          <SeverityIcon className={`w-5 h-5 ${severity.color}`} />
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className={`text-xs font-medium px-2 py-0.5 rounded ${severity.bgColor} ${severity.color}`}>
              {severity.label}
            </span>
            <span className="text-xs text-zinc-500 flex items-center gap-1">
              <CategoryIcon className="w-3 h-3" />
              {category.label}
            </span>
          </div>
          
          <h3 className="font-medium text-zinc-200">{discrepancy.title}</h3>
          <p className="text-sm text-zinc-400 mt-1 line-clamp-2">{discrepancy.description}</p>
        </div>
        
        <button className="p-1 text-zinc-500 hover:text-zinc-300 transition-colors">
          {isExpanded ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
        </button>
      </div>

      {/* Expanded Content */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="border-t border-zinc-800"
          >
            <div className="p-4 space-y-4">
              {/* Conflicting Values */}
              <div>
                <h4 className="text-sm font-medium text-zinc-400 mb-2">Conflicting Values</h4>
                <div className="space-y-2">
                  {discrepancy.entities.map((entity, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-3 p-3 rounded-lg bg-zinc-800/50"
                    >
                      <div className="flex-1">
                        <div className="text-xs text-zinc-500">{entity.source}</div>
                        <div className="text-sm text-zinc-200 font-mono">
                          {typeof entity.value === 'object' 
                            ? JSON.stringify(entity.value, null, 2)
                            : String(entity.value)
                          }
                        </div>
                      </div>
                      <button className="p-1.5 rounded hover:bg-zinc-700 text-zinc-500 hover:text-zinc-300 transition-colors">
                        <ExternalLink className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Suggested Resolution */}
              {discrepancy.suggestedResolution && (
                <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/20">
                  <div className="flex items-start gap-2">
                    <Zap className="w-4 h-4 text-blue-400 mt-0.5" />
                    <div>
                      <div className="text-xs font-medium text-blue-400 mb-1">Suggested Resolution</div>
                      <div className="text-sm text-zinc-300">{discrepancy.suggestedResolution}</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Resolution Input */}
              {showResolveInput ? (
                <div className="space-y-2">
                  <textarea
                    value={resolution}
                    onChange={(e) => setResolution(e.target.value)}
                    placeholder="Describe how this was resolved..."
                    className="w-full px-3 py-2 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-blue-500 resize-none"
                    rows={3}
                  />
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleResolve}
                      disabled={!resolution.trim()}
                      className="flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm transition-colors"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Mark Resolved
                    </button>
                    <button
                      onClick={() => setShowResolveInput(false)}
                      className="px-4 py-2 rounded-lg bg-zinc-700 hover:bg-zinc-600 text-zinc-300 text-sm transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setShowResolveInput(true)}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 text-sm transition-colors"
                  >
                    <Check className="w-4 h-4" />
                    Resolve
                  </button>
                  <button
                    onClick={() => onDismiss(discrepancy.id)}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-700/50 hover:bg-zinc-700 text-zinc-400 text-sm transition-colors"
                  >
                    <X className="w-4 h-4" />
                    Dismiss
                  </button>
                </div>
              )}

              {/* Metadata */}
              <div className="flex items-center gap-4 text-xs text-zinc-500">
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  Detected {discrepancy.createdAt.toLocaleString()}
                </span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

// Main Discrepancy Detector Component
export const DiscrepancyDetector: React.FC = () => {
  const {
    discrepancies,
    isScanning,
    lastScanAt,
    runFullScan,
    resolveDiscrepancy,
    dismissDiscrepancy,
    getStats,
  } = useDiscrepancyStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState<DiscrepancySeverity | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<DiscrepancyCategory | 'all'>('all');
  const [showResolved, setShowResolved] = useState(false);

  const stats = getStats();

  // Filter discrepancies
  const filteredDiscrepancies = useMemo(() => {
    let result = Array.from(discrepancies.values());
    
    // Filter by resolved status
    if (!showResolved) {
      result = result.filter(d => !d.resolvedAt);
    }
    
    // Filter by severity
    if (severityFilter !== 'all') {
      result = result.filter(d => d.severity === severityFilter);
    }
    
    // Filter by category
    if (categoryFilter !== 'all') {
      result = result.filter(d => d.category === categoryFilter);
    }
    
    // Filter by search
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(d =>
        d.title.toLowerCase().includes(query) ||
        d.description.toLowerCase().includes(query)
      );
    }
    
    // Sort by severity
    const severityOrder: Record<DiscrepancySeverity, number> = {
      critical: 0,
      high: 1,
      medium: 2,
      low: 3,
    };
    result.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);
    
    return result;
  }, [discrepancies, severityFilter, categoryFilter, searchQuery, showResolved]);

  return (
    <div className="h-full flex flex-col bg-zinc-950">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-gradient-to-br from-red-500/20 to-orange-500/20">
            <Shield className="w-6 h-6 text-red-400" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-zinc-100">Discrepancy Detector</h2>
            <p className="text-sm text-zinc-500">
              {stats.total} issues found across documents
            </p>
          </div>
        </div>

        <button
          onClick={() => runFullScan()}
          disabled={isScanning}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white transition-colors"
        >
          {isScanning ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <RefreshCw className="w-4 h-4" />
          )}
          {isScanning ? 'Scanning...' : 'Run Scan'}
        </button>
      </div>

      {/* Stats Bar */}
      <div className="flex items-center gap-4 px-6 py-3 border-b border-zinc-800 bg-zinc-900/50">
        <StatBadge
          label="Critical"
          count={stats.critical}
          color="red"
          onClick={() => setSeverityFilter(severityFilter === 'critical' ? 'all' : 'critical')}
          active={severityFilter === 'critical'}
        />
        <StatBadge
          label="High"
          count={stats.high}
          color="orange"
          onClick={() => setSeverityFilter(severityFilter === 'high' ? 'all' : 'high')}
          active={severityFilter === 'high'}
        />
        <StatBadge
          label="Medium"
          count={stats.medium}
          color="yellow"
          onClick={() => setSeverityFilter(severityFilter === 'medium' ? 'all' : 'medium')}
          active={severityFilter === 'medium'}
        />
        <StatBadge
          label="Low"
          count={stats.low}
          color="blue"
          onClick={() => setSeverityFilter(severityFilter === 'low' ? 'all' : 'low')}
          active={severityFilter === 'low'}
        />
        <div className="w-px h-6 bg-zinc-700" />
        <StatBadge
          label="Resolved"
          count={stats.resolved}
          color="emerald"
          onClick={() => setShowResolved(!showResolved)}
          active={showResolved}
        />
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 px-6 py-3 border-b border-zinc-800">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
          <input
            type="text"
            placeholder="Search discrepancies..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-blue-500"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as DiscrepancyCategory | 'all')}
          className="px-3 py-2 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-200 focus:outline-none focus:border-blue-500"
        >
          <option value="all">All Categories</option>
          {Object.entries(categoryConfig).map(([key, config]) => (
            <option key={key} value={key}>{config.label}</option>
          ))}
        </select>

        {lastScanAt && (
          <span className="text-xs text-zinc-500">
            Last scan: {lastScanAt.toLocaleTimeString()}
          </span>
        )}
      </div>

      {/* Discrepancy List */}
      <div className="flex-1 overflow-y-auto p-6">
        {filteredDiscrepancies.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            {stats.total === 0 ? (
              <>
                <CheckCircle2 className="w-16 h-16 text-emerald-500 mb-4" />
                <h3 className="text-lg font-medium text-zinc-200 mb-2">No Discrepancies Found</h3>
                <p className="text-sm text-zinc-500 max-w-md">
                  All documents are consistent. Run a scan after uploading new files to check for issues.
                </p>
              </>
            ) : (
              <>
                <Filter className="w-16 h-16 text-zinc-700 mb-4" />
                <h3 className="text-lg font-medium text-zinc-200 mb-2">No Matching Results</h3>
                <p className="text-sm text-zinc-500">
                  Try adjusting your filters or search query.
                </p>
              </>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <AnimatePresence>
              {filteredDiscrepancies.map(discrepancy => (
                <DiscrepancyCard
                  key={discrepancy.id}
                  discrepancy={discrepancy}
                  onResolve={resolveDiscrepancy}
                  onDismiss={dismissDiscrepancy}
                />
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
};

// Stat Badge Component
interface StatBadgeProps {
  label: string;
  count: number;
  color: 'red' | 'orange' | 'yellow' | 'blue' | 'emerald';
  onClick: () => void;
  active: boolean;
}

const StatBadge: React.FC<StatBadgeProps> = ({ label, count, color, onClick, active }) => {
  const colorClasses = {
    red: 'bg-red-500/20 text-red-400 border-red-500/30',
    orange: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
    yellow: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
    blue: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
    emerald: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  };

  return (
    <button
      onClick={onClick}
      className={`
        flex items-center gap-2 px-3 py-1.5 rounded-lg border transition-all
        ${active ? colorClasses[color] : 'bg-zinc-800/50 text-zinc-400 border-zinc-700 hover:border-zinc-600'}
      `}
    >
      <span className="text-sm font-medium">{count}</span>
      <span className="text-xs">{label}</span>
    </button>
  );
};

export default DiscrepancyDetector;
