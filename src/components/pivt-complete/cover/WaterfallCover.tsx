import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { springConfig } from '@/lib/animations';
import { ChevronDown, ChevronRight, Users, DollarSign, AlertCircle, Check } from 'lucide-react';

interface WaterfallTier {
  id: number;
  priority: number;
  name: string;
  amount: number;
  status: string;
  recipients: string[];
}

interface WaterfallCoverProps {
  selectedDeal: string;
  formatAmount: (n: number) => string;
  statusColor: (status: string) => string;
}

const waterfallTiers: WaterfallTier[] = [
  { id: 1, priority: 1, name: 'Transaction Expenses', amount: 2500000, status: 'ready', recipients: ['Kirkland & Ellis', 'Goldman Sachs'] },
  { id: 2, priority: 2, name: 'Secured Debt', amount: 45000000, status: 'ready', recipients: ['First National Bank'] },
  { id: 3, priority: 3, name: 'Preferred Equity', amount: 62000000, status: 'pending', recipients: ['Thornwood Holdings', 'Meridian Partners'] },
  { id: 4, priority: 4, name: 'Common Equity', amount: 33000000, status: 'blocked', recipients: ['Acme Ventures', 'Founder Pool'] },
];

export const WaterfallCover: React.FC<WaterfallCoverProps> = ({
  selectedDeal,
  formatAmount,
  statusColor,
}) => {
  const [expandedTier, setExpandedTier] = useState<number | null>(null);
  const totalAmount = waterfallTiers.reduce((sum, t) => sum + t.amount, 0);
  const readyAmount = waterfallTiers
    .filter(t => t.status === 'ready')
    .reduce((sum, t) => sum + t.amount, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-black">Waterfall</h1>
          <p className="text-sm text-black/60 mt-1">Payment priority structure</p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-semibold text-black pivt-financial-number">
            {formatAmount(totalAmount)}
          </p>
          <p className="text-sm text-black/60">Total Distribution</p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={springConfig.standard}
          className="bg-[#00C853]/10 rounded-2xl p-5"
        >
          <div className="flex items-center gap-2 text-[#00C853] mb-2">
            <Check className="w-5 h-5" />
            <span className="text-sm font-medium text-black">Ready</span>
          </div>
          <p className="text-2xl font-semibold text-black pivt-financial-number">
            {formatAmount(readyAmount)}
          </p>
          <p className="text-sm text-black/60 mt-1">
            {waterfallTiers.filter(t => t.status === 'ready').length} tiers
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...springConfig.standard, delay: 0.05 }}
          className="bg-[#FF9500]/10 rounded-2xl p-5"
        >
          <div className="flex items-center gap-2 text-[#FF9500] mb-2">
            <DollarSign className="w-5 h-5" />
            <span className="text-sm font-medium text-black">Pending</span>
          </div>
          <p className="text-2xl font-semibold text-black pivt-financial-number">
            {formatAmount(waterfallTiers.filter(t => t.status === 'pending').reduce((s, t) => s + t.amount, 0))}
          </p>
          <p className="text-sm text-black/60 mt-1">
            {waterfallTiers.filter(t => t.status === 'pending').length} tiers
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...springConfig.standard, delay: 0.1 }}
          className="bg-[#FF3B30]/10 rounded-2xl p-5"
        >
          <div className="flex items-center gap-2 text-[#FF3B30] mb-2">
            <AlertCircle className="w-5 h-5" />
            <span className="text-sm font-medium text-black">Blocked</span>
          </div>
          <p className="text-2xl font-semibold text-black pivt-financial-number">
            {formatAmount(waterfallTiers.filter(t => t.status === 'blocked').reduce((s, t) => s + t.amount, 0))}
          </p>
          <p className="text-sm text-black/60 mt-1">
            {waterfallTiers.filter(t => t.status === 'blocked').length} tiers
          </p>
        </motion.div>
      </div>

      {/* Waterfall Visualization */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...springConfig.standard, delay: 0.15 }}
        className="bg-white rounded-2xl shadow-sm overflow-hidden border border-black/5"
      >
        {waterfallTiers.map((tier, index) => {
          const isExpanded = expandedTier === tier.id;
          const percentage = (tier.amount / totalAmount) * 100;

          return (
            <motion.div
              key={tier.id}
              initial={false}
              animate={{ backgroundColor: isExpanded ? 'rgba(0,0,0,0.02)' : 'transparent' }}
              className="border-b border-black/5 last:border-0"
            >
              {/* Tier Header */}
              <button
                onClick={() => setExpandedTier(isExpanded ? null : tier.id)}
                className="w-full p-6 flex items-center justify-between hover:bg-black/[0.02] transition-colors"
              >
                <div className="flex items-center gap-4">
                  {/* Priority badge */}
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold"
                    style={{ backgroundColor: statusColor(tier.status) }}
                  >
                    P{tier.priority}
                  </div>

                  <div className="text-left">
                    <p className="text-[15px] font-medium text-black">{tier.name}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span
                        className="px-2 py-0.5 rounded-full text-[11px] font-medium"
                        style={{
                          backgroundColor: `${statusColor(tier.status)}15`,
                          color: statusColor(tier.status),
                        }}
                      >
                        {tier.status}
                      </span>
                      <span className="text-xs text-black/60">
                        {tier.recipients.length} recipients
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-6">
                  <div className="text-right">
                    <p className="text-xl font-semibold text-black pivt-financial-number">
                      {formatAmount(tier.amount)}
                    </p>
                    <p className="text-xs text-black/60">{percentage.toFixed(1)}% of total</p>
                  </div>
                  <motion.div
                    animate={{ rotate: isExpanded ? 180 : 0 }}
                    transition={springConfig.standard}
                  >
                    <ChevronDown className="w-5 h-5 text-black/60" />
                  </motion.div>
                </div>
              </button>

              {/* Expanded Content */}
              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={springConfig.standard}
                    className="overflow-hidden"
                  >
                    <div className="px-6 pb-6">
                      {/* Progress bar */}
                      <div className="mb-4">
                        <div className="h-2 bg-black/10 rounded-full overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${percentage}%` }}
                            transition={springConfig.standard}
                            className="h-full rounded-full"
                            style={{ backgroundColor: statusColor(tier.status) }}
                          />
                        </div>
                      </div>

                      {/* Recipients */}
                      <div className="space-y-3">
                        <p className="text-xs text-black/60 uppercase tracking-wide font-medium text-black">Recipients</p>
                        {tier.recipients.map((recipient, i) => (
                          <div
                            key={i}
                            className="flex items-center justify-between p-4 bg-black/[0.03] rounded-xl"
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-black/10 flex items-center justify-center">
                                <Users className="w-4 h-4 text-black/60" />
                              </div>
                              <div>
                                <p className="text-sm font-medium text-black">{recipient}</p>
                                <p className="text-xs text-black/60">
                                  {formatAmount(tier.amount / tier.recipients.length)}
                                </p>
                              </div>
                            </div>
                            <ChevronRight className="w-4 h-4 text-black/60" />
                          </div>
                        ))}
                      </div>

                      {/* Action button */}
                      {tier.status === 'ready' && (
                        <button className="w-full mt-4 py-3 rounded-xl bg-black text-white text-sm font-medium hover:bg-black/90 transition-colors">
                          Initiate Payment
                        </button>
                      )}
                      {tier.status === 'blocked' && (
                        <div className="mt-4 p-4 bg-[#FF3B30]/10 rounded-xl border border-[#FF3B30]/20">
                          <div className="flex items-center gap-2 text-[#FF3B30] mb-2">
                            <AlertCircle className="w-4 h-4" />
                            <span className="text-sm font-medium text-black">Action Required</span>
                          </div>
                          <p className="text-sm text-black/70">
                            Complete KYC verification for all recipients before disbursement.
                          </p>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </motion.div>

      {/* Visual Flow */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...springConfig.standard, delay: 0.2 }}
        className="bg-white rounded-2xl p-6 shadow-sm border border-black/5"
      >
        <h3 className="text-sm font-medium text-black/70 uppercase tracking-wide mb-4">
          Distribution Flow
        </h3>
        <div className="flex items-center gap-2">
          {waterfallTiers.map((tier, index) => (
            <React.Fragment key={tier.id}>
              <div
                className="flex-1 h-12 rounded-xl flex items-center justify-center text-white text-xs font-medium"
                style={{
                  backgroundColor: statusColor(tier.status),
                  minWidth: `${Math.max((tier.amount / totalAmount) * 100, 15)}%`,
                }}
              >
                {formatAmount(tier.amount)}
              </div>
              {index < waterfallTiers.length - 1 && (
                <ChevronRight className="w-4 h-4 text-black/60 flex-shrink-0" />
              )}
            </React.Fragment>
          ))}
        </div>
        <div className="flex items-center justify-between mt-3 text-xs text-black/60">
          <span>Priority 1</span>
          <span>Priority {waterfallTiers.length}</span>
        </div>
      </motion.div>
    </div>
  );
};
