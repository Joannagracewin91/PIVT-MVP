/**
 * StakeholdersCoverEnhanced - Cover Mode Stakeholders with Entity Selection Sync
 * 
 * This component integrates with the unified PIVT store for entity selection.
 * When a stakeholder is clicked, it updates the global selectedEntity state,
 * which syncs with Glass Mode.
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { springConfig } from '@/lib/animations';
import { TrustShield, TrustBadge } from '../shared/TrustShield';
import { usePIVTStore } from '@/stores/pivtStore';
import { Search, Plus, Mail, Phone, AlertCircle, Check, Clock, ChevronRight, X } from 'lucide-react';

interface StakeholdersCoverEnhancedProps {
  formatAmount: (n: number) => string;
  statusColor: (status: string) => string;
}

export const StakeholdersCoverEnhanced: React.FC<StakeholdersCoverEnhancedProps> = ({
  formatAmount,
  statusColor,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string | null>(null);
  
  // Use the unified store
  const { 
    stakeholders, 
    selectedEntity, 
    selectEntityById,
    clearSelectedEntity 
  } = usePIVTStore();

  const filteredStakeholders = stakeholders.filter(s => {
    const matchesSearch = s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          s.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = !filterStatus || s.status === filterStatus;
    return matchesSearch && matchesFilter;
  });

  const verifiedCount = stakeholders.filter(s => s.status === 'verified').length;
  const pendingCount = stakeholders.filter(s => s.status === 'pending').length;
  const blockedCount = stakeholders.filter(s => s.status === 'blocked').length;

  // Handle stakeholder click - syncs with global store
  const handleStakeholderClick = (stakeholderId: string) => {
    selectEntityById(stakeholderId, 'stakeholder');
  };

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
          {filteredStakeholders.map((stakeholder, index) => {
            const isSelected = selectedEntity?.id === stakeholder.id;
            
            return (
              <motion.button
                key={stakeholder.id}
                layoutId={`stakeholder-${stakeholder.id}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ ...springConfig.standard, delay: index * 0.03 }}
                onClick={() => handleStakeholderClick(stakeholder.id)}
                className={`w-full p-5 flex items-center justify-between border-b border-black/5 last:border-0 transition-colors text-left ${
                  isSelected 
                    ? 'bg-black/5 ring-2 ring-inset ring-black/10' 
                    : 'hover:bg-black/[0.02]'
                }`}
              >
                <div className="flex items-center gap-4">
                  {/* Avatar with status */}
                  <div className="relative">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                      isSelected 
                        ? 'bg-black text-white' 
                        : 'bg-gradient-to-br from-black/5 to-black/10'
                    }`}>
                      <span className={`text-lg font-semibold ${isSelected ? 'text-white' : 'text-black/50'}`}>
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
                      <span className="text-xs text-black/60 capitalize">{stakeholder.type}</span>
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
                    <p className="text-xs text-black/60">
                      {stakeholder.kycComplete ? 'KYC Complete' : 'KYC Pending'}
                    </p>
                  </div>

                  <ChevronRight className={`w-5 h-5 ${isSelected ? 'text-black' : 'text-black/40'}`} />
                </div>
              </motion.button>
            );
          })}
        </AnimatePresence>

        {filteredStakeholders.length === 0 && (
          <div className="p-12 text-center">
            <p className="text-4xl mb-4">🔍</p>
            <p className="text-lg font-medium text-black">No stakeholders found</p>
            <p className="text-sm text-black/60 mt-1">Try adjusting your search or filters</p>
          </div>
        )}
      </motion.div>

      {/* Selection hint */}
      {selectedEntity && selectedEntity.type === 'stakeholder' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 px-4 py-2 bg-black text-white rounded-full text-sm shadow-lg"
        >
          <span className="opacity-60">Selected:</span> {selectedEntity.name}
          <span className="ml-2 opacity-60">• Press ⌘G to view in Glass Mode</span>
        </motion.div>
      )}
    </div>
  );
};

export default StakeholdersCoverEnhanced;
