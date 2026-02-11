/**
 * PaymentHistoryCover - Fully interactive payment history with filtering, export, and detail views
 */

import React, { useState, useMemo } from 'react';
import { usePIVTStore } from '@/stores/pivtStore';
import { motion, AnimatePresence } from 'framer-motion';
import { springConfig } from '@/lib/animations';
import { 
  Search, Filter, Download, DollarSign, Check, X, Clock,
  ChevronDown, ChevronRight, ArrowUpRight, ArrowDownLeft,
  Calendar, Building, CreditCard, FileText, MoreVertical,
  RefreshCw, Eye, Copy, ExternalLink, AlertTriangle
} from 'lucide-react';

interface Payment {
  id: string;
  recipient: string;
  recipientType: 'individual' | 'company' | 'escrow';
  amount: number;
  status: 'completed' | 'pending' | 'failed' | 'processing' | 'scheduled';
  type: 'wire' | 'ach' | 'check' | 'internal';
  date: string;
  time?: string;
  reference: string;
  bankName?: string;
  accountLast4?: string;
  category: string;
  notes?: string;
  approvedBy?: string[];
  failureReason?: string;
}

const payments: Payment[] = [
  {
    id: 'PAY-001',
    recipient: 'Apex Capital Partners',
    recipientType: 'company',
    amount: 35600000,
    status: 'completed',
    type: 'wire',
    date: '2025-01-18',
    time: '10:42 AM',
    reference: 'WIRE-2025-0118-001',
    bankName: 'JPMorgan Chase',
    accountLast4: '4521',
    category: 'Investor Payout',
    approvedBy: ['Sarah Chen', 'Michael Rodriguez'],
  },
  {
    id: 'PAY-002',
    recipient: 'Sarah Chen',
    recipientType: 'individual',
    amount: 28800000,
    status: 'completed',
    type: 'wire',
    date: '2025-01-18',
    time: '10:45 AM',
    reference: 'WIRE-2025-0118-002',
    bankName: 'Bank of America',
    accountLast4: '7832',
    category: 'Founder Payout',
    approvedBy: ['Michael Rodriguez'],
  },
  {
    id: 'PAY-003',
    recipient: 'Innovation Ventures LLC',
    recipientType: 'company',
    amount: 18500000,
    status: 'processing',
    type: 'wire',
    date: '2025-01-18',
    time: '11:00 AM',
    reference: 'WIRE-2025-0118-003',
    bankName: 'Wells Fargo',
    accountLast4: '9012',
    category: 'Investor Payout',
    notes: 'Processing - expected completion within 2 hours',
  },
  {
    id: 'PAY-004',
    recipient: 'Legal Counsel LLP',
    recipientType: 'company',
    amount: 1250000,
    status: 'completed',
    type: 'wire',
    date: '2025-01-17',
    time: '3:30 PM',
    reference: 'WIRE-2025-0117-001',
    bankName: 'Citibank',
    accountLast4: '3456',
    category: 'Legal Fees',
    approvedBy: ['Sarah Chen'],
  },
  {
    id: 'PAY-005',
    recipient: 'Escrow Agent Trust',
    recipientType: 'escrow',
    amount: 5000000,
    status: 'completed',
    type: 'wire',
    date: '2025-01-15',
    time: '9:00 AM',
    reference: 'WIRE-2025-0115-001',
    bankName: 'US Bank',
    accountLast4: '6789',
    category: 'Escrow Funding',
    approvedBy: ['Sarah Chen', 'Michael Rodriguez'],
  },
  {
    id: 'PAY-006',
    recipient: 'Thornwood Holdings',
    recipientType: 'company',
    amount: 12400000,
    status: 'pending',
    type: 'wire',
    date: '2025-01-19',
    reference: 'WIRE-2025-0119-001',
    bankName: 'Goldman Sachs',
    accountLast4: '2345',
    category: 'Investor Payout',
    notes: 'Awaiting final approval',
  },
  {
    id: 'PAY-007',
    recipient: 'Michael Rodriguez',
    recipientType: 'individual',
    amount: 8750000,
    status: 'failed',
    type: 'wire',
    date: '2025-01-16',
    time: '2:15 PM',
    reference: 'WIRE-2025-0116-001',
    bankName: 'Chase',
    accountLast4: '1111',
    category: 'Founder Payout',
    failureReason: 'Invalid routing number - requires correction',
  },
  {
    id: 'PAY-008',
    recipient: 'Tax Authority',
    recipientType: 'company',
    amount: 450000,
    status: 'scheduled',
    type: 'ach',
    date: '2025-01-25',
    reference: 'ACH-2025-0125-001',
    category: 'Tax Withholding',
    notes: 'Scheduled for closing date',
  },
];

export const PaymentHistoryCover: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [dateRange, setDateRange] = useState<string>('all');
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [sortBy, setSortBy] = useState<'date' | 'amount' | 'recipient'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Connect to store for real-time payment updates
  const { payments: storePayments, stakeholders } = usePIVTStore();

  // Merge store payments with mock data
  const allPayments = useMemo(() => {
    const mapped = storePayments.map(p => {
      const s = stakeholders.find(st => st.id === p.recipientId);
      return {
        id: p.id,
        recipient: p.recipientName,
        recipientType: (s?.type === 'shareholder' || s?.type === 'founder' ? 'individual' : 'company') as Payment['recipientType'],
        amount: p.amount,
        status: (p.status === 'kyc_pending' ? 'pending' : p.status) as Payment['status'],
        type: 'wire' as const,
        date: p.scheduledDate || new Date().toISOString().split('T')[0],
        time: new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
        reference: p.wireRef || 'WIRE-' + p.id.slice(0, 8).toUpperCase(),
        bankName: p.bankName || s?.bankName || 'Bank',
        accountLast4: p.accountLast4 || s?.accountLast4 || '****',
        category: p.tierName || 'Payment',
        approvedBy: p.approvedBy ? [p.approvedBy] : undefined,
      };
    });
    const ids = new Set(mapped.map(p => p.id));
    // Merge with mock payments, avoiding duplicates
    const mergedPayments = [...mapped, ...payments.filter(p => !ids.has(p.id))];
    return mergedPayments;
  }, [storePayments, stakeholders]);

  const formatAmount = (amount: number) => {
    if (amount >= 1000000) {
      return `$${(amount / 1000000).toFixed(1)}M`;
    }
    return `$${amount.toLocaleString()}`;
  };

  const defaultStatus = { bg: 'bg-[#8E8E93]/10', text: 'text-[#8E8E93]', icon: <Clock className="w-3 h-3" /> };
  
  const statusColors: Record<string, { bg: string; text: string; icon: React.ReactNode }> = {
    completed: { bg: 'bg-[#00C853]/10', text: 'text-[#00C853]', icon: <Check className="w-3 h-3" /> },
    funded: { bg: 'bg-[#00C853]/10', text: 'text-[#00C853]', icon: <Check className="w-3 h-3" /> },
    ready: { bg: 'bg-[#007AFF]/10', text: 'text-[#007AFF]', icon: <Check className="w-3 h-3" /> },
    pending: { bg: 'bg-[#FF9500]/10', text: 'text-[#FF9500]', icon: <Clock className="w-3 h-3" /> },
    kyc_pending: { bg: 'bg-[#FF9500]/10', text: 'text-[#FF9500]', icon: <Clock className="w-3 h-3" /> },
    processing: { bg: 'bg-[#007AFF]/10', text: 'text-[#007AFF]', icon: <RefreshCw className="w-3 h-3 animate-spin" /> },
    failed: { bg: 'bg-[#FF3B30]/10', text: 'text-[#FF3B30]', icon: <X className="w-3 h-3" /> },
    blocked: { bg: 'bg-[#FF3B30]/10', text: 'text-[#FF3B30]', icon: <AlertTriangle className="w-3 h-3" /> },
    scheduled: { bg: 'bg-[#8E8E93]/10', text: 'text-[#8E8E93]', icon: <Calendar className="w-3 h-3" /> },
  };
  
  const getStatusColor = (status: string) => statusColors[status] || defaultStatus;

  const filteredPayments = useMemo(() => {
    return allPayments
      .filter(p => {
        if (searchQuery && !p.recipient.toLowerCase().includes(searchQuery.toLowerCase()) &&
            !p.reference.toLowerCase().includes(searchQuery.toLowerCase())) {
          return false;
        }
        if (statusFilter !== 'all' && p.status !== statusFilter) return false;
        if (typeFilter !== 'all' && p.type !== typeFilter) return false;
        return true;
      })
      .sort((a, b) => {
        let comparison = 0;
        if (sortBy === 'date') {
          comparison = new Date(a.date).getTime() - new Date(b.date).getTime();
        } else if (sortBy === 'amount') {
          comparison = a.amount - b.amount;
        } else if (sortBy === 'recipient') {
          comparison = a.recipient.localeCompare(b.recipient);
        }
        return sortOrder === 'desc' ? -comparison : comparison;
      });
  }, [searchQuery, statusFilter, typeFilter, sortBy, sortOrder]);

  const stats = useMemo(() => {
    const completed = allPayments.filter(p => p.status === 'completed');
    const pending = allPayments.filter(p => p.status === 'pending' || p.status === 'processing');
    const failed = allPayments.filter(p => p.status === 'failed');
    
    return {
      totalCompleted: completed.reduce((sum, p) => sum + p.amount, 0),
      totalPending: pending.reduce((sum, p) => sum + p.amount, 0),
      completedCount: completed.length,
      pendingCount: pending.length,
      failedCount: failed.length,
    };
  }, []);

  const handleExport = () => {
    // Simulate export
    const csv = [
      ['ID', 'Recipient', 'Amount', 'Status', 'Type', 'Date', 'Reference'].join(','),
      ...filteredPayments.map(p => [
        p.id, p.recipient, p.amount, p.status, p.type, p.date, p.reference
      ].join(','))
    ].join('\n');
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'payment_history.csv';
    a.click();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-black">Payment History</h1>
          <p className="text-sm text-black/60 mt-1">Track all disbursements and transactions</p>
        </div>
        <button
          onClick={handleExport}
          className="flex items-center gap-2 px-4 py-2 bg-black/5 text-black/70 rounded-xl text-sm font-medium hover:bg-black/10 transition-colors"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-xl p-4 shadow-sm"
        >
          <p className="text-xs text-black/50 mb-1">Total Disbursed</p>
          <p className="text-2xl font-bold text-black">{formatAmount(stats.totalCompleted)}</p>
          <p className="text-xs text-[#00C853] mt-1">{stats.completedCount} payments</p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="bg-white rounded-xl p-4 shadow-sm"
        >
          <p className="text-xs text-black/50 mb-1">Pending</p>
          <p className="text-2xl font-bold text-black">{formatAmount(stats.totalPending)}</p>
          <p className="text-xs text-[#FF9500] mt-1">{stats.pendingCount} payments</p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-xl p-4 shadow-sm"
        >
          <p className="text-xs text-black/50 mb-1">Failed</p>
          <p className="text-2xl font-bold text-black">{stats.failedCount}</p>
          <p className="text-xs text-[#FF3B30] mt-1">Requires attention</p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="bg-white rounded-xl p-4 shadow-sm"
        >
          <p className="text-xs text-black/50 mb-1">Success Rate</p>
          <p className="text-2xl font-bold text-black">
            {Math.round((stats.completedCount / payments.length) * 100)}%
          </p>
          <p className="text-xs text-black/50 mt-1">All time</p>
        </motion.div>
      </div>

      {/* Search and Filters */}
      <div className="bg-white rounded-xl shadow-sm p-4">
        <div className="flex items-center gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-black/30" />
            <input
              type="text"
              placeholder="Search by recipient or reference..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-black/5 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#007AFF]/20"
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              showFilters ? 'bg-[#007AFF] text-white' : 'bg-black/5 text-black/70 hover:bg-black/10'
            }`}
          >
            <Filter className="w-4 h-4" />
            Filters
            {(statusFilter !== 'all' || typeFilter !== 'all') && (
              <span className="w-2 h-2 rounded-full bg-[#FF3B30]" />
            )}
          </button>
        </div>

        {/* Expanded Filters */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="mt-4 pt-4 border-t border-black/5"
            >
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-black/50 mb-2">Status</label>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="w-full px-3 py-2 bg-black/5 rounded-lg text-sm focus:outline-none"
                  >
                    <option value="all">All Statuses</option>
                    <option value="completed">Completed</option>
                    <option value="pending">Pending</option>
                    <option value="processing">Processing</option>
                    <option value="failed">Failed</option>
                    <option value="scheduled">Scheduled</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-black/50 mb-2">Type</label>
                  <select
                    value={typeFilter}
                    onChange={(e) => setTypeFilter(e.target.value)}
                    className="w-full px-3 py-2 bg-black/5 rounded-lg text-sm focus:outline-none"
                  >
                    <option value="all">All Types</option>
                    <option value="wire">Wire Transfer</option>
                    <option value="ach">ACH</option>
                    <option value="check">Check</option>
                    <option value="internal">Internal</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-black/50 mb-2">Sort By</label>
                  <div className="flex gap-2">
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as any)}
                      className="flex-1 px-3 py-2 bg-black/5 rounded-lg text-sm focus:outline-none"
                    >
                      <option value="date">Date</option>
                      <option value="amount">Amount</option>
                      <option value="recipient">Recipient</option>
                    </select>
                    <button
                      onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                      className="px-3 py-2 bg-black/5 rounded-lg text-sm hover:bg-black/10"
                    >
                      {sortOrder === 'asc' ? '↑' : '↓'}
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Payments Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={springConfig.standard}
        className="bg-white rounded-xl shadow-sm overflow-hidden"
      >
        {/* Table Header */}
        <div className="grid grid-cols-12 gap-4 px-6 py-3 bg-black/[0.02] border-b border-black/5 text-xs font-medium text-black/50">
          <div className="col-span-3">Recipient</div>
          <div className="col-span-2">Amount</div>
          <div className="col-span-2">Status</div>
          <div className="col-span-2">Type</div>
          <div className="col-span-2">Date</div>
          <div className="col-span-1"></div>
        </div>

        {/* Table Body */}
        {filteredPayments.map((payment, index) => (
          <motion.div
            key={payment.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: index * 0.02 }}
            className="grid grid-cols-12 gap-4 px-6 py-4 border-b border-black/5 last:border-0 hover:bg-black/[0.02] cursor-pointer transition-colors"
            onClick={() => setSelectedPayment(payment)}
          >
            {/* Recipient */}
            <div className="col-span-3 flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                payment.recipientType === 'individual' ? 'bg-[#007AFF]/10' :
                payment.recipientType === 'escrow' ? 'bg-[#FF9500]/10' :
                'bg-[#00C853]/10'
              }`}>
                {payment.recipientType === 'individual' ? (
                  <DollarSign className="w-5 h-5 text-[#007AFF]" />
                ) : payment.recipientType === 'escrow' ? (
                  <Building className="w-5 h-5 text-[#FF9500]" />
                ) : (
                  <Building className="w-5 h-5 text-[#00C853]" />
                )}
              </div>
              <div>
                <p className="font-medium text-black text-sm">{payment.recipient}</p>
                <p className="text-xs text-black/50">{payment.reference}</p>
              </div>
            </div>

            {/* Amount */}
            <div className="col-span-2 flex items-center">
              <span className="text-sm font-semibold text-black">{formatAmount(payment.amount)}</span>
            </div>

            {/* Status */}
            <div className="col-span-2 flex items-center">
              <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(payment.status).bg} ${getStatusColor(payment.status).text}`}>
                {getStatusColor(payment.status).icon}
                {payment.status.charAt(0).toUpperCase() + payment.status.slice(1)}
              </span>
            </div>

            {/* Type */}
            <div className="col-span-2 flex items-center">
              <span className="text-sm text-black/60 uppercase">{payment.type}</span>
            </div>

            {/* Date */}
            <div className="col-span-2 flex items-center">
              <div>
                <p className="text-sm text-black">{payment.date}</p>
                {payment.time && <p className="text-xs text-black/50">{payment.time}</p>}
              </div>
            </div>

            {/* Actions */}
            <div className="col-span-1 flex items-center justify-end">
              <button className="p-2 rounded-lg hover:bg-black/5 transition-colors">
                <MoreVertical className="w-4 h-4 text-black/40" />
              </button>
            </div>
          </motion.div>
        ))}

        {filteredPayments.length === 0 && (
          <div className="py-12 text-center">
            <DollarSign className="w-12 h-12 mx-auto mb-3 text-black/20" />
            <p className="text-black/50">No payments found</p>
          </div>
        )}
      </motion.div>

      {/* Payment Detail Modal */}
      <AnimatePresence>
        {selectedPayment && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
            onClick={() => setSelectedPayment(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="p-6 border-b border-black/5">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-black">{selectedPayment.recipient}</h3>
                    <p className="text-sm text-black/50">{selectedPayment.reference}</p>
                  </div>
                  <button
                    onClick={() => setSelectedPayment(null)}
                    className="p-2 rounded-lg hover:bg-black/5"
                  >
                    <X className="w-5 h-5 text-black/60" />
                  </button>
                </div>
              </div>

              {/* Amount */}
              <div className="p-6 bg-black/[0.02]">
                <p className="text-sm text-black/50 mb-1">Payment Amount</p>
                <p className="text-3xl font-bold text-black">{formatAmount(selectedPayment.amount)}</p>
                <span className={`inline-flex items-center gap-1 mt-2 px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(selectedPayment.status).bg} ${getStatusColor(selectedPayment.status).text}`}>
                  {getStatusColor(selectedPayment.status).icon}
                  {selectedPayment.status.charAt(0).toUpperCase() + selectedPayment.status.slice(1)}
                </span>
              </div>

              {/* Details */}
              <div className="p-6 space-y-4">
                {selectedPayment.failureReason && (
                  <div className="p-3 bg-[#FF3B30]/10 rounded-xl flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-[#FF3B30] flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-[#FF3B30]">Payment Failed</p>
                      <p className="text-sm text-[#FF3B30]/80">{selectedPayment.failureReason}</p>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-black/50 mb-1">Payment Type</p>
                    <p className="text-sm font-medium text-black uppercase">{selectedPayment.type}</p>
                  </div>
                  <div>
                    <p className="text-xs text-black/50 mb-1">Category</p>
                    <p className="text-sm font-medium text-black">{selectedPayment.category}</p>
                  </div>
                  <div>
                    <p className="text-xs text-black/50 mb-1">Date</p>
                    <p className="text-sm font-medium text-black">{selectedPayment.date}</p>
                  </div>
                  {selectedPayment.time && (
                    <div>
                      <p className="text-xs text-black/50 mb-1">Time</p>
                      <p className="text-sm font-medium text-black">{selectedPayment.time}</p>
                    </div>
                  )}
                </div>

                {selectedPayment.bankName && (
                  <div className="p-3 bg-black/5 rounded-xl">
                    <div className="flex items-center gap-3">
                      <CreditCard className="w-5 h-5 text-black/40" />
                      <div>
                        <p className="text-sm font-medium text-black">{selectedPayment.bankName}</p>
                        <p className="text-xs text-black/50">Account ••••{selectedPayment.accountLast4}</p>
                      </div>
                    </div>
                  </div>
                )}

                {selectedPayment.approvedBy && selectedPayment.approvedBy.length > 0 && (
                  <div>
                    <p className="text-xs text-black/50 mb-2">Approved By</p>
                    <div className="flex flex-wrap gap-2">
                      {selectedPayment.approvedBy.map((name, i) => (
                        <span key={i} className="px-3 py-1 bg-[#00C853]/10 text-[#00C853] rounded-full text-xs font-medium">
                          {name}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {selectedPayment.notes && (
                  <div>
                    <p className="text-xs text-black/50 mb-1">Notes</p>
                    <p className="text-sm text-black/70">{selectedPayment.notes}</p>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="p-6 border-t border-black/5 flex gap-3">
                <button className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-black/5 text-black/70 font-medium hover:bg-black/10 transition-colors">
                  <Copy className="w-4 h-4" />
                  Copy Reference
                </button>
                <button className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-black/5 text-black/70 font-medium hover:bg-black/10 transition-colors">
                  <FileText className="w-4 h-4" />
                  View Receipt
                </button>
                {selectedPayment.status === 'failed' && (
                  <button className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#007AFF] text-white font-medium hover:bg-[#0066CC] transition-colors">
                    <RefreshCw className="w-4 h-4" />
                    Retry
                  </button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default PaymentHistoryCover;
