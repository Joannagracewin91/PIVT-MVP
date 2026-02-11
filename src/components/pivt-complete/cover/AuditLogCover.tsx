/**
 * AuditLogCover - Fully interactive audit log with filtering, search, and export
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { springConfig } from '@/lib/animations';
import { 
  Search, Filter, Download, ChevronRight, Clock, User,
  FileText, Shield, AlertTriangle, Check, X, Eye,
  Edit, Trash, Upload, Send, Lock, Unlock, RefreshCw,
  CreditCard, UserPlus, Settings, Bell, Calendar
} from 'lucide-react';

interface AuditEntry {
  id: string;
  timestamp: string;
  action: string;
  category: 'user' | 'document' | 'payment' | 'security' | 'system' | 'stakeholder';
  user: {
    name: string;
    email: string;
    avatar?: string;
  };
  details: string;
  metadata?: Record<string, any>;
  severity: 'info' | 'warning' | 'critical';
  ip?: string;
}

const auditEntries: AuditEntry[] = [
  {
    id: '1',
    timestamp: '2024-01-15T14:32:00Z',
    action: 'Payment Approved',
    category: 'payment',
    user: { name: 'Sarah Chen', email: 'sarah@pivt.com' },
    details: 'Approved payment of $2,450,000 to Apex Capital Partners',
    metadata: { amount: 2450000, recipient: 'Apex Capital Partners', paymentId: 'PAY-001' },
    severity: 'info',
    ip: '192.168.1.100',
  },
  {
    id: '2',
    timestamp: '2024-01-15T14:28:00Z',
    action: 'Document Uploaded',
    category: 'document',
    user: { name: 'Michael Rodriguez', email: 'michael@pivt.com' },
    details: 'Uploaded Cap Table v3.xlsx to TechCorp Acquisition',
    metadata: { filename: 'Cap Table v3.xlsx', size: '245KB', dealId: 'DEAL-001' },
    severity: 'info',
    ip: '192.168.1.101',
  },
  {
    id: '3',
    timestamp: '2024-01-15T14:15:00Z',
    action: 'Discrepancy Detected',
    category: 'system',
    user: { name: 'NEWTON AI', email: 'system@pivt.com' },
    details: 'Detected name mismatch: "John Smith" vs "J. Smith" in wire instructions',
    metadata: { discrepancyId: 'DISC-001', type: 'name_mismatch', confidence: 0.87 },
    severity: 'warning',
  },
  {
    id: '4',
    timestamp: '2024-01-15T13:45:00Z',
    action: 'Login Attempt Failed',
    category: 'security',
    user: { name: 'Unknown', email: 'unknown@example.com' },
    details: 'Failed login attempt from unrecognized IP address',
    metadata: { attempts: 3, blocked: true },
    severity: 'critical',
    ip: '45.33.32.156',
  },
  {
    id: '5',
    timestamp: '2024-01-15T13:30:00Z',
    action: 'Stakeholder Verified',
    category: 'stakeholder',
    user: { name: 'Emily Watson', email: 'emily@pivt.com' },
    details: 'Verified KYC documents for Innovation Ventures LLC',
    metadata: { stakeholderId: 'STK-003', verificationType: 'KYC' },
    severity: 'info',
    ip: '192.168.1.102',
  },
  {
    id: '6',
    timestamp: '2024-01-15T12:00:00Z',
    action: 'Wire Instructions Updated',
    category: 'stakeholder',
    user: { name: 'David Park', email: 'david@pivt.com' },
    details: 'Updated bank account details for Sarah Chen',
    metadata: { stakeholderId: 'STK-001', field: 'bank_account' },
    severity: 'warning',
    ip: '192.168.1.103',
  },
  {
    id: '7',
    timestamp: '2024-01-15T11:30:00Z',
    action: 'Deal Created',
    category: 'system',
    user: { name: 'Sarah Chen', email: 'sarah@pivt.com' },
    details: 'Created new deal: TechCorp Acquisition ($125M)',
    metadata: { dealId: 'DEAL-001', value: 125000000 },
    severity: 'info',
    ip: '192.168.1.100',
  },
  {
    id: '8',
    timestamp: '2024-01-15T10:15:00Z',
    action: 'Permission Changed',
    category: 'security',
    user: { name: 'Admin', email: 'admin@pivt.com' },
    details: 'Granted "Payment Approver" role to Michael Rodriguez',
    metadata: { targetUser: 'michael@pivt.com', role: 'Payment Approver' },
    severity: 'info',
    ip: '192.168.1.1',
  },
  {
    id: '9',
    timestamp: '2024-01-15T09:00:00Z',
    action: 'Bulk Export',
    category: 'document',
    user: { name: 'Emily Watson', email: 'emily@pivt.com' },
    details: 'Exported closing package for TechCorp Acquisition',
    metadata: { dealId: 'DEAL-001', format: 'PDF', pages: 47 },
    severity: 'info',
    ip: '192.168.1.102',
  },
  {
    id: '10',
    timestamp: '2024-01-14T16:45:00Z',
    action: 'API Key Generated',
    category: 'security',
    user: { name: 'David Park', email: 'david@pivt.com' },
    details: 'Generated new API key for Plaid integration',
    metadata: { integration: 'Plaid', keyPrefix: 'pk_live_...' },
    severity: 'warning',
    ip: '192.168.1.103',
  },
];

const categories = [
  { id: 'all', name: 'All', icon: Clock },
  { id: 'user', name: 'User', icon: User },
  { id: 'document', name: 'Document', icon: FileText },
  { id: 'payment', name: 'Payment', icon: CreditCard },
  { id: 'security', name: 'Security', icon: Shield },
  { id: 'system', name: 'System', icon: Settings },
  { id: 'stakeholder', name: 'Stakeholder', icon: UserPlus },
];

export const AuditLogCover: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedSeverity, setSelectedSeverity] = useState<string | null>(null);
  const [selectedEntry, setSelectedEntry] = useState<AuditEntry | null>(null);
  const [dateRange, setDateRange] = useState<{ start: string; end: string }>({
    start: '',
    end: '',
  });

  const actionIcons: Record<string, React.ReactNode> = {
    'Payment Approved': <Check className="w-4 h-4" />,
    'Document Uploaded': <Upload className="w-4 h-4" />,
    'Discrepancy Detected': <AlertTriangle className="w-4 h-4" />,
    'Login Attempt Failed': <X className="w-4 h-4" />,
    'Stakeholder Verified': <Shield className="w-4 h-4" />,
    'Wire Instructions Updated': <Edit className="w-4 h-4" />,
    'Deal Created': <FileText className="w-4 h-4" />,
    'Permission Changed': <Lock className="w-4 h-4" />,
    'Bulk Export': <Download className="w-4 h-4" />,
    'API Key Generated': <Settings className="w-4 h-4" />,
  };

  const severityColors: Record<string, { bg: string; text: string; border: string }> = {
    info: { bg: 'bg-[#007AFF]/10', text: 'text-[#007AFF]', border: 'border-[#007AFF]/20' },
    warning: { bg: 'bg-[#FF9500]/10', text: 'text-[#FF9500]', border: 'border-[#FF9500]/20' },
    critical: { bg: 'bg-[#FF3B30]/10', text: 'text-[#FF3B30]', border: 'border-[#FF3B30]/20' },
  };

  const categoryColors: Record<string, string> = {
    user: 'bg-[#007AFF]/10 text-[#007AFF]',
    document: 'bg-[#5856D6]/10 text-[#5856D6]',
    payment: 'bg-[#00C853]/10 text-[#00C853]',
    security: 'bg-[#FF3B30]/10 text-[#FF3B30]',
    system: 'bg-[#8E8E93]/10 text-[#8E8E93]',
    stakeholder: 'bg-[#FF9500]/10 text-[#FF9500]',
  };

  const filteredEntries = auditEntries.filter(entry => {
    const matchesSearch = searchQuery === '' || 
      entry.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
      entry.details.toLowerCase().includes(searchQuery.toLowerCase()) ||
      entry.user.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || entry.category === selectedCategory;
    const matchesSeverity = !selectedSeverity || entry.severity === selectedSeverity;
    return matchesSearch && matchesCategory && matchesSeverity;
  });

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleExport = () => {
    const data = JSON.stringify(filteredEntries, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-log-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-black">Audit Log</h1>
          <p className="text-sm text-black/60 mt-1">Complete activity history and compliance trail</p>
        </div>
        <button
          onClick={handleExport}
          className="flex items-center gap-2 px-4 py-2 bg-[#007AFF] text-white rounded-xl text-sm font-medium hover:bg-[#0066CC] transition-colors"
        >
          <Download className="w-4 h-4" />
          Export Log
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-xl p-4 shadow-sm"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#007AFF]/10 flex items-center justify-center">
              <Clock className="w-5 h-5 text-[#007AFF]" />
            </div>
            <div>
              <p className="text-2xl font-bold text-black">{auditEntries.length}</p>
              <p className="text-xs text-black/50">Total Events</p>
            </div>
          </div>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="bg-white rounded-xl p-4 shadow-sm"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FF9500]/10 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-[#FF9500]" />
            </div>
            <div>
              <p className="text-2xl font-bold text-black">
                {auditEntries.filter(e => e.severity === 'warning').length}
              </p>
              <p className="text-xs text-black/50">Warnings</p>
            </div>
          </div>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-xl p-4 shadow-sm"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FF3B30]/10 flex items-center justify-center">
              <Shield className="w-5 h-5 text-[#FF3B30]" />
            </div>
            <div>
              <p className="text-2xl font-bold text-black">
                {auditEntries.filter(e => e.severity === 'critical').length}
              </p>
              <p className="text-xs text-black/50">Critical</p>
            </div>
          </div>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="bg-white rounded-xl p-4 shadow-sm"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#00C853]/10 flex items-center justify-center">
              <User className="w-5 h-5 text-[#00C853]" />
            </div>
            <div>
              <p className="text-2xl font-bold text-black">
                {new Set(auditEntries.map(e => e.user.email)).size}
              </p>
              <p className="text-xs text-black/50">Active Users</p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Filters */}
      <div className="flex gap-4 items-center">
        {/* Search */}
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-black/30" />
          <input
            type="text"
            placeholder="Search audit log..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-white rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#007AFF]/20 shadow-sm"
          />
        </div>

        {/* Category Filter */}
        <div className="flex gap-2">
          {categories.map((cat) => {
            const Icon = cat.icon;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-colors ${
                  selectedCategory === cat.id
                    ? 'bg-[#007AFF] text-white'
                    : 'bg-white text-black/70 hover:bg-black/5 shadow-sm'
                }`}
              >
                <Icon className="w-4 h-4" />
                {cat.name}
              </button>
            );
          })}
        </div>

        {/* Severity Filter */}
        <select
          value={selectedSeverity || ''}
          onChange={(e) => setSelectedSeverity(e.target.value || null)}
          className="px-4 py-3 bg-white rounded-xl text-sm font-medium shadow-sm focus:outline-none focus:ring-2 focus:ring-[#007AFF]/20"
        >
          <option value="">All Severity</option>
          <option value="info">Info</option>
          <option value="warning">Warning</option>
          <option value="critical">Critical</option>
        </select>
      </div>

      {/* Audit Log List */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="divide-y divide-black/5">
          {filteredEntries.map((entry, index) => (
            <motion.div
              key={entry.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...springConfig.standard, delay: index * 0.02 }}
              className={`p-4 hover:bg-black/[0.02] cursor-pointer transition-colors border-l-4 ${severityColors[entry.severity].border}`}
              onClick={() => setSelectedEntry(entry)}
            >
              <div className="flex items-start gap-4">
                {/* Icon */}
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${categoryColors[entry.category]}`}>
                  {actionIcons[entry.action] || <Clock className="w-4 h-4" />}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-medium text-black">{entry.action}</h4>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${severityColors[entry.severity].bg} ${severityColors[entry.severity].text}`}>
                      {entry.severity}
                    </span>
                  </div>
                  <p className="text-sm text-black/60 truncate">{entry.details}</p>
                  <div className="flex items-center gap-4 mt-2 text-xs text-black/40">
                    <span className="flex items-center gap-1">
                      <User className="w-3 h-3" />
                      {entry.user.name}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatTimestamp(entry.timestamp)}
                    </span>
                    {entry.ip && (
                      <span className="flex items-center gap-1">
                        <Shield className="w-3 h-3" />
                        {entry.ip}
                      </span>
                    )}
                  </div>
                </div>

                {/* Arrow */}
                <ChevronRight className="w-5 h-5 text-black/20" />
              </div>
            </motion.div>
          ))}
        </div>

        {filteredEntries.length === 0 && (
          <div className="p-12 text-center">
            <Clock className="w-12 h-12 text-black/20 mx-auto mb-4" />
            <p className="text-black/50">No audit entries found</p>
          </div>
        )}
      </div>

      {/* Entry Detail Modal */}
      <AnimatePresence>
        {selectedEntry && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
            onClick={() => setSelectedEntry(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className={`p-6 ${severityColors[selectedEntry.severity].bg}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-12 h-12 rounded-xl bg-white flex items-center justify-center ${severityColors[selectedEntry.severity].text}`}>
                      {actionIcons[selectedEntry.action] || <Clock className="w-5 h-5" />}
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-black">{selectedEntry.action}</h3>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${severityColors[selectedEntry.severity].bg} ${severityColors[selectedEntry.severity].text}`}>
                        {selectedEntry.severity.toUpperCase()}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedEntry(null)}
                    className="p-2 rounded-lg hover:bg-black/5"
                  >
                    <X className="w-5 h-5 text-black/60" />
                  </button>
                </div>
              </div>

              {/* Content */}
              <div className="p-6 space-y-4">
                <div>
                  <label className="text-xs text-black/50 uppercase font-medium">Description</label>
                  <p className="text-sm text-black mt-1">{selectedEntry.details}</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs text-black/50 uppercase font-medium">User</label>
                    <p className="text-sm text-black mt-1">{selectedEntry.user.name}</p>
                    <p className="text-xs text-black/50">{selectedEntry.user.email}</p>
                  </div>
                  <div>
                    <label className="text-xs text-black/50 uppercase font-medium">Timestamp</label>
                    <p className="text-sm text-black mt-1">
                      {new Date(selectedEntry.timestamp).toLocaleString()}
                    </p>
                  </div>
                </div>

                {selectedEntry.ip && (
                  <div>
                    <label className="text-xs text-black/50 uppercase font-medium">IP Address</label>
                    <p className="text-sm text-black mt-1 font-mono">{selectedEntry.ip}</p>
                  </div>
                )}

                {selectedEntry.metadata && Object.keys(selectedEntry.metadata).length > 0 && (
                  <div>
                    <label className="text-xs text-black/50 uppercase font-medium">Metadata</label>
                    <div className="mt-2 p-3 bg-black/5 rounded-xl">
                      <pre className="text-xs text-black/70 font-mono overflow-x-auto">
                        {JSON.stringify(selectedEntry.metadata, null, 2)}
                      </pre>
                    </div>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="p-6 border-t border-black/5 flex gap-3">
                <button
                  onClick={() => setSelectedEntry(null)}
                  className="flex-1 px-4 py-3 rounded-xl bg-black/5 text-black/70 font-medium hover:bg-black/10 transition-colors"
                >
                  Close
                </button>
                <button
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#007AFF] text-white font-medium hover:bg-[#0066CC] transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Export Entry
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AuditLogCover;
