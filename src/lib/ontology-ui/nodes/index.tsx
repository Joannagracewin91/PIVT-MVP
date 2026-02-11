/**
 * PIVT 2.0 Custom Node Components
 * React Flow node types with semantic zoom awareness
 * Colorful, data-rich visualization - no white boxes
 */

import React, { memo } from 'react';
import { Handle, Position, NodeProps } from 'reactflow';
import { motion } from 'framer-motion';
import {
  Building2,
  FileText,
  Users,
  DollarSign,
  Check,
  Clock,
  AlertCircle,
  Briefcase,
  Shield,
  Wallet,
  ArrowRight,
  TrendingUp,
  Layers,
  CreditCard,
} from 'lucide-react';
import { colors, typography, shadows, getStatusColor, formatCurrency, getZoomLevel } from '../design-tokens';
import { 
  OntologyNodeData, 
  DealEntity, 
  StakeholderEntity, 
  FundEntity,
  KYCBundleEntity,
  KYCCheckEntity,
  WaterfallEntity,
  TrancheEntity,
  DistributionEntity,
  PaymentEntity,
} from '../ontology-graph-store';
import { useOntologyGraphStore } from '../ontology-graph-store';

// ═══════════════════════════════════════════════════════════════
// SHARED STYLES - Dark theme with color accents
// ═══════════════════════════════════════════════════════════════

const handleStyle: React.CSSProperties = {
  width: 10,
  height: 10,
  background: colors.accent.primary,
  border: `2px solid ${colors.background.surface}`,
};

// ═══════════════════════════════════════════════════════════════
// STATUS BADGE COMPONENT
// ═══════════════════════════════════════════════════════════════

const StatusBadge: React.FC<{ status: 'verified' | 'pending' | 'problem' | 'inactive' }> = ({ status }) => {
  const statusColors = getStatusColor(status);
  const labels = { verified: 'Verified', pending: 'Pending', problem: 'Issue', inactive: 'Inactive' };
  const icons = {
    verified: <Check size={10} />,
    pending: <Clock size={10} />,
    problem: <AlertCircle size={10} />,
    inactive: null,
  };

  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        padding: '4px 10px',
        borderRadius: 9999,
        background: statusColors.bg,
        color: statusColors.base,
        fontSize: 11,
        fontWeight: 600,
        border: `1px solid ${statusColors.base}40`,
      }}
    >
      {icons[status]}
      {labels[status]}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// METRIC PILL COMPONENT - Colorful data display
// ═══════════════════════════════════════════════════════════════

interface MetricPillProps {
  label: string;
  value: string | number;
  status?: 'verified' | 'pending' | 'problem';
  color?: string;
}

const MetricPill: React.FC<MetricPillProps> = ({ label, value, status = 'pending', color }) => {
  const statusColors = getStatusColor(status);
  const accentColor = color || statusColors.base;
  
  return (
    <div
      style={{
        flex: 1,
        padding: '10px 12px',
        background: `${accentColor}15`,
        borderRadius: 12,
        textAlign: 'center',
        border: `1px solid ${accentColor}30`,
      }}
    >
      <div style={{ fontSize: 10, color: colors.text.tertiary, marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</div>
      <div style={{ fontSize: 18, fontWeight: 700, color: accentColor }}>{value}</div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// FUND NODE - Violet accent
// ═══════════════════════════════════════════════════════════════

export const FundNode: React.FC<NodeProps<OntologyNodeData>> = memo(({ data, selected }) => {
  const entity = data?.entity as FundEntity;
  const zoomLevel = useOntologyGraphStore((s) => s.zoomLevel);
  const currentZoom = getZoomLevel(zoomLevel);
  const isCompact = currentZoom === 'universe';

  if (!entity) return null;

  const accentColor = colors.entity.fund;

  if (isCompact) {
    return (
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        style={{
          width: 100,
          height: 100,
          borderRadius: '50%',
          background: `linear-gradient(135deg, ${accentColor}30 0%, ${colors.background.surface} 100%)`,
          border: `3px solid ${accentColor}`,
          boxShadow: selected ? shadows.node.selected : `${shadows.node.default}, 0 0 30px ${accentColor}40`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
        }}
      >
        <Handle type="target" position={Position.Top} style={{ ...handleStyle, opacity: 0 }} />
        <Briefcase size={28} style={{ color: accentColor, marginBottom: 6 }} />
        <div style={{ fontSize: 11, fontWeight: 600, textAlign: 'center', padding: '0 8px', color: colors.text.primary }}>
          {entity.displayName || entity.id}
        </div>
        <Handle type="source" position={Position.Bottom} style={{ ...handleStyle, opacity: 0 }} />
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ scale: 0.95, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      style={{
        width: 220,
        padding: 18,
        background: `linear-gradient(180deg, ${accentColor}20 0%, ${colors.background.surface} 100%)`,
        border: `2px solid ${accentColor}60`,
        boxShadow: selected ? shadows.node.selected : `${shadows.node.default}, 0 0 30px ${accentColor}30`,
        borderRadius: 20,
        fontFamily: typography.fontFamily.primary,
      }}
    >
      <Handle type="target" position={Position.Top} style={handleStyle} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
        <div style={{ 
          width: 40, 
          height: 40, 
          borderRadius: 12, 
          background: `${accentColor}30`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <Briefcase size={22} style={{ color: accentColor }} />
        </div>
        <div>
          <div style={{ fontSize: 15, fontWeight: 700, color: colors.text.primary }}>{entity.displayName || entity.id}</div>
          <div style={{ fontSize: 11, color: accentColor, fontWeight: 500 }}>FUND</div>
        </div>
      </div>
      {entity.aum && (
        <div style={{ 
          fontSize: 24, 
          fontFamily: typography.fontFamily.mono, 
          fontWeight: 600, 
          color: accentColor,
          marginBottom: 8,
        }}>
          {formatCurrency(entity.aum, true)}
        </div>
      )}
      {entity.dealCount !== undefined && (
        <div style={{ 
          fontSize: 12, 
          color: colors.text.secondary,
          padding: '6px 10px',
          background: `${accentColor}15`,
          borderRadius: 8,
          display: 'inline-block',
        }}>
          <span style={{ color: accentColor, fontWeight: 600 }}>{entity.dealCount}</span> active deals
        </div>
      )}
      <Handle type="source" position={Position.Bottom} style={handleStyle} />
    </motion.div>
  );
});

FundNode.displayName = 'FundNode';

// ═══════════════════════════════════════════════════════════════
// DEAL NODE - Blue accent, center card
// ═══════════════════════════════════════════════════════════════

export const DealNode: React.FC<NodeProps<OntologyNodeData>> = memo(({ data, selected }) => {
  const entity = data?.entity as DealEntity;
  const zoomLevel = useOntologyGraphStore((s) => s.zoomLevel);
  const currentZoom = getZoomLevel(zoomLevel);
  const isCompact = currentZoom === 'universe' || currentZoom === 'fund';
  const edges = useOntologyGraphStore((s) => s.edges);

  if (!entity) return null;

  const accentColor = colors.entity.deal;
  const dealValue = entity.value || 0;
  const partyCount = edges.filter(e => e.source === entity.id && e.relation === 'party_to').length || 4;
  const documentCount = data?.connectionCount || 12;
  const problemCount = entity.status === 'problem' ? 1 : 0;
  const closingDate = entity.closingDate ? new Date(entity.closingDate) : new Date();
  const daysToClose = Math.max(0, Math.ceil((closingDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)));
  const healthScore = entity.healthScore || 72;

  if (isCompact) {
    return (
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        style={{
          width: 140,
          height: 140,
          borderRadius: '50%',
          background: `linear-gradient(135deg, ${accentColor}40 0%, ${colors.background.surface} 100%)`,
          border: `4px solid ${accentColor}`,
          boxShadow: selected ? shadows.node.selected : `${shadows.node.default}, 0 0 40px ${accentColor}50`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
        }}
      >
        <Handle type="target" position={Position.Top} style={{ ...handleStyle, opacity: 0 }} />
        <div style={{ fontSize: 13, fontWeight: 700, textAlign: 'center', padding: '0 12px', color: colors.text.primary }}>
          {entity.displayName || entity.id}
        </div>
        <div style={{ fontSize: 18, fontFamily: typography.fontFamily.mono, color: accentColor, marginTop: 6, fontWeight: 600 }}>
          {formatCurrency(dealValue, true)}
        </div>
        <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
          {[...Array(3)].map((_, i) => (
            <div
              key={i}
              style={{
                width: 10,
                height: 10,
                borderRadius: '50%',
                background: i < Math.ceil(healthScore / 33) ? accentColor : `${accentColor}30`,
                boxShadow: i < Math.ceil(healthScore / 33) ? `0 0 8px ${accentColor}` : 'none',
              }}
            />
          ))}
        </div>
        <Handle type="source" position={Position.Bottom} style={{ ...handleStyle, opacity: 0 }} />
      </motion.div>
    );
  }

  // Expanded deal node (center card)
  return (
    <motion.div
      initial={{ scale: 0.95, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      style={{
        width: 380,
        padding: 28,
        background: `linear-gradient(180deg, ${accentColor}25 0%, ${colors.background.surface} 50%, ${colors.background.elevated} 100%)`,
        border: `2px solid ${accentColor}60`,
        boxShadow: selected ? shadows.node.selected : `${shadows.node.default}, 0 0 50px ${accentColor}30`,
        borderRadius: 28,
        fontFamily: typography.fontFamily.primary,
      }}
    >
      <Handle type="target" position={Position.Top} style={handleStyle} />

      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: 20 }}>
        <div style={{ 
          fontSize: 11, 
          color: accentColor, 
          textTransform: 'uppercase', 
          letterSpacing: '0.12em', 
          marginBottom: 6,
          fontWeight: 700,
        }}>
          {entity.stage?.replace('_', ' ') || 'CLOSING'}
        </div>
        <div style={{ fontSize: 22, fontWeight: 700, color: colors.text.primary }}>{entity.displayName || entity.id}</div>
      </div>

      {/* Deal Value */}
      <div style={{ textAlign: 'center', marginBottom: 24 }}>
        <div style={{ 
          fontSize: 42, 
          fontFamily: typography.fontFamily.mono, 
          fontWeight: 300, 
          color: accentColor,
          textShadow: `0 0 30px ${accentColor}50`,
        }}>
          {formatCurrency(dealValue)}
        </div>
      </div>

      {/* Metrics Row */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
        <MetricPill label="Parties" value={partyCount} status="verified" color={colors.entity.party} />
        <MetricPill label="Docs" value={documentCount} status={problemCount === 0 ? 'verified' : 'pending'} color={colors.entity.document} />
        <MetricPill label="Issues" value={problemCount} status={problemCount > 0 ? 'problem' : 'verified'} color={problemCount > 0 ? colors.status.danger.base : colors.status.success.base} />
      </div>

      {/* Closing Info */}
      <div style={{ 
        textAlign: 'center', 
        marginBottom: 20,
        padding: '12px 16px',
        background: `${colors.background.hover}`,
        borderRadius: 12,
        border: `1px solid ${colors.border.subtle}`,
      }}>
        <div style={{ fontSize: 14, color: colors.text.secondary }}>
          Closing: <span style={{ color: colors.text.primary, fontWeight: 600 }}>
            {closingDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
          </span>
        </div>
        <div style={{ fontSize: 13, fontFamily: typography.fontFamily.mono, color: accentColor, marginTop: 4 }}>
          {daysToClose} days remaining
        </div>
      </div>

      {/* Health Bar */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
          <span style={{ fontSize: 12, color: colors.text.secondary }}>Ready to Close</span>
          <span style={{ 
            fontSize: 14, 
            fontFamily: typography.fontFamily.mono, 
            color: healthScore >= 80 ? colors.status.success.base : healthScore >= 50 ? colors.status.warning.base : colors.status.danger.base,
            fontWeight: 700,
          }}>{healthScore}%</span>
        </div>
        <div style={{ height: 10, background: colors.background.hover, borderRadius: 5, overflow: 'hidden' }}>
          <div
            style={{
              width: `${healthScore}%`,
              height: '100%',
              background: healthScore >= 80 
                ? `linear-gradient(90deg, ${colors.status.success.base}, ${colors.accent.cyan})`
                : healthScore >= 50 
                  ? `linear-gradient(90deg, ${colors.status.warning.base}, ${colors.status.success.base})`
                  : `linear-gradient(90deg, ${colors.status.danger.base}, ${colors.status.warning.base})`,
              borderRadius: 5,
              boxShadow: `0 0 10px ${healthScore >= 80 ? colors.status.success.base : healthScore >= 50 ? colors.status.warning.base : colors.status.danger.base}50`,
            }}
          />
        </div>
      </div>

      {/* Action Button */}
      <button
        style={{
          width: '100%',
          padding: '14px 20px',
          background: `linear-gradient(135deg, ${accentColor} 0%, ${colors.accent.secondary} 100%)`,
          border: 'none',
          borderRadius: 12,
          color: colors.text.primary,
          fontSize: 14,
          fontWeight: 600,
          cursor: 'pointer',
          boxShadow: `0 4px 20px ${accentColor}40`,
        }}
      >
        View Details
      </button>

      <Handle type="source" position={Position.Bottom} style={handleStyle} />
    </motion.div>
  );
});

DealNode.displayName = 'DealNode';

// ═══════════════════════════════════════════════════════════════
// STAKEHOLDER NODE - Pink accent
// ═══════════════════════════════════════════════════════════════

export const StakeholderNode: React.FC<NodeProps<OntologyNodeData>> = memo(({ data, selected }) => {
  const entity = data?.entity as StakeholderEntity;
  const zoomLevel = useOntologyGraphStore((s) => s.zoomLevel);
  const currentZoom = getZoomLevel(zoomLevel);
  const isCompact = currentZoom === 'universe' || currentZoom === 'fund';

  if (!entity) return null;

  const accentColor = colors.entity.party;
  const statusColors = getStatusColor(entity.status);
  const roleLabels: Record<string, string> = {
    buyer: 'Buyer',
    seller: 'Seller',
    escrow_agent: 'Escrow Agent',
    paying_agent: 'Paying Agent',
    buyer_counsel: 'Buyer Counsel',
    seller_counsel: 'Seller Counsel',
    lender: 'Lender',
    guarantor: 'Guarantor',
    indemnitor: 'Indemnitor',
    investor: 'Investor',
  };

  if (isCompact) {
    return (
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        style={{
          width: 90,
          height: 90,
          borderRadius: '50%',
          background: `linear-gradient(135deg, ${accentColor}30 0%, ${colors.background.surface} 100%)`,
          border: `3px solid ${statusColors.base}`,
          boxShadow: selected ? shadows.node.selected : `${shadows.node.default}, 0 0 20px ${statusColors.base}40`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
        }}
      >
        <Handle type="target" position={Position.Top} style={{ ...handleStyle, opacity: 0 }} />
        <Users size={20} style={{ color: accentColor, marginBottom: 4 }} />
        <div style={{ fontSize: 10, fontWeight: 600, textAlign: 'center', padding: '0 6px', lineHeight: 1.2, color: colors.text.primary }}>
          {entity.displayName?.split(' ')[0] || entity.id}
        </div>
        <div style={{ 
          width: 8, 
          height: 8, 
          borderRadius: '50%', 
          background: statusColors.base,
          marginTop: 4,
          boxShadow: `0 0 8px ${statusColors.base}`,
        }} />
        <Handle type="source" position={Position.Bottom} style={{ ...handleStyle, opacity: 0 }} />
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ scale: 0.95, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      style={{
        width: 200,
        padding: 16,
        background: `linear-gradient(180deg, ${accentColor}20 0%, ${colors.background.surface} 100%)`,
        border: `2px solid ${statusColors.base}60`,
        boxShadow: selected ? shadows.node.selected : `${shadows.node.default}, 0 0 20px ${statusColors.base}30`,
        borderRadius: 18,
        fontFamily: typography.fontFamily.primary,
      }}
    >
      <Handle type="target" position={Position.Top} style={handleStyle} />
      
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
        <div
          style={{
            width: 38,
            height: 38,
            borderRadius: 10,
            background: `${accentColor}30`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: `1px solid ${accentColor}50`,
          }}
        >
          <Users size={18} style={{ color: accentColor }} />
        </div>
        <div>
          <div style={{ fontSize: 14, fontWeight: 700, lineHeight: 1.2, color: colors.text.primary }}>{entity.displayName || entity.id}</div>
          <div style={{ fontSize: 11, color: accentColor, fontWeight: 500 }}>{roleLabels[entity.role] || entity.role}</div>
        </div>
      </div>

      {/* Status indicators */}
      <div style={{ display: 'flex', gap: 8 }}>
        <div
          style={{
            flex: 1,
            padding: '8px 10px',
            background: entity.kycComplete ? `${colors.status.success.base}20` : `${colors.status.warning.base}20`,
            borderRadius: 10,
            textAlign: 'center',
            border: `1px solid ${entity.kycComplete ? colors.status.success.base : colors.status.warning.base}40`,
          }}
        >
          <Shield size={14} style={{ color: entity.kycComplete ? colors.status.success.base : colors.status.warning.base }} />
          <div style={{ fontSize: 10, marginTop: 4, color: entity.kycComplete ? colors.status.success.base : colors.status.warning.base, fontWeight: 600 }}>
            {entity.kycComplete ? 'KYC ✓' : 'KYC Pending'}
          </div>
        </div>
        <div
          style={{
            flex: 1,
            padding: '8px 10px',
            background: entity.paymentEligible ? `${colors.status.success.base}20` : `${colors.status.warning.base}20`,
            borderRadius: 10,
            textAlign: 'center',
            border: `1px solid ${entity.paymentEligible ? colors.status.success.base : colors.status.warning.base}40`,
          }}
        >
          <Wallet size={14} style={{ color: entity.paymentEligible ? colors.status.success.base : colors.status.warning.base }} />
          <div style={{ fontSize: 10, marginTop: 4, color: entity.paymentEligible ? colors.status.success.base : colors.status.warning.base, fontWeight: 600 }}>
            {entity.paymentEligible ? 'Eligible' : 'Not Eligible'}
          </div>
        </div>
      </div>

      <Handle type="source" position={Position.Bottom} style={handleStyle} />
    </motion.div>
  );
});

StakeholderNode.displayName = 'StakeholderNode';

// ═══════════════════════════════════════════════════════════════
// KYC BUNDLE NODE - Teal accent
// ═══════════════════════════════════════════════════════════════

export const KYCBundleNode: React.FC<NodeProps<OntologyNodeData>> = memo(({ data, selected }) => {
  const entity = data?.entity as KYCBundleEntity;

  if (!entity) return null;

  const accentColor = colors.entity.person;
  const statusColors = getStatusColor(entity.status);
  const percentage = entity.completionPercentage || 0;

  return (
    <motion.div
      initial={{ scale: 0.95, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      style={{
        width: 170,
        padding: 14,
        background: `linear-gradient(180deg, ${accentColor}25 0%, ${colors.background.surface} 100%)`,
        border: `2px solid ${statusColors.base}60`,
        boxShadow: selected ? shadows.node.selected : `${shadows.node.default}, 0 0 20px ${statusColors.base}30`,
        borderRadius: 16,
        fontFamily: typography.fontFamily.primary,
      }}
    >
      <Handle type="target" position={Position.Top} style={handleStyle} />
      
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
        <Shield size={18} style={{ color: accentColor }} />
        <div style={{ fontSize: 13, fontWeight: 700, color: colors.text.primary }}>KYC Bundle</div>
      </div>

      {/* Progress bar */}
      <div style={{ marginBottom: 8 }}>
        <div style={{ height: 8, background: colors.background.hover, borderRadius: 4, overflow: 'hidden' }}>
          <div
            style={{
              width: `${percentage}%`,
              height: '100%',
              background: percentage === 100 
                ? `linear-gradient(90deg, ${colors.status.success.base}, ${accentColor})`
                : `linear-gradient(90deg, ${colors.status.warning.base}, ${accentColor})`,
              borderRadius: 4,
              boxShadow: `0 0 10px ${percentage === 100 ? colors.status.success.base : colors.status.warning.base}50`,
            }}
          />
        </div>
        <div style={{ 
          fontSize: 11, 
          color: colors.text.secondary, 
          marginTop: 6, 
          textAlign: 'center',
          fontWeight: 500,
        }}>
          <span style={{ color: statusColors.base, fontWeight: 700 }}>{entity.passedCount || 0}</span>/{entity.checkCount || 0} checks 
          <span style={{ color: accentColor, marginLeft: 4 }}>({percentage}%)</span>
        </div>
      </div>

      <Handle type="source" position={Position.Bottom} style={handleStyle} />
    </motion.div>
  );
});

KYCBundleNode.displayName = 'KYCBundleNode';

// ═══════════════════════════════════════════════════════════════
// KYC CHECK NODE - Small colorful squares
// ═══════════════════════════════════════════════════════════════

export const KYCCheckNode: React.FC<NodeProps<OntologyNodeData>> = memo(({ data, selected }) => {
  const entity = data?.entity as KYCCheckEntity;

  if (!entity) return null;

  const statusColors = getStatusColor(entity.status);
  const checkLabels: Record<string, string> = {
    id_check: 'ID',
    accreditation: 'Accred',
    ofac_screen: 'OFAC',
    bank_verification: 'Bank',
  };

  return (
    <motion.div
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      style={{
        width: 52,
        height: 52,
        borderRadius: 12,
        background: `linear-gradient(135deg, ${statusColors.base}40 0%, ${statusColors.bg} 100%)`,
        border: `2px solid ${statusColors.base}`,
        boxShadow: selected ? shadows.node.selected : `${shadows.node.default}, 0 0 15px ${statusColors.base}40`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
      }}
    >
      <Handle type="target" position={Position.Top} style={{ ...handleStyle, opacity: 0 }} />
      {entity.status === 'verified' ? (
        <Check size={16} style={{ color: statusColors.base }} />
      ) : (
        <Clock size={16} style={{ color: statusColors.base }} />
      )}
      <div style={{ fontSize: 9, fontWeight: 700, color: statusColors.base, marginTop: 3 }}>
        {checkLabels[entity.checkType] || entity.checkType}
      </div>
      <Handle type="source" position={Position.Bottom} style={{ ...handleStyle, opacity: 0 }} />
    </motion.div>
  );
});

KYCCheckNode.displayName = 'KYCCheckNode';

// ═══════════════════════════════════════════════════════════════
// WATERFALL NODE - Amber accent
// ═══════════════════════════════════════════════════════════════

export const WaterfallNode: React.FC<NodeProps<OntologyNodeData>> = memo(({ data, selected }) => {
  const entity = data?.entity as WaterfallEntity;

  if (!entity) return null;

  const accentColor = colors.entity.money;
  const statusColors = getStatusColor(entity.status);
  const percentage = entity.totalAmount > 0 
    ? Math.round((entity.distributedAmount / entity.totalAmount) * 100) 
    : 0;

  return (
    <motion.div
      initial={{ scale: 0.95, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      style={{
        width: 220,
        padding: 18,
        background: `linear-gradient(180deg, ${accentColor}25 0%, ${colors.background.surface} 100%)`,
        border: `2px solid ${accentColor}60`,
        boxShadow: selected ? shadows.node.selected : `${shadows.node.default}, 0 0 30px ${accentColor}30`,
        borderRadius: 20,
        fontFamily: typography.fontFamily.primary,
      }}
    >
      <Handle type="target" position={Position.Top} style={handleStyle} />
      
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
        <div style={{
          width: 40,
          height: 40,
          borderRadius: 12,
          background: `${accentColor}30`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <Layers size={22} style={{ color: accentColor }} />
        </div>
        <div>
          <div style={{ fontSize: 15, fontWeight: 700, color: colors.text.primary }}>Waterfall</div>
          <div style={{ fontSize: 11, color: accentColor, fontWeight: 500 }}>{entity.trancheCount || 4} tranches</div>
        </div>
      </div>

      <div style={{ 
        fontSize: 26, 
        fontFamily: typography.fontFamily.mono, 
        fontWeight: 600, 
        color: accentColor,
        marginBottom: 12,
        textShadow: `0 0 20px ${accentColor}40`,
      }}>
        {formatCurrency(entity.totalAmount, true)}
      </div>

      {/* Progress */}
      <div>
        <div style={{ height: 8, background: colors.background.hover, borderRadius: 4, overflow: 'hidden' }}>
          <div
            style={{
              width: `${percentage}%`,
              height: '100%',
              background: `linear-gradient(90deg, ${colors.status.success.base}, ${accentColor})`,
              borderRadius: 4,
              boxShadow: `0 0 10px ${colors.status.success.base}50`,
            }}
          />
        </div>
        <div style={{ fontSize: 11, color: colors.text.secondary, marginTop: 6 }}>
          <span style={{ color: colors.status.success.base, fontWeight: 600 }}>{formatCurrency(entity.distributedAmount, true)}</span> distributed ({percentage}%)
        </div>
      </div>

      <Handle type="source" position={Position.Bottom} style={handleStyle} />
    </motion.div>
  );
});

WaterfallNode.displayName = 'WaterfallNode';

// ═══════════════════════════════════════════════════════════════
// TRANCHE NODE - Priority-based colors
// ═══════════════════════════════════════════════════════════════

export const TrancheNode: React.FC<NodeProps<OntologyNodeData>> = memo(({ data, selected }) => {
  const entity = data?.entity as TrancheEntity;

  if (!entity) return null;

  const priorityColors = [
    colors.status.success.base,  // P1 - Green
    colors.entity.deal,          // P2 - Blue
    colors.entity.fund,          // P3 - Violet
    colors.entity.party,         // P4 - Pink
  ];
  const accentColor = priorityColors[(entity.priority || 1) - 1] || colors.entity.money;
  const statusColors = getStatusColor(entity.status);
  const percentage = entity.amount > 0 
    ? Math.round((entity.distributedAmount / entity.amount) * 100) 
    : 0;

  return (
    <motion.div
      initial={{ scale: 0.95, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      style={{
        width: 160,
        padding: 14,
        background: `linear-gradient(180deg, ${accentColor}30 0%, ${colors.background.surface} 100%)`,
        border: `2px solid ${accentColor}`,
        boxShadow: selected ? shadows.node.selected : `${shadows.node.default}, 0 0 20px ${accentColor}40`,
        borderRadius: 16,
        fontFamily: typography.fontFamily.primary,
      }}
    >
      <Handle type="target" position={Position.Top} style={handleStyle} />
      
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: colors.text.primary }}>{entity.displayName || `Tranche ${entity.priority}`}</div>
        <div style={{ 
          fontSize: 11, 
          color: accentColor, 
          fontWeight: 700,
          padding: '2px 8px',
          background: `${accentColor}20`,
          borderRadius: 6,
        }}>P{entity.priority}</div>
      </div>

      <div style={{ 
        fontSize: 20, 
        fontFamily: typography.fontFamily.mono, 
        fontWeight: 600, 
        color: accentColor,
        marginBottom: 10,
      }}>
        {formatCurrency(entity.amount, true)}
      </div>

      {/* Progress */}
      <div>
        <div style={{ height: 6, background: colors.background.hover, borderRadius: 3, overflow: 'hidden' }}>
          <div
            style={{
              width: `${percentage}%`,
              height: '100%',
              background: accentColor,
              borderRadius: 3,
              boxShadow: `0 0 8px ${accentColor}50`,
            }}
          />
        </div>
        <div style={{ fontSize: 10, color: colors.text.tertiary, marginTop: 4, fontWeight: 500 }}>
          <span style={{ color: accentColor }}>{percentage}%</span> distributed
        </div>
      </div>

      <Handle type="source" position={Position.Bottom} style={handleStyle} />
    </motion.div>
  );
});

TrancheNode.displayName = 'TrancheNode';

// ═══════════════════════════════════════════════════════════════
// DISTRIBUTION NODE
// ═══════════════════════════════════════════════════════════════

export const DistributionNode: React.FC<NodeProps<OntologyNodeData>> = memo(({ data, selected }) => {
  const entity = data?.entity as DistributionEntity;

  if (!entity) return null;

  const statusColors = getStatusColor(entity.status);
  const accentColor = colors.entity.money;

  return (
    <motion.div
      initial={{ scale: 0.95, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      style={{
        width: 150,
        padding: 12,
        background: `linear-gradient(135deg, ${accentColor}20 0%, ${colors.background.surface} 100%)`,
        border: `2px solid ${statusColors.base}60`,
        boxShadow: selected ? shadows.node.selected : `${shadows.node.default}, 0 0 15px ${statusColors.base}30`,
        borderRadius: 14,
        fontFamily: typography.fontFamily.primary,
      }}
    >
      <Handle type="target" position={Position.Top} style={handleStyle} />
      
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        <ArrowRight size={16} style={{ color: accentColor }} />
        <div style={{ fontSize: 12, fontWeight: 600, color: colors.text.primary }}>Distribution</div>
      </div>

      <div style={{ 
        fontSize: 18, 
        fontFamily: typography.fontFamily.mono, 
        fontWeight: 600, 
        color: accentColor,
        marginBottom: 8,
      }}>
        {formatCurrency(entity.amount, true)}
      </div>

      <StatusBadge status={entity.status as 'verified' | 'pending'} />

      <Handle type="source" position={Position.Bottom} style={handleStyle} />
    </motion.div>
  );
});

DistributionNode.displayName = 'DistributionNode';

// ═══════════════════════════════════════════════════════════════
// PAYMENT NODE - Success/pending colors
// ═══════════════════════════════════════════════════════════════

export const PaymentNode: React.FC<NodeProps<OntologyNodeData>> = memo(({ data, selected }) => {
  const entity = data?.entity as PaymentEntity;

  if (!entity) return null;

  const statusColors = getStatusColor(entity.status);

  return (
    <motion.div
      initial={{ scale: 0.95, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      style={{
        width: 130,
        padding: 12,
        background: `linear-gradient(135deg, ${statusColors.base}30 0%, ${statusColors.bg} 100%)`,
        border: `2px solid ${statusColors.base}`,
        boxShadow: selected ? shadows.node.selected : `${shadows.node.default}, 0 0 20px ${statusColors.base}50`,
        borderRadius: 14,
        fontFamily: typography.fontFamily.primary,
      }}
    >
      <Handle type="target" position={Position.Top} style={handleStyle} />
      
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
        <CreditCard size={16} style={{ color: statusColors.base }} />
        <div style={{ fontSize: 11, fontWeight: 600, color: statusColors.base }}>Payment</div>
      </div>

      <div style={{ 
        fontSize: 18, 
        fontFamily: typography.fontFamily.mono, 
        fontWeight: 700, 
        color: statusColors.base,
        textShadow: `0 0 15px ${statusColors.base}40`,
      }}>
        {formatCurrency(entity.amount, true)}
      </div>

      <Handle type="source" position={Position.Bottom} style={handleStyle} />
    </motion.div>
  );
});

PaymentNode.displayName = 'PaymentNode';

// ═══════════════════════════════════════════════════════════════
// NODE TYPES EXPORT
// ═══════════════════════════════════════════════════════════════

export const nodeTypes = {
  fundNode: FundNode,
  dealNode: DealNode,
  stakeholderNode: StakeholderNode,
  kycBundleNode: KYCBundleNode,
  kycCheckNode: KYCCheckNode,
  waterfallNode: WaterfallNode,
  trancheNode: TrancheNode,
  distributionNode: DistributionNode,
  paymentNode: PaymentNode,
};
