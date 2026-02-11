import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { springConfig } from '@/lib/animations';
import { 
  DollarSign, Send, Clock, CheckCircle2, AlertCircle, 
  ChevronRight, Filter, Search, Download, ArrowUpRight,
  ArrowDownRight, Building2, User, Wallet, CreditCard
} from 'lucide-react';
import { PROJECT_ATLAS, PROJECT_BEACON, PROJECT_CIPHER } from '@/stores/enhancedDemoData';

interface PaymentsCoverProps {
  selectedDeal: string;
  onSelectDeal: (dealId: string) => void;
  formatAmount: (n: number) => string;
  statusColor: (status: string) => string;
  onNavigate?: (section: string) => void;
}

const allDeals = [PROJECT_ATLAS, PROJECT_BEACON, PROJECT_CIPHER];

// Generate mock payment transactions from deal data
const generatePayments = () => {
  const payments: Array<{
    id: string;
    dealCode: string;
    dealName: string;
    recipient: string;
    recipientType: string;
    amount: number;
    status: 'pending' | 'processing' | 'completed' | 'failed';
    date: string;
    tier: string;
  }> = [];

  allDeals.forEach(deal => {
    deal.waterfall.forEach((tier, tierIdx) => {
      // Generate 1-3 payments per tier
      const numPayments = Math.min(3, tier.recipients);
      for (let i = 0; i < numPayments; i++) {
        const party = deal.parties[i % deal.parties.length];
        payments.push({
          id: `${deal.code}-${tier.id}-${i}`,
          dealCode: deal.code,
          dealName: deal.name,
          recipient: party.name,
          recipientType: party.type,
          amount: tier.amount / tier.recipients,
          status: tierIdx < 2 ? 'completed' : tierIdx < 4 ? 'processing' : 'pending',
          date: new Date(Date.now() - (tierIdx * 24 * 60 * 60 * 1000)).toISOString().split('T')[0],
          tier: tier.name,
        });
      }
    });
  });

  return payments.slice(0, 20);
};

export const PaymentsCover: React.FC<PaymentsCoverProps> = ({
  selectedDeal,
  onSelectDeal,
  formatAmount,
  statusColor,
  onNavigate,
}) => {
  const [activeDeal, setActiveDeal] = useState<string | null>(null);
  const [activeStatus, setActiveStatus] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const payments = generatePayments();

  // Filter payments
  const filteredPayments = payments.filter(p => {
    const matchesDeal = !activeDeal || p.dealCode.toLowerCase() === activeDeal;
    const matchesStatus = !activeStatus || p.status === activeStatus;
    const matchesSearch = !searchQuery || 
      p.recipient.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.dealName.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesDeal && matchesStatus && matchesSearch;
  });

  // Stats
  const stats = {
    total: payments.reduce((sum, p) => sum + p.amount, 0),
    completed: payments.filter(p => p.status === 'completed').reduce((sum, p) => sum + p.amount, 0),
    pending: payments.filter(p => p.status === 'pending').reduce((sum, p) => sum + p.amount, 0),
    processing: payments.filter(p => p.status === 'processing').reduce((sum, p) => sum + p.amount, 0),
  };

  const statusCounts = {
    pending: payments.filter(p => p.status === 'pending').length,
    processing: payments.filter(p => p.status === 'processing').length,
    completed: payments.filter(p => p.status === 'completed').length,
    failed: payments.filter(p => p.status === 'failed').length,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-black">Payments</h1>
          <p className="text-black/60 mt-1">
            {payments.length} transactions · {formatAmount(stats.total)} total
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-4 py-2.5 bg-white border border-black/10 rounded-xl text-sm font-medium hover:bg-black/5 transition-colors">
            <Download className="w-4 h-4" />
            Export
          </button>
          <button className="flex items-center gap-2 px-4 py-2.5 bg-black text-white rounded-xl text-sm font-medium hover:bg-black/90 transition-colors">
            <Send className="w-4 h-4" />
            New Payment
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-4 border border-black/5">
          <div className="flex items-center gap-2 mb-2">
            <Wallet className="w-4 h-4 text-black/40" />
            <p className="text-xs text-black/50 uppercase tracking-wider">Total Volume</p>
          </div>
          <p className="text-2xl font-semibold text-black pivt-financial-number">
            {formatAmount(stats.total)}
          </p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-black/5">
          <div className="flex items-center gap-2 mb-2">
            <CheckCircle2 className="w-4 h-4 text-green-500" />
            <p className="text-xs text-black/50 uppercase tracking-wider">Completed</p>
          </div>
          <p className="text-2xl font-semibold text-green-600 pivt-financial-number">
            {formatAmount(stats.completed)}
          </p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-black/5">
          <div className="flex items-center gap-2 mb-2">
            <Clock className="w-4 h-4 text-blue-500" />
            <p className="text-xs text-black/50 uppercase tracking-wider">Processing</p>
          </div>
          <p className="text-2xl font-semibold text-blue-600 pivt-financial-number">
            {formatAmount(stats.processing)}
          </p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-black/5">
          <div className="flex items-center gap-2 mb-2">
            <AlertCircle className="w-4 h-4 text-amber-500" />
            <p className="text-xs text-black/50 uppercase tracking-wider">Pending</p>
          </div>
          <p className="text-2xl font-semibold text-amber-600 pivt-financial-number">
            {formatAmount(stats.pending)}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          <button
            onClick={() => setActiveDeal(null)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
              !activeDeal
                ? 'bg-black text-white'
                : 'bg-black/5 text-black/70 hover:bg-black/10'
            }`}
          >
            All Deals
          </button>
          {allDeals.map(deal => (
            <button
              key={deal.code}
              onClick={() => setActiveDeal(deal.code.toLowerCase())}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                activeDeal === deal.code.toLowerCase()
                  ? 'bg-black text-white'
                  : 'bg-black/5 text-black/70 hover:bg-black/10'
              }`}
            >
              {deal.code}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          {(['pending', 'processing', 'completed'] as const).map(status => (
            <button
              key={status}
              onClick={() => setActiveStatus(activeStatus === status ? null : status)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all flex items-center gap-1 ${
                activeStatus === status
                  ? status === 'completed' ? 'bg-green-100 text-green-700' :
                    status === 'processing' ? 'bg-blue-100 text-blue-700' :
                    'bg-amber-100 text-amber-700'
                  : 'bg-black/5 text-black/70 hover:bg-black/10'
              }`}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
              <span className="text-xs opacity-70">({statusCounts[status]})</span>
            </button>
          ))}
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-black/40" />
        <input
          type="text"
          placeholder="Search payments by recipient or deal..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-3 bg-white border border-black/10 rounded-xl text-sm focus:outline-none focus:border-black/30"
        />
      </div>

      {/* Payment List */}
      <div className="bg-white rounded-2xl border border-black/5 overflow-hidden">
        <div className="grid grid-cols-12 gap-4 p-4 border-b border-black/5 bg-black/[0.02]">
          <div className="col-span-4 text-xs font-medium text-black/50 uppercase tracking-wider">Recipient</div>
          <div className="col-span-2 text-xs font-medium text-black/50 uppercase tracking-wider">Deal</div>
          <div className="col-span-2 text-xs font-medium text-black/50 uppercase tracking-wider">Tier</div>
          <div className="col-span-2 text-xs font-medium text-black/50 uppercase tracking-wider text-right">Amount</div>
          <div className="col-span-2 text-xs font-medium text-black/50 uppercase tracking-wider text-right">Status</div>
        </div>
        <div className="divide-y divide-black/5 max-h-[400px] overflow-auto">
          {filteredPayments.map((payment, idx) => (
            <motion.div
              key={payment.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.02 }}
              className="grid grid-cols-12 gap-4 p-4 hover:bg-black/[0.02] transition-colors cursor-pointer"
              onClick={() => onNavigate?.('waterfall')}
            >
              <div className="col-span-4 flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                  payment.recipientType === 'buyer' || payment.recipientType === 'seller' ? 'bg-blue-100' :
                  payment.recipientType === 'lender' ? 'bg-purple-100' :
                  'bg-black/5'
                }`}>
                  {payment.recipientType === 'buyer' || payment.recipientType === 'seller' ? 
                    <Building2 className="w-5 h-5 text-blue-600" /> :
                    <User className="w-5 h-5 text-black/60" />
                  }
                </div>
                <div>
                  <p className="text-sm font-medium text-black">{payment.recipient}</p>
                  <p className="text-xs text-black/50">{payment.recipientType}</p>
                </div>
              </div>
              <div className="col-span-2 flex items-center">
                <span className="text-sm text-black/70">{payment.dealCode}</span>
              </div>
              <div className="col-span-2 flex items-center">
                <span className="text-xs text-black/50 truncate">{payment.tier}</span>
              </div>
              <div className="col-span-2 flex items-center justify-end">
                <span className="text-sm font-medium text-black pivt-financial-number">
                  {formatAmount(payment.amount)}
                </span>
              </div>
              <div className="col-span-2 flex items-center justify-end">
                <span className={`px-2 py-1 rounded-lg text-xs font-medium ${
                  payment.status === 'completed' ? 'bg-green-100 text-green-700' :
                  payment.status === 'processing' ? 'bg-blue-100 text-blue-700' :
                  payment.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                  'bg-red-100 text-red-700'
                }`}>
                  {payment.status}
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-3 gap-4">
        <motion.button
          onClick={() => onNavigate?.('waterfall-calc')}
          className="p-4 bg-white rounded-xl border border-black/5 hover:border-black/20 transition-all flex items-center justify-between"
          whileHover={{ scale: 1.01 }}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-black/5 flex items-center justify-center">
              <ArrowUpRight className="w-5 h-5 text-black/60" />
            </div>
            <span className="text-sm font-medium text-black">Waterfall Calculator</span>
          </div>
          <ChevronRight className="w-4 h-4 text-black/30" />
        </motion.button>
        <motion.button
          onClick={() => onNavigate?.('stakeholders')}
          className="p-4 bg-white rounded-xl border border-black/5 hover:border-black/20 transition-all flex items-center justify-between"
          whileHover={{ scale: 1.01 }}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-black/5 flex items-center justify-center">
              <User className="w-5 h-5 text-black/60" />
            </div>
            <span className="text-sm font-medium text-black">View Recipients</span>
          </div>
          <ChevronRight className="w-4 h-4 text-black/30" />
        </motion.button>
        <motion.button
          onClick={() => onNavigate?.('deals')}
          className="p-4 bg-white rounded-xl border border-black/5 hover:border-black/20 transition-all flex items-center justify-between"
          whileHover={{ scale: 1.01 }}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-black/5 flex items-center justify-center">
              <CreditCard className="w-5 h-5 text-black/60" />
            </div>
            <span className="text-sm font-medium text-black">Deal Overview</span>
          </div>
          <ChevronRight className="w-4 h-4 text-black/30" />
        </motion.button>
      </div>
    </div>
  );
};

export default PaymentsCover;
