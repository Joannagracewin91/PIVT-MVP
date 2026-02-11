/**
 * WaterfallCoverEnhanced - Fully interactive waterfall management
 * with edit capabilities, add tier, payment initiation, and recipient management
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { springConfig } from '@/lib/animations';
import { 
  ChevronDown, ChevronRight, Users, DollarSign, AlertCircle, Check,
  Plus, Edit, Trash2, X, ArrowUp, ArrowDown, Calculator, Send,
  FileText, Clock, Building, Percent, Save, RefreshCw
} from 'lucide-react';
import { WaterfallTriangle } from './WaterfallTriangle';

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

interface WaterfallCoverEnhancedProps {
  selectedDeal: string;
  formatAmount: (n: number) => string;
  statusColor: (status: string) => string;
}

const initialTiers: WaterfallTier[] = [
  { 
    id: '1', 
    priority: 1, 
    name: 'Transaction Expenses', 
    amount: 2500000, 
    status: 'ready',
    category: 'expense',
    description: 'Legal fees, advisory fees, and closing costs',
    recipients: [
      { id: 'r1', name: 'Kirkland & Ellis LLP', type: 'entity', amount: 1500000, percentage: 60, status: 'verified', bankVerified: true, kycComplete: true },
      { id: 'r2', name: 'Goldman Sachs', type: 'entity', amount: 1000000, percentage: 40, status: 'verified', bankVerified: true, kycComplete: true },
    ]
  },
  { 
    id: '2', 
    priority: 2, 
    name: 'Secured Debt Payoff', 
    amount: 45000000, 
    status: 'ready',
    category: 'debt',
    description: 'Senior secured credit facility repayment',
    recipients: [
      { id: 'r3', name: 'First National Bank', type: 'entity', amount: 45000000, percentage: 100, status: 'verified', bankVerified: true, kycComplete: true },
    ]
  },
  { 
    id: '3', 
    priority: 3, 
    name: 'Series B Preferred', 
    amount: 62000000, 
    status: 'pending',
    category: 'preferred',
    description: '1x liquidation preference for Series B holders',
    recipients: [
      { id: 'r4', name: 'Thornwood Holdings', type: 'entity', amount: 35000000, percentage: 56.5, status: 'verified', bankVerified: true, kycComplete: true },
      { id: 'r5', name: 'Meridian Partners', type: 'entity', amount: 27000000, percentage: 43.5, status: 'pending', bankVerified: false, kycComplete: true },
    ]
  },
  { 
    id: '4', 
    priority: 4, 
    name: 'Common Equity', 
    amount: 33000000, 
    status: 'blocked',
    category: 'common',
    description: 'Pro-rata distribution to common shareholders',
    recipients: [
      { id: 'r6', name: 'Acme Ventures', type: 'entity', amount: 20000000, percentage: 60.6, status: 'blocked', bankVerified: false, kycComplete: false },
      { id: 'r7', name: 'Founder Pool', type: 'entity', amount: 13000000, percentage: 39.4, status: 'pending', bankVerified: true, kycComplete: false },
    ]
  },
];

export const WaterfallCoverEnhanced: React.FC<WaterfallCoverEnhancedProps> = ({
  selectedDeal,
  formatAmount,
  statusColor,
}) => {
  const [tiers, setTiers] = useState<WaterfallTier[]>(initialTiers);
  const [expandedTier, setExpandedTier] = useState<string | null>(null);
  const [selectedRecipient, setSelectedRecipient] = useState<Recipient | null>(null);
  const [showAddTierModal, setShowAddTierModal] = useState(false);
  const [showEditTierModal, setShowEditTierModal] = useState<WaterfallTier | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState<WaterfallTier | null>(null);
  const [showAddRecipientModal, setShowAddRecipientModal] = useState<string | null>(null);
  const [showCalculator, setShowCalculator] = useState(false);

  const totalAmount = tiers.reduce((sum, t) => sum + t.amount, 0);
  const readyAmount = tiers.filter(t => t.status === 'ready').reduce((sum, t) => sum + t.amount, 0);
  const pendingAmount = tiers.filter(t => t.status === 'pending').reduce((sum, t) => sum + t.amount, 0);
  const blockedAmount = tiers.filter(t => t.status === 'blocked').reduce((sum, t) => sum + t.amount, 0);

  const moveTier = (tierId: string, direction: 'up' | 'down') => {
    const index = tiers.findIndex(t => t.id === tierId);
    if ((direction === 'up' && index === 0) || (direction === 'down' && index === tiers.length - 1)) return;
    
    const newTiers = [...tiers];
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    [newTiers[index], newTiers[swapIndex]] = [newTiers[swapIndex], newTiers[index]];
    newTiers.forEach((t, i) => t.priority = i + 1);
    setTiers(newTiers);
  };

  const deleteTier = (tierId: string) => {
    setTiers(prev => prev.filter(t => t.id !== tierId).map((t, i) => ({ ...t, priority: i + 1 })));
  };

  const categoryColors: Record<string, { bg: string; text: string }> = {
    expense: { bg: 'bg-purple-100', text: 'text-purple-700' },
    debt: { bg: 'bg-blue-100', text: 'text-blue-700' },
    preferred: { bg: 'bg-amber-100', text: 'text-amber-700' },
    common: { bg: 'bg-green-100', text: 'text-green-700' },
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-black">Waterfall</h1>
          <p className="text-sm text-black/60 mt-1">Payment priority structure • {tiers.length} tiers</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowCalculator(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-black/10 text-black/70 text-sm font-medium hover:bg-black/5 transition-colors"
          >
            <Calculator className="w-4 h-4" />
            Calculator
          </button>
          <button
            onClick={() => setShowAddTierModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-black text-white text-sm font-medium hover:bg-black/90 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Tier
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl p-5 shadow-sm"
        >
          <p className="text-sm text-black/50 mb-1">Total Distribution</p>
          <p className="text-2xl font-bold text-black">{formatAmount(totalAmount)}</p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="bg-[#00C853]/10 rounded-2xl p-5"
        >
          <div className="flex items-center gap-2 mb-1">
            <Check className="w-4 h-4 text-[#00C853]" />
            <p className="text-sm text-black/70">Ready</p>
          </div>
          <p className="text-2xl font-bold text-black">{formatAmount(readyAmount)}</p>
          <p className="text-xs text-black/50 mt-1">{tiers.filter(t => t.status === 'ready').length} tiers</p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-[#FF9500]/10 rounded-2xl p-5"
        >
          <div className="flex items-center gap-2 mb-1">
            <Clock className="w-4 h-4 text-[#FF9500]" />
            <p className="text-sm text-black/70">Pending</p>
          </div>
          <p className="text-2xl font-bold text-black">{formatAmount(pendingAmount)}</p>
          <p className="text-xs text-black/50 mt-1">{tiers.filter(t => t.status === 'pending').length} tiers</p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="bg-[#FF3B30]/10 rounded-2xl p-5"
        >
          <div className="flex items-center gap-2 mb-1">
            <AlertCircle className="w-4 h-4 text-[#FF3B30]" />
            <p className="text-sm text-black/70">Blocked</p>
          </div>
          <p className="text-2xl font-bold text-black">{formatAmount(blockedAmount)}</p>
          <p className="text-xs text-black/50 mt-1">{tiers.filter(t => t.status === 'blocked').length} tiers</p>
        </motion.div>
      </div>

      {/* Waterfall Tiers */}
      <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
        {tiers.map((tier, index) => {
          const isExpanded = expandedTier === tier.id;
          const percentage = (tier.amount / totalAmount) * 100;

          return (
            <motion.div
              key={tier.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: index * 0.05 }}
              className="border-b border-black/5 last:border-0"
            >
              {/* Tier Header */}
              <div
                className={`p-5 flex items-center justify-between cursor-pointer hover:bg-black/[0.02] transition-colors ${
                  isExpanded ? 'bg-black/[0.02]' : ''
                }`}
                onClick={() => setExpandedTier(isExpanded ? null : tier.id)}
              >
                <div className="flex items-center gap-4">
                  {/* Priority Controls */}
                  <div className="flex flex-col gap-1">
                    <button
                      onClick={(e) => { e.stopPropagation(); moveTier(tier.id, 'up'); }}
                      disabled={index === 0}
                      className="p-1 rounded hover:bg-black/10 disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      <ArrowUp className="w-3 h-3 text-black/60" />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); moveTier(tier.id, 'down'); }}
                      disabled={index === tiers.length - 1}
                      className="p-1 rounded hover:bg-black/10 disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      <ArrowDown className="w-3 h-3 text-black/60" />
                    </button>
                  </div>

                  {/* Priority Badge */}
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-lg"
                    style={{ backgroundColor: statusColor(tier.status) }}
                  >
                    P{tier.priority}
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-base font-semibold text-black">{tier.name}</p>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${categoryColors[tier.category].bg} ${categoryColors[tier.category].text}`}>
                        {tier.category}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 mt-1">
                      <span
                        className="px-2 py-0.5 rounded-full text-[11px] font-medium"
                        style={{
                          backgroundColor: `${statusColor(tier.status)}15`,
                          color: statusColor(tier.status),
                        }}
                      >
                        {tier.status}
                      </span>
                      <span className="text-xs text-black/50">
                        {tier.recipients.length} recipients • {percentage.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-xl font-bold text-black">{formatAmount(tier.amount)}</p>
                  </div>

                  {/* Quick Actions */}
                  <div className="flex items-center gap-1">
                    <button
                      onClick={(e) => { e.stopPropagation(); setShowEditTierModal(tier); }}
                      className="p-2 rounded-lg hover:bg-black/5"
                    >
                      <Edit className="w-4 h-4 text-black/40" />
                    </button>
                    {tier.status === 'ready' && (
                      <button
                        onClick={(e) => { e.stopPropagation(); setShowPaymentModal(tier); }}
                        className="p-2 rounded-lg hover:bg-[#00C853]/10"
                      >
                        <Send className="w-4 h-4 text-[#00C853]" />
                      </button>
                    )}
                    <button
                      onClick={(e) => { e.stopPropagation(); deleteTier(tier.id); }}
                      className="p-2 rounded-lg hover:bg-[#FF3B30]/10"
                    >
                      <Trash2 className="w-4 h-4 text-[#FF3B30]" />
                    </button>
                  </div>

                  <motion.div animate={{ rotate: isExpanded ? 180 : 0 }}>
                    <ChevronDown className="w-5 h-5 text-black/40" />
                  </motion.div>
                </div>
              </div>

              {/* Expanded Content */}
              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="px-5 pb-5">
                      {tier.description && (
                        <p className="text-sm text-black/60 mb-4 pl-16">{tier.description}</p>
                      )}

                      {/* Progress Bar */}
                      <div className="mb-4 pl-16">
                        <div className="h-2 bg-black/5 rounded-full overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${percentage}%` }}
                            className="h-full rounded-full"
                            style={{ backgroundColor: statusColor(tier.status) }}
                          />
                        </div>
                      </div>

                      {/* Recipients */}
                      <div className="pl-16 space-y-3">
                        <div className="flex items-center justify-between">
                          <p className="text-xs text-black/50 uppercase tracking-wide font-medium">Recipients</p>
                          <button
                            onClick={() => setShowAddRecipientModal(tier.id)}
                            className="flex items-center gap-1 text-xs text-[#007AFF] hover:underline"
                          >
                            <Plus className="w-3 h-3" />
                            Add Recipient
                          </button>
                        </div>

                        {tier.recipients.map((recipient) => (
                          <div
                            key={recipient.id}
                            onClick={() => setSelectedRecipient(recipient)}
                            className="flex items-center justify-between p-4 bg-black/[0.02] rounded-xl hover:bg-black/[0.04] cursor-pointer transition-colors"
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-black/10 flex items-center justify-center">
                                {recipient.type === 'entity' ? (
                                  <Building className="w-4 h-4 text-black/60" />
                                ) : (
                                  <Users className="w-4 h-4 text-black/60" />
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
                            <div className="flex items-center gap-3">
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
                              <ChevronRight className="w-4 h-4 text-black/30" />
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Tier Actions */}
                      <div className="pl-16 mt-4 flex gap-3">
                        {tier.status === 'ready' && (
                          <button
                            onClick={() => setShowPaymentModal(tier)}
                            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-[#00C853] text-white text-sm font-medium hover:bg-[#00C853]/90 transition-colors"
                          >
                            <Send className="w-4 h-4" />
                            Initiate Payment
                          </button>
                        )}
                        {tier.status === 'blocked' && (
                          <div className="flex-1 p-4 bg-[#FF3B30]/10 rounded-xl border border-[#FF3B30]/20">
                            <div className="flex items-center gap-2 text-[#FF3B30] mb-2">
                              <AlertCircle className="w-4 h-4" />
                              <span className="text-sm font-medium">Action Required</span>
                            </div>
                            <p className="text-sm text-black/70">
                              {tier.recipients.filter(r => !r.kycComplete).length} recipients need KYC verification.
                              {tier.recipients.filter(r => !r.bankVerified).length > 0 && 
                                ` ${tier.recipients.filter(r => !r.bankVerified).length} need bank verification.`
                              }
                            </p>
                            <button className="mt-3 text-sm text-[#007AFF] font-medium hover:underline">
                              Send Verification Requests →
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>

      {/* Interactive Triangle Distribution Flow */}
      <WaterfallTriangle
        tiers={tiers}
        formatAmount={formatAmount}
        statusColor={statusColor}
        totalAmount={totalAmount}
        onTierClick={(tier) => setExpandedTier(expandedTier === tier.id ? null : tier.id)}
      />

      {/* Add Tier Modal */}
      <AnimatePresence>
        {showAddTierModal && (
          <TierModal
            onClose={() => setShowAddTierModal(false)}
            onSave={(tier) => {
              setTiers(prev => [...prev, { ...tier, id: Date.now().toString(), priority: prev.length + 1 }]);
              setShowAddTierModal(false);
            }}
          />
        )}
      </AnimatePresence>

      {/* Edit Tier Modal */}
      <AnimatePresence>
        {showEditTierModal && (
          <TierModal
            tier={showEditTierModal}
            onClose={() => setShowEditTierModal(null)}
            onSave={(updated) => {
              setTiers(prev => prev.map(t => t.id === updated.id ? updated : t));
              setShowEditTierModal(null);
            }}
          />
        )}
      </AnimatePresence>

      {/* Payment Modal */}
      <AnimatePresence>
        {showPaymentModal && (
          <PaymentModal
            tier={showPaymentModal}
            formatAmount={formatAmount}
            onClose={() => setShowPaymentModal(null)}
            onConfirm={() => {
              // Handle payment initiation
              setShowPaymentModal(null);
            }}
          />
        )}
      </AnimatePresence>

      {/* Recipient Detail Modal */}
      <AnimatePresence>
        {selectedRecipient && (
          <RecipientModal
            recipient={selectedRecipient}
            formatAmount={formatAmount}
            onClose={() => setSelectedRecipient(null)}
          />
        )}
      </AnimatePresence>

      {/* Calculator Modal */}
      <AnimatePresence>
        {showCalculator && (
          <CalculatorModal
            tiers={tiers}
            totalAmount={totalAmount}
            formatAmount={formatAmount}
            onClose={() => setShowCalculator(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

// Tier Modal Component
const TierModal: React.FC<{
  tier?: WaterfallTier;
  onClose: () => void;
  onSave: (tier: WaterfallTier) => void;
}> = ({ tier, onClose, onSave }) => {
  const [formData, setFormData] = useState({
    name: tier?.name || '',
    amount: tier?.amount?.toString() || '',
    category: tier?.category || 'common',
    description: tier?.description || '',
  });

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-lg font-semibold text-black mb-6">
          {tier ? 'Edit Tier' : 'Add New Tier'}
        </h3>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-black/70 mb-1">Tier Name</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., Series A Preferred"
              className="w-full px-4 py-3 bg-black/5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#007AFF]/20"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-black/70 mb-1">Amount</label>
            <input
              type="text"
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
              placeholder="$0.00"
              className="w-full px-4 py-3 bg-black/5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#007AFF]/20"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-black/70 mb-1">Category</label>
            <div className="grid grid-cols-4 gap-2">
              {(['expense', 'debt', 'preferred', 'common'] as const).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setFormData({ ...formData, category: cat })}
                  className={`py-2 rounded-lg text-xs font-medium transition-colors ${
                    formData.category === cat
                      ? 'bg-black text-white'
                      : 'bg-black/5 text-black/60 hover:bg-black/10'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-black/70 mb-1">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Optional description..."
              rows={2}
              className="w-full px-4 py-3 bg-black/5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#007AFF]/20 resize-none"
            />
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-3 rounded-xl bg-black/5 text-black/70 font-medium hover:bg-black/10 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={() => onSave({
              id: tier?.id || '',
              priority: tier?.priority || 0,
              name: formData.name,
              amount: parseFloat(formData.amount.replace(/[^0-9.]/g, '')) || 0,
              status: tier?.status || 'pending',
              category: formData.category as WaterfallTier['category'],
              description: formData.description,
              recipients: tier?.recipients || [],
            })}
            className="flex-1 px-4 py-3 rounded-xl bg-[#007AFF] text-white font-medium hover:bg-[#0066CC] transition-colors"
          >
            {tier ? 'Save Changes' : 'Add Tier'}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

// Payment Modal Component
const PaymentModal: React.FC<{
  tier: WaterfallTier;
  formatAmount: (n: number) => string;
  onClose: () => void;
  onConfirm: () => void;
}> = ({ tier, formatAmount, onClose, onConfirm }) => {
  const [confirmed, setConfirmed] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-4 mb-6">
          <div className="w-14 h-14 rounded-xl bg-[#00C853]/10 flex items-center justify-center">
            <Send className="w-7 h-7 text-[#00C853]" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-black">Initiate Payment</h3>
            <p className="text-sm text-black/60">{tier.name}</p>
          </div>
        </div>

        <div className="bg-black/5 rounded-xl p-4 mb-6">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-black/60">Total Amount</span>
            <span className="text-xl font-bold text-black">{formatAmount(tier.amount)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-black/60">Recipients</span>
            <span className="text-sm font-medium text-black">{tier.recipients.length}</span>
          </div>
        </div>

        <div className="space-y-2 mb-6">
          {tier.recipients.map((r) => (
            <div key={r.id} className="flex items-center justify-between p-3 bg-black/[0.02] rounded-lg">
              <span className="text-sm text-black">{r.name}</span>
              <span className="text-sm font-medium text-black">{formatAmount(r.amount)}</span>
            </div>
          ))}
        </div>

        <label className="flex items-center gap-3 p-4 bg-[#FF9500]/10 rounded-xl mb-6 cursor-pointer">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(e) => setConfirmed(e.target.checked)}
            className="w-5 h-5 rounded"
          />
          <span className="text-sm text-black/70">
            I confirm that all recipient details have been verified and authorize this payment.
          </span>
        </label>

        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-3 rounded-xl bg-black/5 text-black/70 font-medium hover:bg-black/10 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={!confirmed}
            className="flex-1 px-4 py-3 rounded-xl bg-[#00C853] text-white font-medium hover:bg-[#00C853]/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Confirm Payment
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

// Recipient Modal Component
const RecipientModal: React.FC<{
  recipient: Recipient;
  formatAmount: (n: number) => string;
  onClose: () => void;
}> = ({ recipient, formatAmount, onClose }) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between mb-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-black/10 flex items-center justify-center">
              {recipient.type === 'entity' ? (
                <Building className="w-6 h-6 text-black/60" />
              ) : (
                <Users className="w-6 h-6 text-black/60" />
              )}
            </div>
            <div>
              <h3 className="text-lg font-semibold text-black">{recipient.name}</h3>
              <p className="text-sm text-black/60 capitalize">{recipient.type}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-black/5">
            <X className="w-5 h-5 text-black/40" />
          </button>
        </div>

        <div className="space-y-4">
          <div className="p-4 bg-black/5 rounded-xl">
            <p className="text-sm text-black/50 mb-1">Payment Amount</p>
            <p className="text-2xl font-bold text-black">{formatAmount(recipient.amount)}</p>
            <p className="text-sm text-black/60 mt-1">{recipient.percentage}% of tier</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className={`p-3 rounded-xl ${recipient.kycComplete ? 'bg-[#00C853]/10' : 'bg-[#FF3B30]/10'}`}>
              <div className="flex items-center gap-2 mb-1">
                {recipient.kycComplete ? (
                  <Check className="w-4 h-4 text-[#00C853]" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-[#FF3B30]" />
                )}
                <span className="text-sm font-medium text-black">KYC</span>
              </div>
              <p className="text-xs text-black/60">
                {recipient.kycComplete ? 'Verified' : 'Pending'}
              </p>
            </div>
            <div className={`p-3 rounded-xl ${recipient.bankVerified ? 'bg-[#007AFF]/10' : 'bg-[#FF9500]/10'}`}>
              <div className="flex items-center gap-2 mb-1">
                {recipient.bankVerified ? (
                  <Check className="w-4 h-4 text-[#007AFF]" />
                ) : (
                  <Clock className="w-4 h-4 text-[#FF9500]" />
                )}
                <span className="text-sm font-medium text-black">Bank</span>
              </div>
              <p className="text-xs text-black/60">
                {recipient.bankVerified ? 'Verified' : 'Pending'}
              </p>
            </div>
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <button className="flex-1 px-4 py-3 rounded-xl bg-black/5 text-black/70 font-medium hover:bg-black/10 transition-colors">
            Edit Details
          </button>
          <button className="flex-1 px-4 py-3 rounded-xl bg-[#007AFF] text-white font-medium hover:bg-[#0066CC] transition-colors">
            Send Verification
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

// Calculator Modal Component
const CalculatorModal: React.FC<{
  tiers: WaterfallTier[];
  totalAmount: number;
  formatAmount: (n: number) => string;
  onClose: () => void;
}> = ({ tiers, totalAmount, formatAmount, onClose }) => {
  const [purchasePrice, setPurchasePrice] = useState(totalAmount.toString());
  const price = parseFloat(purchasePrice.replace(/[^0-9.]/g, '')) || 0;

  const calculateDistribution = () => {
    let remaining = price;
    return tiers.map(tier => {
      const distributed = Math.min(remaining, tier.amount);
      remaining = Math.max(0, remaining - tier.amount);
      return {
        ...tier,
        distributed,
        percentage: price > 0 ? (distributed / price) * 100 : 0,
        shortfall: tier.amount - distributed,
      };
    });
  };

  const distribution = calculateDistribution();

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-white rounded-2xl shadow-xl w-full max-w-2xl p-6 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-[#5856D6]/10 flex items-center justify-center">
              <Calculator className="w-6 h-6 text-[#5856D6]" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-black">Waterfall Calculator</h3>
              <p className="text-sm text-black/60">Model different purchase prices</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-black/5">
            <X className="w-5 h-5 text-black/40" />
          </button>
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-black/70 mb-2">Purchase Price</label>
          <input
            type="text"
            value={purchasePrice}
            onChange={(e) => setPurchasePrice(e.target.value)}
            className="w-full px-4 py-3 bg-black/5 rounded-xl text-xl font-bold focus:outline-none focus:ring-2 focus:ring-[#5856D6]/20"
          />
        </div>

        <div className="space-y-3">
          {distribution.map((tier, index) => (
            <div key={tier.id} className="p-4 bg-black/[0.02] rounded-xl">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-black/10 flex items-center justify-center text-xs font-bold text-black/60">
                    {index + 1}
                  </span>
                  <span className="font-medium text-black">{tier.name}</span>
                </div>
                <span className="font-bold text-black">{formatAmount(tier.distributed)}</span>
              </div>
              <div className="h-2 bg-black/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#5856D6] rounded-full"
                  style={{ width: `${tier.amount > 0 ? (tier.distributed / tier.amount) * 100 : 0}%` }}
                />
              </div>
              <div className="flex items-center justify-between mt-2 text-xs text-black/50">
                <span>Target: {formatAmount(tier.amount)}</span>
                {tier.shortfall > 0 && (
                  <span className="text-[#FF3B30]">Shortfall: {formatAmount(tier.shortfall)}</span>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 p-4 bg-[#5856D6]/10 rounded-xl">
          <div className="flex items-center justify-between">
            <span className="text-sm text-black/70">Total Distributed</span>
            <span className="text-lg font-bold text-black">
              {formatAmount(distribution.reduce((sum, t) => sum + t.distributed, 0))}
            </span>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default WaterfallCoverEnhanced;
