import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { springConfig } from '@/lib/animations';
import { 
  Search, X, FileText, Users, DollarSign, Clock, ChevronRight, 
  Plus, Eye, Zap, Settings, ArrowRight, Command, Sparkles
} from 'lucide-react';
import type { ViewMode } from './PIVTComplete';

interface SearchResult {
  id: string;
  type: 'deal' | 'stakeholder' | 'document' | 'payment' | 'action' | 'ghost';
  title: string;
  subtitle?: string;
  icon?: string;
  shortcut?: string;
  action?: () => void;
}

interface GlobalSearchProps {
  isOpen: boolean;
  onClose: () => void;
  viewMode: ViewMode;
  onNavigate?: (section: string) => void;
  onToggleMode?: () => void;
}

export const GlobalSearch: React.FC<GlobalSearchProps> = ({
  isOpen,
  onClose,
  viewMode,
  onNavigate,
  onToggleMode,
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [activeTab, setActiveTab] = useState<'all' | 'actions' | 'search'>('all');
  const inputRef = useRef<HTMLInputElement>(null);

  // Quick Actions
  const quickActions: SearchResult[] = [
    { 
      id: 'qa1', 
      type: 'action', 
      title: 'New Deal', 
      subtitle: 'Create a new deal', 
      icon: '➕',
      shortcut: '⌘N',
      action: () => { onNavigate?.('deals'); onClose(); }
    },
    { 
      id: 'qa2', 
      type: 'action', 
      title: 'Toggle Glass Mode', 
      subtitle: viewMode === 'cover' ? 'Switch to Glass Mode' : 'Switch to Cover Mode', 
      icon: '🔮',
      shortcut: '⌘G',
      action: () => { onToggleMode?.(); onClose(); }
    },
    { 
      id: 'qa3', 
      type: 'action', 
      title: 'View Pending Approvals', 
      subtitle: '2 items waiting', 
      icon: '⏳',
      action: () => { onNavigate?.('approvals'); onClose(); }
    },
    { 
      id: 'qa4', 
      type: 'action', 
      title: 'Open Full Ontology', 
      subtitle: 'View complete graph', 
      icon: '🌐',
      shortcut: '⌘O',
      action: () => { window.location.href = '/ontology'; }
    },
    { 
      id: 'qa5', 
      type: 'action', 
      title: 'Generate Closing Statement', 
      subtitle: 'Export deal summary', 
      icon: '📊',
      action: () => { console.log('Generate closing statement'); onClose(); }
    },
  ];

  // Ghost Tracks - Context-aware suggestions
  const ghostTracks: SearchResult[] = [
    { 
      id: 'gt1', 
      type: 'ghost', 
      title: 'Review Thornwood Holdings KYC', 
      subtitle: 'Flagged by Compliance Agent', 
      icon: '👻',
      action: () => { onNavigate?.('stakeholders'); onClose(); }
    },
    { 
      id: 'gt2', 
      type: 'ghost', 
      title: 'Approve $45M to First National Bank', 
      subtitle: 'Ready for approval', 
      icon: '👻',
      action: () => { onNavigate?.('approvals'); onClose(); }
    },
  ];

  // Mock search data
  const searchData: SearchResult[] = [
    { id: 'd1', type: 'deal', title: 'Project ATLAS', subtitle: '$142.5M · M&A', icon: '◫' },
    { id: 'd2', type: 'deal', title: 'Project BEACON', subtitle: '$89M · Credit', icon: '◫' },
    { id: 'd3', type: 'deal', title: 'Project CIPHER', subtitle: '$215M · M&A', icon: '◫' },
    { id: 's1', type: 'stakeholder', title: 'Apex Capital', subtitle: 'Buyer · Verified', icon: '◎' },
    { id: 's2', type: 'stakeholder', title: 'Meridian Partners', subtitle: 'Seller Rep · Verified', icon: '◎' },
    { id: 's3', type: 'stakeholder', title: 'Thornwood Holdings', subtitle: 'Shareholder · Pending KYC', icon: '◎' },
    { id: 's4', type: 'stakeholder', title: 'Sarah Chen', subtitle: 'Deal Lead · Internal', icon: '◎' },
    { id: 's5', type: 'stakeholder', title: 'Mike Ross', subtitle: 'Approver · Internal', icon: '◎' },
    { id: 'doc1', type: 'document', title: 'Stock Purchase Agreement', subtitle: '127 pages · Executed', icon: '◳' },
    { id: 'doc2', type: 'document', title: 'Escrow Agreement', subtitle: '34 pages · Executed', icon: '◳' },
    { id: 'doc3', type: 'document', title: 'Funds Flow Memo', subtitle: '12 pages · Draft', icon: '◳' },
    { id: 'p1', type: 'payment', title: '$45M to First National Bank', subtitle: 'Pending approval', icon: '◆' },
    { id: 'p2', type: 'payment', title: '$2.5M to Kirkland & Ellis', subtitle: 'Pending approval', icon: '◆' },
  ];

  // Filter results based on query and tab
  useEffect(() => {
    if (query.trim() === '') {
      // Show quick actions and ghost tracks when no query
      if (activeTab === 'actions') {
        setResults(quickActions);
      } else if (activeTab === 'search') {
        setResults(searchData.slice(0, 6));
      } else {
        setResults([...ghostTracks, ...quickActions.slice(0, 3), ...searchData.slice(0, 3)]);
      }
    } else {
      // Search across all data
      const allData = [...quickActions, ...searchData];
      const filtered = allData.filter(
        (item) =>
          item.title.toLowerCase().includes(query.toLowerCase()) ||
          item.subtitle?.toLowerCase().includes(query.toLowerCase())
      );
      setResults(filtered);
    }
    setSelectedIndex(0);
  }, [query, activeTab]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
      setQuery('');
      setActiveTab('all');
    }
  }, [isOpen]);

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          setSelectedIndex((prev) => Math.min(prev + 1, results.length - 1));
          break;
        case 'ArrowUp':
          e.preventDefault();
          setSelectedIndex((prev) => Math.max(prev - 1, 0));
          break;
        case 'Enter':
          e.preventDefault();
          if (results[selectedIndex]) {
            handleSelect(results[selectedIndex]);
          }
          break;
        case 'Escape':
          e.preventDefault();
          onClose();
          break;
        case 'Tab':
          e.preventDefault();
          setActiveTab(prev => {
            if (prev === 'all') return 'actions';
            if (prev === 'actions') return 'search';
            return 'all';
          });
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, results, selectedIndex]);

  const handleSelect = (result: SearchResult) => {
    if (result.action) {
      result.action();
    } else {
      console.log('Selected:', result);
      // Navigate based on type
      if (result.type === 'deal') {
        onNavigate?.('deals');
      } else if (result.type === 'stakeholder') {
        onNavigate?.('stakeholders');
      } else if (result.type === 'document') {
        onNavigate?.('documents');
      } else if (result.type === 'payment') {
        onNavigate?.('approvals');
      }
      onClose();
    }
  };

  const getTypeIcon = (type: SearchResult['type']) => {
    switch (type) {
      case 'deal':
        return <DollarSign className="w-4 h-4" />;
      case 'stakeholder':
        return <Users className="w-4 h-4" />;
      case 'document':
        return <FileText className="w-4 h-4" />;
      case 'payment':
        return <DollarSign className="w-4 h-4" />;
      case 'action':
        return <Zap className="w-4 h-4" />;
      case 'ghost':
        return <Sparkles className="w-4 h-4" />;
    }
  };

  const getTypeLabel = (type: SearchResult['type']) => {
    switch (type) {
      case 'deal': return 'Deals';
      case 'stakeholder': return 'Stakeholders';
      case 'document': return 'Documents';
      case 'payment': return 'Payments';
      case 'action': return 'Quick Actions';
      case 'ghost': return 'Suggested for You';
    }
  };

  const getTypeColor = (type: SearchResult['type']) => {
    switch (type) {
      case 'ghost': return viewMode === 'cover' ? 'text-purple-500' : 'text-purple-400';
      case 'action': return viewMode === 'cover' ? 'text-blue-500' : 'text-blue-400';
      default: return viewMode === 'cover' ? 'text-black/40' : 'text-white/40';
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
            onClick={onClose}
          />

          {/* Search modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -20 }}
            transition={springConfig.standard}
            className="fixed top-[15%] left-1/2 -translate-x-1/2 w-full max-w-2xl z-50"
          >
            <div
              className={`rounded-2xl shadow-2xl overflow-hidden ${
                viewMode === 'cover'
                  ? 'bg-white'
                  : 'bg-[#1A1A1A] border border-white/10'
              }`}
            >
              {/* Search input */}
              <div
                className={`flex items-center gap-4 px-6 py-4 border-b ${
                  viewMode === 'cover' ? 'border-black/5' : 'border-white/10'
                }`}
              >
                <Command
                  className={`w-5 h-5 ${
                    viewMode === 'cover' ? 'text-black/40' : 'text-white/40'
                  }`}
                />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search or type a command..."
                  className={`flex-1 bg-transparent outline-none text-[15px] ${
                    viewMode === 'cover'
                      ? 'text-black placeholder:text-black/40'
                      : 'text-white placeholder:text-white/40'
                  }`}
                />
                <button
                  onClick={onClose}
                  className={`p-1.5 rounded-lg transition-colors ${
                    viewMode === 'cover'
                      ? 'hover:bg-black/5'
                      : 'hover:bg-white/5'
                  }`}
                >
                  <X
                    className={`w-4 h-4 ${
                      viewMode === 'cover' ? 'text-black/40' : 'text-white/40'
                    }`}
                  />
                </button>
              </div>

              {/* Tabs */}
              <div className={`flex gap-1 px-4 py-2 border-b ${
                viewMode === 'cover' ? 'border-black/5' : 'border-white/10'
              }`}>
                {(['all', 'actions', 'search'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      activeTab === tab
                        ? viewMode === 'cover'
                          ? 'bg-black text-white'
                          : 'bg-white text-black'
                        : viewMode === 'cover'
                          ? 'text-black/60 hover:bg-black/5'
                          : 'text-white/60 hover:bg-white/5'
                    }`}
                  >
                    {tab === 'all' ? 'All' : tab === 'actions' ? 'Actions' : 'Search'}
                  </button>
                ))}
              </div>

              {/* Results */}
              <div className="max-h-[400px] overflow-y-auto">
                {results.length === 0 ? (
                  <div
                    className={`px-6 py-8 text-center ${
                      viewMode === 'cover' ? 'text-black/40' : 'text-white/40'
                    }`}
                  >
                    <p className="text-sm">No results found for "{query}"</p>
                  </div>
                ) : (
                  <div className="py-2">
                    {/* Group results by type */}
                    {['ghost', 'action', 'deal', 'stakeholder', 'document', 'payment'].map(
                      (type) => {
                        const typeResults = results.filter((r) => r.type === type);
                        if (typeResults.length === 0) return null;

                        return (
                          <div key={type} className="mb-2">
                            <p
                              className={`px-6 py-2 text-[10px] uppercase tracking-wider flex items-center gap-2 ${getTypeColor(type as SearchResult['type'])}`}
                            >
                              {type === 'ghost' && <Sparkles className="w-3 h-3" />}
                              {type === 'action' && <Zap className="w-3 h-3" />}
                              {getTypeLabel(type as SearchResult['type'])}
                            </p>
                            {typeResults.map((result) => {
                              const index = results.indexOf(result);
                              return (
                                <button
                                  key={result.id}
                                  onClick={() => handleSelect(result)}
                                  onMouseEnter={() => setSelectedIndex(index)}
                                  className={`w-full flex items-center justify-between px-6 py-3 transition-colors ${
                                    index === selectedIndex
                                      ? viewMode === 'cover'
                                        ? 'bg-black/5'
                                        : 'bg-white/5'
                                      : ''
                                  }`}
                                >
                                  <div className="flex items-center gap-4">
                                    <div
                                      className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                                        result.type === 'ghost'
                                          ? 'bg-purple-500/10'
                                          : result.type === 'action'
                                            ? 'bg-blue-500/10'
                                            : viewMode === 'cover'
                                              ? 'bg-black/5'
                                              : 'bg-white/5'
                                      }`}
                                    >
                                      <span className="text-lg">{result.icon}</span>
                                    </div>
                                    <div className="text-left">
                                      <p
                                        className={`text-[14px] font-medium ${
                                          viewMode === 'cover'
                                            ? 'text-black'
                                            : 'text-white'
                                        }`}
                                      >
                                        {result.title}
                                      </p>
                                      {result.subtitle && (
                                        <p
                                          className={`text-[12px] ${
                                            viewMode === 'cover'
                                              ? 'text-black/50'
                                              : 'text-white/50'
                                          }`}
                                        >
                                          {result.subtitle}
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    {result.shortcut && (
                                      <kbd
                                        className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
                                          viewMode === 'cover'
                                            ? 'bg-black/10 text-black/40'
                                            : 'bg-white/10 text-white/40'
                                        }`}
                                      >
                                        {result.shortcut}
                                      </kbd>
                                    )}
                                    <ArrowRight
                                      className={`w-4 h-4 ${
                                        viewMode === 'cover'
                                          ? 'text-black/20'
                                          : 'text-white/20'
                                      }`}
                                    />
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        );
                      }
                    )}
                  </div>
                )}
              </div>

              {/* Footer */}
              <div
                className={`px-6 py-3 border-t flex items-center justify-between ${
                  viewMode === 'cover'
                    ? 'border-black/5 bg-black/[0.02]'
                    : 'border-white/10 bg-white/[0.02]'
                }`}
              >
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1">
                    <kbd
                      className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
                        viewMode === 'cover'
                          ? 'bg-black/10 text-black/40'
                          : 'bg-white/10 text-white/40'
                      }`}
                    >
                      ↑↓
                    </kbd>
                    <span
                      className={`text-[11px] ${
                        viewMode === 'cover' ? 'text-black/40' : 'text-white/40'
                      }`}
                    >
                      Navigate
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <kbd
                      className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
                        viewMode === 'cover'
                          ? 'bg-black/10 text-black/40'
                          : 'bg-white/10 text-white/40'
                      }`}
                    >
                      ↵
                    </kbd>
                    <span
                      className={`text-[11px] ${
                        viewMode === 'cover' ? 'text-black/40' : 'text-white/40'
                      }`}
                    >
                      Select
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <kbd
                      className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
                        viewMode === 'cover'
                          ? 'bg-black/10 text-black/40'
                          : 'bg-white/10 text-white/40'
                      }`}
                    >
                      Tab
                    </kbd>
                    <span
                      className={`text-[11px] ${
                        viewMode === 'cover' ? 'text-black/40' : 'text-white/40'
                      }`}
                    >
                      Switch Tab
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <kbd
                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
                      viewMode === 'cover'
                        ? 'bg-black/10 text-black/40'
                        : 'bg-white/10 text-white/40'
                    }`}
                  >
                    esc
                  </kbd>
                  <span
                    className={`text-[11px] ${
                      viewMode === 'cover' ? 'text-black/40' : 'text-white/40'
                    }`}
                  >
                    Close
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
