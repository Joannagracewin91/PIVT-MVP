/**
 * PIVT File Upload Zone
 * Drag-and-drop file upload with real-time processing feedback
 */

import React, { useCallback, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Upload,
  FileSpreadsheet,
  FileText,
  FileJson,
  CheckCircle,
  AlertCircle,
  Loader2,
  X,
  ChevronRight,
  Database,
  Zap,
} from 'lucide-react';
import { useDataIngestionStore, DocumentCategory, UploadedFile } from '@/stores/dataIngestionStore';

interface FileUploadZoneProps {
  onFileProcessed?: (fileId: string) => void;
  compact?: boolean;
  acceptedTypes?: string[];
}

const categoryColors: Record<DocumentCategory, { bg: string; border: string; text: string; icon: string }> = {
  kyc: { bg: 'bg-blue-500/10', border: 'border-blue-500/30', text: 'text-blue-400', icon: '🔐' },
  waterfall: { bg: 'bg-purple-500/10', border: 'border-purple-500/30', text: 'text-purple-400', icon: '💧' },
  cap_table: { bg: 'bg-green-500/10', border: 'border-green-500/30', text: 'text-green-400', icon: '📊' },
  financials: { bg: 'bg-amber-500/10', border: 'border-amber-500/30', text: 'text-amber-400', icon: '💰' },
  payout: { bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', text: 'text-emerald-400', icon: '💸' },
  general: { bg: 'bg-zinc-500/10', border: 'border-zinc-500/30', text: 'text-zinc-400', icon: '📄' },
};

const statusConfig = {
  pending: { icon: Loader2, color: 'text-zinc-400', label: 'Queued' },
  parsing: { icon: Loader2, color: 'text-blue-400', label: 'Parsing...' },
  mapping: { icon: Loader2, color: 'text-purple-400', label: 'Mapping...' },
  validating: { icon: Loader2, color: 'text-amber-400', label: 'Validating...' },
  complete: { icon: CheckCircle, color: 'text-emerald-400', label: 'Complete' },
  error: { icon: AlertCircle, color: 'text-red-400', label: 'Error' },
};

export const FileUploadZone: React.FC<FileUploadZoneProps> = ({
  onFileProcessed,
  compact = false,
  acceptedTypes = ['.xlsx', '.xls', '.csv', '.json'],
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const { uploadFile, files, isProcessing, processingProgress, processingMessage, removeFile, setActiveFile } = useDataIngestionStore();

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const droppedFiles = Array.from(e.dataTransfer.files);
    for (const file of droppedFiles) {
      const fileId = await uploadFile(file);
      onFileProcessed?.(fileId);
    }
  }, [uploadFile, onFileProcessed]);

  const handleFileSelect = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    for (const file of selectedFiles) {
      const fileId = await uploadFile(file);
      onFileProcessed?.(fileId);
    }
    e.target.value = '';
  }, [uploadFile, onFileProcessed]);

  const fileList = Array.from(files.values()).sort((a, b) => 
    b.uploadedAt.getTime() - a.uploadedAt.getTime()
  );

  const getFileIcon = (file: UploadedFile) => {
    switch (file.type) {
      case 'excel': return <FileSpreadsheet className="w-5 h-5" />;
      case 'csv': return <FileText className="w-5 h-5" />;
      case 'json': return <FileJson className="w-5 h-5" />;
      default: return <FileText className="w-5 h-5" />;
    }
  };

  if (compact) {
    return (
      <div className="space-y-3">
        <label className="flex items-center gap-3 p-3 border border-dashed border-zinc-700 rounded-lg cursor-pointer hover:border-blue-500/50 hover:bg-blue-500/5 transition-all">
          <input
            type="file"
            multiple
            accept={acceptedTypes.join(',')}
            onChange={handleFileSelect}
            className="hidden"
          />
          <Upload className="w-5 h-5 text-zinc-400" />
          <span className="text-sm text-zinc-400">Upload files</span>
        </label>
        
        {fileList.length > 0 && (
          <div className="space-y-2">
            {fileList.slice(0, 3).map(file => (
              <CompactFileItem key={file.id} file={file} onRemove={removeFile} onClick={() => setActiveFile(file.id)} />
            ))}
            {fileList.length > 3 && (
              <div className="text-xs text-zinc-500 text-center">
                +{fileList.length - 3} more files
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Upload Zone */}
      <motion.div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        animate={{
          borderColor: isDragging ? 'rgb(59, 130, 246)' : 'rgb(63, 63, 70)',
          backgroundColor: isDragging ? 'rgba(59, 130, 246, 0.1)' : 'transparent',
        }}
        className="relative border-2 border-dashed rounded-xl p-8 transition-colors"
      >
        <input
          type="file"
          multiple
          accept={acceptedTypes.join(',')}
          onChange={handleFileSelect}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
        
        <div className="flex flex-col items-center gap-4 text-center">
          <motion.div
            animate={{ scale: isDragging ? 1.1 : 1 }}
            className="p-4 rounded-full bg-zinc-800/50"
          >
            <Upload className="w-8 h-8 text-zinc-400" />
          </motion.div>
          
          <div>
            <h3 className="text-lg font-medium text-zinc-200">
              {isDragging ? 'Drop files here' : 'Upload spreadsheets & documents'}
            </h3>
            <p className="text-sm text-zinc-500 mt-1">
              Drag & drop or click to browse • Excel, CSV, JSON supported
            </p>
          </div>
          
          <div className="flex items-center gap-4 text-xs text-zinc-500">
            <span className="flex items-center gap-1">
              <Zap className="w-3 h-3" /> Auto-detection
            </span>
            <span className="flex items-center gap-1">
              <Database className="w-3 h-3" /> Smart mapping
            </span>
          </div>
        </div>
      </motion.div>

      {/* Processing Status */}
      <AnimatePresence>
        {isProcessing && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-zinc-900 rounded-lg p-4 border border-zinc-800"
          >
            <div className="flex items-center gap-3">
              <Loader2 className="w-5 h-5 text-blue-400 animate-spin" />
              <div className="flex-1">
                <div className="text-sm text-zinc-200">{processingMessage}</div>
                <div className="mt-2 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-gradient-to-r from-blue-500 to-purple-500"
                    initial={{ width: 0 }}
                    animate={{ width: `${processingProgress}%` }}
                    transition={{ duration: 0.3 }}
                  />
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* File List */}
      {fileList.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium text-zinc-400">Uploaded Files</h4>
            <span className="text-xs text-zinc-500">{fileList.length} files</span>
          </div>
          
          <div className="space-y-2 max-h-[400px] overflow-y-auto">
            {fileList.map(file => (
              <FileItem
                key={file.id}
                file={file}
                onRemove={removeFile}
                onClick={() => setActiveFile(file.id)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

interface FileItemProps {
  file: UploadedFile;
  onRemove: (id: string) => void;
  onClick: () => void;
}

const FileItem: React.FC<FileItemProps> = ({ file, onRemove, onClick }) => {
  const categoryStyle = categoryColors[file.category];
  const status = statusConfig[file.status];
  const StatusIcon = status.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      onClick={onClick}
      className={`
        group relative p-4 rounded-lg border cursor-pointer
        ${categoryStyle.bg} ${categoryStyle.border}
        hover:border-opacity-60 transition-all
      `}
    >
      <div className="flex items-start gap-3">
        {/* File Icon */}
        <div className={`p-2 rounded-lg bg-zinc-800/50 ${categoryStyle.text}`}>
          {file.type === 'excel' ? <FileSpreadsheet className="w-5 h-5" /> :
           file.type === 'csv' ? <FileText className="w-5 h-5" /> :
           file.type === 'json' ? <FileJson className="w-5 h-5" /> :
           <FileText className="w-5 h-5" />}
        </div>

        {/* File Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-medium text-zinc-200 truncate">{file.name}</span>
            <span className="text-lg">{categoryStyle.icon}</span>
          </div>
          
          <div className="flex items-center gap-3 mt-1 text-xs text-zinc-500">
            <span>{formatFileSize(file.size)}</span>
            <span>•</span>
            <span className="capitalize">{file.category.replace('_', ' ')}</span>
            {file.categoryConfidence > 0 && (
              <>
                <span>•</span>
                <span>{Math.round(file.categoryConfidence * 100)}% confidence</span>
              </>
            )}
          </div>

          {/* Entity count */}
          {file.mappedEntities && file.mappedEntities.length > 0 && (
            <div className="flex items-center gap-2 mt-2">
              <span className="text-xs px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-400">
                {file.mappedEntities.length} entities detected
              </span>
              <span className="text-xs text-emerald-400">
                {file.mappedEntities.filter(e => e.status === 'verified').length} verified
              </span>
            </div>
          )}

          {/* Error message */}
          {file.error && (
            <div className="mt-2 text-xs text-red-400">
              {file.error}
            </div>
          )}
        </div>

        {/* Status */}
        <div className="flex items-center gap-2">
          <StatusIcon className={`w-4 h-4 ${status.color} ${file.status === 'parsing' || file.status === 'mapping' ? 'animate-spin' : ''}`} />
          <span className={`text-xs ${status.color}`}>{status.label}</span>
        </div>

        {/* Remove button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onRemove(file.id);
          }}
          className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-zinc-800 transition-opacity"
        >
          <X className="w-4 h-4 text-zinc-500" />
        </button>

        {/* Arrow */}
        <ChevronRight className="w-4 h-4 text-zinc-600 group-hover:text-zinc-400 transition-colors" />
      </div>
    </motion.div>
  );
};

const CompactFileItem: React.FC<FileItemProps> = ({ file, onRemove, onClick }) => {
  const status = statusConfig[file.status];
  const StatusIcon = status.icon;

  return (
    <div
      onClick={onClick}
      className="flex items-center gap-2 p-2 rounded-lg bg-zinc-900 border border-zinc-800 cursor-pointer hover:border-zinc-700 transition-colors"
    >
      <StatusIcon className={`w-4 h-4 ${status.color} ${file.status === 'parsing' || file.status === 'mapping' ? 'animate-spin' : ''}`} />
      <span className="flex-1 text-sm text-zinc-300 truncate">{file.name}</span>
      <button
        onClick={(e) => {
          e.stopPropagation();
          onRemove(file.id);
        }}
        className="p-1 rounded hover:bg-zinc-800"
      >
        <X className="w-3 h-3 text-zinc-500" />
      </button>
    </div>
  );
};

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default FileUploadZone;
