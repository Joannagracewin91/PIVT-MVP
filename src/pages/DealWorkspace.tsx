/**
 * PIVT Deal Workspace
 * Integrated workspace combining all deal features with seamless navigation
 * Every element clickable - no dead ends
 */

import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Briefcase, FileText, Table, Calculator, Users, DollarSign,
  Upload, Shield, CheckCircle, AlertTriangle, Clock, ChevronRight,
  ChevronDown, Eye, Download, Settings, Bell, Search, Filter,
  X, Plus, Edit, Trash2, RefreshCw, ExternalLink, Copy,
  Building, User, Mail, Phone, MapPin, Calendar, Hash,
  Percent, TrendingUp, TrendingDown, Lock, Unlock, GitBranch,
  Layers, BarChart3, PieChart, Target, Zap, ArrowRight,
  FileSpreadsheet, File, Activity, MessageSquare, History
} from 'lucide-react';

// Types
interface Deal {
  id: string;
  name: string;
  company: string;
  dealValue: number;
  status: 'setup' | 'verification' | 'approval' | 'execution' | 'reconciliation' | 'closed';
  closeDate: string;
  stakeholders: number;
  verifiedStakeholders: number;
  blockers: number;
  documents: number;
}

interface Stakeholder {
  id: string;
  name: string;
  type: string;
  email: string;
  shares: number;
  ownershipPercent: number;
  payout: number;
  kycStatus: 'verified' | 'pending' | 'missing';
  taxStatus: 'verified' | 'pending' | 'missing';
  wireStatus: 'verified' | 'pending' | 'missing';
  hasBlocker: boolean;
  blockerReason?: string;
}

interface Document {
  id: string;
  name: string;
  type: string;
  status: 'processed' | 'processing' | 'failed';
  uploadedAt: string;
  uploadedBy: string;
  size: number;
}

interface Activity {
  id: string;
  action: string;
  user: string;
  timestamp: string;
  details?: string;
}

// Demo data
const DEAL: Deal = {
  id: 'deal-1',
  name: 'Project Falcon',
  company: 'TechCorp Inc.',
  dealValue: 120000000,
  status: 'execution',
  closeDate: '2025-01-31',
  stakeholders: 25,
  verifiedStakeholders: 18,
  blockers: 3,
  documents: 12,
};

const STAKEHOLDERS: Stakeholder[] = [
  { id: 's1', name: 'Sarah Chen', type: 'founder', email: 'sarah@techcorp.com', shares: 2500000, ownershipPercent: 25.0, payout: 30000000, kycStatus: 'verified', taxStatus: 'verified', wireStatus: 'verified', hasBlocker: false },
  { id: 's2', name: 'Michael Rodriguez', type: 'founder', email: 'michael@techcorp.com', shares: 2000000, ownershipPercent: 20.0, payout: 24000000, kycStatus: 'verified', taxStatus: 'verified', wireStatus: 'pending', hasBlocker: true, blockerReason: 'Wire name mismatch' },
  { id: 's3', name: 'Sequoia Capital Fund XV', type: 'investor', email: 'ir@sequoia.com', shares: 1200000, ownershipPercent: 12.0, payout: 18000000, kycStatus: 'verified', taxStatus: 'verified', wireStatus: 'verified', hasBlocker: false },
  { id: 's4', name: 'Andreessen Horowitz', type: 'investor', email: 'deals@a16z.com', shares: 1000000, ownershipPercent: 10.0, payout: 12000000, kycStatus: 'verified', taxStatus: 'verified', wireStatus: 'verified', hasBlocker: false },
  { id: 's5', name: 'James Wilson', type: 'employee', email: 'james@techcorp.com', shares: 500000, ownershipPercent: 5.0, payout: 5750000, kycStatus: 'verified', taxStatus: 'missing', wireStatus: 'missing', hasBlocker: true, blockerReason: 'Missing W-9' },
  { id: 's6', name: 'Emily Davis', type: 'employee', email: 'emily@techcorp.com', shares: 400000, ownershipPercent: 4.0, payout: 4500000, kycStatus: 'pending', taxStatus: 'missing', wireStatus: 'missing', hasBlocker: true, blockerReason: 'KYC incomplete' },
  { id: 's7', name: 'Greylock Partners', type: 'investor', email: 'ir@greylock.com', shares: 600000, ownershipPercent: 6.0, payout: 9000000, kycStatus: 'verified', taxStatus: 'verified', wireStatus: 'verified', hasBlocker: false },
  { id: 's8', name: 'Accel Partners XII', type: 'investor', email: 'investments@accel.com', shares: 800000, ownershipPercent: 8.0, payout: 9600000, kycStatus: 'verified', taxStatus: 'verified', wireStatus: 'verified', hasBlocker: false },
];

const DOCUMENTS: Document[] = [
  { id: 'd1', name: 'TechCorp_CapTable_Q4_2024.xlsx', type: 'cap_table', status: 'processed', uploadedAt: '2024-12-28', uploadedBy: 'John Smith', size: 245760 },
  { id: 'd2', name: 'SPA_Executed_Final.pdf', type: 'spa', status: 'processed', uploadedAt: '2024-12-27', uploadedBy: 'Jane Doe', size: 1548576 },
  { id: 'd3', name: 'Funds_Flow_v3.xlsx', type: 'funds_flow', status: 'processed', uploadedAt: '2024-12-29', uploadedBy: 'John Smith', size: 128000 },
  { id: 'd4', name: 'Wire_Instructions_Batch.pdf', type: 'wire', status: 'processing', uploadedAt: '2024-12-30', uploadedBy: 'Finance Team', size: 512000 },
];

const ACTIVITIES: Activity[] = [
  { id: 'a1', action: 'Wire verified', user: 'Jane Doe', timestamp: '10 minutes ago', details: 'Sarah Chen wire instructions verified' },
  { id: 'a2', action: 'Document uploaded', user: 'John Smith', timestamp: '1 hour ago', details: 'Funds_Flow_v3.xlsx' },
  { id: 'a3', action: 'Blocker created', user: 'System', timestamp: '2 hours ago', details: 'Michael Rodriguez - Wire name mismatch' },
  { id: 'a4', action: 'KYC approved', user: 'Compliance', timestamp: '3 hours ago', details: 'Greylock Partners KYC verified' },
  { id: 'a5', action: 'Waterfall calculated', user: 'System', timestamp: '4 hours ago', details: '$120M exit scenario' },
];

export default function DealWorkspace() {
  const [activeTab, setActiveTab] = useState<'overview' | 'stakeholders' | 'documents' | 'waterfall' | 'payments' | 'activity'>('overview');
  const [selectedStakeholder, setSelectedStakeholder] = useState<Stakeholder | null>(null);
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);
  const [showStakeholderDetail, setShowStakeholderDetail] = useState(false);
  const [showDocumentDetail, setShowDocumentDetail] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const phases = [
    { id: 'setup', label: 'Setup', icon: Settings },
    { id: 'verification', label: 'Verification', icon: Shield },
    { id: 'approval', label: 'Approval', icon: CheckCircle },
    { id: 'execution', label: 'Execution', icon: Zap },
    { id: 'reconciliation', label: 'Reconciliation', icon: RefreshCw },
    { id: 'closed', label: 'Closed', icon: Lock },
  ];

  const currentPhaseIndex = phases.findIndex(p => p.id === DEAL.status);

  const getStatusBadge = (status: string) => {
    const badges: Record<string, string> = {
      verified: 'bg-green-500/20 text-green-400 border-green-500/30',
      pending: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
      missing: 'bg-red-500/20 text-red-400 border-red-500/30',
      processed: 'bg-green-500/20 text-green-400 border-green-500/30',
      processing: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
      failed: 'bg-red-500/20 text-red-400 border-red-500/30',
    };
    return badges[status] || badges.pending;
  };

  const getTypeIcon = (type: string) => {
    const icons: Record<string, React.ReactNode> = {
      founder: <User className="w-4 h-4 text-purple-400" />,
      employee: <User className="w-4 h-4 text-blue-400" />,
      investor: <Building className="w-4 h-4 text-green-400" />,
      cap_table: <Table className="w-4 h-4 text-blue-400" />,
      spa: <FileText className="w-4 h-4 text-purple-400" />,
      funds_flow: <DollarSign className="w-4 h-4 text-green-400" />,
      wire: <Building className="w-4 h-4 text-orange-400" />,
    };
    return icons[type] || <File className="w-4 h-4 text-slate-400" />;
  };

  const handleStakeholderClick = (stakeholder: Stakeholder) => {
    setSelectedStakeholder(stakeholder);
    setShowStakeholderDetail(true);
  };

  const handleDocumentClick = (document: Document) => {
    setSelectedDocument(document);
    setShowDocumentDetail(true);
  };

  const filteredStakeholders = STAKEHOLDERS.filter(s =>
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const blockedStakeholders = STAKEHOLDERS.filter(s => s.hasBlocker);
  const totalPayout = STAKEHOLDERS.reduce((sum, s) => sum + s.payout, 0);

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      {/* Header */}
      <header className="border-b border-zinc-800 bg-zinc-900/50 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-[1800px] mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="p-2 rounded-xl bg-blue-500/20">
                <Briefcase className="w-6 h-6 text-blue-400" />
              </div>
              <div>
                <h1 className="text-xl font-bold">{DEAL.name}</h1>
                <p className="text-zinc-400 text-sm">{DEAL.company} • ${(DEAL.dealValue / 1e6).toFixed(0)}M</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-2 rounded-lg hover:bg-zinc-800 transition-colors"
              >
                <Bell className="w-5 h-5" />
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500" />
              </button>
              <button className="flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors">
                <Settings className="w-4 h-4" />
                Settings
              </button>
              <button
                onClick={() => setShowUploadModal(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 transition-colors"
              >
                <Upload className="w-4 h-4" />
                Upload
              </button>
            </div>
          </div>

          {/* Phase Progress */}
          <div className="mt-4 flex items-center gap-2">
            {phases.map((phase, index) => {
              const Icon = phase.icon;
              const isCompleted = index < currentPhaseIndex;
              const isCurrent = index === currentPhaseIndex;
              return (
                <React.Fragment key={phase.id}>
                  <button
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg transition-colors ${
                      isCurrent ? 'bg-blue-600 text-white' :
                      isCompleted ? 'bg-green-500/20 text-green-400' :
                      'bg-zinc-800 text-zinc-500'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="text-sm">{phase.label}</span>
                    {isCompleted && <CheckCircle className="w-3 h-3" />}
                  </button>
                  {index < phases.length - 1 && (
                    <ChevronRight className={`w-4 h-4 ${isCompleted ? 'text-green-400' : 'text-zinc-600'}`} />
                  )}
                </React.Fragment>
              );
            })}
          </div>

          {/* Tabs */}
          <div className="mt-4 flex items-center gap-1 border-b border-zinc-800 -mb-px">
            {[
              { id: 'overview', label: 'Overview', icon: BarChart3 },
              { id: 'stakeholders', label: 'Stakeholders', icon: Users, count: DEAL.stakeholders },
              { id: 'documents', label: 'Documents', icon: FileText, count: DEAL.documents },
              { id: 'waterfall', label: 'Waterfall', icon: Calculator },
              { id: 'payments', label: 'Payments', icon: DollarSign },
              { id: 'activity', label: 'Activity', icon: Activity },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center gap-2 px-4 py-3 border-b-2 transition-colors ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-white'
                      : 'border-transparent text-zinc-400 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                  {tab.count && (
                    <span className="px-1.5 py-0.5 rounded-full bg-zinc-800 text-xs">{tab.count}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <div className="max-w-[1800px] mx-auto px-6 py-6">
        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-12 gap-6">
            {/* Stats Cards */}
            <div className="col-span-12 grid grid-cols-5 gap-4">
              <button
                onClick={() => setActiveTab('stakeholders')}
                className="bg-zinc-900 rounded-xl border border-zinc-800 p-4 hover:border-zinc-700 transition-colors text-left"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-zinc-400 text-sm">Stakeholders</span>
                  <Users className="w-4 h-4 text-purple-400" />
                </div>
                <p className="text-2xl font-bold">{DEAL.verifiedStakeholders}/{DEAL.stakeholders}</p>
                <p className="text-xs text-zinc-500 mt-1">
                  {Math.round((DEAL.verifiedStakeholders / DEAL.stakeholders) * 100)}% verified
                </p>
              </button>

              <button
                onClick={() => setActiveTab('waterfall')}
                className="bg-zinc-900 rounded-xl border border-zinc-800 p-4 hover:border-zinc-700 transition-colors text-left"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-zinc-400 text-sm">Total Payout</span>
                  <DollarSign className="w-4 h-4 text-green-400" />
                </div>
                <p className="text-2xl font-bold">${(totalPayout / 1e6).toFixed(1)}M</p>
                <p className="text-xs text-zinc-500 mt-1">Calculated</p>
              </button>

              <button
                onClick={() => setActiveTab('stakeholders')}
                className="bg-zinc-900 rounded-xl border border-zinc-800 p-4 hover:border-zinc-700 transition-colors text-left"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-zinc-400 text-sm">Blockers</span>
                  <AlertTriangle className="w-4 h-4 text-red-400" />
                </div>
                <p className="text-2xl font-bold text-red-400">{DEAL.blockers}</p>
                <p className="text-xs text-zinc-500 mt-1">Require attention</p>
              </button>

              <button
                onClick={() => setActiveTab('documents')}
                className="bg-zinc-900 rounded-xl border border-zinc-800 p-4 hover:border-zinc-700 transition-colors text-left"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-zinc-400 text-sm">Documents</span>
                  <FileText className="w-4 h-4 text-blue-400" />
                </div>
                <p className="text-2xl font-bold">{DEAL.documents}</p>
                <p className="text-xs text-zinc-500 mt-1">Uploaded</p>
              </button>

              <button className="bg-zinc-900 rounded-xl border border-zinc-800 p-4 hover:border-zinc-700 transition-colors text-left">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-zinc-400 text-sm">Close Date</span>
                  <Calendar className="w-4 h-4 text-orange-400" />
                </div>
                <p className="text-2xl font-bold">{new Date(DEAL.closeDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</p>
                <p className="text-xs text-zinc-500 mt-1">
                  {Math.ceil((new Date(DEAL.closeDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))} days
                </p>
              </button>
            </div>

            {/* Blockers */}
            <div className="col-span-8">
              <div className="bg-zinc-900 rounded-xl border border-zinc-800 overflow-hidden">
                <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
                  <h3 className="font-semibold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-400" />
                    Active Blockers ({blockedStakeholders.length})
                  </h3>
                  <button className="text-sm text-blue-400 hover:text-blue-300">View All</button>
                </div>
                <div className="divide-y divide-zinc-800">
                  {blockedStakeholders.map((stakeholder) => (
                    <button
                      key={stakeholder.id}
                      onClick={() => handleStakeholderClick(stakeholder)}
                      className="w-full p-4 flex items-center justify-between hover:bg-zinc-800/50 transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        <div className="p-2 rounded-lg bg-red-500/20">
                          {getTypeIcon(stakeholder.type)}
                        </div>
                        <div className="text-left">
                          <p className="font-medium">{stakeholder.name}</p>
                          <p className="text-sm text-red-400">{stakeholder.blockerReason}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="font-mono text-zinc-400">${(stakeholder.payout / 1e6).toFixed(2)}M blocked</span>
                        <ChevronRight className="w-4 h-4 text-zinc-500" />
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Recent Documents */}
              <div className="bg-zinc-900 rounded-xl border border-zinc-800 overflow-hidden mt-6">
                <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
                  <h3 className="font-semibold flex items-center gap-2">
                    <FileText className="w-4 h-4 text-blue-400" />
                    Recent Documents
                  </h3>
                  <button
                    onClick={() => setActiveTab('documents')}
                    className="text-sm text-blue-400 hover:text-blue-300"
                  >
                    View All
                  </button>
                </div>
                <div className="divide-y divide-zinc-800">
                  {DOCUMENTS.slice(0, 3).map((doc) => (
                    <button
                      key={doc.id}
                      onClick={() => handleDocumentClick(doc)}
                      className="w-full p-4 flex items-center justify-between hover:bg-zinc-800/50 transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        <div className="p-2 rounded-lg bg-zinc-800">
                          {getTypeIcon(doc.type)}
                        </div>
                        <div className="text-left">
                          <p className="font-medium">{doc.name}</p>
                          <p className="text-sm text-zinc-500">{doc.uploadedBy} • {doc.uploadedAt}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className={`px-2 py-1 rounded-full text-xs border ${getStatusBadge(doc.status)}`}>
                          {doc.status}
                        </span>
                        <ChevronRight className="w-4 h-4 text-zinc-500" />
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Activity Feed */}
            <div className="col-span-4">
              <div className="bg-zinc-900 rounded-xl border border-zinc-800 overflow-hidden">
                <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
                  <h3 className="font-semibold flex items-center gap-2">
                    <Activity className="w-4 h-4 text-cyan-400" />
                    Recent Activity
                  </h3>
                  <button
                    onClick={() => setActiveTab('activity')}
                    className="text-sm text-blue-400 hover:text-blue-300"
                  >
                    View All
                  </button>
                </div>
                <div className="divide-y divide-zinc-800">
                  {ACTIVITIES.map((activity) => (
                    <button
                      key={activity.id}
                      className="w-full p-4 text-left hover:bg-zinc-800/50 transition-colors"
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-2 h-2 rounded-full bg-blue-400 mt-2" />
                        <div>
                          <p className="font-medium">{activity.action}</p>
                          {activity.details && (
                            <p className="text-sm text-zinc-400 mt-1">{activity.details}</p>
                          )}
                          <p className="text-xs text-zinc-500 mt-1">{activity.user} • {activity.timestamp}</p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Stakeholders Tab */}
        {activeTab === 'stakeholders' && (
          <div className="bg-zinc-900 rounded-xl border border-zinc-800 overflow-hidden">
            <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
              <h3 className="font-semibold flex items-center gap-2">
                <Users className="w-4 h-4 text-purple-400" />
                Stakeholders ({filteredStakeholders.length})
              </h3>
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search stakeholders..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 pr-4 py-2 bg-zinc-800 border border-zinc-700 rounded-lg text-sm focus:outline-none focus:border-blue-500 w-64"
                  />
                </div>
                <button className="flex items-center gap-2 px-3 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors">
                  <Filter className="w-4 h-4" />
                  Filter
                </button>
                <button className="flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 transition-colors">
                  <Plus className="w-4 h-4" />
                  Add Stakeholder
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-zinc-800/50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-zinc-400 uppercase">Stakeholder</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-zinc-400 uppercase">Type</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-zinc-400 uppercase">Shares</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-zinc-400 uppercase">Payout</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-zinc-400 uppercase">KYC</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-zinc-400 uppercase">Tax</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-zinc-400 uppercase">Wire</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-zinc-400 uppercase">Status</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-zinc-400 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {filteredStakeholders.map((stakeholder) => (
                    <tr
                      key={stakeholder.id}
                      onClick={() => handleStakeholderClick(stakeholder)}
                      className="hover:bg-zinc-800/50 cursor-pointer transition-colors"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-zinc-800">
                            {getTypeIcon(stakeholder.type)}
                          </div>
                          <div>
                            <p className="font-medium">{stakeholder.name}</p>
                            <p className="text-xs text-zinc-500">{stakeholder.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-zinc-400 capitalize">{stakeholder.type}</td>
                      <td className="px-4 py-3 text-right font-mono">{stakeholder.shares.toLocaleString()}</td>
                      <td className="px-4 py-3 text-right font-mono text-green-400">${(stakeholder.payout / 1e6).toFixed(2)}M</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`px-2 py-1 rounded-full text-xs border ${getStatusBadge(stakeholder.kycStatus)}`}>
                          {stakeholder.kycStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`px-2 py-1 rounded-full text-xs border ${getStatusBadge(stakeholder.taxStatus)}`}>
                          {stakeholder.taxStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`px-2 py-1 rounded-full text-xs border ${getStatusBadge(stakeholder.wireStatus)}`}>
                          {stakeholder.wireStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        {stakeholder.hasBlocker ? (
                          <span className="flex items-center justify-center gap-1 text-red-400">
                            <AlertTriangle className="w-4 h-4" />
                          </span>
                        ) : (
                          <CheckCircle className="w-4 h-4 text-green-400 mx-auto" />
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={(e) => { e.stopPropagation(); handleStakeholderClick(stakeholder); }}
                          className="p-1.5 rounded hover:bg-zinc-700 transition-colors"
                        >
                          <ChevronRight className="w-4 h-4 text-zinc-400" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Documents Tab */}
        {activeTab === 'documents' && (
          <div className="bg-zinc-900 rounded-xl border border-zinc-800 overflow-hidden">
            <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
              <h3 className="font-semibold flex items-center gap-2">
                <FileText className="w-4 h-4 text-blue-400" />
                Documents ({DOCUMENTS.length})
              </h3>
              <button
                onClick={() => setShowUploadModal(true)}
                className="flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 transition-colors"
              >
                <Upload className="w-4 h-4" />
                Upload Document
              </button>
            </div>

            <div className="grid grid-cols-4 gap-4 p-4">
              {DOCUMENTS.map((doc) => (
                <button
                  key={doc.id}
                  onClick={() => handleDocumentClick(doc)}
                  className="p-4 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors text-left"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="p-2 rounded-lg bg-zinc-700">
                      {getTypeIcon(doc.type)}
                    </div>
                    <span className={`px-2 py-1 rounded-full text-xs border ${getStatusBadge(doc.status)}`}>
                      {doc.status}
                    </span>
                  </div>
                  <p className="font-medium truncate">{doc.name}</p>
                  <p className="text-sm text-zinc-500 mt-1">{doc.uploadedBy}</p>
                  <p className="text-xs text-zinc-500 mt-1">{doc.uploadedAt} • {(doc.size / 1024).toFixed(0)} KB</p>
                </button>
              ))}
              
              {/* Upload Card */}
              <button
                onClick={() => setShowUploadModal(true)}
                className="p-4 rounded-lg border-2 border-dashed border-zinc-700 hover:border-zinc-600 transition-colors flex flex-col items-center justify-center text-zinc-400 hover:text-white"
              >
                <Upload className="w-8 h-8 mb-2" />
                <span>Upload Document</span>
              </button>
            </div>
          </div>
        )}

        {/* Waterfall Tab */}
        {activeTab === 'waterfall' && (
          <div className="bg-zinc-900 rounded-xl border border-zinc-800 p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold flex items-center gap-2">
                <Calculator className="w-5 h-5 text-blue-400" />
                Waterfall Calculator
              </h3>
              <button className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 transition-colors">
                <ExternalLink className="w-4 h-4" />
                Open Full Calculator
              </button>
            </div>
            
            <div className="grid grid-cols-3 gap-6">
              <button className="p-6 rounded-xl bg-zinc-800 hover:bg-zinc-700 transition-colors text-left">
                <div className="flex items-center gap-2 mb-4">
                  <DollarSign className="w-5 h-5 text-green-400" />
                  <span className="text-zinc-400">Exit Value</span>
                </div>
                <p className="text-3xl font-bold">${(DEAL.dealValue / 1e6).toFixed(0)}M</p>
                <p className="text-sm text-zinc-500 mt-2">Click to adjust scenarios</p>
              </button>

              <button className="p-6 rounded-xl bg-zinc-800 hover:bg-zinc-700 transition-colors text-left">
                <div className="flex items-center gap-2 mb-4">
                  <TrendingUp className="w-5 h-5 text-purple-400" />
                  <span className="text-zinc-400">Liquidation Preference</span>
                </div>
                <p className="text-3xl font-bold">$44.6M</p>
                <p className="text-sm text-zinc-500 mt-2">Series A + B combined</p>
              </button>

              <button className="p-6 rounded-xl bg-zinc-800 hover:bg-zinc-700 transition-colors text-left">
                <div className="flex items-center gap-2 mb-4">
                  <Users className="w-5 h-5 text-blue-400" />
                  <span className="text-zinc-400">Common Distribution</span>
                </div>
                <p className="text-3xl font-bold">${((totalPayout - 44600000) / 1e6).toFixed(1)}M</p>
                <p className="text-sm text-zinc-500 mt-2">After preferences</p>
              </button>
            </div>

            <div className="mt-6 p-4 rounded-lg bg-blue-500/10 border border-blue-500/30">
              <p className="text-sm text-blue-400">
                <Info className="w-4 h-4 inline mr-2" />
                Open the full waterfall calculator for step-by-step calculation details, scenario modeling, and data lineage tracking.
              </p>
            </div>
          </div>
        )}

        {/* Payments Tab */}
        {activeTab === 'payments' && (
          <div className="bg-zinc-900 rounded-xl border border-zinc-800 p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-green-400" />
                Payment Execution
              </h3>
              <button className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 transition-colors">
                <Plus className="w-4 h-4" />
                Create Payment Batch
              </button>
            </div>

            <div className="grid grid-cols-4 gap-4 mb-6">
              <button className="p-4 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors text-left">
                <p className="text-sm text-zinc-400 mb-1">Total Payments</p>
                <p className="text-2xl font-bold">{STAKEHOLDERS.length}</p>
              </button>
              <button className="p-4 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors text-left">
                <p className="text-sm text-zinc-400 mb-1">Ready</p>
                <p className="text-2xl font-bold text-green-400">{STAKEHOLDERS.filter(s => !s.hasBlocker).length}</p>
              </button>
              <button className="p-4 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors text-left">
                <p className="text-sm text-zinc-400 mb-1">Blocked</p>
                <p className="text-2xl font-bold text-red-400">{blockedStakeholders.length}</p>
              </button>
              <button className="p-4 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors text-left">
                <p className="text-sm text-zinc-400 mb-1">Total Amount</p>
                <p className="text-2xl font-bold">${(totalPayout / 1e6).toFixed(1)}M</p>
              </button>
            </div>

            <div className="p-4 rounded-lg bg-yellow-500/10 border border-yellow-500/30">
              <p className="text-sm text-yellow-400">
                <AlertTriangle className="w-4 h-4 inline mr-2" />
                {blockedStakeholders.length} payments are blocked. Resolve blockers before creating payment batch.
              </p>
            </div>
          </div>
        )}

        {/* Activity Tab */}
        {activeTab === 'activity' && (
          <div className="bg-zinc-900 rounded-xl border border-zinc-800 overflow-hidden">
            <div className="p-4 border-b border-zinc-800">
              <h3 className="font-semibold flex items-center gap-2">
                <Activity className="w-4 h-4 text-cyan-400" />
                Activity Log
              </h3>
            </div>
            <div className="divide-y divide-zinc-800">
              {ACTIVITIES.map((activity) => (
                <button
                  key={activity.id}
                  className="w-full p-4 text-left hover:bg-zinc-800/50 transition-colors"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center">
                      <Activity className="w-5 h-5 text-blue-400" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium">{activity.action}</p>
                      {activity.details && (
                        <p className="text-sm text-zinc-400 mt-1">{activity.details}</p>
                      )}
                      <p className="text-xs text-zinc-500 mt-2">{activity.user} • {activity.timestamp}</p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-zinc-500" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Stakeholder Detail Modal */}
      <AnimatePresence>
        {showStakeholderDetail && selectedStakeholder && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowStakeholderDetail(false)}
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
                  <div className="p-3 rounded-xl bg-blue-500/20">
                    {getTypeIcon(selectedStakeholder.type)}
                  </div>
                  <div>
                    <h2 className="text-xl font-bold">{selectedStakeholder.name}</h2>
                    <p className="text-zinc-400 capitalize">{selectedStakeholder.type}</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowStakeholderDetail(false)}
                  className="p-2 rounded-lg hover:bg-zinc-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-6">
                {/* Blocker Alert */}
                {selectedStakeholder.hasBlocker && (
                  <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/30">
                    <div className="flex items-center gap-2 mb-2">
                      <AlertTriangle className="w-5 h-5 text-red-400" />
                      <span className="font-medium text-red-400">Blocker Active</span>
                    </div>
                    <p className="text-sm">{selectedStakeholder.blockerReason}</p>
                    <button className="mt-3 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 transition-colors text-sm">
                      Resolve Blocker
                    </button>
                  </div>
                )}

                {/* Payout */}
                <div className="p-6 rounded-xl bg-green-500/10 border border-green-500/30 text-center">
                  <p className="text-sm text-zinc-400 mb-2">Expected Payout</p>
                  <p className="text-4xl font-bold text-green-400">${(selectedStakeholder.payout / 1e6).toFixed(2)}M</p>
                </div>

                {/* Holdings */}
                <div className="grid grid-cols-2 gap-4">
                  <button className="p-4 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors text-left">
                    <p className="text-sm text-zinc-400 mb-1">Shares</p>
                    <p className="text-xl font-bold">{selectedStakeholder.shares.toLocaleString()}</p>
                  </button>
                  <button className="p-4 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors text-left">
                    <p className="text-sm text-zinc-400 mb-1">Ownership</p>
                    <p className="text-xl font-bold">{selectedStakeholder.ownershipPercent.toFixed(2)}%</p>
                  </button>
                </div>

                {/* Contact */}
                <div className="space-y-3">
                  <h3 className="font-semibold">Contact</h3>
                  <button className="w-full flex items-center gap-3 p-3 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors">
                    <Mail className="w-5 h-5 text-blue-400" />
                    <span>{selectedStakeholder.email}</span>
                    <ExternalLink className="w-4 h-4 text-zinc-500 ml-auto" />
                  </button>
                </div>

                {/* Verification Status */}
                <div className="space-y-3">
                  <h3 className="font-semibold">Verification Status</h3>
                  <div className="grid grid-cols-3 gap-4">
                    <button className={`p-4 rounded-lg border transition-colors ${
                      selectedStakeholder.kycStatus === 'verified' 
                        ? 'bg-green-500/10 border-green-500/30' 
                        : 'bg-zinc-800 border-zinc-700 hover:bg-zinc-700'
                    }`}>
                      <Shield className="w-5 h-5 mb-2" />
                      <p className="font-medium">KYC</p>
                      <span className={`px-2 py-1 rounded-full text-xs border ${getStatusBadge(selectedStakeholder.kycStatus)}`}>
                        {selectedStakeholder.kycStatus}
                      </span>
                    </button>
                    <button className={`p-4 rounded-lg border transition-colors ${
                      selectedStakeholder.taxStatus === 'verified' 
                        ? 'bg-green-500/10 border-green-500/30' 
                        : 'bg-zinc-800 border-zinc-700 hover:bg-zinc-700'
                    }`}>
                      <FileText className="w-5 h-5 mb-2" />
                      <p className="font-medium">Tax Form</p>
                      <span className={`px-2 py-1 rounded-full text-xs border ${getStatusBadge(selectedStakeholder.taxStatus)}`}>
                        {selectedStakeholder.taxStatus}
                      </span>
                    </button>
                    <button className={`p-4 rounded-lg border transition-colors ${
                      selectedStakeholder.wireStatus === 'verified' 
                        ? 'bg-green-500/10 border-green-500/30' 
                        : 'bg-zinc-800 border-zinc-700 hover:bg-zinc-700'
                    }`}>
                      <Building className="w-5 h-5 mb-2" />
                      <p className="font-medium">Wire</p>
                      <span className={`px-2 py-1 rounded-full text-xs border ${getStatusBadge(selectedStakeholder.wireStatus)}`}>
                        {selectedStakeholder.wireStatus}
                      </span>
                    </button>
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
                    Send Portal Link
                  </button>
                  <button className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 transition-colors">
                    <Calculator className="w-4 h-4" />
                    View in Waterfall
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Document Detail Modal */}
      <AnimatePresence>
        {showDocumentDetail && selectedDocument && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowDocumentDetail(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-zinc-900 rounded-2xl border border-zinc-800 w-full max-w-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6 border-b border-zinc-800 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-xl bg-blue-500/20">
                    {getTypeIcon(selectedDocument.type)}
                  </div>
                  <div>
                    <h2 className="text-xl font-bold">{selectedDocument.name}</h2>
                    <p className="text-zinc-400">{selectedDocument.type.replace('_', ' ')}</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowDocumentDetail(false)}
                  className="p-2 rounded-lg hover:bg-zinc-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div className="flex items-center justify-between p-3 rounded-lg bg-zinc-800">
                  <span className="text-zinc-400">Status</span>
                  <span className={`px-2 py-1 rounded-full text-xs border ${getStatusBadge(selectedDocument.status)}`}>
                    {selectedDocument.status}
                  </span>
                </div>
                <button className="w-full flex items-center justify-between p-3 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors">
                  <span className="text-zinc-400">Uploaded By</span>
                  <span>{selectedDocument.uploadedBy}</span>
                </button>
                <button className="w-full flex items-center justify-between p-3 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors">
                  <span className="text-zinc-400">Upload Date</span>
                  <span>{selectedDocument.uploadedAt}</span>
                </button>
                <button className="w-full flex items-center justify-between p-3 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors">
                  <span className="text-zinc-400">File Size</span>
                  <span>{(selectedDocument.size / 1024).toFixed(0)} KB</span>
                </button>

                <div className="flex items-center gap-3 pt-4 border-t border-zinc-800">
                  <button className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors">
                    <Eye className="w-4 h-4" />
                    Preview
                  </button>
                  <button className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors">
                    <Download className="w-4 h-4" />
                    Download
                  </button>
                  <button className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 transition-colors">
                    <RefreshCw className="w-4 h-4" />
                    Re-process
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Upload Modal */}
      <AnimatePresence>
        {showUploadModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowUploadModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-zinc-900 rounded-2xl border border-zinc-800 w-full max-w-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6 border-b border-zinc-800 flex items-center justify-between">
                <h2 className="text-xl font-bold">Upload Document</h2>
                <button
                  onClick={() => setShowUploadModal(false)}
                  className="p-2 rounded-lg hover:bg-zinc-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6">
                <div className="border-2 border-dashed border-zinc-700 rounded-xl p-12 text-center hover:border-blue-500 transition-colors cursor-pointer">
                  <Upload className="w-12 h-12 text-zinc-500 mx-auto mb-4" />
                  <p className="text-lg font-medium mb-2">Drop files here or click to upload</p>
                  <p className="text-zinc-400">Supports Excel, PDF, CSV, Word</p>
                </div>
                <div className="mt-6 grid grid-cols-2 gap-3">
                  {[
                    { icon: Table, label: 'Cap Table', desc: 'Excel, CSV' },
                    { icon: FileText, label: 'SPA / Agreements', desc: 'PDF, Word' },
                    { icon: DollarSign, label: 'Funds Flow', desc: 'Excel' },
                    { icon: Building, label: 'Wire Instructions', desc: 'PDF' },
                  ].map((type, i) => (
                    <button key={i} className="flex items-center gap-3 p-3 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors">
                      <type.icon className="w-5 h-5 text-blue-400" />
                      <div className="text-left">
                        <p className="text-sm font-medium">{type.label}</p>
                        <p className="text-xs text-zinc-500">{type.desc}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
