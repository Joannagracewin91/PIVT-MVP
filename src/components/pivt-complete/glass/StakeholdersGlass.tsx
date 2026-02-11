/**
 * StakeholdersGlass - Glass Mode Stakeholders/KYC Visualization
 * Shows stakeholder network graph with KYC status and compliance data
 */

import React, { useState, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { springConfig } from '@/lib/animations';

interface Stakeholder {
  id: string;
  name: string;
  type: 'individual' | 'entity' | 'investor' | 'founder' | 'advisor';
  role: string;
  amount: number;
  percentage: number;
  kycStatus: 'verified' | 'pending' | 'in_review' | 'failed' | 'expired';
  bankStatus: 'connected' | 'pending' | 'failed';
  complianceStatus: 'clear' | 'flagged' | 'pending';
  pepStatus: boolean;
  sanctionsCheck: 'clear' | 'flagged' | 'pending';
  documents: {
    id: boolean;
    proof_of_address: boolean;
    bank_letter: boolean;
    w9: boolean;
  };
  connections: string[];
}

interface StakeholdersGlassProps {
  selectedDeal: string;
  formatAmount: (n: number) => string;
  onNodeClick?: (nodeId: string) => void;
}

// Mock stakeholder data - in production, this comes from the ontology layer
const mockStakeholders: Stakeholder[] = [
  {
    id: 'sh-1',
    name: 'Apex Capital Partners',
    type: 'investor',
    role: 'Lead Investor',
    amount: 52000000,
    percentage: 36.5,
    kycStatus: 'verified',
    bankStatus: 'connected',
    complianceStatus: 'clear',
    pepStatus: false,
    sanctionsCheck: 'clear',
    documents: { id: true, proof_of_address: true, bank_letter: true, w9: true },
    connections: ['sh-2', 'sh-5'],
  },
  {
    id: 'sh-2',
    name: 'Meridian Growth Fund',
    type: 'investor',
    role: 'Co-Investor',
    amount: 38000000,
    percentage: 26.7,
    kycStatus: 'pending',
    bankStatus: 'connected',
    complianceStatus: 'pending',
    pepStatus: false,
    sanctionsCheck: 'pending',
    documents: { id: true, proof_of_address: true, bank_letter: false, w9: true },
    connections: ['sh-1', 'sh-3'],
  },
  {
    id: 'sh-3',
    name: 'Thornwood Holdings LLC',
    type: 'founder',
    role: 'Founder',
    amount: 28500000,
    percentage: 20.0,
    kycStatus: 'verified',
    bankStatus: 'connected',
    complianceStatus: 'clear',
    pepStatus: false,
    sanctionsCheck: 'clear',
    documents: { id: true, proof_of_address: true, bank_letter: true, w9: true },
    connections: ['sh-4', 'sh-6'],
  },
  {
    id: 'sh-4',
    name: 'Acme Ventures',
    type: 'founder',
    role: 'Co-Founder',
    amount: 24000000,
    percentage: 16.8,
    kycStatus: 'failed',
    bankStatus: 'pending',
    complianceStatus: 'flagged',
    pepStatus: true,
    sanctionsCheck: 'flagged',
    documents: { id: true, proof_of_address: false, bank_letter: false, w9: true },
    connections: ['sh-3'],
  },
  {
    id: 'sh-5',
    name: 'Sarah Chen',
    type: 'individual',
    role: 'Board Member',
    amount: 0,
    percentage: 0,
    kycStatus: 'verified',
    bankStatus: 'connected',
    complianceStatus: 'clear',
    pepStatus: false,
    sanctionsCheck: 'clear',
    documents: { id: true, proof_of_address: true, bank_letter: true, w9: true },
    connections: ['sh-1', 'sh-6'],
  },
  {
    id: 'sh-6',
    name: 'Marcus Webb',
    type: 'advisor',
    role: 'Legal Counsel',
    amount: 0,
    percentage: 0,
    kycStatus: 'in_review',
    bankStatus: 'pending',
    complianceStatus: 'pending',
    pepStatus: false,
    sanctionsCheck: 'clear',
    documents: { id: true, proof_of_address: true, bank_letter: false, w9: false },
    connections: ['sh-3', 'sh-5'],
  },
];

export const StakeholdersGlass: React.FC<StakeholdersGlassProps> = ({
  selectedDeal,
  formatAmount,
  onNodeClick,
}) => {
  const [selectedStakeholder, setSelectedStakeholder] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [viewType, setViewType] = useState<'graph' | 'list'>('graph');

  const statusColor = (status: string) => {
    switch (status) {
      case 'verified':
      case 'connected':
      case 'clear':
        return '#05F4B7';
      case 'in_review':
        return '#007AFF';
      case 'pending':
        return '#FF9500';
      case 'failed':
      case 'flagged':
      case 'expired':
        return '#FF3B30';
      default:
        return '#8E8E93';
    }
  };

  const typeIcon = (type: string) => {
    switch (type) {
      case 'investor': return '◎';
      case 'founder': return '◉';
      case 'individual': return '◔';
      case 'entity': return '◈';
      case 'advisor': return '◇';
      default: return '○';
    }
  };

  const filteredStakeholders = useMemo(() => {
    if (filterStatus === 'all') return mockStakeholders;
    return mockStakeholders.filter(s => s.kycStatus === filterStatus);
  }, [filterStatus]);

  const stats = useMemo(() => ({
    total: mockStakeholders.length,
    verified: mockStakeholders.filter(s => s.kycStatus === 'verified').length,
    pending: mockStakeholders.filter(s => s.kycStatus === 'pending' || s.kycStatus === 'in_review').length,
    failed: mockStakeholders.filter(s => s.kycStatus === 'failed').length,
    flagged: mockStakeholders.filter(s => s.complianceStatus === 'flagged').length,
    pep: mockStakeholders.filter(s => s.pepStatus).length,
  }), []);

  const selectedData = useMemo(() => 
    mockStakeholders.find(s => s.id === selectedStakeholder),
    [selectedStakeholder]
  );

  return (
    <div className="h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-semibold text-white">Stakeholder Network</h2>
          <p className="text-sm text-white/40 mt-1">KYC & Compliance ontology for {selectedDeal}</p>
        </div>
        <div className="flex items-center gap-3">
          {/* View Toggle */}
          <div className="flex bg-white/5 rounded-lg p-1">
            <button
              onClick={() => setViewType('graph')}
              className={`px-3 py-1.5 rounded-md text-xs transition-colors ${
                viewType === 'graph' ? 'bg-white/10 text-white' : 'text-white/40'
              }`}
            >
              Graph
            </button>
            <button
              onClick={() => setViewType('list')}
              className={`px-3 py-1.5 rounded-md text-xs transition-colors ${
                viewType === 'list' ? 'bg-white/10 text-white' : 'text-white/40'
              }`}
            >
              List
            </button>
          </div>
          {/* Filter */}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-xs text-white"
          >
            <option value="all">All Status</option>
            <option value="verified">Verified</option>
            <option value="pending">Pending</option>
            <option value="in_review">In Review</option>
            <option value="failed">Failed</option>
          </select>
        </div>
      </div>

      {/* Stats Bar */}
      <div className="grid grid-cols-6 gap-4 mb-6">
        {[
          { label: 'Total', value: stats.total, color: '#FFFFFF' },
          { label: 'Verified', value: stats.verified, color: '#05F4B7' },
          { label: 'Pending', value: stats.pending, color: '#FF9500' },
          { label: 'Failed', value: stats.failed, color: '#FF3B30' },
          { label: 'Flagged', value: stats.flagged, color: '#FF3B30' },
          { label: 'PEP', value: stats.pep, color: '#FF9500' },
        ].map(stat => (
          <div key={stat.label} className="bg-white/5 rounded-xl border border-white/10 p-3">
            <p className="text-xs text-white/40">{stat.label}</p>
            <p className="text-2xl font-mono mt-1" style={{ color: stat.color }}>{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-12 gap-6">
        {/* Graph/List View */}
        <div className="col-span-8 bg-white/5 rounded-2xl border border-white/10 p-6">
          {viewType === 'graph' ? (
            /* Graph View */
            <div className="relative h-[500px]">
              {/* Central Deal Node */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                <motion.div
                  animate={{ scale: [1, 1.05, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="w-20 h-20 rounded-full bg-gradient-to-br from-[#007AFF] to-[#05F4B7] flex items-center justify-center"
                >
                  <span className="text-white font-semibold text-sm">ATLAS</span>
                </motion.div>
              </div>

              {/* Stakeholder Nodes */}
              {filteredStakeholders.map((stakeholder, index) => {
                const angle = (index / filteredStakeholders.length) * 2 * Math.PI - Math.PI / 2;
                const radius = 180;
                const x = Math.cos(angle) * radius;
                const y = Math.sin(angle) * radius;

                return (
                  <motion.div
                    key={stakeholder.id}
                    initial={{ opacity: 0, scale: 0 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: index * 0.1, ...springConfig.standard }}
                    className="absolute top-1/2 left-1/2"
                    style={{ transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))` }}
                  >
                    {/* Connection line */}
                    <svg
                      className="absolute pointer-events-none"
                      style={{
                        width: Math.abs(x) + 40,
                        height: Math.abs(y) + 40,
                        left: x > 0 ? -20 : x - 20,
                        top: y > 0 ? -20 : y - 20,
                      }}
                    >
                      <line
                        x1={x > 0 ? 20 : Math.abs(x) + 20}
                        y1={y > 0 ? 20 : Math.abs(y) + 20}
                        x2={x > 0 ? Math.abs(x) + 20 : 20}
                        y2={y > 0 ? Math.abs(y) + 20 : 20}
                        stroke={statusColor(stakeholder.kycStatus)}
                        strokeWidth="1"
                        strokeOpacity="0.3"
                      />
                    </svg>

                    {/* Node */}
                    <motion.button
                      whileHover={{ scale: 1.1 }}
                      onClick={() => {
                        setSelectedStakeholder(stakeholder.id);
                        onNodeClick?.(stakeholder.id);
                      }}
                      className={`relative w-14 h-14 rounded-xl flex flex-col items-center justify-center transition-all ${
                        selectedStakeholder === stakeholder.id
                          ? 'bg-white/20 border-2'
                          : 'bg-white/10 border'
                      }`}
                      style={{ borderColor: statusColor(stakeholder.kycStatus) }}
                    >
                      <span className="text-lg">{typeIcon(stakeholder.type)}</span>
                      {/* Status dot */}
                      <div
                        className="absolute -top-1 -right-1 w-3 h-3 rounded-full border-2 border-[#0B0B0B]"
                        style={{ 
                          backgroundColor: statusColor(stakeholder.kycStatus),
                          boxShadow: `0 0 8px ${statusColor(stakeholder.kycStatus)}`
                        }}
                      />
                      {/* PEP indicator */}
                      {stakeholder.pepStatus && (
                        <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-[#FF9500] flex items-center justify-center">
                          <span className="text-[8px] text-white font-bold">P</span>
                        </div>
                      )}
                    </motion.button>

                    {/* Label */}
                    <p className="text-[10px] text-white/60 text-center mt-1 max-w-[80px] truncate">
                      {stakeholder.name.split(' ')[0]}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          ) : (
            /* List View */
            <div className="space-y-2">
              {filteredStakeholders.map((stakeholder, index) => (
                <motion.div
                  key={stakeholder.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  onClick={() => setSelectedStakeholder(stakeholder.id)}
                  className={`p-4 rounded-xl border cursor-pointer transition-all ${
                    selectedStakeholder === stakeholder.id
                      ? 'bg-white/10 border-[#05F4B7]/30'
                      : 'bg-white/5 border-white/10 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div
                        className="w-10 h-10 rounded-lg flex items-center justify-center"
                        style={{ backgroundColor: `${statusColor(stakeholder.kycStatus)}20` }}
                      >
                        <span className="text-lg">{typeIcon(stakeholder.type)}</span>
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium text-white">{stakeholder.name}</p>
                          {stakeholder.pepStatus && (
                            <span className="px-1.5 py-0.5 bg-[#FF9500]/20 text-[#FF9500] text-[10px] rounded">PEP</span>
                          )}
                        </div>
                        <p className="text-xs text-white/40">{stakeholder.role}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      {/* Status badges */}
                      <div className="flex items-center gap-2">
                        <span
                          className="px-2 py-1 rounded text-[10px]"
                          style={{
                            backgroundColor: `${statusColor(stakeholder.kycStatus)}20`,
                            color: statusColor(stakeholder.kycStatus),
                          }}
                        >
                          KYC: {stakeholder.kycStatus}
                        </span>
                        <span
                          className="px-2 py-1 rounded text-[10px]"
                          style={{
                            backgroundColor: `${statusColor(stakeholder.bankStatus)}20`,
                            color: statusColor(stakeholder.bankStatus),
                          }}
                        >
                          Bank: {stakeholder.bankStatus}
                        </span>
                      </div>
                      {stakeholder.amount > 0 && (
                        <div className="text-right">
                          <p className="text-sm font-mono text-white">{formatAmount(stakeholder.amount)}</p>
                          <p className="text-xs text-white/40">{stakeholder.percentage}%</p>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Detail Panel */}
        <div className="col-span-4 space-y-4">
          {selectedData ? (
            <>
              {/* Selected Stakeholder Details */}
              <div className="bg-white/5 rounded-xl border border-white/10 p-4">
                <div className="flex items-center gap-3 mb-4">
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: `${statusColor(selectedData.kycStatus)}20` }}
                  >
                    <span className="text-2xl">{typeIcon(selectedData.type)}</span>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white">{selectedData.name}</p>
                    <p className="text-xs text-white/40">{selectedData.role}</p>
                  </div>
                </div>

                {/* Status Grid */}
                <div className="grid grid-cols-2 gap-2 mb-4">
                  <div className="p-2 bg-white/5 rounded-lg">
                    <p className="text-[10px] text-white/40">KYC Status</p>
                    <p className="text-xs font-medium" style={{ color: statusColor(selectedData.kycStatus) }}>
                      {selectedData.kycStatus.toUpperCase()}
                    </p>
                  </div>
                  <div className="p-2 bg-white/5 rounded-lg">
                    <p className="text-[10px] text-white/40">Bank Status</p>
                    <p className="text-xs font-medium" style={{ color: statusColor(selectedData.bankStatus) }}>
                      {selectedData.bankStatus.toUpperCase()}
                    </p>
                  </div>
                  <div className="p-2 bg-white/5 rounded-lg">
                    <p className="text-[10px] text-white/40">Compliance</p>
                    <p className="text-xs font-medium" style={{ color: statusColor(selectedData.complianceStatus) }}>
                      {selectedData.complianceStatus.toUpperCase()}
                    </p>
                  </div>
                  <div className="p-2 bg-white/5 rounded-lg">
                    <p className="text-[10px] text-white/40">Sanctions</p>
                    <p className="text-xs font-medium" style={{ color: statusColor(selectedData.sanctionsCheck) }}>
                      {selectedData.sanctionsCheck.toUpperCase()}
                    </p>
                  </div>
                </div>

                {/* Documents */}
                <div className="mb-4">
                  <p className="text-xs text-white/40 mb-2">Documents</p>
                  <div className="space-y-1">
                    {Object.entries(selectedData.documents).map(([doc, status]) => (
                      <div key={doc} className="flex items-center justify-between py-1">
                        <span className="text-xs text-white/60">{doc.replace(/_/g, ' ')}</span>
                        <span className={`text-xs ${status ? 'text-[#05F4B7]' : 'text-[#FF3B30]'}`}>
                          {status ? '✓' : '✗'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Amount */}
                {selectedData.amount > 0 && (
                  <div className="pt-3 border-t border-white/10">
                    <p className="text-xs text-white/40">Distribution Amount</p>
                    <p className="text-xl font-mono text-white mt-1">{formatAmount(selectedData.amount)}</p>
                    <p className="text-xs text-white/40">{selectedData.percentage}% of total</p>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="bg-white/5 rounded-xl border border-white/10 p-4">
                <p className="text-xs text-white/40 uppercase tracking-wider mb-3">Actions</p>
                <div className="space-y-2">
                  <button className="w-full px-3 py-2 bg-[#05F4B7]/10 border border-[#05F4B7]/20 rounded-lg text-xs text-[#05F4B7] hover:bg-[#05F4B7]/20 transition-colors">
                    View Full Profile
                  </button>
                  <button className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-xs text-white/60 hover:bg-white/10 transition-colors">
                    Request Documents
                  </button>
                  <button className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-xs text-white/60 hover:bg-white/10 transition-colors">
                    Run Compliance Check
                  </button>
                </div>
              </div>
            </>
          ) : (
            /* Legend when nothing selected */
            <div className="bg-white/5 rounded-xl border border-white/10 p-4">
              <p className="text-xs text-white/40 uppercase tracking-wider mb-3">Legend</p>
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-white/60 mb-2">Stakeholder Types</p>
                  {[
                    { type: 'investor', label: 'Investor' },
                    { type: 'founder', label: 'Founder' },
                    { type: 'individual', label: 'Individual' },
                    { type: 'entity', label: 'Entity' },
                    { type: 'advisor', label: 'Advisor' },
                  ].map(item => (
                    <div key={item.type} className="flex items-center gap-2 py-1">
                      <span className="text-sm">{typeIcon(item.type)}</span>
                      <span className="text-xs text-white/60">{item.label}</span>
                    </div>
                  ))}
                </div>
                <div className="pt-3 border-t border-white/10">
                  <p className="text-xs text-white/60 mb-2">KYC Status</p>
                  {[
                    { status: 'verified', label: 'Verified' },
                    { status: 'in_review', label: 'In Review' },
                    { status: 'pending', label: 'Pending' },
                    { status: 'failed', label: 'Failed' },
                  ].map(item => (
                    <div key={item.status} className="flex items-center gap-2 py-1">
                      <div
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: statusColor(item.status) }}
                      />
                      <span className="text-xs text-white/60">{item.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StakeholdersGlass;
