import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { springConfig, fadeInUp } from '@/lib/animations';
import {
  ModeToggle,
  DynamicIsland,
  ActivityRail,
  useDynamicIsland,
  AgentStatusDot,
  AgentType,
  AgentStatus,
} from './shared';
import { CommandCenterCover } from './cover/CommandCenterCover';
import { DealsCover } from './cover/DealsCover';
import { WaterfallCover } from './cover/WaterfallCover';
import { StakeholdersCover } from './cover/StakeholdersCover';
import { DocumentsCover } from './cover/DocumentsCover';
import { EscrowCover } from './cover/EscrowCover';
import { ApprovalsCover } from './cover/ApprovalsCover';
import { NotificationsCover } from './cover/NotificationsCover';
import { ReportsCover } from './cover/ReportsCover';
import { AuditCover } from './cover/AuditCover';
import { SettingsCover } from './cover/SettingsCover';
import { OntologyGraphGlass } from './glass/OntologyGraphGlass';
import { WaterfallGlass } from './glass/WaterfallGlass';
import { StakeholdersGlass } from './glass/StakeholdersGlass';
import { GlobalSearch } from './GlobalSearch';
import { Search, Bell, Settings, ChevronRight, ExternalLink, Layers, Eye, EyeOff, Sun, Moon } from 'lucide-react';
import { toast } from 'sonner';

/**
 * PIVT - Complete Disbursement Platform
 * 
 * Dual-Mode Interface Architecture:
 * - Cover Mode: Apple simplicity, light theme, executives & daily ops
 * - Glass Mode: Dark, graph-based, ontology visible, auditors & power users
 * 
 * Glass Mode now shows section-specific ontology views:
 * - Command Center → Full Ontology Graph
 * - Waterfall → Waterfall Distribution Graph
 * - Stakeholders → KYC Network Graph
 * - Other sections → Relevant ontology views
 */

export type ViewMode = 'cover' | 'glass';
export type ActiveSection = 
  | 'command' 
  | 'deals' 
  | 'waterfall' 
  | 'stakeholders' 
  | 'documents' 
  | 'escrow'
  | 'approvals'
  | 'payments'
  | 'notifications'
  | 'messages'
  | 'timeline'
  | 'reports'
  | 'audit'
  | 'team'
  | 'integrations'
  | 'autonomy';

interface NavItem {
  id: ActiveSection;
  label: string;
  icon: string;
  badge?: number;
  hasOntologyView?: boolean;
}

interface NavSection {
  label: string;
  items: NavItem[];
}

interface AgentState {
  status: AgentStatus;
  progress: number;
  message?: string;
}

export const PIVTComplete: React.FC = () => {
  // URL params for mode
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  
  // Core state
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    return searchParams.get('mode') === 'glass' ? 'glass' : 'cover';
  });
  const [activeSection, setActiveSection] = useState<ActiveSection>('command');
  const [selectedDeal, setSelectedDeal] = useState('atlas');
  const [searchOpen, setSearchOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(3);
  
  // Dynamic Island state
  const dynamicIsland = useDynamicIsland();
  
  // Agent state
  const [agents, setAgents] = useState<Record<AgentType, AgentState>>({
    diligence: { status: 'complete', progress: 100 },
    compliance: { status: 'complete', progress: 100 },
    paying: { status: 'ready', progress: 100 },
  });
  
  // Activity rail
  const [activities, setActivities] = useState([
    { id: '1', icon: '🛡️', message: 'Compliance Agent: Monitoring 3 deals...', status: 'active' as const },
    { id: '2', icon: '📊', message: 'Ledger Agent: Reconciled daily position', status: 'complete' as const },
  ]);
  
  const searchRef = useRef<HTMLInputElement>(null);

  // Navigation structure with ontology view indicators
  const navSections: NavSection[] = useMemo(() => [
    {
      label: 'Operations',
      items: [
        { id: 'command', label: 'Command Center', icon: '◉', hasOntologyView: true },
        { id: 'deals', label: 'Deals', icon: '◫', badge: 3, hasOntologyView: true },
        { id: 'waterfall', label: 'Waterfall', icon: '▤', hasOntologyView: true },
        { id: 'stakeholders', label: 'Stakeholders', icon: '◎', hasOntologyView: true },
        { id: 'documents', label: 'Documents', icon: '◳', hasOntologyView: true },
        { id: 'escrow', label: 'Escrow', icon: '◈', hasOntologyView: true },
      ]
    },
    {
      label: 'Approvals',
      items: [
        { id: 'approvals', label: 'Pending Approvals', icon: '◇', badge: 2 },
        { id: 'payments', label: 'Payment History', icon: '◆' },
      ]
    },
    {
      label: 'Communication',
      items: [
        { id: 'notifications', label: 'Notifications', icon: '◔', badge: unreadCount },
        { id: 'messages', label: 'Messages', icon: '◩' },
        { id: 'timeline', label: 'Timeline', icon: '◷' },
      ]
    },
    {
      label: 'Reports',
      items: [
        { id: 'reports', label: 'Reports', icon: '▦' },
        { id: 'audit', label: 'Audit Log', icon: '▣' },
      ]
    },
    {
      label: 'Settings',
      items: [
        { id: 'team', label: 'Team & Roles', icon: '◍' },
        { id: 'integrations', label: 'Integrations', icon: '⚡' },
        { id: 'autonomy', label: 'Autonomy', icon: '⚙' },
      ]
    },
  ], [unreadCount]);

  // Toggle view mode
  const toggleViewMode = useCallback(() => {
    const newMode = viewMode === 'cover' ? 'glass' : 'cover';
    setViewMode(newMode);
    const newParams = new URLSearchParams(searchParams);
    if (newMode === 'glass') {
      newParams.set('mode', 'glass');
    } else {
      newParams.delete('mode');
    }
    setSearchParams(newParams, { replace: true });
    toast.success(`Switched to ${newMode === 'glass' ? 'Glass' : 'Cover'} Mode`);
  }, [viewMode, searchParams, setSearchParams]);

  // Navigate to section
  const handleNavigate = useCallback((section: string) => {
    setActiveSection(section as ActiveSection);
  }, []);

  // Navigate to full ontology page
  const openFullOntology = () => {
    navigate('/ontology');
  };

  // Navigate to existing KYC page
  const openFullKYC = () => {
    navigate('/kyc');
  };

  // Navigate to existing Waterfall page
  const openFullWaterfall = () => {
    navigate('/waterfall');
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // ⌘K / Ctrl+K for search
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
      // ⌘G / Ctrl+G for mode toggle
      if ((e.metaKey || e.ctrlKey) && e.key === 'g') {
        e.preventDefault();
        toggleViewMode();
      }
      // ⌘O / Ctrl+O for full ontology
      if ((e.metaKey || e.ctrlKey) && e.key === 'o') {
        e.preventDefault();
        openFullOntology();
      }
      // Escape to close search
      if (e.key === 'Escape') {
        setSearchOpen(false);
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [toggleViewMode]);

  // Focus search input when opened
  useEffect(() => {
    if (searchOpen && searchRef.current) {
      searchRef.current.focus();
    }
  }, [searchOpen]);

  // Utility functions
  const formatAmount = (n: number) => {
    if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
    if (n >= 1e6) return `$${(n / 1e6).toFixed(1)}M`;
    if (n >= 1e3) return `$${(n / 1e3).toFixed(0)}K`;
    return `$${n.toLocaleString()}`;
  };

  const statusColor = (s: string) => {
    if (['ready', 'complete', 'verified', 'connected', 'approved', 'active', 'funded', 'executed'].includes(s)) return '#00C853';
    if (['pending', 'partial', 'setup'].includes(s)) return '#FF9500';
    if (['blocked', 'disconnected', 'error', 'overdue'].includes(s)) return '#FF3B30';
    return '#8E8E93';
  };

  // Render active section content
  const renderContent = () => {
    // In Glass Mode, show section-specific ontology views
    if (viewMode === 'glass') {
      switch (activeSection) {
        case 'waterfall':
          return <WaterfallGlass selectedDeal={selectedDeal} formatAmount={formatAmount} />;
        case 'stakeholders':
          return <StakeholdersGlass selectedDeal={selectedDeal} formatAmount={formatAmount} />;
        case 'command':
        case 'deals':
        case 'documents':
        case 'escrow':
        default:
          return <OntologyGraphGlass selectedDeal={selectedDeal} />;
      }
    }

    // Cover Mode sections
    switch (activeSection) {
      case 'command':
        return <CommandCenterCover selectedDeal={selectedDeal} agents={agents} formatAmount={formatAmount} onNavigate={handleNavigate} />;
      case 'deals':
        return <DealsCover selectedDeal={selectedDeal} onSelectDeal={setSelectedDeal} formatAmount={formatAmount} statusColor={statusColor} />;
      case 'waterfall':
        return <WaterfallCover selectedDeal={selectedDeal} formatAmount={formatAmount} statusColor={statusColor} />;
      case 'stakeholders':
        return <StakeholdersCover formatAmount={formatAmount} statusColor={statusColor} />;
      case 'documents':
        return <DocumentsCover statusColor={statusColor} />;
      case 'escrow':
        return <EscrowCover formatAmount={formatAmount} statusColor={statusColor} />;
      case 'approvals':
        return <ApprovalsCover formatAmount={formatAmount} />;
      case 'notifications':
        return <NotificationsCover />;
      case 'reports':
        return <ReportsCover />;
      case 'audit':
        return <AuditCover />;
      case 'team':
      case 'integrations':
      case 'autonomy':
        return <SettingsCover section={activeSection} />;
      default:
        return <CommandCenterCover selectedDeal={selectedDeal} agents={agents} formatAmount={formatAmount} onNavigate={handleNavigate} />;
    }
  };

  return (
    <div
      data-view-mode={viewMode}
      className={`min-h-screen transition-colors duration-300 ${
        viewMode === 'cover' ? 'bg-[#F5F5F7]' : 'bg-[#0B0B0B]'
      }`}
    >
      {/* Dynamic Island */}
      <DynamicIsland
        status={dynamicIsland.status}
        message={dynamicIsland.message}
        onDismiss={dynamicIsland.dismiss}
      />

      {/* Global Search Modal */}
      <GlobalSearch
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        viewMode={viewMode}
        onNavigate={handleNavigate}
        onToggleMode={toggleViewMode}
      />

      <div className="flex h-screen">
        {/* Sidebar */}
        <motion.aside
          initial={{ x: -280 }}
          animate={{ x: 0 }}
          transition={springConfig.standard}
          className={`w-[280px] flex-shrink-0 border-r overflow-y-auto ${
            viewMode === 'cover'
              ? 'bg-white/80 backdrop-blur-xl border-black/5'
              : 'bg-[#111111] border-white/10'
          }`}
        >
          {/* Logo */}
          <div className="p-6 pb-4">
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                  viewMode === 'cover' ? 'bg-black' : 'bg-white'
                }`}
              >
                <span
                  className={`text-lg font-bold ${
                    viewMode === 'cover' ? 'text-white' : 'text-black'
                  }`}
                >
                  P
                </span>
              </div>
              <div>
                <h1
                  className={`text-lg font-semibold ${
                    viewMode === 'cover' ? 'text-black' : 'text-white'
                  }`}
                >
                  PIVT
                </h1>
                <p
                  className={`text-xs ${
                    viewMode === 'cover' ? 'text-black/40' : 'text-white/40'
                  }`}
                >
                  Disbursement Platform
                </p>
              </div>
            </div>
          </div>

          {/* Agent Status (Cover Mode only) */}
          {viewMode === 'cover' && (
            <div className="px-6 py-3 border-y border-black/5">
              <p className="text-[10px] uppercase tracking-wider text-black/40 mb-2">
                Agent Status
              </p>
              <div className="flex items-center gap-4">
                <AgentStatusDot type="diligence" status={agents.diligence.status} />
                <AgentStatusDot type="compliance" status={agents.compliance.status} />
                <AgentStatusDot type="paying" status={agents.paying.status} />
              </div>
            </div>
          )}

          {/* Navigation */}
          <nav className="p-4">
            {navSections.map((section) => (
              <div key={section.label} className="mb-6">
                <p
                  className={`text-[10px] uppercase tracking-wider mb-2 px-3 ${
                    viewMode === 'cover' ? 'text-black/40' : 'text-white/40'
                  }`}
                >
                  {section.label}
                </p>
                <div className="space-y-1">
                  {section.items.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => setActiveSection(item.id)}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-all ${
                        activeSection === item.id
                          ? viewMode === 'cover'
                            ? 'bg-black text-white'
                            : 'bg-white/10 text-white'
                          : viewMode === 'cover'
                          ? 'text-black/60 hover:bg-black/5'
                          : 'text-white/60 hover:bg-white/5'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-lg">{item.icon}</span>
                        <span className="text-[13px] font-medium">{item.label}</span>
                        {/* Ontology indicator */}
                        {item.hasOntologyView && viewMode === 'glass' && (
                          <Layers className="w-3 h-3 text-[#05F4B7]" />
                        )}
                      </div>
                      {item.badge && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                            activeSection === item.id
                              ? 'bg-white/20 text-white'
                              : viewMode === 'cover'
                              ? 'bg-black/10 text-black/60'
                              : 'bg-white/10 text-white/60'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </nav>

          {/* Quick Links to Full Views */}
          {viewMode === 'glass' && (
            <div className="px-4 py-3 border-t border-white/10">
              <p className="text-[10px] uppercase tracking-wider text-white/40 mb-2 px-3">
                Full Ontology Views
              </p>
              <div className="space-y-1">
                <button
                  onClick={openFullOntology}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-white/60 hover:bg-white/5 transition-colors"
                >
                  <span className="text-xs">Full Ontology Graph</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
                <button
                  onClick={openFullWaterfall}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-white/60 hover:bg-white/5 transition-colors"
                >
                  <span className="text-xs">Waterfall Detail</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
                <button
                  onClick={openFullKYC}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-white/60 hover:bg-white/5 transition-colors"
                >
                  <span className="text-xs">KYC Management</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
              </div>
            </div>
          )}

          {/* Mode Toggle - Enhanced visibility */}
          <div className={`p-4 mt-auto border-t ${viewMode === 'cover' ? 'border-black/5' : 'border-white/10'}`}>
            <button
              onClick={toggleViewMode}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all ${
                viewMode === 'cover'
                  ? 'bg-black/5 hover:bg-black/10 text-black'
                  : 'bg-white/5 hover:bg-white/10 text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                {viewMode === 'cover' ? (
                  <Moon className="w-5 h-5" />
                ) : (
                  <Sun className="w-5 h-5" />
                )}
                <span className="text-sm font-medium">
                  {viewMode === 'cover' ? 'Glass Mode' : 'Cover Mode'}
                </span>
              </div>
              <kbd className={`px-2 py-1 rounded text-[10px] font-mono ${
                viewMode === 'cover' ? 'bg-black/10' : 'bg-white/10'
              }`}>
                ⌘G
              </kbd>
            </button>
            <p className={`text-[10px] text-center mt-2 ${viewMode === 'cover' ? 'text-black/30' : 'text-white/30'}`}>
              Press ⌘G to toggle
            </p>
          </div>
        </motion.aside>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto">
          {/* Header */}
          <header
            className={`sticky top-0 z-30 px-8 py-4 border-b backdrop-blur-xl ${
              viewMode === 'cover'
                ? 'bg-white/80 border-black/5'
                : 'bg-[#0B0B0B]/80 border-white/10'
            }`}
          >
            <div className="flex items-center justify-between">
              {/* Search */}
              <button
                onClick={() => setSearchOpen(true)}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-xl transition-colors ${
                  viewMode === 'cover'
                    ? 'bg-black/5 hover:bg-black/10'
                    : 'bg-white/5 hover:bg-white/10'
                }`}
              >
                <Search
                  className={`w-4 h-4 ${
                    viewMode === 'cover' ? 'text-black/40' : 'text-white/40'
                  }`}
                />
                <span
                  className={`text-[13px] ${
                    viewMode === 'cover' ? 'text-black/40' : 'text-white/40'
                  }`}
                >
                  Search deals, stakeholders...
                </span>
                <kbd
                  className={`px-2 py-0.5 rounded text-[11px] font-mono ${
                    viewMode === 'cover'
                      ? 'bg-black/10 text-black/40'
                      : 'bg-white/10 text-white/40'
                  }`}
                >
                  ⌘K
                </kbd>
              </button>

              {/* Right actions */}
              <div className="flex items-center gap-3">
                {/* Mode Toggle Button in Header */}
                <button
                  onClick={toggleViewMode}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl transition-colors ${
                    viewMode === 'cover'
                      ? 'bg-black/5 hover:bg-black/10 text-black/60'
                      : 'bg-[#05F4B7]/10 border border-[#05F4B7]/20 text-[#05F4B7] hover:bg-[#05F4B7]/20'
                  }`}
                >
                  {viewMode === 'cover' ? (
                    <>
                      <Eye className="w-4 h-4" />
                      <span className="text-xs font-medium">Glass</span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-4 h-4" />
                      <span className="text-xs font-medium">Cover</span>
                    </>
                  )}
                </button>

                {/* Full Ontology Button (Glass Mode) */}
                {viewMode === 'glass' && (
                  <button
                    onClick={openFullOntology}
                    className="flex items-center gap-2 px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-white/60 text-xs hover:bg-white/10 transition-colors"
                  >
                    <Layers className="w-4 h-4" />
                    <span>Full Ontology</span>
                    <kbd className="px-1.5 py-0.5 bg-white/10 rounded text-[10px]">⌘O</kbd>
                  </button>
                )}

                {/* Notifications */}
                <button
                  onClick={() => setActiveSection('notifications')}
                  className={`relative w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
                    viewMode === 'cover'
                      ? 'hover:bg-black/5'
                      : 'hover:bg-white/5'
                  }`}
                >
                  <Bell
                    className={`w-5 h-5 ${
                      viewMode === 'cover' ? 'text-black/60' : 'text-white/60'
                    }`}
                  />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#FF3B30] text-white text-[10px] font-medium flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {/* Settings */}
                <button
                  onClick={() => setActiveSection('team')}
                  className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
                    viewMode === 'cover'
                      ? 'hover:bg-black/5'
                      : 'hover:bg-white/5'
                  }`}
                >
                  <Settings
                    className={`w-5 h-5 ${
                      viewMode === 'cover' ? 'text-black/60' : 'text-white/60'
                    }`}
                  />
                </button>

                {/* User avatar */}
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#007AFF] to-[#00C853] flex items-center justify-center">
                  <span className="text-white text-sm font-medium">SC</span>
                </div>
              </div>
            </div>
          </header>

          {/* Content */}
          <div className="p-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${viewMode}-${activeSection}`}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={springConfig.standard}
              >
                {renderContent()}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>

      {/* Activity Rail (Glass Mode) */}
      {viewMode === 'glass' && <ActivityRail activities={activities} />}
    </div>
  );
};

export default PIVTComplete;
