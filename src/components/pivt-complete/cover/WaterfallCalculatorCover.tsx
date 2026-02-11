import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { springConfig } from '@/lib/animations';
import { 
  Calculator, ChevronRight, ChevronDown, DollarSign, Users, 
  TrendingUp, Layers, Play, Download, Settings, RefreshCw,
  BarChart3, PieChart, ArrowRight, Zap
} from 'lucide-react';
import { PROJECT_ATLAS, PROJECT_BEACON, PROJECT_CIPHER } from '@/stores/enhancedDemoData';

interface WaterfallCalculatorCoverProps {
  selectedDeal: string;
  onSelectDeal: (dealId: string) => void;
  formatAmount: (n: number) => string;
  statusColor: (status: string) => string;
  onNavigate?: (section: string) => void;
}

const allDeals = [PROJECT_ATLAS, PROJECT_BEACON, PROJECT_CIPHER];

// Waterfall tier colors
const tierColors = [
  '#ef4444', '#f97316', '#f59e0b', '#84cc16', '#10b981', 
  '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899', '#6366f1'
];

export const WaterfallCalculatorCover: React.FC<WaterfallCalculatorCoverProps> = ({
  selectedDeal,
  onSelectDeal,
  formatAmount,
  statusColor,
  onNavigate,
}) => {
  const [activeDeal, setActiveDeal] = useState<string>('atlas');
  const [expandedTier, setExpandedTier] = useState<string | null>(null);
  const [scenarioMode, setScenarioMode] = useState<'base' | 'upside' | 'downside'>('base');
  const [isCalculating, setIsCalculating] = useState(false);

  const currentDeal = allDeals.find(d => d.code.toLowerCase() === activeDeal) || PROJECT_ATLAS;
  const waterfall = currentDeal.waterfall;

  // Calculate scenario adjustments
  const scenarioMultiplier = scenarioMode === 'upside' ? 1.15 : scenarioMode === 'downside' ? 0.85 : 1;
  const adjustedTotal = currentDeal.totalValue * scenarioMultiplier;

  // Calculate cumulative distribution
  const cumulativeData = useMemo(() => {
    let cumulative = 0;
    return waterfall.map(tier => {
      const adjustedAmount = tier.amount * scenarioMultiplier;
      cumulative += adjustedAmount;
      return {
        ...tier,
        adjustedAmount,
        cumulative,
        percentOfTotal: (adjustedAmount / adjustedTotal) * 100,
      };
    });
  }, [waterfall, scenarioMultiplier, adjustedTotal]);

  const totalDistributed = cumulativeData.reduce((sum, t) => sum + t.adjustedAmount, 0);

  const runCalculation = () => {
    setIsCalculating(true);
    setTimeout(() => setIsCalculating(false), 1500);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-black">Waterfall Calculator</h1>
          <p className="text-black/60 mt-1">
            {waterfall.length} tiers · {formatAmount(totalDistributed)} total distribution
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-4 py-2.5 bg-white border border-black/10 rounded-xl text-sm font-medium hover:bg-black/5 transition-colors">
            <Download className="w-4 h-4" />
            Export
          </button>
          <button className="flex items-center gap-2 px-4 py-2.5 bg-white border border-black/10 rounded-xl text-sm font-medium hover:bg-black/5 transition-colors">
            <Settings className="w-4 h-4" />
            Configure
          </button>
          <motion.button 
            onClick={runCalculation}
            className="flex items-center gap-2 px-4 py-2.5 bg-black text-white rounded-xl text-sm font-medium hover:bg-black/90 transition-colors"
            whileTap={{ scale: 0.98 }}
          >
            {isCalculating ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Play className="w-4 h-4" />
            )}
            {isCalculating ? 'Calculating...' : 'Run Calculation'}
          </motion.button>
        </div>
      </div>

      {/* Deal Selector */}
      <div className="flex gap-3">
        {allDeals.map(deal => (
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
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-black/50">{deal.type}</span>
              <span className="text-xs text-black/50">{deal.waterfall.length} tiers</span>
            </div>
            <h3 className="text-lg font-semibold text-black text-left">{deal.name}</h3>
            <p className="text-sm text-black/60 text-left">{formatAmount(deal.totalValue)}</p>
          </motion.button>
        ))}
      </div>

      {/* Scenario Selector */}
      <div className="flex items-center justify-between bg-white rounded-xl p-4 border border-black/5">
        <div>
          <p className="text-sm font-medium text-black">Scenario Analysis</p>
          <p className="text-xs text-black/50">Adjust deal value to see distribution impact</p>
        </div>
        <div className="flex gap-2">
          {(['downside', 'base', 'upside'] as const).map(mode => (
            <button
              key={mode}
              onClick={() => setScenarioMode(mode)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                scenarioMode === mode
                  ? mode === 'downside' ? 'bg-red-100 text-red-700' :
                    mode === 'upside' ? 'bg-green-100 text-green-700' :
                    'bg-black text-white'
                  : 'bg-black/5 text-black/60 hover:bg-black/10'
              }`}
            >
              {mode === 'downside' ? '-15%' : mode === 'upside' ? '+15%' : 'Base'}
            </button>
          ))}
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-4 border border-black/5">
          <p className="text-xs text-black/50 uppercase tracking-wider">Deal Value</p>
          <p className="text-2xl font-semibold text-black mt-1 pivt-financial-number">
            {formatAmount(adjustedTotal)}
          </p>
          {scenarioMode !== 'base' && (
            <p className={`text-xs mt-1 ${scenarioMode === 'upside' ? 'text-green-600' : 'text-red-600'}`}>
              {scenarioMode === 'upside' ? '+15%' : '-15%'} from base
            </p>
          )}
        </div>
        <div className="bg-white rounded-xl p-4 border border-black/5">
          <p className="text-xs text-black/50 uppercase tracking-wider">Total Distributed</p>
          <p className="text-2xl font-semibold text-black mt-1 pivt-financial-number">
            {formatAmount(totalDistributed)}
          </p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-black/5">
          <p className="text-xs text-black/50 uppercase tracking-wider">Waterfall Tiers</p>
          <p className="text-2xl font-semibold text-black mt-1">{waterfall.length}</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-black/5">
          <p className="text-xs text-black/50 uppercase tracking-wider">Total Recipients</p>
          <p className="text-2xl font-semibold text-black mt-1">
            {waterfall.reduce((sum, t) => sum + t.recipients, 0)}
          </p>
        </div>
      </div>

      {/* Waterfall Visualization */}
      <div className="grid grid-cols-3 gap-6">
        {/* Tier List */}
        <div className="col-span-2 bg-white rounded-2xl p-6 border border-black/5">
          <h3 className="text-lg font-semibold text-black mb-4">Distribution Tiers</h3>
          <div className="space-y-3">
            {cumulativeData.map((tier, idx) => (
              <motion.div
                key={tier.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.05 }}
                className="border border-black/5 rounded-xl overflow-hidden"
              >
                <motion.button
                  onClick={() => setExpandedTier(expandedTier === tier.id ? null : tier.id)}
                  className="w-full flex items-center justify-between p-4 hover:bg-black/[0.02] transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div 
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-semibold"
                      style={{ backgroundColor: tierColors[idx % tierColors.length] }}
                    >
                      {tier.priority}
                    </div>
                    <div className="text-left">
                      <p className="text-sm font-medium text-black">{tier.name}</p>
                      <p className="text-xs text-black/50">{tier.recipients} recipients</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-lg font-semibold text-black pivt-financial-number">
                        {formatAmount(tier.adjustedAmount)}
                      </p>
                      <p className="text-xs text-black/50">{tier.percentOfTotal.toFixed(1)}% of total</p>
                    </div>
                    <motion.div
                      animate={{ rotate: expandedTier === tier.id ? 180 : 0 }}
                      transition={{ duration: 0.2 }}
                    >
                      <ChevronDown className="w-5 h-5 text-black/30" />
                    </motion.div>
                  </div>
                </motion.button>
                
                <AnimatePresence>
                  {expandedTier === tier.id && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="border-t border-black/5 bg-black/[0.02] overflow-hidden"
                    >
                      <div className="p-4 space-y-3">
                        <div className="grid grid-cols-3 gap-4">
                          <div>
                            <p className="text-xs text-black/50">Base Amount</p>
                            <p className="text-sm font-medium text-black pivt-financial-number">
                              {formatAmount(tier.amount)}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-black/50">Adjusted Amount</p>
                            <p className="text-sm font-medium text-black pivt-financial-number">
                              {formatAmount(tier.adjustedAmount)}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-black/50">Cumulative</p>
                            <p className="text-sm font-medium text-black pivt-financial-number">
                              {formatAmount(tier.cumulative)}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button 
                            onClick={() => onNavigate?.('stakeholders')}
                            className="flex-1 px-3 py-2 bg-white border border-black/10 rounded-lg text-xs font-medium hover:bg-black/5 transition-colors"
                          >
                            View Recipients
                          </button>
                          <button 
                            onClick={() => onNavigate?.('cap-table')}
                            className="flex-1 px-3 py-2 bg-white border border-black/10 rounded-lg text-xs font-medium hover:bg-black/5 transition-colors"
                          >
                            Cap Table Impact
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Distribution Chart */}
        <div className="space-y-6">
          {/* Visual Breakdown */}
          <div className="bg-white rounded-2xl p-6 border border-black/5">
            <h3 className="text-lg font-semibold text-black mb-4">Distribution</h3>
            <div className="space-y-2">
              {cumulativeData.map((tier, idx) => (
                <div key={tier.id} className="flex items-center gap-2">
                  <div 
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: tierColors[idx % tierColors.length] }}
                  />
                  <span className="text-xs text-black/60 flex-1 truncate">{tier.name}</span>
                  <span className="text-xs font-medium text-black">{tier.percentOfTotal.toFixed(1)}%</span>
                </div>
              ))}
            </div>
            
            {/* Stacked Bar */}
            <div className="mt-4 h-8 rounded-lg overflow-hidden flex">
              {cumulativeData.map((tier, idx) => (
                <motion.div
                  key={tier.id}
                  initial={{ width: 0 }}
                  animate={{ width: `${tier.percentOfTotal}%` }}
                  transition={springConfig.standard}
                  className="h-full"
                  style={{ backgroundColor: tierColors[idx % tierColors.length] }}
                  title={`${tier.name}: ${tier.percentOfTotal.toFixed(1)}%`}
                />
              ))}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-white rounded-2xl p-6 border border-black/5">
            <h3 className="text-lg font-semibold text-black mb-4">Quick Actions</h3>
            <div className="space-y-2">
              <motion.button
                onClick={() => onNavigate?.('waterfall')}
                className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-black/5 transition-colors"
                whileHover={{ x: 4 }}
              >
                <div className="flex items-center gap-3">
                  <Layers className="w-5 h-5 text-black/40" />
                  <span className="text-sm font-medium text-black">View Full Waterfall</span>
                </div>
                <ChevronRight className="w-4 h-4 text-black/30" />
              </motion.button>
              <motion.button
                onClick={() => onNavigate?.('cap-table')}
                className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-black/5 transition-colors"
                whileHover={{ x: 4 }}
              >
                <div className="flex items-center gap-3">
                  <PieChart className="w-5 h-5 text-black/40" />
                  <span className="text-sm font-medium text-black">Cap Table</span>
                </div>
                <ChevronRight className="w-4 h-4 text-black/30" />
              </motion.button>
              <motion.button
                onClick={() => onNavigate?.('stakeholders')}
                className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-black/5 transition-colors"
                whileHover={{ x: 4 }}
              >
                <div className="flex items-center gap-3">
                  <Users className="w-5 h-5 text-black/40" />
                  <span className="text-sm font-medium text-black">All Recipients</span>
                </div>
                <ChevronRight className="w-4 h-4 text-black/30" />
              </motion.button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WaterfallCalculatorCover;
