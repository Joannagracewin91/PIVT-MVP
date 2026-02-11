import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { springConfig } from '@/lib/animations';
import { 
  Briefcase, Search, Filter, ChevronRight, Calendar, Users, FileText, 
  Building, TrendingUp, Clock, CheckCircle2, AlertCircle, BarChart3,
  FolderOpen, Layers, Target, Activity
} from 'lucide-react';
import { PROJECT_ATLAS, PROJECT_BEACON, PROJECT_CIPHER } from '@/stores/enhancedDemoData';

interface DealWorkspaceCoverProps {
  selectedDeal: string;
  onSelectDeal: (dealId: string) => void;
  formatAmount: (n: number) => string;
  statusColor: (status: string) => string;
  onNavigate?: (section: string) => void;
}

// Get all deals data
const allDeals = [PROJECT_ATLAS, PROJECT_BEACON, PROJECT_CIPHER];

// Workspace metrics derived from real deal data
const getWorkspaceMetrics = (deal: typeof PROJECT_ATLAS) => ({
  totalTasks: deal.documents.length + deal.parties.length,
  completedTasks: deal.documents.filter(d => d.status === 'verified' || d.status === 'executed').length,
  pendingTasks: deal.documents.filter(d => d.status === 'pending' || d.status === 'review').length,
  blockedTasks: deal.documents.filter(d => d.status === 'missing').length,
  kycComplete: deal.parties.filter(p => p.kycStatus === 'verified').length,
  kycPending: deal.parties.filter(p => p.kycStatus === 'pending').length,
  documentsVerified: deal.documents.filter(d => d.status === 'verified').length,
  documentsTotal: deal.documents.length,
});

export const DealWorkspaceCover: React.FC<DealWorkspaceCoverProps> = ({
  selectedDeal,
  onSelectDeal,
  formatAmount,
  statusColor,
  onNavigate,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeWorkspace, setActiveWorkspace] = useState<string | null>('atlas');
  const [activeTab, setActiveTab] = useState<'overview' | 'tasks' | 'documents' | 'parties'>('overview');

  const currentDeal = allDeals.find(d => d.code.toLowerCase() === activeWorkspace) || PROJECT_ATLAS;
  const metrics = getWorkspaceMetrics(currentDeal);

  // Task categories derived from documents
  const taskCategories = [
    { 
      id: 'documents', 
      label: 'Document Review', 
      count: currentDeal.documents.filter(d => d.category === 'Transaction Documents').length,
      icon: FileText,
      color: '#3b82f6'
    },
    { 
      id: 'kyc', 
      label: 'KYC Verification', 
      count: currentDeal.parties.filter(p => p.kycStatus === 'pending').length,
      icon: Users,
      color: '#f59e0b'
    },
    { 
      id: 'diligence', 
      label: 'Due Diligence', 
      count: currentDeal.documents.filter(d => d.category === 'Due Diligence').length,
      icon: Search,
      color: '#8b5cf6'
    },
    { 
      id: 'closing', 
      label: 'Closing Items', 
      count: currentDeal.documents.filter(d => d.category === 'Corporate Authorization').length,
      icon: CheckCircle2,
      color: '#10b981'
    },
  ];

  // Recent activity from documents
  const recentActivity = currentDeal.documents
    .filter(d => d.uploadedAt)
    .sort((a, b) => new Date(b.uploadedAt!).getTime() - new Date(a.uploadedAt!).getTime())
    .slice(0, 5)
    .map(doc => ({
      id: doc.id,
      action: doc.status === 'verified' ? 'Document verified' : 
              doc.status === 'executed' ? 'Document executed' : 
              doc.status === 'pending' ? 'Document uploaded' : 'Document flagged',
      item: doc.name,
      time: doc.uploadedAt || 'Recently',
      status: doc.status,
    }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-black">Deal Workspace</h1>
          <p className="text-black/60 mt-1">
            {allDeals.length} active workspaces · {allDeals.reduce((sum, d) => sum + d.documents.length, 0)} total tasks
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-4 py-2.5 bg-black text-white rounded-xl text-sm font-medium hover:bg-black/90 transition-colors">
            <Briefcase className="w-4 h-4" />
            New Workspace
          </button>
        </div>
      </div>

      {/* Workspace Selector */}
      <div className="flex gap-3">
        {allDeals.map(deal => (
          <motion.button
            key={deal.code}
            onClick={() => setActiveWorkspace(deal.code.toLowerCase())}
            className={`flex-1 p-4 rounded-xl border-2 transition-all ${
              activeWorkspace === deal.code.toLowerCase()
                ? 'border-black bg-black/5'
                : 'border-black/10 bg-white hover:border-black/30'
            }`}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
          >
            <div className="flex items-center justify-between mb-2">
              <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                deal.status === 'active' ? 'bg-green-100 text-green-700' :
                deal.status === 'ready' ? 'bg-blue-100 text-blue-700' :
                'bg-amber-100 text-amber-700'
              }`}>
                {deal.status}
              </span>
              <span className="text-xs text-black/50">{deal.type}</span>
            </div>
            <h3 className="text-lg font-semibold text-black text-left">{deal.name}</h3>
            <p className="text-sm text-black/60 text-left">{formatAmount(deal.totalValue)}</p>
          </motion.button>
        ))}
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-4 border border-black/5">
          <p className="text-xs text-black/50 uppercase tracking-wider">Total Tasks</p>
          <p className="text-2xl font-semibold text-black mt-1">{metrics.totalTasks}</p>
          <div className="flex items-center gap-1 mt-2">
            <div className="h-1.5 flex-1 bg-black/5 rounded-full overflow-hidden">
              <div 
                className="h-full bg-green-500 rounded-full" 
                style={{ width: `${(metrics.completedTasks / metrics.totalTasks) * 100}%` }}
              />
            </div>
            <span className="text-xs text-black/50">{Math.round((metrics.completedTasks / metrics.totalTasks) * 100)}%</span>
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-black/5">
          <p className="text-xs text-black/50 uppercase tracking-wider">Completed</p>
          <p className="text-2xl font-semibold text-green-600 mt-1">{metrics.completedTasks}</p>
          <p className="text-xs text-black/50 mt-2">Documents verified</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-black/5">
          <p className="text-xs text-black/50 uppercase tracking-wider">Pending</p>
          <p className="text-2xl font-semibold text-amber-600 mt-1">{metrics.pendingTasks}</p>
          <p className="text-xs text-black/50 mt-2">Awaiting review</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-black/5">
          <p className="text-xs text-black/50 uppercase tracking-wider">KYC Status</p>
          <p className="text-2xl font-semibold text-black mt-1">{metrics.kycComplete}/{currentDeal.parties.length}</p>
          <p className="text-xs text-black/50 mt-2">Parties verified</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-black/5 rounded-xl w-fit">
        {(['overview', 'tasks', 'documents', 'parties'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === tab
                ? 'bg-white text-black shadow-sm'
                : 'text-black/60 hover:text-black'
            }`}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {/* Content based on active tab */}
      <AnimatePresence mode="wait">
        {activeTab === 'overview' && (
          <motion.div
            key="overview"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="grid grid-cols-2 gap-6"
          >
            {/* Task Categories */}
            <div className="bg-white rounded-2xl p-6 border border-black/5">
              <h3 className="text-lg font-semibold text-black mb-4">Task Categories</h3>
              <div className="space-y-3">
                {taskCategories.map(cat => (
                  <motion.button
                    key={cat.id}
                    onClick={() => onNavigate?.(cat.id === 'documents' ? 'documents' : cat.id === 'kyc' ? 'stakeholders' : 'documents')}
                    className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-black/5 transition-colors"
                    whileHover={{ x: 4 }}
                  >
                    <div className="flex items-center gap-3">
                      <div 
                        className="w-10 h-10 rounded-xl flex items-center justify-center"
                        style={{ backgroundColor: `${cat.color}15` }}
                      >
                        <cat.icon className="w-5 h-5" style={{ color: cat.color }} />
                      </div>
                      <div className="text-left">
                        <p className="text-sm font-medium text-black">{cat.label}</p>
                        <p className="text-xs text-black/50">{cat.count} items</p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-black/30" />
                  </motion.button>
                ))}
              </div>
            </div>

            {/* Recent Activity */}
            <div className="bg-white rounded-2xl p-6 border border-black/5">
              <h3 className="text-lg font-semibold text-black mb-4">Recent Activity</h3>
              <div className="space-y-3">
                {recentActivity.map((activity, idx) => (
                  <div key={activity.id} className="flex items-start gap-3 p-3 rounded-xl hover:bg-black/5 transition-colors">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      activity.status === 'verified' ? 'bg-green-100' :
                      activity.status === 'executed' ? 'bg-blue-100' :
                      activity.status === 'pending' ? 'bg-amber-100' :
                      'bg-red-100'
                    }`}>
                      {activity.status === 'verified' ? <CheckCircle2 className="w-4 h-4 text-green-600" /> :
                       activity.status === 'executed' ? <FileText className="w-4 h-4 text-blue-600" /> :
                       activity.status === 'pending' ? <Clock className="w-4 h-4 text-amber-600" /> :
                       <AlertCircle className="w-4 h-4 text-red-600" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-black">{activity.action}</p>
                      <p className="text-xs text-black/50 truncate">{activity.item}</p>
                    </div>
                    <span className="text-xs text-black/40">{activity.time}</span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'tasks' && (
          <motion.div
            key="tasks"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-white rounded-2xl p-6 border border-black/5"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-black">All Tasks</h3>
              <div className="flex items-center gap-2">
                <button className="px-3 py-1.5 text-xs font-medium bg-green-100 text-green-700 rounded-lg">
                  Completed ({metrics.completedTasks})
                </button>
                <button className="px-3 py-1.5 text-xs font-medium bg-amber-100 text-amber-700 rounded-lg">
                  Pending ({metrics.pendingTasks})
                </button>
                <button className="px-3 py-1.5 text-xs font-medium bg-red-100 text-red-700 rounded-lg">
                  Blocked ({metrics.blockedTasks})
                </button>
              </div>
            </div>
            <div className="space-y-2 max-h-[400px] overflow-auto">
              {currentDeal.documents.slice(0, 15).map((doc, idx) => (
                <motion.div
                  key={doc.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.03 }}
                  className="flex items-center justify-between p-3 rounded-xl hover:bg-black/5 transition-colors cursor-pointer"
                  onClick={() => onNavigate?.('documents')}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full ${
                      doc.status === 'verified' || doc.status === 'executed' ? 'bg-green-500' :
                      doc.status === 'pending' || doc.status === 'review' ? 'bg-amber-500' :
                      'bg-red-500'
                    }`} />
                    <div>
                      <p className="text-sm font-medium text-black">{doc.name}</p>
                      <p className="text-xs text-black/50">{doc.category}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      doc.status === 'verified' || doc.status === 'executed' ? 'bg-green-100 text-green-700' :
                      doc.status === 'pending' || doc.status === 'review' ? 'bg-amber-100 text-amber-700' :
                      'bg-red-100 text-red-700'
                    }`}>
                      {doc.status}
                    </span>
                    <ChevronRight className="w-4 h-4 text-black/30" />
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {activeTab === 'documents' && (
          <motion.div
            key="documents"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-white rounded-2xl p-6 border border-black/5"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-black">Documents by Category</h3>
              <button 
                onClick={() => onNavigate?.('documents')}
                className="text-sm text-blue-600 hover:text-blue-700"
              >
                View All →
              </button>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {Array.from(new Set(currentDeal.documents.map(d => d.category))).map(category => {
                const docs = currentDeal.documents.filter(d => d.category === category);
                const verified = docs.filter(d => d.status === 'verified' || d.status === 'executed').length;
                return (
                  <motion.div
                    key={category}
                    className="p-4 rounded-xl border border-black/10 hover:border-black/30 transition-colors cursor-pointer"
                    onClick={() => onNavigate?.('documents')}
                    whileHover={{ scale: 1.02 }}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <FolderOpen className="w-5 h-5 text-black/40" />
                      <span className="text-xs text-black/50">{verified}/{docs.length}</span>
                    </div>
                    <h4 className="text-sm font-medium text-black">{category}</h4>
                    <div className="h-1.5 bg-black/5 rounded-full mt-2 overflow-hidden">
                      <div 
                        className="h-full bg-green-500 rounded-full"
                        style={{ width: `${(verified / docs.length) * 100}%` }}
                      />
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}

        {activeTab === 'parties' && (
          <motion.div
            key="parties"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-white rounded-2xl p-6 border border-black/5"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-black">Parties & KYC Status</h3>
              <button 
                onClick={() => onNavigate?.('stakeholders')}
                className="text-sm text-blue-600 hover:text-blue-700"
              >
                View All →
              </button>
            </div>
            <div className="space-y-2 max-h-[400px] overflow-auto">
              {currentDeal.parties.slice(0, 12).map((party, idx) => (
                <motion.div
                  key={party.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.03 }}
                  className="flex items-center justify-between p-3 rounded-xl hover:bg-black/5 transition-colors cursor-pointer"
                  onClick={() => onNavigate?.('stakeholders')}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-black/5 flex items-center justify-center">
                      <span className="text-sm font-medium text-black">
                        {party.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-black">{party.name}</p>
                      <p className="text-xs text-black/50">{party.role} · {party.type}</p>
                    </div>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${
                    party.kycStatus === 'verified' ? 'bg-green-100 text-green-700' :
                    party.kycStatus === 'pending' ? 'bg-amber-100 text-amber-700' :
                    'bg-red-100 text-red-700'
                  }`}>
                    {party.kycStatus}
                  </span>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default DealWorkspaceCover;
