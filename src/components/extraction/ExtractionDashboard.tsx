/**
 * Extraction Quality Dashboard with Review Queue
 * Enterprise-grade UI for monitoring and managing document extraction
 */

import React, { useState, useMemo } from 'react';
import {
  FileText,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Clock,
  TrendingUp,
  Users,
  DollarSign,
  Building,
  CreditCard,
  ChevronRight,
  ChevronDown,
  Search,
  Filter,
  RefreshCw,
  Download,
  Eye,
  Edit,
  Check,
  X,
  AlertCircle,
  Zap,
  BarChart3,
  Target,
  Layers,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import { usePipelineStore, calculatePipelineProgress } from '../../lib/extraction/batchPipeline';
import { ExtractedEntity, ExtractedField } from '../../lib/extraction/advancedExtractor';

// ============================================================================
// TYPES
// ============================================================================

interface ReviewItem {
  id: string;
  entity: ExtractedEntity;
  documentName: string;
  priority: 'critical' | 'high' | 'medium' | 'low';
  issues: string[];
  suggestedActions: string[];
}

// ============================================================================
// SUB-COMPONENTS
// ============================================================================

const ConfidenceBar: React.FC<{ confidence: number; size?: 'sm' | 'md' | 'lg' }> = ({ 
  confidence, 
  size = 'md' 
}) => {
  const height = size === 'sm' ? 'h-1' : size === 'md' ? 'h-2' : 'h-3';
  const color = confidence >= 0.9 ? 'bg-emerald-500' :
                confidence >= 0.7 ? 'bg-amber-500' :
                confidence >= 0.5 ? 'bg-orange-500' : 'bg-red-500';

  return (
    <div className={`w-full ${height} bg-zinc-700 rounded-full overflow-hidden`}>
      <div 
        className={`${height} ${color} transition-all duration-500`}
        style={{ width: `${confidence * 100}%` }}
      />
    </div>
  );
};

const StatCard: React.FC<{
  label: string;
  value: string | number;
  icon: React.ReactNode;
  trend?: { value: number; label: string };
  color?: string;
}> = ({ label, value, icon, trend, color = 'text-zinc-400' }) => (
  <div className="bg-zinc-800/50 rounded-xl p-4 border border-zinc-700/50">
    <div className="flex items-start justify-between">
      <div className={`p-2 rounded-lg bg-zinc-700/50 ${color}`}>
        {icon}
      </div>
      {trend && (
        <div className={`flex items-center gap-1 text-xs ${
          trend.value >= 0 ? 'text-emerald-400' : 'text-red-400'
        }`}>
          {trend.value >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
          {Math.abs(trend.value)}%
        </div>
      )}
    </div>
    <div className="mt-3">
      <div className="text-2xl font-bold text-zinc-100">{value}</div>
      <div className="text-sm text-zinc-500">{label}</div>
    </div>
  </div>
);

const EntityTypeIcon: React.FC<{ type: ExtractedEntity['type'] }> = ({ type }) => {
  const icons: Record<ExtractedEntity['type'], React.ReactNode> = {
    stakeholder: <Users className="w-4 h-4" />,
    payment: <DollarSign className="w-4 h-4" />,
    document: <FileText className="w-4 h-4" />,
    tranche: <Layers className="w-4 h-4" />,
    wire_instruction: <CreditCard className="w-4 h-4" />,
    company: <Building className="w-4 h-4" />,
    bank_account: <CreditCard className="w-4 h-4" />,
  };
  return <>{icons[type] || <FileText className="w-4 h-4" />}</>;
};

const FieldEditor: React.FC<{
  field: ExtractedField;
  onSave: (value: string) => void;
  onCancel: () => void;
}> = ({ field, onSave, onCancel }) => {
  const [value, setValue] = useState(String(field.value));

  return (
    <div className="flex items-center gap-2">
      <input
        type="text"
        value={value}
        onChange={e => setValue(e.target.value)}
        className="flex-1 px-2 py-1 bg-zinc-700 border border-zinc-600 rounded text-sm text-zinc-100 focus:outline-none focus:border-blue-500"
        autoFocus
      />
      <button
        onClick={() => onSave(value)}
        className="p-1 text-emerald-400 hover:bg-emerald-500/20 rounded"
      >
        <Check className="w-4 h-4" />
      </button>
      <button
        onClick={onCancel}
        className="p-1 text-red-400 hover:bg-red-500/20 rounded"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};

// ============================================================================
// PIPELINE PROGRESS PANEL
// ============================================================================

const PipelineProgressPanel: React.FC = () => {
  const pipelineState = usePipelineStore();
  const progress = calculatePipelineProgress(pipelineState);

  return (
    <div className="bg-zinc-800/50 rounded-xl p-6 border border-zinc-700/50">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-zinc-100">Processing Pipeline</h3>
        <div className="flex items-center gap-2">
          {pipelineState.status === 'running' && (
            <span className="flex items-center gap-1 text-sm text-blue-400">
              <RefreshCw className="w-4 h-4 animate-spin" />
              Processing
            </span>
          )}
          {pipelineState.status === 'completed' && (
            <span className="flex items-center gap-1 text-sm text-emerald-400">
              <CheckCircle className="w-4 h-4" />
              Complete
            </span>
          )}
          {pipelineState.status === 'paused' && (
            <span className="flex items-center gap-1 text-sm text-amber-400">
              <Clock className="w-4 h-4" />
              Paused
            </span>
          )}
        </div>
      </div>

      {/* Progress bar */}
      <div className="mb-4">
        <div className="flex items-center justify-between text-sm mb-2">
          <span className="text-zinc-400">Overall Progress</span>
          <span className="text-zinc-100 font-medium">{progress.overall.toFixed(0)}%</span>
        </div>
        <div className="h-3 bg-zinc-700 rounded-full overflow-hidden">
          <div 
            className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-500"
            style={{ width: `${progress.overall}%` }}
          />
        </div>
      </div>

      {/* Status breakdown */}
      <div className="grid grid-cols-4 gap-3 mb-4">
        <div className="text-center p-2 bg-zinc-700/30 rounded-lg">
          <div className="text-lg font-bold text-zinc-400">{progress.byStatus.queued}</div>
          <div className="text-xs text-zinc-500">Queued</div>
        </div>
        <div className="text-center p-2 bg-blue-500/10 rounded-lg border border-blue-500/20">
          <div className="text-lg font-bold text-blue-400">{progress.byStatus.processing}</div>
          <div className="text-xs text-blue-400/70">Processing</div>
        </div>
        <div className="text-center p-2 bg-emerald-500/10 rounded-lg border border-emerald-500/20">
          <div className="text-lg font-bold text-emerald-400">{progress.byStatus.completed}</div>
          <div className="text-xs text-emerald-400/70">Completed</div>
        </div>
        <div className="text-center p-2 bg-red-500/10 rounded-lg border border-red-500/20">
          <div className="text-lg font-bold text-red-400">{progress.byStatus.failed}</div>
          <div className="text-xs text-red-400/70">Failed</div>
        </div>
      </div>

      {/* Current document */}
      {progress.currentDocument && (
        <div className="flex items-center gap-2 text-sm text-zinc-400 mb-4">
          <FileText className="w-4 h-4" />
          <span className="truncate">{progress.currentDocument}</span>
        </div>
      )}

      {/* ETA */}
      <div className="flex items-center justify-between text-sm">
        <span className="text-zinc-500">Estimated time remaining</span>
        <span className="text-zinc-300 font-medium">{progress.eta}</span>
      </div>

      {/* Controls */}
      <div className="flex gap-2 mt-4 pt-4 border-t border-zinc-700">
        {pipelineState.status === 'idle' && pipelineState.queue.length > 0 && (
          <button
            onClick={() => pipelineState.start()}
            className="flex-1 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-medium transition-colors"
          >
            Start Processing
          </button>
        )}
        {pipelineState.status === 'running' && (
          <button
            onClick={() => pipelineState.pause()}
            className="flex-1 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-lg font-medium transition-colors"
          >
            Pause
          </button>
        )}
        {pipelineState.status === 'paused' && (
          <button
            onClick={() => pipelineState.resume()}
            className="flex-1 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-medium transition-colors"
          >
            Resume
          </button>
        )}
        {pipelineState.failed.length > 0 && (
          <button
            onClick={() => pipelineState.retryAll()}
            className="px-4 py-2 bg-zinc-700 hover:bg-zinc-600 text-zinc-200 rounded-lg font-medium transition-colors"
          >
            Retry Failed
          </button>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// REVIEW QUEUE PANEL
// ============================================================================

const ReviewQueuePanel: React.FC<{
  items: ReviewItem[];
  onReview: (id: string) => void;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
}> = ({ items, onReview, onApprove, onReject }) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'critical' | 'high' | 'medium' | 'low'>('all');

  const filteredItems = filter === 'all' 
    ? items 
    : items.filter(item => item.priority === filter);

  const priorityColors = {
    critical: 'bg-red-500/20 text-red-400 border-red-500/30',
    high: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
    medium: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
    low: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  };

  return (
    <div className="bg-zinc-800/50 rounded-xl border border-zinc-700/50 overflow-hidden">
      <div className="p-4 border-b border-zinc-700">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-semibold text-zinc-100">Review Queue</h3>
          <span className="px-2 py-1 bg-amber-500/20 text-amber-400 text-sm rounded-full">
            {items.length} items
          </span>
        </div>

        {/* Filters */}
        <div className="flex gap-2">
          {(['all', 'critical', 'high', 'medium', 'low'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1 text-sm rounded-full transition-colors ${
                filter === f
                  ? 'bg-zinc-600 text-zinc-100'
                  : 'bg-zinc-700/50 text-zinc-400 hover:bg-zinc-700'
              }`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
              {f !== 'all' && (
                <span className="ml-1 text-xs">
                  ({items.filter(i => i.priority === f).length})
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="max-h-96 overflow-y-auto">
        {filteredItems.length === 0 ? (
          <div className="p-8 text-center text-zinc-500">
            <CheckCircle className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>No items to review</p>
          </div>
        ) : (
          filteredItems.map(item => (
            <div key={item.id} className="border-b border-zinc-700/50 last:border-0">
              <div
                className="p-4 hover:bg-zinc-700/30 cursor-pointer transition-colors"
                onClick={() => setExpandedId(expandedId === item.id ? null : item.id)}
              >
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-zinc-700/50 rounded-lg text-zinc-400">
                    <EntityTypeIcon type={item.entity.type} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-zinc-100 truncate">
                        {String(item.entity.fields.name?.value || item.entity.id)}
                      </span>
                      <span className={`px-2 py-0.5 text-xs rounded-full border ${priorityColors[item.priority]}`}>
                        {item.priority}
                      </span>
                    </div>
                    <div className="text-sm text-zinc-500 truncate">
                      {item.documentName}
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <ConfidenceBar confidence={item.entity.confidence} size="sm" />
                      <span className="text-xs text-zinc-500">
                        {(item.entity.confidence * 100).toFixed(0)}%
                      </span>
                    </div>
                  </div>
                  <div className="text-zinc-500">
                    {expandedId === item.id ? (
                      <ChevronDown className="w-5 h-5" />
                    ) : (
                      <ChevronRight className="w-5 h-5" />
                    )}
                  </div>
                </div>
              </div>

              {/* Expanded details */}
              {expandedId === item.id && (
                <div className="px-4 pb-4 space-y-3">
                  {/* Issues */}
                  <div className="p-3 bg-red-500/10 rounded-lg border border-red-500/20">
                    <div className="text-sm font-medium text-red-400 mb-2">Issues</div>
                    <ul className="space-y-1">
                      {item.issues.map((issue, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-sm text-red-300">
                          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                          {issue}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Suggested actions */}
                  {item.suggestedActions.length > 0 && (
                    <div className="p-3 bg-blue-500/10 rounded-lg border border-blue-500/20">
                      <div className="text-sm font-medium text-blue-400 mb-2">Suggested Actions</div>
                      <ul className="space-y-1">
                        {item.suggestedActions.map((action, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-sm text-blue-300">
                            <Zap className="w-4 h-4 mt-0.5 flex-shrink-0" />
                            {action}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex gap-2">
                    <button
                      onClick={() => onReview(item.id)}
                      className="flex-1 py-2 bg-zinc-700 hover:bg-zinc-600 text-zinc-200 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2"
                    >
                      <Eye className="w-4 h-4" />
                      Review
                    </button>
                    <button
                      onClick={() => onApprove(item.id)}
                      className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2"
                    >
                      <Check className="w-4 h-4" />
                      Approve
                    </button>
                    <button
                      onClick={() => onReject(item.id)}
                      className="flex-1 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2"
                    >
                      <X className="w-4 h-4" />
                      Reject
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

// ============================================================================
// ENTITY DETAIL PANEL
// ============================================================================

const EntityDetailPanel: React.FC<{
  entity: ExtractedEntity;
  documentName: string;
  onFieldUpdate: (fieldName: string, value: string) => void;
  onClose: () => void;
}> = ({ entity, documentName, onFieldUpdate, onClose }) => {
  const [editingField, setEditingField] = useState<string | null>(null);

  return (
    <div className="bg-zinc-800/50 rounded-xl border border-zinc-700/50 overflow-hidden">
      <div className="p-4 border-b border-zinc-700 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-zinc-700/50 rounded-lg text-zinc-400">
            <EntityTypeIcon type={entity.type} />
          </div>
          <div>
            <h3 className="font-semibold text-zinc-100">
              {String(entity.fields.name?.value || entity.id)}
            </h3>
            <p className="text-sm text-zinc-500">{documentName}</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-2 hover:bg-zinc-700 rounded-lg text-zinc-400 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="p-4">
        {/* Confidence */}
        <div className="mb-4">
          <div className="flex items-center justify-between text-sm mb-2">
            <span className="text-zinc-400">Extraction Confidence</span>
            <span className={`font-medium ${
              entity.confidence >= 0.9 ? 'text-emerald-400' :
              entity.confidence >= 0.7 ? 'text-amber-400' : 'text-red-400'
            }`}>
              {(entity.confidence * 100).toFixed(0)}%
            </span>
          </div>
          <ConfidenceBar confidence={entity.confidence} />
        </div>

        {/* Fields */}
        <div className="space-y-3">
          {Object.entries(entity.fields).map(([fieldName, field]) => (
            <div key={fieldName} className="p-3 bg-zinc-700/30 rounded-lg">
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm text-zinc-400 capitalize">
                  {fieldName.replace(/_/g, ' ')}
                </span>
                <div className="flex items-center gap-2">
                  <span className={`text-xs px-2 py-0.5 rounded ${
                    field.validationStatus === 'valid' 
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : field.validationStatus === 'error'
                      ? 'bg-red-500/20 text-red-400'
                      : 'bg-zinc-600 text-zinc-400'
                  }`}>
                    {field.validationStatus}
                  </span>
                  {editingField !== fieldName && (
                    <button
                      onClick={() => setEditingField(fieldName)}
                      className="p-1 hover:bg-zinc-600 rounded text-zinc-500"
                    >
                      <Edit className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
              
              {editingField === fieldName ? (
                <FieldEditor
                  field={field}
                  onSave={(value) => {
                    onFieldUpdate(fieldName, value);
                    setEditingField(null);
                  }}
                  onCancel={() => setEditingField(null)}
                />
              ) : (
                <div className="text-zinc-100 font-medium">
                  {String(field.value)}
                </div>
              )}

              {field.validationMessages.length > 0 && (
                <div className="mt-2 text-xs text-red-400">
                  {field.validationMessages.join(', ')}
                </div>
              )}

              <div className="mt-2 flex items-center gap-2">
                <ConfidenceBar confidence={field.confidence} size="sm" />
                <span className="text-xs text-zinc-500">
                  {(field.confidence * 100).toFixed(0)}%
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Review reasons */}
        {entity.reviewReasons.length > 0 && (
          <div className="mt-4 p-3 bg-amber-500/10 rounded-lg border border-amber-500/20">
            <div className="text-sm font-medium text-amber-400 mb-2">Review Required</div>
            <ul className="space-y-1">
              {entity.reviewReasons.map((reason, idx) => (
                <li key={idx} className="text-sm text-amber-300 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  {reason}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// MAIN DASHBOARD COMPONENT
// ============================================================================

export const ExtractionDashboard: React.FC = () => {
  const pipelineState = usePipelineStore();
  const [selectedEntity, setSelectedEntity] = useState<{
    entity: ExtractedEntity;
    documentName: string;
  } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Calculate stats
  const stats = useMemo(() => {
    const allEntities = pipelineState.completed.flatMap(
      doc => doc.result?.entities || []
    );
    
    const byType: Record<string, number> = {};
    const needsReview: ExtractedEntity[] = [];
    let totalConfidence = 0;

    allEntities.forEach(entity => {
      byType[entity.type] = (byType[entity.type] || 0) + 1;
      totalConfidence += entity.confidence;
      if (entity.needsReview) {
        needsReview.push(entity);
      }
    });

    return {
      totalEntities: allEntities.length,
      byType,
      averageConfidence: allEntities.length > 0 ? totalConfidence / allEntities.length : 0,
      needsReview,
      documentsProcessed: pipelineState.completed.length,
    };
  }, [pipelineState.completed]);

  // Generate review items
  const reviewItems: ReviewItem[] = useMemo(() => {
    return pipelineState.completed.flatMap(doc => {
      if (!doc.result) return [];
      
      return doc.result.entities
        .filter(e => e.needsReview)
        .map(entity => {
          let priority: ReviewItem['priority'] = 'low';
          if (entity.confidence < 0.5) priority = 'critical';
          else if (entity.confidence < 0.7) priority = 'high';
          else if (entity.confidence < 0.85) priority = 'medium';

          const suggestedActions: string[] = [];
          if (entity.fields.name && entity.confidence < 0.7) {
            suggestedActions.push('Verify name spelling and format');
          }
          if (entity.fields.amount) {
            suggestedActions.push('Cross-reference amount with source document');
          }
          if (entity.fields.routing_number) {
            suggestedActions.push('Validate bank routing number');
          }

          return {
            id: entity.id,
            entity,
            documentName: doc.filename,
            priority,
            issues: entity.reviewReasons,
            suggestedActions,
          };
        });
    });
  }, [pipelineState.completed]);

  // Filter entities by search
  const filteredEntities = useMemo(() => {
    const allEntities = pipelineState.completed.flatMap(doc => 
      (doc.result?.entities || []).map(e => ({ entity: e, documentName: doc.filename }))
    );

    if (!searchQuery) return allEntities;

    const query = searchQuery.toLowerCase();
    return allEntities.filter(({ entity }) => {
      const name = String(entity.fields.name?.value || '').toLowerCase();
      return name.includes(query) || entity.type.includes(query);
    });
  }, [pipelineState.completed, searchQuery]);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold">Extraction Dashboard</h1>
            <p className="text-zinc-500">Monitor and manage document extraction quality</p>
          </div>
          <div className="flex items-center gap-3">
            <button className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-sm font-medium transition-colors flex items-center gap-2">
              <Download className="w-4 h-4" />
              Export Report
            </button>
            <button className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-sm font-medium transition-colors flex items-center gap-2">
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <StatCard
            label="Documents Processed"
            value={stats.documentsProcessed}
            icon={<FileText className="w-5 h-5" />}
            color="text-blue-400"
          />
          <StatCard
            label="Total Entities"
            value={stats.totalEntities}
            icon={<Users className="w-5 h-5" />}
            color="text-purple-400"
          />
          <StatCard
            label="Average Confidence"
            value={`${(stats.averageConfidence * 100).toFixed(0)}%`}
            icon={<Target className="w-5 h-5" />}
            color="text-emerald-400"
            trend={{ value: 5, label: 'vs last batch' }}
          />
          <StatCard
            label="Needs Review"
            value={stats.needsReview.length}
            icon={<AlertTriangle className="w-5 h-5" />}
            color="text-amber-400"
          />
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-3 gap-6">
          {/* Left Column - Pipeline & Review */}
          <div className="col-span-2 space-y-6">
            <PipelineProgressPanel />
            
            <ReviewQueuePanel
              items={reviewItems}
              onReview={(id) => {
                const item = reviewItems.find(i => i.id === id);
                if (item) {
                  setSelectedEntity({
                    entity: item.entity,
                    documentName: item.documentName,
                  });
                }
              }}
              onApprove={(id) => {
                console.log('Approved:', id);
              }}
              onReject={(id) => {
                console.log('Rejected:', id);
              }}
            />

            {/* Entity List */}
            <div className="bg-zinc-800/50 rounded-xl border border-zinc-700/50 overflow-hidden">
              <div className="p-4 border-b border-zinc-700">
                <div className="flex items-center gap-3">
                  <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                    <input
                      type="text"
                      placeholder="Search entities..."
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 bg-zinc-700 border border-zinc-600 rounded-lg text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <button className="p-2 bg-zinc-700 hover:bg-zinc-600 rounded-lg text-zinc-400 transition-colors">
                    <Filter className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="max-h-96 overflow-y-auto">
                {filteredEntities.map(({ entity, documentName }) => (
                  <div
                    key={entity.id}
                    className="p-4 border-b border-zinc-700/50 hover:bg-zinc-700/30 cursor-pointer transition-colors"
                    onClick={() => setSelectedEntity({ entity, documentName })}
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-zinc-700/50 rounded-lg text-zinc-400">
                        <EntityTypeIcon type={entity.type} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-zinc-100 truncate">
                          {String(entity.fields.name?.value || entity.id)}
                        </div>
                        <div className="text-sm text-zinc-500 truncate">
                          {entity.type} • {documentName}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <ConfidenceBar confidence={entity.confidence} size="sm" />
                        <span className="text-sm text-zinc-400 w-12 text-right">
                          {(entity.confidence * 100).toFixed(0)}%
                        </span>
                        {entity.needsReview && (
                          <AlertTriangle className="w-4 h-4 text-amber-400" />
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column - Entity Detail */}
          <div>
            {selectedEntity ? (
              <EntityDetailPanel
                entity={selectedEntity.entity}
                documentName={selectedEntity.documentName}
                onFieldUpdate={(field, value) => {
                  console.log('Update field:', field, value);
                }}
                onClose={() => setSelectedEntity(null)}
              />
            ) : (
              <div className="bg-zinc-800/50 rounded-xl border border-zinc-700/50 p-8 text-center">
                <Eye className="w-12 h-12 mx-auto mb-3 text-zinc-600" />
                <p className="text-zinc-500">Select an entity to view details</p>
              </div>
            )}

            {/* Entity Type Breakdown */}
            <div className="mt-6 bg-zinc-800/50 rounded-xl border border-zinc-700/50 p-4">
              <h3 className="text-lg font-semibold text-zinc-100 mb-4">Entity Breakdown</h3>
              <div className="space-y-3">
                {Object.entries(stats.byType).map(([type, count]) => (
                  <div key={type} className="flex items-center gap-3">
                    <div className="p-2 bg-zinc-700/50 rounded-lg text-zinc-400">
                      <EntityTypeIcon type={type as ExtractedEntity['type']} />
                    </div>
                    <div className="flex-1">
                      <div className="text-sm text-zinc-400 capitalize">
                        {type.replace(/_/g, ' ')}
                      </div>
                      <div className="h-2 bg-zinc-700 rounded-full overflow-hidden mt-1">
                        <div
                          className="h-full bg-blue-500"
                          style={{ width: `${(count / stats.totalEntities) * 100}%` }}
                        />
                      </div>
                    </div>
                    <span className="text-sm font-medium text-zinc-300">{count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExtractionDashboard;
