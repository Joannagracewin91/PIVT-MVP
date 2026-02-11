/**
 * PIVT Entity Review Panel
 * Review, verify, and edit extracted entities before importing to ontology
 */

import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Check,
  X,
  AlertTriangle,
  Edit3,
  ChevronDown,
  ChevronRight,
  User,
  DollarSign,
  FileText,
  Layers,
  Shield,
  Search,
  Filter,
  CheckCircle,
  XCircle,
  Clock,
  ArrowUpRight,
  Sparkles,
} from 'lucide-react';
import { useDataIngestionStore, MappedEntity, UploadedFile } from '@/stores/dataIngestionStore';

interface EntityReviewPanelProps {
  fileId?: string;
  onImport?: (entities: MappedEntity[]) => void;
}

const entityTypeConfig = {
  stakeholder: { icon: User, color: 'text-blue-400', bg: 'bg-blue-500/10' },
  payment: { icon: DollarSign, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
  document: { icon: FileText, color: 'text-purple-400', bg: 'bg-purple-500/10' },
  kyc_check: { icon: Shield, color: 'text-amber-400', bg: 'bg-amber-500/10' },
  tranche: { icon: Layers, color: 'text-cyan-400', bg: 'bg-cyan-500/10' },
  distribution: { icon: DollarSign, color: 'text-pink-400', bg: 'bg-pink-500/10' },
};

const statusConfig = {
  pending: { icon: Clock, color: 'text-zinc-400', label: 'Pending Review' },
  verified: { icon: CheckCircle, color: 'text-emerald-400', label: 'Verified' },
  rejected: { icon: XCircle, color: 'text-red-400', label: 'Rejected' },
};

export const EntityReviewPanel: React.FC<EntityReviewPanelProps> = ({ fileId, onImport }) => {
  const { files, entityCache, verifyEntity, rejectEntity, updateEntityData, importAllVerified } = useDataIngestionStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'verified' | 'rejected'>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [expandedEntities, setExpandedEntities] = useState<Set<string>>(new Set());
  const [editingEntity, setEditingEntity] = useState<string | null>(null);

  // Get entities based on filters
  const entities = useMemo(() => {
    let result: MappedEntity[] = [];
    
    if (fileId) {
      const file = files.get(fileId);
      result = file?.mappedEntities || [];
    } else {
      result = Array.from(entityCache.values());
    }

    // Apply filters
    if (statusFilter !== 'all') {
      result = result.filter(e => e.status === statusFilter);
    }
    if (typeFilter !== 'all') {
      result = result.filter(e => e.type === typeFilter);
    }
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(e => 
        Object.values(e.data).some(v => 
          String(v).toLowerCase().includes(query)
        )
      );
    }

    return result;
  }, [fileId, files, entityCache, statusFilter, typeFilter, searchQuery]);

  // Stats
  const stats = useMemo(() => {
    const all = fileId 
      ? (files.get(fileId)?.mappedEntities || [])
      : Array.from(entityCache.values());
    
    return {
      total: all.length,
      pending: all.filter(e => e.status === 'pending').length,
      verified: all.filter(e => e.status === 'verified').length,
      rejected: all.filter(e => e.status === 'rejected').length,
    };
  }, [fileId, files, entityCache]);

  const toggleExpand = (entityId: string) => {
    const newExpanded = new Set(expandedEntities);
    if (newExpanded.has(entityId)) {
      newExpanded.delete(entityId);
    } else {
      newExpanded.add(entityId);
    }
    setExpandedEntities(newExpanded);
  };

  const handleVerifyAll = () => {
    entities.filter(e => e.status === 'pending').forEach(e => verifyEntity(e.id));
  };

  const handleImport = async () => {
    await importAllVerified();
    onImport?.(entities.filter(e => e.status === 'verified'));
  };

  return (
    <div className="flex flex-col h-full bg-zinc-950">
      {/* Header */}
      <div className="p-4 border-b border-zinc-800">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-semibold text-zinc-100">Review Entities</h2>
            <p className="text-sm text-zinc-500">
              Verify extracted data before importing to ontology
            </p>
          </div>
          
          <div className="flex items-center gap-2">
            <button
              onClick={handleVerifyAll}
              disabled={stats.pending === 0}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              <span className="text-sm">Verify All</span>
            </button>
            
            <button
              onClick={handleImport}
              disabled={stats.verified === 0}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <ArrowUpRight className="w-4 h-4" />
              <span>Import {stats.verified} to Ontology</span>
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="flex items-center gap-4">
          <StatBadge
            label="Total"
            value={stats.total}
            active={statusFilter === 'all'}
            onClick={() => setStatusFilter('all')}
          />
          <StatBadge
            label="Pending"
            value={stats.pending}
            color="text-zinc-400"
            active={statusFilter === 'pending'}
            onClick={() => setStatusFilter('pending')}
          />
          <StatBadge
            label="Verified"
            value={stats.verified}
            color="text-emerald-400"
            active={statusFilter === 'verified'}
            onClick={() => setStatusFilter('verified')}
          />
          <StatBadge
            label="Rejected"
            value={stats.rejected}
            color="text-red-400"
            active={statusFilter === 'rejected'}
            onClick={() => setStatusFilter('rejected')}
          />
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 p-4 border-b border-zinc-800 bg-zinc-900/50">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
          <input
            type="text"
            placeholder="Search entities..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-blue-500"
          />
        </div>
        
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="px-3 py-2 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-200 focus:outline-none focus:border-blue-500"
        >
          <option value="all">All Types</option>
          <option value="stakeholder">Stakeholders</option>
          <option value="payment">Payments</option>
          <option value="tranche">Tranches</option>
          <option value="document">Documents</option>
        </select>
      </div>

      {/* Entity List */}
      <div className="flex-1 overflow-y-auto p-4">
        {entities.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-zinc-500">
            <FileText className="w-12 h-12 mb-4 opacity-50" />
            <p>No entities found</p>
          </div>
        ) : (
          <div className="space-y-2">
            {entities.map(entity => (
              <EntityCard
                key={entity.id}
                entity={entity}
                isExpanded={expandedEntities.has(entity.id)}
                isEditing={editingEntity === entity.id}
                onToggleExpand={() => toggleExpand(entity.id)}
                onVerify={() => verifyEntity(entity.id)}
                onReject={(reason) => rejectEntity(entity.id, reason)}
                onEdit={() => setEditingEntity(entity.id)}
                onSaveEdit={(data) => {
                  updateEntityData(entity.id, data);
                  setEditingEntity(null);
                }}
                onCancelEdit={() => setEditingEntity(null)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

interface StatBadgeProps {
  label: string;
  value: number;
  color?: string;
  active?: boolean;
  onClick?: () => void;
}

const StatBadge: React.FC<StatBadgeProps> = ({ label, value, color = 'text-zinc-200', active, onClick }) => (
  <button
    onClick={onClick}
    className={`
      flex items-center gap-2 px-3 py-1.5 rounded-lg transition-colors
      ${active ? 'bg-zinc-700 ring-1 ring-zinc-600' : 'bg-zinc-800/50 hover:bg-zinc-800'}
    `}
  >
    <span className="text-sm text-zinc-400">{label}</span>
    <span className={`text-sm font-medium ${color}`}>{value}</span>
  </button>
);

interface EntityCardProps {
  entity: MappedEntity;
  isExpanded: boolean;
  isEditing: boolean;
  onToggleExpand: () => void;
  onVerify: () => void;
  onReject: (reason: string) => void;
  onEdit: () => void;
  onSaveEdit: (data: Record<string, any>) => void;
  onCancelEdit: () => void;
}

const EntityCard: React.FC<EntityCardProps> = ({
  entity,
  isExpanded,
  isEditing,
  onToggleExpand,
  onVerify,
  onReject,
  onEdit,
  onSaveEdit,
  onCancelEdit,
}) => {
  const [editData, setEditData] = useState<Record<string, any>>(entity.data);
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectInput, setShowRejectInput] = useState(false);

  const typeConfig = entityTypeConfig[entity.type] || entityTypeConfig.document;
  const status = statusConfig[entity.status];
  const TypeIcon = typeConfig.icon;
  const StatusIcon = status.icon;

  const displayName = entity.data.name || entity.data.legal_name || entity.data.shareholder_name || 
                      entity.data.recipient_name || entity.data.tranche_name || `Entity ${entity.sourceRow + 1}`;

  const handleSave = () => {
    onSaveEdit(editData);
  };

  return (
    <motion.div
      layout
      className={`
        rounded-lg border transition-colors
        ${entity.status === 'verified' ? 'bg-emerald-500/5 border-emerald-500/20' :
          entity.status === 'rejected' ? 'bg-red-500/5 border-red-500/20' :
          'bg-zinc-900/50 border-zinc-700'}
      `}
    >
      {/* Header */}
      <div
        onClick={onToggleExpand}
        className="flex items-center gap-3 p-4 cursor-pointer hover:bg-zinc-800/30 transition-colors"
      >
        <button className="p-1">
          {isExpanded ? (
            <ChevronDown className="w-4 h-4 text-zinc-500" />
          ) : (
            <ChevronRight className="w-4 h-4 text-zinc-500" />
          )}
        </button>

        {/* Type Icon */}
        <div className={`p-2 rounded-lg ${typeConfig.bg}`}>
          <TypeIcon className={`w-4 h-4 ${typeConfig.color}`} />
        </div>

        {/* Entity Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-medium text-zinc-200 truncate">{displayName}</span>
            <span className="text-xs px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-500 capitalize">
              {entity.type.replace('_', ' ')}
            </span>
          </div>
          <div className="text-xs text-zinc-500 mt-0.5">
            Row {entity.sourceRow + 1} • {Math.round(entity.confidence * 100)}% confidence
          </div>
        </div>

        {/* Status */}
        <div className="flex items-center gap-2">
          <StatusIcon className={`w-4 h-4 ${status.color}`} />
          <span className={`text-sm ${status.color}`}>{status.label}</span>
        </div>

        {/* Actions */}
        {entity.status === 'pending' && (
          <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
            <button
              onClick={onVerify}
              className="p-2 rounded-lg hover:bg-emerald-500/20 text-emerald-400 transition-colors"
              title="Verify"
            >
              <Check className="w-4 h-4" />
            </button>
            <button
              onClick={() => setShowRejectInput(true)}
              className="p-2 rounded-lg hover:bg-red-500/20 text-red-400 transition-colors"
              title="Reject"
            >
              <X className="w-4 h-4" />
            </button>
            <button
              onClick={onEdit}
              className="p-2 rounded-lg hover:bg-zinc-700 text-zinc-400 transition-colors"
              title="Edit"
            >
              <Edit3 className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Validation Errors */}
      {entity.validationErrors.length > 0 && (
        <div className="px-4 pb-2">
          <div className="flex items-center gap-2 text-amber-400 text-xs">
            <AlertTriangle className="w-3 h-3" />
            <span>{entity.validationErrors.join(', ')}</span>
          </div>
        </div>
      )}

      {/* Reject Input */}
      <AnimatePresence>
        {showRejectInput && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 flex items-center gap-2">
              <input
                type="text"
                placeholder="Reason for rejection..."
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                className="flex-1 px-3 py-2 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-200 text-sm focus:outline-none focus:border-red-500"
                autoFocus
              />
              <button
                onClick={() => {
                  onReject(rejectReason || 'Rejected by user');
                  setShowRejectInput(false);
                  setRejectReason('');
                }}
                className="px-3 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-sm transition-colors"
              >
                Reject
              </button>
              <button
                onClick={() => {
                  setShowRejectInput(false);
                  setRejectReason('');
                }}
                className="px-3 py-2 rounded-lg bg-zinc-700 hover:bg-zinc-600 text-zinc-300 text-sm transition-colors"
              >
                Cancel
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Expanded Content */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 border-t border-zinc-800 pt-4">
              {isEditing ? (
                <div className="space-y-3">
                  {Object.entries(editData).map(([key, value]) => (
                    <div key={key} className="flex items-center gap-3">
                      <label className="w-32 text-sm text-zinc-500 capitalize">
                        {key.replace(/_/g, ' ')}
                      </label>
                      <input
                        type="text"
                        value={value ?? ''}
                        onChange={(e) => setEditData({ ...editData, [key]: e.target.value })}
                        className="flex-1 px-3 py-2 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-200 text-sm focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  ))}
                  <div className="flex items-center gap-2 pt-2">
                    <button
                      onClick={handleSave}
                      className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm transition-colors"
                    >
                      Save Changes
                    </button>
                    <button
                      onClick={onCancelEdit}
                      className="px-4 py-2 rounded-lg bg-zinc-700 hover:bg-zinc-600 text-zinc-300 text-sm transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {Object.entries(entity.data).map(([key, value]) => (
                    <div key={key}>
                      <div className="text-xs text-zinc-500 capitalize mb-1">
                        {key.replace(/_/g, ' ')}
                      </div>
                      <div className="text-sm text-zinc-200">
                        {formatDisplayValue(value)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

function formatDisplayValue(value: any): string {
  if (value === null || value === undefined) return '—';
  if (value instanceof Date) return value.toLocaleDateString();
  if (typeof value === 'number') {
    if (Math.abs(value) >= 1000000) return `$${(value / 1000000).toFixed(2)}M`;
    if (Math.abs(value) >= 1000) return `$${(value / 1000).toFixed(1)}K`;
    return value.toLocaleString();
  }
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  return String(value);
}

export default EntityReviewPanel;
