/**
 * PIVT Cap Table Viewer
 * Interactive cap table with drill-down to every holder, share class, and holding
 * Every element is clickable with full details
 */

import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users, Building, User, Briefcase, TrendingUp, PieChart,
  ChevronRight, ChevronDown, Eye, Download, Edit, Plus,
  Filter, Search, MoreVertical, X, Check, AlertTriangle,
  DollarSign, Percent, Hash, Calendar, Mail, Phone,
  MapPin, FileText, Clock, Shield, Zap, Target,
  ArrowUpRight, ArrowDownRight, RefreshCw, Copy, ExternalLink,
  Lock, Unlock, History, GitBranch, Layers, BarChart3
} from 'lucide-react';

// Types
interface ShareClass {
  id: string;
  name: string;
  type: 'common' | 'preferred_seed' | 'preferred_a' | 'preferred_b' | 'preferred_c' | 'options' | 'warrants';
  totalShares: number;
  issuedShares: number;
  authorizedShares: number;
  pricePerShare: number;
  liquidationPreference: number;
  liquidationMultiple: number;
  participatingPreferred: boolean;
  conversionRatio: number;
  votesPerShare: number;
  seniorityRank: number;
  holders: number;
  color: string;
}

interface Shareholder {
  id: string;
  name: string;
  type: 'founder' | 'employee' | 'investor_institutional' | 'investor_angel' | 'trust' | 'entity' | 'advisor' | 'board_member';
  email?: string;
  phone?: string;
  address?: string;
  holdings: Holding[];
  totalShares: number;
  ownershipPercent: number;
  fullyDilutedPercent: number;
  estimatedValue: number;
  isFounder: boolean;
  isEmployee: boolean;
  kycStatus: 'verified' | 'pending' | 'not_started';
  taxFormStatus: 'submitted' | 'pending' | 'missing';
  wireStatus: 'verified' | 'pending' | 'missing';
}

interface Holding {
  id: string;
  shareClassId: string;
  shareClassName: string;
  shares: number;
  vestedShares: number;
  unvestedShares: number;
  exercisePrice?: number;
  grantDate?: string;
  vestingEndDate?: string;
  costBasis: number;
  currentValue: number;
}

// Demo data
const SHARE_CLASSES: ShareClass[] = [
  { id: 'sc-1', name: 'Series B Preferred', type: 'preferred_b', totalShares: 2000000, issuedShares: 1800000, authorizedShares: 2500000, pricePerShare: 15.00, liquidationPreference: 27000000, liquidationMultiple: 1, participatingPreferred: false, conversionRatio: 1, votesPerShare: 1, seniorityRank: 1, holders: 3, color: '#8b5cf6' },
  { id: 'sc-2', name: 'Series A Preferred', type: 'preferred_a', totalShares: 2500000, issuedShares: 2200000, authorizedShares: 3000000, pricePerShare: 8.00, liquidationPreference: 17600000, liquidationMultiple: 1, participatingPreferred: true, conversionRatio: 1, votesPerShare: 1, seniorityRank: 2, holders: 4, color: '#6366f1' },
  { id: 'sc-3', name: 'Common Stock', type: 'common', totalShares: 5000000, issuedShares: 4500000, authorizedShares: 10000000, pricePerShare: 12.00, liquidationPreference: 0, liquidationMultiple: 0, participatingPreferred: false, conversionRatio: 1, votesPerShare: 1, seniorityRank: 3, holders: 8, color: '#3b82f6' },
  { id: 'sc-4', name: 'Stock Options', type: 'options', totalShares: 1500000, issuedShares: 1200000, authorizedShares: 2000000, pricePerShare: 12.00, liquidationPreference: 0, liquidationMultiple: 0, participatingPreferred: false, conversionRatio: 1, votesPerShare: 0, seniorityRank: 4, holders: 12, color: '#f59e0b' },
];

const SHAREHOLDERS: Shareholder[] = [
  {
    id: 'sh-1', name: 'Sarah Chen', type: 'founder', email: 'sarah@techcorp.com', phone: '+1 (415) 555-0101',
    address: '123 Market St, San Francisco, CA 94105',
    holdings: [
      { id: 'h-1', shareClassId: 'sc-3', shareClassName: 'Common Stock', shares: 2500000, vestedShares: 2500000, unvestedShares: 0, costBasis: 2500, currentValue: 30000000 },
    ],
    totalShares: 2500000, ownershipPercent: 25.0, fullyDilutedPercent: 22.7, estimatedValue: 30000000,
    isFounder: true, isEmployee: true, kycStatus: 'verified', taxFormStatus: 'submitted', wireStatus: 'verified'
  },
  {
    id: 'sh-2', name: 'Michael Rodriguez', type: 'founder', email: 'michael@techcorp.com', phone: '+1 (415) 555-0102',
    address: '456 Mission St, San Francisco, CA 94105',
    holdings: [
      { id: 'h-2', shareClassId: 'sc-3', shareClassName: 'Common Stock', shares: 2000000, vestedShares: 2000000, unvestedShares: 0, costBasis: 2000, currentValue: 24000000 },
    ],
    totalShares: 2000000, ownershipPercent: 20.0, fullyDilutedPercent: 18.2, estimatedValue: 24000000,
    isFounder: true, isEmployee: true, kycStatus: 'verified', taxFormStatus: 'submitted', wireStatus: 'pending'
  },
  {
    id: 'sh-3', name: 'Sequoia Capital Fund XV', type: 'investor_institutional', email: 'ir@sequoia.com',
    address: '2800 Sand Hill Rd, Menlo Park, CA 94025',
    holdings: [
      { id: 'h-3', shareClassId: 'sc-1', shareClassName: 'Series B Preferred', shares: 1200000, vestedShares: 1200000, unvestedShares: 0, costBasis: 18000000, currentValue: 18000000 },
    ],
    totalShares: 1200000, ownershipPercent: 12.0, fullyDilutedPercent: 10.9, estimatedValue: 18000000,
    isFounder: false, isEmployee: false, kycStatus: 'verified', taxFormStatus: 'submitted', wireStatus: 'verified'
  },
  {
    id: 'sh-4', name: 'Andreessen Horowitz', type: 'investor_institutional', email: 'deals@a16z.com',
    address: '2865 Sand Hill Rd, Menlo Park, CA 94025',
    holdings: [
      { id: 'h-4', shareClassId: 'sc-2', shareClassName: 'Series A Preferred', shares: 1000000, vestedShares: 1000000, unvestedShares: 0, costBasis: 8000000, currentValue: 12000000 },
    ],
    totalShares: 1000000, ownershipPercent: 10.0, fullyDilutedPercent: 9.1, estimatedValue: 12000000,
    isFounder: false, isEmployee: false, kycStatus: 'verified', taxFormStatus: 'submitted', wireStatus: 'verified'
  },
  {
    id: 'sh-5', name: 'Accel Partners XII', type: 'investor_institutional', email: 'investments@accel.com',
    address: '500 University Ave, Palo Alto, CA 94301',
    holdings: [
      { id: 'h-5', shareClassId: 'sc-2', shareClassName: 'Series A Preferred', shares: 800000, vestedShares: 800000, unvestedShares: 0, costBasis: 6400000, currentValue: 9600000 },
    ],
    totalShares: 800000, ownershipPercent: 8.0, fullyDilutedPercent: 7.3, estimatedValue: 9600000,
    isFounder: false, isEmployee: false, kycStatus: 'verified', taxFormStatus: 'submitted', wireStatus: 'verified'
  },
  {
    id: 'sh-6', name: 'James Wilson', type: 'employee', email: 'james@techcorp.com',
    holdings: [
      { id: 'h-6', shareClassId: 'sc-4', shareClassName: 'Stock Options', shares: 500000, vestedShares: 375000, unvestedShares: 125000, exercisePrice: 0.50, grantDate: '2022-01-15', vestingEndDate: '2026-01-15', costBasis: 250000, currentValue: 5750000 },
    ],
    totalShares: 500000, ownershipPercent: 5.0, fullyDilutedPercent: 4.5, estimatedValue: 5750000,
    isFounder: false, isEmployee: true, kycStatus: 'verified', taxFormStatus: 'pending', wireStatus: 'missing'
  },
  {
    id: 'sh-7', name: 'Emily Davis', type: 'employee', email: 'emily@techcorp.com',
    holdings: [
      { id: 'h-7', shareClassId: 'sc-4', shareClassName: 'Stock Options', shares: 400000, vestedShares: 200000, unvestedShares: 200000, exercisePrice: 0.75, grantDate: '2022-06-01', vestingEndDate: '2026-06-01', costBasis: 300000, currentValue: 4500000 },
    ],
    totalShares: 400000, ownershipPercent: 4.0, fullyDilutedPercent: 3.6, estimatedValue: 4500000,
    isFounder: false, isEmployee: true, kycStatus: 'pending', taxFormStatus: 'missing', wireStatus: 'missing'
  },
  {
    id: 'sh-8', name: 'Greylock Partners', type: 'investor_institutional', email: 'ir@greylock.com',
    holdings: [
      { id: 'h-8', shareClassId: 'sc-1', shareClassName: 'Series B Preferred', shares: 600000, vestedShares: 600000, unvestedShares: 0, costBasis: 9000000, currentValue: 9000000 },
    ],
    totalShares: 600000, ownershipPercent: 6.0, fullyDilutedPercent: 5.5, estimatedValue: 9000000,
    isFounder: false, isEmployee: false, kycStatus: 'verified', taxFormStatus: 'submitted', wireStatus: 'verified'
  },
];

export default function CapTableViewer() {
  const [selectedShareholder, setSelectedShareholder] = useState<Shareholder | null>(null);
  const [selectedShareClass, setSelectedShareClass] = useState<ShareClass | null>(null);
  const [selectedHolding, setSelectedHolding] = useState<Holding | null>(null);
  const [showShareholderDetail, setShowShareholderDetail] = useState(false);
  const [showShareClassDetail, setShowShareClassDetail] = useState(false);
  const [showHoldingDetail, setShowHoldingDetail] = useState(false);
  const [viewMode, setViewMode] = useState<'table' | 'chart' | 'waterfall'>('table');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'shares' | 'percent' | 'name' | 'value'>('shares');
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  const toggleRowExpansion = (id: string) => {
    const newExpanded = new Set(expandedRows);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedRows(newExpanded);
  };

  const filteredShareholders = useMemo(() => {
    return SHAREHOLDERS
      .filter(s => {
        const matchesSearch = s.name.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesType = filterType === 'all' || s.type === filterType;
        return matchesSearch && matchesType;
      })
      .sort((a, b) => {
        if (sortBy === 'name') return a.name.localeCompare(b.name);
        if (sortBy === 'shares') return b.totalShares - a.totalShares;
        if (sortBy === 'percent') return b.ownershipPercent - a.ownershipPercent;
        return b.estimatedValue - a.estimatedValue;
      });
  }, [searchQuery, filterType, sortBy]);

  const totalStats = useMemo(() => ({
    totalShares: SHAREHOLDERS.reduce((sum, s) => sum + s.totalShares, 0),
    totalValue: SHAREHOLDERS.reduce((sum, s) => sum + s.estimatedValue, 0),
    totalHolders: SHAREHOLDERS.length,
    totalLiqPref: SHARE_CLASSES.reduce((sum, sc) => sum + sc.liquidationPreference, 0),
  }), []);

  const getTypeIcon = (type: string) => {
    const icons: Record<string, React.ReactNode> = {
      founder: <User className="w-4 h-4 text-purple-400" />,
      employee: <Briefcase className="w-4 h-4 text-blue-400" />,
      investor_institutional: <Building className="w-4 h-4 text-green-400" />,
      investor_angel: <Zap className="w-4 h-4 text-yellow-400" />,
      trust: <Shield className="w-4 h-4 text-orange-400" />,
      entity: <Building className="w-4 h-4 text-slate-400" />,
      advisor: <Target className="w-4 h-4 text-cyan-400" />,
      board_member: <Users className="w-4 h-4 text-pink-400" />,
    };
    return icons[type] || <User className="w-4 h-4 text-slate-400" />;
  };

  const getStatusBadge = (status: string) => {
    const badges: Record<string, string> = {
      verified: 'bg-green-500/20 text-green-400 border-green-500/30',
      submitted: 'bg-green-500/20 text-green-400 border-green-500/30',
      pending: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
      missing: 'bg-red-500/20 text-red-400 border-red-500/30',
      not_started: 'bg-zinc-500/20 text-zinc-400 border-zinc-500/30',
    };
    return badges[status] || badges.pending;
  };

  const handleShareholderClick = (shareholder: Shareholder) => {
    setSelectedShareholder(shareholder);
    setShowShareholderDetail(true);
  };

  const handleShareClassClick = (shareClass: ShareClass) => {
    setSelectedShareClass(shareClass);
    setShowShareClassDetail(true);
  };

  const handleHoldingClick = (holding: Holding, shareholder: Shareholder) => {
    setSelectedHolding(holding);
    setSelectedShareholder(shareholder);
    setShowHoldingDetail(true);
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      {/* Header */}
      <header className="border-b border-zinc-800 bg-zinc-900/50 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-[1800px] mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">Cap Table</h1>
              <p className="text-zinc-400 text-sm mt-1">TechCorp Inc. • As of December 31, 2024</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center bg-zinc-800 rounded-lg p-1">
                {(['table', 'chart', 'waterfall'] as const).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => setViewMode(mode)}
                    className={`px-3 py-1.5 rounded-md text-sm transition-colors ${
                      viewMode === mode ? 'bg-blue-600 text-white' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {mode === 'table' && <BarChart3 className="w-4 h-4 inline mr-1" />}
                    {mode === 'chart' && <PieChart className="w-4 h-4 inline mr-1" />}
                    {mode === 'waterfall' && <Layers className="w-4 h-4 inline mr-1" />}
                    {mode.charAt(0).toUpperCase() + mode.slice(1)}
                  </button>
                ))}
              </div>
              <button className="flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors">
                <History className="w-4 h-4" />
                Version History
              </button>
              <button className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 transition-colors">
                <Plus className="w-4 h-4" />
                Add Shareholder
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-[1800px] mx-auto px-6 py-6">
        {/* Summary Cards */}
        <div className="grid grid-cols-5 gap-4 mb-6">
          <button
            onClick={() => {}}
            className="bg-zinc-900 rounded-xl border border-zinc-800 p-4 hover:border-zinc-700 transition-colors text-left"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-zinc-400 text-sm">Total Shares</span>
              <Hash className="w-4 h-4 text-blue-400" />
            </div>
            <p className="text-2xl font-bold">{totalStats.totalShares.toLocaleString()}</p>
            <p className="text-xs text-zinc-500 mt-1">Fully diluted</p>
          </button>

          <button
            onClick={() => {}}
            className="bg-zinc-900 rounded-xl border border-zinc-800 p-4 hover:border-zinc-700 transition-colors text-left"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-zinc-400 text-sm">Total Value</span>
              <DollarSign className="w-4 h-4 text-green-400" />
            </div>
            <p className="text-2xl font-bold">${(totalStats.totalValue / 1e6).toFixed(1)}M</p>
            <p className="text-xs text-zinc-500 mt-1">@ $12.00/share</p>
          </button>

          <button
            onClick={() => {}}
            className="bg-zinc-900 rounded-xl border border-zinc-800 p-4 hover:border-zinc-700 transition-colors text-left"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-zinc-400 text-sm">Shareholders</span>
              <Users className="w-4 h-4 text-purple-400" />
            </div>
            <p className="text-2xl font-bold">{totalStats.totalHolders}</p>
            <p className="text-xs text-zinc-500 mt-1">Active holders</p>
          </button>

          <button
            onClick={() => {}}
            className="bg-zinc-900 rounded-xl border border-zinc-800 p-4 hover:border-zinc-700 transition-colors text-left"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-zinc-400 text-sm">Liq. Preference</span>
              <TrendingUp className="w-4 h-4 text-orange-400" />
            </div>
            <p className="text-2xl font-bold">${(totalStats.totalLiqPref / 1e6).toFixed(1)}M</p>
            <p className="text-xs text-zinc-500 mt-1">Total preferred</p>
          </button>

          <button
            onClick={() => {}}
            className="bg-zinc-900 rounded-xl border border-zinc-800 p-4 hover:border-zinc-700 transition-colors text-left"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-zinc-400 text-sm">Share Classes</span>
              <Layers className="w-4 h-4 text-cyan-400" />
            </div>
            <p className="text-2xl font-bold">{SHARE_CLASSES.length}</p>
            <p className="text-xs text-zinc-500 mt-1">Click to view</p>
          </button>
        </div>

        {/* Share Classes */}
        <div className="bg-zinc-900 rounded-xl border border-zinc-800 mb-6 overflow-hidden">
          <div className="p-4 border-b border-zinc-800">
            <h2 className="font-semibold flex items-center gap-2">
              <Layers className="w-4 h-4 text-cyan-400" />
              Share Classes
            </h2>
          </div>
          <div className="p-4 grid grid-cols-4 gap-4">
            {SHARE_CLASSES.map((sc) => (
              <button
                key={sc.id}
                onClick={() => handleShareClassClick(sc)}
                className="p-4 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors text-left group"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: sc.color }} />
                    <span className="font-medium">{sc.name}</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-zinc-500 group-hover:text-white transition-colors" />
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <p className="text-zinc-500">Shares</p>
                    <p className="font-mono">{sc.issuedShares.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-zinc-500">Price</p>
                    <p className="font-mono">${sc.pricePerShare.toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-zinc-500">Holders</p>
                    <p className="font-mono">{sc.holders}</p>
                  </div>
                  <div>
                    <p className="text-zinc-500">Liq. Pref</p>
                    <p className="font-mono">{sc.liquidationMultiple > 0 ? `${sc.liquidationMultiple}x` : '-'}</p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Shareholders Table */}
        <div className="bg-zinc-900 rounded-xl border border-zinc-800 overflow-hidden">
          <div className="p-4 border-b border-zinc-800">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold flex items-center gap-2">
                <Users className="w-4 h-4 text-purple-400" />
                Shareholders
                <span className="text-zinc-500 font-normal">({filteredShareholders.length})</span>
              </h2>
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search shareholders..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 pr-4 py-2 bg-zinc-800 border border-zinc-700 rounded-lg text-sm focus:outline-none focus:border-blue-500 w-64"
                  />
                </div>
                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  className="px-3 py-2 bg-zinc-800 border border-zinc-700 rounded-lg text-sm focus:outline-none focus:border-blue-500"
                >
                  <option value="all">All Types</option>
                  <option value="founder">Founders</option>
                  <option value="employee">Employees</option>
                  <option value="investor_institutional">Institutional</option>
                  <option value="investor_angel">Angels</option>
                </select>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="px-3 py-2 bg-zinc-800 border border-zinc-700 rounded-lg text-sm focus:outline-none focus:border-blue-500"
                >
                  <option value="shares">Sort by Shares</option>
                  <option value="percent">Sort by %</option>
                  <option value="value">Sort by Value</option>
                  <option value="name">Sort by Name</option>
                </select>
                <button className="p-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors">
                  <Download className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-zinc-800/50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-zinc-400 uppercase tracking-wider w-8"></th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-zinc-400 uppercase tracking-wider">Shareholder</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-zinc-400 uppercase tracking-wider">Type</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-zinc-400 uppercase tracking-wider">Shares</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-zinc-400 uppercase tracking-wider">Ownership</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-zinc-400 uppercase tracking-wider">Value</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-zinc-400 uppercase tracking-wider">KYC</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-zinc-400 uppercase tracking-wider">Tax</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-zinc-400 uppercase tracking-wider">Wire</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-zinc-400 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {filteredShareholders.map((shareholder) => (
                  <React.Fragment key={shareholder.id}>
                    <tr
                      className="hover:bg-zinc-800/50 cursor-pointer transition-colors"
                      onClick={() => handleShareholderClick(shareholder)}
                    >
                      <td className="px-4 py-3">
                        <button
                          onClick={(e) => { e.stopPropagation(); toggleRowExpansion(shareholder.id); }}
                          className="p-1 rounded hover:bg-zinc-700 transition-colors"
                        >
                          {expandedRows.has(shareholder.id) ? (
                            <ChevronDown className="w-4 h-4 text-zinc-400" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-zinc-400" />
                          )}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-zinc-800">
                            {getTypeIcon(shareholder.type)}
                          </div>
                          <div>
                            <p className="font-medium">{shareholder.name}</p>
                            {shareholder.email && (
                              <p className="text-xs text-zinc-500">{shareholder.email}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-sm text-zinc-400 capitalize">
                          {shareholder.type.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono">
                        {shareholder.totalShares.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div>
                          <span className="font-mono">{shareholder.ownershipPercent.toFixed(2)}%</span>
                          <p className="text-xs text-zinc-500">{shareholder.fullyDilutedPercent.toFixed(2)}% FD</p>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-green-400">
                        ${(shareholder.estimatedValue / 1e6).toFixed(2)}M
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`px-2 py-1 rounded-full text-xs border ${getStatusBadge(shareholder.kycStatus)}`}>
                          {shareholder.kycStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`px-2 py-1 rounded-full text-xs border ${getStatusBadge(shareholder.taxFormStatus)}`}>
                          {shareholder.taxFormStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`px-2 py-1 rounded-full text-xs border ${getStatusBadge(shareholder.wireStatus)}`}>
                          {shareholder.wireStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={(e) => { e.stopPropagation(); handleShareholderClick(shareholder); }}
                            className="p-1.5 rounded hover:bg-zinc-700 transition-colors"
                            title="View Details"
                          >
                            <Eye className="w-4 h-4 text-zinc-400" />
                          </button>
                          <button
                            onClick={(e) => e.stopPropagation()}
                            className="p-1.5 rounded hover:bg-zinc-700 transition-colors"
                            title="Edit"
                          >
                            <Edit className="w-4 h-4 text-zinc-400" />
                          </button>
                          <button
                            onClick={(e) => e.stopPropagation()}
                            className="p-1.5 rounded hover:bg-zinc-700 transition-colors"
                            title="More"
                          >
                            <MoreVertical className="w-4 h-4 text-zinc-400" />
                          </button>
                        </div>
                      </td>
                    </tr>
                    {/* Expanded Holdings Row */}
                    <AnimatePresence>
                      {expandedRows.has(shareholder.id) && (
                        <motion.tr
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                        >
                          <td colSpan={10} className="bg-zinc-800/30 px-4 py-4">
                            <div className="pl-8">
                              <h4 className="text-sm font-medium text-zinc-400 mb-3">Holdings</h4>
                              <div className="grid grid-cols-3 gap-4">
                                {shareholder.holdings.map((holding) => (
                                  <button
                                    key={holding.id}
                                    onClick={() => handleHoldingClick(holding, shareholder)}
                                    className="p-4 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors text-left"
                                  >
                                    <div className="flex items-center justify-between mb-2">
                                      <span className="font-medium">{holding.shareClassName}</span>
                                      <ChevronRight className="w-4 h-4 text-zinc-500" />
                                    </div>
                                    <div className="grid grid-cols-2 gap-2 text-sm">
                                      <div>
                                        <p className="text-zinc-500">Shares</p>
                                        <p className="font-mono">{holding.shares.toLocaleString()}</p>
                                      </div>
                                      <div>
                                        <p className="text-zinc-500">Value</p>
                                        <p className="font-mono text-green-400">${(holding.currentValue / 1e6).toFixed(2)}M</p>
                                      </div>
                                      {holding.vestedShares !== holding.shares && (
                                        <>
                                          <div>
                                            <p className="text-zinc-500">Vested</p>
                                            <p className="font-mono">{holding.vestedShares.toLocaleString()}</p>
                                          </div>
                                          <div>
                                            <p className="text-zinc-500">Unvested</p>
                                            <p className="font-mono text-yellow-400">{holding.unvestedShares.toLocaleString()}</p>
                                          </div>
                                        </>
                                      )}
                                      {holding.exercisePrice && (
                                        <div>
                                          <p className="text-zinc-500">Exercise</p>
                                          <p className="font-mono">${holding.exercisePrice.toFixed(2)}</p>
                                        </div>
                                      )}
                                    </div>
                                  </button>
                                ))}
                              </div>
                            </div>
                          </td>
                        </motion.tr>
                      )}
                    </AnimatePresence>
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Shareholder Detail Modal */}
      <AnimatePresence>
        {showShareholderDetail && selectedShareholder && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowShareholderDetail(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-zinc-900 rounded-2xl border border-zinc-800 w-full max-w-3xl max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6 border-b border-zinc-800 flex items-center justify-between sticky top-0 bg-zinc-900 z-10">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-xl bg-blue-500/20">
                    {getTypeIcon(selectedShareholder.type)}
                  </div>
                  <div>
                    <h2 className="text-xl font-bold">{selectedShareholder.name}</h2>
                    <p className="text-zinc-400 capitalize">{selectedShareholder.type.replace(/_/g, ' ')}</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowShareholderDetail(false)}
                  className="p-2 rounded-lg hover:bg-zinc-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-6">
                {/* Summary Cards */}
                <div className="grid grid-cols-4 gap-4">
                  <div className="p-4 rounded-lg bg-zinc-800">
                    <p className="text-sm text-zinc-400 mb-1">Total Shares</p>
                    <p className="text-2xl font-bold">{selectedShareholder.totalShares.toLocaleString()}</p>
                  </div>
                  <div className="p-4 rounded-lg bg-zinc-800">
                    <p className="text-sm text-zinc-400 mb-1">Ownership</p>
                    <p className="text-2xl font-bold">{selectedShareholder.ownershipPercent.toFixed(2)}%</p>
                  </div>
                  <div className="p-4 rounded-lg bg-zinc-800">
                    <p className="text-sm text-zinc-400 mb-1">Fully Diluted</p>
                    <p className="text-2xl font-bold">{selectedShareholder.fullyDilutedPercent.toFixed(2)}%</p>
                  </div>
                  <div className="p-4 rounded-lg bg-zinc-800">
                    <p className="text-sm text-zinc-400 mb-1">Est. Value</p>
                    <p className="text-2xl font-bold text-green-400">${(selectedShareholder.estimatedValue / 1e6).toFixed(2)}M</p>
                  </div>
                </div>

                {/* Contact Information */}
                <div className="space-y-4">
                  <h3 className="font-semibold">Contact Information</h3>
                  <div className="grid grid-cols-2 gap-4">
                    {selectedShareholder.email && (
                      <button className="flex items-center gap-3 p-3 rounded-lg bg-zinc-800/50 hover:bg-zinc-800 transition-colors text-left">
                        <Mail className="w-5 h-5 text-blue-400" />
                        <div>
                          <p className="text-xs text-zinc-500">Email</p>
                          <p className="font-medium">{selectedShareholder.email}</p>
                        </div>
                        <ExternalLink className="w-4 h-4 text-zinc-500 ml-auto" />
                      </button>
                    )}
                    {selectedShareholder.phone && (
                      <button className="flex items-center gap-3 p-3 rounded-lg bg-zinc-800/50 hover:bg-zinc-800 transition-colors text-left">
                        <Phone className="w-5 h-5 text-green-400" />
                        <div>
                          <p className="text-xs text-zinc-500">Phone</p>
                          <p className="font-medium">{selectedShareholder.phone}</p>
                        </div>
                        <Copy className="w-4 h-4 text-zinc-500 ml-auto" />
                      </button>
                    )}
                    {selectedShareholder.address && (
                      <button className="flex items-center gap-3 p-3 rounded-lg bg-zinc-800/50 hover:bg-zinc-800 transition-colors text-left col-span-2">
                        <MapPin className="w-5 h-5 text-orange-400" />
                        <div>
                          <p className="text-xs text-zinc-500">Address</p>
                          <p className="font-medium">{selectedShareholder.address}</p>
                        </div>
                        <ExternalLink className="w-4 h-4 text-zinc-500 ml-auto" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Verification Status */}
                <div className="space-y-4">
                  <h3 className="font-semibold">Verification Status</h3>
                  <div className="grid grid-cols-3 gap-4">
                    <button className={`p-4 rounded-lg border transition-colors ${
                      selectedShareholder.kycStatus === 'verified' 
                        ? 'bg-green-500/10 border-green-500/30 hover:bg-green-500/20' 
                        : 'bg-zinc-800/50 border-zinc-700 hover:bg-zinc-800'
                    }`}>
                      <div className="flex items-center gap-2 mb-2">
                        <Shield className="w-5 h-5" />
                        <span className="font-medium">KYC</span>
                      </div>
                      <span className={`px-2 py-1 rounded-full text-xs border ${getStatusBadge(selectedShareholder.kycStatus)}`}>
                        {selectedShareholder.kycStatus}
                      </span>
                    </button>
                    <button className={`p-4 rounded-lg border transition-colors ${
                      selectedShareholder.taxFormStatus === 'submitted' 
                        ? 'bg-green-500/10 border-green-500/30 hover:bg-green-500/20' 
                        : 'bg-zinc-800/50 border-zinc-700 hover:bg-zinc-800'
                    }`}>
                      <div className="flex items-center gap-2 mb-2">
                        <FileText className="w-5 h-5" />
                        <span className="font-medium">Tax Form</span>
                      </div>
                      <span className={`px-2 py-1 rounded-full text-xs border ${getStatusBadge(selectedShareholder.taxFormStatus)}`}>
                        {selectedShareholder.taxFormStatus}
                      </span>
                    </button>
                    <button className={`p-4 rounded-lg border transition-colors ${
                      selectedShareholder.wireStatus === 'verified' 
                        ? 'bg-green-500/10 border-green-500/30 hover:bg-green-500/20' 
                        : 'bg-zinc-800/50 border-zinc-700 hover:bg-zinc-800'
                    }`}>
                      <div className="flex items-center gap-2 mb-2">
                        <DollarSign className="w-5 h-5" />
                        <span className="font-medium">Wire</span>
                      </div>
                      <span className={`px-2 py-1 rounded-full text-xs border ${getStatusBadge(selectedShareholder.wireStatus)}`}>
                        {selectedShareholder.wireStatus}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Holdings */}
                <div className="space-y-4">
                  <h3 className="font-semibold">Holdings</h3>
                  <div className="space-y-3">
                    {selectedShareholder.holdings.map((holding) => (
                      <button
                        key={holding.id}
                        onClick={() => handleHoldingClick(holding, selectedShareholder)}
                        className="w-full p-4 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors text-left"
                      >
                        <div className="flex items-center justify-between mb-3">
                          <span className="font-medium">{holding.shareClassName}</span>
                          <ChevronRight className="w-4 h-4 text-zinc-500" />
                        </div>
                        <div className="grid grid-cols-4 gap-4 text-sm">
                          <div>
                            <p className="text-zinc-500">Shares</p>
                            <p className="font-mono">{holding.shares.toLocaleString()}</p>
                          </div>
                          <div>
                            <p className="text-zinc-500">Vested</p>
                            <p className="font-mono">{holding.vestedShares.toLocaleString()}</p>
                          </div>
                          <div>
                            <p className="text-zinc-500">Cost Basis</p>
                            <p className="font-mono">${holding.costBasis.toLocaleString()}</p>
                          </div>
                          <div>
                            <p className="text-zinc-500">Current Value</p>
                            <p className="font-mono text-green-400">${(holding.currentValue / 1e6).toFixed(2)}M</p>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-3 pt-4 border-t border-zinc-800">
                  <button className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors">
                    <Edit className="w-4 h-4" />
                    Edit
                  </button>
                  <button className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors">
                    <Mail className="w-4 h-4" />
                    Send Portal Invite
                  </button>
                  <button className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 transition-colors">
                    <DollarSign className="w-4 h-4" />
                    View in Waterfall
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Share Class Detail Modal */}
      <AnimatePresence>
        {showShareClassDetail && selectedShareClass && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowShareClassDetail(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-zinc-900 rounded-2xl border border-zinc-800 w-full max-w-2xl max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6 border-b border-zinc-800 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-4 h-4 rounded-full" style={{ backgroundColor: selectedShareClass.color }} />
                  <div>
                    <h2 className="text-xl font-bold">{selectedShareClass.name}</h2>
                    <p className="text-zinc-400 capitalize">{selectedShareClass.type.replace(/_/g, ' ')}</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowShareClassDetail(false)}
                  className="p-2 rounded-lg hover:bg-zinc-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-6">
                {/* Share Stats */}
                <div className="grid grid-cols-3 gap-4">
                  <div className="p-4 rounded-lg bg-zinc-800">
                    <p className="text-sm text-zinc-400 mb-1">Issued</p>
                    <p className="text-2xl font-bold">{selectedShareClass.issuedShares.toLocaleString()}</p>
                  </div>
                  <div className="p-4 rounded-lg bg-zinc-800">
                    <p className="text-sm text-zinc-400 mb-1">Authorized</p>
                    <p className="text-2xl font-bold">{selectedShareClass.authorizedShares.toLocaleString()}</p>
                  </div>
                  <div className="p-4 rounded-lg bg-zinc-800">
                    <p className="text-sm text-zinc-400 mb-1">Holders</p>
                    <p className="text-2xl font-bold">{selectedShareClass.holders}</p>
                  </div>
                </div>

                {/* Pricing & Economics */}
                <div className="space-y-4">
                  <h3 className="font-semibold">Pricing & Economics</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <button className="flex items-center gap-3 p-3 rounded-lg bg-zinc-800/50 hover:bg-zinc-800 transition-colors text-left">
                      <DollarSign className="w-5 h-5 text-green-400" />
                      <div>
                        <p className="text-xs text-zinc-500">Price Per Share</p>
                        <p className="font-medium">${selectedShareClass.pricePerShare.toFixed(2)}</p>
                      </div>
                    </button>
                    <button className="flex items-center gap-3 p-3 rounded-lg bg-zinc-800/50 hover:bg-zinc-800 transition-colors text-left">
                      <TrendingUp className="w-5 h-5 text-orange-400" />
                      <div>
                        <p className="text-xs text-zinc-500">Liquidation Preference</p>
                        <p className="font-medium">${selectedShareClass.liquidationPreference.toLocaleString()}</p>
                      </div>
                    </button>
                    <button className="flex items-center gap-3 p-3 rounded-lg bg-zinc-800/50 hover:bg-zinc-800 transition-colors text-left">
                      <Layers className="w-5 h-5 text-purple-400" />
                      <div>
                        <p className="text-xs text-zinc-500">Liq. Multiple</p>
                        <p className="font-medium">{selectedShareClass.liquidationMultiple}x</p>
                      </div>
                    </button>
                    <button className="flex items-center gap-3 p-3 rounded-lg bg-zinc-800/50 hover:bg-zinc-800 transition-colors text-left">
                      <GitBranch className="w-5 h-5 text-cyan-400" />
                      <div>
                        <p className="text-xs text-zinc-500">Conversion Ratio</p>
                        <p className="font-medium">{selectedShareClass.conversionRatio}:1</p>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Rights */}
                <div className="space-y-4">
                  <h3 className="font-semibold">Rights & Preferences</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className={`p-3 rounded-lg border ${selectedShareClass.participatingPreferred ? 'bg-green-500/10 border-green-500/30' : 'bg-zinc-800/50 border-zinc-700'}`}>
                      <div className="flex items-center gap-2">
                        {selectedShareClass.participatingPreferred ? (
                          <Check className="w-4 h-4 text-green-400" />
                        ) : (
                          <X className="w-4 h-4 text-zinc-500" />
                        )}
                        <span>Participating Preferred</span>
                      </div>
                    </div>
                    <div className="p-3 rounded-lg bg-zinc-800/50 border border-zinc-700">
                      <div className="flex items-center gap-2">
                        <Hash className="w-4 h-4 text-blue-400" />
                        <span>{selectedShareClass.votesPerShare} vote(s) per share</span>
                      </div>
                    </div>
                    <div className="p-3 rounded-lg bg-zinc-800/50 border border-zinc-700">
                      <div className="flex items-center gap-2">
                        <Layers className="w-4 h-4 text-purple-400" />
                        <span>Seniority Rank: {selectedShareClass.seniorityRank}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Holders */}
                <div className="space-y-4">
                  <h3 className="font-semibold">Holders ({selectedShareClass.holders})</h3>
                  <div className="space-y-2">
                    {SHAREHOLDERS
                      .filter(s => s.holdings.some(h => h.shareClassName === selectedShareClass.name))
                      .map(s => (
                        <button
                          key={s.id}
                          onClick={() => { setShowShareClassDetail(false); handleShareholderClick(s); }}
                          className="w-full flex items-center justify-between p-3 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            {getTypeIcon(s.type)}
                            <span>{s.name}</span>
                          </div>
                          <div className="flex items-center gap-4">
                            <span className="font-mono">
                              {s.holdings.find(h => h.shareClassName === selectedShareClass.name)?.shares.toLocaleString()}
                            </span>
                            <ChevronRight className="w-4 h-4 text-zinc-500" />
                          </div>
                        </button>
                      ))}
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Holding Detail Modal */}
      <AnimatePresence>
        {showHoldingDetail && selectedHolding && selectedShareholder && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowHoldingDetail(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-zinc-900 rounded-2xl border border-zinc-800 w-full max-w-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6 border-b border-zinc-800 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold">{selectedHolding.shareClassName}</h2>
                  <p className="text-zinc-400">{selectedShareholder.name}</p>
                </div>
                <button
                  onClick={() => setShowHoldingDetail(false)}
                  className="p-2 rounded-lg hover:bg-zinc-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-6">
                {/* Shares */}
                <div className="grid grid-cols-3 gap-4">
                  <div className="p-4 rounded-lg bg-zinc-800">
                    <p className="text-sm text-zinc-400 mb-1">Total Shares</p>
                    <p className="text-2xl font-bold">{selectedHolding.shares.toLocaleString()}</p>
                  </div>
                  <div className="p-4 rounded-lg bg-zinc-800">
                    <p className="text-sm text-zinc-400 mb-1">Vested</p>
                    <p className="text-2xl font-bold text-green-400">{selectedHolding.vestedShares.toLocaleString()}</p>
                  </div>
                  <div className="p-4 rounded-lg bg-zinc-800">
                    <p className="text-sm text-zinc-400 mb-1">Unvested</p>
                    <p className="text-2xl font-bold text-yellow-400">{selectedHolding.unvestedShares.toLocaleString()}</p>
                  </div>
                </div>

                {/* Vesting Progress */}
                {selectedHolding.unvestedShares > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-zinc-400">Vesting Progress</span>
                      <span>{((selectedHolding.vestedShares / selectedHolding.shares) * 100).toFixed(1)}%</span>
                    </div>
                    <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-green-500 rounded-full"
                        style={{ width: `${(selectedHolding.vestedShares / selectedHolding.shares) * 100}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Details */}
                <div className="grid grid-cols-2 gap-4">
                  {selectedHolding.exercisePrice && (
                    <button className="flex items-center gap-3 p-3 rounded-lg bg-zinc-800/50 hover:bg-zinc-800 transition-colors text-left">
                      <DollarSign className="w-5 h-5 text-green-400" />
                      <div>
                        <p className="text-xs text-zinc-500">Exercise Price</p>
                        <p className="font-medium">${selectedHolding.exercisePrice.toFixed(2)}</p>
                      </div>
                    </button>
                  )}
                  {selectedHolding.grantDate && (
                    <button className="flex items-center gap-3 p-3 rounded-lg bg-zinc-800/50 hover:bg-zinc-800 transition-colors text-left">
                      <Calendar className="w-5 h-5 text-blue-400" />
                      <div>
                        <p className="text-xs text-zinc-500">Grant Date</p>
                        <p className="font-medium">{selectedHolding.grantDate}</p>
                      </div>
                    </button>
                  )}
                  <button className="flex items-center gap-3 p-3 rounded-lg bg-zinc-800/50 hover:bg-zinc-800 transition-colors text-left">
                    <DollarSign className="w-5 h-5 text-zinc-400" />
                    <div>
                      <p className="text-xs text-zinc-500">Cost Basis</p>
                      <p className="font-medium">${selectedHolding.costBasis.toLocaleString()}</p>
                    </div>
                  </button>
                  <button className="flex items-center gap-3 p-3 rounded-lg bg-zinc-800/50 hover:bg-zinc-800 transition-colors text-left">
                    <TrendingUp className="w-5 h-5 text-green-400" />
                    <div>
                      <p className="text-xs text-zinc-500">Current Value</p>
                      <p className="font-medium text-green-400">${(selectedHolding.currentValue / 1e6).toFixed(2)}M</p>
                    </div>
                  </button>
                </div>

                {/* Gain/Loss */}
                <div className="p-4 rounded-lg bg-green-500/10 border border-green-500/30">
                  <div className="flex items-center justify-between">
                    <span className="text-zinc-400">Unrealized Gain</span>
                    <div className="flex items-center gap-2">
                      <ArrowUpRight className="w-5 h-5 text-green-400" />
                      <span className="text-xl font-bold text-green-400">
                        ${((selectedHolding.currentValue - selectedHolding.costBasis) / 1e6).toFixed(2)}M
                      </span>
                      <span className="text-green-400">
                        ({(((selectedHolding.currentValue - selectedHolding.costBasis) / selectedHolding.costBasis) * 100).toFixed(0)}%)
                      </span>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-3 pt-4 border-t border-zinc-800">
                  <button className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors">
                    <Edit className="w-4 h-4" />
                    Edit
                  </button>
                  <button className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors">
                    <History className="w-4 h-4" />
                    View History
                  </button>
                  <button className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 transition-colors">
                    <FileText className="w-4 h-4" />
                    View Documents
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
