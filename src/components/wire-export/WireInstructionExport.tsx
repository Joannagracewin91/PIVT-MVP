/**
 * PIVT Wire Instruction Export Component
 * UI for generating and exporting wire instructions
 */

import React, { useState, useMemo } from 'react';
import {
  FileText,
  Download,
  Copy,
  Check,
  AlertTriangle,
  Building2,
  User,
  DollarSign,
  Shield,
  Clock,
  Printer,
  FileSpreadsheet,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import {
  WireInstruction,
  WireFormat,
  generateWireInstruction,
  generateFormattedWire,
  generateBatchWireInstructions,
} from '@/lib/wire-generation/wireInstructionGenerator';

// Stakeholder entity type
interface StakeholderEntity {
  id: string;
  name: string;
  email?: string;
  address?: string;
  bank_name: string;
  routing_number: string;
  account_number: string;
  account_type?: 'checking' | 'savings';
  swift_code?: string;
  payment_amount: number;
  status?: 'verified' | 'pending' | 'flagged';
  verification_checks?: string[];
}

interface WireInstructionExportProps {
  stakeholders: StakeholderEntity[];
  dealInfo: {
    id: string;
    name: string;
    reference?: string;
  };
  verifiedBy?: string;
  onExport?: (wires: WireInstruction[], format: 'pdf' | 'csv' | 'txt') => void;
}

export const WireInstructionExport: React.FC<WireInstructionExportProps> = ({
  stakeholders,
  dealInfo,
  verifiedBy = 'PIVT System',
  onExport,
}) => {
  const [selectedStakeholders, setSelectedStakeholders] = useState<Set<string>>(
    new Set(stakeholders.filter(s => s.status === 'verified').map(s => s.id))
  );
  const [wireFormat, setWireFormat] = useState<WireFormat>('generic');
  const [showPreview, setShowPreview] = useState(false);
  const [previewStakeholder, setPreviewStakeholder] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showAccountNumbers, setShowAccountNumbers] = useState(false);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  // Standard verification checks
  const standardChecks = [
    'Name cross-referenced against SPA',
    'Bank details verified against wire instructions',
    'Amount validated against waterfall calculation',
    'ABA routing number validated',
    'OFAC screening completed',
    'Duplicate payment check passed',
  ];

  // Generate wires for selected stakeholders
  const selectedEntities = useMemo(() => 
    stakeholders.filter(s => selectedStakeholders.has(s.id)),
    [stakeholders, selectedStakeholders]
  );

  const { wires, summary } = useMemo(() => {
    if (selectedEntities.length === 0) {
      return { wires: [], summary: '' };
    }
    return generateBatchWireInstructions(
      selectedEntities,
      dealInfo,
      {
        verifiedBy,
        checksCompleted: standardChecks,
      }
    );
  }, [selectedEntities, dealInfo, verifiedBy]);

  // Calculate totals
  const totalAmount = selectedEntities.reduce((sum, s) => sum + s.payment_amount, 0);
  const verifiedCount = stakeholders.filter(s => s.status === 'verified').length;
  const pendingCount = stakeholders.filter(s => s.status === 'pending').length;
  const flaggedCount = stakeholders.filter(s => s.status === 'flagged').length;

  // Toggle stakeholder selection
  const toggleStakeholder = (id: string) => {
    const newSelected = new Set(selectedStakeholders);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedStakeholders(newSelected);
  };

  // Select all verified
  const selectAllVerified = () => {
    setSelectedStakeholders(new Set(
      stakeholders.filter(s => s.status === 'verified').map(s => s.id)
    ));
  };

  // Select all
  const selectAll = () => {
    setSelectedStakeholders(new Set(stakeholders.map(s => s.id)));
  };

  // Clear selection
  const clearSelection = () => {
    setSelectedStakeholders(new Set());
  };

  // Copy to clipboard
  const copyToClipboard = async (text: string, id: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Export handlers
  const handleExportTxt = () => {
    const content = wires.map(w => generateFormattedWire(w, wireFormat)).join('\n\n' + '='.repeat(70) + '\n\n');
    const fullContent = summary + '\n\n' + content;
    
    const blob = new Blob([fullContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wire-instructions-${dealInfo.name.replace(/\s+/g, '-')}-${new Date().toISOString().split('T')[0]}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    
    onExport?.(wires, 'txt');
  };

  const handleExportCsv = () => {
    const headers = [
      'Wire ID',
      'Beneficiary Name',
      'Bank Name',
      'Routing Number',
      'Account Number',
      'Amount',
      'Currency',
      'Reference',
      'Verified By',
      'Verified At',
    ];
    
    const rows = wires.map(w => [
      w.id,
      w.beneficiary.name,
      w.bank.name,
      w.bank.routingNumber || '',
      w.beneficiary.accountNumber,
      w.payment.amount.toString(),
      w.payment.currency,
      w.payment.reference,
      w.verification.verifiedBy,
      w.verification.verifiedAt.toISOString(),
    ]);
    
    const csv = [headers, ...rows].map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wire-instructions-${dealInfo.name.replace(/\s+/g, '-')}-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    
    onExport?.(wires, 'csv');
  };

  const handlePrint = () => {
    const content = wires.map(w => generateFormattedWire(w, wireFormat)).join('\n\n' + '='.repeat(70) + '\n\n');
    const fullContent = summary + '\n\n' + content;
    
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Wire Instructions - ${dealInfo.name}</title>
            <style>
              body { font-family: 'Courier New', monospace; font-size: 12px; padding: 20px; }
              pre { white-space: pre-wrap; word-wrap: break-word; }
            </style>
          </head>
          <body>
            <pre>${fullContent}</pre>
          </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.print();
    }
  };

  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  // Mask account number
  const maskAccount = (account: string) => {
    if (showAccountNumbers) return account;
    if (account.length <= 4) return account;
    return '*'.repeat(account.length - 4) + account.slice(-4);
  };

  // Get status color
  const getStatusColor = (status?: string) => {
    switch (status) {
      case 'verified': return 'text-emerald-400';
      case 'pending': return 'text-amber-400';
      case 'flagged': return 'text-red-400';
      default: return 'text-zinc-400';
    }
  };

  const getStatusIcon = (status?: string) => {
    switch (status) {
      case 'verified': return <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
      case 'pending': return <Clock className="w-4 h-4 text-amber-400" />;
      case 'flagged': return <AlertTriangle className="w-4 h-4 text-red-400" />;
      default: return <Clock className="w-4 h-4 text-zinc-400" />;
    }
  };

  return (
    <div className="bg-zinc-900 rounded-2xl border border-zinc-800 overflow-hidden">
      {/* Header */}
      <div className="p-6 border-b border-zinc-800">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center">
              <FileText className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-zinc-100">Wire Instruction Generator</h2>
              <p className="text-sm text-zinc-500">{dealInfo.name}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowAccountNumbers(!showAccountNumbers)}
              className="p-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-400 transition-colors"
              title={showAccountNumbers ? 'Hide account numbers' : 'Show account numbers'}
            >
              {showAccountNumbers ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>
        
        {/* Summary Stats */}
        <div className="grid grid-cols-4 gap-4">
          <div className="bg-zinc-800/50 rounded-xl p-4">
            <div className="flex items-center gap-2 text-zinc-400 text-sm mb-1">
              <User className="w-4 h-4" />
              Selected
            </div>
            <div className="text-2xl font-bold text-zinc-100">
              {selectedStakeholders.size}
              <span className="text-sm font-normal text-zinc-500">/{stakeholders.length}</span>
            </div>
          </div>
          
          <div className="bg-zinc-800/50 rounded-xl p-4">
            <div className="flex items-center gap-2 text-zinc-400 text-sm mb-1">
              <DollarSign className="w-4 h-4" />
              Total Amount
            </div>
            <div className="text-2xl font-bold text-zinc-100">
              {formatCurrency(totalAmount)}
            </div>
          </div>
          
          <div className="bg-zinc-800/50 rounded-xl p-4">
            <div className="flex items-center gap-2 text-zinc-400 text-sm mb-1">
              <Shield className="w-4 h-4" />
              Verified
            </div>
            <div className="text-2xl font-bold text-emerald-400">
              {verifiedCount}
              <span className="text-sm font-normal text-zinc-500 ml-2">
                {pendingCount > 0 && <span className="text-amber-400">{pendingCount} pending</span>}
                {flaggedCount > 0 && <span className="text-red-400 ml-2">{flaggedCount} flagged</span>}
              </span>
            </div>
          </div>
          
          <div className="bg-zinc-800/50 rounded-xl p-4">
            <div className="flex items-center gap-2 text-zinc-400 text-sm mb-1">
              <FileText className="w-4 h-4" />
              Format
            </div>
            <select
              value={wireFormat}
              onChange={(e) => setWireFormat(e.target.value as WireFormat)}
              className="w-full bg-zinc-700 border border-zinc-600 rounded-lg px-3 py-1.5 text-zinc-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="generic">Generic</option>
              <option value="fedwire">Fedwire</option>
              <option value="swift">SWIFT MT103</option>
              <option value="ach">ACH</option>
            </select>
          </div>
        </div>
      </div>
      
      {/* Selection Controls */}
      <div className="px-6 py-3 bg-zinc-800/30 border-b border-zinc-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            onClick={selectAllVerified}
            className="px-3 py-1.5 text-sm rounded-lg bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 transition-colors"
          >
            Select Verified ({verifiedCount})
          </button>
          <button
            onClick={selectAll}
            className="px-3 py-1.5 text-sm rounded-lg bg-zinc-700 text-zinc-300 hover:bg-zinc-600 transition-colors"
          >
            Select All
          </button>
          <button
            onClick={clearSelection}
            className="px-3 py-1.5 text-sm rounded-lg bg-zinc-700 text-zinc-300 hover:bg-zinc-600 transition-colors"
          >
            Clear
          </button>
        </div>
        
        <div className="text-sm text-zinc-500">
          {selectedStakeholders.size} selected • {formatCurrency(totalAmount)}
        </div>
      </div>
      
      {/* Stakeholder List */}
      <div className="max-h-96 overflow-y-auto">
        {stakeholders.map((stakeholder) => {
          const isSelected = selectedStakeholders.has(stakeholder.id);
          const isExpanded = expandedRows.has(stakeholder.id);
          
          return (
            <div
              key={stakeholder.id}
              className={`border-b border-zinc-800 last:border-b-0 transition-colors ${
                isSelected ? 'bg-blue-500/10' : 'hover:bg-zinc-800/50'
              }`}
            >
              <div className="px-6 py-4 flex items-center gap-4">
                {/* Checkbox */}
                <button
                  onClick={() => toggleStakeholder(stakeholder.id)}
                  className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${
                    isSelected
                      ? 'bg-blue-500 border-blue-500'
                      : 'border-zinc-600 hover:border-zinc-500'
                  }`}
                >
                  {isSelected && <Check className="w-3 h-3 text-white" />}
                </button>
                
                {/* Status */}
                <div className="flex-shrink-0">
                  {getStatusIcon(stakeholder.status)}
                </div>
                
                {/* Name & Email */}
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-zinc-100 truncate">{stakeholder.name}</div>
                  {stakeholder.email && (
                    <div className="text-sm text-zinc-500 truncate">{stakeholder.email}</div>
                  )}
                </div>
                
                {/* Bank Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 text-sm text-zinc-300">
                    <Building2 className="w-4 h-4 text-zinc-500" />
                    {stakeholder.bank_name}
                  </div>
                  <div className="text-sm text-zinc-500 font-mono">
                    {maskAccount(stakeholder.account_number)}
                  </div>
                </div>
                
                {/* Amount */}
                <div className="text-right">
                  <div className="font-semibold text-zinc-100">
                    {formatCurrency(stakeholder.payment_amount)}
                  </div>
                  <div className={`text-xs ${getStatusColor(stakeholder.status)}`}>
                    {stakeholder.status || 'pending'}
                  </div>
                </div>
                
                {/* Expand Button */}
                <button
                  onClick={() => {
                    const newExpanded = new Set(expandedRows);
                    if (isExpanded) {
                      newExpanded.delete(stakeholder.id);
                    } else {
                      newExpanded.add(stakeholder.id);
                    }
                    setExpandedRows(newExpanded);
                  }}
                  className="p-1 rounded hover:bg-zinc-700 text-zinc-400"
                >
                  {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
              </div>
              
              {/* Expanded Details */}
              {isExpanded && (
                <div className="px-6 pb-4 pl-14 grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <div className="text-zinc-500 mb-1">Routing Number</div>
                    <div className="font-mono text-zinc-300">{stakeholder.routing_number}</div>
                  </div>
                  <div>
                    <div className="text-zinc-500 mb-1">Account Number</div>
                    <div className="font-mono text-zinc-300">{maskAccount(stakeholder.account_number)}</div>
                  </div>
                  {stakeholder.swift_code && (
                    <div>
                      <div className="text-zinc-500 mb-1">SWIFT Code</div>
                      <div className="font-mono text-zinc-300">{stakeholder.swift_code}</div>
                    </div>
                  )}
                  {stakeholder.address && (
                    <div className="col-span-2">
                      <div className="text-zinc-500 mb-1">Address</div>
                      <div className="text-zinc-300">{stakeholder.address}</div>
                    </div>
                  )}
                  {stakeholder.verification_checks && stakeholder.verification_checks.length > 0 && (
                    <div className="col-span-2">
                      <div className="text-zinc-500 mb-1">Verification Checks</div>
                      <div className="flex flex-wrap gap-2">
                        {stakeholder.verification_checks.map((check, i) => (
                          <span
                            key={i}
                            className="px-2 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-xs"
                          >
                            ✓ {check}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      
      {/* Export Actions */}
      <div className="p-6 border-t border-zinc-800 bg-zinc-800/30">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowPreview(!showPreview)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-700 hover:bg-zinc-600 text-zinc-300 transition-colors"
            >
              <Eye className="w-4 h-4" />
              {showPreview ? 'Hide Preview' : 'Preview'}
            </button>
          </div>
          
          <div className="flex items-center gap-3">
            <button
              onClick={handlePrint}
              disabled={selectedStakeholders.size === 0}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-700 hover:bg-zinc-600 text-zinc-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Printer className="w-4 h-4" />
              Print
            </button>
            
            <button
              onClick={handleExportCsv}
              disabled={selectedStakeholders.size === 0}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-700 hover:bg-zinc-600 text-zinc-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Export CSV
            </button>
            
            <button
              onClick={handleExportTxt}
              disabled={selectedStakeholders.size === 0}
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Download className="w-4 h-4" />
              Export Wire Instructions
            </button>
          </div>
        </div>
        
        {/* Preview Panel */}
        {showPreview && selectedStakeholders.size > 0 && (
          <div className="mt-4 p-4 rounded-xl bg-zinc-950 border border-zinc-800">
            <div className="flex items-center justify-between mb-3">
              <div className="text-sm font-medium text-zinc-300">Wire Instruction Preview</div>
              <button
                onClick={() => copyToClipboard(summary + '\n\n' + wires.map(w => generateFormattedWire(w, wireFormat)).join('\n\n'), 'preview')}
                className="flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-300"
              >
                {copiedId === 'preview' ? (
                  <>
                    <Check className="w-3 h-3" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    Copy All
                  </>
                )}
              </button>
            </div>
            <pre className="text-xs text-zinc-400 font-mono whitespace-pre-wrap max-h-64 overflow-y-auto">
              {summary}
              {'\n\n'}
              {wires.length > 0 && generateFormattedWire(wires[0], wireFormat)}
              {wires.length > 1 && `\n\n... and ${wires.length - 1} more wire instructions`}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};

export default WireInstructionExport;
