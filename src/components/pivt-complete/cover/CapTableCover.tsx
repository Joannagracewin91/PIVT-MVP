import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { springConfig } from '@/lib/animations';
import { 
  PieChart, Search, Filter, ChevronRight, Download, Upload, 
  Users, Building2, Briefcase, TrendingUp, BarChart3, Eye,
  FileSpreadsheet, Calculator, Layers, Target, ChevronDown
} from 'lucide-react';
import { PROJECT_ATLAS, PROJECT_BEACON, PROJECT_CIPHER } from '@/stores/enhancedDemoData';

interface CapTableCoverProps {
  selectedDeal: string;
  onSelectDeal: (dealId: string) => void;
  formatAmount: (n: number) => string;
  statusColor: (status: string) => string;
  onNavigate?: (section: string) => void;
}

const allDeals = [PROJECT_ATLAS, PROJECT_BEACON, PROJECT_CIPHER];

// Color palette for ownership visualization
const ownershipColors = [
  '#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444', 
  '#06b6d4', '#ec4899', '#84cc16', '#f97316', '#6366f1'
];

export const CapTableCover: React.FC<CapTableCoverProps> = ({
  selectedDeal,
  onSelectDeal,
  formatAmount,
  statusColor,
  onNavigate,
}) => {
  const [activeDeal, setActiveDeal] = useState<string>('atlas');
  const [viewMode, setViewMode] = useState<'summary' | 'detailed' | 'waterfall'>('summary');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStakeholder, setSelectedStakeholder] = useState<string | null>(null);
  const [expandedType, setExpandedType] = useState<string | null>(null);

  const currentDeal = useMemo(() => 
    allDeals.find(d => d.code.toLowerCase() === activeDeal) || PROJECT_ATLAS,
    [activeDeal]
  );
  
  const capTable = currentDeal.capTable || [];
  
  // Calculate ownership summary by type
  const ownershipByType = useMemo(() => {
    return capTable.reduce((acc, entry) => {
      const type = entry.type || 'other';
      if (!acc[type]) acc[type] = { shares: 0, percentage: 0, count: 0, entries: [] };
      acc[type].shares += entry.shares || 0;
      acc[type].percentage += entry.ownershipPercentage || 0;
      acc[type].count += 1;
      acc[type].entries.push(entry);
      return acc;
    }, {} as Record<string, { shares: number; percentage: number; count: number; entries: typeof capTable }>);
  }, [capTable]);

  const totalShares = capTable.reduce((sum, e) => sum + (e.shares || 0), 0);
  const totalStakeholders = capTable.length;

  // Filter cap table entries
  const filteredEntries = useMemo(() => 
    capTable.filter(entry =>
      entry.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      entry.type?.toLowerCase().includes(searchQuery.toLowerCase())
    ),
    [capTable, searchQuery]
  );

  const typeLabels: Record<string, string> = {
    founder: 'Founders',
    executive: 'Executives',
    employee: 'Employees',
    institutional: 'Institutional Investors',
    strategic: 'Strategic Investors',
    angel: 'Angel Investors',
    esop: 'Employee Stock Options',
    other: 'Other'
  };

  const typeIcons: Record<string, React.ReactNode> = {
    founder: <Users className="w-4 h-4" />,
    executive: <Briefcase className="w-4 h-4" />,
    employee: <Users className="w-4 h-4" />,
    institutional: <Building2 className="w-4 h-4" />,
    strategic: <Target className="w-4 h-4" />,
    angel: <TrendingUp className="w-4 h-4" />,
    esop: <Layers className="w-4 h-4" />,
    other: <BarChart3 className="w-4 h-4" />
  };

  return (
    <div className="h-full overflow-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-black">Cap Table Management</h1>
          <p className="text-black/60 mt-1">
            {totalStakeholders} stakeholders · {Object.keys(ownershipByType).length} ownership classes · {currentDeal.name}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-4 py-2.5 bg-white border border-black/10 rounded-xl text-sm font-medium hover:bg-black/5 transition-colors">
            <Upload className="w-4 h-4" />
            Import
          </button>
          <button className="flex items-center gap-2 px-4 py-2.5 bg-white border border-black/10 rounded-xl text-sm font-medium hover:bg-black/5 transition-colors">
            <Download className="w-4 h-4" />
            Export
          </button>
          <button className="flex items-center gap-2 px-4 py-2.5 bg-black text-white rounded-xl text-sm font-medium hover:bg-black/90 transition-colors">
            <Calculator className="w-4 h-4" />
            Run Scenario
          </button>
        </div>
      </div>

      {/* Deal Selector */}
      <div className="flex gap-3">
        {allDeals.filter(d => d.capTable && d.capTable.length > 0).map((deal, idx) => (
          <motion.button
            key={deal.code}
            onClick={() => setActiveDeal(deal.code.toLowerCase())}
            className={`flex-1 p-4 rounded-xl border-2 transition-all ${
              activeDeal === deal.code.toLowerCase()
                ? 'border-black bg-black/5'
                : 'border-black/10 bg-white hover:border-black/30'
            }`}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
          >
            <div className="flex items-center justify-between">
              <div className="text-left">
                <div className="text-xs text-black/50 font-medium">Project {deal.code}</div>
                <div className="text-lg font-semibold text-black">{deal.name}</div>
              </div>
              <div className="text-right">
                <div className="text-xs text-black/50">{deal.capTable?.length || 0} stakeholders</div>
                <div className="text-sm font-medium text-black">${(deal.totalValue / 1000000).toFixed(1)}M</div>
              </div>
            </div>
          </motion.button>
        ))}
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-black/10 p-4">
          <div className="flex items-center gap-2 text-black/50 text-sm mb-2">
            <Users className="w-4 h-4" />
            Total Stakeholders
          </div>
          <div className="text-2xl font-semibold text-black">{totalStakeholders}</div>
        </div>
        <div className="bg-white rounded-xl border border-black/10 p-4">
          <div className="flex items-center gap-2 text-black/50 text-sm mb-2">
            <PieChart className="w-4 h-4" />
            Total Shares
          </div>
          <div className="text-2xl font-semibold text-black">{totalShares.toLocaleString()}</div>
        </div>
        <div className="bg-white rounded-xl border border-black/10 p-4">
          <div className="flex items-center gap-2 text-black/50 text-sm mb-2">
            <Building2 className="w-4 h-4" />
            Ownership Classes
          </div>
          <div className="text-2xl font-semibold text-black">{Object.keys(ownershipByType).length}</div>
        </div>
        <div className="bg-white rounded-xl border border-black/10 p-4">
          <div className="flex items-center gap-2 text-black/50 text-sm mb-2">
            <TrendingUp className="w-4 h-4" />
            Deal Value
          </div>
          <div className="text-2xl font-semibold text-black">${(currentDeal.totalValue / 1000000).toFixed(1)}M</div>
        </div>
      </div>

      {/* Search and Filter */}
      <div className="flex items-center gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-black/40" />
          <input
            type="text"
            placeholder="Search stakeholders..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-black/10 rounded-xl text-sm focus:outline-none focus:border-black/30"
          />
        </div>
        <div className="flex items-center gap-2">
          {['summary', 'detailed', 'waterfall'].map((mode) => (
            <button
              key={mode}
              onClick={() => setViewMode(mode as typeof viewMode)}
              className={`px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                viewMode === mode
                  ? 'bg-black text-white'
                  : 'bg-white border border-black/10 text-black hover:bg-black/5'
              }`}
            >
              {mode.charAt(0).toUpperCase() + mode.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Ownership by Type */}
      <div className="grid grid-cols-2 gap-6">
        {/* Pie Chart Visualization */}
        <div className="bg-white rounded-xl border border-black/10 p-6">
          <h3 className="text-lg font-semibold text-black mb-4">Ownership Distribution</h3>
          <div className="relative w-48 h-48 mx-auto">
            <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
              {Object.entries(ownershipByType).reduce((acc, [type, data], idx) => {
                const startAngle = acc.offset;
                const angle = (data.percentage / 100) * 360;
                const endAngle = startAngle + angle;
                
                const x1 = 50 + 40 * Math.cos((startAngle * Math.PI) / 180);
                const y1 = 50 + 40 * Math.sin((startAngle * Math.PI) / 180);
                const x2 = 50 + 40 * Math.cos((endAngle * Math.PI) / 180);
                const y2 = 50 + 40 * Math.sin((endAngle * Math.PI) / 180);
                
                const largeArc = angle > 180 ? 1 : 0;
                
                acc.elements.push(
                  <path
                    key={type}
                    d={`M 50 50 L ${x1} ${y1} A 40 40 0 ${largeArc} 1 ${x2} ${y2} Z`}
                    fill={ownershipColors[idx % ownershipColors.length]}
                    className="hover:opacity-80 cursor-pointer transition-opacity"
                    onClick={() => setExpandedType(expandedType === type ? null : type)}
                  />
                );
                
                acc.offset = endAngle;
                return acc;
              }, { elements: [] as React.ReactNode[], offset: 0 }).elements}
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <div className="text-2xl font-bold text-black">{totalStakeholders}</div>
                <div className="text-xs text-black/50">Stakeholders</div>
              </div>
            </div>
          </div>
          
          {/* Legend */}
          <div className="mt-4 space-y-2">
            {Object.entries(ownershipByType).map(([type, data], idx) => (
              <div 
                key={type} 
                className={`flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors ${
                  expandedType === type ? 'bg-black/5' : 'hover:bg-black/5'
                }`}
                onClick={() => setExpandedType(expandedType === type ? null : type)}
              >
                <div className="flex items-center gap-2">
                  <div 
                    className="w-3 h-3 rounded-full" 
                    style={{ backgroundColor: ownershipColors[idx % ownershipColors.length] }}
                  />
                  <span className="text-sm text-black">{typeLabels[type] || type}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-black">{data.percentage.toFixed(1)}%</span>
                  <ChevronDown className={`w-4 h-4 text-black/40 transition-transform ${expandedType === type ? 'rotate-180' : ''}`} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Stakeholder List */}
        <div className="bg-white rounded-xl border border-black/10 p-6">
          <h3 className="text-lg font-semibold text-black mb-4">
            {expandedType ? `${typeLabels[expandedType] || expandedType} (${ownershipByType[expandedType]?.count || 0})` : 'All Stakeholders'}
          </h3>
          <div className="space-y-2 max-h-[400px] overflow-auto">
            {(expandedType ? ownershipByType[expandedType]?.entries || [] : filteredEntries).map((entry, idx) => (
              <motion.div
                key={entry.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.02 }}
                className={`p-3 rounded-lg border transition-all cursor-pointer ${
                  selectedStakeholder === entry.id
                    ? 'border-black bg-black/5'
                    : 'border-black/10 hover:border-black/30'
                }`}
                onClick={() => setSelectedStakeholder(selectedStakeholder === entry.id ? null : entry.id)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-black/10 flex items-center justify-center">
                      {typeIcons[entry.type] || <Users className="w-4 h-4" />}
                    </div>
                    <div>
                      <div className="font-medium text-black text-sm">{entry.name}</div>
                      <div className="text-xs text-black/50">{entry.securityType?.replace('_', ' ').toUpperCase() || 'Common'}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-medium text-black text-sm">{entry.ownershipPercentage?.toFixed(2)}%</div>
                    <div className="text-xs text-black/50">{(entry.shares || 0).toLocaleString()} shares</div>
                  </div>
                </div>
                
                <AnimatePresence>
                  {selectedStakeholder === entry.id && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="mt-3 pt-3 border-t border-black/10"
                    >
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <span className="text-black/50">Legal Name:</span>
                          <span className="ml-2 text-black">{entry.legalName || entry.name}</span>
                        </div>
                        <div>
                          <span className="text-black/50">Type:</span>
                          <span className="ml-2 text-black">{typeLabels[entry.type] || entry.type}</span>
                        </div>
                        <div>
                          <span className="text-black/50">Vesting:</span>
                          <span className="ml-2 text-black">{entry.vestingSchedule || 'N/A'}</span>
                        </div>
                        <div>
                          <span className="text-black/50">Acquisition Date:</span>
                          <span className="ml-2 text-black">{entry.acquisitionDate || 'N/A'}</span>
                        </div>
                      </div>
                      <div className="flex gap-2 mt-3">
                        <button className="flex-1 px-3 py-1.5 bg-black/5 rounded-lg text-xs font-medium hover:bg-black/10 transition-colors">
                          View Details
                        </button>
                        <button className="flex-1 px-3 py-1.5 bg-black/5 rounded-lg text-xs font-medium hover:bg-black/10 transition-colors">
                          Edit
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Waterfall Preview */}
      {viewMode === 'waterfall' && currentDeal.waterfall && (
        <div className="bg-white rounded-xl border border-black/10 p-6">
          <h3 className="text-lg font-semibold text-black mb-4">Waterfall Distribution Preview</h3>
          <div className="space-y-3">
            {currentDeal.waterfall.map((tier, idx) => (
              <div key={tier.id || idx} className="flex items-center gap-4">
                <div className="w-8 h-8 rounded-full bg-black/10 flex items-center justify-center text-sm font-medium">
                  {idx + 1}
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium text-black">{tier.name}</span>
                    <span className="text-sm text-black/60">${((tier.amount || 0) / 1000000).toFixed(2)}M</span>
                  </div>
                  <div className="h-2 bg-black/10 rounded-full overflow-hidden">
                    <motion.div
                      className="h-full bg-black rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${tier.percentage || 0}%` }}
                      transition={{ duration: 0.5, delay: idx * 0.1 }}
                    />
                  </div>
                </div>
                <div className="text-sm font-medium text-black w-16 text-right">
                  {tier.percentage?.toFixed(1)}%
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default CapTableCover;
