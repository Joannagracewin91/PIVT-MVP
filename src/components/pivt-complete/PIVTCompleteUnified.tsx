/**
 * PIVTCompleteUnified - Unified Cover/Glass Mode Interface
 * 
 * This component unifies Cover Mode and Glass Mode into ONE connected system.
 * Both modes share the same data store and context is preserved during toggles.
 * 
 * Key features:
 * - Single source of truth (Zustand store)
 * - Seamless toggle transition with context preservation
 * - Navigation sync between modes
 * - Entity selection sync
 * - Shared components (Header, Sidebar, SlideToConfirm, etc.)
 * - URL structure preserves mode AND context
 */

import React, { useEffect, useCallback, useMemo } from 'react';
// Lighter animation - only import what we need
import { motion, AnimatePresence } from 'framer-motion';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { springConfig } from '@/lib/animations';
import { 
  usePIVTStore, 
  useMode, 
  useActiveSection, 
  useSelectedDeal,
  ActiveSection 
} from '@/stores/pivtStore';

// Shared components
import {
  HeaderModeToggle,
  DynamicIsland,
  ActivityRail,
  useDynamicIsland,
  AgentStatusDot,
  EntityInspector,
} from './shared';

// Cover mode components
import { CommandCenterCover } from './cover/CommandCenterCover';
import { DealsCover } from './cover/DealsCover';
import { WaterfallCover } from './cover/WaterfallCover';
import { StakeholdersCoverEnhanced } from './cover/StakeholdersCoverEnhanced';
import { DocumentsCover } from './cover/DocumentsCover';
import { EscrowCover } from './cover/EscrowCover';
import { ApprovalsCoverEnhanced } from './cover/ApprovalsCoverEnhanced';
import { NotificationsCover } from './cover/NotificationsCover';
import { ReportsCover } from './cover/ReportsCover';
import { AuditCover } from './cover/AuditCover';
import { SettingsCover } from './cover/SettingsCover';
import { MessagesCover } from './cover/MessagesCover';
import { TimelineCover } from './cover/TimelineCover';
import { PaymentHistoryCover } from './cover/PaymentHistoryCover';
import { TeamRolesCover } from './cover/TeamRolesCover';
import { IntegrationsCover } from './cover/IntegrationsCover';
import { AutonomyCover } from './cover/AutonomyCover';
import { AuditLogCover } from './cover/AuditLogCover';
import { NotificationsCoverEnhanced } from './cover/NotificationsCoverEnhanced';
import { ReportsCoverEnhanced } from './cover/ReportsCoverEnhanced';
import { WaterfallCoverEnhanced } from './cover/WaterfallCoverEnhanced';
import { DocumentsCoverEnhanced } from './cover/DocumentsCoverEnhanced';
import { StakeholdersCoverFull } from './cover/StakeholdersCoverFull';

// Advanced Tools Components (Unified UI)
import { DealWorkspaceCover } from './cover/DealWorkspaceCover';
import { CapTableCover } from './cover/CapTableCover';
import { DocumentIngestionCover } from './cover/DocumentIngestionCover';
import { WaterfallCalculatorCover } from './cover/WaterfallCalculatorCover';
import { DealOntologyCover } from './cover/DealOntologyCover';
import { EnterpriseCommandCover } from './cover/EnterpriseCommandCover';
import { DemoModeCover } from './cover/DemoModeCover';
import { PaymentsCover } from './cover/PaymentsCover';

// Glass mode components
import { OntologyGraphGlass } from './glass/OntologyGraphGlass';
import { OntologyGraphGlassEnhanced } from './glass/OntologyGraphGlassEnhanced';
import { WaterfallGlass } from './glass/WaterfallGlass';
import { StakeholdersGlassEnhanced } from './glass/StakeholdersGlassEnhanced';
import { AdvancedToolsGlassOntology } from './glass/AdvancedToolsGlassOntology';

// Legacy integrated components (lazy loaded)
const DealWorkspaceEmbed = React.lazy(() => import('@/pages/DealWorkspace'));
const EnterpriseCommandEmbed = React.lazy(() => import('@/pages/EnterpriseCommandCenter'));
const DocumentIngestionEmbed = React.lazy(() => import('@/pages/DocumentIngestionPage'));
const CapTableEmbed = React.lazy(() => import('@/pages/CapTableViewer'));
const WaterfallCalculatorEmbed = React.lazy(() => import('@/pages/WaterfallCalculatorPage'));
const DealOntologyEmbed = React.lazy(() => import('@/pages/DealOntologyPage'));
const DemoModeEmbed = React.lazy(() => import('@/pages/DemoMode'));
const PaymentsEmbed = React.lazy(() => import('@/pages/Payments'));
const RecipientEmbed = React.lazy(() => import('@/pages/RecipientDashboard'));
const LPPortalEmbed = React.lazy(() => import('@/pages/treasury/LPPortal'));
// SMB sections removed
const TrialSignupEmbed = React.lazy(() => import('@/pages/trial/TrialSignup'));
const KYCOnboardingEmbed = React.lazy(() => import('@/pages/KYCOnboarding'));
const CollectEmbed = React.lazy(() => import('@/pages/CollectPage'));
const MCPIntegrationsCover = React.lazy(() => import('./cover/MCPIntegrationsCover'));
const GlassCockpitEmbed = React.lazy(() => import('@/pages/PIVTGlass2'));

// Global search
import { GlobalSearch } from './GlobalSearch';

// Icons
import { Search, Bell, Settings, Layers, ExternalLink, Upload } from 'lucide-react';

// Data Upload
import { DataUpload } from './DataUpload';

// Types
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
  status: 'idle' | 'working' | 'complete' | 'error' | 'ready';
  progress: number;
  message?: string;
}

type AgentType = 'diligence' | 'compliance' | 'paying';

export const PIVTCompleteUnified: React.FC = () => {
  // URL params for mode and section
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  
  // Store state
  const mode = useMode();
  const activeSection = useActiveSection();
  const selectedDeal = useSelectedDeal();
  const {
    setMode,
    toggleMode,
    setActiveSection,
    setSelectedDealId,
    searchOpen,
    setSearchOpen,
    selectedEntity,
    inspectorOpen,
  } = usePIVTStore();
  
  // Dynamic Island state
  const dynamicIsland = useDynamicIsland();
  
  // Agent state (local for now, could be moved to store)
  const [agents] = React.useState<Record<AgentType, AgentState>>({
    diligence: { status: 'complete', progress: 100 },
    compliance: { status: 'complete', progress: 100 },
    paying: { status: 'ready', progress: 100 },
  });
  
  // Notification count
  const [unreadCount] = React.useState(3);
  
  // Data upload modal
  const [showDataUpload, setShowDataUpload] = React.useState(false);
  
  // Activity rail data
  const activities = usePIVTStore((state) => state.activities);

  // Force reset to command center on initial load if no section specified in URL
  useEffect(() => {
    const urlSection = searchParams.get('section');
    if (!urlSection) {
      setActiveSection('command');
    }
  }, []); // Only run once on mount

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
        { id: 'payment-history', label: 'Payment History', icon: '◆' },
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
      label: 'Advanced Tools',
      items: [
        { id: 'workspace', label: 'Deal Workspace', icon: '⬡', hasOntologyView: true },
        { id: 'enterprise', label: 'Enterprise Command', icon: '⎔', hasOntologyView: true },
        { id: 'ingest', label: 'Document Ingestion', icon: '⇥', hasOntologyView: true },
        { id: 'cap-table', label: 'Cap Table', icon: '⊞', hasOntologyView: true },
        { id: 'waterfall-calc', label: 'Waterfall Calculator', icon: '⊟', hasOntologyView: true },
        { id: 'deal-ontology', label: 'Deal Ontology', icon: '◉', hasOntologyView: true },
        { id: 'demo-mode', label: 'Demo Mode', icon: '▶', hasOntologyView: true },
        { id: 'payments-mgmt', label: 'Payments', icon: '₿', hasOntologyView: true },
      ]
    },
    {
      label: 'Portals',
      items: [
        { id: 'recipient', label: 'Recipient Dashboard', icon: '⭐', hasOntologyView: true },
        { id: 'lp-portal', label: 'LP Portal', icon: '🏦', hasOntologyView: true },
      ]
    },

    {
      label: 'Onboarding',
      items: [
        { id: 'trial', label: 'Trial Signup', icon: '🚀', hasOntologyView: true },
        { id: 'kyc-onboarding', label: 'KYC Onboarding', icon: '📋', hasOntologyView: true },
        { id: 'collect', label: 'Data Collection', icon: '📥', hasOntologyView: true },
      ]
    },
    {
      label: 'MCP Agents',
      items: [
        { id: 'mcp-integrations', label: 'MCP Integrations', icon: '🤖', hasOntologyView: true },
        { id: 'glass-cockpit', label: 'Glass Cockpit', icon: '🚀', hasOntologyView: true },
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

  // Sync mode from URL on mount and when URL changes
  useEffect(() => {
    const urlMode = searchParams.get('mode');
    const urlSection = searchParams.get('section') as ActiveSection;
    
    // Always sync mode from URL
    if (urlMode === 'glass') {
      setMode('glass');
    } else if (urlMode === 'cover' || !urlMode) {
      // Only set to cover if explicitly set or not specified
      // Don't override if already in glass mode from store
    }
    
    // Sync section from URL
    if (urlSection && urlSection !== activeSection) {
      setActiveSection(urlSection);
    }
  }, [searchParams]);

  // Update URL when mode or section changes
  const updateURL = useCallback((newMode: string, newSection: string) => {
    const newParams = new URLSearchParams(searchParams);
    
    if (newMode === 'glass') {
      newParams.set('mode', 'glass');
    } else {
      newParams.delete('mode');
    }
    
    if (newSection !== 'command') {
      newParams.set('section', newSection);
    } else {
      newParams.delete('section');
    }
    
    setSearchParams(newParams, { replace: true });
  }, [searchParams, setSearchParams]);

  // Handle mode toggle with URL sync
  const handleToggleMode = useCallback(() => {
    const newMode = mode === 'cover' ? 'glass' : 'cover';
    toggleMode();
    updateURL(newMode, activeSection);
  }, [mode, activeSection, toggleMode, updateURL]);

  // Handle section change with URL sync
  const handleSectionChange = useCallback((section: ActiveSection) => {
    setActiveSection(section);
    updateURL(mode, section);
  }, [mode, setActiveSection, updateURL]);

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
        handleToggleMode();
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
  }, [handleToggleMode, setSearchOpen]);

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
    // Advanced Tools sections
    const advancedToolsSections = ['workspace', 'enterprise', 'ingest', 'cap-table', 'waterfall-calc', 'deal-ontology', 'demo-mode', 'payments-mgmt'];
    
    // Check mode from both store and URL params (URL takes precedence for initial render)
    const urlMode = searchParams.get('mode');
    const urlSection = searchParams.get('section');
    const effectiveMode = urlMode === 'glass' ? 'glass' : mode;
    const effectiveSection = urlSection || activeSection;
    
    // Debug logging
    console.log('[PIVT] renderContent called:', { activeSection, effectiveSection, mode, effectiveMode, urlMode, urlSection, isAdvancedTool: advancedToolsSections.includes(effectiveSection) });
    
    // In Glass mode, Advanced Tools get specialized ontology views
    if (effectiveMode === 'glass' && advancedToolsSections.includes(effectiveSection)) {
      console.log('[PIVT] Rendering Glass Ontology for Advanced Tool:', effectiveSection);
      return (
        <AdvancedToolsGlassOntology 
          section={effectiveSection as any} 
          selectedDeal={selectedDeal?.id || 'atlas'} 
          onNavigate={(section) => setActiveSection(section as ActiveSection)} 
        />
      );
    }
    
    // In Cover mode, Advanced Tools render their Cover components
    if (advancedToolsSections.includes(activeSection)) {
      console.log('[PIVT] Rendering Cover for Advanced Tool:', activeSection);
      // Always render Cover components for Advanced Tools with error boundary
      const renderAdvancedTool = () => {
        switch (activeSection) {
          case 'workspace':
            return <DealWorkspaceCover selectedDeal={selectedDeal?.id || 'atlas'} onSelectDeal={setSelectedDealId} formatAmount={formatAmount} statusColor={statusColor} onNavigate={(section) => setActiveSection(section as ActiveSection)} />;
          case 'enterprise':
            return <EnterpriseCommandCover selectedDeal={selectedDeal?.id || 'atlas'} onSelectDeal={setSelectedDealId} formatAmount={formatAmount} statusColor={statusColor} onNavigate={(section) => setActiveSection(section as ActiveSection)} />;
          case 'ingest':
            return <DocumentIngestionCover selectedDeal={selectedDeal?.id || 'atlas'} onSelectDeal={setSelectedDealId} formatAmount={formatAmount} statusColor={statusColor} onNavigate={(section) => setActiveSection(section as ActiveSection)} />;
          case 'cap-table':
            return <CapTableCover selectedDeal={selectedDeal?.id || 'atlas'} onSelectDeal={setSelectedDealId} formatAmount={formatAmount} statusColor={statusColor} onNavigate={(section) => setActiveSection(section as ActiveSection)} />;
          case 'waterfall-calc':
            return <WaterfallCalculatorCover selectedDeal={selectedDeal?.id || 'atlas'} onSelectDeal={setSelectedDealId} formatAmount={formatAmount} statusColor={statusColor} onNavigate={(section) => setActiveSection(section as ActiveSection)} />;
          case 'deal-ontology':
            return <DealOntologyCover selectedDeal={selectedDeal?.id || 'atlas'} onSelectDeal={setSelectedDealId} formatAmount={formatAmount} statusColor={statusColor} onNavigate={(section) => setActiveSection(section as ActiveSection)} />;
          case 'demo-mode':
            return <DemoModeCover selectedDeal={selectedDeal?.id || 'atlas'} onSelectDeal={setSelectedDealId} formatAmount={formatAmount} statusColor={statusColor} onNavigate={(section) => setActiveSection(section as ActiveSection)} />;
          case 'payments-mgmt':
            return <PaymentsCover selectedDeal={selectedDeal?.id || 'atlas'} onSelectDeal={setSelectedDealId} formatAmount={formatAmount} statusColor={statusColor} onNavigate={(section) => setActiveSection(section as ActiveSection)} />;
          default:
            return null;
        }
      };
      
      const component = renderAdvancedTool();
      if (component) {
        return (
          <React.Suspense fallback={
            <div className="flex items-center justify-center h-full">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black"></div>
            </div>
          }>
            {component}
          </React.Suspense>
        );
      }
    }
    
    // In Glass Mode, show section-specific ontology views
    if (effectiveMode === 'glass') {
      // Standard sections
      switch (activeSection) {
        case 'waterfall':
          return <WaterfallGlass selectedDeal={selectedDeal?.id || 'atlas'} formatAmount={formatAmount} />;
        case 'stakeholders':
          return <StakeholdersGlassEnhanced selectedDeal={selectedDeal?.id || 'atlas'} formatAmount={formatAmount} />;
        case 'command':
        case 'deals':
        case 'documents':
        case 'escrow':
        default:
          return <OntologyGraphGlassEnhanced selectedDeal={selectedDeal?.id || 'atlas'} onNavigate={(section) => setActiveSection(section as ActiveSection)} />;
      }
    }

    // Cover Mode sections
    switch (activeSection) {
      case 'command':
        return <CommandCenterCover selectedDeal={selectedDeal?.id || 'atlas'} agents={agents} formatAmount={formatAmount} />;
      case 'deals':
        return <DealsCover selectedDeal={selectedDeal?.id || 'atlas'} onSelectDeal={setSelectedDealId} formatAmount={formatAmount} statusColor={statusColor} />;
      case 'waterfall':
        return <WaterfallCoverEnhanced selectedDeal={selectedDeal?.id || 'atlas'} formatAmount={formatAmount} statusColor={statusColor} />;
      case 'stakeholders':
        return <StakeholdersCoverFull formatAmount={formatAmount} statusColor={statusColor} />;
      case 'documents':
        return <DocumentsCoverEnhanced statusColor={statusColor} />;
      case 'escrow':
        return <EscrowCover formatAmount={formatAmount} statusColor={statusColor} />;
      case 'approvals':
        return <ApprovalsCoverEnhanced formatAmount={formatAmount} />;
      case 'notifications':
        return <NotificationsCoverEnhanced />;
      case 'messages':
        return <MessagesCover />;
      case 'timeline':
        return <TimelineCover />;
      case 'payment-history':
        return <PaymentHistoryCover formatAmount={formatAmount} />;
      case 'reports':
        return <ReportsCoverEnhanced />;
      case 'audit':
        return <AuditLogCover />;
      case 'team':
        return <TeamRolesCover />;
      case 'integrations':
        return <IntegrationsCover />;
      case 'autonomy':
        return <AutonomyCover />;
      // Advanced Tools sections are handled at the top of renderContent()
      case 'recipient':
        return (
          <React.Suspense fallback={<div className="flex items-center justify-center h-full"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black"></div></div>}>
            <div className="h-full overflow-auto bg-[#0a0a0a] rounded-2xl">
              <RecipientEmbed />
            </div>
          </React.Suspense>
        );
      case 'lp-portal':
        return (
          <React.Suspense fallback={<div className="flex items-center justify-center h-full"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black"></div></div>}>
            <div className="h-full overflow-auto bg-[#0a0a0a] rounded-2xl">
              <LPPortalEmbed />
            </div>
          </React.Suspense>
        );

      case 'trial':
        return (
          <React.Suspense fallback={<div className="flex items-center justify-center h-full"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black"></div></div>}>
            <div className="h-full overflow-auto bg-[#0a0a0a] rounded-2xl">
              <TrialSignupEmbed />
            </div>
          </React.Suspense>
        );
      case 'kyc-onboarding':
        return (
          <React.Suspense fallback={<div className="flex items-center justify-center h-full"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black"></div></div>}>
            <div className="h-full overflow-auto bg-[#0a0a0a] rounded-2xl">
              <KYCOnboardingEmbed />
            </div>
          </React.Suspense>
        );
      case 'collect':
        return (
          <React.Suspense fallback={<div className="flex items-center justify-center h-full"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black"></div></div>}>
            <div className="h-full overflow-auto bg-[#0a0a0a] rounded-2xl">
              <CollectEmbed />
            </div>
          </React.Suspense>
        );
      case 'mcp-integrations':
        return (
          <React.Suspense fallback={<div className="flex items-center justify-center h-full"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black"></div></div>}>
            <MCPIntegrationsCover />
          </React.Suspense>
        );
      case 'glass-cockpit':
        return (
          <React.Suspense fallback={<div className="flex items-center justify-center h-full"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black"></div></div>}>
            <GlassCockpitEmbed />
          </React.Suspense>
        );
      default:
        return <CommandCenterCover selectedDeal={selectedDeal?.id || 'atlas'} agents={agents} formatAmount={formatAmount} />;
    }
  };

  const isCover = mode === 'cover';

  return (
    <div
      data-view-mode={mode}
      className={`min-h-screen transition-colors duration-300 ${
        isCover ? 'bg-[#F5F5F7]' : 'bg-[#0B0B0B]'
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
        viewMode={mode}
      />

      {/* Entity Inspector Panel */}
      <EntityInspector />

      <div className="flex h-screen">
        {/* Sidebar */}
        <motion.aside
          initial={{ x: -280 }}
          animate={{ x: 0 }}
          transition={springConfig.standard}
          className={`w-[280px] flex-shrink-0 border-r overflow-y-auto ${
            isCover
              ? 'bg-white/80 backdrop-blur-xl border-black/5'
              : 'bg-[#111111] border-white/10'
          }`}
        >
          {/* Logo */}
          <div className="p-6 pb-4">
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                  isCover ? 'bg-black' : 'bg-white'
                }`}
              >
                <span
                  className={`text-lg font-bold ${
                    isCover ? 'text-white' : 'text-black'
                  }`}
                >
                  P
                </span>
              </div>
              <div>
                <h1
                  className={`text-lg font-semibold ${
                    isCover ? 'text-black' : 'text-white'
                  }`}
                >
                  PIVT
                </h1>
                <p
                  className={`text-xs ${
                    isCover ? 'text-black/60' : 'text-white/40'
                  }`}
                >
                  Disbursement Platform
                </p>
              </div>
            </div>
          </div>

          {/* Agent Status (Cover Mode only) */}
          {isCover && (
            <div className="px-6 py-3 border-y border-black/5">
              <p className="text-[10px] uppercase tracking-wider text-black/60 mb-2">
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
                  className={`text-[10px] uppercase tracking-wider mb-2 px-3 font-semibold ${
                    isCover ? 'text-black/60' : 'text-white/80'
                  }`}
                >
                  {section.label}
                </p>
                <div className="space-y-1">
                  {section.items.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => handleSectionChange(item.id)}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-all ${
                        activeSection === item.id
                          ? isCover
                            ? 'bg-blue-500/20 text-blue-900 backdrop-blur-sm border border-blue-500/30'
                            : 'bg-blue-500/30 text-white font-semibold backdrop-blur-sm border border-blue-400/40'
                          : isCover
                          ? 'text-black/60 hover:bg-blue-500/10 hover:text-blue-800'
                          : 'text-white/90 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className={`text-lg ${isCover ? 'text-black' : 'text-white'}`}>{item.icon}</span>
                        <span className={`text-[13px] font-medium ${isCover ? 'text-black' : 'text-white'}`}>{item.label}</span>
                        {/* Ontology indicator */}
                        {item.hasOntologyView && !isCover && (
                          <Layers className="w-3 h-3 text-[#05F4B7]" />
                        )}
                      </div>
                      {item.badge && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                            activeSection === item.id
                              ? 'bg-white/20 text-white'
                              : isCover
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

          {/* Quick Links to Full Views (Glass Mode) */}
          {!isCover && (
            <div className="px-4 py-3 border-t border-white/10">
              <p className="text-[10px] uppercase tracking-wider text-white/80 mb-2 px-3 font-semibold">
                Full Ontology Views
              </p>
              <div className="space-y-1">
                <button
                  onClick={openFullOntology}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-white/90 hover:bg-white/10 hover:text-white transition-colors"
                >
                  <span className="text-xs text-white">Full Ontology Graph</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
                <button
                  onClick={openFullWaterfall}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-white/90 hover:bg-white/10 hover:text-white transition-colors"
                >
                  <span className="text-xs text-white">Waterfall Detail</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
                <button
                  onClick={openFullKYC}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-white/90 hover:bg-white/10 hover:text-white transition-colors"
                >
                  <span className="text-xs text-white">KYC Management</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
              </div>
            </div>
          )}

          {/* Mode Toggle in Sidebar */}
          <div className={`p-4 mt-auto border-t ${isCover ? 'border-black/5' : 'border-white/10'}`}>
            <HeaderModeToggle className="w-full justify-center" />
            <p className={`text-[10px] text-center mt-2 ${isCover ? 'text-black/50' : 'text-white/30'}`}>
              Press ⌘G to toggle
            </p>
          </div>
        </motion.aside>

        {/* Main Content */}
        <main className={`flex-1 overflow-y-auto ${inspectorOpen ? 'mr-[400px]' : ''}`}>
          {/* Header */}
          <header
            className={`sticky top-0 z-30 px-8 py-4 border-b backdrop-blur-xl ${
              isCover
                ? 'bg-white/80 border-black/5'
                : 'bg-[#0B0B0B]/80 border-white/10'
            }`}
          >
            <div className="flex items-center justify-between">
              {/* Search */}
              <button
                onClick={() => setSearchOpen(true)}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-xl transition-colors ${
                  isCover
                    ? 'bg-black/5 hover:bg-black/10'
                    : 'bg-white/5 hover:bg-white/10'
                }`}
              >
                <Search
                  className={`w-4 h-4 ${
                    isCover ? 'text-black/60' : 'text-white/40'
                  }`}
                />
                <span
                  className={`text-[13px] ${
                    isCover ? 'text-black/60' : 'text-white/40'
                  }`}
                >
                  Search deals, stakeholders...
                </span>
                <kbd
                  className={`px-2 py-0.5 rounded text-[11px] font-mono ${
                    isCover
                      ? 'bg-black/10 text-black/60'
                      : 'bg-white/10 text-white/40'
                  }`}
                >
                  ⌘K
                </kbd>
              </button>

              {/* Right actions */}
              <div className="flex items-center gap-3">
                {/* Mode Toggle in Header */}
                <HeaderModeToggle />

                {/* Full Ontology Button (Glass Mode) */}
                {!isCover && (
                  <button
                    onClick={openFullOntology}
                    className="flex items-center gap-2 px-3 py-2 bg-[#05F4B7]/10 border border-[#05F4B7]/20 rounded-xl text-[#05F4B7] text-xs hover:bg-[#05F4B7]/20 transition-colors"
                  >
                    <Layers className="w-4 h-4" />
                    <span>Full Ontology</span>
                    <kbd className="px-1.5 py-0.5 bg-[#05F4B7]/20 rounded text-[10px]">⌘O</kbd>
                  </button>
                )}

                {/* Notifications */}
                <button
                  className={`relative w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
                    isCover
                      ? 'hover:bg-black/5'
                      : 'hover:bg-white/5'
                  }`}
                >
                  <Bell
                    className={`w-5 h-5 ${
                      isCover ? 'text-black/60' : 'text-white/60'
                    }`}
                  />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#FF3B30] text-white text-[10px] font-medium flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {/* Data Upload */}
                <button
                  onClick={() => setShowDataUpload(true)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl transition-colors ${
                    isCover
                      ? 'bg-black/5 hover:bg-black/10 text-black/80'
                      : 'bg-white/5 hover:bg-white/10 text-white/80'
                  }`}
                >
                  <Upload className="w-4 h-4" />
                  <span className="text-xs font-medium">Import Data</span>
                </button>

                {/* Settings */}
                <button
                  className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
                    isCover
                      ? 'hover:bg-black/5'
                      : 'hover:bg-white/5'
                  }`}
                >
                  <Settings
                    className={`w-5 h-5 ${
                      isCover ? 'text-black/60' : 'text-white/60'
                    }`}
                  />
                </button>

                {/* User avatar */}
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#007AFF] to-[#00C853] flex items-center justify-center">
                  <span className="text-white text-sm font-medium text-black">SC</span>
                </div>
              </div>
            </div>
          </header>

          {/* Content */}
          <div className="p-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${mode}-${activeSection}`}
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
      {!isCover && <ActivityRail activities={activities} />}

      {/* Data Upload Modal */}
      <AnimatePresence>
        {showDataUpload && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
            onClick={() => setShowDataUpload(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
            >
              <DataUpload onClose={() => setShowDataUpload(false)} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default PIVTCompleteUnified;
