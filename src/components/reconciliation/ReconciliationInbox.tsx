import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Inbox,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Clock,
  Upload,
  Download,
  Search,
  Filter,
  ChevronDown,
  ChevronRight,
  ArrowRight,
  RefreshCw,
  FileText,
  DollarSign,
  Building,
  User,
  Link,
  Eye,
  Check,
  X,
  RotateCcw,
  AlertCircle,
  Banknote,
  ArrowUpRight,
  ArrowDownLeft,
} from 'lucide-react';

// Types
interface BankTransaction {
  id: string;
  transaction_date: string;
  description: string;
  amount_cents: number;
  bank_reference: string;
  counterparty_name: string;
  match_status: 'unmatched' | 'auto_matched' | 'manual_matched' | 'exception';
  match_confidence?: number;
  matched_payment_id?: string;
  matched_payment_name?: string;
}

interface ReconciliationException {
  id: string;
  bank_transaction_id?: string;
  payment_id?: string;
  exception_type: 'short_pay' | 'over_pay' | 'duplicate' | 'unmatched_credit' | 'unmatched_debit' | 'name_mismatch' | 'returned' | 'partial' | 'unknown';
  severity: 'info' | 'warning' | 'critical';
  message: string;
  expected_amount_cents?: number;
  actual_amount_cents?: number;
  variance_cents?: number;
  suggested_action: string;
  status: 'open' | 'resolved' | 'escalated' | 'ignored';
  counterparty_name?: string;
  return_code?: string;
  return_reason?: string;
}

interface Payment {
  id: string;
  stakeholder_name: string;
  amount_cents: number;
  status: 'released' | 'confirmed' | 'returned';
  bank_reference?: string;
  released_at: string;
}

// Demo data
const DEMO_TRANSACTIONS: BankTransaction[] = [
  {
    id: 'bt-1',
    transaction_date: '2025-01-10',
    description: 'WIRE OUT - SEQUOIA CAPITAL FUND XV',
    amount_cents: -52340000000,
    bank_reference: 'WIR20250110001',
    counterparty_name: 'Sequoia Capital Fund XV',
    match_status: 'auto_matched',
    match_confidence: 0.99,
    matched_payment_id: 'pay-1',
    matched_payment_name: 'Sequoia Capital Fund XV',
  },
  {
    id: 'bt-2',
    transaction_date: '2025-01-10',
    description: 'WIRE OUT - SARAH CHEN',
    amount_cents: -18470000000,
    bank_reference: 'WIR20250110002',
    counterparty_name: 'Sarah Chen',
    match_status: 'auto_matched',
    match_confidence: 0.98,
    matched_payment_id: 'pay-2',
    matched_payment_name: 'Sarah Chen',
  },
  {
    id: 'bt-3',
    transaction_date: '2025-01-10',
    description: 'WIRE OUT - ANDREESSEN HOROWITZ',
    amount_cents: -31249750000,
    bank_reference: 'WIR20250110003',
    counterparty_name: 'Andreessen Horowitz Fund VI',
    match_status: 'exception',
    matched_payment_id: 'pay-3',
    matched_payment_name: 'Andreessen Horowitz Fund VI',
  },
  {
    id: 'bt-4',
    transaction_date: '2025-01-10',
    description: 'WIRE RETURN - MICHAEL PARK - AC02',
    amount_cents: 14230000000,
    bank_reference: 'WIR20250110004',
    counterparty_name: 'Michael Park',
    match_status: 'exception',
    matched_payment_id: 'pay-4',
    matched_payment_name: 'Michael Park',
  },
  {
    id: 'bt-5',
    transaction_date: '2025-01-10',
    description: 'WIRE OUT - JENNIFER WALSH',
    amount_cents: -9870000000,
    bank_reference: 'WIR20250110005',
    counterparty_name: 'Jennifer Walsh',
    match_status: 'auto_matched',
    match_confidence: 0.97,
    matched_payment_id: 'pay-5',
    matched_payment_name: 'Jennifer Walsh',
  },
];

const DEMO_EXCEPTIONS: ReconciliationException[] = [
  {
    id: 'exc-1',
    bank_transaction_id: 'bt-3',
    payment_id: 'pay-3',
    exception_type: 'short_pay',
    severity: 'warning',
    message: 'Received $31,249,750.00, expected $31,250,000.00. Likely correspondent bank fee of $250.00',
    expected_amount_cents: 3125000000,
    actual_amount_cents: 3124975000,
    variance_cents: 25000,
    suggested_action: 'accept_with_fee_entry',
    status: 'open',
    counterparty_name: 'Andreessen Horowitz Fund VI',
  },
  {
    id: 'exc-2',
    bank_transaction_id: 'bt-4',
    payment_id: 'pay-4',
    exception_type: 'returned',
    severity: 'critical',
    message: 'Wire returned: Invalid Account Number (AC02)',
    expected_amount_cents: 1423000000,
    actual_amount_cents: 0,
    variance_cents: 1423000000,
    suggested_action: 'request_new_wire',
    status: 'open',
    counterparty_name: 'Michael Park',
    return_code: 'AC02',
    return_reason: 'Invalid Account Number',
  },
];

const DEMO_PENDING_PAYMENTS: Payment[] = [
  {
    id: 'pay-6',
    stakeholder_name: 'David Kim',
    amount_cents: 8750000000,
    status: 'released',
    bank_reference: 'WIR20250110006',
    released_at: '2025-01-10T14:30:00Z',
  },
  {
    id: 'pay-7',
    stakeholder_name: 'Emily Rodriguez',
    amount_cents: 7620000000,
    status: 'released',
    bank_reference: 'WIR20250110007',
    released_at: '2025-01-10T14:30:00Z',
  },
];

const formatCurrency = (cents: number): string => {
  const dollars = Math.abs(cents) / 100;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(dollars);
};

// Stats Card Component
const StatsCard: React.FC<{
  icon: React.ElementType;
  label: string;
  value: string | number;
  color: 'green' | 'amber' | 'red' | 'blue' | 'slate';
  subtext?: string;
}> = ({ icon: Icon, label, value, color, subtext }) => {
  const colorConfig = {
    green: 'bg-green-500/10 border-green-500/30 text-green-400',
    amber: 'bg-amber-500/10 border-amber-500/30 text-amber-400',
    red: 'bg-red-500/10 border-red-500/30 text-red-400',
    blue: 'bg-blue-500/10 border-blue-500/30 text-blue-400',
    slate: 'bg-slate-500/10 border-slate-500/30 text-slate-400',
  };

  return (
    <div className={`${colorConfig[color]} border rounded-lg p-4`}>
      <div className="flex items-center gap-3">
        <Icon className="w-5 h-5" />
        <div>
          <div className="text-2xl font-bold text-white">{value}</div>
          <div className="text-sm">{label}</div>
          {subtext && <div className="text-xs text-slate-500 mt-0.5">{subtext}</div>}
        </div>
      </div>
    </div>
  );
};

// Exception Card Component
const ExceptionCard: React.FC<{
  exception: ReconciliationException;
  onResolve: (action: string) => void;
}> = ({ exception, onResolve }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const severityConfig = {
    critical: {
      bg: 'bg-red-500/10',
      border: 'border-red-500/30',
      icon: XCircle,
      iconColor: 'text-red-400',
    },
    warning: {
      bg: 'bg-amber-500/10',
      border: 'border-amber-500/30',
      icon: AlertTriangle,
      iconColor: 'text-amber-400',
    },
    info: {
      bg: 'bg-blue-500/10',
      border: 'border-blue-500/30',
      icon: AlertCircle,
      iconColor: 'text-blue-400',
    },
  };

  const config = severityConfig[exception.severity];
  const Icon = config.icon;

  const getActionButtons = () => {
    switch (exception.suggested_action) {
      case 'accept_with_fee_entry':
        return (
          <>
            <button
              onClick={() => onResolve('accept_fee')}
              className="flex items-center gap-1 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm transition-colors"
            >
              <Check className="w-4 h-4" />
              Accept & Create Fee Entry
            </button>
            <button
              onClick={() => onResolve('investigate')}
              className="flex items-center gap-1 px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg text-sm transition-colors"
            >
              Investigate
            </button>
          </>
        );
      case 'request_new_wire':
        return (
          <>
            <button
              onClick={() => onResolve('request_wire')}
              className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Request New Wire Instructions
            </button>
            <button
              onClick={() => onResolve('create_reversal')}
              className="flex items-center gap-1 px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg text-sm transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              Create Reversal Entry
            </button>
          </>
        );
      default:
        return (
          <button
            onClick={() => onResolve('investigate')}
            className="flex items-center gap-1 px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg text-sm transition-colors"
          >
            Investigate
          </button>
        );
    }
  };

  return (
    <motion.div
      layout
      className={`${config.bg} border ${config.border} rounded-lg overflow-hidden`}
    >
      <div className="p-4">
        <div className="flex items-start gap-3">
          <Icon className={`w-5 h-5 ${config.iconColor} flex-shrink-0 mt-0.5`} />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                exception.severity === 'critical' ? 'bg-red-500/20 text-red-400' :
                exception.severity === 'warning' ? 'bg-amber-500/20 text-amber-400' :
                'bg-blue-500/20 text-blue-400'
              }`}>
                {exception.exception_type.replace(/_/g, ' ').toUpperCase()}
              </span>
              {exception.counterparty_name && (
                <span className="text-slate-400 text-sm">{exception.counterparty_name}</span>
              )}
            </div>
            <p className="text-white">{exception.message}</p>
            
            {exception.expected_amount_cents && exception.actual_amount_cents !== undefined && (
              <div className="flex items-center gap-4 mt-2 text-sm">
                <div>
                  <span className="text-slate-500">Expected:</span>{' '}
                  <span className="text-slate-300 font-mono">{formatCurrency(exception.expected_amount_cents)}</span>
                </div>
                <div>
                  <span className="text-slate-500">Received:</span>{' '}
                  <span className="text-slate-300 font-mono">{formatCurrency(exception.actual_amount_cents)}</span>
                </div>
                {exception.variance_cents && (
                  <div>
                    <span className="text-slate-500">Variance:</span>{' '}
                    <span className={`font-mono ${exception.variance_cents > 0 ? 'text-red-400' : 'text-green-400'}`}>
                      {formatCurrency(exception.variance_cents)}
                    </span>
                  </div>
                )}
              </div>
            )}

            {exception.return_code && (
              <div className="mt-2 p-2 bg-slate-800/50 rounded text-sm">
                <span className="text-slate-500">Return Code:</span>{' '}
                <span className="text-red-400 font-mono">{exception.return_code}</span>
                {exception.return_reason && (
                  <span className="text-slate-400"> - {exception.return_reason}</span>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 mt-4">
          {getActionButtons()}
          <button
            onClick={() => onResolve('ignore')}
            className="flex items-center gap-1 px-3 py-1.5 hover:bg-slate-700 text-slate-500 rounded-lg text-sm transition-colors ml-auto"
          >
            <X className="w-4 h-4" />
            Ignore
          </button>
        </div>
      </div>
    </motion.div>
  );
};

// Transaction Row Component
const TransactionRow: React.FC<{
  transaction: BankTransaction;
  onMatch?: () => void;
}> = ({ transaction, onMatch }) => {
  const isCredit = transaction.amount_cents > 0;

  return (
    <div className="flex items-center gap-4 p-4 bg-slate-800/50 border border-slate-700 rounded-lg hover:bg-slate-800 transition-colors">
      <div className={`p-2 rounded-lg ${isCredit ? 'bg-green-500/20' : 'bg-red-500/20'}`}>
        {isCredit ? (
          <ArrowDownLeft className="w-5 h-5 text-green-400" />
        ) : (
          <ArrowUpRight className="w-5 h-5 text-red-400" />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-white font-medium truncate">{transaction.counterparty_name}</span>
          <span className="px-1.5 py-0.5 bg-slate-700 text-slate-400 rounded text-xs font-mono">
            {transaction.bank_reference}
          </span>
        </div>
        <div className="text-slate-400 text-sm truncate">{transaction.description}</div>
      </div>

      <div className="text-right">
        <div className={`font-mono font-medium ${isCredit ? 'text-green-400' : 'text-red-400'}`}>
          {isCredit ? '+' : '-'}{formatCurrency(transaction.amount_cents)}
        </div>
        <div className="text-slate-500 text-xs">{transaction.transaction_date}</div>
      </div>

      <div className="flex items-center gap-2">
        {transaction.match_status === 'auto_matched' && (
          <span className="flex items-center gap-1 px-2 py-1 bg-green-500/20 text-green-400 rounded text-xs">
            <CheckCircle className="w-3 h-3" />
            Matched ({Math.round((transaction.match_confidence || 0) * 100)}%)
          </span>
        )}
        {transaction.match_status === 'manual_matched' && (
          <span className="flex items-center gap-1 px-2 py-1 bg-blue-500/20 text-blue-400 rounded text-xs">
            <CheckCircle className="w-3 h-3" />
            Manual Match
          </span>
        )}
        {transaction.match_status === 'exception' && (
          <span className="flex items-center gap-1 px-2 py-1 bg-amber-500/20 text-amber-400 rounded text-xs">
            <AlertTriangle className="w-3 h-3" />
            Exception
          </span>
        )}
        {transaction.match_status === 'unmatched' && (
          <>
            <span className="flex items-center gap-1 px-2 py-1 bg-slate-500/20 text-slate-400 rounded text-xs">
              <Clock className="w-3 h-3" />
              Unmatched
            </span>
            <button
              onClick={onMatch}
              className="px-2 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs transition-colors"
            >
              Match
            </button>
          </>
        )}
      </div>

      {transaction.matched_payment_name && (
        <div className="flex items-center gap-1 text-slate-400 text-sm">
          <ArrowRight className="w-4 h-4" />
          <span className="truncate max-w-[120px]">{transaction.matched_payment_name}</span>
        </div>
      )}
    </div>
  );
};

// Pending Payment Row Component
const PendingPaymentRow: React.FC<{
  payment: Payment;
  onConfirm: () => void;
  onMarkFailed: () => void;
}> = ({ payment, onConfirm, onMarkFailed }) => {
  return (
    <div className="flex items-center gap-4 p-4 bg-slate-800/50 border border-slate-700 rounded-lg">
      <div className="p-2 bg-amber-500/20 rounded-lg">
        <Clock className="w-5 h-5 text-amber-400" />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-white font-medium">{payment.stakeholder_name}</span>
          {payment.bank_reference && (
            <span className="px-1.5 py-0.5 bg-slate-700 text-slate-400 rounded text-xs font-mono">
              {payment.bank_reference}
            </span>
          )}
        </div>
        <div className="text-slate-400 text-sm">
          Released: {new Date(payment.released_at).toLocaleString()}
        </div>
      </div>

      <div className="text-right">
        <div className="text-white font-mono font-medium">{formatCurrency(payment.amount_cents)}</div>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={onConfirm}
          className="flex items-center gap-1 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm transition-colors"
        >
          <Check className="w-4 h-4" />
          Confirm
        </button>
        <button
          onClick={onMarkFailed}
          className="flex items-center gap-1 px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg text-sm transition-colors"
        >
          <X className="w-4 h-4" />
          Mark Failed
        </button>
      </div>
    </div>
  );
};

// Main Component
export const ReconciliationInbox: React.FC<{ dealId: string }> = ({ dealId }) => {
  const [transactions] = useState<BankTransaction[]>(DEMO_TRANSACTIONS);
  const [exceptions] = useState<ReconciliationException[]>(DEMO_EXCEPTIONS);
  const [pendingPayments] = useState<Payment[]>(DEMO_PENDING_PAYMENTS);
  const [activeTab, setActiveTab] = useState<'pending' | 'matched' | 'exceptions'>('exceptions');
  const [searchQuery, setSearchQuery] = useState('');

  const matchedCount = transactions.filter(t => t.match_status === 'auto_matched' || t.match_status === 'manual_matched').length;
  const exceptionCount = exceptions.filter(e => e.status === 'open').length;
  const pendingCount = pendingPayments.length;
  const matchRate = transactions.length > 0 ? Math.round((matchedCount / transactions.length) * 100) : 0;

  const handleResolveException = (exceptionId: string, action: string) => {
    console.log(`Resolving exception ${exceptionId} with action: ${action}`);
    // In real implementation, this would call the API
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Inbox className="w-6 h-6 text-blue-400" />
            Reconciliation Inbox
          </h2>
          <p className="text-slate-400 mt-1">Match bank transactions to payments</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg hover:bg-slate-700 transition-colors text-slate-300">
            <Upload className="w-4 h-4" />
            Import Statement
          </button>
          <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors text-white font-medium">
            <RefreshCw className="w-4 h-4" />
            Auto-Match All
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-5 gap-4">
        <StatsCard
          icon={Clock}
          label="Pending"
          value={pendingCount}
          color="amber"
          subtext="Awaiting confirmation"
        />
        <StatsCard
          icon={CheckCircle}
          label="Matched"
          value={matchedCount}
          color="green"
          subtext="Auto + Manual"
        />
        <StatsCard
          icon={AlertTriangle}
          label="Exceptions"
          value={exceptionCount}
          color="red"
          subtext="Need attention"
        />
        <StatsCard
          icon={Banknote}
          label="Transactions"
          value={transactions.length}
          color="blue"
          subtext="Total imported"
        />
        <StatsCard
          icon={CheckCircle}
          label="Match Rate"
          value={`${matchRate}%`}
          color={matchRate >= 90 ? 'green' : matchRate >= 70 ? 'amber' : 'red'}
          subtext="Auto-matched"
        />
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-800 rounded-lg w-fit">
        <button
          onClick={() => setActiveTab('pending')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            activeTab === 'pending'
              ? 'bg-amber-500/20 text-amber-400'
              : 'text-slate-400 hover:text-slate-300'
          }`}
        >
          Pending ({pendingCount})
        </button>
        <button
          onClick={() => setActiveTab('exceptions')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            activeTab === 'exceptions'
              ? 'bg-red-500/20 text-red-400'
              : 'text-slate-400 hover:text-slate-300'
          }`}
        >
          Exceptions ({exceptionCount})
        </button>
        <button
          onClick={() => setActiveTab('matched')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            activeTab === 'matched'
              ? 'bg-green-500/20 text-green-400'
              : 'text-slate-400 hover:text-slate-300'
          }`}
        >
          Matched ({matchedCount})
        </button>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          type="text"
          placeholder="Search transactions..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
        />
      </div>

      {/* Content */}
      <AnimatePresence mode="wait">
        {activeTab === 'exceptions' && (
          <motion.div
            key="exceptions"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-4"
          >
            <h3 className="text-lg font-semibold text-white flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-400" />
              Exceptions Requiring Review
            </h3>
            {exceptions.filter(e => e.status === 'open').length === 0 ? (
              <div className="p-8 bg-slate-800/50 border border-slate-700 rounded-lg text-center">
                <CheckCircle className="w-12 h-12 text-green-400 mx-auto mb-3" />
                <p className="text-slate-300">No open exceptions</p>
                <p className="text-slate-500 text-sm mt-1">All transactions have been reconciled</p>
              </div>
            ) : (
              <div className="space-y-3">
                {exceptions
                  .filter(e => e.status === 'open')
                  .map(exception => (
                    <ExceptionCard
                      key={exception.id}
                      exception={exception}
                      onResolve={(action) => handleResolveException(exception.id, action)}
                    />
                  ))}
              </div>
            )}
          </motion.div>
        )}

        {activeTab === 'pending' && (
          <motion.div
            key="pending"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-4"
          >
            <h3 className="text-lg font-semibold text-white flex items-center gap-2">
              <Clock className="w-5 h-5 text-amber-400" />
              Pending Confirmations
            </h3>
            {pendingPayments.length === 0 ? (
              <div className="p-8 bg-slate-800/50 border border-slate-700 rounded-lg text-center">
                <CheckCircle className="w-12 h-12 text-green-400 mx-auto mb-3" />
                <p className="text-slate-300">No pending payments</p>
                <p className="text-slate-500 text-sm mt-1">All released payments have been confirmed</p>
              </div>
            ) : (
              <div className="space-y-3">
                {pendingPayments.map(payment => (
                  <PendingPaymentRow
                    key={payment.id}
                    payment={payment}
                    onConfirm={() => console.log('Confirm', payment.id)}
                    onMarkFailed={() => console.log('Mark failed', payment.id)}
                  />
                ))}
              </div>
            )}
          </motion.div>
        )}

        {activeTab === 'matched' && (
          <motion.div
            key="matched"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-4"
          >
            <h3 className="text-lg font-semibold text-white flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-green-400" />
              Matched Transactions
            </h3>
            <div className="space-y-3">
              {transactions
                .filter(t => t.match_status === 'auto_matched' || t.match_status === 'manual_matched')
                .map(transaction => (
                  <TransactionRow key={transaction.id} transaction={transaction} />
                ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ReconciliationInbox;
