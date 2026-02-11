import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { springConfig } from '@/lib/animations';
import { Plus, Search, Filter, ChevronRight, Calendar, Users, FileText, Building } from 'lucide-react';
import { PROJECT_ATLAS, PROJECT_BEACON, PROJECT_CIPHER } from '@/stores/enhancedDemoData';

interface DealsCoverProps {
  selectedDeal: string;
  onSelectDeal: (dealId: string) => void;
  formatAmount: (n: number) => string;
  statusColor: (status: string) => string;
}

// Enhanced deals data from real-world based mock data
const enhancedDeals = [
  {
    id: 'atlas',
    name: PROJECT_ATLAS.name,
    code: PROJECT_ATLAS.code,
    total: PROJECT_ATLAS.totalValue,
    ready: PROJECT_ATLAS.readyToDisburse,
    readyPercentage: PROJECT_ATLAS.readyPercentage,
    status: PROJECT_ATLAS.status,
    type: PROJECT_ATLAS.type,
    subType: PROJECT_ATLAS.subType,
    closing: PROJECT_ATLAS.closingDate,
    parties: PROJECT_ATLAS.parties.length,
    documents: PROJECT_ATLAS.documents.length,
    capTableEntries: PROJECT_ATLAS.capTable.length,
    waterfallTiers: PROJECT_ATLAS.waterfall.length,
    buyer: PROJECT_ATLAS.parties.find(p => p.role === 'Buyer')?.name || 'N/A',
    seller: PROJECT_ATLAS.parties.find(p => p.role === 'Seller')?.name || 'N/A',
    sector: PROJECT_ATLAS.sector,
  },
  {
    id: 'beacon',
    name: PROJECT_BEACON.name,
    code: PROJECT_BEACON.code,
    total: PROJECT_BEACON.totalValue,
    ready: PROJECT_BEACON.readyToDisburse,
    readyPercentage: PROJECT_BEACON.readyPercentage,
    status: PROJECT_BEACON.status,
    type: PROJECT_BEACON.type,
    subType: PROJECT_BEACON.subType,
    closing: PROJECT_BEACON.closingDate,
    parties: PROJECT_BEACON.parties.length,
    documents: PROJECT_BEACON.documents.length,
    capTableEntries: PROJECT_BEACON.lenders?.length || 0,
    waterfallTiers: PROJECT_BEACON.waterfall.length,
    buyer: PROJECT_BEACON.parties.find(p => p.role === 'Borrower')?.name || 'N/A',
    seller: 'N/A',
    sector: PROJECT_BEACON.sector,
  },
  {
    id: 'cipher',
    name: PROJECT_CIPHER.name,
    code: PROJECT_CIPHER.code,
    total: PROJECT_CIPHER.totalValue,
    ready: PROJECT_CIPHER.readyToDisburse,
    readyPercentage: PROJECT_CIPHER.readyPercentage,
    status: PROJECT_CIPHER.status,
    type: PROJECT_CIPHER.type,
    subType: PROJECT_CIPHER.subType,
    closing: PROJECT_CIPHER.closingDate,
    parties: PROJECT_CIPHER.parties.length,
    documents: PROJECT_CIPHER.documents.length,
    capTableEntries: PROJECT_CIPHER.capTable.length,
    waterfallTiers: PROJECT_CIPHER.waterfall.length,
    buyer: PROJECT_CIPHER.parties.find(p => p.role === 'Buyer')?.name || 'N/A',
    seller: PROJECT_CIPHER.parties.find(p => p.role === 'Seller')?.name || 'N/A',
    sector: PROJECT_CIPHER.sector,
  },
];

export const DealsCover: React.FC<DealsCoverProps> = ({
  selectedDeal,
  onSelectDeal,
  formatAmount,
  statusColor,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<string | null>(null);
  const [showWizard, setShowWizard] = useState(false);

  const filteredDeals = enhancedDeals.filter(deal => {
    const matchesSearch = deal.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          deal.code.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = !filterType || deal.type === filterType;
    return matchesSearch && matchesFilter;
  });

  // Calculate totals
  const totalValue = enhancedDeals.reduce((sum, d) => sum + d.total, 0);
  const totalParties = enhancedDeals.reduce((sum, d) => sum + d.parties, 0);
  const totalDocuments = enhancedDeals.reduce((sum, d) => sum + d.documents, 0);

  return (
    <div className="space-y-6">
      {/* Header with Summary Stats */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-black">Deals</h1>
          <p className="text-sm text-black/60 mt-1">
            {enhancedDeals.length} active deals · {totalParties} parties · {totalDocuments} documents
          </p>
        </div>
        <button
          onClick={() => setShowWizard(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-black text-white text-sm font-medium hover:bg-black/90 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>New Deal</span>
        </button>
      </div>

      {/* Portfolio Summary */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-4 border border-black/5">
          <p className="text-xs text-black/60 uppercase tracking-wider">Total Portfolio Value</p>
          <p className="text-2xl font-semibold text-black mt-1 pivt-financial-number">{formatAmount(totalValue)}</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-black/5">
          <p className="text-xs text-black/60 uppercase tracking-wider">Active Deals</p>
          <p className="text-2xl font-semibold text-black mt-1">{enhancedDeals.length}</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-black/5">
          <p className="text-xs text-black/60 uppercase tracking-wider">Total Parties</p>
          <p className="text-2xl font-semibold text-black mt-1">{totalParties}</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-black/5">
          <p className="text-xs text-black/60 uppercase tracking-wider">Documents Processed</p>
          <p className="text-2xl font-semibold text-black mt-1">{totalDocuments}</p>
        </div>
      </div>

      {/* Search and Filter */}
      <div className="flex items-center gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-black/60" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search deals by name or code..."
            className="w-full pl-11 pr-4 py-3 rounded-xl bg-white border border-black/10 text-sm outline-none focus:border-black/20 transition-colors"
          />
        </div>
        <div className="flex items-center gap-2">
          {['M&A', 'Credit'].map(type => (
            <button
              key={type}
              onClick={() => setFilterType(filterType === type ? null : type)}
              className={`px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                filterType === type
                  ? 'bg-black text-white'
                  : 'bg-white border border-black/10 text-black/60 hover:bg-black/5'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {/* Deals Grid */}
      <div className="grid grid-cols-1 gap-4">
        <AnimatePresence mode="popLayout">
          {filteredDeals.map((deal, index) => (
            <motion.div
              key={deal.id}
              layoutId={`deal-${deal.id}`}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ ...springConfig.standard, delay: index * 0.05 }}
              onClick={() => onSelectDeal(deal.id)}
              className={`bg-white rounded-2xl p-6 shadow-sm cursor-pointer transition-all hover:shadow-md ${
                selectedDeal === deal.id ? 'ring-2 ring-black' : ''
              }`}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-4">
                  {/* Deal icon with status indicator */}
                  <div className="relative">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-black/5 to-black/10 flex items-center justify-center">
                      <span className="text-2xl font-bold text-black/40">
                        {deal.code.charAt(0)}
                      </span>
                    </div>
                    <div
                      className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white"
                      style={{ backgroundColor: statusColor(deal.status) }}
                    />
                  </div>
                  
                  <div>
                    <h3 className="text-lg font-semibold text-black">{deal.name}</h3>
                    <div className="flex items-center gap-3 mt-1">
                      <span
                        className="px-2 py-0.5 rounded-full text-xs font-medium"
                        style={{
                          backgroundColor: `${statusColor(deal.status)}15`,
                          color: statusColor(deal.status),
                        }}
                      >
                        {deal.status}
                      </span>
                      <span className="text-xs text-black/60">{deal.type}</span>
                      <span className="text-xs text-black/40">·</span>
                      <span className="text-xs text-black/60">{deal.subType}</span>
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <p className="text-2xl font-semibold text-black pivt-financial-number">
                    {formatAmount(deal.total)}
                  </p>
                  <p className="text-sm text-black/60">Total Value</p>
                </div>
              </div>

              {/* Progress */}
              <div className="mb-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-black/60">Ready to disburse</span>
                  <span className="text-sm font-medium text-black">
                    {formatAmount(deal.ready)} ({deal.readyPercentage}%)
                  </span>
                </div>
                <div className="h-2 bg-black/5 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${deal.readyPercentage}%` }}
                    transition={springConfig.standard}
                    className="h-full rounded-full"
                    style={{ backgroundColor: statusColor(deal.status) }}
                  />
                </div>
              </div>

              {/* Deal Details Grid */}
              <div className="grid grid-cols-2 gap-4 mb-4 p-4 bg-black/[0.02] rounded-xl">
                <div>
                  <p className="text-xs text-black/50 uppercase tracking-wider">Buyer/Borrower</p>
                  <p className="text-sm font-medium text-black mt-0.5 truncate">{deal.buyer}</p>
                </div>
                {deal.seller !== 'N/A' && (
                  <div>
                    <p className="text-xs text-black/50 uppercase tracking-wider">Seller</p>
                    <p className="text-sm font-medium text-black mt-0.5 truncate">{deal.seller}</p>
                  </div>
                )}
                <div>
                  <p className="text-xs text-black/50 uppercase tracking-wider">Sector</p>
                  <p className="text-sm font-medium text-black mt-0.5">{deal.sector}</p>
                </div>
                <div>
                  <p className="text-xs text-black/50 uppercase tracking-wider">Waterfall Tiers</p>
                  <p className="text-sm font-medium text-black mt-0.5">{deal.waterfallTiers} tiers</p>
                </div>
              </div>

              {/* Quick stats */}
              <div className="flex items-center justify-between pt-4 border-t border-black/5">
                <div className="flex items-center gap-6">
                  <div className="flex items-center gap-2 text-black/60">
                    <Calendar className="w-4 h-4" />
                    <span className="text-sm text-black">{deal.closing}</span>
                  </div>
                  <div className="flex items-center gap-2 text-black/60">
                    <Users className="w-4 h-4" />
                    <span className="text-sm font-medium text-black">{deal.parties} parties</span>
                  </div>
                  <div className="flex items-center gap-2 text-black/60">
                    <FileText className="w-4 h-4" />
                    <span className="text-sm font-medium text-black">{deal.documents} docs</span>
                  </div>
                  <div className="flex items-center gap-2 text-black/60">
                    <Building className="w-4 h-4" />
                    <span className="text-sm text-black">{deal.capTableEntries} cap table</span>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-black/40" />
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Empty state */}
      {filteredDeals.length === 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="bg-white rounded-2xl p-12 text-center"
        >
          <p className="text-4xl mb-4">🔍</p>
          <p className="text-lg font-medium text-black">No deals found</p>
          <p className="text-sm text-black/60 mt-1">Try adjusting your search or filters</p>
        </motion.div>
      )}

      {/* New Deal Wizard Modal */}
      <AnimatePresence>
        {showWizard && (
          <DealWizardModal onClose={() => setShowWizard(false)} />
        )}
      </AnimatePresence>
    </div>
  );
};

// Deal Wizard Modal
const DealWizardModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [step, setStep] = useState(1);
  const [dealData, setDealData] = useState({
    name: '',
    type: 'M&A',
    amount: '',
    closingDate: '',
  });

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
        <div className="px-6 py-4 border-b border-black/5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-black">Create New Deal</h2>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg hover:bg-black/5 flex items-center justify-center transition-colors"
            >
              ✕
            </button>
          </div>
          {/* Progress */}
          <div className="flex items-center gap-2 mt-4">
            {[1, 2, 3].map(s => (
              <div
                key={s}
                className={`flex-1 h-1 rounded-full ${
                  s <= step ? 'bg-black' : 'bg-black/10'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={springConfig.standard}
                className="space-y-4"
              >
                <div>
                  <label className="block text-sm font-medium text-black mb-2">Deal Name</label>
                  <input
                    type="text"
                    value={dealData.name}
                    onChange={(e) => setDealData({ ...dealData, name: e.target.value })}
                    placeholder="e.g., Project DELTA"
                    className="w-full px-4 py-3 rounded-xl border border-black/10 outline-none focus:border-black/20 transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-black mb-2">Deal Type</label>
                  <div className="flex gap-2">
                    {['M&A', 'Credit', 'Real Estate'].map(type => (
                      <button
                        key={type}
                        onClick={() => setDealData({ ...dealData, type })}
                        className={`flex-1 py-3 rounded-xl text-sm font-medium transition-colors ${
                          dealData.type === type
                            ? 'bg-black text-white'
                            : 'bg-black/5 text-black/60 hover:bg-black/10'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={springConfig.standard}
                className="space-y-4"
              >
                <div>
                  <label className="block text-sm font-medium text-black mb-2">Deal Amount</label>
                  <input
                    type="text"
                    value={dealData.amount}
                    onChange={(e) => setDealData({ ...dealData, amount: e.target.value })}
                    placeholder="$0.00"
                    className="w-full px-4 py-3 rounded-xl border border-black/10 outline-none focus:border-black/20 transition-colors text-2xl font-semibold text-black pivt-financial-number"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-black mb-2">Expected Closing</label>
                  <input
                    type="date"
                    value={dealData.closingDate}
                    onChange={(e) => setDealData({ ...dealData, closingDate: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-black/10 outline-none focus:border-black/20 transition-colors"
                  />
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={springConfig.standard}
                className="text-center py-8"
              >
                <div className="w-16 h-16 rounded-full bg-[#00C853]/10 flex items-center justify-center mx-auto mb-4">
                  <span className="text-3xl text-black">✓</span>
                </div>
                <h3 className="text-xl font-semibold text-black mb-2">Ready to Create</h3>
                <p className="text-black/60">
                  {dealData.name || 'New Deal'} • {dealData.type} • {dealData.amount || '$0'}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-black/5 flex items-center justify-between">
          <button
            onClick={() => step > 1 ? setStep(step - 1) : onClose()}
            className="px-4 py-2 text-sm text-black/60 hover:text-black transition-colors"
          >
            {step > 1 ? 'Back' : 'Cancel'}
          </button>
          <button
            onClick={() => step < 3 ? setStep(step + 1) : onClose()}
            className="px-6 py-2.5 rounded-xl bg-black text-white text-sm font-medium hover:bg-black/90 transition-colors"
          >
            {step < 3 ? 'Continue' : 'Create Deal'}
          </button>
        </div>
      </motion.div>
    </>
  );
};
