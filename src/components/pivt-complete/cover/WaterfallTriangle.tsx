/**
 * WaterfallTriangle - Interactive pyramid/triangle waterfall visualization
 * Shows distribution flow as a triangle with P1 at top flowing down to P4
 * Fully interactive with hover, click, tooltips, and explain functionality
 */

import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { springConfig } from '@/lib/animations';
import { 
  Info, ArrowDown, X, TrendingDown, Check, AlertCircle, Clock,
  Building, Users, DollarSign, Percent
} from 'lucide-react';

interface Recipient {
  id: string;
  name: string;
  type: 'individual' | 'entity';
  amount: number;
  percentage: number;
  status: 'verified' | 'pending' | 'blocked';
  bankVerified: boolean;
  kycComplete: boolean;
}

interface WaterfallTier {
  id: string;
  priority: number;
  name: string;
  amount: number;
  status: 'ready' | 'pending' | 'blocked';
  recipients: Recipient[];
  description?: string;
  category: 'expense' | 'debt' | 'preferred' | 'common';
}

interface WaterfallTriangleProps {
  tiers: WaterfallTier[];
  formatAmount: (n: number) => string;
  statusColor: (status: string) => string;
  onTierClick?: (tier: WaterfallTier) => void;
  totalAmount: number;
}

const statusIcons: Record<string, React.ReactNode> = {
  ready: <Check className="w-3 h-3" />,
  pending: <Clock className="w-3 h-3" />,
  blocked: <AlertCircle className="w-3 h-3" />,
};

export const WaterfallTriangle: React.FC<WaterfallTriangleProps> = ({
  tiers,
  formatAmount,
  statusColor,
  onTierClick,
  totalAmount,
}) => {
  const [hoveredTier, setHoveredTier] = useState<string | null>(null);
  const [selectedTier, setSelectedTier] = useState<string | null>(null);
  const [showExplain, setShowExplain] = useState(false);
  const [explainTier, setExplainTier] = useState<WaterfallTier | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleTierClick = (tier: WaterfallTier) => {
    setSelectedTier(selectedTier === tier.id ? null : tier.id);
    onTierClick?.(tier);
  };

  const handleExplain = (tier: WaterfallTier, e: React.MouseEvent) => {
    e.stopPropagation();
    setExplainTier(tier);
    setShowExplain(true);
  };

  // Generate explanation text based on tier data
  const generateExplanation = (tier: WaterfallTier): string => {
    const percentage = ((tier.amount / totalAmount) * 100).toFixed(1);
    const recipientNames = tier.recipients.map(r => r.name).join(', ');
    const readyRecipients = tier.recipients.filter(r => r.status === 'verified').length;
    
    let explanation = `${tier.name} represents ${percentage}% of the total distribution (${formatAmount(tier.amount)}).\n\n`;
    
    if (tier.category === 'expense') {
      explanation += `As Priority ${tier.priority}, transaction expenses are paid first before any other distributions. `;
      explanation += `This ensures legal, advisory, and closing costs are covered immediately upon deal completion.\n\n`;
    } else if (tier.category === 'debt') {
      explanation += `As Priority ${tier.priority}, secured debt holders have senior claims on proceeds. `;
      explanation += `This tier must be fully satisfied before any equity distributions can occur.\n\n`;
    } else if (tier.category === 'preferred') {
      explanation += `As Priority ${tier.priority}, preferred equity holders receive their liquidation preference. `;
      explanation += `This typically includes the original investment plus any accrued dividends.\n\n`;
    } else {
      explanation += `As Priority ${tier.priority}, common equity receives the remaining proceeds after all senior claims. `;
      explanation += `Distribution is pro-rata based on ownership percentages.\n\n`;
    }
    
    explanation += `Recipients: ${recipientNames}\n\n`;
    explanation += `Status: ${readyRecipients}/${tier.recipients.length} recipients are verified and ready for payment.`;
    
    return explanation;
  };

  return (
    <div ref={containerRef} className="relative bg-white rounded-2xl p-6 shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-sm font-medium text-black/50 uppercase tracking-wide flex items-center gap-2">
          <TrendingDown className="w-4 h-4" />
          xDistribution Flow
        </h3>
        <div className="text-right">
          <p className="text-lg font-bold text-black">{formatAmount(totalAmount)}</p>
          <p className="text-xs text-black/50">Total Distribution</p>
        </div>
      </div>

      {/* Triangle Visualization */}
      <div className="relative py-4">
        {/* Pyramid Tiers */}
        <div className="flex flex-col items-center gap-2">
          {tiers.map((tier, index) => {
            const isHovered = hoveredTier === tier.id;
            const isSelected = selectedTier === tier.id;
            const percentage = (tier.amount / totalAmount) * 100;
            
            // Calculate width - starts narrow at top, widens at bottom
            const minWidth = 30;
            const maxWidth = 100;
            const widthPercent = minWidth + ((maxWidth - minWidth) * (index / Math.max(tiers.length - 1, 1)));
            
            return (
              <React.Fragment key={tier.id}>
                {/* Flow Arrow */}
                {index > 0 && (
                  <motion.div 
                    className="z-10"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1, y: isHovered ? -2 : 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <ArrowDown className="w-5 h-5 text-black/20" />
                  </motion.div>
                )}

                <motion.div
                  initial={{ opacity: 0, y: -20, scale: 0.9 }}
                  animate={{ 
                    opacity: 1, 
                    y: 0, 
                    scale: isHovered ? 1.02 : 1,
                  }}
                  transition={{ 
                    ...springConfig.standard, 
                    delay: index * 0.1,
                  }}
                  className="relative"
                  style={{ width: `${widthPercent}%` }}
                  onMouseEnter={() => setHoveredTier(tier.id)}
                  onMouseLeave={() => setHoveredTier(null)}
                  onClick={() => handleTierClick(tier)}
                >
                  {/* Tier Block - Trapezoid Shape */}
                  <motion.div
                    className={`
                      relative overflow-hidden cursor-pointer
                      transition-all duration-300 ease-out rounded-xl
                      ${isSelected ? 'ring-2 ring-offset-2 ring-black/30' : ''}
                    `}
                    style={{
                      backgroundColor: statusColor(tier.status),
                    }}
                    whileHover={{ 
                      boxShadow: '0 8px 30px rgba(0,0,0,0.15)',
                    }}
                  >
                    {/* Shimmer Effect on Hover */}
                    <AnimatePresence>
                      {isHovered && (
                        <motion.div
                          initial={{ x: '-100%', opacity: 0 }}
                          animate={{ x: '100%', opacity: 0.3 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.6 }}
                          className="absolute inset-0 bg-gradient-to-r from-transparent via-white to-transparent"
                        />
                      )}
                    </AnimatePresence>

                    {/* Content */}
                    <div className="relative z-10 px-4 py-3 flex items-center justify-between">
                      {/* Left: Priority & Name */}
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-white/20 backdrop-blur-sm flex items-center justify-center">
                          <span className="text-white font-bold text-sm">P{tier.priority}</span>
                        </div>
                        <div className="min-w-0">
                          <p className="text-white font-semibold text-sm truncate">{tier.name}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-white/70 text-xs flex items-center gap-1">
                              {statusIcons[tier.status]}
                              {tier.status}
                            </span>

                          </div>
                        </div>
                      </div>

                      {/* Right: Amount & Actions */}
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p className="text-white font-bold">{formatAmount(tier.amount)}</p>
                          <p className="text-white/60 text-xs">{percentage.toFixed(1)}%</p>
                        </div>
                        
                        {/* Explain Button */}
                        <motion.button
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={(e) => handleExplain(tier, e)}
                          className="w-8 h-8 rounded-lg bg-white/20 backdrop-blur-sm flex items-center justify-center hover:bg-white/30 transition-colors"
                          title="Explain"
                        >
                          <Info className="w-4 h-4 text-white" />
                        </motion.button>
                      </div>
                    </div>

                    {/* Progress indicator at bottom */}
                    <div className="h-1 bg-black/10">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${percentage}%` }}
                        transition={{ duration: 0.8, delay: index * 0.15 }}
                        className="h-full bg-white/30"
                      />
                    </div>
                  </motion.div>

                  {/* Expanded Details */}
                  <AnimatePresence>
                    {isSelected && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={springConfig.standard}
                        className="overflow-hidden"
                      >
                        <div className="mt-2 p-4 bg-black/[0.03] rounded-xl">
                          {tier.description && (
                            <p className="text-sm text-black/60 mb-3">{tier.description}</p>
                          )}
                          
                          {/* Recipients List */}
                          <div className="space-y-2">
                            <p className="text-xs text-black/50 uppercase tracking-wide font-medium">Recipients</p>
                            {tier.recipients.map((recipient) => (
                              <div
                                key={recipient.id}
                                className="flex items-center justify-between p-3 bg-white rounded-lg shadow-sm"
                              >
                                <div className="flex items-center gap-2">
                                  <div className="w-8 h-8 rounded-full bg-black/5 flex items-center justify-center">
                                    {recipient.type === 'entity' ? (
                                      <Building className="w-4 h-4 text-black/40" />
                                    ) : (
                                      <Users className="w-4 h-4 text-black/40" />
                                    )}
                                  </div>
                                  <div>
                                    <p className="text-sm font-medium text-black">{recipient.name}</p>
                                    <div className="flex items-center gap-2 mt-0.5">
                                      <span className="text-xs text-black/50">{recipient.percentage}%</span>
                                      {recipient.kycComplete && (
                                        <span className="flex items-center gap-0.5 text-[10px] text-[#00C853]">
                                          <Check className="w-3 h-3" /> KYC
                                        </span>
                                      )}
                                      {recipient.bankVerified && (
                                        <span className="flex items-center gap-0.5 text-[10px] text-[#007AFF]">
                                          <Check className="w-3 h-3" /> Bank
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                                <div className="text-right">
                                  <p className="text-sm font-semibold text-black">{formatAmount(recipient.amount)}</p>
                                  <span
                                    className="text-[10px] px-1.5 py-0.5 rounded-full"
                                    style={{
                                      backgroundColor: `${statusColor(recipient.status)}15`,
                                      color: statusColor(recipient.status),
                                    }}
                                  >
                                    {recipient.status}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              </React.Fragment>
            );
          })}
        </div>

        {/* Cumulative Flow Indicator */}
        <div className="mt-6 pt-4 border-t border-black/5">
          <div className="flex items-center justify-between text-xs text-black/50">
            <span>Priority 1 (First)</span>
            <span className="flex items-center gap-1">
              <ArrowDown className="w-3 h-3" />
              Flow Direction
            </span>
            <span>Priority {tiers.length} (Last)</span>
          </div>
        </div>
      </div>

      {/* Explain Modal */}
      <AnimatePresence>
        {showExplain && explainTier && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowExplain(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={springConfig.standard}
              className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div 
                className="p-6 text-white"
                style={{ backgroundColor: statusColor(explainTier.status) }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                      <span className="text-white font-bold text-lg">P{explainTier.priority}</span>
                    </div>
                    <div>
                      <h3 className="text-xl font-bold">{explainTier.name}</h3>
                      <p className="text-white/70 text-sm">{explainTier.category}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowExplain(false)}
                    className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center hover:bg-white/30 transition-colors"
                  >
                    <X className="w-5 h-5 text-white" />
                  </button>
                </div>
              </div>

              {/* Modal Content */}
              <div className="p-6">
                {/* Amount Summary */}
                <div className="flex items-center justify-between p-4 bg-black/[0.03] rounded-xl mb-4">
                  <div className="flex items-center gap-2">
                    <DollarSign className="w-5 h-5 text-black/40" />
                    <span className="text-sm text-black/60">Distribution Amount</span>
                  </div>
                  <span className="text-xl font-bold text-black">{formatAmount(explainTier.amount)}</span>
                </div>

                <div className="flex items-center justify-between p-4 bg-black/[0.03] rounded-xl mb-6">
                  <div className="flex items-center gap-2">
                    <Percent className="w-5 h-5 text-black/40" />
                    <span className="text-sm text-black/60">Percentage of Total</span>
                  </div>
                  <span className="text-xl font-bold text-black">
                    {((explainTier.amount / totalAmount) * 100).toFixed(1)}%
                  </span>
                </div>

                {/* Explanation Text */}
                <div className="prose prose-sm max-w-none">
                  <h4 className="text-sm font-semibold text-black mb-2">Explanation</h4>
                  <p className="text-black/70 whitespace-pre-line text-sm leading-relaxed">
                    {generateExplanation(explainTier)}
                  </p>
                </div>

                {/* Recipients Summary */}
                <div className="mt-6 pt-4 border-t border-black/10">
                  <h4 className="text-sm font-semibold text-black mb-3">Recipients ({explainTier.recipients.length})</h4>
                  <div className="space-y-2">
                    {explainTier.recipients.map((recipient) => (
                      <div key={recipient.id} className="flex items-center justify-between">
                        <span className="text-sm text-black/70">{recipient.name}</span>
                        <span className="text-sm font-medium text-black">{formatAmount(recipient.amount)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default WaterfallTriangle;
