/**
 * PIVT Data Mapping Editor
 * Interactive column mapping with preview and validation
 */

import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  Check,
  X,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Edit3,
  RefreshCw,
  Sparkles,
  Table,
  Database,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useDataIngestionStore, UploadedFile, ColumnMapping, DocumentCategory } from '@/stores/dataIngestionStore';

interface DataMappingEditorProps {
  fileId: string;
  onComplete?: () => void;
}

const TARGET_FIELDS: Record<DocumentCategory, { field: string; label: string; required: boolean }[]> = {
  kyc: [
    { field: 'name', label: 'Name', required: true },
    { field: 'legal_name', label: 'Legal Name', required: false },
    { field: 'email', label: 'Email', required: false },
    { field: 'phone', label: 'Phone', required: false },
    { field: 'address', label: 'Address', required: false },
    { field: 'tax_id', label: 'Tax ID', required: false },
    { field: 'bank_name', label: 'Bank Name', required: false },
    { field: 'account_number', label: 'Account Number', required: false },
    { field: 'routing_number', label: 'Routing Number', required: false },
    { field: 'kyc_status', label: 'KYC Status', required: false },
  ],
  waterfall: [
    { field: 'tranche_name', label: 'Tranche Name', required: true },
    { field: 'priority', label: 'Priority', required: true },
    { field: 'amount', label: 'Amount', required: true },
    { field: 'percentage', label: 'Percentage', required: false },
    { field: 'recipient', label: 'Recipient', required: false },
    { field: 'payment_type', label: 'Payment Type', required: false },
  ],
  cap_table: [
    { field: 'shareholder_name', label: 'Shareholder Name', required: true },
    { field: 'shares', label: 'Shares', required: true },
    { field: 'share_class', label: 'Share Class', required: false },
    { field: 'ownership_percentage', label: 'Ownership %', required: false },
    { field: 'vesting_status', label: 'Vesting Status', required: false },
  ],
  financials: [
    { field: 'period', label: 'Period', required: true },
    { field: 'revenue', label: 'Revenue', required: false },
    { field: 'ebitda', label: 'EBITDA', required: false },
    { field: 'net_income', label: 'Net Income', required: false },
    { field: 'total_debt', label: 'Total Debt', required: false },
  ],
  payout: [
    { field: 'recipient_name', label: 'Recipient Name', required: true },
    { field: 'payment_amount', label: 'Payment Amount', required: true },
    { field: 'bank_name', label: 'Bank Name', required: false },
    { field: 'account_number', label: 'Account Number', required: false },
    { field: 'payment_date', label: 'Payment Date', required: false },
  ],
  general: [
    { field: 'name', label: 'Name', required: false },
    { field: 'value', label: 'Value', required: false },
    { field: 'date', label: 'Date', required: false },
    { field: 'notes', label: 'Notes', required: false },
  ],
};

export const DataMappingEditor: React.FC<DataMappingEditorProps> = ({ fileId, onComplete }) => {
  const { files, updateColumnMapping, confirmMappings } = useDataIngestionStore();
  const [activeSheetIndex, setActiveSheetIndex] = useState(0);
  const [showPreview, setShowPreview] = useState(true);
  const [expandedColumns, setExpandedColumns] = useState<Set<number>>(new Set());

  const file = files.get(fileId);
  if (!file?.parsedData) {
    return (
      <div className="p-8 text-center text-zinc-500">
        No parsed data available
      </div>
    );
  }

  const activeSheet = file.parsedData.sheets[activeSheetIndex];
  const targetFields = TARGET_FIELDS[file.category] || TARGET_FIELDS.general;

  const mappingStats = useMemo(() => {
    const mapped = activeSheet.columnMappings.filter(m => m.confidence > 0.5).length;
    const total = activeSheet.columnMappings.length;
    const required = targetFields.filter(f => f.required);
    const requiredMapped = required.filter(f => 
      activeSheet.columnMappings.some(m => m.targetField === f.field && m.confidence > 0.5)
    ).length;
    
    return { mapped, total, requiredMapped, requiredTotal: required.length };
  }, [activeSheet, targetFields]);

  const handleMappingChange = (columnIndex: number, targetField: string) => {
    updateColumnMapping(fileId, activeSheetIndex, columnIndex, {
      targetField,
      confidence: targetField ? 1 : 0,
    });
  };

  const handleConfirm = async () => {
    await confirmMappings(fileId);
    onComplete?.();
  };

  const toggleColumnExpand = (index: number) => {
    const newExpanded = new Set(expandedColumns);
    if (newExpanded.has(index)) {
      newExpanded.delete(index);
    } else {
      newExpanded.add(index);
    }
    setExpandedColumns(newExpanded);
  };

  return (
    <div className="flex flex-col h-full bg-zinc-950">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-zinc-800">
        <div>
          <h2 className="text-lg font-semibold text-zinc-100">Map Columns</h2>
          <p className="text-sm text-zinc-500">
            Review and adjust column mappings for {file.name}
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-sm">
            <span className="text-zinc-500">Mapped:</span>
            <span className={mappingStats.mapped === mappingStats.total ? 'text-emerald-400' : 'text-amber-400'}>
              {mappingStats.mapped}/{mappingStats.total}
            </span>
          </div>
          
          <button
            onClick={() => setShowPreview(!showPreview)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors"
          >
            {showPreview ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            <span className="text-sm">Preview</span>
          </button>
          
          <button
            onClick={handleConfirm}
            disabled={mappingStats.requiredMapped < mappingStats.requiredTotal}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Check className="w-4 h-4" />
            <span>Confirm Mappings</span>
          </button>
        </div>
      </div>

      {/* Sheet Tabs */}
      {file.parsedData.sheets.length > 1 && (
        <div className="flex items-center gap-2 p-3 border-b border-zinc-800 bg-zinc-900/50">
          {file.parsedData.sheets.map((sheet, index) => (
            <button
              key={index}
              onClick={() => setActiveSheetIndex(index)}
              className={`
                px-3 py-1.5 rounded-lg text-sm transition-colors
                ${activeSheetIndex === index 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'}
              `}
            >
              <Table className="w-3 h-3 inline mr-1.5" />
              {sheet.name}
              <span className="ml-1.5 text-xs opacity-60">({sheet.rows.length})</span>
            </button>
          ))}
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Mapping Panel */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="space-y-2">
            {activeSheet.columnMappings.map((mapping, index) => (
              <MappingRow
                key={index}
                mapping={mapping}
                index={index}
                targetFields={targetFields}
                isExpanded={expandedColumns.has(index)}
                onToggleExpand={() => toggleColumnExpand(index)}
                onMappingChange={(field) => handleMappingChange(index, field)}
              />
            ))}
          </div>
        </div>

        {/* Preview Panel */}
        <AnimatePresence>
          {showPreview && (
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 400, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              className="border-l border-zinc-800 bg-zinc-900/50 overflow-hidden"
            >
              <div className="p-4 h-full overflow-y-auto">
                <h3 className="text-sm font-medium text-zinc-400 mb-3">Data Preview</h3>
                
                <div className="space-y-3">
                  {activeSheet.rows.slice(0, 5).map((row, rowIndex) => (
                    <div key={rowIndex} className="p-3 rounded-lg bg-zinc-800/50 border border-zinc-700">
                      <div className="text-xs text-zinc-500 mb-2">Row {rowIndex + 1}</div>
                      <div className="space-y-1">
                        {activeSheet.columnMappings
                          .filter(m => m.targetField && m.confidence > 0.3)
                          .map((mapping, i) => (
                            <div key={i} className="flex items-center gap-2 text-sm">
                              <span className="text-zinc-500 w-24 truncate">{mapping.targetField}:</span>
                              <span className="text-zinc-200 truncate">
                                {formatValue(row[mapping.sourceColumn])}
                              </span>
                            </div>
                          ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer Stats */}
      <div className="flex items-center justify-between p-4 border-t border-zinc-800 bg-zinc-900/50">
        <div className="flex items-center gap-4 text-sm text-zinc-500">
          <span>{activeSheet.rows.length} rows</span>
          <span>•</span>
          <span>{activeSheet.headers.length} columns</span>
          <span>•</span>
          <span className="capitalize">{file.category.replace('_', ' ')} detected</span>
        </div>
        
        {mappingStats.requiredMapped < mappingStats.requiredTotal && (
          <div className="flex items-center gap-2 text-amber-400 text-sm">
            <AlertTriangle className="w-4 h-4" />
            <span>
              {mappingStats.requiredTotal - mappingStats.requiredMapped} required fields unmapped
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

interface MappingRowProps {
  mapping: ColumnMapping;
  index: number;
  targetFields: { field: string; label: string; required: boolean }[];
  isExpanded: boolean;
  onToggleExpand: () => void;
  onMappingChange: (field: string) => void;
}

const MappingRow: React.FC<MappingRowProps> = ({
  mapping,
  index,
  targetFields,
  isExpanded,
  onToggleExpand,
  onMappingChange,
}) => {
  const [isEditing, setIsEditing] = useState(false);

  const confidenceColor = 
    mapping.confidence > 0.8 ? 'text-emerald-400' :
    mapping.confidence > 0.5 ? 'text-amber-400' :
    'text-zinc-500';

  return (
    <motion.div
      layout
      className={`
        rounded-lg border transition-colors
        ${mapping.confidence > 0.5 
          ? 'bg-zinc-900/50 border-zinc-700' 
          : 'bg-zinc-900/30 border-zinc-800'}
      `}
    >
      <div
        onClick={onToggleExpand}
        className="flex items-center gap-3 p-3 cursor-pointer hover:bg-zinc-800/30 transition-colors"
      >
        <button className="p-1">
          {isExpanded ? (
            <ChevronDown className="w-4 h-4 text-zinc-500" />
          ) : (
            <ChevronRight className="w-4 h-4 text-zinc-500" />
          )}
        </button>

        {/* Source Column */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-medium text-zinc-200 truncate">{mapping.sourceColumn}</span>
            <span className="text-xs px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-500">
              {mapping.dataType}
            </span>
          </div>
        </div>

        {/* Arrow */}
        <ArrowRight className="w-4 h-4 text-zinc-600 flex-shrink-0" />

        {/* Target Field */}
        <div className="w-48 flex-shrink-0">
          {isEditing ? (
            <select
              value={mapping.targetField}
              onChange={(e) => {
                onMappingChange(e.target.value);
                setIsEditing(false);
              }}
              onBlur={() => setIsEditing(false)}
              autoFocus
              className="w-full px-2 py-1 rounded bg-zinc-800 border border-zinc-600 text-zinc-200 text-sm focus:outline-none focus:border-blue-500"
            >
              <option value="">-- Skip --</option>
              {targetFields.map(field => (
                <option key={field.field} value={field.field}>
                  {field.label} {field.required && '*'}
                </option>
              ))}
            </select>
          ) : (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setIsEditing(true);
              }}
              className="flex items-center gap-2 px-2 py-1 rounded hover:bg-zinc-800 transition-colors"
            >
              {mapping.targetField ? (
                <span className="text-zinc-200">
                  {targetFields.find(f => f.field === mapping.targetField)?.label || mapping.targetField}
                </span>
              ) : (
                <span className="text-zinc-500 italic">Not mapped</span>
              )}
              <Edit3 className="w-3 h-3 text-zinc-500" />
            </button>
          )}
        </div>

        {/* Confidence */}
        <div className={`w-16 text-right text-sm ${confidenceColor}`}>
          {Math.round(mapping.confidence * 100)}%
        </div>
      </div>

      {/* Expanded Content */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 pt-2 border-t border-zinc-800">
              <div className="text-xs text-zinc-500 mb-2">Sample Values</div>
              <div className="flex flex-wrap gap-2">
                {mapping.sampleValues.slice(0, 5).map((value, i) => (
                  <span
                    key={i}
                    className="px-2 py-1 rounded bg-zinc-800 text-zinc-300 text-sm truncate max-w-[200px]"
                  >
                    {formatValue(value)}
                  </span>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

function formatValue(value: any): string {
  if (value === null || value === undefined) return '—';
  if (value instanceof Date) return value.toLocaleDateString();
  if (typeof value === 'number') {
    if (Math.abs(value) >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
    if (Math.abs(value) >= 1000) return `$${(value / 1000).toFixed(1)}K`;
    return value.toLocaleString();
  }
  return String(value);
}

export default DataMappingEditor;
