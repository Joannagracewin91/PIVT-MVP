/**
 * EscrowCover - Fully interactive escrow management with fund tracking and release workflows
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { springConfig } from '@/lib/animations';
import { 
  Lock, Unlock, DollarSign, Clock, Check, X, AlertTriangle,
  ArrowRight, ArrowDown, Building, User, FileText, Shield,
  ChevronRight, Plus, RefreshCw, Eye, Edit, Send, Calendar
} from 'lucide-react';

interface Escrow {
  id: string;
  name: string;
  amount: number;
  type: string;
  status: 'funded' | 'pending' | 'released' | 'disputed';
  releaseDate: string;
  conditions?: string[];
  conditionsMet?: number;
  escrowAgent?: string;
  parties?: { name: string; role: string }[];
  transactions?: { id: string; type: string; amount: number; date: string; from: string; to: string }[];
}

interface EscrowCoverProps {
  formatAmount: (n: number) => string;
  statusColor: (status: string) => string;
}

const escrows: Escrow[] = [
  { 
    id: 'main', 
    name: 'Main Escrow', 
    amount: 142500000, 
    type: 'Closing', 
    status: 'funded', 
    releaseDate: '2025-01-15',
    escrowAgent: 'First Republic Bank',
    conditionsMet: 5,
    conditions: ['All stakeholder KYC verified', 'Purchase agreement signed', 'Regulatory approval received', 'No material adverse change', 'Closing conditions satisfied'],
    parties: [
      { name: 'TechCorp Inc.', role: 'Seller' },
      { name: 'Apex Capital Partners', role: 'Buyer' },
      { name: 'First Republic Bank', role: 'Escrow Agent' },
    ],
    transactions: [
      { id: 't1', type: 'deposit', amount: 142500000, date: '2024-12-15', from: 'Apex Capital', to: 'Escrow' },
    ],
  },
  { 
    id: 'indemnity', 
    name: 'Indemnity Holdback', 
    amount: 14250000, 
    type: 'Holdback', 
    status: 'pending', 
    releaseDate: '2026-01-15', 
    escrowAgent: 'Silicon Valley Bank',
    conditionsMet: 0,
    conditions: ['12-month survival period', 'No pending claims'],
    parties: [
      { name: 'TechCorp Inc.', role: 'Beneficiary' },
      { name: 'Apex Capital Partners', role: 'Depositor' },
    ],
    transactions: [
      { id: 't2', type: 'deposit', amount: 14250000, date: '2024-12-15', from: 'Apex Capital', to: 'Escrow' },
    ],
  },
  { 
    id: 'adjustment', 
    name: 'Working Capital Adjustment', 
    amount: 5000000, 
    type: 'Adjustment', 
    status: 'pending', 
    releaseDate: '2025-04-15', 
    escrowAgent: 'JPMorgan Chase',
    conditionsMet: 1,
    conditions: ['Final WC calculation', 'Mutual agreement'],
    parties: [
      { name: 'TechCorp Inc.', role: 'Seller' },
      { name: 'Apex Capital Partners', role: 'Buyer' },
    ],
    transactions: [
      { id: 't3', type: 'deposit', amount: 5000000, date: '2024-12-15', from: 'Apex Capital', to: 'Escrow' },
    ],
  },
];

export const EscrowCover: React.FC<EscrowCoverProps> = ({ formatAmount, statusColor }) => {
  const [selectedEscrow, setSelectedEscrow] = useState<Escrow | null>(null);
  const [showReleaseModal, setShowReleaseModal] = useState(false);
  const [showNewEscrowModal, setShowNewEscrowModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'transactions' | 'conditions'>('overview');

  const totalEscrow = escrows.reduce((sum, e) => sum + e.amount, 0);
  const fundedAmount = escrows.filter(e => e.status === 'funded').reduce((sum, e) => sum + e.amount, 0);

  const statusColors: Record<string, { bg: string; text: string; icon: React.ReactNode }> = {
    funded: { bg: 'bg-[#00C853]/10', text: 'text-[#00C853]', icon: <Lock className="w-4 h-4" /> },
    pending: { bg: 'bg-[#FF9500]/10', text: 'text-[#FF9500]', icon: <Clock className="w-4 h-4" /> },
    released: { bg: 'bg-[#007AFF]/10', text: 'text-[#007AFF]', icon: <Unlock className="w-4 h-4" /> },
    disputed: { bg: 'bg-[#FF3B30]/10', text: 'text-[#FF3B30]', icon: <AlertTriangle className="w-4 h-4" /> },
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-black">Escrow Management</h1>
          <p className="text-sm text-black/60 mt-1">{escrows.length} escrow accounts</p>
        </div>
        <button
          onClick={() => setShowNewEscrowModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-[#007AFF] text-white rounded-xl text-sm font-medium hover:bg-[#0066CC] transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Escrow
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={springConfig.standard}
          className="bg-white rounded-2xl p-5 shadow-sm"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#007AFF]/10 flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-[#007AFF]" />
            </div>
            <div>
              <p className="text-2xl font-bold text-black">{formatAmount(totalEscrow)}</p>
              <p className="text-xs text-black/50">Total in Escrow</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...springConfig.standard, delay: 0.05 }}
          className="bg-white rounded-2xl p-5 shadow-sm"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#00C853]/10 flex items-center justify-center">
              <Check className="w-5 h-5 text-[#00C853]" />
            </div>
            <div>
              <p className="text-2xl font-bold text-black">{formatAmount(fundedAmount)}</p>
              <p className="text-xs text-black/50">Funded</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...springConfig.standard, delay: 0.1 }}
          className="bg-white rounded-2xl p-5 shadow-sm"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FF9500]/10 flex items-center justify-center">
              <Clock className="w-5 h-5 text-[#FF9500]" />
            </div>
            <div>
              <p className="text-2xl font-bold text-black">{formatAmount(totalEscrow - fundedAmount)}</p>
              <p className="text-xs text-black/50">Pending Release</p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Escrow Cards */}
      <div className="space-y-4">
        {escrows.map((escrow, index) => (
          <motion.div
            key={escrow.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...springConfig.standard, delay: index * 0.05 + 0.1 }}
            className="bg-white rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
            onClick={() => setSelectedEscrow(escrow)}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${statusColors[escrow.status]?.bg || 'bg-[#007AFF]/10'}`}>
                  <Building className={`w-6 h-6 ${statusColors[escrow.status]?.text || 'text-[#007AFF]'}`} />
                </div>
                <div>
                  <p className="text-[16px] font-medium text-black">{escrow.name}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs text-black/60">{escrow.type}</span>
                    <span className="text-xs text-black/40">•</span>
                    <div className="flex items-center gap-1 text-xs text-black/60">
                      <Calendar className="w-3 h-3" />
                      <span>Release: {escrow.releaseDate}</span>
                    </div>
                    {escrow.escrowAgent && (
                      <>
                        <span className="text-xs text-black/40">•</span>
                        <span className="text-xs text-black/60">{escrow.escrowAgent}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
              <div className="text-right">
                <p className="text-[24px] font-semibold text-black pivt-financial-number">
                  {formatAmount(escrow.amount)}
                </p>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-medium ${statusColors[escrow.status]?.bg || ''} ${statusColors[escrow.status]?.text || ''}`}
                >
                  {statusColors[escrow.status]?.icon}
                  {escrow.status}
                </span>
              </div>
            </div>

            {escrow.conditions && (
              <div className="pt-4 border-t border-black/5">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-[11px] text-black/60 uppercase tracking-wide">
                    Release Conditions
                  </p>
                  <span className="text-xs text-black/50">
                    {escrow.conditionsMet || 0}/{escrow.conditions.length} met
                  </span>
                </div>
                <div className="flex gap-1 mb-3">
                  {escrow.conditions.map((_, i) => (
                    <div 
                      key={i}
                      className={`flex-1 h-1.5 rounded-full ${
                        i < (escrow.conditionsMet || 0) ? 'bg-[#00C853]' : 'bg-black/10'
                      }`}
                    />
                  ))}
                </div>
                <div className="space-y-2">
                  {escrow.conditions.slice(0, 2).map((c, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <div className={`w-4 h-4 rounded flex items-center justify-center ${
                        i < (escrow.conditionsMet || 0) ? 'bg-[#00C853] text-white' : 'border border-black/20'
                      }`}>
                        {i < (escrow.conditionsMet || 0) && <Check className="w-3 h-3" />}
                      </div>
                      <span className={`text-[13px] ${i < (escrow.conditionsMet || 0) ? 'text-black' : 'text-black/60'}`}>{c}</span>
                    </div>
                  ))}
                  {escrow.conditions.length > 2 && (
                    <p className="text-xs text-[#007AFF] font-medium">
                      +{escrow.conditions.length - 2} more conditions
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Parties Preview */}
            {escrow.parties && (
              <div className="mt-4 pt-4 border-t border-black/5 flex items-center gap-4">
                {escrow.parties.slice(0, 3).map((party, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-black/5 flex items-center justify-center">
                      <User className="w-3 h-3 text-black/40" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-black">{party.name}</p>
                      <p className="text-[10px] text-black/40">{party.role}</p>
                    </div>
                    {i < Math.min(escrow.parties.length, 3) - 1 && (
                      <ArrowRight className="w-3 h-3 text-black/20 mx-1" />
                    )}
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        ))}
      </div>

      {/* Escrow Detail Modal */}
      <AnimatePresence>
        {selectedEscrow && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
            onClick={() => setSelectedEscrow(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="p-6 border-b border-black/5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className={`w-14 h-14 rounded-xl flex items-center justify-center ${statusColors[selectedEscrow.status]?.bg || 'bg-[#007AFF]/10'}`}>
                      <Lock className={`w-7 h-7 ${statusColors[selectedEscrow.status]?.text || 'text-[#007AFF]'}`} />
                    </div>
                    <div>
                      <h3 className="text-xl font-semibold text-black">{selectedEscrow.name}</h3>
                      <p className="text-sm text-black/60">{selectedEscrow.type} • {selectedEscrow.escrowAgent}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedEscrow(null)}
                    className="p-2 rounded-lg hover:bg-black/5"
                  >
                    <X className="w-6 h-6 text-black/60" />
                  </button>
                </div>

                {/* Balance */}
                <div className="mt-4 p-4 bg-gradient-to-br from-[#007AFF]/10 to-[#00C853]/10 rounded-xl">
                  <p className="text-sm text-black/50">Current Balance</p>
                  <p className="text-3xl font-bold text-black">{formatAmount(selectedEscrow.amount)}</p>
                </div>

                {/* Tabs */}
                <div className="flex gap-2 mt-4">
                  {(['overview', 'transactions', 'conditions'] as const).map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setActiveTab(tab)}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                        activeTab === tab
                          ? 'bg-[#007AFF] text-white'
                          : 'bg-black/5 text-black/60 hover:bg-black/10'
                      }`}
                    >
                      {tab.charAt(0).toUpperCase() + tab.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Content */}
              <div className="p-6 max-h-[400px] overflow-y-auto">
                {activeTab === 'overview' && (
                  <div className="space-y-4">
                    <div>
                      <h4 className="text-sm font-medium text-black/50 uppercase mb-3">Parties</h4>
                      <div className="space-y-2">
                        {selectedEscrow.parties?.map((party, i) => (
                          <div key={i} className="flex items-center justify-between p-3 bg-black/5 rounded-xl">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center">
                                <User className="w-5 h-5 text-black/40" />
                              </div>
                              <div>
                                <p className="font-medium text-black">{party.name}</p>
                                <p className="text-xs text-black/50">{party.role}</p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h4 className="text-sm font-medium text-black/50 uppercase mb-3">Details</h4>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="p-3 bg-black/5 rounded-xl">
                          <p className="text-xs text-black/50">Escrow Agent</p>
                          <p className="font-medium text-black">{selectedEscrow.escrowAgent}</p>
                        </div>
                        <div className="p-3 bg-black/5 rounded-xl">
                          <p className="text-xs text-black/50">Release Date</p>
                          <p className="font-medium text-black">{selectedEscrow.releaseDate}</p>
                        </div>
                        <div className="p-3 bg-black/5 rounded-xl">
                          <p className="text-xs text-black/50">Status</p>
                          <p className={`font-medium ${statusColors[selectedEscrow.status]?.text || 'text-black'}`}>
                            {selectedEscrow.status.charAt(0).toUpperCase() + selectedEscrow.status.slice(1)}
                          </p>
                        </div>
                        <div className="p-3 bg-black/5 rounded-xl">
                          <p className="text-xs text-black/50">Type</p>
                          <p className="font-medium text-black">{selectedEscrow.type}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'transactions' && (
                  <div className="space-y-3">
                    {selectedEscrow.transactions?.map((tx) => (
                      <div key={tx.id} className="flex items-center justify-between p-4 bg-black/5 rounded-xl">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                            tx.type === 'deposit' ? 'bg-[#00C853]/10' : 'bg-[#007AFF]/10'
                          }`}>
                            {tx.type === 'deposit' ? (
                              <ArrowDown className={`w-5 h-5 ${tx.type === 'deposit' ? 'text-[#00C853]' : 'text-[#007AFF]'}`} />
                            ) : (
                              <Unlock className="w-5 h-5 text-[#007AFF]" />
                            )}
                          </div>
                          <div>
                            <p className="font-medium text-black capitalize">{tx.type}</p>
                            <p className="text-xs text-black/50">{tx.from} → {tx.to}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className={`font-bold ${tx.type === 'deposit' ? 'text-[#00C853]' : 'text-black'}`}>
                            {tx.type === 'deposit' ? '+' : '-'}{formatAmount(tx.amount)}
                          </p>
                          <p className="text-xs text-black/40">{tx.date}</p>
                        </div>
                      </div>
                    ))}
                    {(!selectedEscrow.transactions || selectedEscrow.transactions.length === 0) && (
                      <div className="p-8 text-center text-black/40">
                        No transactions yet
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'conditions' && (
                  <div className="space-y-3">
                    {selectedEscrow.conditions?.map((condition, i) => {
                      const isMet = i < (selectedEscrow.conditionsMet || 0);
                      return (
                        <div 
                          key={i} 
                          className={`flex items-center gap-3 p-4 rounded-xl ${
                            isMet ? 'bg-[#00C853]/10' : 'bg-black/5'
                          }`}
                        >
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                            isMet ? 'bg-[#00C853] text-white' : 'bg-black/10 text-black/30'
                          }`}>
                            {isMet ? <Check className="w-4 h-4" /> : <span className="text-sm">{i + 1}</span>}
                          </div>
                          <span className={isMet ? 'text-[#00C853] font-medium' : 'text-black/60'}>
                            {condition}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="p-6 border-t border-black/5 flex gap-3">
                <button
                  onClick={() => setSelectedEscrow(null)}
                  className="flex-1 px-4 py-3 rounded-xl bg-black/5 text-black/70 font-medium hover:bg-black/10 transition-colors"
                >
                  Close
                </button>
                {selectedEscrow.status === 'funded' && selectedEscrow.conditionsMet === selectedEscrow.conditions?.length && (
                  <button
                    onClick={() => {
                      setShowReleaseModal(true);
                      setSelectedEscrow(null);
                    }}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#00C853] text-white font-medium hover:bg-[#00C853]/90 transition-colors"
                  >
                    <Unlock className="w-4 h-4" />
                    Release Funds
                  </button>
                )}
                {selectedEscrow.status === 'pending' && (
                  <button
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#007AFF] text-white font-medium hover:bg-[#0066CC] transition-colors"
                  >
                    <RefreshCw className="w-4 h-4" />
                    Check Conditions
                  </button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Release Confirmation Modal */}
      <AnimatePresence>
        {showReleaseModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
            onClick={() => setShowReleaseModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-4 mb-6">
                <div className="w-14 h-14 rounded-xl bg-[#00C853]/10 flex items-center justify-center">
                  <Unlock className="w-7 h-7 text-[#00C853]" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-black">Release Escrow Funds</h3>
                  <p className="text-sm text-black/60">Confirm fund release to beneficiary</p>
                </div>
              </div>

              <div className="p-4 bg-[#00C853]/10 rounded-xl mb-6">
                <p className="text-sm text-black/50">Amount to Release</p>
                <p className="text-2xl font-bold text-[#00C853]">{formatAmount(142500000)}</p>
              </div>

              <div className="space-y-3 mb-6">
                <div className="flex items-center gap-2 text-sm text-black/60">
                  <Check className="w-4 h-4 text-[#00C853]" />
                  All release conditions verified
                </div>
                <div className="flex items-center gap-2 text-sm text-black/60">
                  <Check className="w-4 h-4 text-[#00C853]" />
                  Escrow agent authorization received
                </div>
                <div className="flex items-center gap-2 text-sm text-black/60">
                  <Check className="w-4 h-4 text-[#00C853]" />
                  Wire instructions validated
                </div>
              </div>

              <div className="p-3 bg-[#FF9500]/10 rounded-xl mb-6 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-[#FF9500] flex-shrink-0 mt-0.5" />
                <p className="text-sm text-[#FF9500]">
                  This action is irreversible. Please confirm all details before proceeding.
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setShowReleaseModal(false)}
                  className="flex-1 px-4 py-3 rounded-xl bg-black/5 text-black/70 font-medium hover:bg-black/10 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => setShowReleaseModal(false)}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#00C853] text-white font-medium hover:bg-[#00C853]/90 transition-colors"
                >
                  <Send className="w-4 h-4" />
                  Confirm Release
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* New Escrow Modal */}
      <AnimatePresence>
        {showNewEscrowModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
            onClick={() => setShowNewEscrowModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-lg font-semibold text-black mb-6">Create New Escrow Account</h3>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-black/70 mb-1">Account Name</label>
                  <input
                    type="text"
                    placeholder="e.g., Indemnity Holdback"
                    className="w-full px-4 py-3 bg-black/5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#007AFF]/20"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-black/70 mb-1">Type</label>
                  <select className="w-full px-4 py-3 bg-black/5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#007AFF]/20">
                    <option>Select type...</option>
                    <option>Closing</option>
                    <option>Holdback</option>
                    <option>Adjustment</option>
                    <option>Indemnity</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-black/70 mb-1">Escrow Agent</label>
                  <select className="w-full px-4 py-3 bg-black/5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#007AFF]/20">
                    <option>Select escrow agent...</option>
                    <option>First Republic Bank</option>
                    <option>Silicon Valley Bank</option>
                    <option>JPMorgan Chase</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-black/70 mb-1">Initial Amount</label>
                  <input
                    type="text"
                    placeholder="$0.00"
                    className="w-full px-4 py-3 bg-black/5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#007AFF]/20"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-black/70 mb-1">Release Date</label>
                  <input
                    type="date"
                    className="w-full px-4 py-3 bg-black/5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#007AFF]/20"
                  />
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => setShowNewEscrowModal(false)}
                  className="flex-1 px-4 py-3 rounded-xl bg-black/5 text-black/70 font-medium hover:bg-black/10 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => setShowNewEscrowModal(false)}
                  className="flex-1 px-4 py-3 rounded-xl bg-[#007AFF] text-white font-medium hover:bg-[#0066CC] transition-colors"
                >
                  Create Account
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default EscrowCover;
