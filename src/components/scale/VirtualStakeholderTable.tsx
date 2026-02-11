/**
 * Virtual Scrolling Stakeholder Table
 * Handles 10,000+ rows without browser freeze using windowing
 */

import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  User, Building2, Briefcase, Shield, FileText,
  CheckCircle, XCircle, AlertTriangle, Clock,
  Search, Filter, Download, Send, ChevronUp, ChevronDown,
  MoreHorizontal, Eye, Mail, CreditCard
} from 'lucide-react';
import type { Stakeholder } from '@/lib/scaleTestSeed';

interface VirtualStakeholderTableProps {
  stakeholders: Stakeholder[];
  onSelectStakeholder?: (stakeholder: Stakeholder) => void;
  onBulkAction?: (action: string, stakeholderIds: string[]) => void;
  rowHeight?: number;
  visibleRows?: number;
}

// Status badge component
const StatusBadge: React.FC<{ status: string; type: 'tax' | 'wire' | 'kyc' }> = ({ status, type }) => {
  const configs: Record<string, { bg: string; text: string; icon: React.ReactNode }> = {
    verified: { bg: 'bg-green-500/20', text: 'text-green-400', icon: <CheckCircle className="w-3 h-3" /> },
    passed: { bg: 'bg-green-500/20', text: 'text-green-400', icon: <CheckCircle className="w-3 h-3" /> },
    submitted: { bg: 'bg-yellow-500/20', text: 'text-yellow-400', icon: <Clock className="w-3 h-3" /> },
    pending: { bg: 'bg-yellow-500/20', text: 'text-yellow-400', icon: <Clock className="w-3 h-3" /> },
    pending_review: { bg: 'bg-yellow-500/20', text: 'text-yellow-400', icon: <Clock className="w-3 h-3" /> },
    missing: { bg: 'bg-red-500/20', text: 'text-red-400', icon: <XCircle className="w-3 h-3" /> },
    rejected: { bg: 'bg-red-500/20', text: 'text-red-400', icon: <XCircle className="w-3 h-3" /> },
    failed: { bg: 'bg-red-500/20', text: 'text-red-400', icon: <XCircle className="w-3 h-3" /> },
    not_required: { bg: 'bg-slate-500/20', text: 'text-slate-400', icon: <Shield className="w-3 h-3" /> },
  };
  
  const config = configs[status] || configs.missing;
  
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${config.bg} ${config.text}`}>
      {config.icon}
      {status.replace(/_/g, ' ')}
    </span>
  );
};

// Entity type icon
const EntityIcon: React.FC<{ type: string }> = ({ type }) => {
  const icons: Record<string, React.ReactNode> = {
    individual: <User className="w-4 h-4 text-blue-400" />,
    corporation: <Building2 className="w-4 h-4 text-purple-400" />,
    llc: <Building2 className="w-4 h-4 text-indigo-400" />,
    trust: <Shield className="w-4 h-4 text-amber-400" />,
    fund: <Briefcase className="w-4 h-4 text-green-400" />,
  };
  return icons[type] || <User className="w-4 h-4 text-gray-400" />;
};

// Format currency
const formatCurrency = (cents: number): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(cents / 100);
};

// Format number with commas
const formatNumber = (num: number): string => {
  return new Intl.NumberFormat('en-US').format(num);
};

export const VirtualStakeholderTable: React.FC<VirtualStakeholderTableProps> = ({
  stakeholders,
  onSelectStakeholder,
  onBulkAction,
  rowHeight = 56,
  visibleRows = 15
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<keyof Stakeholder>('legalName');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [scrollTop, setScrollTop] = useState(0);
  
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Filter and sort stakeholders
  const filteredStakeholders = useMemo(() => {
    let result = [...stakeholders];
    
    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(s => 
        s.legalName.toLowerCase().includes(query) ||
        s.email.toLowerCase().includes(query)
      );
    }
    
    // Status filter
    if (filterStatus !== 'all') {
      switch (filterStatus) {
        case 'verified':
          result = result.filter(s => s.taxFormStatus === 'verified' && s.wireStatus === 'verified');
          break;
        case 'missing_tax':
          result = result.filter(s => s.taxFormStatus === 'missing' || s.taxFormStatus === 'submitted');
          break;
        case 'missing_wire':
          result = result.filter(s => s.wireStatus === 'missing' || s.wireStatus === 'pending_review');
          break;
        case 'alerts':
          result = result.filter(s => s.hasWireAlert);
          break;
      }
    }
    
    // Sort
    result.sort((a, b) => {
      const aVal = a[sortField];
      const bVal = b[sortField];
      
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return sortDirection === 'asc' 
          ? aVal.localeCompare(bVal)
          : bVal.localeCompare(aVal);
      }
      
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortDirection === 'asc' ? aVal - bVal : bVal - aVal;
      }
      
      return 0;
    });
    
    return result;
  }, [stakeholders, searchQuery, filterStatus, sortField, sortDirection]);
  
  // Virtual scrolling calculations
  const totalHeight = filteredStakeholders.length * rowHeight;
  const startIndex = Math.floor(scrollTop / rowHeight);
  const endIndex = Math.min(
    startIndex + visibleRows + 2, // Buffer rows
    filteredStakeholders.length
  );
  const visibleStakeholders = filteredStakeholders.slice(startIndex, endIndex);
  const offsetY = startIndex * rowHeight;
  
  // Handle scroll
  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  }, []);
  
  // Handle sort
  const handleSort = (field: keyof Stakeholder) => {
    if (sortField === field) {
      setSortDirection(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };
  
  // Handle selection
  const handleSelectAll = () => {
    if (selectedIds.size === filteredStakeholders.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredStakeholders.map(s => s.id)));
    }
  };
  
  const handleSelectOne = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };
  
  // Sort indicator
  const SortIndicator: React.FC<{ field: keyof Stakeholder }> = ({ field }) => {
    if (sortField !== field) return null;
    return sortDirection === 'asc' 
      ? <ChevronUp className="w-3 h-3" />
      : <ChevronDown className="w-3 h-3" />;
  };
  
  return (
    <div className="bg-slate-800/50 rounded-xl border border-slate-700 overflow-hidden">
      {/* Header with search and filters */}
      <div className="p-4 border-b border-slate-700 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 flex-1">
            {/* Search */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search stakeholders..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-900/50 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            {/* Status filter */}
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-3 py-2 bg-slate-900/50 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Status</option>
              <option value="verified">Verified</option>
              <option value="missing_tax">Missing Tax Form</option>
              <option value="missing_wire">Missing Wire</option>
              <option value="alerts">Has Alerts</option>
            </select>
          </div>
          
          {/* Stats */}
          <div className="flex items-center gap-4 text-sm">
            <span className="text-slate-400">
              Showing <span className="text-white font-medium">{formatNumber(filteredStakeholders.length)}</span> of {formatNumber(stakeholders.length)}
            </span>
          </div>
        </div>
        
        {/* Bulk actions */}
        {selectedIds.size > 0 && (
          <div className="flex items-center gap-3 p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg">
            <span className="text-blue-400 text-sm font-medium">
              {selectedIds.size} selected
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => onBulkAction?.('send_invite', Array.from(selectedIds))}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-sm rounded-lg flex items-center gap-2"
              >
                <Send className="w-3 h-3" />
                Send Invites
              </button>
              <button
                onClick={() => onBulkAction?.('export', Array.from(selectedIds))}
                className="px-3 py-1.5 bg-slate-600 hover:bg-slate-500 text-white text-sm rounded-lg flex items-center gap-2"
              >
                <Download className="w-3 h-3" />
                Export
              </button>
            </div>
          </div>
        )}
      </div>
      
      {/* Table header */}
      <div className="grid grid-cols-[40px_1fr_120px_100px_100px_100px_120px_60px] gap-2 px-4 py-3 bg-slate-900/50 border-b border-slate-700 text-xs font-medium text-slate-400 uppercase tracking-wider">
        <div className="flex items-center">
          <input
            type="checkbox"
            checked={selectedIds.size === filteredStakeholders.length && filteredStakeholders.length > 0}
            onChange={handleSelectAll}
            className="w-4 h-4 rounded border-slate-600 bg-slate-800 text-blue-500 focus:ring-blue-500"
          />
        </div>
        <button 
          onClick={() => handleSort('legalName')}
          className="flex items-center gap-1 hover:text-white text-left"
        >
          Stakeholder <SortIndicator field="legalName" />
        </button>
        <button 
          onClick={() => handleSort('payoutCents')}
          className="flex items-center gap-1 hover:text-white text-right justify-end"
        >
          Payout <SortIndicator field="payoutCents" />
        </button>
        <div>Tax Form</div>
        <div>Wire</div>
        <div>KYC</div>
        <button 
          onClick={() => handleSort('shares')}
          className="flex items-center gap-1 hover:text-white text-right justify-end"
        >
          Shares <SortIndicator field="shares" />
        </button>
        <div></div>
      </div>
      
      {/* Virtual scrolling container */}
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="overflow-auto"
        style={{ height: visibleRows * rowHeight }}
      >
        <div style={{ height: totalHeight, position: 'relative' }}>
          <div style={{ transform: `translateY(${offsetY}px)` }}>
            {visibleStakeholders.map((stakeholder, index) => (
              <div
                key={stakeholder.id}
                className={`grid grid-cols-[40px_1fr_120px_100px_100px_100px_120px_60px] gap-2 px-4 items-center border-b border-slate-700/50 hover:bg-slate-700/30 cursor-pointer transition-colors ${
                  selectedIds.has(stakeholder.id) ? 'bg-blue-500/10' : ''
                }`}
                style={{ height: rowHeight }}
                onClick={() => onSelectStakeholder?.(stakeholder)}
              >
                {/* Checkbox */}
                <div className="flex items-center" onClick={(e) => e.stopPropagation()}>
                  <input
                    type="checkbox"
                    checked={selectedIds.has(stakeholder.id)}
                    onChange={() => handleSelectOne(stakeholder.id)}
                    className="w-4 h-4 rounded border-slate-600 bg-slate-800 text-blue-500 focus:ring-blue-500"
                  />
                </div>
                
                {/* Name and email */}
                <div className="flex items-center gap-3 min-w-0">
                  <EntityIcon type={stakeholder.entityType} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-white font-medium truncate">{stakeholder.legalName}</span>
                      {stakeholder.hasWireAlert && (
                        <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0" />
                      )}
                    </div>
                    <div className="text-xs text-slate-400 truncate">{stakeholder.email}</div>
                  </div>
                </div>
                
                {/* Payout */}
                <div className="text-right text-white font-medium">
                  {formatCurrency(stakeholder.payoutCents)}
                </div>
                
                {/* Tax Form Status */}
                <div>
                  <StatusBadge status={stakeholder.taxFormStatus} type="tax" />
                </div>
                
                {/* Wire Status */}
                <div>
                  <StatusBadge status={stakeholder.wireStatus} type="wire" />
                </div>
                
                {/* KYC Status */}
                <div>
                  <StatusBadge status={stakeholder.kycStatus} type="kyc" />
                </div>
                
                {/* Shares */}
                <div className="text-right text-slate-300">
                  {formatNumber(stakeholder.shares)}
                </div>
                
                {/* Actions */}
                <div className="flex items-center justify-end" onClick={(e) => e.stopPropagation()}>
                  <button className="p-1.5 hover:bg-slate-600 rounded-lg text-slate-400 hover:text-white">
                    <MoreHorizontal className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      
      {/* Footer with totals */}
      <div className="p-4 border-t border-slate-700 bg-slate-900/50">
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-6 text-slate-400">
            <span>
              Total Payout: <span className="text-white font-medium">
                {formatCurrency(filteredStakeholders.reduce((sum, s) => sum + s.payoutCents, 0))}
              </span>
            </span>
            <span>
              Total Shares: <span className="text-white font-medium">
                {formatNumber(filteredStakeholders.reduce((sum, s) => sum + s.shares, 0))}
              </span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-green-400">
              {filteredStakeholders.filter(s => s.taxFormStatus === 'verified' && s.wireStatus === 'verified').length} verified
            </span>
            <span className="text-slate-600">|</span>
            <span className="text-amber-400">
              {filteredStakeholders.filter(s => s.hasWireAlert).length} alerts
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VirtualStakeholderTable;
