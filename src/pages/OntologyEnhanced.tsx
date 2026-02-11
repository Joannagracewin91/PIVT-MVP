/**
 * PIVT Enhanced Ontology Page
 * Full-featured ontology visualization with file ingestion and interactive editing
 */

import React, { useState, useEffect, Suspense } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Database,
  Upload,
  Search,
  Filter,
  Settings,
  Layers,
  GitBranch,
  Eye,
  Download,
  Share2,
  Plus,
  RefreshCw,
  ChevronRight,
  FileSpreadsheet,
  Users,
  DollarSign,
  Shield,
  Zap,
  Activity,
  AlertCircle,
} from 'lucide-react';
import { OntologyCanvasEnhanced } from '@/lib/ontology-ui/OntologyCanvasEnhanced';
import { DataIngestionHub, useDataIngestionStore } from '@/components/data-ingestion';
import { useOntologyGraphStore } from '@/lib/ontology-ui/ontology-graph-store';
import { useDataDiffusion, useStakeholderData, useWaterfallData, useKYCData } from '@/hooks/useDataDiffusion';

const OntologyEnhanced: React.FC = () => {
  const [showUploadHub, setShowUploadHub] = useState(false);
  const [activePanel, setActivePanel] = useState<'overview' | 'data' | 'settings'>('overview');
  const [isInitialized, setIsInitialized] = useState(false);

  const { files, getProcessingStats, entityCache } = useDataIngestionStore();
  const { entities, initializeSampleData } = useOntologyGraphStore();
  
  const { stats: diffusionStats } = useDataDiffusion({ componentId: 'ontology-page' });
  const { stakeholders } = useStakeholderData('ontology-page-stakeholders');
  const { tranches, totalAmount: waterfallTotal } = useWaterfallData('ontology-page-waterfall');
  const { entities: kycEntities, verifiedCount: kycVerified } = useKYCData('ontology-page-kyc');

  const processingStats = getProcessingStats();

  // Initialize sample data on first load
  useEffect(() => {
    if (!isInitialized && entities.size === 0) {
      initializeSampleData();
      setIsInitialized(true);
    }
  }, [isInitialized, entities.size, initializeSampleData]);

  return (
    <div className="h-screen flex flex-col bg-zinc-950">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-zinc-800 bg-zinc-900/50">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-gradient-to-br from-blue-500/20 to-purple-500/20">
              <Database className="w-6 h-6 text-blue-400" />
            </div>
            <div>
              <h1 className="text-xl font-semibold text-zinc-100">PIVT Ontology</h1>
              <p className="text-sm text-zinc-500">Interactive data visualization & management</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Quick Stats */}
          <div className="flex items-center gap-4 px-4 py-2 rounded-lg bg-zinc-800/50 border border-zinc-700">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-zinc-500" />
              <span className="text-sm text-zinc-400">{entities.size} entities</span>
            </div>
            <div className="w-px h-4 bg-zinc-700" />
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-blue-400" />
              <span className="text-sm text-zinc-400">{files.size} files</span>
            </div>
            <div className="w-px h-4 bg-zinc-700" />
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-400" />
              <span className="text-sm text-zinc-400">{diffusionStats.verified} verified</span>
            </div>
          </div>

          {/* Import Button */}
          <button
            onClick={() => setShowUploadHub(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-medium transition-all"
          >
            <Upload className="w-4 h-4" />
            Import Data
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <aside className="w-80 border-r border-zinc-800 bg-zinc-900/30 flex flex-col">
          {/* Panel Tabs */}
          <div className="flex border-b border-zinc-800">
            {[
              { id: 'overview', label: 'Overview', icon: Eye },
              { id: 'data', label: 'Data', icon: Database },
              { id: 'settings', label: 'Settings', icon: Settings },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActivePanel(tab.id as any)}
                className={`
                  flex-1 flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium transition-colors
                  ${activePanel === tab.id 
                    ? 'text-blue-400 border-b-2 border-blue-400 bg-blue-500/5' 
                    : 'text-zinc-500 hover:text-zinc-300'}
                `}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </div>

          {/* Panel Content */}
          <div className="flex-1 overflow-y-auto p-4">
            <AnimatePresence mode="wait">
              {activePanel === 'overview' && (
                <motion.div
                  key="overview"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="space-y-4"
                >
                  {/* Entity Stats */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-medium text-zinc-400">Entity Overview</h3>
                    
                    <StatCard
                      icon={Users}
                      label="Stakeholders"
                      value={stakeholders.length}
                      subValue={`${stakeholders.filter(s => s.verified).length} verified`}
                      color="purple"
                    />
                    
                    <StatCard
                      icon={Layers}
                      label="Waterfall Tranches"
                      value={tranches.length}
                      subValue={`$${(waterfallTotal / 1000000).toFixed(1)}M total`}
                      color="cyan"
                    />
                    
                    <StatCard
                      icon={Shield}
                      label="KYC Records"
                      value={kycEntities.length}
                      subValue={`${kycVerified} verified`}
                      color="blue"
                    />
                    
                    <StatCard
                      icon={DollarSign}
                      label="Payments"
                      value={diffusionStats.byType.payment || 0}
                      subValue="Ready to process"
                      color="emerald"
                    />
                  </div>

                  {/* Recent Imports */}
                  {files.size > 0 && (
                    <div className="space-y-3">
                      <h3 className="text-sm font-medium text-zinc-400">Recent Imports</h3>
                      <div className="space-y-2">
                        {Array.from(files.values()).slice(0, 3).map(file => (
                          <div
                            key={file.id}
                            className="flex items-center gap-3 p-3 rounded-lg bg-zinc-800/50 border border-zinc-700"
                          >
                            <FileSpreadsheet className="w-4 h-4 text-blue-400" />
                            <div className="flex-1 min-w-0">
                              <div className="text-sm text-zinc-200 truncate">{file.name}</div>
                              <div className="text-xs text-zinc-500 capitalize">{file.category}</div>
                            </div>
                            <span className={`text-xs px-2 py-0.5 rounded-full ${
                              file.status === 'complete' ? 'bg-emerald-500/20 text-emerald-400' :
                              file.status === 'error' ? 'bg-red-500/20 text-red-400' :
                              'bg-blue-500/20 text-blue-400'
                            }`}>
                              {file.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Quick Actions */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-medium text-zinc-400">Quick Actions</h3>
                    <div className="space-y-2">
                      <QuickAction
                        icon={Upload}
                        label="Import Spreadsheet"
                        onClick={() => setShowUploadHub(true)}
                      />
                      <QuickAction
                        icon={RefreshCw}
                        label="Refresh Data"
                        onClick={() => {}}
                      />
                      <QuickAction
                        icon={Download}
                        label="Export Ontology"
                        onClick={() => {}}
                      />
                    </div>
                  </div>
                </motion.div>
              )}

              {activePanel === 'data' && (
                <motion.div
                  key="data"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="space-y-4"
                >
                  {/* Data Sources */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-medium text-zinc-400">Imported Data</h3>
                    
                    {files.size === 0 ? (
                      <div className="text-center py-8">
                        <FileSpreadsheet className="w-12 h-12 text-zinc-700 mx-auto mb-3" />
                        <p className="text-sm text-zinc-500 mb-4">No data imported yet</p>
                        <button
                          onClick={() => setShowUploadHub(true)}
                          className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm transition-colors"
                        >
                          Import Data
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {Array.from(files.values()).map(file => (
                          <div
                            key={file.id}
                            className="p-3 rounded-lg bg-zinc-800/50 border border-zinc-700"
                          >
                            <div className="flex items-center gap-3 mb-2">
                              <FileSpreadsheet className="w-4 h-4 text-blue-400" />
                              <span className="text-sm text-zinc-200 truncate flex-1">{file.name}</span>
                            </div>
                            
                            <div className="flex items-center gap-2 text-xs text-zinc-500">
                              <span className="capitalize">{file.category}</span>
                              <span>•</span>
                              <span>{file.mappedEntities?.length || 0} entities</span>
                              <span>•</span>
                              <span>{Math.round(file.categoryConfidence * 100)}% confidence</span>
                            </div>
                            
                            {file.mappedEntities && file.mappedEntities.length > 0 && (
                              <div className="mt-2 flex items-center gap-2">
                                <div className="flex-1 h-1.5 bg-zinc-700 rounded-full overflow-hidden">
                                  <div 
                                    className="h-full bg-emerald-500"
                                    style={{ 
                                      width: `${(file.mappedEntities.filter(e => e.status === 'verified').length / file.mappedEntities.length) * 100}%` 
                                    }}
                                  />
                                </div>
                                <span className="text-xs text-zinc-500">
                                  {file.mappedEntities.filter(e => e.status === 'verified').length}/{file.mappedEntities.length}
                                </span>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Entity Breakdown */}
                  {diffusionStats.total > 0 && (
                    <div className="space-y-3">
                      <h3 className="text-sm font-medium text-zinc-400">Entity Breakdown</h3>
                      <div className="space-y-2">
                        {Object.entries(diffusionStats.byType).map(([type, count]) => (
                          <div
                            key={type}
                            className="flex items-center justify-between p-2 rounded-lg bg-zinc-800/30"
                          >
                            <span className="text-sm text-zinc-300 capitalize">{type.replace('_', ' ')}</span>
                            <span className="text-sm text-zinc-500">{count}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </motion.div>
              )}

              {activePanel === 'settings' && (
                <motion.div
                  key="settings"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="space-y-4"
                >
                  <div className="space-y-3">
                    <h3 className="text-sm font-medium text-zinc-400">Display Settings</h3>
                    
                    <SettingToggle
                      label="Show Labels"
                      description="Display entity labels on the graph"
                      defaultChecked={true}
                    />
                    
                    <SettingToggle
                      label="Animate Edges"
                      description="Show animated data flow on connections"
                      defaultChecked={true}
                    />
                    
                    <SettingToggle
                      label="Auto Layout"
                      description="Automatically arrange nodes"
                      defaultChecked={false}
                    />
                  </div>

                  <div className="space-y-3">
                    <h3 className="text-sm font-medium text-zinc-400">Data Settings</h3>
                    
                    <SettingToggle
                      label="Auto Import"
                      description="Automatically import verified entities"
                      defaultChecked={true}
                    />
                    
                    <SettingToggle
                      label="Real-time Sync"
                      description="Sync changes across all views"
                      defaultChecked={true}
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </aside>

        {/* Canvas */}
        <main className="flex-1 relative">
          <Suspense fallback={
            <div className="flex items-center justify-center h-full">
              <div className="flex items-center gap-3 text-zinc-500">
                <RefreshCw className="w-5 h-5 animate-spin" />
                <span>Loading ontology...</span>
              </div>
            </div>
          }>
            <OntologyCanvasEnhanced />
          </Suspense>
        </main>
      </div>

      {/* Upload Hub Modal */}
      <AnimatePresence>
        {showUploadHub && (
          <DataIngestionHub onComplete={() => setShowUploadHub(false)} />
        )}
      </AnimatePresence>
    </div>
  );
};

// Helper Components
interface StatCardProps {
  icon: React.ElementType;
  label: string;
  value: number;
  subValue: string;
  color: 'blue' | 'purple' | 'cyan' | 'emerald' | 'amber';
}

const StatCard: React.FC<StatCardProps> = ({ icon: Icon, label, value, subValue, color }) => {
  const colorClasses = {
    blue: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    purple: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
    cyan: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
    emerald: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    amber: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  };

  return (
    <div className={`p-3 rounded-lg border ${colorClasses[color]}`}>
      <div className="flex items-center gap-3">
        <Icon className="w-5 h-5" />
        <div className="flex-1">
          <div className="text-sm text-zinc-400">{label}</div>
          <div className="flex items-baseline gap-2">
            <span className="text-xl font-semibold text-zinc-100">{value}</span>
            <span className="text-xs text-zinc-500">{subValue}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

interface QuickActionProps {
  icon: React.ElementType;
  label: string;
  onClick: () => void;
}

const QuickAction: React.FC<QuickActionProps> = ({ icon: Icon, label, onClick }) => (
  <button
    onClick={onClick}
    className="w-full flex items-center gap-3 p-3 rounded-lg bg-zinc-800/50 border border-zinc-700 hover:bg-zinc-800 hover:border-zinc-600 transition-colors text-left"
  >
    <Icon className="w-4 h-4 text-zinc-500" />
    <span className="text-sm text-zinc-300">{label}</span>
    <ChevronRight className="w-4 h-4 text-zinc-600 ml-auto" />
  </button>
);

interface SettingToggleProps {
  label: string;
  description: string;
  defaultChecked?: boolean;
}

const SettingToggle: React.FC<SettingToggleProps> = ({ label, description, defaultChecked = false }) => {
  const [checked, setChecked] = useState(defaultChecked);

  return (
    <div className="flex items-center justify-between p-3 rounded-lg bg-zinc-800/30">
      <div>
        <div className="text-sm text-zinc-200">{label}</div>
        <div className="text-xs text-zinc-500">{description}</div>
      </div>
      <button
        onClick={() => setChecked(!checked)}
        className={`
          relative w-10 h-6 rounded-full transition-colors
          ${checked ? 'bg-blue-600' : 'bg-zinc-700'}
        `}
      >
        <div
          className={`
            absolute top-1 w-4 h-4 rounded-full bg-white transition-transform
            ${checked ? 'left-5' : 'left-1'}
          `}
        />
      </button>
    </div>
  );
};

export default OntologyEnhanced;
