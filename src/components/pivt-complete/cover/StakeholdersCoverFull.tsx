/**
 * StakeholdersCoverFull - Fully interactive stakeholder management
 * with profiles, KYC tracking, wire collection, and verification workflows
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { springConfig } from '@/lib/animations';
import { 
  Search, Plus, Users, Building, Check, Clock, AlertCircle, X,
  Mail, Phone, MapPin, FileText, DollarSign, ChevronRight, Filter,
  Edit, Trash2, Send, Shield, CreditCard, Globe, MoreVertical,
  Copy, ExternalLink, CheckCircle, XCircle, User, Briefcase
} from 'lucide-react';

interface BankInfo {
  bankName: string;
  accountType: 'checking' | 'savings';
  routingNumber: string;
  accountNumber: string;
  verified: boolean;
}

interface Stakeholder {
  id: string;
  name: string;
  type: 'individual' | 'entity';
  entityType?: 'LLC' | 'Corporation' | 'Trust' | 'Partnership';
  email: string;
  phone: string;
  address: string;
  ownership: number;
  payoutAmount: number;
  status: 'verified' | 'pending' | 'blocked';
  kycStatus: 'complete' | 'pending' | 'failed' | 'not_started';
  wireStatus: 'collected' | 'pending' | 'not_sent';
  bankInfo?: BankInfo;
  taxId?: string;
  documents: string[];
  lastActivity: string;
  notes?: string;
}

interface StakeholdersCoverFullProps {
  formatAmount: (n: number) => string;
  statusColor: (status: string) => string;
}

const initialStakeholders: Stakeholder[] = [
  {
    id: '1',
    name: 'Sarah Chen',
    type: 'individual',
    email: 'sarah.chen@techcorp.com',
    phone: '+1 (415) 555-0123',
    address: '123 Market St, San Francisco, CA 94102',
    ownership: 25.5,
    payoutAmount: 35600000,
    status: 'verified',
    kycStatus: 'complete',
    wireStatus: 'collected',
    bankInfo: {
      bankName: 'JPMorgan Chase',
      accountType: 'checking',
      routingNumber: '021000021',
      accountNumber: '****4567',
      verified: true,
    },
    taxId: '***-**-1234',
    documents: ['W-9', 'ID Verification', 'Proof of Address'],
    lastActivity: '2 hours ago',
    notes: 'Founder & CEO. Primary contact for deal.',
  },
  {
    id: '2',
    name: 'Michael Rodriguez',
    type: 'individual',
    email: 'm.rodriguez@email.com',
    phone: '+1 (650) 555-0456',
    address: '456 Oak Ave, Palo Alto, CA 94301',
    ownership: 18.2,
    payoutAmount: 28800000,
    status: 'pending',
    kycStatus: 'pending',
    wireStatus: 'pending',
    documents: ['W-9'],
    lastActivity: '1 day ago',
    notes: 'CTO. Waiting for bank verification.',
  },
  {
    id: '3',
    name: 'Apex Capital Partners',
    type: 'entity',
    entityType: 'LLC',
    email: 'deals@apexcapital.com',
    phone: '+1 (212) 555-0789',
    address: '789 Park Ave, New York, NY 10021',
    ownership: 15.0,
    payoutAmount: 18500000,
    status: 'verified',
    kycStatus: 'complete',
    wireStatus: 'collected',
    bankInfo: {
      bankName: 'Bank of America',
      accountType: 'checking',
      routingNumber: '026009593',
      accountNumber: '****8901',
      verified: true,
    },
    taxId: '**-***2345',
    documents: ['W-9', 'Certificate of Formation', 'Operating Agreement'],
    lastActivity: '3 hours ago',
  },
  {
    id: '4',
    name: 'Innovation Ventures Fund II',
    type: 'entity',
    entityType: 'Partnership',
    email: 'admin@innovationvc.com',
    phone: '+1 (415) 555-0321',
    address: '100 Sand Hill Rd, Menlo Park, CA 94025',
    ownership: 12.8,
    payoutAmount: 15200000,
    status: 'blocked',
    kycStatus: 'failed',
    wireStatus: 'not_sent',
    documents: [],
    lastActivity: '5 days ago',
    notes: 'KYC documents expired. Need updated certification.',
  },
  {
    id: '5',
    name: 'James Wilson',
    type: 'individual',
    email: 'j.wilson@gmail.com',
    phone: '+1 (408) 555-0654',
    address: '321 Elm St, San Jose, CA 95112',
    ownership: 8.5,
    payoutAmount: 9800000,
    status: 'pending',
    kycStatus: 'complete',
    wireStatus: 'pending',
    bankInfo: {
      bankName: 'Wells Fargo',
      accountType: 'checking',
      routingNumber: '121000248',
      accountNumber: '****3456',
      verified: false,
    },
    taxId: '***-**-5678',
    documents: ['W-9', 'ID Verification'],
    lastActivity: '12 hours ago',
  },
];

const kycStatusColors: Record<string, { bg: string; text: string }> = {
  complete: { bg: 'bg-[#00C853]/10', text: 'text-[#00C853]' },
  pending: { bg: 'bg-[#FF9500]/10', text: 'text-[#FF9500]' },
  failed: { bg: 'bg-[#FF3B30]/10', text: 'text-[#FF3B30]' },
  not_started: { bg: 'bg-black/5', text: 'text-black/50' },
};

const wireStatusColors: Record<string, { bg: string; text: string }> = {
  collected: { bg: 'bg-[#007AFF]/10', text: 'text-[#007AFF]' },
  pending: { bg: 'bg-[#FF9500]/10', text: 'text-[#FF9500]' },
  not_sent: { bg: 'bg-black/5', text: 'text-black/50' },
};

export const StakeholdersCoverFull: React.FC<StakeholdersCoverFullProps> = ({
  formatAmount,
  statusColor,
}) => {
  const [stakeholders, setStakeholders] = useState<Stakeholder[]>(initialStakeholders);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string | null>(null);
  const [filterKyc, setFilterKyc] = useState<string | null>(null);
  const [selectedStakeholder, setSelectedStakeholder] = useState<Stakeholder | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showBulkActions, setShowBulkActions] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const filteredStakeholders = stakeholders.filter(s => {
    const matchesSearch = s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = !filterStatus || s.status === filterStatus;
    const matchesKyc = !filterKyc || s.kycStatus === filterKyc;
    return matchesSearch && matchesStatus && matchesKyc;
  });

  const totalOwnership = stakeholders.reduce((sum, s) => sum + s.ownership, 0);
  const totalPayout = stakeholders.reduce((sum, s) => sum + s.payoutAmount, 0);
  const verifiedCount = stakeholders.filter(s => s.status === 'verified').length;
  const kycCompleteCount = stakeholders.filter(s => s.kycStatus === 'complete').length;
  const wireCollectedCount = stakeholders.filter(s => s.wireStatus === 'collected').length;

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const selectAll = () => {
    if (selectedIds.length === filteredStakeholders.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredStakeholders.map(s => s.id));
    }
  };

  const sendKycReminders = () => {
    // Send KYC reminders to selected stakeholders
    setSelectedIds([]);
  };

  const sendWireRequests = () => {
    // Send wire collection requests to selected stakeholders
    setSelectedIds([]);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-black">Stakeholders</h1>
          <p className="text-sm text-black/60 mt-1">
            {stakeholders.length} stakeholders • {totalOwnership.toFixed(1)}% ownership tracked
          </p>
        </div>
        <div className="flex items-center gap-3">
          {selectedIds.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-black/60">{selectedIds.length} selected</span>
              <button
                onClick={sendKycReminders}
                className="px-3 py-2 rounded-lg bg-[#FF9500]/10 text-[#FF9500] text-sm font-medium hover:bg-[#FF9500]/20"
              >
                Send KYC Reminder
              </button>
              <button
                onClick={sendWireRequests}
                className="px-3 py-2 rounded-lg bg-[#007AFF]/10 text-[#007AFF] text-sm font-medium hover:bg-[#007AFF]/20"
              >
                Request Wire Info
              </button>
            </div>
          )}
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-black text-white text-sm font-medium hover:bg-black/90 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Stakeholder
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-5 gap-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-xl p-4 shadow-sm">
          <p className="text-sm text-black/50 mb-1">Total Payout</p>
          <p className="text-xl font-bold text-black">{formatAmount(totalPayout)}</p>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="bg-[#00C853]/10 rounded-xl p-4">
          <p className="text-sm text-black/50 mb-1">Verified</p>
          <p className="text-xl font-bold text-black">{verifiedCount}/{stakeholders.length}</p>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-[#5856D6]/10 rounded-xl p-4">
          <p className="text-sm text-black/50 mb-1">KYC Complete</p>
          <p className="text-xl font-bold text-black">{kycCompleteCount}/{stakeholders.length}</p>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="bg-[#007AFF]/10 rounded-xl p-4">
          <p className="text-sm text-black/50 mb-1">Wire Collected</p>
          <p className="text-xl font-bold text-black">{wireCollectedCount}/{stakeholders.length}</p>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-black/5 rounded-xl p-4">
          <p className="text-sm text-black/50 mb-1">Ownership</p>
          <p className="text-xl font-bold text-black">{totalOwnership.toFixed(1)}%</p>
        </motion.div>
      </div>

      {/* Search and Filters */}
      <div className="flex items-center gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-black/40" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name or email..."
            className="w-full pl-11 pr-4 py-3 rounded-xl bg-white border border-black/10 text-sm outline-none focus:border-black/20"
          />
        </div>
        <select
          value={filterStatus || ''}
          onChange={(e) => setFilterStatus(e.target.value || null)}
          className="px-4 py-2.5 rounded-xl bg-white border border-black/10 text-sm outline-none"
        >
          <option value="">All Status</option>
          <option value="verified">Verified</option>
          <option value="pending">Pending</option>
          <option value="blocked">Blocked</option>
        </select>
        <select
          value={filterKyc || ''}
          onChange={(e) => setFilterKyc(e.target.value || null)}
          className="px-4 py-2.5 rounded-xl bg-white border border-black/10 text-sm outline-none"
        >
          <option value="">All KYC</option>
          <option value="complete">Complete</option>
          <option value="pending">Pending</option>
          <option value="failed">Failed</option>
          <option value="not_started">Not Started</option>
        </select>
      </div>

      {/* Stakeholders Table */}
      <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-black/5">
              <th className="w-10 px-4 py-3">
                <input
                  type="checkbox"
                  checked={selectedIds.length === filteredStakeholders.length && filteredStakeholders.length > 0}
                  onChange={selectAll}
                  className="w-4 h-4 rounded"
                />
              </th>
              <th className="text-left px-4 py-3 text-xs font-medium text-black/50 uppercase">Stakeholder</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-black/50 uppercase">Ownership</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-black/50 uppercase">Payout</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-black/50 uppercase">Status</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-black/50 uppercase">KYC</th>
              <th className="text-left px-4 py-3 text-xs font-medium text-black/50 uppercase">Wire</th>
              <th className="text-right px-4 py-3 text-xs font-medium text-black/50 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredStakeholders.map((stakeholder) => (
              <tr
                key={stakeholder.id}
                className="border-b border-black/5 last:border-0 hover:bg-black/[0.02] cursor-pointer"
                onClick={() => setSelectedStakeholder(stakeholder)}
              >
                <td className="px-4 py-4" onClick={(e) => e.stopPropagation()}>
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(stakeholder.id)}
                    onChange={() => toggleSelect(stakeholder.id)}
                    className="w-4 h-4 rounded"
                  />
                </td>
                <td className="px-4 py-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      stakeholder.type === 'entity' ? 'bg-[#5856D6]/10' : 'bg-[#007AFF]/10'
                    }`}>
                      {stakeholder.type === 'entity' ? (
                        <Building className="w-5 h-5 text-[#5856D6]" />
                      ) : (
                        <User className="w-5 h-5 text-[#007AFF]" />
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-black">{stakeholder.name}</p>
                      <p className="text-xs text-black/50">{stakeholder.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-4">
                  <span className="text-sm font-medium text-black">{stakeholder.ownership}%</span>
                </td>
                <td className="px-4 py-4">
                  <span className="text-sm font-medium text-black">{formatAmount(stakeholder.payoutAmount)}</span>
                </td>
                <td className="px-4 py-4">
                  <span
                    className="px-2 py-1 rounded-full text-xs font-medium"
                    style={{
                      backgroundColor: `${statusColor(stakeholder.status)}15`,
                      color: statusColor(stakeholder.status),
                    }}
                  >
                    {stakeholder.status}
                  </span>
                </td>
                <td className="px-4 py-4">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${kycStatusColors[stakeholder.kycStatus].bg} ${kycStatusColors[stakeholder.kycStatus].text}`}>
                    {stakeholder.kycStatus.replace('_', ' ')}
                  </span>
                </td>
                <td className="px-4 py-4">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${wireStatusColors[stakeholder.wireStatus].bg} ${wireStatusColors[stakeholder.wireStatus].text}`}>
                    {stakeholder.wireStatus.replace('_', ' ')}
                  </span>
                </td>
                <td className="px-4 py-4" onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center justify-end gap-1">
                    <button className="p-2 rounded-lg hover:bg-black/5">
                      <Mail className="w-4 h-4 text-black/40" />
                    </button>
                    <button className="p-2 rounded-lg hover:bg-black/5">
                      <Edit className="w-4 h-4 text-black/40" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Stakeholder Detail Modal */}
      <AnimatePresence>
        {selectedStakeholder && (
          <StakeholderDetailModal
            stakeholder={selectedStakeholder}
            formatAmount={formatAmount}
            statusColor={statusColor}
            onClose={() => setSelectedStakeholder(null)}
            onUpdate={(updated) => {
              setStakeholders(prev => prev.map(s => s.id === updated.id ? updated : s));
              setSelectedStakeholder(updated);
            }}
          />
        )}
      </AnimatePresence>

      {/* Add Stakeholder Modal */}
      <AnimatePresence>
        {showAddModal && (
          <AddStakeholderModal
            onClose={() => setShowAddModal(false)}
            onAdd={(stakeholder) => {
              setStakeholders(prev => [...prev, { ...stakeholder, id: Date.now().toString() }]);
              setShowAddModal(false);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

// Stakeholder Detail Modal
const StakeholderDetailModal: React.FC<{
  stakeholder: Stakeholder;
  formatAmount: (n: number) => string;
  statusColor: (status: string) => string;
  onClose: () => void;
  onUpdate: (stakeholder: Stakeholder) => void;
}> = ({ stakeholder, formatAmount, statusColor, onClose, onUpdate }) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'kyc' | 'wire' | 'activity'>('overview');

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 25 }}
        className="ml-auto bg-white w-full max-w-2xl h-full overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-black/5 p-6">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <div className={`w-16 h-16 rounded-2xl flex items-center justify-center ${
                stakeholder.type === 'entity' ? 'bg-[#5856D6]/10' : 'bg-[#007AFF]/10'
              }`}>
                {stakeholder.type === 'entity' ? (
                  <Building className="w-8 h-8 text-[#5856D6]" />
                ) : (
                  <User className="w-8 h-8 text-[#007AFF]" />
                )}
              </div>
              <div>
                <h3 className="text-xl font-semibold text-black">{stakeholder.name}</h3>
                <p className="text-sm text-black/50">
                  {stakeholder.type === 'entity' ? stakeholder.entityType : 'Individual'} • {stakeholder.ownership}% ownership
                </p>
              </div>
            </div>
            <button onClick={onClose} className="p-2 rounded-lg hover:bg-black/5">
              <X className="w-5 h-5 text-black/40" />
            </button>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 mt-6 bg-black/5 rounded-lg p-1">
            {(['overview', 'kyc', 'wire', 'activity'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex-1 py-2 rounded-md text-sm font-medium capitalize transition-colors ${
                  activeTab === tab ? 'bg-white shadow-sm text-black' : 'text-black/50 hover:text-black'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Payout Card */}
              <div className="p-5 bg-gradient-to-br from-[#007AFF] to-[#5856D6] rounded-2xl text-white">
                <p className="text-sm opacity-80 mb-1">Payout Amount</p>
                <p className="text-3xl font-bold">{formatAmount(stakeholder.payoutAmount)}</p>
                <div className="flex items-center gap-2 mt-3">
                  <span
                    className="px-2 py-1 rounded-full text-xs font-medium bg-white/20"
                  >
                    {stakeholder.status}
                  </span>
                </div>
              </div>

              {/* Contact Info */}
              <div>
                <h4 className="text-sm font-medium text-black/50 uppercase tracking-wide mb-3">Contact Information</h4>
                <div className="space-y-3">
                  <div className="flex items-center gap-3 p-3 bg-black/[0.02] rounded-xl">
                    <Mail className="w-5 h-5 text-black/40" />
                    <div className="flex-1">
                      <p className="text-sm text-black">{stakeholder.email}</p>
                    </div>
                    <button className="p-1.5 rounded-lg hover:bg-black/5">
                      <Copy className="w-4 h-4 text-black/40" />
                    </button>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-black/[0.02] rounded-xl">
                    <Phone className="w-5 h-5 text-black/40" />
                    <div className="flex-1">
                      <p className="text-sm text-black">{stakeholder.phone}</p>
                    </div>
                    <button className="p-1.5 rounded-lg hover:bg-black/5">
                      <Copy className="w-4 h-4 text-black/40" />
                    </button>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-black/[0.02] rounded-xl">
                    <MapPin className="w-5 h-5 text-black/40" />
                    <div className="flex-1">
                      <p className="text-sm text-black">{stakeholder.address}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Notes */}
              {stakeholder.notes && (
                <div>
                  <h4 className="text-sm font-medium text-black/50 uppercase tracking-wide mb-3">Notes</h4>
                  <p className="text-sm text-black/70 p-3 bg-black/[0.02] rounded-xl">{stakeholder.notes}</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'kyc' && (
            <div className="space-y-6">
              {/* KYC Status */}
              <div className={`p-5 rounded-2xl ${kycStatusColors[stakeholder.kycStatus].bg}`}>
                <div className="flex items-center gap-3 mb-3">
                  <Shield className={`w-6 h-6 ${kycStatusColors[stakeholder.kycStatus].text}`} />
                  <div>
                    <p className="text-sm font-medium text-black">KYC Status</p>
                    <p className={`text-lg font-bold capitalize ${kycStatusColors[stakeholder.kycStatus].text}`}>
                      {stakeholder.kycStatus.replace('_', ' ')}
                    </p>
                  </div>
                </div>
              </div>

              {/* Documents */}
              <div>
                <h4 className="text-sm font-medium text-black/50 uppercase tracking-wide mb-3">Documents</h4>
                <div className="space-y-2">
                  {stakeholder.documents.length > 0 ? (
                    stakeholder.documents.map((doc, i) => (
                      <div key={i} className="flex items-center justify-between p-3 bg-black/[0.02] rounded-xl">
                        <div className="flex items-center gap-3">
                          <FileText className="w-5 h-5 text-black/40" />
                          <span className="text-sm text-black">{doc}</span>
                        </div>
                        <CheckCircle className="w-5 h-5 text-[#00C853]" />
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-black/50 text-center py-8">No documents uploaded</p>
                  )}
                </div>
              </div>

              {/* Tax ID */}
              {stakeholder.taxId && (
                <div>
                  <h4 className="text-sm font-medium text-black/50 uppercase tracking-wide mb-3">Tax ID</h4>
                  <div className="flex items-center gap-3 p-3 bg-black/[0.02] rounded-xl">
                    <span className="text-sm font-mono text-black">{stakeholder.taxId}</span>
                    <CheckCircle className="w-4 h-4 text-[#00C853]" />
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3">
                <button className="flex-1 py-3 rounded-xl bg-[#FF9500] text-white font-medium">
                  Send KYC Reminder
                </button>
                <button className="flex-1 py-3 rounded-xl bg-black/5 text-black/70 font-medium">
                  Request Documents
                </button>
              </div>
            </div>
          )}

          {activeTab === 'wire' && (
            <div className="space-y-6">
              {/* Wire Status */}
              <div className={`p-5 rounded-2xl ${wireStatusColors[stakeholder.wireStatus].bg}`}>
                <div className="flex items-center gap-3 mb-3">
                  <CreditCard className={`w-6 h-6 ${wireStatusColors[stakeholder.wireStatus].text}`} />
                  <div>
                    <p className="text-sm font-medium text-black">Wire Instructions</p>
                    <p className={`text-lg font-bold capitalize ${wireStatusColors[stakeholder.wireStatus].text}`}>
                      {stakeholder.wireStatus.replace('_', ' ')}
                    </p>
                  </div>
                </div>
              </div>

              {/* Bank Info */}
              {stakeholder.bankInfo ? (
                <div>
                  <h4 className="text-sm font-medium text-black/50 uppercase tracking-wide mb-3">Bank Details</h4>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 bg-black/[0.02] rounded-xl">
                      <span className="text-sm text-black/50">Bank</span>
                      <span className="text-sm font-medium text-black">{stakeholder.bankInfo.bankName}</span>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-black/[0.02] rounded-xl">
                      <span className="text-sm text-black/50">Account Type</span>
                      <span className="text-sm font-medium text-black capitalize">{stakeholder.bankInfo.accountType}</span>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-black/[0.02] rounded-xl">
                      <span className="text-sm text-black/50">Routing Number</span>
                      <span className="text-sm font-mono text-black">{stakeholder.bankInfo.routingNumber}</span>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-black/[0.02] rounded-xl">
                      <span className="text-sm text-black/50">Account Number</span>
                      <span className="text-sm font-mono text-black">{stakeholder.bankInfo.accountNumber}</span>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-black/[0.02] rounded-xl">
                      <span className="text-sm text-black/50">Verification</span>
                      {stakeholder.bankInfo.verified ? (
                        <span className="flex items-center gap-1 text-sm text-[#00C853]">
                          <CheckCircle className="w-4 h-4" /> Verified
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-sm text-[#FF9500]">
                          <Clock className="w-4 h-4" /> Pending
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <CreditCard className="w-12 h-12 text-black/20 mx-auto mb-3" />
                  <p className="text-sm text-black/50">No wire instructions on file</p>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3">
                <button className="flex-1 py-3 rounded-xl bg-[#007AFF] text-white font-medium">
                  Send Collection Link
                </button>
                <button className="flex-1 py-3 rounded-xl bg-black/5 text-black/70 font-medium">
                  Enter Manually
                </button>
              </div>
            </div>
          )}

          {activeTab === 'activity' && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-4 bg-black/[0.02] rounded-xl">
                <div className="w-8 h-8 rounded-full bg-[#00C853]/10 flex items-center justify-center">
                  <Check className="w-4 h-4 text-[#00C853]" />
                </div>
                <div className="flex-1">
                  <p className="text-sm text-black">Wire instructions verified</p>
                  <p className="text-xs text-black/50">{stakeholder.lastActivity}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-4 bg-black/[0.02] rounded-xl">
                <div className="w-8 h-8 rounded-full bg-[#007AFF]/10 flex items-center justify-center">
                  <FileText className="w-4 h-4 text-[#007AFF]" />
                </div>
                <div className="flex-1">
                  <p className="text-sm text-black">W-9 document uploaded</p>
                  <p className="text-xs text-black/50">2 days ago</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-4 bg-black/[0.02] rounded-xl">
                <div className="w-8 h-8 rounded-full bg-[#5856D6]/10 flex items-center justify-center">
                  <Mail className="w-4 h-4 text-[#5856D6]" />
                </div>
                <div className="flex-1">
                  <p className="text-sm text-black">KYC request sent</p>
                  <p className="text-xs text-black/50">5 days ago</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};

// Add Stakeholder Modal
const AddStakeholderModal: React.FC<{
  onClose: () => void;
  onAdd: (stakeholder: Omit<Stakeholder, 'id'>) => void;
}> = ({ onClose, onAdd }) => {
  const [formData, setFormData] = useState({
    name: '',
    type: 'individual' as 'individual' | 'entity',
    entityType: 'LLC' as 'LLC' | 'Corporation' | 'Trust' | 'Partnership',
    email: '',
    phone: '',
    address: '',
    ownership: '',
  });

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-lg font-semibold text-black mb-6">Add Stakeholder</h3>

        <div className="space-y-4">
          {/* Type Selection */}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setFormData({ ...formData, type: 'individual' })}
              className={`p-4 rounded-xl border-2 transition-colors ${
                formData.type === 'individual' ? 'border-[#007AFF] bg-[#007AFF]/5' : 'border-black/10'
              }`}
            >
              <User className={`w-6 h-6 mx-auto mb-2 ${formData.type === 'individual' ? 'text-[#007AFF]' : 'text-black/40'}`} />
              <p className="text-sm font-medium text-black">Individual</p>
            </button>
            <button
              onClick={() => setFormData({ ...formData, type: 'entity' })}
              className={`p-4 rounded-xl border-2 transition-colors ${
                formData.type === 'entity' ? 'border-[#5856D6] bg-[#5856D6]/5' : 'border-black/10'
              }`}
            >
              <Building className={`w-6 h-6 mx-auto mb-2 ${formData.type === 'entity' ? 'text-[#5856D6]' : 'text-black/40'}`} />
              <p className="text-sm font-medium text-black">Entity</p>
            </button>
          </div>

          {formData.type === 'entity' && (
            <select
              value={formData.entityType}
              onChange={(e) => setFormData({ ...formData, entityType: e.target.value as any })}
              className="w-full px-4 py-3 bg-black/5 rounded-xl text-sm"
            >
              <option value="LLC">LLC</option>
              <option value="Corporation">Corporation</option>
              <option value="Trust">Trust</option>
              <option value="Partnership">Partnership</option>
            </select>
          )}

          <input
            type="text"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder={formData.type === 'entity' ? 'Entity Name' : 'Full Name'}
            className="w-full px-4 py-3 bg-black/5 rounded-xl text-sm"
          />

          <input
            type="email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            placeholder="Email"
            className="w-full px-4 py-3 bg-black/5 rounded-xl text-sm"
          />

          <input
            type="tel"
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            placeholder="Phone"
            className="w-full px-4 py-3 bg-black/5 rounded-xl text-sm"
          />

          <input
            type="text"
            value={formData.ownership}
            onChange={(e) => setFormData({ ...formData, ownership: e.target.value })}
            placeholder="Ownership %"
            className="w-full px-4 py-3 bg-black/5 rounded-xl text-sm"
          />
        </div>

        <div className="flex gap-3 mt-6">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-3 rounded-xl bg-black/5 text-black/70 font-medium"
          >
            Cancel
          </button>
          <button
            onClick={() => onAdd({
              name: formData.name,
              type: formData.type,
              entityType: formData.type === 'entity' ? formData.entityType : undefined,
              email: formData.email,
              phone: formData.phone,
              address: formData.address,
              ownership: parseFloat(formData.ownership) || 0,
              payoutAmount: 0,
              status: 'pending',
              kycStatus: 'not_started',
              wireStatus: 'not_sent',
              documents: [],
              lastActivity: 'Just now',
            })}
            className="flex-1 px-4 py-3 rounded-xl bg-[#007AFF] text-white font-medium"
          >
            Add Stakeholder
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default StakeholdersCoverFull;
