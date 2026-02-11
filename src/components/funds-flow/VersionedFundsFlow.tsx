import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Scale,
  Plus,
  Minus,
  Check,
  X,
  AlertTriangle,
  FileSpreadsheet,
  Upload,
  Download,
  History,
  Lock,
  Unlock,
  ChevronDown,
  ChevronUp,
  Edit,
  Trash2,
  Send,
  CheckCircle,
  Clock,
  ArrowRight,
  DollarSign,
  Building,
  User,
  FileText,
  Link,
  Eye,
  RefreshCw,
} from 'lucide-react';

// Types
interface FundsFlowVersion {
  id: string;
  version_number: number;
  version_name: string;
  status: 'draft' | 'pending_review' | 'approved' | 'superseded';
  source_type: 'manual' | 'excel_import' | 'document_extraction';
  total_sources_cents: number;
  total_uses_cents: number;
  variance_cents: number;
  is_balanced: boolean;
  submitted_by?: string;
  submitted_at?: string;
  approved_by?: string;
  approved_at?: string;
  created_by: string;
  created_at: string;
}

interface FundsFlowLineItem {
  id: string;
  line_number: number;
  section: 'sources' | 'uses';
  category: string;
  label: string;
  description?: string;
  amount_cents: number;
  currency: string;
  payee_type?: 'stakeholder' | 'deal_party' | 'external';
  payee_name?: string;
  source_cell_reference?: string;
  source_document_id?: string;
}

// Demo data
const DEMO_VERSIONS: FundsFlowVersion[] = [
  {
    id: 'ffv-3',
    version_number: 3,
    version_name: 'Final - Counsel Approved',
    status: 'approved',
    source_type: 'excel_import',
    total_sources_cents: 5000000000,
    total_uses_cents: 5000000000,
    variance_cents: 0,
    is_balanced: true,
    submitted_by: 'analyst@apexgrowth.com',
    submitted_at: '2025-01-10T14:30:00Z',
    approved_by: 'counsel@kirkland.com',
    approved_at: '2025-01-10T16:45:00Z',
    created_by: 'analyst@apexgrowth.com',
    created_at: '2025-01-08T09:00:00Z',
  },
  {
    id: 'ffv-2',
    version_number: 2,
    version_name: 'Draft 2 - Updated Escrow',
    status: 'superseded',
    source_type: 'manual',
    total_sources_cents: 5000000000,
    total_uses_cents: 4950000000,
    variance_cents: 50000000,
    is_balanced: false,
    created_by: 'analyst@apexgrowth.com',
    created_at: '2025-01-05T11:00:00Z',
  },
  {
    id: 'ffv-1',
    version_number: 1,
    version_name: 'Initial Draft',
    status: 'superseded',
    source_type: 'excel_import',
    total_sources_cents: 4800000000,
    total_uses_cents: 4800000000,
    variance_cents: 0,
    is_balanced: true,
    created_by: 'analyst@apexgrowth.com',
    created_at: '2025-01-02T10:00:00Z',
  },
];

const DEMO_LINE_ITEMS: FundsFlowLineItem[] = [
  // Sources
  { id: 'li-1', line_number: 1, section: 'sources', category: 'equity_contribution', label: 'Apex Fund IV Equity', amount_cents: 3500000000, currency: 'USD', payee_type: 'deal_party', payee_name: 'Apex Growth Partners Fund IV', source_cell_reference: 'B5' },
  { id: 'li-2', line_number: 2, section: 'sources', category: 'debt_proceeds', label: 'First Republic Senior Debt', amount_cents: 1500000000, currency: 'USD', payee_type: 'deal_party', payee_name: 'First Republic Bank', source_cell_reference: 'B6' },
  // Uses
  { id: 'li-3', line_number: 3, section: 'uses', category: 'shareholder_proceeds', label: 'Series B Distribution', amount_cents: 1500000000, currency: 'USD', payee_type: 'stakeholder', payee_name: 'Series B Holders', source_cell_reference: 'B10' },
  { id: 'li-4', line_number: 4, section: 'uses', category: 'shareholder_proceeds', label: 'Series A Distribution', amount_cents: 500000000, currency: 'USD', payee_type: 'stakeholder', payee_name: 'Series A Holders', source_cell_reference: 'B11' },
  { id: 'li-5', line_number: 5, section: 'uses', category: 'shareholder_proceeds', label: 'Common Distribution', amount_cents: 2210000000, currency: 'USD', payee_type: 'stakeholder', payee_name: 'Common Shareholders', source_cell_reference: 'B12' },
  { id: 'li-6', line_number: 6, section: 'uses', category: 'debt_payoff', label: 'Existing Credit Facility', amount_cents: 500000000, currency: 'USD', payee_type: 'deal_party', payee_name: 'Silicon Valley Bank', source_cell_reference: 'B15' },
  { id: 'li-7', line_number: 7, section: 'uses', category: 'transaction_expenses', label: 'Legal - Kirkland & Ellis', amount_cents: 75000000, currency: 'USD', payee_type: 'deal_party', payee_name: 'Kirkland & Ellis LLP', source_cell_reference: 'B18' },
  { id: 'li-8', line_number: 8, section: 'uses', category: 'transaction_expenses', label: 'Legal - Wachtell', amount_cents: 50000000, currency: 'USD', payee_type: 'deal_party', payee_name: 'Wachtell Lipton', source_cell_reference: 'B19' },
  { id: 'li-9', line_number: 9, section: 'uses', category: 'transaction_expenses', label: 'Accounting - PwC', amount_cents: 35000000, currency: 'USD', payee_type: 'deal_party', payee_name: 'PricewaterhouseCoopers', source_cell_reference: 'B20' },
  { id: 'li-10', line_number: 10, section: 'uses', category: 'transaction_expenses', label: 'Advisory - Goldman Sachs', amount_cents: 85000000, currency: 'USD', payee_type: 'deal_party', payee_name: 'Goldman Sachs & Co.', source_cell_reference: 'B21' },
  { id: 'li-11', line_number: 11, section: 'uses', category: 'escrow_funding', label: 'Indemnity Escrow', amount_cents: 250000000, currency: 'USD', payee_type: 'deal_party', payee_name: 'Citibank Escrow', source_cell_reference: 'B24' },
  { id: 'li-12', line_number: 12, section: 'uses', category: 'escrow_funding', label: 'Working Capital Escrow', amount_cents: 100000000, currency: 'USD', payee_type: 'deal_party', payee_name: 'Citibank Escrow', source_cell_reference: 'B25' },
  { id: 'li-13', line_number: 13, section: 'uses', category: 'plug', label: 'Cash to Balance Sheet', amount_cents: -205000000, currency: 'USD', source_cell_reference: 'B28' },
];

const formatCurrency = (cents: number): string => {
  const dollars = cents / 100;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(dollars);
};

const formatCurrencyDetailed = (cents: number): string => {
  const dollars = cents / 100;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(dollars);
};

const getCategoryLabel = (category: string): string => {
  const labels: Record<string, string> = {
    equity_contribution: 'Equity Contribution',
    debt_proceeds: 'Debt Proceeds',
    rollover_equity_in: 'Rollover Equity',
    shareholder_proceeds: 'Shareholder Proceeds',
    option_proceeds: 'Option Proceeds',
    debt_payoff: 'Debt Payoff',
    transaction_expenses: 'Transaction Expenses',
    escrow_funding: 'Escrow Funding',
    tax_withholding: 'Tax Withholding',
    plug: 'Plug / Adjustment',
    other_source: 'Other Source',
    other_use: 'Other Use',
  };
  return labels[category] || category;
};

// Balance Scale Component
const BalanceScale: React.FC<{ sources: number; uses: number; variance: number; isBalanced: boolean }> = ({
  sources,
  uses,
  variance,
  isBalanced,
}) => {
  const maxAmount = Math.max(sources, uses);
  const sourcesPercent = maxAmount > 0 ? (sources / maxAmount) * 100 : 50;
  const usesPercent = maxAmount > 0 ? (uses / maxAmount) * 100 : 50;
  
  // Calculate tilt angle based on variance
  const tiltAngle = isBalanced ? 0 : Math.min(Math.max((variance / maxAmount) * 15, -15), 15);

  return (
    <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-xl p-6 border border-slate-700">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-white flex items-center gap-2">
          <Scale className="w-5 h-5 text-blue-400" />
          Balance Scale
        </h3>
        {isBalanced ? (
          <span className="px-3 py-1 bg-green-500/20 text-green-400 rounded-full text-sm font-medium flex items-center gap-1">
            <CheckCircle className="w-4 h-4" />
            Balanced
          </span>
        ) : (
          <span className="px-3 py-1 bg-amber-500/20 text-amber-400 rounded-full text-sm font-medium flex items-center gap-1">
            <AlertTriangle className="w-4 h-4" />
            Variance: {formatCurrency(Math.abs(variance))}
          </span>
        )}
      </div>

      {/* Visual Scale */}
      <div className="relative h-48 flex items-center justify-center mb-6">
        {/* Fulcrum */}
        <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2">
          <div className="w-0 h-0 border-l-[30px] border-r-[30px] border-b-[40px] border-l-transparent border-r-transparent border-b-slate-600" />
        </div>

        {/* Balance Beam */}
        <motion.div
          className="absolute bottom-10 w-[80%] h-2 bg-slate-600 rounded-full origin-center"
          animate={{ rotate: tiltAngle }}
          transition={{ type: 'spring', stiffness: 100, damping: 15 }}
        >
          {/* Sources Pan (Left) */}
          <motion.div
            className="absolute -left-4 -top-20 w-32"
            animate={{ y: tiltAngle > 0 ? -tiltAngle : tiltAngle }}
          >
            <div className="bg-green-500/20 border-2 border-green-500 rounded-lg p-3 text-center">
              <div className="text-green-400 text-xs font-medium mb-1">SOURCES</div>
              <div className="text-white font-bold text-lg">{formatCurrency(sources)}</div>
            </div>
            <div className="w-0.5 h-16 bg-slate-500 mx-auto" />
          </motion.div>

          {/* Uses Pan (Right) */}
          <motion.div
            className="absolute -right-4 -top-20 w-32"
            animate={{ y: tiltAngle < 0 ? tiltAngle : -tiltAngle }}
          >
            <div className="bg-red-500/20 border-2 border-red-500 rounded-lg p-3 text-center">
              <div className="text-red-400 text-xs font-medium mb-1">USES</div>
              <div className="text-white font-bold text-lg">{formatCurrency(uses)}</div>
            </div>
            <div className="w-0.5 h-16 bg-slate-500 mx-auto" />
          </motion.div>
        </motion.div>
      </div>

      {/* Progress Bars */}
      <div className="space-y-3">
        <div>
          <div className="flex justify-between text-sm mb-1">
            <span className="text-green-400">Sources</span>
            <span className="text-slate-400">{formatCurrency(sources)}</span>
          </div>
          <div className="h-3 bg-slate-700 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-green-600 to-green-400 rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${sourcesPercent}%` }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
            />
          </div>
        </div>
        <div>
          <div className="flex justify-between text-sm mb-1">
            <span className="text-red-400">Uses</span>
            <span className="text-slate-400">{formatCurrency(uses)}</span>
          </div>
          <div className="h-3 bg-slate-700 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-red-600 to-red-400 rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${usesPercent}%` }}
              transition={{ duration: 0.8, ease: 'easeOut', delay: 0.1 }}
            />
          </div>
        </div>
      </div>

      {/* Variance Alert */}
      {!isBalanced && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-amber-400 font-medium">
                {variance > 0 ? 'Sources exceed Uses' : 'Uses exceed Sources'} by {formatCurrency(Math.abs(variance))}
              </p>
              <p className="text-slate-400 text-sm mt-1">
                Add a plug item or adjust line items to balance the funds flow.
              </p>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
};

// Version Selector Component
const VersionSelector: React.FC<{
  versions: FundsFlowVersion[];
  selectedVersion: FundsFlowVersion;
  onSelectVersion: (version: FundsFlowVersion) => void;
}> = ({ versions, selectedVersion, onSelectVersion }) => {
  const [isOpen, setIsOpen] = useState(false);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return <span className="px-2 py-0.5 bg-green-500/20 text-green-400 rounded text-xs">Approved</span>;
      case 'pending_review':
        return <span className="px-2 py-0.5 bg-amber-500/20 text-amber-400 rounded text-xs">Pending Review</span>;
      case 'draft':
        return <span className="px-2 py-0.5 bg-blue-500/20 text-blue-400 rounded text-xs">Draft</span>;
      case 'superseded':
        return <span className="px-2 py-0.5 bg-slate-500/20 text-slate-400 rounded text-xs">Superseded</span>;
      default:
        return null;
    }
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-3 px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg hover:bg-slate-700 transition-colors w-full"
      >
        <History className="w-4 h-4 text-slate-400" />
        <div className="flex-1 text-left">
          <div className="text-white font-medium">v{selectedVersion.version_number}: {selectedVersion.version_name}</div>
          <div className="text-slate-400 text-xs">
            {new Date(selectedVersion.created_at).toLocaleDateString()}
          </div>
        </div>
        {getStatusBadge(selectedVersion.status)}
        {selectedVersion.status === 'approved' ? (
          <Lock className="w-4 h-4 text-green-400" />
        ) : (
          <Unlock className="w-4 h-4 text-slate-400" />
        )}
        <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute top-full left-0 right-0 mt-2 bg-slate-800 border border-slate-700 rounded-lg shadow-xl z-50 overflow-hidden"
          >
            {versions.map((version) => (
              <button
                key={version.id}
                onClick={() => {
                  onSelectVersion(version);
                  setIsOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-700 transition-colors ${
                  version.id === selectedVersion.id ? 'bg-slate-700' : ''
                }`}
              >
                <div className="flex-1 text-left">
                  <div className="text-white font-medium">v{version.version_number}: {version.version_name}</div>
                  <div className="text-slate-400 text-xs">
                    {new Date(version.created_at).toLocaleDateString()} • {version.is_balanced ? 'Balanced' : 'Unbalanced'}
                  </div>
                </div>
                {getStatusBadge(version.status)}
                {version.status === 'approved' && <Lock className="w-4 h-4 text-green-400" />}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// Line Item Row Component
const LineItemRow: React.FC<{
  item: FundsFlowLineItem;
  isLocked: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
  onViewLineage?: () => void;
}> = ({ item, isLocked, onEdit, onDelete, onViewLineage }) => {
  const [showDetails, setShowDetails] = useState(false);

  return (
    <motion.div
      layout
      className="bg-slate-800/50 border border-slate-700 rounded-lg overflow-hidden"
    >
      <div
        className="flex items-center gap-4 p-4 cursor-pointer hover:bg-slate-700/30 transition-colors"
        onClick={() => setShowDetails(!showDetails)}
      >
        <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-slate-400 text-sm font-medium">
          {item.line_number}
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-white font-medium truncate">{item.label}</span>
            {item.source_cell_reference && (
              <span className="px-1.5 py-0.5 bg-slate-700 text-slate-400 rounded text-xs font-mono">
                {item.source_cell_reference}
              </span>
            )}
          </div>
          <div className="text-slate-400 text-sm">{getCategoryLabel(item.category)}</div>
        </div>

        {item.payee_name && (
          <div className="flex items-center gap-2 text-slate-400 text-sm">
            {item.payee_type === 'stakeholder' ? (
              <User className="w-4 h-4" />
            ) : (
              <Building className="w-4 h-4" />
            )}
            <span className="truncate max-w-[150px]">{item.payee_name}</span>
          </div>
        )}

        <div className={`text-right font-mono font-medium ${
          item.section === 'sources' ? 'text-green-400' : 'text-red-400'
        }`}>
          {item.amount_cents < 0 ? '-' : ''}{formatCurrency(Math.abs(item.amount_cents))}
        </div>

        <div className="flex items-center gap-1">
          {!isLocked && (
            <>
              <button
                onClick={(e) => { e.stopPropagation(); onEdit?.(); }}
                className="p-1.5 hover:bg-slate-600 rounded transition-colors"
              >
                <Edit className="w-4 h-4 text-slate-400" />
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); onDelete?.(); }}
                className="p-1.5 hover:bg-slate-600 rounded transition-colors"
              >
                <Trash2 className="w-4 h-4 text-slate-400" />
              </button>
            </>
          )}
          <button
            onClick={(e) => { e.stopPropagation(); onViewLineage?.(); }}
            className="p-1.5 hover:bg-slate-600 rounded transition-colors"
            title="View Lineage"
          >
            <Link className="w-4 h-4 text-blue-400" />
          </button>
          {showDetails ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </div>
      </div>

      <AnimatePresence>
        {showDetails && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="border-t border-slate-700 bg-slate-800/30"
          >
            <div className="p-4 grid grid-cols-3 gap-4 text-sm">
              <div>
                <div className="text-slate-500 mb-1">Category</div>
                <div className="text-slate-300">{getCategoryLabel(item.category)}</div>
              </div>
              <div>
                <div className="text-slate-500 mb-1">Amount (Detailed)</div>
                <div className="text-slate-300 font-mono">{formatCurrencyDetailed(item.amount_cents)}</div>
              </div>
              <div>
                <div className="text-slate-500 mb-1">Currency</div>
                <div className="text-slate-300">{item.currency}</div>
              </div>
              {item.payee_name && (
                <div>
                  <div className="text-slate-500 mb-1">Payee</div>
                  <div className="text-slate-300">{item.payee_name}</div>
                </div>
              )}
              {item.source_cell_reference && (
                <div>
                  <div className="text-slate-500 mb-1">Source Cell</div>
                  <div className="text-slate-300 font-mono">{item.source_cell_reference}</div>
                </div>
              )}
              {item.description && (
                <div className="col-span-3">
                  <div className="text-slate-500 mb-1">Description</div>
                  <div className="text-slate-300">{item.description}</div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

// Main Component
export const VersionedFundsFlow: React.FC<{ dealId: string }> = ({ dealId }) => {
  const [versions] = useState<FundsFlowVersion[]>(DEMO_VERSIONS);
  const [selectedVersion, setSelectedVersion] = useState<FundsFlowVersion>(DEMO_VERSIONS[0]);
  const [lineItems] = useState<FundsFlowLineItem[]>(DEMO_LINE_ITEMS);
  const [showLineageModal, setShowLineageModal] = useState(false);
  const [selectedLineItem, setSelectedLineItem] = useState<FundsFlowLineItem | null>(null);

  const isLocked = selectedVersion.status === 'approved' || selectedVersion.status === 'superseded';
  const sources = lineItems.filter(item => item.section === 'sources');
  const uses = lineItems.filter(item => item.section === 'uses');

  const handleViewLineage = (item: FundsFlowLineItem) => {
    setSelectedLineItem(item);
    setShowLineageModal(true);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Funds Flow</h2>
          <p className="text-slate-400 mt-1">Sources and Uses of Funds • TechCorp Acquisition</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg hover:bg-slate-700 transition-colors text-slate-300">
            <Upload className="w-4 h-4" />
            Import Excel
          </button>
          <button className="flex items-center gap-2 px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg hover:bg-slate-700 transition-colors text-slate-300">
            <Download className="w-4 h-4" />
            Export
          </button>
          {selectedVersion.status === 'draft' && (
            <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors text-white font-medium">
              <Send className="w-4 h-4" />
              Submit for Review
            </button>
          )}
          {selectedVersion.status === 'pending_review' && (
            <button className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 rounded-lg transition-colors text-white font-medium">
              <Check className="w-4 h-4" />
              Approve
            </button>
          )}
        </div>
      </div>

      {/* Version Selector */}
      <div className="max-w-md">
        <VersionSelector
          versions={versions}
          selectedVersion={selectedVersion}
          onSelectVersion={setSelectedVersion}
        />
      </div>

      {/* Locked Banner */}
      {isLocked && (
        <div className="flex items-center gap-3 p-4 bg-green-500/10 border border-green-500/30 rounded-lg">
          <Lock className="w-5 h-5 text-green-400" />
          <div>
            <p className="text-green-400 font-medium">This version is locked</p>
            <p className="text-slate-400 text-sm">
              {selectedVersion.status === 'approved' 
                ? `Approved by ${selectedVersion.approved_by} on ${new Date(selectedVersion.approved_at!).toLocaleDateString()}`
                : 'This version has been superseded by a newer approved version'}
            </p>
          </div>
          {selectedVersion.status === 'approved' && (
            <button className="ml-auto flex items-center gap-2 px-3 py-1.5 bg-slate-700 hover:bg-slate-600 rounded-lg transition-colors text-slate-300 text-sm">
              <Plus className="w-4 h-4" />
              Create New Version
            </button>
          )}
        </div>
      )}

      {/* Balance Scale */}
      <BalanceScale
        sources={selectedVersion.total_sources_cents}
        uses={selectedVersion.total_uses_cents}
        variance={selectedVersion.variance_cents}
        isBalanced={selectedVersion.is_balanced}
      />

      {/* Line Items */}
      <div className="grid grid-cols-2 gap-6">
        {/* Sources */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-green-400 flex items-center gap-2">
              <Plus className="w-5 h-5" />
              Sources of Funds
            </h3>
            {!isLocked && (
              <button className="flex items-center gap-1 px-3 py-1.5 bg-green-500/20 hover:bg-green-500/30 text-green-400 rounded-lg transition-colors text-sm">
                <Plus className="w-4 h-4" />
                Add Source
              </button>
            )}
          </div>
          <div className="space-y-3">
            {sources.map(item => (
              <LineItemRow
                key={item.id}
                item={item}
                isLocked={isLocked}
                onViewLineage={() => handleViewLineage(item)}
              />
            ))}
          </div>
          <div className="mt-4 p-4 bg-green-500/10 border border-green-500/30 rounded-lg">
            <div className="flex justify-between items-center">
              <span className="text-green-400 font-medium">Total Sources</span>
              <span className="text-green-400 font-bold text-xl font-mono">
                {formatCurrency(selectedVersion.total_sources_cents)}
              </span>
            </div>
          </div>
        </div>

        {/* Uses */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-red-400 flex items-center gap-2">
              <Minus className="w-5 h-5" />
              Uses of Funds
            </h3>
            {!isLocked && (
              <button className="flex items-center gap-1 px-3 py-1.5 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg transition-colors text-sm">
                <Plus className="w-4 h-4" />
                Add Use
              </button>
            )}
          </div>
          <div className="space-y-3">
            {uses.map(item => (
              <LineItemRow
                key={item.id}
                item={item}
                isLocked={isLocked}
                onViewLineage={() => handleViewLineage(item)}
              />
            ))}
          </div>
          <div className="mt-4 p-4 bg-red-500/10 border border-red-500/30 rounded-lg">
            <div className="flex justify-between items-center">
              <span className="text-red-400 font-medium">Total Uses</span>
              <span className="text-red-400 font-bold text-xl font-mono">
                {formatCurrency(selectedVersion.total_uses_cents)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Lineage Modal */}
      <AnimatePresence>
        {showLineageModal && selectedLineItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
            onClick={() => setShowLineageModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-800 border border-slate-700 rounded-xl p-6 max-w-lg w-full mx-4"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-white">Data Lineage</h3>
                <button
                  onClick={() => setShowLineageModal(false)}
                  className="p-1 hover:bg-slate-700 rounded transition-colors"
                >
                  <X className="w-5 h-5 text-slate-400" />
                </button>
              </div>

              <div className="space-y-4">
                {/* Line Item */}
                <div className="p-4 bg-slate-700/50 rounded-lg">
                  <div className="text-slate-400 text-xs mb-1">LINE ITEM</div>
                  <div className="text-white font-medium">{selectedLineItem.label}</div>
                  <div className="text-slate-400 text-sm">{formatCurrency(selectedLineItem.amount_cents)}</div>
                </div>

                <div className="flex justify-center">
                  <ArrowRight className="w-5 h-5 text-slate-500 rotate-90" />
                </div>

                {/* Source Cell */}
                {selectedLineItem.source_cell_reference && (
                  <>
                    <div className="p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                      <div className="text-blue-400 text-xs mb-1">SOURCE CELL</div>
                      <div className="flex items-center gap-2">
                        <FileSpreadsheet className="w-5 h-5 text-blue-400" />
                        <div>
                          <div className="text-white font-medium font-mono">{selectedLineItem.source_cell_reference}</div>
                          <div className="text-slate-400 text-sm">funds_flow_v3.xlsx</div>
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-center">
                      <ArrowRight className="w-5 h-5 text-slate-500 rotate-90" />
                    </div>
                  </>
                )}

                {/* Source Document */}
                <div className="p-4 bg-purple-500/10 border border-purple-500/30 rounded-lg">
                  <div className="text-purple-400 text-xs mb-1">SOURCE DOCUMENT</div>
                  <div className="flex items-center gap-2">
                    <FileText className="w-5 h-5 text-purple-400" />
                    <div>
                      <div className="text-white font-medium">Stock Purchase Agreement</div>
                      <div className="text-slate-400 text-sm">Section 2.1(a) - Purchase Price</div>
                    </div>
                  </div>
                  <button className="mt-3 flex items-center gap-2 px-3 py-1.5 bg-purple-500/20 hover:bg-purple-500/30 text-purple-400 rounded-lg transition-colors text-sm">
                    <Eye className="w-4 h-4" />
                    View in Document
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default VersionedFundsFlow;
