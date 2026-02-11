/**
 * Enterprise Command Center
 * Production-ready deal closing interface with all enterprise features
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, Users, FileText, CreditCard, Scale, Shield,
  CheckCircle, XCircle, AlertTriangle, Clock, Lock, Unlock,
  Download, Upload, Send, Eye, EyeOff, RefreshCw, Play,
  ChevronRight, ChevronDown, MoreHorizontal, Search, Filter,
  Building2, Briefcase, TrendingUp, BarChart3, Activity,
  FileCheck, FileLock, FileWarning, Zap, Target, Archive
} from 'lucide-react';
import { 
  generateScaleTestData, 
  generateDemoData,
  type ScaleTestResult,
  type Stakeholder,
  type FundsFlowItem,
  type SecurityClass
} from '@/lib/scaleTestSeed';
import { VirtualStakeholderTable } from '@/components/scale/VirtualStakeholderTable';

// Format currency
const formatCurrency = (cents: number): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(cents / 100);
};

// Format number
const formatNumber = (num: number): string => {
  return new Intl.NumberFormat('en-US').format(num);
};

// Traffic light component
const TrafficLight: React.FC<{ status: 'green' | 'yellow' | 'red' }> = ({ status }) => {
  const colors = {
    green: 'bg-green-500 shadow-green-500/50',
    yellow: 'bg-yellow-500 shadow-yellow-500/50',
    red: 'bg-red-500 shadow-red-500/50',
  };
  
  return (
    <div className="flex items-center gap-1.5 p-2 bg-slate-900 rounded-lg">
      <div className={`w-4 h-4 rounded-full ${status === 'red' ? colors.red : 'bg-slate-700'} ${status === 'red' ? 'shadow-lg' : ''}`} />
      <div className={`w-4 h-4 rounded-full ${status === 'yellow' ? colors.yellow : 'bg-slate-700'} ${status === 'yellow' ? 'shadow-lg' : ''}`} />
      <div className={`w-4 h-4 rounded-full ${status === 'green' ? colors.green : 'bg-slate-700'} ${status === 'green' ? 'shadow-lg' : ''}`} />
    </div>
  );
};

// Status badge
const StatusBadge: React.FC<{ status: string; variant?: 'success' | 'warning' | 'error' | 'info' }> = ({ status, variant = 'info' }) => {
  const variants = {
    success: 'bg-green-500/20 text-green-400 border-green-500/30',
    warning: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
    error: 'bg-red-500/20 text-red-400 border-red-500/30',
    info: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  };
  
  return (
    <span className={`px-2 py-1 text-xs font-medium rounded border ${variants[variant]}`}>
      {status}
    </span>
  );
};

// Metric card
const MetricCard: React.FC<{
  label: string;
  value: string | number;
  subValue?: string;
  icon: React.ReactNode;
  trend?: 'up' | 'down' | 'neutral';
  onClick?: () => void;
}> = ({ label, value, subValue, icon, trend, onClick }) => (
  <motion.div
    whileHover={{ scale: 1.02 }}
    onClick={onClick}
    className={`p-4 bg-slate-800/50 rounded-xl border border-slate-700 ${onClick ? 'cursor-pointer hover:border-slate-600' : ''}`}
  >
    <div className="flex items-center justify-between mb-2">
      <span className="text-slate-400 text-sm">{label}</span>
      <span className="text-slate-500">{icon}</span>
    </div>
    <div className="text-2xl font-bold text-white">{value}</div>
    {subValue && (
      <div className={`text-sm mt-1 ${
        trend === 'up' ? 'text-green-400' : trend === 'down' ? 'text-red-400' : 'text-slate-400'
      }`}>
        {subValue}
      </div>
    )}
  </motion.div>
);

// Balance scale visualization
const BalanceScale: React.FC<{ sources: number; uses: number }> = ({ sources, uses }) => {
  const variance = sources - uses;
  const isBalanced = Math.abs(variance) <= 100; // $1 tolerance
  const tilt = Math.min(Math.max((variance / Math.max(sources, uses)) * 30, -30), 30);
  
  return (
    <div className="p-6 bg-slate-800/50 rounded-xl border border-slate-700">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-white">Funds Flow Balance</h3>
        {isBalanced ? (
          <StatusBadge status="Balanced" variant="success" />
        ) : (
          <StatusBadge status={`Variance: ${formatCurrency(Math.abs(variance))}`} variant="warning" />
        )}
      </div>
      
      {/* Visual scale */}
      <div className="relative h-32 flex items-center justify-center mb-4">
        <motion.div
          animate={{ rotate: tilt }}
          transition={{ type: 'spring', stiffness: 100 }}
          className="relative w-full max-w-md"
        >
          {/* Balance beam */}
          <div className="absolute top-1/2 left-0 right-0 h-1 bg-slate-600 rounded-full" />
          
          {/* Fulcrum */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-8 bg-slate-500 rounded-sm" />
          
          {/* Sources (left) */}
          <div className="absolute left-0 top-1/2 -translate-y-full">
            <div className="w-24 h-16 bg-green-500/20 border border-green-500/50 rounded-lg flex flex-col items-center justify-center">
              <span className="text-xs text-green-400">Sources</span>
              <span className="text-sm font-bold text-white">{formatCurrency(sources)}</span>
            </div>
          </div>
          
          {/* Uses (right) */}
          <div className="absolute right-0 top-1/2 -translate-y-full">
            <div className="w-24 h-16 bg-red-500/20 border border-red-500/50 rounded-lg flex flex-col items-center justify-center">
              <span className="text-xs text-red-400">Uses</span>
              <span className="text-sm font-bold text-white">{formatCurrency(uses)}</span>
            </div>
          </div>
        </motion.div>
      </div>
      
      {/* Progress bars */}
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <span className="text-sm text-slate-400 w-16">Sources</span>
          <div className="flex-1 h-3 bg-slate-700 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-green-600 to-green-400"
              style={{ width: `${(sources / Math.max(sources, uses)) * 100}%` }}
            />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-slate-400 w-16">Uses</span>
          <div className="flex-1 h-3 bg-slate-700 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-red-600 to-red-400"
              style={{ width: `${(uses / Math.max(sources, uses)) * 100}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

// Blocker item
const BlockerItem: React.FC<{
  type: string;
  description: string;
  stakeholder?: string;
  amount?: number;
  severity: 'critical' | 'warning';
  onResolve?: () => void;
}> = ({ type, description, stakeholder, amount, severity, onResolve }) => (
  <div className={`p-4 rounded-lg border ${
    severity === 'critical' 
      ? 'bg-red-500/10 border-red-500/30' 
      : 'bg-amber-500/10 border-amber-500/30'
  }`}>
    <div className="flex items-start justify-between">
      <div className="flex items-start gap-3">
        <AlertTriangle className={`w-5 h-5 mt-0.5 ${
          severity === 'critical' ? 'text-red-400' : 'text-amber-400'
        }`} />
        <div>
          <div className="font-medium text-white">{type}</div>
          <div className="text-sm text-slate-400 mt-1">{description}</div>
          {stakeholder && (
            <div className="text-sm text-slate-500 mt-1">Stakeholder: {stakeholder}</div>
          )}
          {amount && (
            <div className="text-sm font-medium text-white mt-1">
              {formatCurrency(amount)} blocked
            </div>
          )}
        </div>
      </div>
      <button
        onClick={onResolve}
        className="px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-white text-sm rounded-lg"
      >
        Resolve
      </button>
    </div>
  </div>
);

// Tab navigation
type TabId = 'overview' | 'stakeholders' | 'funds-flow' | 'verification' | 'payments' | 'reconciliation' | 'audit';

const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
  { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
  { id: 'stakeholders', label: 'Stakeholders', icon: <Users className="w-4 h-4" /> },
  { id: 'funds-flow', label: 'Funds Flow', icon: <Scale className="w-4 h-4" /> },
  { id: 'verification', label: 'Verification', icon: <Shield className="w-4 h-4" /> },
  { id: 'payments', label: 'Payments', icon: <CreditCard className="w-4 h-4" /> },
  { id: 'reconciliation', label: 'Reconciliation', icon: <FileCheck className="w-4 h-4" /> },
  { id: 'audit', label: 'Audit Pack', icon: <Archive className="w-4 h-4" /> },
];

export const EnterpriseCommandCenter: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [dealData, setDealData] = useState<ScaleTestResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedStakeholder, setSelectedStakeholder] = useState<Stakeholder | null>(null);
  const [fundsFlowVersion, setFundsFlowVersion] = useState<{ number: number; status: string; label: string }>({
    number: 3,
    status: 'approved',
    label: 'v3: Final - Counsel Approved'
  });
  
  // Load demo data on mount
  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 500));
      const data = generateDemoData();
      setDealData(data);
      setIsLoading(false);
    };
    loadData();
  }, []);
  
  // Calculate deal readiness
  const dealReadiness = useMemo(() => {
    if (!dealData) return null;
    
    const { summary } = dealData;
    const verificationRate = summary.verifiedCount / summary.totalStakeholders;
    const hasBlockers = summary.missingTaxCount > 0 || summary.missingWireCount > 0 || summary.alertCount > 0;
    
    let status: 'green' | 'yellow' | 'red' = 'green';
    if (verificationRate < 0.5 || !summary.isBalanced) status = 'red';
    else if (verificationRate < 0.9 || hasBlockers) status = 'yellow';
    
    return {
      status,
      verificationRate,
      hasBlockers,
      blockerCount: summary.missingTaxCount + summary.missingWireCount + summary.alertCount,
    };
  }, [dealData]);
  
  // Generate blockers list
  const blockers = useMemo(() => {
    if (!dealData) return [];
    
    const result: Array<{
      type: string;
      description: string;
      stakeholder?: string;
      amount?: number;
      severity: 'critical' | 'warning';
    }> = [];
    
    // Missing tax forms
    const missingTax = dealData.stakeholders.filter(s => s.taxFormStatus === 'missing');
    if (missingTax.length > 0) {
      result.push({
        type: 'TAX FORMS MISSING',
        description: `${missingTax.length} stakeholders have not submitted tax forms`,
        amount: missingTax.reduce((sum, s) => sum + s.payoutCents, 0),
        severity: 'critical',
      });
    }
    
    // Missing wires
    const missingWire = dealData.stakeholders.filter(s => s.wireStatus === 'missing');
    if (missingWire.length > 0) {
      result.push({
        type: 'WIRE INSTRUCTIONS MISSING',
        description: `${missingWire.length} stakeholders have not provided wire instructions`,
        amount: missingWire.reduce((sum, s) => sum + s.payoutCents, 0),
        severity: 'critical',
      });
    }
    
    // Wire alerts
    const alerts = dealData.stakeholders.filter(s => s.hasWireAlert);
    alerts.forEach(s => {
      result.push({
        type: s.alertType?.toUpperCase().replace(/_/g, ' ') || 'WIRE ALERT',
        description: `Wire instruction requires review`,
        stakeholder: s.legalName,
        amount: s.payoutCents,
        severity: s.alertType === 'post_verification_change' ? 'critical' : 'warning',
      });
    });
    
    return result;
  }, [dealData]);
  
  if (isLoading || !dealData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="w-8 h-8 text-blue-400 animate-spin mx-auto mb-4" />
          <p className="text-slate-400">Loading deal data...</p>
        </div>
      </div>
    );
  }
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Header */}
      <header className="bg-slate-900/80 backdrop-blur-sm border-b border-slate-700 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div>
                <h1 className="text-xl font-bold text-white">{dealData.dealName}</h1>
                <div className="flex items-center gap-3 mt-1 text-sm text-slate-400">
                  <span>{formatCurrency(dealData.summary.totalSourcesCents)}</span>
                  <span>•</span>
                  <span>Close: Jan 15, 2025</span>
                </div>
              </div>
              <TrafficLight status={dealReadiness?.status || 'red'} />
            </div>
            
            <div className="flex items-center gap-3">
              <button className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg flex items-center gap-2">
                <RefreshCw className="w-4 h-4" />
                Refresh
              </button>
              <button className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg flex items-center gap-2">
                <Play className="w-4 h-4" />
                Execute Closing
              </button>
            </div>
          </div>
          
          {/* Tab navigation */}
          <div className="flex items-center gap-1 mt-4 -mb-px">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-t-lg flex items-center gap-2 text-sm font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'bg-slate-800 text-white border-t border-x border-slate-700'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </header>
      
      {/* Main content */}
      <main className="max-w-7xl mx-auto px-6 py-6">
        <AnimatePresence mode="wait">
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <motion.div
              key="overview"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              {/* Key metrics */}
              <div className="grid grid-cols-5 gap-4">
                <MetricCard
                  label="Stakeholders"
                  value={`${dealData.summary.verifiedCount}/${dealData.summary.totalStakeholders}`}
                  subValue={`${Math.round((dealData.summary.verifiedCount / dealData.summary.totalStakeholders) * 100)}% verified`}
                  icon={<Users className="w-5 h-5" />}
                  trend={dealData.summary.verifiedCount === dealData.summary.totalStakeholders ? 'up' : 'neutral'}
                  onClick={() => setActiveTab('stakeholders')}
                />
                <MetricCard
                  label="Funds Flow"
                  value={dealData.summary.isBalanced ? 'Balanced' : 'Imbalanced'}
                  subValue={formatCurrency(dealData.summary.totalSourcesCents)}
                  icon={<Scale className="w-5 h-5" />}
                  trend={dealData.summary.isBalanced ? 'up' : 'down'}
                  onClick={() => setActiveTab('funds-flow')}
                />
                <MetricCard
                  label="Blockers"
                  value={blockers.length}
                  subValue={blockers.filter(b => b.severity === 'critical').length + ' critical'}
                  icon={<AlertTriangle className="w-5 h-5" />}
                  trend={blockers.length === 0 ? 'up' : 'down'}
                />
                <MetricCard
                  label="Wire Alerts"
                  value={dealData.summary.alertCount}
                  subValue="Require review"
                  icon={<Shield className="w-5 h-5" />}
                  trend={dealData.summary.alertCount === 0 ? 'up' : 'down'}
                  onClick={() => setActiveTab('verification')}
                />
                <MetricCard
                  label="Total Payout"
                  value={formatCurrency(dealData.summary.totalPayoutCents)}
                  subValue={`${dealData.summary.totalStakeholders} recipients`}
                  icon={<CreditCard className="w-5 h-5" />}
                  onClick={() => setActiveTab('payments')}
                />
              </div>
              
              {/* Balance scale and blockers */}
              <div className="grid grid-cols-2 gap-6">
                <BalanceScale 
                  sources={dealData.summary.totalSourcesCents} 
                  uses={dealData.summary.totalUsesCents} 
                />
                
                <div className="bg-slate-800/50 rounded-xl border border-slate-700 p-6">
                  <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-amber-400" />
                    Active Blockers ({blockers.length})
                  </h3>
                  <div className="space-y-3 max-h-64 overflow-y-auto">
                    {blockers.length === 0 ? (
                      <div className="text-center py-8 text-slate-400">
                        <CheckCircle className="w-12 h-12 mx-auto mb-2 text-green-400" />
                        <p>No blockers - ready to close!</p>
                      </div>
                    ) : (
                      blockers.map((blocker, i) => (
                        <BlockerItem key={i} {...blocker} />
                      ))
                    )}
                  </div>
                </div>
              </div>
              
              {/* Waterfall summary */}
              <div className="bg-slate-800/50 rounded-xl border border-slate-700 p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-white">Waterfall Summary</h3>
                  <button className="text-blue-400 hover:text-blue-300 text-sm flex items-center gap-1">
                    View Full Waterfall <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-5 gap-4">
                  {dealData.securityClasses.map((sc, i) => {
                    const holders = dealData.stakeholders.filter(s => s.securityClassId === sc.id);
                    const totalPayout = holders.reduce((sum, h) => sum + h.payoutCents, 0);
                    return (
                      <div key={sc.id} className="p-4 bg-slate-900/50 rounded-lg">
                        <div className="text-sm text-slate-400 mb-1">{sc.name}</div>
                        <div className="text-xl font-bold text-white">{formatCurrency(totalPayout)}</div>
                        <div className="text-xs text-slate-500 mt-1">{holders.length} holders</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}
          
          {/* Stakeholders Tab */}
          {activeTab === 'stakeholders' && (
            <motion.div
              key="stakeholders"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <VirtualStakeholderTable
                stakeholders={dealData.stakeholders}
                onSelectStakeholder={setSelectedStakeholder}
                onBulkAction={(action, ids) => {
                  console.log(`Bulk action: ${action} on ${ids.length} stakeholders`);
                }}
              />
            </motion.div>
          )}
          
          {/* Funds Flow Tab */}
          {activeTab === 'funds-flow' && (
            <motion.div
              key="funds-flow"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              {/* Version selector */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <select
                    value={fundsFlowVersion.number}
                    onChange={(e) => setFundsFlowVersion({
                      number: parseInt(e.target.value),
                      status: e.target.value === '3' ? 'approved' : 'draft',
                      label: e.target.value === '3' ? 'v3: Final - Counsel Approved' : `v${e.target.value}: Draft`
                    })}
                    className="px-4 py-2 bg-slate-800 border border-slate-600 rounded-lg text-white"
                  >
                    <option value="3">v3: Final - Counsel Approved</option>
                    <option value="2">v2: Updated per SPA Amendment</option>
                    <option value="1">v1: Initial Draft</option>
                  </select>
                  {fundsFlowVersion.status === 'approved' && (
                    <div className="flex items-center gap-2 px-3 py-1.5 bg-green-500/20 border border-green-500/30 rounded-lg">
                      <Lock className="w-4 h-4 text-green-400" />
                      <span className="text-green-400 text-sm font-medium">Approved & Locked</span>
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg flex items-center gap-2">
                    <Upload className="w-4 h-4" />
                    Import Excel
                  </button>
                  <button className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg flex items-center gap-2">
                    <Download className="w-4 h-4" />
                    Export
                  </button>
                  {fundsFlowVersion.status !== 'approved' && (
                    <button className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg">
                      Request Approval
                    </button>
                  )}
                </div>
              </div>
              
              {/* Balance scale */}
              <BalanceScale 
                sources={dealData.summary.totalSourcesCents} 
                uses={dealData.summary.totalUsesCents} 
              />
              
              {/* Line items */}
              <div className="bg-slate-800/50 rounded-xl border border-slate-700 overflow-hidden">
                <div className="p-4 border-b border-slate-700">
                  <h3 className="text-lg font-semibold text-white">Line Items</h3>
                </div>
                <div className="divide-y divide-slate-700">
                  {dealData.fundsFlowItems.map((item, i) => (
                    <div key={item.id} className="p-4 flex items-center justify-between hover:bg-slate-700/30">
                      <div className="flex items-center gap-4">
                        <span className="text-slate-500 text-sm w-8">{item.lineNumber}</span>
                        <div className={`px-2 py-0.5 rounded text-xs font-medium ${
                          item.category === 'source' 
                            ? 'bg-green-500/20 text-green-400' 
                            : 'bg-red-500/20 text-red-400'
                        }`}>
                          {item.category.toUpperCase()}
                        </div>
                        <div>
                          <div className="text-white font-medium">{item.label}</div>
                          <div className="text-sm text-slate-400">{item.itemType.replace(/_/g, ' ')}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <StatusBadge 
                          status={item.confirmationStatus} 
                          variant={item.confirmationStatus === 'confirmed' ? 'success' : 'warning'} 
                        />
                        <span className={`text-lg font-bold ${
                          item.category === 'source' ? 'text-green-400' : 'text-red-400'
                        }`}>
                          {formatCurrency(item.amountCents)}
                        </span>
                        <button className="p-2 hover:bg-slate-600 rounded-lg text-slate-400 hover:text-white">
                          <Eye className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
          
          {/* Verification Tab */}
          {activeTab === 'verification' && (
            <motion.div
              key="verification"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              {/* Stats */}
              <div className="grid grid-cols-4 gap-4">
                <MetricCard
                  label="Pending Review"
                  value={dealData.stakeholders.filter(s => s.wireStatus === 'pending_review' || s.taxFormStatus === 'submitted').length}
                  icon={<Clock className="w-5 h-5" />}
                />
                <MetricCard
                  label="Wire Alerts"
                  value={dealData.summary.alertCount}
                  icon={<AlertTriangle className="w-5 h-5" />}
                />
                <MetricCard
                  label="Verified"
                  value={dealData.summary.verifiedCount}
                  icon={<CheckCircle className="w-5 h-5" />}
                />
                <MetricCard
                  label="Rejected"
                  value={dealData.stakeholders.filter(s => s.taxFormStatus === 'rejected').length}
                  icon={<XCircle className="w-5 h-5" />}
                />
              </div>
              
              {/* Alerts queue */}
              <div className="bg-slate-800/50 rounded-xl border border-slate-700 p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Wire Change Alerts</h3>
                <div className="space-y-3">
                  {dealData.stakeholders.filter(s => s.hasWireAlert).map(s => (
                    <div key={s.id} className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-lg">
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-3">
                          <AlertTriangle className="w-5 h-5 text-amber-400 mt-0.5" />
                          <div>
                            <div className="font-medium text-white">{s.legalName}</div>
                            <div className="text-sm text-slate-400 mt-1">
                              {s.alertType === 'bank_changed' && 'Bank changed after initial verification'}
                              {s.alertType === 'holder_name_mismatch' && 'Account holder name differs from legal name'}
                              {s.alertType === 'post_verification_change' && 'Wire instructions changed after verification'}
                            </div>
                            <div className="text-sm font-medium text-white mt-2">
                              {formatCurrency(s.payoutCents)} at risk
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button className="px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-white text-sm rounded-lg">
                            Acknowledge
                          </button>
                          <button className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white text-sm rounded-lg">
                            Resolve
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                  {dealData.stakeholders.filter(s => s.hasWireAlert).length === 0 && (
                    <div className="text-center py-8 text-slate-400">
                      <CheckCircle className="w-12 h-12 mx-auto mb-2 text-green-400" />
                      <p>No wire alerts</p>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
          
          {/* Payments Tab */}
          {activeTab === 'payments' && (
            <motion.div
              key="payments"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold text-white">Payment Batch</h2>
                <div className="flex items-center gap-2">
                  <button className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg flex items-center gap-2">
                    <Download className="w-4 h-4" />
                    Export CSV
                  </button>
                  <button className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg flex items-center gap-2">
                    <Play className="w-4 h-4" />
                    Create Batch
                  </button>
                </div>
              </div>
              
              {/* Batch summary */}
              <div className="grid grid-cols-4 gap-4">
                <MetricCard
                  label="Total Amount"
                  value={formatCurrency(dealData.summary.totalPayoutCents)}
                  icon={<CreditCard className="w-5 h-5" />}
                />
                <MetricCard
                  label="Payments"
                  value={dealData.summary.totalStakeholders}
                  icon={<Users className="w-5 h-5" />}
                />
                <MetricCard
                  label="Ready"
                  value={dealData.summary.verifiedCount}
                  icon={<CheckCircle className="w-5 h-5" />}
                />
                <MetricCard
                  label="Blocked"
                  value={dealData.summary.totalStakeholders - dealData.summary.verifiedCount}
                  icon={<XCircle className="w-5 h-5" />}
                />
              </div>
              
              {/* Maker/Checker workflow */}
              <div className="bg-slate-800/50 rounded-xl border border-slate-700 p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Approval Workflow</h3>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-8">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-green-500 flex items-center justify-center">
                        <CheckCircle className="w-4 h-4 text-white" />
                      </div>
                      <div>
                        <div className="text-sm font-medium text-white">Created</div>
                        <div className="text-xs text-slate-400">by John Smith</div>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-slate-500" />
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center animate-pulse">
                        <Clock className="w-4 h-4 text-white" />
                      </div>
                      <div>
                        <div className="text-sm font-medium text-white">Pending Approval</div>
                        <div className="text-xs text-slate-400">Requires different user</div>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-slate-500" />
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center">
                        <Lock className="w-4 h-4 text-slate-400" />
                      </div>
                      <div>
                        <div className="text-sm font-medium text-slate-400">Release</div>
                        <div className="text-xs text-slate-500">Requires different user</div>
                      </div>
                    </div>
                  </div>
                  <button className="px-4 py-2 bg-green-600 hover:bg-green-500 text-white rounded-lg">
                    Approve Batch
                  </button>
                </div>
              </div>
            </motion.div>
          )}
          
          {/* Reconciliation Tab */}
          {activeTab === 'reconciliation' && (
            <motion.div
              key="reconciliation"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold text-white">Reconciliation Inbox</h2>
                <button className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg flex items-center gap-2">
                  <Upload className="w-4 h-4" />
                  Import Bank Statement
                </button>
              </div>
              
              <div className="grid grid-cols-4 gap-4">
                <MetricCard label="Pending" value="0" icon={<Clock className="w-5 h-5" />} />
                <MetricCard label="Matched" value="0" icon={<CheckCircle className="w-5 h-5" />} />
                <MetricCard label="Exceptions" value="0" icon={<AlertTriangle className="w-5 h-5" />} />
                <MetricCard label="Match Rate" value="0%" icon={<TrendingUp className="w-5 h-5" />} />
              </div>
              
              <div className="bg-slate-800/50 rounded-xl border border-slate-700 p-12 text-center">
                <FileCheck className="w-16 h-16 text-slate-600 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">No Bank Transactions</h3>
                <p className="text-slate-400 mb-6">
                  Import a bank statement CSV to begin reconciliation
                </p>
                <button className="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-medium">
                  Import Bank Statement
                </button>
              </div>
            </motion.div>
          )}
          
          {/* Audit Pack Tab */}
          {activeTab === 'audit' && (
            <motion.div
              key="audit"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold text-white">Audit Pack Generator</h2>
                <button className="px-4 py-2 bg-green-600 hover:bg-green-500 text-white rounded-lg flex items-center gap-2">
                  <Download className="w-4 h-4" />
                  Generate Audit Pack
                </button>
              </div>
              
              {/* Redaction options */}
              <div className="bg-slate-800/50 rounded-xl border border-slate-700 p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Redaction Level</h3>
                <div className="space-y-3">
                  <label className="flex items-center gap-3 p-3 bg-slate-900/50 rounded-lg cursor-pointer hover:bg-slate-900">
                    <input type="radio" name="redaction" value="none" className="text-blue-500" />
                    <div>
                      <div className="font-medium text-white">No Redaction</div>
                      <div className="text-sm text-slate-400">Full wire details visible (Finance only)</div>
                    </div>
                  </label>
                  <label className="flex items-center gap-3 p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg cursor-pointer">
                    <input type="radio" name="redaction" value="masked" defaultChecked className="text-blue-500" />
                    <div>
                      <div className="font-medium text-white">Wire Masked</div>
                      <div className="text-sm text-slate-400">Account numbers masked (••••1234)</div>
                    </div>
                  </label>
                  <label className="flex items-center gap-3 p-3 bg-slate-900/50 rounded-lg cursor-pointer hover:bg-slate-900">
                    <input type="radio" name="redaction" value="full" className="text-blue-500" />
                    <div>
                      <div className="font-medium text-white">Full Redaction</div>
                      <div className="text-sm text-slate-400">All sensitive data redacted</div>
                    </div>
                  </label>
                </div>
              </div>
              
              {/* Pack contents */}
              <div className="bg-slate-800/50 rounded-xl border border-slate-700 p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Pack Contents</h3>
                <div className="space-y-2">
                  {[
                    { name: '00_Manifest.txt', desc: 'Index with SHA256 hashes', size: '2.0 KB' },
                    { name: '01_Deal_Summary.pdf', desc: 'Executive overview', size: '152.3 KB' },
                    { name: '02_Funds_Flow.pdf', desc: 'Sources and Uses', size: '86.9 KB' },
                    { name: '03_Waterfall_Calculation.pdf', desc: 'Detailed calculation with lineage', size: '228.5 KB' },
                    { name: '04_Payment_Schedule.pdf', desc: 'Payment batch details', size: '173.8 KB' },
                    { name: '05_Stakeholder_Verification.pdf', desc: 'KYC, tax, wire status', size: '141.6 KB' },
                    { name: '06_Closing_Conditions.pdf', desc: 'Condition checklist', size: '65.4 KB' },
                    { name: '07_Approval_Log.pdf', desc: 'All approvals with timestamps', size: '33.2 KB' },
                    { name: '08_Audit_Trail.csv', desc: 'Complete audit log', size: '228.5 KB' },
                  ].map((file, i) => (
                    <div key={i} className="flex items-center justify-between p-3 bg-slate-900/50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <FileText className="w-5 h-5 text-slate-400" />
                        <div>
                          <div className="text-white font-medium">{file.name}</div>
                          <div className="text-sm text-slate-400">{file.desc}</div>
                        </div>
                      </div>
                      <span className="text-sm text-slate-500">{file.size}</span>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
};

export default EnterpriseCommandCenter;
