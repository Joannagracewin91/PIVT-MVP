/**
 * EntityInspector - Unified Entity Detail Panel
 * 
 * Works in both Cover Mode and Glass Mode.
 * Shows entity details, related entities, available actions, and audit history.
 * 
 * Cover Mode: Slides in from right or expands inline
 * Glass Mode: Slides in from right (alongside graph)
 */

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { springConfig } from '@/lib/animations';
import { usePIVTStore, useMode, Entity, EntityType } from '@/stores/pivtStore';
import { SlideToConfirm } from './SlideToConfirm';
import { 
  X, 
  ExternalLink, 
  Mail, 
  Phone, 
  Building2, 
  FileText, 
  DollarSign,
  Check,
  Clock,
  AlertCircle,
  ChevronRight,
  History,
  Link2,
  Shield,
  Banknote
} from 'lucide-react';

interface EntityInspectorProps {
  className?: string;
}

export const EntityInspector: React.FC<EntityInspectorProps> = ({ className = '' }) => {
  const mode = useMode();
  const { 
    selectedEntity, 
    clearSelectedEntity, 
    inspectorOpen,
    stakeholders,
    documents,
    payments,
    selectEntityById,
    approvePayment,
  } = usePIVTStore();

  if (!selectedEntity || !inspectorOpen) return null;

  const isCover = mode === 'cover';
  
  // Get related entities based on selected entity type
  const getRelatedEntities = () => {
    if (!selectedEntity) return [];
    
    switch (selectedEntity.type) {
      case 'stakeholder':
        // Find documents and payments related to this stakeholder
        const relatedDocs = documents.filter(d => d.stakeholderId === selectedEntity.id);
        const relatedPayments = payments.filter(p => p.recipientId === selectedEntity.id);
        return [
          ...relatedDocs.map(d => ({ id: d.id, type: 'document' as EntityType, name: d.name, status: d.status })),
          ...relatedPayments.map(p => ({ id: p.id, type: 'payment' as EntityType, name: `Payment: $${(p.amount / 1000000).toFixed(1)}M`, status: p.status })),
        ];
      case 'payment':
        // Find the stakeholder for this payment
        const paymentData = selectedEntity.data as any;
        const stakeholder = stakeholders.find(s => s.id === paymentData?.recipientId);
        if (stakeholder) {
          return [{ id: stakeholder.id, type: 'stakeholder' as EntityType, name: stakeholder.name, status: stakeholder.status }];
        }
        return [];
      case 'document':
        // Find the stakeholder for this document
        const docData = selectedEntity.data as any;
        const docStakeholder = stakeholders.find(s => s.id === docData?.stakeholderId);
        if (docStakeholder) {
          return [{ id: docStakeholder.id, type: 'stakeholder' as EntityType, name: docStakeholder.name, status: docStakeholder.status }];
        }
        return [];
      default:
        return [];
    }
  };

  const relatedEntities = getRelatedEntities();

  // Get status color
  const getStatusColor = (status: string) => {
    if (['verified', 'approved', 'completed', 'clear'].includes(status)) return '#00C853';
    if (['pending', 'processing', 'in_review'].includes(status)) return '#FF9500';
    if (['blocked', 'failed', 'missing', 'rejected', 'flagged'].includes(status)) return '#FF3B30';
    return '#8E8E93';
  };

  // Get entity icon
  const getEntityIcon = (type: EntityType) => {
    switch (type) {
      case 'stakeholder': return <Building2 className="w-5 h-5" />;
      case 'document': return <FileText className="w-5 h-5" />;
      case 'payment': return <DollarSign className="w-5 h-5" />;
      case 'deal': return <Banknote className="w-5 h-5" />;
      default: return <FileText className="w-5 h-5" />;
    }
  };

  // Get status icon
  const getStatusIcon = (status: string) => {
    if (['verified', 'approved', 'completed', 'clear'].includes(status)) return <Check className="w-4 h-4" />;
    if (['pending', 'processing', 'in_review'].includes(status)) return <Clock className="w-4 h-4" />;
    return <AlertCircle className="w-4 h-4" />;
  };

  // Render entity-specific details
  const renderEntityDetails = () => {
    if (!selectedEntity.data) return null;
    const data = selectedEntity.data as any;

    switch (selectedEntity.type) {
      case 'stakeholder':
        return (
          <div className="space-y-4">
            {/* Contact Info */}
            <div className="space-y-2">
              <h4 className={`text-xs font-medium uppercase tracking-wider ${isCover ? 'text-black/60' : 'text-white/40'}`}>
                Contact
              </h4>
              <div className="space-y-2">
                <div className={`flex items-center gap-2 text-sm ${isCover ? 'text-black/60' : 'text-white/60'}`}>
                  <Mail className="w-4 h-4" />
                  <span>{data.email}</span>
                </div>
              </div>
            </div>

            {/* KYC Status */}
            <div className="space-y-2">
              <h4 className={`text-xs font-medium uppercase tracking-wider ${isCover ? 'text-black/60' : 'text-white/40'}`}>
                Compliance
              </h4>
              <div className="grid grid-cols-2 gap-2">
                <div className={`p-3 rounded-xl ${isCover ? 'bg-black/5' : 'bg-white/5'}`}>
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4" style={{ color: data.kycComplete ? '#00C853' : '#FF9500' }} />
                    <span className={`text-xs ${isCover ? 'text-black/60' : 'text-white/60'}`}>KYC</span>
                  </div>
                  <p className={`text-sm font-medium mt-1 ${isCover ? 'text-black' : 'text-white'}`}>
                    {data.kycComplete ? 'Complete' : 'Pending'}
                  </p>
                </div>
                <div className={`p-3 rounded-xl ${isCover ? 'bg-black/5' : 'bg-white/5'}`}>
                  <div className="flex items-center gap-2">
                    <Banknote className="w-4 h-4" style={{ color: data.bankConnected ? '#00C853' : '#FF9500' }} />
                    <span className={`text-xs ${isCover ? 'text-black/60' : 'text-white/60'}`}>Bank</span>
                  </div>
                  <p className={`text-sm font-medium mt-1 ${isCover ? 'text-black' : 'text-white'}`}>
                    {data.bankConnected ? 'Connected' : 'Pending'}
                  </p>
                </div>
              </div>
            </div>

            {/* Missing Items */}
            {data.missing && data.missing.length > 0 && (
              <div className="space-y-2">
                <h4 className={`text-xs font-medium uppercase tracking-wider ${isCover ? 'text-black/60' : 'text-white/40'}`}>
                  Missing Items
                </h4>
                <div className="flex flex-wrap gap-2">
                  {data.missing.map((item: string, i: number) => (
                    <span
                      key={i}
                      className="px-2 py-1 rounded text-xs font-medium bg-[#FF3B30]/10 text-[#FF3B30]"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Amount */}
            <div className="space-y-2">
              <h4 className={`text-xs font-medium uppercase tracking-wider ${isCover ? 'text-black/60' : 'text-white/40'}`}>
                Disbursement Amount
              </h4>
              <p className={`text-2xl font-semibold ${isCover ? 'text-black' : 'text-white'}`}>
                ${(data.amount / 1000000).toFixed(1)}M
              </p>
            </div>
          </div>
        );

      case 'payment':
        return (
          <div className="space-y-4">
            {/* Amount */}
            <div className="space-y-2">
              <h4 className={`text-xs font-medium uppercase tracking-wider ${isCover ? 'text-black/60' : 'text-white/40'}`}>
                Payment Amount
              </h4>
              <p className={`text-3xl font-semibold ${isCover ? 'text-black' : 'text-white'}`}>
                ${(data.amount / 1000000).toFixed(1)}M
              </p>
            </div>

            {/* Tier */}
            <div className="space-y-2">
              <h4 className={`text-xs font-medium uppercase tracking-wider ${isCover ? 'text-black/60' : 'text-white/40'}`}>
                Waterfall Tier
              </h4>
              <p className={`text-lg font-medium ${isCover ? 'text-black' : 'text-white'}`}>
                Tier {data.tier}
              </p>
            </div>

            {/* Status */}
            <div className="space-y-2">
              <h4 className={`text-xs font-medium uppercase tracking-wider ${isCover ? 'text-black/60' : 'text-white/40'}`}>
                Status
              </h4>
              <div 
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium"
                style={{ 
                  backgroundColor: `${getStatusColor(data.status)}20`,
                  color: getStatusColor(data.status)
                }}
              >
                {getStatusIcon(data.status)}
                <span className="capitalize">{data.status}</span>
              </div>
            </div>

            {/* Approve Action */}
            {data.status === 'pending' && (
              <div className="pt-4">
                <SlideToConfirm
                  onConfirm={() => approvePayment(selectedEntity.id, 'Current User')}
                  amount={data.amount}
                  recipient={data.recipientName}
                />
              </div>
            )}
          </div>
        );

      case 'document':
        return (
          <div className="space-y-4">
            {/* Document Type */}
            <div className="space-y-2">
              <h4 className={`text-xs font-medium uppercase tracking-wider ${isCover ? 'text-black/60' : 'text-white/40'}`}>
                Document Type
              </h4>
              <p className={`text-lg font-medium capitalize ${isCover ? 'text-black' : 'text-white'}`}>
                {data.type}
              </p>
            </div>

            {/* Status */}
            <div className="space-y-2">
              <h4 className={`text-xs font-medium uppercase tracking-wider ${isCover ? 'text-black/60' : 'text-white/40'}`}>
                Status
              </h4>
              <div 
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium"
                style={{ 
                  backgroundColor: `${getStatusColor(data.status)}20`,
                  color: getStatusColor(data.status)
                }}
              >
                {getStatusIcon(data.status)}
                <span className="capitalize">{data.status}</span>
              </div>
            </div>

            {/* Upload Date */}
            {data.uploadedAt && (
              <div className="space-y-2">
                <h4 className={`text-xs font-medium uppercase tracking-wider ${isCover ? 'text-black/60' : 'text-white/40'}`}>
                  Uploaded
                </h4>
                <p className={`text-sm ${isCover ? 'text-black/60' : 'text-white/60'}`}>
                  {data.uploadedAt}
                </p>
              </div>
            )}
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <AnimatePresence>
      {inspectorOpen && selectedEntity && (
        <>
          {/* Backdrop for mobile/smaller screens */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className={`fixed inset-0 z-40 lg:hidden ${isCover ? 'bg-black/20' : 'bg-black/50'}`}
            onClick={clearSelectedEntity}
          />

          {/* Inspector Panel */}
          <motion.div
            initial={{ x: '100%', opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0 }}
            transition={springConfig.standard}
            className={`fixed right-0 top-0 h-full w-full max-w-md z-50 overflow-y-auto ${
              isCover 
                ? 'bg-white border-l border-black/10 shadow-2xl' 
                : 'bg-[#111111] border-l border-white/10'
            } ${className}`}
          >
            {/* Header */}
            <div className={`sticky top-0 z-10 p-6 border-b ${isCover ? 'bg-white border-black/5' : 'bg-[#111111] border-white/10'}`}>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div 
                    className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                      isCover ? 'bg-black/5' : 'bg-white/10'
                    }`}
                    style={{ color: getStatusColor((selectedEntity.data as any)?.status || 'pending') }}
                  >
                    {getEntityIcon(selectedEntity.type)}
                  </div>
                  <div>
                    <h2 className={`text-lg font-semibold ${isCover ? 'text-black' : 'text-white'}`}>
                      {selectedEntity.name}
                    </h2>
                    <p className={`text-sm capitalize ${isCover ? 'text-black/60' : 'text-white/40'}`}>
                      {selectedEntity.type}
                    </p>
                  </div>
                </div>
                <button
                  onClick={clearSelectedEntity}
                  className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                    isCover ? 'hover:bg-black/5' : 'hover:bg-white/10'
                  }`}
                >
                  <X className={`w-5 h-5 ${isCover ? 'text-black/60' : 'text-white/40'}`} />
                </button>
              </div>

              {/* Status Badge */}
              {selectedEntity.data && (selectedEntity.data as any).status && (
                <div className="mt-4">
                  <div 
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium"
                    style={{ 
                      backgroundColor: `${getStatusColor((selectedEntity.data as any).status)}20`,
                      color: getStatusColor((selectedEntity.data as any).status)
                    }}
                  >
                    {getStatusIcon((selectedEntity.data as any).status)}
                    <span className="capitalize">{(selectedEntity.data as any).status}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Content */}
            <div className="p-6 space-y-6">
              {/* Entity Details */}
              {renderEntityDetails()}

              {/* Related Entities */}
              {relatedEntities.length > 0 && (
                <div className="space-y-3">
                  <h4 className={`text-xs font-medium uppercase tracking-wider ${isCover ? 'text-black/60' : 'text-white/40'}`}>
                    <Link2 className="w-3 h-3 inline mr-1" />
                    Related
                  </h4>
                  <div className="space-y-2">
                    {relatedEntities.map((entity) => (
                      <button
                        key={entity.id}
                        onClick={() => selectEntityById(entity.id, entity.type)}
                        className={`w-full p-3 rounded-xl flex items-center justify-between transition-colors ${
                          isCover ? 'bg-black/5 hover:bg-black/10' : 'bg-white/5 hover:bg-white/10'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                            isCover ? 'bg-white' : 'bg-white/10'
                          }`}>
                            {getEntityIcon(entity.type)}
                          </div>
                          <div className="text-left">
                            <p className={`text-sm font-medium ${isCover ? 'text-black' : 'text-white'}`}>
                              {entity.name}
                            </p>
                            <p className={`text-xs capitalize ${isCover ? 'text-black/60' : 'text-white/40'}`}>
                              {entity.type}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <div 
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: getStatusColor(entity.status) }}
                          />
                          <ChevronRight className={`w-4 h-4 ${isCover ? 'text-black/40' : 'text-white/20'}`} />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Audit History */}
              <div className="space-y-3">
                <h4 className={`text-xs font-medium uppercase tracking-wider ${isCover ? 'text-black/60' : 'text-white/40'}`}>
                  <History className="w-3 h-3 inline mr-1" />
                  Audit Trail
                </h4>
                <div className={`p-4 rounded-xl ${isCover ? 'bg-black/5' : 'bg-white/5'}`}>
                  <div className="space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="w-2 h-2 rounded-full bg-[#00C853] mt-1.5" />
                      <div>
                        <p className={`text-sm ${isCover ? 'text-black' : 'text-white'}`}>Entity created</p>
                        <p className={`text-xs ${isCover ? 'text-black/60' : 'text-white/40'}`}>Dec 20, 2024 at 10:30 AM</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-2 h-2 rounded-full bg-[#007AFF] mt-1.5" />
                      <div>
                        <p className={`text-sm ${isCover ? 'text-black' : 'text-white'}`}>Status updated</p>
                        <p className={`text-xs ${isCover ? 'text-black/60' : 'text-white/40'}`}>Dec 22, 2024 at 2:15 PM</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="space-y-3">
                <h4 className={`text-xs font-medium uppercase tracking-wider ${isCover ? 'text-black/60' : 'text-white/40'}`}>
                  Actions
                </h4>
                <div className="grid grid-cols-2 gap-2">
                  <button className={`p-3 rounded-xl text-sm font-medium transition-colors ${
                    isCover ? 'bg-black/5 hover:bg-black/10 text-black' : 'bg-white/5 hover:bg-white/10 text-white'
                  }`}>
                    <Mail className="w-4 h-4 mx-auto mb-1" />
                    Contact
                  </button>
                  <button className={`p-3 rounded-xl text-sm font-medium transition-colors ${
                    isCover ? 'bg-black/5 hover:bg-black/10 text-black' : 'bg-white/5 hover:bg-white/10 text-white'
                  }`}>
                    <ExternalLink className="w-4 h-4 mx-auto mb-1" />
                    Open
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default EntityInspector;
