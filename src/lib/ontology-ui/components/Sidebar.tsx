/**
 * PIVT 2.0 Interactive Sidebar
 * Fully interactive sidebar with navigation, entity lists, filters, and actions
 * Updated to use correct entity types from ontology store
 */

import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Home,
  Briefcase,
  FileText,
  Users,
  DollarSign,
  AlertTriangle,
  Zap,
  Upload,
  CheckCircle,
  BarChart3,
  HelpCircle,
  ChevronRight,
  ChevronDown,
  Search,
  Filter,
  Plus,
  Clock,
  AlertCircle,
  Check,
  Building2,
  Eye,
  MoreHorizontal,
  RefreshCw,
  Settings,
  X,
  Shield,
  Layers,
  CreditCard,
  ArrowDownRight,
} from 'lucide-react';
import { colors, typography, layout, getStatusColor, formatCurrency } from '../design-tokens';
import { useOntologyGraphStore, EntityType, AnyEntity } from '../ontology-graph-store';

interface SidebarProps {
  expanded: boolean;
}

type ViewMode = 'navigation' | 'entities' | 'filters';
type ActiveSection = 'universe' | 'deals' | 'stakeholders' | 'kyc' | 'waterfall' | 'payments';

export const Sidebar: React.FC<SidebarProps> = ({ expanded }) => {
  const [activeSection, setActiveSection] = useState<ActiveSection>('universe');
  const [viewMode, setViewMode] = useState<ViewMode>('navigation');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set(['verified', 'pending']));
  const [statusFilter, setStatusFilter] = useState<string | null>(null);

  const { 
    getEntitiesByType, 
    entities,
    focusEntity, 
    selectEntity, 
    openDetailPanel,
    selectedEntityId,
    toggleAddDealModal,
  } = useOntologyGraphStore();

  // Get counts for each section - using correct entity types
  const counts = useMemo(() => {
    if (!entities || !(entities instanceof Map)) {
      return {
        deals: 0,
        stakeholders: 0,
        kyc: 0,
        waterfall: 0,
        payments: 0,
        problems: 0,
      };
    }
    const allEntities = Array.from(entities.values());
    return {
      deals: allEntities.filter(e => e.type === 'deal').length,
      stakeholders: allEntities.filter(e => e.type === 'stakeholder').length,
      kyc: allEntities.filter(e => e.type === 'kyc_bundle' || e.type === 'kyc_check').length,
      waterfall: allEntities.filter(e => e.type === 'waterfall' || e.type === 'tranche').length,
      payments: allEntities.filter(e => e.type === 'distribution' || e.type === 'payment').length,
      problems: allEntities.filter(e => e.status === 'problem' || e.status === 'blocked').length,
    };
  }, [entities]);

  // Get entities for current section
  const currentEntities = useMemo(() => {
    if (!entities || !(entities instanceof Map)) {
      return [];
    }
    const allEntities = Array.from(entities.values());
    
    let filtered: AnyEntity[] = [];
    
    switch (activeSection) {
      case 'universe':
        return [];
      case 'deals':
        filtered = allEntities.filter(e => e.type === 'deal');
        break;
      case 'stakeholders':
        filtered = allEntities.filter(e => e.type === 'stakeholder');
        break;
      case 'kyc':
        filtered = allEntities.filter(e => e.type === 'kyc_bundle' || e.type === 'kyc_check');
        break;
      case 'waterfall':
        filtered = allEntities.filter(e => e.type === 'waterfall' || e.type === 'tranche');
        break;
      case 'payments':
        filtered = allEntities.filter(e => e.type === 'distribution' || e.type === 'payment');
        break;
    }
    
    // Apply search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(e => 
        e.displayName && e.displayName.toLowerCase().includes(query)
      );
    }
    
    // Apply status filter
    if (statusFilter) {
      filtered = filtered.filter(e => e.status === statusFilter);
    }
    
    return filtered;
  }, [activeSection, entities, searchQuery, statusFilter]);

  // Group entities by status
  const groupedEntities = useMemo(() => {
    const groups: Record<string, AnyEntity[]> = {
      verified: [],
      pending: [],
      problem: [],
      blocked: [],
    };
    
    if (!currentEntities || !Array.isArray(currentEntities)) {
      return groups;
    }
    
    currentEntities.forEach(entity => {
      if (groups[entity.status]) {
        groups[entity.status].push(entity);
      } else {
        groups.pending.push(entity);
      }
    });
    
    return groups;
  }, [currentEntities]);

  const toggleGroup = (group: string) => {
    const newExpanded = new Set(expandedGroups);
    if (newExpanded.has(group)) {
      newExpanded.delete(group);
    } else {
      newExpanded.add(group);
    }
    setExpandedGroups(newExpanded);
  };

  const handleEntityClick = (entity: AnyEntity) => {
    focusEntity(entity.id);
    selectEntity(entity.id);
    openDetailPanel(entity.id);
  };

  const width = expanded ? layout.sidebarExpanded : layout.sidebarCollapsed;

  // Navigation items - using correct entity types
  const navItems = [
    { id: 'universe', icon: <Home size={18} />, label: 'Universe', count: null },
    { id: 'deals', icon: <Briefcase size={18} />, label: 'Deals', count: counts.deals },
    { id: 'stakeholders', icon: <Users size={18} />, label: 'Stakeholders', count: counts.stakeholders },
    { id: 'kyc', icon: <Shield size={18} />, label: 'KYC Verification', count: counts.kyc },
    { id: 'waterfall', icon: <Layers size={18} />, label: 'Waterfall', count: counts.waterfall },
    { id: 'payments', icon: <CreditCard size={18} />, label: 'Payments', count: counts.payments },
  ];

  return (
    <motion.aside
      initial={false}
      animate={{ width }}
      transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
      style={{
        position: 'fixed',
        top: layout.headerHeight,
        left: 0,
        bottom: 0,
        background: colors.background.surface,
        borderRight: `1px solid ${colors.border.subtle}`,
        zIndex: 90,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      {/* Header with View Mode Toggle */}
      {expanded && (
        <div style={{
          padding: '16px 16px 12px',
          borderBottom: `1px solid ${colors.border.subtle}`,
        }}>
          <div style={{ display: 'flex', gap: 4, marginBottom: 12 }}>
            {(['navigation', 'entities'] as ViewMode[]).map(mode => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                style={{
                  flex: 1,
                  padding: '8px 12px',
                  background: viewMode === mode ? colors.background.elevated : 'transparent',
                  border: `1px solid ${viewMode === mode ? colors.border.default : 'transparent'}`,
                  borderRadius: 6,
                  color: viewMode === mode ? colors.text.primary : colors.text.tertiary,
                  fontSize: 12,
                  fontWeight: 500,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  textTransform: 'capitalize',
                }}
              >
                {mode}
              </button>
            ))}
          </div>
          
          {/* Search Bar */}
          {viewMode === 'entities' && activeSection !== 'universe' && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '8px 12px',
              background: colors.background.elevated,
              borderRadius: 8,
              border: `1px solid ${colors.border.subtle}`,
            }}>
              <Search size={14} color={colors.text.tertiary} />
              <input
                type="text"
                placeholder={`Search ${activeSection}...`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  flex: 1,
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  color: colors.text.primary,
                  fontSize: 13,
                }}
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    padding: 2,
                    display: 'flex',
                  }}
                >
                  <X size={12} color={colors.text.tertiary} />
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Main Content */}
      <div style={{ flex: 1, overflowY: 'auto', padding: expanded ? '12px' : '12px 8px' }}>
        {/* Navigation View */}
        {(viewMode === 'navigation' || !expanded) && (
          <>
            {expanded && (
              <div style={{
                ...typography.overline,
                color: colors.text.tertiary,
                padding: '0 8px',
                marginBottom: 8,
              }}>
                Navigation
              </div>
            )}
            
            {navItems.map(item => (
              <NavButton
                key={item.id}
                icon={item.icon}
                label={item.label}
                count={item.count}
                active={activeSection === item.id}
                expanded={expanded}
                onClick={() => {
                  setActiveSection(item.id as ActiveSection);
                  if (expanded) setViewMode('entities');
                }}
              />
            ))}

            {/* Divider */}
            <div style={{
              height: 1,
              background: colors.border.subtle,
              margin: expanded ? '16px 8px' : '16px 4px',
            }} />

            {/* Quick Actions */}
            {expanded && (
              <div style={{
                ...typography.overline,
                color: colors.text.tertiary,
                padding: '0 8px',
                marginBottom: 8,
              }}>
                Quick Actions
              </div>
            )}

            <NavButton
              icon={<Plus size={18} />}
              label="New Deal"
              expanded={expanded}
              onClick={() => toggleAddDealModal()}
              highlight
            />
            <NavButton
              icon={<Upload size={18} />}
              label="Upload Documents"
              expanded={expanded}
              onClick={() => console.log('Upload')}
            />
            <NavButton
              icon={<RefreshCw size={18} />}
              label="Sync Data"
              expanded={expanded}
              onClick={() => console.log('Sync')}
            />
          </>
        )}

        {/* Entities View */}
        {viewMode === 'entities' && expanded && activeSection !== 'universe' && (
          <>
            {/* Section Header */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0 8px',
              marginBottom: 12,
            }}>
              <button
                onClick={() => setViewMode('navigation')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  background: 'transparent',
                  border: 'none',
                  color: colors.text.tertiary,
                  fontSize: 12,
                  cursor: 'pointer',
                }}
              >
                <ChevronRight size={14} style={{ transform: 'rotate(180deg)' }} />
                Back
              </button>
              
              <div style={{
                display: 'flex',
                gap: 4,
              }}>
                {['verified', 'pending', 'problem'].map(status => (
                  <button
                    key={status}
                    onClick={() => setStatusFilter(statusFilter === status ? null : status)}
                    style={{
                      padding: '4px 8px',
                      background: statusFilter === status ? getStatusColor(status as any).bg : 'transparent',
                      border: `1px solid ${statusFilter === status ? getStatusColor(status as any).base : colors.border.subtle}`,
                      borderRadius: 4,
                      color: statusFilter === status ? getStatusColor(status as any).base : colors.text.tertiary,
                      fontSize: 10,
                      cursor: 'pointer',
                      textTransform: 'capitalize',
                    }}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            {/* Entity Groups */}
            {Object.entries(groupedEntities).map(([status, entities]) => {
              if (entities.length === 0) return null;
              const isExpanded = expandedGroups.has(status);
              const statusColor = getStatusColor(status as any);
              
              return (
                <div key={status} style={{ marginBottom: 8 }}>
                  <button
                    onClick={() => toggleGroup(status)}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 12px',
                      background: colors.background.elevated,
                      border: `1px solid ${colors.border.subtle}`,
                      borderRadius: 8,
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        background: statusColor.base,
                      }} />
                      <span style={{
                        color: colors.text.primary,
                        fontSize: 13,
                        fontWeight: 500,
                        textTransform: 'capitalize',
                      }}>
                        {status}
                      </span>
                      <span style={{
                        color: colors.text.tertiary,
                        fontSize: 12,
                      }}>
                        ({entities.length})
                      </span>
                    </div>
                    {isExpanded ? <ChevronDown size={14} color={colors.text.tertiary} /> : <ChevronRight size={14} color={colors.text.tertiary} />}
                  </button>
                  
                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        style={{ overflow: 'hidden' }}
                      >
                        <div style={{ padding: '8px 0' }}>
                          {entities.map(entity => (
                            <EntityCard
                              key={entity.id}
                              entity={entity}
                              selected={selectedEntityId === entity.id}
                              onClick={() => handleEntityClick(entity)}
                            />
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}

            {/* Empty State */}
            {currentEntities.length === 0 && (
              <div style={{
                padding: 24,
                textAlign: 'center',
                color: colors.text.tertiary,
              }}>
                <AlertCircle size={32} style={{ marginBottom: 8, opacity: 0.5 }} />
                <div style={{ fontSize: 13 }}>No {activeSection} found</div>
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    style={{
                      marginTop: 8,
                      padding: '6px 12px',
                      background: colors.background.elevated,
                      border: `1px solid ${colors.border.subtle}`,
                      borderRadius: 6,
                      color: colors.text.secondary,
                      fontSize: 12,
                      cursor: 'pointer',
                    }}
                  >
                    Clear search
                  </button>
                )}
              </div>
            )}
          </>
        )}

        {/* Universe View */}
        {viewMode === 'entities' && expanded && activeSection === 'universe' && (
          <div style={{ padding: 8 }}>
            <div style={{
              ...typography.overline,
              color: colors.text.tertiary,
              marginBottom: 12,
            }}>
              Overview
            </div>
            
            {/* Stats Cards */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <StatCard
                label="Active Deals"
                value={counts.deals}
                icon={<Briefcase size={16} />}
                color={colors.status.info.base}
              />
              <StatCard
                label="Stakeholders"
                value={counts.stakeholders}
                icon={<Users size={16} />}
                color={colors.status.success.base}
              />
              <StatCard
                label="KYC Items"
                value={counts.kyc}
                icon={<Shield size={16} />}
                color={colors.accent.purple}
              />
              <StatCard
                label="Payment Items"
                value={counts.payments}
                icon={<CreditCard size={16} />}
                color={colors.accent.cyan}
              />
            </div>

            {/* Subgraph Legend */}
            <div style={{
              marginTop: 24,
              padding: 16,
              background: colors.background.elevated,
              borderRadius: 12,
              border: `1px solid ${colors.border.subtle}`,
            }}>
              <div style={{
                ...typography.overline,
                color: colors.text.tertiary,
                marginBottom: 12,
              }}>
                Subgraphs
              </div>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{
                    width: 12,
                    height: 12,
                    borderRadius: 3,
                    background: 'rgba(139, 92, 246, 0.3)',
                    border: '2px solid #8B5CF6',
                  }} />
                  <span style={{ fontSize: 12, color: colors.text.secondary }}>KYC Verification Flow</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{
                    width: 12,
                    height: 12,
                    borderRadius: 3,
                    background: 'rgba(34, 197, 94, 0.3)',
                    border: '2px solid #22C55E',
                  }} />
                  <span style={{ fontSize: 12, color: colors.text.secondary }}>Waterfall Distribution</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{
                    width: 12,
                    height: 12,
                    borderRadius: 3,
                    background: 'rgba(59, 130, 246, 0.3)',
                    border: '2px solid #3B82F6',
                  }} />
                  <span style={{ fontSize: 12, color: colors.text.secondary }}>Deal Structure</span>
                </div>
              </div>
            </div>

            {/* Keyboard Shortcuts */}
            <div style={{
              marginTop: 16,
              padding: 16,
              background: colors.background.elevated,
              borderRadius: 12,
              border: `1px solid ${colors.border.subtle}`,
            }}>
              <div style={{
                ...typography.overline,
                color: colors.text.tertiary,
                marginBottom: 12,
              }}>
                Shortcuts
              </div>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <ShortcutRow keys={['⌘', 'K']} label="Command Palette" />
                <ShortcutRow keys={['Space']} label="X-Ray Mode (hold)" />
                <ShortcutRow keys={['Esc']} label="Close panels" />
                <ShortcutRow keys={['↑', '↓']} label="Navigate nodes" />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      {expanded && (
        <div style={{
          padding: 16,
          borderTop: `1px solid ${colors.border.subtle}`,
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}>
              <div style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: colors.status.success.base,
              }} />
              <span style={{ fontSize: 11, color: colors.text.tertiary }}>
                Demo Mode
              </span>
            </div>
            <button
              style={{
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                padding: 4,
              }}
            >
              <Settings size={14} color={colors.text.tertiary} />
            </button>
          </div>
        </div>
      )}
    </motion.aside>
  );
};

// ═══════════════════════════════════════════════════════════════
// SUB-COMPONENTS
// ═══════════════════════════════════════════════════════════════

interface NavButtonProps {
  icon: React.ReactNode;
  label: string;
  count?: number | null;
  danger?: boolean;
  active?: boolean;
  expanded: boolean;
  onClick: () => void;
  highlight?: boolean;
}

const NavButton: React.FC<NavButtonProps> = ({
  icon,
  label,
  count,
  danger,
  active,
  expanded,
  onClick,
  highlight,
}) => {
  return (
    <button
      onClick={onClick}
      style={{
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: expanded ? '10px 12px' : '10px',
        background: active ? colors.background.elevated : 'transparent',
        border: active ? `1px solid ${colors.border.default}` : '1px solid transparent',
        borderRadius: 8,
        cursor: 'pointer',
        transition: 'all 0.15s ease',
        marginBottom: 2,
        justifyContent: expanded ? 'flex-start' : 'center',
      }}
    >
      <span style={{
        color: highlight ? colors.accent.primary : danger ? colors.status.danger.base : active ? colors.text.primary : colors.text.secondary,
        display: 'flex',
      }}>
        {icon}
      </span>
      
      {expanded && (
        <>
          <span style={{
            flex: 1,
            textAlign: 'left',
            color: danger ? colors.status.danger.base : colors.text.primary,
            fontSize: 13,
            fontWeight: active ? 500 : 400,
          }}>
            {label}
          </span>
          
          {count !== null && count !== undefined && (
            <span style={{
              padding: '2px 8px',
              background: danger ? colors.status.danger.bg : colors.background.elevated,
              borderRadius: 10,
              fontSize: 11,
              color: danger ? colors.status.danger.base : colors.text.tertiary,
              fontWeight: 500,
            }}>
              {count}
            </span>
          )}
        </>
      )}
    </button>
  );
};

interface EntityCardProps {
  entity: AnyEntity;
  selected: boolean;
  onClick: () => void;
}

const EntityCard: React.FC<EntityCardProps> = ({ entity, selected, onClick }) => {
  const statusColor = getStatusColor(entity.status);
  
  return (
    <motion.button
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.99 }}
      onClick={onClick}
      style={{
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '10px 12px',
        background: selected ? colors.background.elevated : 'transparent',
        border: selected ? `1px solid ${colors.accent.primary}` : `1px solid transparent`,
        borderRadius: 8,
        cursor: 'pointer',
        marginBottom: 4,
        textAlign: 'left',
      }}
    >
      <div style={{
        width: 32,
        height: 32,
        borderRadius: 8,
        background: statusColor.bg,
        border: `1px solid ${statusColor.base}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        {entity.status === 'verified' ? (
          <Check size={14} color={statusColor.base} />
        ) : entity.status === 'problem' || entity.status === 'blocked' ? (
          <AlertCircle size={14} color={statusColor.base} />
        ) : (
          <Clock size={14} color={statusColor.base} />
        )}
      </div>
      
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{
          fontSize: 13,
          fontWeight: 500,
          color: colors.text.primary,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}>
          {entity.displayName || entity.id}
        </div>
        <div style={{
          fontSize: 11,
          color: colors.text.tertiary,
          textTransform: 'capitalize',
        }}>
          {entity.type.replace('_', ' ')}
        </div>
      </div>
      
      <ChevronRight size={14} color={colors.text.tertiary} />
    </motion.button>
  );
};

interface StatCardProps {
  label: string;
  value: number;
  icon: React.ReactNode;
  color: string;
}

const StatCard: React.FC<StatCardProps> = ({ label, value, icon, color }) => {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      padding: '12px 16px',
      background: colors.background.elevated,
      borderRadius: 10,
      border: `1px solid ${colors.border.subtle}`,
    }}>
      <div style={{
        width: 36,
        height: 36,
        borderRadius: 8,
        background: `${color}20`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: color,
      }}>
        {icon}
      </div>
      <div>
        <div style={{
          fontSize: 18,
          fontWeight: 600,
          color: colors.text.primary,
        }}>
          {value}
        </div>
        <div style={{
          fontSize: 11,
          color: colors.text.tertiary,
        }}>
          {label}
        </div>
      </div>
    </div>
  );
};

interface ShortcutRowProps {
  keys: string[];
  label: string;
}

const ShortcutRow: React.FC<ShortcutRowProps> = ({ keys, label }) => {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
    }}>
      <span style={{ fontSize: 11, color: colors.text.tertiary }}>{label}</span>
      <div style={{ display: 'flex', gap: 4 }}>
        {keys.map((key, i) => (
          <span
            key={i}
            style={{
              padding: '2px 6px',
              background: colors.background.base,
              borderRadius: 4,
              fontSize: 10,
              color: colors.text.secondary,
              fontFamily: 'monospace',
            }}
          >
            {key}
          </span>
        ))}
      </div>
    </div>
  );
};

export default Sidebar;
