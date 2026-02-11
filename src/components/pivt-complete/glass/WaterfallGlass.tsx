/**
 * WaterfallGlass - Glass Mode Waterfall Visualization
 * Integrates with existing ontology layer to show payment flow graph
 */

import React, { useState, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { springConfig } from '@/lib/animations';

interface WaterfallTier {
  id: string;
  name: string;
  amount: number;
  percentage: number;
  status: 'complete' | 'ready' | 'pending' | 'blocked';
  recipients: WaterfallRecipient[];
}

interface WaterfallRecipient {
  id: string;
  name: string;
  type: 'investor' | 'founder' | 'employee' | 'entity' | 'escrow';
  amount: number;
  percentage: number;
  status: 'verified' | 'pending' | 'blocked';
  kycStatus: 'verified' | 'pending' | 'failed';
  bankStatus: 'connected' | 'pending' | 'failed';
}

interface WaterfallGlassProps {
  selectedDeal: string;
  formatAmount: (n: number) => string;
  onNodeClick?: (nodeId: string, nodeType: string) => void;
}

// Mock waterfall data - in production, this comes from the ontology layer
const mockWaterfallData: WaterfallTier[] = [
  {
    id: 'tier-1',
    name: 'Escrow Holdback',
    amount: 14250000,
    percentage: 10,
    status: 'complete',
    recipients: [
      { id: 'escrow-1', name: 'First National Escrow', type: 'escrow', amount: 14250000, percentage: 10, status: 'verified', kycStatus: 'verified', bankStatus: 'connected' },
    ],
  },
  {
    id: 'tier-2',
    name: 'Secured Debt',
    amount: 45000000,
    percentage: 31.6,
    status: 'ready',
    recipients: [
      { id: 'debt-1', name: 'First National Bank', type: 'entity', amount: 45000000, percentage: 31.6, status: 'verified', kycStatus: 'verified', bankStatus: 'connected' },
    ],
  },
  {
    id: 'tier-3',
    name: 'Preferred Equity',
    amount: 62000000,
    percentage: 43.5,
    status: 'ready',
    recipients: [
      { id: 'pref-1', name: 'Apex Capital Partners', type: 'investor', amount: 52000000, percentage: 36.5, status: 'verified', kycStatus: 'verified', bankStatus: 'connected' },
      { id: 'pref-2', name: 'Meridian Growth Fund', type: 'investor', amount: 10000000, percentage: 7.0, status: 'pending', kycStatus: 'pending', bankStatus: 'connected' },
    ],
  },
  {
    id: 'tier-4',
    name: 'Common Equity',
    amount: 21250000,
    percentage: 14.9,
    status: 'pending',
    recipients: [
      { id: 'common-1', name: 'Thornwood Holdings', type: 'founder', amount: 12000000, percentage: 8.4, status: 'verified', kycStatus: 'verified', bankStatus: 'connected' },
      { id: 'common-2', name: 'Acme Ventures', type: 'founder', amount: 6000000, percentage: 4.2, status: 'blocked', kycStatus: 'failed', bankStatus: 'pending' },
      { id: 'common-3', name: 'Employee Pool (42)', type: 'employee', amount: 3250000, percentage: 2.3, status: 'pending', kycStatus: 'pending', bankStatus: 'pending' },
    ],
  },
];

export const WaterfallGlass: React.FC<WaterfallGlassProps> = ({
  selectedDeal,
  formatAmount,
  onNodeClick,
}) => {
  const [selectedTier, setSelectedTier] = useState<string | null>(null);
  const [selectedRecipient, setSelectedRecipient] = useState<string | null>(null);
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);

  const totalAmount = useMemo(() => 
    mockWaterfallData.reduce((sum, tier) => sum + tier.amount, 0),
    []
  );

  const statusColor = (status: string) => {
    switch (status) {
      case 'complete':
      case 'verified':
      case 'connected':
        return '#05F4B7';
      case 'ready':
        return '#007AFF';
      case 'pending':
        return '#FF9500';
      case 'blocked':
      case 'failed':
        return '#FF3B30';
      default:
        return '#8E8E93';
    }
  };

  const handleNodeClick = useCallback((nodeId: string, nodeType: string) => {
    if (nodeType === 'tier') {
      setSelectedTier(selectedTier === nodeId ? null : nodeId);
      setSelectedRecipient(null);
    } else {
      setSelectedRecipient(selectedRecipient === nodeId ? null : nodeId);
    }
    onNodeClick?.(nodeId, nodeType);
  }, [selectedTier, selectedRecipient, onNodeClick]);

  return (
    <div className="h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-semibold text-white">Waterfall Distribution</h2>
          <p className="text-sm text-white/40 mt-1">Payment flow ontology for {selectedDeal}</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-xs text-white/40">Total Distribution</p>
            <p className="text-lg font-mono text-white">{formatAmount(totalAmount)}</p>
          </div>
        </div>
      </div>

      {/* Waterfall Visualization */}
      <div className="grid grid-cols-12 gap-6">
        {/* Flow Diagram */}
        <div className="col-span-8 bg-white/5 rounded-2xl border border-white/10 p-6">
          <div className="flex items-center gap-2 mb-6">
            <span className="text-white/40 text-xs uppercase tracking-wider">Payment Flow Graph</span>
          </div>

          {/* Source Node */}
          <div className="flex justify-center mb-8">
            <motion.div
              whileHover={{ scale: 1.02 }}
              className="px-6 py-4 bg-gradient-to-r from-[#007AFF]/20 to-[#05F4B7]/20 border border-[#007AFF]/30 rounded-xl"
            >
              <div className="text-center">
                <p className="text-xs text-white/40 mb-1">Deal Consideration</p>
                <p className="text-2xl font-mono text-white">{formatAmount(totalAmount)}</p>
                <p className="text-xs text-[#05F4B7] mt-1">Project ATLAS</p>
              </div>
            </motion.div>
          </div>

          {/* Flow Lines */}
          <div className="relative">
            {/* Vertical connector */}
            <div className="absolute left-1/2 -translate-x-1/2 w-px h-8 bg-gradient-to-b from-[#007AFF] to-white/20" />
          </div>

          {/* Tier Nodes */}
          <div className="space-y-4 mt-8">
            {mockWaterfallData.map((tier, tierIndex) => (
              <motion.div
                key={tier.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: tierIndex * 0.1, ...springConfig.standard }}
              >
                {/* Tier Header */}
                <motion.div
                  whileHover={{ scale: 1.01 }}
                  onClick={() => handleNodeClick(tier.id, 'tier')}
                  className={`p-4 rounded-xl border cursor-pointer transition-all ${
                    selectedTier === tier.id
                      ? 'bg-white/10 border-[#05F4B7]/50'
                      : 'bg-white/5 border-white/10 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      {/* Status indicator */}
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ 
                          backgroundColor: statusColor(tier.status),
                          boxShadow: `0 0 12px ${statusColor(tier.status)}40`
                        }}
                      />
                      <div>
                        <p className="text-sm font-medium text-white">{tier.name}</p>
                        <p className="text-xs text-white/40">{tier.recipients.length} recipient(s)</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-mono text-white">{formatAmount(tier.amount)}</p>
                      <p className="text-xs text-white/40">{tier.percentage.toFixed(1)}%</p>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="mt-3 h-1 bg-white/10 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${tier.percentage}%` }}
                      transition={{ delay: tierIndex * 0.1 + 0.3, duration: 0.5 }}
                      className="h-full rounded-full"
                      style={{ backgroundColor: statusColor(tier.status) }}
                    />
                  </div>
                </motion.div>

                {/* Expanded Recipients */}
                <AnimatePresence>
                  {selectedTier === tier.id && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="ml-8 mt-2 space-y-2"
                    >
                      {tier.recipients.map((recipient, recIndex) => (
                        <motion.div
                          key={recipient.id}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: recIndex * 0.05 }}
                          onClick={() => handleNodeClick(recipient.id, 'recipient')}
                          onMouseEnter={() => setHoveredNode(recipient.id)}
                          onMouseLeave={() => setHoveredNode(null)}
                          className={`p-3 rounded-lg border cursor-pointer transition-all ${
                            selectedRecipient === recipient.id
                              ? 'bg-[#05F4B7]/10 border-[#05F4B7]/30'
                              : 'bg-white/5 border-white/5 hover:border-white/10'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              {/* Type icon */}
                              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                                recipient.type === 'investor' ? 'bg-[#007AFF]/20' :
                                recipient.type === 'founder' ? 'bg-[#05F4B7]/20' :
                                recipient.type === 'employee' ? 'bg-[#FF9500]/20' :
                                recipient.type === 'escrow' ? 'bg-[#8E8E93]/20' :
                                'bg-white/10'
                              }`}>
                                <span className="text-xs">
                                  {recipient.type === 'investor' ? '◎' :
                                   recipient.type === 'founder' ? '◉' :
                                   recipient.type === 'employee' ? '◔' :
                                   recipient.type === 'escrow' ? '◈' : '◇'}
                                </span>
                              </div>
                              <div>
                                <p className="text-sm text-white">{recipient.name}</p>
                                <div className="flex items-center gap-2 mt-1">
                                  {/* KYC Status */}
                                  <span className={`text-[10px] px-1.5 py-0.5 rounded ${
                                    recipient.kycStatus === 'verified' ? 'bg-[#05F4B7]/20 text-[#05F4B7]' :
                                    recipient.kycStatus === 'pending' ? 'bg-[#FF9500]/20 text-[#FF9500]' :
                                    'bg-[#FF3B30]/20 text-[#FF3B30]'
                                  }`}>
                                    KYC: {recipient.kycStatus}
                                  </span>
                                  {/* Bank Status */}
                                  <span className={`text-[10px] px-1.5 py-0.5 rounded ${
                                    recipient.bankStatus === 'connected' ? 'bg-[#05F4B7]/20 text-[#05F4B7]' :
                                    recipient.bankStatus === 'pending' ? 'bg-[#FF9500]/20 text-[#FF9500]' :
                                    'bg-[#FF3B30]/20 text-[#FF3B30]'
                                  }`}>
                                    Bank: {recipient.bankStatus}
                                  </span>
                                </div>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-mono text-white">{formatAmount(recipient.amount)}</p>
                              <p className="text-xs text-white/40">{recipient.percentage.toFixed(1)}%</p>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Detail Panel */}
        <div className="col-span-4 space-y-4">
          {/* Legend */}
          <div className="bg-white/5 rounded-xl border border-white/10 p-4">
            <p className="text-xs text-white/40 uppercase tracking-wider mb-3">Legend</p>
            <div className="space-y-2">
              {[
                { status: 'complete', label: 'Complete / Verified' },
                { status: 'ready', label: 'Ready to Execute' },
                { status: 'pending', label: 'Pending Verification' },
                { status: 'blocked', label: 'Blocked / Failed' },
              ].map(item => (
                <div key={item.status} className="flex items-center gap-2">
                  <div
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: statusColor(item.status) }}
                  />
                  <span className="text-xs text-white/60">{item.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Stats */}
          <div className="bg-white/5 rounded-xl border border-white/10 p-4">
            <p className="text-xs text-white/40 uppercase tracking-wider mb-3">Distribution Stats</p>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-xs text-white/60">Total Tiers</span>
                <span className="text-sm font-mono text-white">{mockWaterfallData.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-xs text-white/60">Total Recipients</span>
                <span className="text-sm font-mono text-white">
                  {mockWaterfallData.reduce((sum, t) => sum + t.recipients.length, 0)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-xs text-white/60">Ready to Disburse</span>
                <span className="text-sm font-mono text-[#05F4B7]">
                  {formatAmount(mockWaterfallData
                    .filter(t => t.status === 'ready' || t.status === 'complete')
                    .reduce((sum, t) => sum + t.amount, 0))}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-xs text-white/60">Pending KYC</span>
                <span className="text-sm font-mono text-[#FF9500]">
                  {mockWaterfallData
                    .flatMap(t => t.recipients)
                    .filter(r => r.kycStatus === 'pending').length}
                </span>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-white/5 rounded-xl border border-white/10 p-4">
            <p className="text-xs text-white/40 uppercase tracking-wider mb-3">Quick Actions</p>
            <div className="space-y-2">
              <button className="w-full px-3 py-2 bg-[#05F4B7]/10 border border-[#05F4B7]/20 rounded-lg text-xs text-[#05F4B7] hover:bg-[#05F4B7]/20 transition-colors">
                View Full Ontology Graph
              </button>
              <button className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-xs text-white/60 hover:bg-white/10 transition-colors">
                Export Waterfall Report
              </button>
              <button className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-xs text-white/60 hover:bg-white/10 transition-colors">
                Run Compliance Check
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WaterfallGlass;
