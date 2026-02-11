/**
 * PIVT 2.0 Detail Panel
 * Slide-in panel showing entity details with slide-to-confirm actions
 */

import React, { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence, PanInfo } from 'framer-motion';
import {
  X,
  ArrowLeft,
  Check,
  Clock,
  AlertCircle,
  FileText,
  Users,
  DollarSign,
  Building2,
  ExternalLink,
  ChevronRight,
  ChevronDown,
  CheckCircle,
  Send,
  Eye,
  Download,
  RefreshCw,
  Lock,
  Unlock,
  AlertTriangle,
  XCircle,
} from 'lucide-react';
import { colors, typography, layout, shadows, animations } from '../design-tokens';
import {
  useOntologyGraphStore,
  AnyEntity,
  DealEntity,
  PartyEntity,
  DocumentEntity,
  MoneyFlowEntity,
  DiscrepancyEntity,
  FundEntity,
} from '../ontology-graph-store';
import { formatCurrency, getStatusColor, getEntityColor, formatDate } from '../design-tokens';

// ═══════════════════════════════════════════════════════════════
// SLIDE TO CONFIRM COMPONENT
// ═══════════════════════════════════════════════════════════════

interface SlideToConfirmProps {
  label: string;
  onConfirm: () => void;
  variant?: 'default' | 'danger' | 'success';
  disabled?: boolean;
}

const SlideToConfirm: React.FC<SlideToConfirmProps> = ({ 
  label, 
  onConfirm, 
  variant = 'default',
  disabled = false 
}) => {
  const [progress, setProgress] = useState(0);
  const [confirmed, setConfirmed] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const variantColors = {
    default: colors.status.info.base,
    danger: colors.status.danger.base,
    success: colors.status.success.base,
  };

  const handleDrag = useCallback((event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (disabled || confirmed) return;
    const containerWidth = containerRef.current?.offsetWidth || 200;
    const maxDrag = containerWidth - 56;
    const newProgress = Math.min(Math.max(info.offset.x / maxDrag, 0), 1);
    setProgress(newProgress);
  }, [disabled, confirmed]);

  const handleDragEnd = useCallback(() => {
    if (disabled || confirmed) return;
    if (progress >= 0.9) {
      setConfirmed(true);
      setProgress(1);
      setTimeout(() => {
        onConfirm();
        setTimeout(() => {
          setConfirmed(false);
          setProgress(0);
        }, 1500);
      }, 300);
    } else {
      setProgress(0);
    }
  }, [progress, onConfirm, disabled, confirmed]);

  return (
    <div
      ref={containerRef}
      style={{
        position: 'relative',
        height: 48,
        background: colors.background.elevated,
        borderRadius: 24,
        overflow: 'hidden',
        border: `1px solid ${colors.border.subtle}`,
        opacity: disabled ? 0.5 : 1,
        cursor: disabled ? 'not-allowed' : 'default',
      }}
    >
      <motion.div
        style={{
          position: 'absolute',
          inset: 0,
          background: `linear-gradient(90deg, ${variantColors[variant]}33 0%, ${variantColors[variant]}66 100%)`,
          transformOrigin: 'left',
        }}
        animate={{ scaleX: progress }}
        transition={{ duration: 0.1 }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 13,
          fontWeight: 500,
          color: confirmed ? variantColors[variant] : colors.text.secondary,
          transition: 'color 0.2s ease',
        }}
      >
        {confirmed ? (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            style={{ display: 'flex', alignItems: 'center', gap: 8 }}
          >
            <CheckCircle size={18} />
            Confirmed!
          </motion.div>
        ) : (
          <>Slide to {label}</>
        )}
      </div>
      {!confirmed && (
        <motion.div
          drag={disabled ? false : 'x'}
          dragConstraints={containerRef}
          dragElastic={0}
          onDrag={handleDrag}
          onDragEnd={handleDragEnd}
          animate={{ x: progress * ((containerRef.current?.offsetWidth || 200) - 56) }}
          style={{
            position: 'absolute',
            left: 4,
            top: 4,
            width: 40,
            height: 40,
            borderRadius: 20,
            background: variantColors[variant],
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: disabled ? 'not-allowed' : 'grab',
            boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
          }}
          whileDrag={{ cursor: 'grabbing', scale: 1.05 }}
        >
          <ChevronRight size={20} color="#fff" />
        </motion.div>
      )}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// ACTION BUTTON
// ═══════════════════════════════════════════════════════════════

interface ActionButtonProps {
  icon?: React.ReactNode;
  label: string;
  onClick: () => void;
  primary?: boolean;
  variant?: 'default' | 'danger';
}

const ActionButton: React.FC<ActionButtonProps> = ({ icon, label, onClick, primary, variant }) => {
  const [hovered, setHovered] = useState(false);

  return (
    <button
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={onClick}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        padding: '12px 16px',
        background: primary 
          ? colors.status.info.base 
          : variant === 'danger' && hovered
          ? colors.status.danger.bg
          : hovered 
          ? colors.background.hover 
          : colors.background.elevated,
        border: `1px solid ${primary 
          ? colors.status.info.base 
          : variant === 'danger' 
          ? colors.status.danger.base + '33'
          : colors.border.subtle}`,
        borderRadius: 8,
        cursor: 'pointer',
        color: primary 
          ? '#fff' 
          : variant === 'danger' 
          ? colors.status.danger.base 
          : colors.text.primary,
        fontSize: 13,
        fontWeight: 500,
        transition: 'all 0.15s ease',
        flex: 1,
      }}
    >
      {icon}
      {label}
    </button>
  );
};

// ═══════════════════════════════════════════════════════════════
// MAIN DETAIL PANEL
// ═══════════════════════════════════════════════════════════════

export const DetailPanel: React.FC = () => {
  const { 
    detailPanelEntityId, 
    closeDetailPanel, 
    getEntity, 
    getConnectedEntities, 
    focusEntity,
    openDetailPanel,
    selectEntity,
  } = useOntologyGraphStore();

  const entity = detailPanelEntityId ? getEntity(detailPanelEntityId) : null;
  const connectedEntities = detailPanelEntityId ? getConnectedEntities(detailPanelEntityId) : [];

  const handleAction = (action: string) => {
    console.log('Action:', action, 'Entity:', entity?.id);
  };

  const handleSelectConnected = (id: string) => {
    focusEntity(id);
    selectEntity(id);
    openDetailPanel(id);
  };

  return (
    <AnimatePresence>
      {entity && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeDetailPanel}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0, 0, 0, 0.3)',
              zIndex: 95,
            }}
          />
          
          <motion.div
            initial={{ x: '100%', opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
            style={{
              position: 'fixed',
              top: 0,
              right: 0,
              bottom: 0,
              width: 420,
              background: colors.background.surface,
              borderLeft: `1px solid ${colors.border.subtle}`,
              boxShadow: '-8px 0 24px rgba(0, 0, 0, 0.4)',
              zIndex: 100,
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            {/* Header */}
            <div
              style={{
                height: 56,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0 16px',
                borderBottom: `1px solid ${colors.border.subtle}`,
              }}
            >
              <button
                onClick={closeDetailPanel}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  background: 'transparent',
                  border: 'none',
                  color: colors.text.secondary,
                  cursor: 'pointer',
                  fontSize: 14,
                  padding: '8px 0',
                }}
              >
                <ArrowLeft size={16} />
                Back
              </button>
              <button
                onClick={closeDetailPanel}
                style={{
                  width: 32,
                  height: 32,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'transparent',
                  border: 'none',
                  borderRadius: 6,
                  cursor: 'pointer',
                  color: colors.text.secondary,
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Content */}
            <div style={{ flex: 1, overflowY: 'auto', padding: 24 }}>
              {/* Entity Card (Hero) */}
              <EntityHeroCard entity={entity} />

              {/* Entity-specific content */}
              {entity.type === 'party' && <PartyDetails entity={entity as PartyEntity} onAction={handleAction} />}
              {entity.type === 'deal' && <DealDetails entity={entity as DealEntity} onAction={handleAction} />}
              {entity.type === 'document' && <DocumentDetails entity={entity as DocumentEntity} onAction={handleAction} />}
              {entity.type === 'money_flow' && <MoneyFlowDetails entity={entity as MoneyFlowEntity} onAction={handleAction} />}
              {entity.type === 'discrepancy' && <DiscrepancyDetails entity={entity as DiscrepancyEntity} onAction={handleAction} />}

              {/* Connected Entities */}
              {connectedEntities.length > 0 && (
                <Section title="Connected Entities">
                  {connectedEntities.slice(0, 5).map((connected) => (
                    <ConnectedEntityCard
                      key={connected.id}
                      entity={connected}
                      onClick={() => handleSelectConnected(connected.id)}
                    />
                  ))}
                  {connectedEntities.length > 5 && (
                    <div style={{ fontSize: 13, color: colors.text.tertiary, marginTop: 8 }}>
                      + {connectedEntities.length - 5} more connections
                    </div>
                  )}
                </Section>
              )}

              {/* Quick Actions */}
              <Section title="Quick Actions">
                <ActionButton 
                  primary 
                  icon={<Eye size={16} />}
                  label="View in Graph" 
                  onClick={() => {
                    focusEntity(entity.id);
                    closeDetailPanel();
                  }} 
                />
                <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                  <ActionButton icon={<ExternalLink size={16} />} label="Export" onClick={() => handleAction('export')} />
                  <ActionButton icon={<RefreshCw size={16} />} label="Refresh" onClick={() => handleAction('refresh')} />
                </div>
              </Section>

              {/* Metadata */}
              <div style={{
                marginTop: 16,
                padding: 12,
                background: colors.background.elevated,
                borderRadius: 8,
                fontSize: 11,
                color: colors.text.tertiary,
              }}>
                <div style={{ marginBottom: 4 }}>
                  <span style={{ color: colors.text.secondary }}>ID:</span> {entity.id}
                </div>
                <div style={{ marginBottom: 4 }}>
                  <span style={{ color: colors.text.secondary }}>Created:</span> {formatDate(entity.createdAt)}
                </div>
                <div>
                  <span style={{ color: colors.text.secondary }}>Updated:</span> {formatDate(entity.updatedAt)}
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

// ═══════════════════════════════════════════════════════════════
// ENTITY HERO CARD
// ═══════════════════════════════════════════════════════════════

const EntityHeroCard: React.FC<{ entity: AnyEntity }> = ({ entity }) => {
  const statusColors = getStatusColor(entity.status);
  const entityColor = getEntityColor(entity.type as any);

  const typeLabels: Record<string, string> = {
    fund: 'Fund',
    deal: 'Deal',
    party: 'Party',
    document: 'Document',
    money_flow: 'Money Flow',
    discrepancy: 'Discrepancy',
  };

  return (
    <div
      style={{
        padding: 20,
        background: colors.background.elevated,
        borderRadius: 16,
        border: `1px solid ${colors.border.subtle}`,
        marginBottom: 24,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: 12,
            background: `${entityColor}20`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {entity.type === 'party' && <Users size={24} color={entityColor} />}
          {entity.type === 'deal' && <FileText size={24} color={entityColor} />}
          {entity.type === 'document' && <FileText size={24} color={entityColor} />}
          {entity.type === 'money_flow' && <DollarSign size={24} color={entityColor} />}
          {entity.type === 'discrepancy' && <AlertCircle size={24} color={entityColor} />}
          {entity.type === 'fund' && <Building2 size={24} color={entityColor} />}
        </div>
        <div>
          <div style={{ fontSize: 11, color: colors.text.tertiary, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            {typeLabels[entity.type] || entity.type}
          </div>
          <div style={{ fontSize: 18, fontWeight: 600, color: colors.text.primary }}>{entity.displayName || entity.id}</div>
        </div>
      </div>

      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '4px 10px',
          borderRadius: 9999,
          background: statusColors.bg,
          color: statusColors.base,
          fontSize: 12,
          fontWeight: 500,
        }}
      >
        {entity.status === 'verified' && <Check size={12} />}
        {entity.status === 'pending' && <Clock size={12} />}
        {entity.status === 'problem' && <AlertCircle size={12} />}
        {entity.status === 'verified' ? 'Verified' : entity.status === 'pending' ? 'Pending' : 'Issue'}
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// ENTITY-SPECIFIC DETAILS WITH SLIDE-TO-CONFIRM
// ═══════════════════════════════════════════════════════════════

const PartyDetails: React.FC<{ entity: PartyEntity; onAction: (action: string) => void }> = ({ entity, onAction }) => {
  const checks = [
    { key: 'kyc', label: 'KYC Complete', verified: entity.verificationStatus.kyc, required: true },
    { key: 'bankAccount', label: 'Bank Account Confirmed', verified: entity.verificationStatus.bankAccount, required: true },
    { key: 'signers', label: 'Authorized Signers', verified: entity.verificationStatus.signers, required: true },
    { key: 'wireInstructions', label: 'Wire Instructions Validated', verified: entity.verificationStatus.wireInstructions },
    { key: 'taxDocuments', label: 'Tax Documents', verified: entity.verificationStatus.taxDocuments },
  ];

  const allRequiredVerified = checks.filter(c => c.required).every(c => c.verified);
  const verifiedCount = checks.filter(c => c.verified).length;

  return (
    <>
      <Section title="Verification Status">
        {/* Progress bar */}
        <div style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 12 }}>
            <span style={{ color: colors.text.secondary }}>Progress</span>
            <span style={{ color: colors.text.primary, fontWeight: 500 }}>{verifiedCount}/{checks.length}</span>
          </div>
          <div style={{ height: 6, background: colors.background.elevated, borderRadius: 3, overflow: 'hidden' }}>
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${(verifiedCount / checks.length) * 100}%` }}
              transition={{ duration: 0.5 }}
              style={{
                height: '100%',
                background: verifiedCount === checks.length ? colors.status.success.base : colors.status.info.base,
                borderRadius: 3,
              }}
            />
          </div>
        </div>

        {checks.map(({ key, label, verified, required }) => (
          <div
            key={key}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '12px 0',
              borderBottom: `1px solid ${colors.border.subtle}`,
            }}
          >
            <div
              style={{
                width: 24,
                height: 24,
                borderRadius: 6,
                background: verified ? colors.status.success.bg : colors.background.hover,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {verified ? (
                <Check size={14} color={colors.status.success.base} />
              ) : (
                <Clock size={14} color={colors.text.tertiary} />
              )}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 14, color: verified ? colors.text.primary : colors.text.secondary }}>{label}</div>
            </div>
            {required && !verified && (
              <span style={{ fontSize: 10, color: colors.status.danger.base, padding: '2px 6px', background: colors.status.danger.bg, borderRadius: 4 }}>
                Required
              </span>
            )}
          </div>
        ))}
      </Section>

      <Section title="Actions">
        <SlideToConfirm 
          label="Verify Party" 
          onConfirm={() => onAction('verify')}
          variant="success"
          disabled={!allRequiredVerified}
        />
        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          <ActionButton icon={<Send size={16} />} label="Request Docs" onClick={() => onAction('request_docs')} />
          <ActionButton icon={<Eye size={16} />} label="View Profile" onClick={() => onAction('view_profile')} />
        </div>
      </Section>
    </>
  );
};

const DealDetails: React.FC<{ entity: DealEntity; onAction: (action: string) => void }> = ({ entity, onAction }) => {
  return (
    <>
      <Section title="Deal Information">
        <InfoRow label="Purchase Price" value={formatCurrency(entity.purchasePrice)} highlight />
        <InfoRow label="Stage" value={entity.stage.replace('_', ' ')} />
        <InfoRow label="Target Close" value={formatDate(entity.targetCloseDate)} />
        <InfoRow label="Days to Close" value={`${entity.daysToClose} days`} />
        <InfoRow label="Health Score" value={`${entity.healthScore}%`} status={entity.healthScore >= 80 ? 'success' : entity.healthScore >= 60 ? 'warning' : 'danger'} />
      </Section>

      <Section title="Summary">
        <div style={{ display: 'flex', gap: 12 }}>
          <StatCard label="Parties" value={entity.partyCount} />
          <StatCard label="Documents" value={entity.documentCount} />
          <StatCard label="Issues" value={entity.problemCount} danger={entity.problemCount > 0} />
        </div>
      </Section>

      <Section title="Actions">
        <SlideToConfirm 
          label="Approve for Closing" 
          onConfirm={() => onAction('approve')}
          variant="success"
          disabled={entity.problemCount > 0}
        />
        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          <ActionButton icon={<FileText size={16} />} label="Closing Memo" onClick={() => onAction('memo')} />
          <ActionButton icon={<RefreshCw size={16} />} label="Verify All" onClick={() => onAction('verify_all')} />
        </div>
      </Section>
    </>
  );
};

const DocumentDetails: React.FC<{ entity: DocumentEntity; onAction: (action: string) => void }> = ({ entity, onAction }) => {
  return (
    <>
      <Section title="Document Information">
        <InfoRow label="File Name" value={entity.fileName} />
        <InfoRow label="Type" value={entity.documentType.replace('_', ' ')} />
        <InfoRow label="Pages" value={`${entity.pageCount} pages`} />
        <InfoRow label="Extraction Status" value={entity.extractionStatus} status={entity.extractionStatus === 'complete' ? 'success' : 'warning'} />
        <InfoRow label="Confidence" value={`${Math.round(entity.extractionConfidence * 100)}%`} status={entity.extractionConfidence >= 0.9 ? 'success' : 'warning'} />
        <InfoRow label="Fields Extracted" value={`${entity.fieldCount} fields`} />
        {entity.discrepancyCount > 0 && (
          <InfoRow label="Discrepancies" value={`${entity.discrepancyCount} issues`} status="danger" />
        )}
      </Section>

      <Section title="Actions">
        <div style={{ display: 'flex', gap: 8 }}>
          <ActionButton primary icon={<Eye size={16} />} label="View" onClick={() => onAction('view')} />
          <ActionButton icon={<Download size={16} />} label="Download" onClick={() => onAction('download')} />
        </div>
        <div style={{ marginTop: 8 }}>
          <ActionButton icon={<RefreshCw size={16} />} label="Re-extract Fields" onClick={() => onAction('reextract')} />
        </div>
      </Section>
    </>
  );
};

const MoneyFlowDetails: React.FC<{ entity: MoneyFlowEntity; onAction: (action: string) => void }> = ({ entity, onAction }) => {
  return (
    <>
      <Section title="Payment Information">
        {/* Amount highlight */}
        <div style={{
          padding: 16,
          background: `linear-gradient(135deg, ${colors.status.success.bg} 0%, ${colors.background.elevated} 100%)`,
          borderRadius: 12,
          marginBottom: 16,
          textAlign: 'center',
        }}>
          <div style={{ fontSize: 11, color: colors.text.tertiary, marginBottom: 4 }}>Transfer Amount</div>
          <div style={{ fontSize: 28, fontWeight: 600, color: colors.status.success.base }}>{formatCurrency(entity.amount)}</div>
          <div style={{ fontSize: 12, color: colors.text.secondary, marginTop: 4 }}>{entity.currency}</div>
        </div>

        <InfoRow label="Purpose" value={entity.purpose.replace('_', ' ')} />
        <InfoRow label="Method" value={entity.paymentMethod.toUpperCase()} />
        <InfoRow label="Status" value={entity.flowStatus} status={entity.flowStatus === 'completed' ? 'success' : 'warning'} />
        <InfoRow label="Priority" value={`Tier ${entity.tier}`} />
      </Section>

      <Section title="Actions">
        <SlideToConfirm 
          label="Approve Payment" 
          onConfirm={() => onAction('approve')}
          variant="success"
        />
        <div style={{ marginTop: 12 }}>
          <ActionButton icon={<Lock size={16} />} label="Hold Payment" onClick={() => onAction('hold')} variant="danger" />
        </div>
      </Section>
    </>
  );
};

const DiscrepancyDetails: React.FC<{ entity: DiscrepancyEntity; onAction: (action: string) => void }> = ({ entity, onAction }) => {
  return (
    <>
      {/* Alert banner */}
      <div style={{
        padding: 12,
        background: colors.status.danger.bg,
        border: `1px solid ${colors.status.danger.base}33`,
        borderRadius: 8,
        marginBottom: 16,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <AlertTriangle size={16} color={colors.status.danger.base} />
          <span style={{ fontSize: 12, fontWeight: 600, color: colors.status.danger.base, textTransform: 'uppercase' }}>
            {entity.severity} Severity
          </span>
        </div>
        <div style={{ fontSize: 13, color: colors.text.primary }}>{entity.description}</div>
      </div>

      <Section title="Discrepancy Details">
        <InfoRow label="Field" value={entity.fieldName} />
        <InfoRow label="Impact" value={entity.impact} />
      </Section>

      <Section title="Conflicting Values">
        <div style={{ display: 'flex', gap: 12 }}>
          <div style={{ flex: 1, padding: 12, background: colors.background.elevated, borderRadius: 8 }}>
            <div style={{ fontSize: 11, color: colors.text.tertiary, marginBottom: 4 }}>{entity.sourceAName}</div>
            <div style={{ fontSize: 14, fontFamily: typography.fontFamily.mono, color: colors.text.primary }}>{entity.sourceAValue}</div>
          </div>
          <div style={{ flex: 1, padding: 12, background: colors.background.elevated, borderRadius: 8 }}>
            <div style={{ fontSize: 11, color: colors.text.tertiary, marginBottom: 4 }}>{entity.sourceBName}</div>
            <div style={{ fontSize: 14, fontFamily: typography.fontFamily.mono, color: colors.status.danger.base }}>{entity.sourceBValue}</div>
          </div>
        </div>
      </Section>

      <Section title="Actions">
        <SlideToConfirm 
          label="Resolve Issue" 
          onConfirm={() => onAction('resolve')}
          variant="success"
        />
        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          <ActionButton icon={<AlertCircle size={16} />} label="Escalate" onClick={() => onAction('escalate')} variant="danger" />
          <ActionButton icon={<XCircle size={16} />} label="False Positive" onClick={() => onAction('false_positive')} />
        </div>
      </Section>
    </>
  );
};

// ═══════════════════════════════════════════════════════════════
// HELPER COMPONENTS
// ═══════════════════════════════════════════════════════════════

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div style={{ marginBottom: 24 }}>
    <div style={{ ...typography.overline, color: colors.text.tertiary, marginBottom: 12 }}>{title}</div>
    {children}
  </div>
);

const InfoRow: React.FC<{ label: string; value: string; highlight?: boolean; status?: 'success' | 'warning' | 'danger' }> = ({ label, value, highlight, status }) => {
  const statusColors = status ? getStatusColor(status === 'warning' ? 'pending' : status === 'danger' ? 'problem' : 'verified') : null;

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        padding: '8px 0',
        borderBottom: `1px solid ${colors.border.subtle}`,
      }}
    >
      <span style={{ fontSize: 13, color: colors.text.tertiary }}>{label}</span>
      <span style={{ 
        fontSize: 13, 
        color: statusColors ? statusColors.base : highlight ? colors.status.info.base : colors.text.primary, 
        fontWeight: highlight ? 600 : 500,
        textTransform: 'capitalize',
      }}>
        {value}
      </span>
    </div>
  );
};

const StatCard: React.FC<{ label: string; value: number; danger?: boolean }> = ({ label, value, danger }) => (
  <div
    style={{
      flex: 1,
      padding: 12,
      background: colors.background.elevated,
      borderRadius: 8,
      textAlign: 'center',
    }}
  >
    <div style={{ fontSize: 20, fontWeight: 600, color: danger ? colors.status.danger.base : colors.text.primary }}>{value}</div>
    <div style={{ fontSize: 11, color: colors.text.tertiary }}>{label}</div>
  </div>
);

const ConnectedEntityCard: React.FC<{ entity: AnyEntity; onClick: () => void }> = ({ entity, onClick }) => {
  const entityColor = getEntityColor(entity.type as any);
  const statusColors = getStatusColor(entity.status);

  return (
    <button
      onClick={onClick}
      style={{
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '10px 12px',
        background: colors.background.elevated,
        border: `1px solid ${colors.border.subtle}`,
        borderRadius: 8,
        cursor: 'pointer',
        marginBottom: 8,
        transition: 'all 0.15s ease',
        textAlign: 'left',
      }}
    >
      <div
        style={{
          width: 32,
          height: 32,
          borderRadius: 8,
          background: `${entityColor}20`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {entity.type === 'party' && <Users size={16} color={entityColor} />}
        {entity.type === 'deal' && <FileText size={16} color={entityColor} />}
        {entity.type === 'document' && <FileText size={16} color={entityColor} />}
        {entity.type === 'money_flow' && <DollarSign size={16} color={entityColor} />}
        {entity.type === 'discrepancy' && <AlertCircle size={16} color={entityColor} />}
        {entity.type === 'fund' && <Building2 size={16} color={entityColor} />}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 500, color: colors.text.primary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {entity.displayName || entity.id}
        </div>
        <div style={{ fontSize: 11, color: colors.text.tertiary, textTransform: 'capitalize' }}>
          {entity.type.replace('_', ' ')}
        </div>
      </div>
      <div style={{ width: 6, height: 6, borderRadius: '50%', background: statusColors.base }} />
      <ChevronRight size={14} color={colors.text.tertiary} />
    </button>
  );
};

export default DetailPanel;
