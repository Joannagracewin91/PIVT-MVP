import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { springConfig } from '@/lib/animations';
import { TrustShield, TrustBadge } from '../shared/TrustShield';
import { Search, Plus, Mail, Phone, AlertCircle, Check, Clock, ChevronRight, X } from 'lucide-react';

interface Stakeholder {
  id: number;
  name: string;
  type: string;
  amount: number;
  status: string;
  email: string;
  lastContact: string;
  missing?: string[];
}

interface StakeholdersCoverProps {
  formatAmount: (n: number) => string;
  statusColor: (status: string) => string;
}

const stakeholders: Stakeholder[] = [
  { id: 1, name: 'Apex Capital', type: 'Buyer', amount: 52000000, status: 'verified', email: 'legal@apex.com', lastContact: '2 hours ago' },
  { id: 2, name: 'Meridian Partners', type: 'Seller Rep', amount: 38000000, status: 'verified', email: 'ops@meridian.com', lastContact: '1 day ago' },
  { id: 3, name: 'Thornwood Holdings', type: 'Shareholder', amount: 28500000, status: 'pending', email: 'finance@thornwood.com', lastContact: '3 days ago', missing: ['OFAC', 'Wire'] },
  { id: 4, name: 'Acme Ventures', type: 'Shareholder', amount: 24000000, status: 'blocked', email: 'admin@acme.vc', lastContact: '5 days ago', missing: ['W-9', 'OFAC', 'Wire'] },
];

export const StakeholdersCover: React.FC<StakeholdersCoverProps> = ({
  formatAmount,
  statusColor,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStakeholder, setSelectedStakeholder] = useState<Stakeholder | null>(null);
  const [filterStatus, setFilterStatus] = useState<string | null>(null);

  const filteredStakeholders = stakeholders.filter(s => {
    const matchesSearch = s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          s.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = !filterStatus || s.status === filterStatus;
    return matchesSearch && matchesFilter;
  });

  const verifiedCount = stakeholders.filter(s => s.status === 'verified').length;
  const pendingCount = stakeholders.filter(s => s.status === 'pending').length;
  const blockedCount = stakeholders.filter(s => s.status === 'blocked').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-black">Stakeholders</h1>
          <p className="text-sm text-black/60 mt-1">{stakeholders.length} parties in this deal</p>
        </div>
        <button className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-black text-white text-sm font-medium hover:bg-black/90 transition-colors">
          <Plus className="w-4 h-4" />
          <span>Add Party</span>
        </button>
      </div>

      {/* KYC Summary */}
      <div className="grid grid-cols-3 gap-4">
        <motion.button
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={springConfig.standard}
          onClick={() => setFilterStatus(filterStatus === 'verified' ? null : 'verified')}
          className={`p-5 rounded-2xl text-left transition-all ${
            filterStatus === 'verified' ? 'ring-2 ring-[#00C853]' : ''
          } bg-[#00C853]/10`}
        >
          <div className="flex items-center gap-2 text-[#00C853] mb-2">
            <Check className="w-5 h-5" />
            <span className="text-sm font-medium text-black">Verified</span>
          </div>
          <p className="text-3xl font-semibold text-black">{verifiedCount}</p>
          <p className="text-sm text-black/60 mt-1">Ready for disbursement</p>
        </motion.button>

        <motion.button
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...springConfig.standard, delay: 0.05 }}
          onClick={() => setFilterStatus(filterStatus === 'pending' ? null : 'pending')}
          className={`p-5 rounded-2xl text-left transition-all ${
            filterStatus === 'pending' ? 'ring-2 ring-[#FF9500]' : ''
          } bg-[#FF9500]/10`}
        >
          <div className="flex items-center gap-2 text-[#FF9500] mb-2">
            <Clock className="w-5 h-5" />
            <span className="text-sm font-medium text-black">Pending</span>
          </div>
          <p className="text-3xl font-semibold text-black">{pendingCount}</p>
          <p className="text-sm text-black/60 mt-1">Awaiting documents</p>
        </motion.button>

        <motion.button
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...springConfig.standard, delay: 0.1 }}
          onClick={() => setFilterStatus(filterStatus === 'blocked' ? null : 'blocked')}
          className={`p-5 rounded-2xl text-left transition-all ${
            filterStatus === 'blocked' ? 'ring-2 ring-[#FF3B30]' : ''
          } bg-[#FF3B30]/10`}
        >
          <div className="flex items-center gap-2 text-[#FF3B30] mb-2">
            <AlertCircle className="w-5 h-5" />
            <span className="text-sm font-medium text-black">Blocked</span>
          </div>
          <p className="text-3xl font-semibold text-black">{blockedCount}</p>
          <p className="text-sm text-black/60 mt-1">Action required</p>
        </motion.button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-black/60" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search stakeholders..."
          className="w-full pl-11 pr-4 py-3 rounded-xl bg-white border border-black/10 text-sm outline-none focus:border-black/20 transition-colors"
        />
      </div>

      {/* Stakeholders List */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...springConfig.standard, delay: 0.15 }}
        className="bg-white rounded-2xl shadow-sm overflow-hidden"
      >
        <AnimatePresence mode="popLayout">
          {filteredStakeholders.map((stakeholder, index) => (
            <motion.button
              key={stakeholder.id}
              layoutId={`stakeholder-${stakeholder.id}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ ...springConfig.standard, delay: index * 0.03 }}
              onClick={() => setSelectedStakeholder(stakeholder)}
              className="w-full p-5 flex items-center justify-between border-b border-black/5 last:border-0 hover:bg-black/[0.02] transition-colors text-left"
            >
              <div className="flex items-center gap-4">
                {/* Avatar with status */}
                <div className="relative">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-black/5 to-black/10 flex items-center justify-center">
                    <span className="text-lg font-semibold text-black/50">
                      {stakeholder.name.charAt(0)}
                    </span>
                  </div>
                  <div
                    className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white"
                    style={{ backgroundColor: statusColor(stakeholder.status) }}
                  />
                </div>

                <div>
                  <p className="text-[15px] font-medium text-black">{stakeholder.name}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs text-black/60">{stakeholder.type}</span>
                    <span className="text-xs text-black/40">•</span>
                    <span className="text-xs text-black/60">{stakeholder.email}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4">
                {/* Missing items */}
                {stakeholder.missing && stakeholder.missing.length > 0 && (
                  <div className="flex items-center gap-1">
                    {stakeholder.missing.slice(0, 2).map((item, i) => (
                      <span
                        key={i}
                        className="px-2 py-0.5 rounded text-[10px] font-medium bg-[#FF3B30]/10 text-[#FF3B30]"
                      >
                        {item}
                      </span>
                    ))}
                    {stakeholder.missing.length > 2 && (
                      <span className="text-xs text-black/60">
                        +{stakeholder.missing.length - 2}
                      </span>
                    )}
                  </div>
                )}

                <div className="text-right">
                  <p className="text-lg font-semibold text-black pivt-financial-number">
                    {formatAmount(stakeholder.amount)}
                  </p>
                  <p className="text-xs text-black/60">{stakeholder.lastContact}</p>
                </div>

                <ChevronRight className="w-5 h-5 text-black/40" />
              </div>
            </motion.button>
          ))}
        </AnimatePresence>

        {filteredStakeholders.length === 0 && (
          <div className="p-12 text-center">
            <p className="text-4xl mb-4">🔍</p>
            <p className="text-lg font-medium text-black">No stakeholders found</p>
            <p className="text-sm text-black/60 mt-1">Try adjusting your search or filters</p>
          </div>
        )}
      </motion.div>

      {/* Stakeholder Detail Modal */}
      <AnimatePresence>
        {selectedStakeholder && (
          <StakeholderDetailModal
            stakeholder={selectedStakeholder}
            onClose={() => setSelectedStakeholder(null)}
            formatAmount={formatAmount}
            statusColor={statusColor}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

// Stakeholder Detail Modal
const StakeholderDetailModal: React.FC<{
  stakeholder: Stakeholder;
  onClose: () => void;
  formatAmount: (n: number) => string;
  statusColor: (status: string) => string;
}> = ({ stakeholder, onClose, formatAmount, statusColor }) => {
  const getShieldStatus = () => {
    if (stakeholder.status === 'verified') return 'verified' as const;
    if (stakeholder.status === 'blocked') return 'flagged' as const;
    return 'checking' as const;
  };

  return (
    <>
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
        onClick={onClose}
      />

      {/* Modal */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        transition={springConfig.standard}
        className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-lg bg-white rounded-2xl shadow-2xl z-50 overflow-hidden"
      >
        {/* Header */}
        <div className="p-6 border-b border-black/5">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-black/5 to-black/10 flex items-center justify-center">
                <span className="text-2xl font-bold text-black/50">
                  {stakeholder.name.charAt(0)}
                </span>
              </div>
              <div>
                <h2 className="text-xl font-semibold text-black">{stakeholder.name}</h2>
                <p className="text-sm text-black/60">{stakeholder.type}</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg hover:bg-black/5 flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Trust Shield */}
          <div className="flex items-center justify-center">
            <TrustShield
              status={getShieldStatus()}
              label={stakeholder.status === 'verified' ? 'Verified' : stakeholder.status === 'blocked' ? 'Flagged' : 'Checking'}
              size="lg"
            />
          </div>

          {/* Amount */}
          <div className="text-center">
            <p className="text-3xl font-semibold text-black pivt-financial-number">
              {formatAmount(stakeholder.amount)}
            </p>
            <p className="text-sm text-black/60 mt-1">Disbursement Amount</p>
          </div>

          {/* Contact Info */}
          <div className="space-y-3">
            <p className="text-xs text-black/60 uppercase tracking-wide">Contact</p>
            <div className="flex items-center gap-3 p-3 bg-black/[0.02] rounded-xl">
              <Mail className="w-4 h-4 text-black/60" />
              <span className="text-sm text-black">{stakeholder.email}</span>
            </div>
          </div>

          {/* KYC Status */}
          <div className="space-y-3">
            <p className="text-xs text-black/60 uppercase tracking-wide">KYC Requirements</p>
            <div className="space-y-2">
              {['W-9', 'OFAC Screening', 'Wire Instructions', 'ID Verification'].map((item) => {
                const isMissing = stakeholder.missing?.some(m => item.toLowerCase().includes(m.toLowerCase()));
                return (
                  <div
                    key={item}
                    className={`flex items-center justify-between p-3 rounded-xl ${
                      isMissing ? 'bg-[#FF3B30]/5' : 'bg-[#00C853]/5'
                    }`}
                  >
                    <span className="text-sm text-black">{item}</span>
                    {isMissing ? (
                      <span className="text-xs font-medium text-[#FF3B30]">Missing</span>
                    ) : (
                      <Check className="w-4 h-4 text-[#00C853]" />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-black/5 flex gap-3">
          <button className="flex-1 py-3 rounded-xl bg-black/5 text-black text-sm font-medium hover:bg-black/10 transition-colors">
            Send Reminder
          </button>
          <button className="flex-1 py-3 rounded-xl bg-black text-white text-sm font-medium hover:bg-black/90 transition-colors">
            View Documents
          </button>
        </div>
      </motion.div>
    </>
  );
};
