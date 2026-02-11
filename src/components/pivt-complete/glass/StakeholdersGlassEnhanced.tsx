/**
 * StakeholdersGlassEnhanced - Glass Mode Stakeholders with Entity Selection Sync
 * 
 * This component integrates with the unified PIVT store for entity selection.
 * When a stakeholder node is clicked, it updates the global selectedEntity state,
 * which syncs with Cover Mode.
 */

import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { springConfig } from '@/lib/animations';
import { usePIVTStore, useSelectedEntity } from '@/stores/pivtStore';
import { 
  Shield, 
  AlertTriangle, 
  Check, 
  Clock, 
  X,
  ExternalLink,
  Layers
} from 'lucide-react';

interface StakeholdersGlassEnhancedProps {
  selectedDeal: string;
  formatAmount: (n: number) => string;
}

export const StakeholdersGlassEnhanced: React.FC<StakeholdersGlassEnhancedProps> = ({
  selectedDeal,
  formatAmount,
}) => {
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [viewType, setViewType] = useState<'graph' | 'list'>('graph');
  
  // Use the unified store
  const { 
    stakeholders, 
    selectEntityById,
    clearSelectedEntity 
  } = usePIVTStore();
  
  const selectedEntity = useSelectedEntity();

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
      case 'blocked':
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
      case 'buyer': return '◎';
      case 'seller': return '◉';
      case 'shareholder': return '◔';
      case 'advisor': return '◇';
      case 'escrow_agent': return '◈';
      default: return '○';
    }
  };

  const filteredStakeholders = useMemo(() => {
    if (filterStatus === 'all') return stakeholders;
    return stakeholders.filter(s => s.status === filterStatus);
  }, [filterStatus, stakeholders]);

  const stats = useMemo(() => ({
    total: stakeholders.length,
    verified: stakeholders.filter(s => s.status === 'verified').length,
    pending: stakeholders.filter(s => s.status === 'pending').length,
    blocked: stakeholders.filter(s => s.status === 'blocked').length,
  }), [stakeholders]);

  // Handle node click - syncs with global store
  const handleNodeClick = (stakeholderId: string) => {
    selectEntityById(stakeholderId, 'stakeholder');
  };

  // Calculate node positions in a circular layout
  const getNodePosition = (index: number, total: number) => {
    const centerX = 350;
    const centerY = 250;
    const radius = 180;
    const angle = (index / total) * 2 * Math.PI - Math.PI / 2;
    return {
      x: centerX + radius * Math.cos(angle),
      y: centerY + radius * Math.sin(angle),
    };
  };

  return (
    <div className="h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-semibold text-white">Stakeholder Network</h2>
          <p className="text-sm text-white/40 mt-1">KYC & Compliance graph for {selectedDeal}</p>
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
            <option value="blocked">Blocked</option>
          </select>
        </div>
      </div>

      {/* Stats Bar */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total', value: stats.total, color: '#FFFFFF' },
          { label: 'Verified', value: stats.verified, color: '#05F4B7' },
          { label: 'Pending', value: stats.pending, color: '#FF9500' },
          { label: 'Blocked', value: stats.blocked, color: '#FF3B30' },
        ].map(stat => (
          <div key={stat.label} className="bg-white/5 rounded-xl border border-white/10 p-3">
            <p className="text-xs text-white/40">{stat.label}</p>
            <p className="text-2xl font-mono mt-1" style={{ color: stat.color }}>{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Graph View */}
      {viewType === 'graph' && (
        <div className="relative bg-white/5 rounded-2xl border border-white/10 p-6" style={{ height: '500px' }}>
          {/* Center Deal Node */}
          <div 
            className="absolute w-20 h-20 rounded-2xl bg-gradient-to-br from-[#007AFF] to-[#05F4B7] flex items-center justify-center shadow-lg"
            style={{ left: '50%', top: '50%', transform: 'translate(-50%, -50%)' }}
          >
            <div className="text-center">
              <Layers className="w-6 h-6 text-white mx-auto" />
              <span className="text-[10px] text-white/80 mt-1 block">DEAL</span>
            </div>
          </div>

          {/* Connection Lines */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ zIndex: 0 }}>
            {filteredStakeholders.map((stakeholder, index) => {
              const pos = getNodePosition(index, filteredStakeholders.length);
              const isSelected = selectedEntity?.id === stakeholder.id;
              return (
                <line
                  key={`line-${stakeholder.id}`}
                  x1="50%"
                  y1="50%"
                  x2={pos.x}
                  y2={pos.y}
                  stroke={isSelected ? '#05F4B7' : 'rgba(255,255,255,0.1)'}
                  strokeWidth={isSelected ? 2 : 1}
                  strokeDasharray={isSelected ? 'none' : '4 4'}
                />
              );
            })}
          </svg>

          {/* Stakeholder Nodes */}
          {filteredStakeholders.map((stakeholder, index) => {
            const pos = getNodePosition(index, filteredStakeholders.length);
            const isSelected = selectedEntity?.id === stakeholder.id;
            
            return (
              <motion.button
                key={stakeholder.id}
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ ...springConfig.standard, delay: index * 0.05 }}
                onClick={() => handleNodeClick(stakeholder.id)}
                className={`absolute w-16 h-16 rounded-xl flex flex-col items-center justify-center transition-all ${
                  isSelected 
                    ? 'bg-[#05F4B7] text-black ring-4 ring-[#05F4B7]/30 scale-110 z-10' 
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`}
                style={{ 
                  left: pos.x - 32, 
                  top: pos.y - 32,
                }}
              >
                {/* Status indicator */}
                <div 
                  className="absolute -top-1 -right-1 w-4 h-4 rounded-full border-2 border-[#0B0B0B]"
                  style={{ backgroundColor: statusColor(stakeholder.status) }}
                />
                
                <span className="text-lg">{typeIcon(stakeholder.type)}</span>
                <span className="text-[9px] mt-0.5 truncate max-w-full px-1">
                  {stakeholder.name.split(' ')[0]}
                </span>
              </motion.button>
            );
          })}

          {/* Legend */}
          <div className="absolute bottom-4 left-4 flex items-center gap-4 text-xs text-white/40">
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-[#05F4B7]" />
              <span>Verified</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-[#FF9500]" />
              <span>Pending</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-[#FF3B30]" />
              <span>Blocked</span>
            </div>
          </div>

          {/* Selection hint */}
          {selectedEntity && selectedEntity.type === 'stakeholder' && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="absolute bottom-4 right-4 px-3 py-2 bg-[#05F4B7]/10 border border-[#05F4B7]/20 rounded-lg text-[#05F4B7] text-xs"
            >
              <span className="opacity-60">Selected:</span> {selectedEntity.name}
              <span className="ml-2 opacity-60">• Press ⌘G for Cover Mode</span>
            </motion.div>
          )}
        </div>
      )}

      {/* List View */}
      {viewType === 'list' && (
        <div className="bg-white/5 rounded-2xl border border-white/10 overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/10">
                <th className="px-4 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">Stakeholder</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">Type</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">Amount</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">KYC</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">Bank</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-white/40 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredStakeholders.map((stakeholder) => {
                const isSelected = selectedEntity?.id === stakeholder.id;
                
                return (
                  <motion.tr
                    key={stakeholder.id}
                    onClick={() => handleNodeClick(stakeholder.id)}
                    className={`border-b border-white/5 cursor-pointer transition-colors ${
                      isSelected ? 'bg-[#05F4B7]/10' : 'hover:bg-white/5'
                    }`}
                    whileHover={{ backgroundColor: 'rgba(255,255,255,0.05)' }}
                  >
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                          isSelected ? 'bg-[#05F4B7] text-black' : 'bg-white/10'
                        }`}>
                          <span>{typeIcon(stakeholder.type)}</span>
                        </div>
                        <span className="text-sm text-white font-medium">{stakeholder.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span className="text-sm text-white/60 capitalize">{stakeholder.type}</span>
                    </td>
                    <td className="px-4 py-4">
                      <span className="text-sm text-white font-mono">{formatAmount(stakeholder.amount)}</span>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-1">
                        {stakeholder.kycComplete ? (
                          <Check className="w-4 h-4 text-[#05F4B7]" />
                        ) : (
                          <Clock className="w-4 h-4 text-[#FF9500]" />
                        )}
                        <span className="text-xs text-white/40">
                          {stakeholder.kycComplete ? 'Complete' : 'Pending'}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-1">
                        {stakeholder.bankConnected ? (
                          <Check className="w-4 h-4 text-[#05F4B7]" />
                        ) : (
                          <Clock className="w-4 h-4 text-[#FF9500]" />
                        )}
                        <span className="text-xs text-white/40">
                          {stakeholder.bankConnected ? 'Connected' : 'Pending'}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span 
                        className="px-2 py-1 rounded-full text-xs font-medium capitalize"
                        style={{ 
                          backgroundColor: `${statusColor(stakeholder.status)}20`,
                          color: statusColor(stakeholder.status)
                        }}
                      >
                        {stakeholder.status}
                      </span>
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default StakeholdersGlassEnhanced;
