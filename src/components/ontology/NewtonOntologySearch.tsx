/**
 * Newton Ontology Search
 * AI-powered search bar with intelligent recommendations for the ontology view
 */

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Command,
  Sparkles,
  Brain,
  ChevronRight,
  Clock,
  TrendingUp,
  Briefcase,
  Users,
  Shield,
  CreditCard,
  FileText,
  ArrowDownRight,
  AlertTriangle,
  Bot,
  Zap,
  Target,
  Filter,
  BarChart3,
  Activity,
  Eye,
  Link2,
  Hash,
  Calendar,
  DollarSign,
  CheckCircle,
  XCircle,
  HelpCircle,
  ArrowRight,
  Loader2,
  History,
  Star,
  Bookmark,
} from 'lucide-react';

// ═══════════════════════════════════════════════════════════════
// DESIGN TOKENS
// ═══════════════════════════════════════════════════════════════

const tokens = {
  colors: {
    bg: {
      void: '#05050A',
      deep: '#0A0A0F',
      surface: '#12121A',
      elevated: '#1A1A24',
      hover: '#22222E',
    },
    border: {
      subtle: 'rgba(255, 255, 255, 0.06)',
      default: 'rgba(255, 255, 255, 0.1)',
      focus: 'rgba(99, 102, 241, 0.5)',
    },
    text: {
      primary: '#FAFAFA',
      secondary: '#A1A1AA',
      tertiary: '#71717A',
      muted: '#52525B',
    },
    status: {
      success: '#10B981',
      warning: '#F59E0B',
      danger: '#EF4444',
      info: '#6366F1',
    },
    entity: {
      deal: '#3B82F6',
      stakeholder: '#EC4899',
      kyc: '#10B981',
      waterfall: '#F59E0B',
      payment: '#8B5CF6',
      document: '#14B8A6',
      agent: '#6366F1',
    },
    accent: {
      primary: '#6366F1',
      secondary: '#8B5CF6',
      gradient: 'linear-gradient(135deg, #6366F1, #8B5CF6)',
    },
  },
};

// ═══════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════

interface SearchResult {
  id: string;
  type: 'entity' | 'action' | 'query' | 'agent' | 'insight';
  title: string;
  subtitle?: string;
  category: string;
  icon: React.ReactNode;
  color: string;
  metadata?: Record<string, any>;
  action?: () => void;
}

interface SearchCategory {
  id: string;
  name: string;
  icon: React.ReactNode;
  queries: RecommendedQuery[];
}

interface RecommendedQuery {
  id: string;
  query: string;
  description: string;
  category: string;
  icon: React.ReactNode;
  color: string;
  tags?: string[];
  frequency?: 'popular' | 'trending' | 'new';
}

interface NewtonOntologySearchProps {
  isOpen: boolean;
  onClose: () => void;
  onSearch: (query: string) => void;
  onNavigate?: (path: string) => void;
}

// ═══════════════════════════════════════════════════════════════
// RECOMMENDED QUERIES DATA
// ═══════════════════════════════════════════════════════════════

const searchCategories: SearchCategory[] = [
  {
    id: 'deals',
    name: 'Deals',
    icon: <Briefcase size={14} />,
    queries: [
      {
        id: 'd1',
        query: 'Show all deals closing this week',
        description: 'View transactions with imminent closing dates',
        category: 'Deals',
        icon: <Calendar size={14} />,
        color: tokens.colors.entity.deal,
        tags: ['timeline', 'closing'],
        frequency: 'popular',
      },
      {
        id: 'd2',
        query: 'High-value deals over $50M',
        description: 'Filter deals by transaction value',
        category: 'Deals',
        icon: <DollarSign size={14} />,
        color: tokens.colors.entity.deal,
        tags: ['value', 'filter'],
      },
      {
        id: 'd3',
        query: 'Deals with pending document review',
        description: 'Transactions awaiting document verification',
        category: 'Deals',
        icon: <FileText size={14} />,
        color: tokens.colors.entity.deal,
        tags: ['documents', 'pending'],
        frequency: 'trending',
      },
      {
        id: 'd4',
        query: 'Show deal health scores below 70%',
        description: 'Identify at-risk transactions',
        category: 'Deals',
        icon: <Activity size={14} />,
        color: tokens.colors.status.warning,
        tags: ['health', 'risk'],
      },
    ],
  },
  {
    id: 'kyc',
    name: 'KYC & Compliance',
    icon: <Shield size={14} />,
    queries: [
      {
        id: 'k1',
        query: 'Pending KYC verifications',
        description: 'All stakeholders awaiting identity verification',
        category: 'KYC',
        icon: <Clock size={14} />,
        color: tokens.colors.entity.kyc,
        tags: ['pending', 'verification'],
        frequency: 'popular',
      },
      {
        id: 'k2',
        query: 'KYC expiring in 30 days',
        description: 'Verifications requiring renewal soon',
        category: 'KYC',
        icon: <AlertTriangle size={14} />,
        color: tokens.colors.status.warning,
        tags: ['expiring', 'renewal'],
        frequency: 'trending',
      },
      {
        id: 'k3',
        query: 'Blocked entities requiring action',
        description: 'Stakeholders with compliance issues',
        category: 'KYC',
        icon: <XCircle size={14} />,
        color: tokens.colors.status.danger,
        tags: ['blocked', 'action'],
      },
      {
        id: 'k4',
        query: 'OFAC screening results',
        description: 'View sanctions screening status',
        category: 'KYC',
        icon: <Shield size={14} />,
        color: tokens.colors.entity.kyc,
        tags: ['ofac', 'sanctions'],
      },
    ],
  },
  {
    id: 'stakeholders',
    name: 'Stakeholders',
    icon: <Users size={14} />,
    queries: [
      {
        id: 's1',
        query: 'Stakeholders with incomplete profiles',
        description: 'Parties missing required information',
        category: 'Stakeholders',
        icon: <HelpCircle size={14} />,
        color: tokens.colors.entity.stakeholder,
        tags: ['incomplete', 'profile'],
        frequency: 'popular',
      },
      {
        id: 's2',
        query: 'Top investors by deal volume',
        description: 'Most active investment parties',
        category: 'Stakeholders',
        icon: <TrendingUp size={14} />,
        color: tokens.colors.entity.stakeholder,
        tags: ['investors', 'volume'],
      },
      {
        id: 's3',
        query: 'New stakeholders this month',
        description: 'Recently added parties',
        category: 'Stakeholders',
        icon: <Star size={14} />,
        color: tokens.colors.entity.stakeholder,
        tags: ['new', 'recent'],
        frequency: 'new',
      },
    ],
  },
  {
    id: 'payments',
    name: 'Payments',
    icon: <CreditCard size={14} />,
    queries: [
      {
        id: 'p1',
        query: 'Payments awaiting approval',
        description: 'Transactions pending authorization',
        category: 'Payments',
        icon: <Clock size={14} />,
        color: tokens.colors.entity.payment,
        tags: ['pending', 'approval'],
        frequency: 'popular',
      },
      {
        id: 'p2',
        query: 'Failed payments requiring retry',
        description: 'Transactions that need reprocessing',
        category: 'Payments',
        icon: <XCircle size={14} />,
        color: tokens.colors.status.danger,
        tags: ['failed', 'retry'],
        frequency: 'trending',
      },
      {
        id: 'p3',
        query: 'Large payments over $1M',
        description: 'High-value transactions',
        category: 'Payments',
        icon: <DollarSign size={14} />,
        color: tokens.colors.entity.payment,
        tags: ['large', 'value'],
      },
      {
        id: 'p4',
        query: 'Payment velocity this week',
        description: 'Transaction throughput metrics',
        category: 'Payments',
        icon: <Activity size={14} />,
        color: tokens.colors.entity.payment,
        tags: ['velocity', 'metrics'],
      },
    ],
  },
  {
    id: 'agents',
    name: 'Agents & Automation',
    icon: <Bot size={14} />,
    queries: [
      {
        id: 'a1',
        query: 'Active agents and their status',
        description: 'View all running automation agents',
        category: 'Agents',
        icon: <Activity size={14} />,
        color: tokens.colors.entity.agent,
        tags: ['active', 'status'],
        frequency: 'popular',
      },
      {
        id: 'a2',
        query: 'Agent performance metrics',
        description: 'Automation efficiency and throughput',
        category: 'Agents',
        icon: <BarChart3 size={14} />,
        color: tokens.colors.entity.agent,
        tags: ['performance', 'metrics'],
      },
      {
        id: 'a3',
        query: 'Agents with errors today',
        description: 'Automations requiring attention',
        category: 'Agents',
        icon: <AlertTriangle size={14} />,
        color: tokens.colors.status.danger,
        tags: ['errors', 'attention'],
        frequency: 'trending',
      },
      {
        id: 'a4',
        query: 'Create new automation rule',
        description: 'Set up a new agent workflow',
        category: 'Agents',
        icon: <Zap size={14} />,
        color: tokens.colors.entity.agent,
        tags: ['create', 'new'],
        frequency: 'new',
      },
    ],
  },
  {
    id: 'insights',
    name: 'Insights & Analytics',
    icon: <BarChart3 size={14} />,
    queries: [
      {
        id: 'i1',
        query: 'Platform health overview',
        description: 'System-wide status and metrics',
        category: 'Insights',
        icon: <Activity size={14} />,
        color: tokens.colors.accent.primary,
        tags: ['health', 'overview'],
        frequency: 'popular',
      },
      {
        id: 'i2',
        query: 'Entity relationship map',
        description: 'Visualize connections between objects',
        category: 'Insights',
        icon: <Link2 size={14} />,
        color: tokens.colors.accent.primary,
        tags: ['relationships', 'map'],
      },
      {
        id: 'i3',
        query: 'Risk concentration analysis',
        description: 'Identify exposure patterns',
        category: 'Insights',
        icon: <Target size={14} />,
        color: tokens.colors.status.warning,
        tags: ['risk', 'analysis'],
      },
    ],
  },
];

// Flatten all queries for search
const allQueries = searchCategories.flatMap(cat => cat.queries);

// ═══════════════════════════════════════════════════════════════
// COMPONENT
// ═══════════════════════════════════════════════════════════════

export const NewtonOntologySearch: React.FC<NewtonOntologySearchProps> = ({
  isOpen,
  onClose,
  onSearch,
  onNavigate,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([
    'Pending KYC verifications',
    'Deals closing this week',
    'Payment status for Deal #142',
  ]);
  const inputRef = useRef<HTMLInputElement>(null);

  // Filter queries based on search input
  const filteredQueries = useMemo(() => {
    if (!query.trim()) {
      if (activeCategory) {
        return searchCategories.find(c => c.id === activeCategory)?.queries || [];
      }
      // Show popular queries by default
      return allQueries.filter(q => q.frequency === 'popular' || q.frequency === 'trending').slice(0, 8);
    }
    
    const lowerQuery = query.toLowerCase();
    return allQueries.filter(q =>
      q.query.toLowerCase().includes(lowerQuery) ||
      q.description.toLowerCase().includes(lowerQuery) ||
      q.tags?.some(t => t.toLowerCase().includes(lowerQuery)) ||
      q.category.toLowerCase().includes(lowerQuery)
    );
  }, [query, activeCategory]);

  // Reset state when opening
  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setActiveCategory(null);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  // Keyboard navigation
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(i => Math.min(i + 1, filteredQueries.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(i => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const selected = filteredQueries[selectedIndex];
      if (selected) {
        handleSelectQuery(selected.query);
      } else if (query.trim()) {
        handleSelectQuery(query);
      }
    } else if (e.key === 'Escape') {
      onClose();
    } else if (e.key === 'Tab') {
      e.preventDefault();
      // Cycle through categories
      const categoryIds = searchCategories.map(c => c.id);
      const currentIndex = activeCategory ? categoryIds.indexOf(activeCategory) : -1;
      const nextIndex = (currentIndex + 1) % (categoryIds.length + 1);
      setActiveCategory(nextIndex === categoryIds.length ? null : categoryIds[nextIndex]);
      setSelectedIndex(0);
    }
  }, [filteredQueries, selectedIndex, query, activeCategory, onClose]);

  const handleSelectQuery = async (selectedQuery: string) => {
    setIsProcessing(true);
    
    // Add to recent searches
    setRecentSearches(prev => {
      const filtered = prev.filter(s => s !== selectedQuery);
      return [selectedQuery, ...filtered].slice(0, 5);
    });

    // Simulate AI processing
    await new Promise(resolve => setTimeout(resolve, 300));
    
    onSearch(selectedQuery);
    setIsProcessing(false);
    onClose();
  };

  const getFrequencyBadge = (frequency?: string) => {
    if (!frequency) return null;
    
    const badges = {
      popular: { label: 'Popular', color: tokens.colors.status.info },
      trending: { label: 'Trending', color: tokens.colors.status.success },
      new: { label: 'New', color: tokens.colors.entity.agent },
    };
    
    const badge = badges[frequency as keyof typeof badges];
    if (!badge) return null;
    
    return (
      <span style={{
        padding: '2px 6px',
        borderRadius: 4,
        fontSize: 10,
        fontWeight: 600,
        background: `${badge.color}20`,
        color: badge.color,
        textTransform: 'uppercase',
        letterSpacing: '0.03em',
      }}>
        {badge.label}
      </span>
    );
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0, 0, 0, 0.85)',
          backdropFilter: 'blur(12px)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'center',
          paddingTop: 100,
        }}
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, y: -20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -20, scale: 0.95 }}
          transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
          onClick={e => e.stopPropagation()}
          style={{
            width: '100%',
            maxWidth: 720,
            background: tokens.colors.bg.surface,
            border: `1px solid ${tokens.colors.border.default}`,
            borderRadius: 20,
            overflow: 'hidden',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.6), 0 0 0 1px rgba(99, 102, 241, 0.1)',
          }}
        >
          {/* Header with Search Input */}
          <div style={{
            padding: '20px 24px',
            borderBottom: `1px solid ${tokens.colors.border.subtle}`,
            background: tokens.colors.bg.deep,
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 14,
            }}>
              <div style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                background: tokens.colors.accent.gradient,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 12px rgba(99, 102, 241, 0.3)',
              }}>
                <Sparkles size={20} color="#fff" />
              </div>
              <div style={{ flex: 1 }}>
                <input
                  ref={inputRef}
                  value={query}
                  onChange={e => {
                    setQuery(e.target.value);
                    setSelectedIndex(0);
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask Newton about your ontology..."
                  style={{
                    width: '100%',
                    background: 'transparent',
                    border: 'none',
                    outline: 'none',
                    fontSize: 18,
                    fontWeight: 500,
                    color: tokens.colors.text.primary,
                    fontFamily: 'Inter, system-ui, sans-serif',
                  }}
                />
                <div style={{
                  fontSize: 12,
                  color: tokens.colors.text.tertiary,
                  marginTop: 4,
                }}>
                  Search entities, run queries, or ask questions in natural language
                </div>
              </div>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 10px',
                background: tokens.colors.bg.elevated,
                borderRadius: 8,
                fontSize: 12,
                color: tokens.colors.text.muted,
              }}>
                <Command size={12} />
                <span>K</span>
              </div>
            </div>
          </div>

          {/* Category Tabs */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            padding: '12px 24px',
            borderBottom: `1px solid ${tokens.colors.border.subtle}`,
            overflowX: 'auto',
          }}>
            <button
              onClick={() => {
                setActiveCategory(null);
                setSelectedIndex(0);
              }}
              style={{
                padding: '6px 12px',
                borderRadius: 8,
                border: 'none',
                background: activeCategory === null ? tokens.colors.bg.elevated : 'transparent',
                color: activeCategory === null ? tokens.colors.text.primary : tokens.colors.text.tertiary,
                fontSize: 12,
                fontWeight: 500,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'all 0.15s ease',
              }}
            >
              All
            </button>
            {searchCategories.map(cat => (
              <button
                key={cat.id}
                onClick={() => {
                  setActiveCategory(cat.id);
                  setSelectedIndex(0);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '6px 12px',
                  borderRadius: 8,
                  border: 'none',
                  background: activeCategory === cat.id ? tokens.colors.bg.elevated : 'transparent',
                  color: activeCategory === cat.id ? tokens.colors.text.primary : tokens.colors.text.tertiary,
                  fontSize: 12,
                  fontWeight: 500,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  transition: 'all 0.15s ease',
                }}
              >
                {cat.icon}
                {cat.name}
              </button>
            ))}
          </div>

          {/* Results */}
          <div style={{
            maxHeight: 400,
            overflowY: 'auto',
          }}>
            {/* Recent Searches (when no query) */}
            {!query && recentSearches.length > 0 && !activeCategory && (
              <div style={{ padding: '12px 24px' }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 11,
                  fontWeight: 600,
                  color: tokens.colors.text.tertiary,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  marginBottom: 8,
                }}>
                  <History size={12} />
                  Recent Searches
                </div>
                {recentSearches.map((search, index) => (
                  <div
                    key={index}
                    onClick={() => handleSelectQuery(search)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '8px 12px',
                      borderRadius: 8,
                      cursor: 'pointer',
                      background: 'transparent',
                      transition: 'background 0.15s ease',
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = tokens.colors.bg.hover}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  >
                    <Clock size={14} style={{ color: tokens.colors.text.muted }} />
                    <span style={{ fontSize: 13, color: tokens.colors.text.secondary }}>
                      {search}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Query Results */}
            <div style={{ padding: '8px 12px' }}>
              {!query && !activeCategory && (
                <div style={{
                  padding: '4px 12px 12px',
                  fontSize: 11,
                  fontWeight: 600,
                  color: tokens.colors.text.tertiary,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                }}>
                  Recommended Queries
                </div>
              )}
              {filteredQueries.map((q, index) => (
                <motion.div
                  key={q.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.03 }}
                  onClick={() => handleSelectQuery(q.query)}
                  onMouseEnter={() => setSelectedIndex(index)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 14,
                    padding: '14px 16px',
                    margin: '0 4px',
                    borderRadius: 12,
                    cursor: 'pointer',
                    background: index === selectedIndex ? tokens.colors.bg.hover : 'transparent',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div style={{
                    width: 40,
                    height: 40,
                    borderRadius: 10,
                    background: `${q.color}15`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: q.color,
                    flexShrink: 0,
                  }}>
                    {q.icon}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      marginBottom: 2,
                    }}>
                      <span style={{
                        fontSize: 14,
                        fontWeight: 500,
                        color: tokens.colors.text.primary,
                      }}>
                        {q.query}
                      </span>
                      {getFrequencyBadge(q.frequency)}
                    </div>
                    <div style={{
                      fontSize: 12,
                      color: tokens.colors.text.tertiary,
                    }}>
                      {q.description}
                    </div>
                  </div>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                  }}>
                    <span style={{
                      padding: '4px 8px',
                      borderRadius: 6,
                      background: tokens.colors.bg.elevated,
                      fontSize: 11,
                      color: tokens.colors.text.tertiary,
                    }}>
                      {q.category}
                    </span>
                    <ChevronRight size={16} style={{ color: tokens.colors.text.muted }} />
                  </div>
                </motion.div>
              ))}

              {filteredQueries.length === 0 && query && (
                <div style={{
                  padding: '40px 20px',
                  textAlign: 'center',
                }}>
                  <Brain size={40} style={{ color: tokens.colors.text.muted, marginBottom: 12 }} />
                  <div style={{ fontSize: 14, color: tokens.colors.text.secondary, marginBottom: 4 }}>
                    No matching queries found
                  </div>
                  <div style={{ fontSize: 12, color: tokens.colors.text.tertiary }}>
                    Press Enter to search for "{query}"
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Footer */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 24px',
            borderTop: `1px solid ${tokens.colors.border.subtle}`,
            background: tokens.colors.bg.deep,
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 20,
              fontSize: 12,
              color: tokens.colors.text.tertiary,
            }}>
              <span>
                <kbd style={{
                  padding: '3px 6px',
                  background: tokens.colors.bg.elevated,
                  borderRadius: 4,
                  marginRight: 4,
                }}>↑↓</kbd>
                Navigate
              </span>
              <span>
                <kbd style={{
                  padding: '3px 6px',
                  background: tokens.colors.bg.elevated,
                  borderRadius: 4,
                  marginRight: 4,
                }}>↵</kbd>
                Select
              </span>
              <span>
                <kbd style={{
                  padding: '3px 6px',
                  background: tokens.colors.bg.elevated,
                  borderRadius: 4,
                  marginRight: 4,
                }}>Tab</kbd>
                Categories
              </span>
              <span>
                <kbd style={{
                  padding: '3px 6px',
                  background: tokens.colors.bg.elevated,
                  borderRadius: 4,
                  marginRight: 4,
                }}>Esc</kbd>
                Close
              </span>
            </div>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 12,
              color: tokens.colors.text.tertiary,
            }}>
              {isProcessing ? (
                <>
                  <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <Brain size={14} style={{ color: tokens.colors.accent.primary }} />
                  <span>Powered by Newton AI</span>
                </>
              )}
            </div>
          </div>
        </motion.div>
      </motion.div>

      {/* Spin animation keyframes */}
      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </AnimatePresence>
  );
};

export default NewtonOntologySearch;
