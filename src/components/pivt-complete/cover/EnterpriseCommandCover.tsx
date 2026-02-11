import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { springConfig } from '@/lib/animations';
import { 
  Command, Search, ChevronRight, Activity, TrendingUp, 
  AlertTriangle, CheckCircle2, Clock, Users, FileText,
  DollarSign, BarChart3, Zap, Shield, Bell, Settings
} from 'lucide-react';
import { PROJECT_ATLAS, PROJECT_BEACON, PROJECT_CIPHER } from '@/stores/enhancedDemoData';

interface EnterpriseCommandCoverProps {
  selectedDeal: string;
  onSelectDeal: (dealId: string) => void;
  formatAmount: (n: number) => string;
  statusColor: (status: string) => string;
  onNavigate?: (section: string) => void;
}

const allDeals = [PROJECT_ATLAS, PROJECT_BEACON, PROJECT_CIPHER];

export const EnterpriseCommandCover: React.FC<EnterpriseCommandCoverProps> = ({
  selectedDeal,
  onSelectDeal,
  formatAmount,
  statusColor,
  onNavigate,
}) => {
  const [activeView, setActiveView] = useState<'overview' | 'alerts' | 'metrics' | 'actions'>('overview');

  // Aggregate metrics across all deals
  const totalValue = allDeals.reduce((sum, d) => sum + d.totalValue, 0);
  const totalParties = allDeals.reduce((sum, d) => sum + d.parties.length, 0);
  const totalDocuments = allDeals.reduce((sum, d) => sum + d.documents.length, 0);
  const verifiedDocs = allDeals.reduce((sum, d) => 
    sum + d.documents.filter(doc => doc.status === 'verified' || doc.status === 'executed').length, 0);
  const pendingKYC = allDeals.reduce((sum, d) => 
    sum + d.parties.filter(p => p.kycStatus === 'pending').length, 0);

  // Generate alerts from deal data
  const alerts = [
    ...allDeals.flatMap(deal => 
      deal.parties
        .filter(p => p.kycStatus === 'pending')
        .slice(0, 2)
        .map(p => ({
          id: `kyc-${deal.code}-${p.id}`,
          type: 'warning' as const,
          title: 'KYC Pending',
          description: `${p.name} requires KYC verification for ${deal.name}`,
          deal: deal.name,
          action: 'Review',
          section: 'stakeholders',
        }))
    ),
    ...allDeals.flatMap(deal =>
      deal.documents
        .filter(d => d.status === 'missing')
        .slice(0, 2)
        .map(d => ({
          id: `doc-${deal.code}-${d.id}`,
          type: 'error' as const,
          title: 'Missing Document',
          description: `${d.name} is required for ${deal.name}`,
          deal: deal.name,
          action: 'Upload',
          section: 'documents',
        }))
    ),
  ].slice(0, 6);

  // Quick actions
  const quickActions = [
    { id: 'approve', label: 'Pending Approvals', count: 4, icon: CheckCircle2, section: 'approvals' },
    { id: 'kyc', label: 'KYC Reviews', count: pendingKYC, icon: Shield, section: 'stakeholders' },
    { id: 'docs', label: 'Document Reviews', count: totalDocuments - verifiedDocs, icon: FileText, section: 'documents' },
    { id: 'payments', label: 'Payment Queue', count: 3, icon: DollarSign, section: 'payments-mgmt' },
  ];

  // Deal health scores
  const dealHealth = allDeals.map(deal => {
    const docScore = deal.documents.filter(d => d.status === 'verified' || d.status === 'executed').length / deal.documents.length;
    const kycScore = deal.parties.filter(p => p.kycStatus === 'verified').length / deal.parties.length;
    const readyScore = deal.readyPercentage / 100;
    const overall = (docScore + kycScore + readyScore) / 3;
    return {
      ...deal,
      docScore: Math.round(docScore * 100),
      kycScore: Math.round(kycScore * 100),
      readyScore: Math.round(readyScore * 100),
      overall: Math.round(overall * 100),
    };
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-black">Enterprise Command</h1>
          <p className="text-black/60 mt-1">
            {allDeals.length} active deals · {formatAmount(totalValue)} total value
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-4 py-2.5 bg-white border border-black/10 rounded-xl text-sm font-medium hover:bg-black/5 transition-colors">
            <Bell className="w-4 h-4" />
            Alerts ({alerts.length})
          </button>
          <button className="flex items-center gap-2 px-4 py-2.5 bg-black text-white rounded-xl text-sm font-medium hover:bg-black/90 transition-colors">
            <Command className="w-4 h-4" />
            Command Palette
          </button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-5 gap-4">
        <div className="bg-white rounded-xl p-4 border border-black/5">
          <p className="text-xs text-black/50 uppercase tracking-wider">Portfolio Value</p>
          <p className="text-2xl font-semibold text-black mt-1 pivt-financial-number">
            {formatAmount(totalValue)}
          </p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-black/5">
          <p className="text-xs text-black/50 uppercase tracking-wider">Active Deals</p>
          <p className="text-2xl font-semibold text-black mt-1">{allDeals.length}</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-black/5">
          <p className="text-xs text-black/50 uppercase tracking-wider">Total Parties</p>
          <p className="text-2xl font-semibold text-black mt-1">{totalParties}</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-black/5">
          <p className="text-xs text-black/50 uppercase tracking-wider">Documents</p>
          <p className="text-2xl font-semibold text-black mt-1">{verifiedDocs}/{totalDocuments}</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-black/5">
          <p className="text-xs text-black/50 uppercase tracking-wider">Pending KYC</p>
          <p className="text-2xl font-semibold text-amber-600 mt-1">{pendingKYC}</p>
        </div>
      </div>

      {/* View Tabs */}
      <div className="flex gap-1 p-1 bg-black/5 rounded-xl w-fit">
        {(['overview', 'alerts', 'metrics', 'actions'] as const).map(view => (
          <button
            key={view}
            onClick={() => setActiveView(view)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeView === view
                ? 'bg-white text-black shadow-sm'
                : 'text-black/60 hover:text-black'
            }`}
          >
            {view.charAt(0).toUpperCase() + view.slice(1)}
          </button>
        ))}
      </div>

      {/* Content */}
      <AnimatePresence mode="wait">
        {activeView === 'overview' && (
          <motion.div
            key="overview"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="grid grid-cols-3 gap-6"
          >
            {/* Deal Health */}
            <div className="col-span-2 bg-white rounded-2xl p-6 border border-black/5">
              <h3 className="text-lg font-semibold text-black mb-4">Deal Health</h3>
              <div className="space-y-4">
                {dealHealth.map((deal, idx) => (
                  <motion.div
                    key={deal.code}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    className="p-4 rounded-xl border border-black/5 hover:border-black/20 transition-colors cursor-pointer"
                    onClick={() => onSelectDeal(deal.code.toLowerCase())}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <h4 className="text-sm font-semibold text-black">{deal.name}</h4>
                        <p className="text-xs text-black/50">{deal.type} · {formatAmount(deal.totalValue)}</p>
                      </div>
                      <div className={`text-2xl font-bold ${
                        deal.overall >= 80 ? 'text-green-600' :
                        deal.overall >= 60 ? 'text-amber-600' :
                        'text-red-600'
                      }`}>
                        {deal.overall}%
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <p className="text-xs text-black/50 mb-1">Documents</p>
                        <div className="h-2 bg-black/5 rounded-full overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${deal.docScore}%` }}
                            className="h-full bg-green-500 rounded-full"
                          />
                        </div>
                        <p className="text-xs text-black/60 mt-1">{deal.docScore}%</p>
                      </div>
                      <div>
                        <p className="text-xs text-black/50 mb-1">KYC</p>
                        <div className="h-2 bg-black/5 rounded-full overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${deal.kycScore}%` }}
                            className="h-full bg-blue-500 rounded-full"
                          />
                        </div>
                        <p className="text-xs text-black/60 mt-1">{deal.kycScore}%</p>
                      </div>
                      <div>
                        <p className="text-xs text-black/50 mb-1">Ready</p>
                        <div className="h-2 bg-black/5 rounded-full overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${deal.readyScore}%` }}
                            className="h-full bg-purple-500 rounded-full"
                          />
                        </div>
                        <p className="text-xs text-black/60 mt-1">{deal.readyScore}%</p>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-white rounded-2xl p-6 border border-black/5">
              <h3 className="text-lg font-semibold text-black mb-4">Quick Actions</h3>
              <div className="space-y-3">
                {quickActions.map((action, idx) => (
                  <motion.button
                    key={action.id}
                    onClick={() => onNavigate?.(action.section)}
                    className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-black/5 transition-colors"
                    whileHover={{ x: 4 }}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-black/5 flex items-center justify-center">
                        <action.icon className="w-5 h-5 text-black/60" />
                      </div>
                      <span className="text-sm font-medium text-black">{action.label}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {action.count > 0 && (
                        <span className="px-2 py-0.5 bg-red-100 text-red-700 text-xs font-medium rounded-full">
                          {action.count}
                        </span>
                      )}
                      <ChevronRight className="w-4 h-4 text-black/30" />
                    </div>
                  </motion.button>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {activeView === 'alerts' && (
          <motion.div
            key="alerts"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-white rounded-2xl p-6 border border-black/5"
          >
            <h3 className="text-lg font-semibold text-black mb-4">Active Alerts</h3>
            <div className="space-y-3">
              {alerts.map((alert, idx) => (
                <motion.div
                  key={alert.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className={`flex items-start gap-4 p-4 rounded-xl border ${
                    alert.type === 'error' ? 'border-red-200 bg-red-50' :
                    alert.type === 'warning' ? 'border-amber-200 bg-amber-50' :
                    'border-black/5 bg-black/[0.02]'
                  }`}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    alert.type === 'error' ? 'bg-red-100' :
                    alert.type === 'warning' ? 'bg-amber-100' :
                    'bg-black/5'
                  }`}>
                    <AlertTriangle className={`w-5 h-5 ${
                      alert.type === 'error' ? 'text-red-600' :
                      alert.type === 'warning' ? 'text-amber-600' :
                      'text-black/60'
                    }`} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="text-sm font-semibold text-black">{alert.title}</p>
                      <span className="text-xs text-black/50">· {alert.deal}</span>
                    </div>
                    <p className="text-sm text-black/60">{alert.description}</p>
                  </div>
                  <button
                    onClick={() => onNavigate?.(alert.section)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                      alert.type === 'error' ? 'bg-red-600 text-white hover:bg-red-700' :
                      alert.type === 'warning' ? 'bg-amber-600 text-white hover:bg-amber-700' :
                      'bg-black text-white hover:bg-black/90'
                    } transition-colors`}
                  >
                    {alert.action}
                  </button>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {activeView === 'metrics' && (
          <motion.div
            key="metrics"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="grid grid-cols-2 gap-6"
          >
            {/* Portfolio Breakdown */}
            <div className="bg-white rounded-2xl p-6 border border-black/5">
              <h3 className="text-lg font-semibold text-black mb-4">Portfolio by Deal Type</h3>
              <div className="space-y-4">
                {['M&A', 'Credit'].map(type => {
                  const deals = allDeals.filter(d => d.type === type);
                  const value = deals.reduce((sum, d) => sum + d.totalValue, 0);
                  const percentage = (value / totalValue) * 100;
                  return (
                    <div key={type}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium text-black">{type}</span>
                        <span className="text-sm text-black/60">{formatAmount(value)}</span>
                      </div>
                      <div className="h-3 bg-black/5 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${percentage}%` }}
                          className={`h-full rounded-full ${type === 'M&A' ? 'bg-blue-500' : 'bg-purple-500'}`}
                        />
                      </div>
                      <p className="text-xs text-black/50 mt-1">{percentage.toFixed(1)}% · {deals.length} deals</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Activity Metrics */}
            <div className="bg-white rounded-2xl p-6 border border-black/5">
              <h3 className="text-lg font-semibold text-black mb-4">Activity Metrics</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-black/[0.02]">
                  <p className="text-xs text-black/50 mb-1">Documents/Day</p>
                  <p className="text-2xl font-semibold text-black">12.4</p>
                  <p className="text-xs text-green-600">+23% vs last week</p>
                </div>
                <div className="p-4 rounded-xl bg-black/[0.02]">
                  <p className="text-xs text-black/50 mb-1">Avg. KYC Time</p>
                  <p className="text-2xl font-semibold text-black">2.3d</p>
                  <p className="text-xs text-green-600">-15% vs last week</p>
                </div>
                <div className="p-4 rounded-xl bg-black/[0.02]">
                  <p className="text-xs text-black/50 mb-1">Approval Rate</p>
                  <p className="text-2xl font-semibold text-black">94%</p>
                  <p className="text-xs text-black/50">First-pass</p>
                </div>
                <div className="p-4 rounded-xl bg-black/[0.02]">
                  <p className="text-xs text-black/50 mb-1">Automation</p>
                  <p className="text-2xl font-semibold text-black">67%</p>
                  <p className="text-xs text-black/50">Tasks automated</p>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {activeView === 'actions' && (
          <motion.div
            key="actions"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="grid grid-cols-3 gap-4"
          >
            {[
              { label: 'View All Deals', icon: BarChart3, section: 'deals' },
              { label: 'Document Ingestion', icon: FileText, section: 'ingest' },
              { label: 'Cap Table', icon: Users, section: 'cap-table' },
              { label: 'Waterfall Calculator', icon: TrendingUp, section: 'waterfall-calc' },
              { label: 'Deal Ontology', icon: Activity, section: 'deal-ontology' },
              { label: 'Payments', icon: DollarSign, section: 'payments-mgmt' },
            ].map((item, idx) => (
              <motion.button
                key={item.section}
                onClick={() => onNavigate?.(item.section)}
                className="p-6 bg-white rounded-2xl border border-black/5 hover:border-black/20 transition-all text-left"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                whileHover={{ scale: 1.02 }}
              >
                <div className="w-12 h-12 rounded-xl bg-black/5 flex items-center justify-center mb-4">
                  <item.icon className="w-6 h-6 text-black/60" />
                </div>
                <p className="text-sm font-semibold text-black">{item.label}</p>
                <ChevronRight className="w-4 h-4 text-black/30 mt-2" />
              </motion.button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default EnterpriseCommandCover;
