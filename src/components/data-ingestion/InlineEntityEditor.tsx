/**
 * PIVT Inline Entity Editor
 * Real-time inline editing of entity fields with validation and sync
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Check,
  X,
  Edit3,
  AlertTriangle,
  Loader2,
  RefreshCw,
  ChevronDown,
  Calendar,
  DollarSign,
  Percent,
  Hash,
  Type,
  Mail,
  Phone,
  MapPin,
  Building,
} from 'lucide-react';
import { useDataIngestionStore, MappedEntity } from '@/stores/dataIngestionStore';

interface InlineEntityEditorProps {
  entityId: string;
  field: string;
  label?: string;
  type?: 'text' | 'number' | 'currency' | 'percentage' | 'date' | 'email' | 'phone' | 'select';
  options?: { value: string; label: string }[];
  placeholder?: string;
  required?: boolean;
  validation?: (value: any) => string | null;
  onSave?: (value: any) => void;
  className?: string;
}

const fieldIcons: Record<string, React.ElementType> = {
  email: Mail,
  phone: Phone,
  address: MapPin,
  bank_name: Building,
  amount: DollarSign,
  percentage: Percent,
  priority: Hash,
};

export const InlineEntityEditor: React.FC<InlineEntityEditorProps> = ({
  entityId,
  field,
  label,
  type = 'text',
  options,
  placeholder,
  required,
  validation,
  onSave,
  className = '',
}) => {
  const { entityCache, updateEntityData } = useDataIngestionStore();
  const [isEditing, setIsEditing] = useState(false);
  const [value, setValue] = useState<any>('');
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const entity = entityCache.get(entityId);
  const currentValue = entity?.data[field];

  useEffect(() => {
    setValue(formatValue(currentValue, type));
  }, [currentValue, type]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const formatValue = (val: any, fieldType: string): string => {
    if (val === null || val === undefined) return '';
    
    switch (fieldType) {
      case 'currency':
        return typeof val === 'number' ? val.toLocaleString() : String(val);
      case 'percentage':
        return typeof val === 'number' ? (val * 100).toFixed(2) : String(val);
      case 'date':
        if (val instanceof Date) return val.toISOString().split('T')[0];
        return String(val);
      default:
        return String(val);
    }
  };

  const parseValue = (val: string, fieldType: string): any => {
    if (!val.trim()) return null;
    
    switch (fieldType) {
      case 'number':
      case 'currency':
        return parseFloat(val.replace(/[,$]/g, ''));
      case 'percentage':
        return parseFloat(val.replace('%', '')) / 100;
      case 'date':
        return new Date(val);
      default:
        return val;
    }
  };

  const handleSave = useCallback(async () => {
    const parsedValue = parseValue(value, type);
    
    // Validate
    if (required && (parsedValue === null || parsedValue === '')) {
      setError('This field is required');
      return;
    }
    
    if (validation) {
      const validationError = validation(parsedValue);
      if (validationError) {
        setError(validationError);
        return;
      }
    }
    
    setIsSaving(true);
    setError(null);
    
    try {
      updateEntityData(entityId, { [field]: parsedValue });
      onSave?.(parsedValue);
      setIsEditing(false);
    } catch (err) {
      setError('Failed to save');
    } finally {
      setIsSaving(false);
    }
  }, [value, type, required, validation, entityId, field, updateEntityData, onSave]);

  const handleCancel = () => {
    setValue(formatValue(currentValue, type));
    setError(null);
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSave();
    } else if (e.key === 'Escape') {
      handleCancel();
    }
  };

  const Icon = fieldIcons[field] || Type;

  if (!entity) {
    return <span className="text-zinc-500">Entity not found</span>;
  }

  return (
    <div className={`group ${className}`}>
      {label && (
        <label className="block text-xs text-zinc-500 mb-1">{label}</label>
      )}
      
      <AnimatePresence mode="wait">
        {isEditing ? (
          <motion.div
            key="editing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex items-center gap-2"
          >
            {type === 'select' && options ? (
              <select
                value={value}
                onChange={(e) => setValue(e.target.value)}
                onKeyDown={handleKeyDown}
                className="flex-1 px-3 py-2 rounded-lg bg-zinc-800 border border-blue-500 text-zinc-200 focus:outline-none"
              >
                <option value="">Select...</option>
                {options.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            ) : (
              <div className="relative flex-1">
                {type === 'currency' && (
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500">$</span>
                )}
                <input
                  ref={inputRef}
                  type={type === 'date' ? 'date' : type === 'number' || type === 'currency' || type === 'percentage' ? 'number' : 'text'}
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={placeholder}
                  className={`
                    w-full px-3 py-2 rounded-lg bg-zinc-800 border text-zinc-200 focus:outline-none
                    ${error ? 'border-red-500' : 'border-blue-500'}
                    ${type === 'currency' ? 'pl-7' : ''}
                  `}
                />
                {type === 'percentage' && (
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500">%</span>
                )}
              </div>
            )}
            
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="p-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition-colors disabled:opacity-50"
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            </button>
            
            <button
              onClick={handleCancel}
              className="p-2 rounded-lg bg-zinc-700 hover:bg-zinc-600 text-zinc-300 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        ) : (
          <motion.div
            key="display"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsEditing(true)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-zinc-800/50 border border-transparent hover:border-zinc-700 cursor-pointer transition-colors group"
          >
            <Icon className="w-4 h-4 text-zinc-500" />
            <span className={`flex-1 ${currentValue ? 'text-zinc-200' : 'text-zinc-500 italic'}`}>
              {currentValue ? formatDisplayValue(currentValue, type) : placeholder || 'Click to edit'}
            </span>
            <Edit3 className="w-4 h-4 text-zinc-600 opacity-0 group-hover:opacity-100 transition-opacity" />
          </motion.div>
        )}
      </AnimatePresence>
      
      {error && (
        <motion.div
          initial={{ opacity: 0, y: -5 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-1 mt-1 text-xs text-red-400"
        >
          <AlertTriangle className="w-3 h-3" />
          {error}
        </motion.div>
      )}
    </div>
  );
};

function formatDisplayValue(value: any, type: string): string {
  if (value === null || value === undefined) return '';
  
  switch (type) {
    case 'currency':
      return typeof value === 'number' 
        ? `$${value.toLocaleString()}` 
        : String(value);
    case 'percentage':
      return typeof value === 'number'
        ? `${(value * 100).toFixed(2)}%`
        : String(value);
    case 'date':
      if (value instanceof Date) return value.toLocaleDateString();
      return String(value);
    default:
      return String(value);
  }
}

// Bulk Editor Component
interface BulkEntityEditorProps {
  entityIds: string[];
  fields: {
    key: string;
    label: string;
    type?: InlineEntityEditorProps['type'];
    options?: { value: string; label: string }[];
  }[];
  onSaveAll?: () => void;
}

export const BulkEntityEditor: React.FC<BulkEntityEditorProps> = ({
  entityIds,
  fields,
  onSaveAll,
}) => {
  const { entityCache, updateEntityData } = useDataIngestionStore();
  const [bulkValues, setBulkValues] = useState<Record<string, any>>({});
  const [isSaving, setIsSaving] = useState(false);

  const handleBulkSave = async () => {
    setIsSaving(true);
    try {
      for (const entityId of entityIds) {
        updateEntityData(entityId, bulkValues);
      }
      onSaveAll?.();
      setBulkValues({});
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="p-4 rounded-lg bg-zinc-900 border border-zinc-700">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-medium text-zinc-300">
          Bulk Edit ({entityIds.length} entities)
        </h3>
        <button
          onClick={handleBulkSave}
          disabled={isSaving || Object.keys(bulkValues).length === 0}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm transition-colors"
        >
          {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
          Apply to All
        </button>
      </div>
      
      <div className="grid grid-cols-2 gap-4">
        {fields.map(field => (
          <div key={field.key}>
            <label className="block text-xs text-zinc-500 mb-1">{field.label}</label>
            {field.type === 'select' && field.options ? (
              <select
                value={bulkValues[field.key] || ''}
                onChange={(e) => setBulkValues({ ...bulkValues, [field.key]: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-200 focus:outline-none focus:border-blue-500"
              >
                <option value="">No change</option>
                {field.options.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            ) : (
              <input
                type={field.type === 'number' || field.type === 'currency' ? 'number' : 'text'}
                value={bulkValues[field.key] || ''}
                onChange={(e) => setBulkValues({ ...bulkValues, [field.key]: e.target.value })}
                placeholder="No change"
                className="w-full px-3 py-2 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-200 focus:outline-none focus:border-blue-500"
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

// Entity Card with Inline Editing
interface EditableEntityCardProps {
  entityId: string;
  compact?: boolean;
}

export const EditableEntityCard: React.FC<EditableEntityCardProps> = ({
  entityId,
  compact = false,
}) => {
  const { entityCache, verifyEntity, rejectEntity } = useDataIngestionStore();
  const entity = entityCache.get(entityId);

  if (!entity) return null;

  const fields = Object.keys(entity.data).filter(k => entity.data[k] !== null);

  return (
    <div className={`rounded-lg border border-zinc-700 bg-zinc-900/50 ${compact ? 'p-3' : 'p-4'}`}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className={`px-2 py-0.5 rounded text-xs capitalize ${
            entity.status === 'verified' ? 'bg-emerald-500/20 text-emerald-400' :
            entity.status === 'rejected' ? 'bg-red-500/20 text-red-400' :
            'bg-zinc-700 text-zinc-400'
          }`}>
            {entity.status}
          </span>
          <span className="text-xs text-zinc-500 capitalize">{entity.type}</span>
        </div>
        
        {entity.status === 'pending' && (
          <div className="flex items-center gap-1">
            <button
              onClick={() => verifyEntity(entityId)}
              className="p-1.5 rounded hover:bg-emerald-500/20 text-emerald-400 transition-colors"
              title="Verify"
            >
              <Check className="w-4 h-4" />
            </button>
            <button
              onClick={() => rejectEntity(entityId, 'Rejected by user')}
              className="p-1.5 rounded hover:bg-red-500/20 text-red-400 transition-colors"
              title="Reject"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
      
      <div className={`space-y-2 ${compact ? 'grid grid-cols-2 gap-2 space-y-0' : ''}`}>
        {fields.slice(0, compact ? 4 : undefined).map(field => (
          <InlineEntityEditor
            key={field}
            entityId={entityId}
            field={field}
            label={field.replace(/_/g, ' ')}
            type={getFieldType(field)}
          />
        ))}
      </div>
    </div>
  );
};

function getFieldType(field: string): InlineEntityEditorProps['type'] {
  if (field.includes('email')) return 'email';
  if (field.includes('phone')) return 'phone';
  if (field.includes('amount') || field.includes('payment')) return 'currency';
  if (field.includes('percentage') || field.includes('ownership')) return 'percentage';
  if (field.includes('date')) return 'date';
  if (field.includes('priority') || field.includes('count')) return 'number';
  return 'text';
}

export default InlineEntityEditor;
