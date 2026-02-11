/**
 * DocumentsCoverEnhanced - Fully interactive document management
 * with upload, preview, versioning, and document intelligence
 */

import React, { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { springConfig } from '@/lib/animations';
import { 
  Search, Upload, FileText, Download, Eye, Check, Clock, AlertCircle, 
  Filter, X, Folder, Grid, List, MoreVertical, Trash2, Edit, Share,
  ChevronRight, File, FileSpreadsheet, FileImage, Plus,
  History, Lock, Unlock, Star, StarOff, Tag, ExternalLink, Copy
} from 'lucide-react';

interface DocumentVersion {
  id: string;
  version: number;
  uploadedBy: string;
  date: string;
  changes: string;
}

interface Document {
  id: string;
  name: string;
  type: 'legal' | 'financial' | 'tax' | 'kyc' | 'other';
  format: 'pdf' | 'xlsx' | 'docx' | 'png' | 'jpg';
  pages: number;
  size: string;
  status: 'executed' | 'verified' | 'pending' | 'draft' | 'rejected';
  uploadedBy: string;
  date: string;
  starred: boolean;
  locked: boolean;
  tags: string[];
  versions: DocumentVersion[];
  extractedEntities?: number;
  confidenceScore?: number;
}

interface DocumentsCoverEnhancedProps {
  statusColor: (status: string) => string;
}

const initialDocuments: Document[] = [
  { 
    id: '1', 
    name: 'Stock Purchase Agreement', 
    type: 'legal', 
    format: 'pdf',
    pages: 127, 
    size: '4.2 MB',
    status: 'executed', 
    uploadedBy: 'Sarah Chen', 
    date: '2025-01-08',
    starred: true,
    locked: true,
    tags: ['SPA', 'Executed', 'Critical'],
    versions: [
      { id: 'v3', version: 3, uploadedBy: 'Sarah Chen', date: '2025-01-08', changes: 'Final executed version' },
      { id: 'v2', version: 2, uploadedBy: 'Legal Team', date: '2025-01-06', changes: 'Updated indemnification clause' },
      { id: 'v1', version: 1, uploadedBy: 'Sarah Chen', date: '2025-01-03', changes: 'Initial draft' },
    ],
    extractedEntities: 47,
    confidenceScore: 94,
  },
  { 
    id: '2', 
    name: 'Credit Agreement', 
    type: 'legal', 
    format: 'pdf',
    pages: 89, 
    size: '2.8 MB',
    status: 'executed', 
    uploadedBy: 'Legal Team', 
    date: '2025-01-08',
    starred: false,
    locked: true,
    tags: ['Debt', 'Executed'],
    versions: [
      { id: 'v2', version: 2, uploadedBy: 'Legal Team', date: '2025-01-08', changes: 'Final executed version' },
      { id: 'v1', version: 1, uploadedBy: 'Legal Team', date: '2025-01-05', changes: 'Initial draft' },
    ],
    extractedEntities: 23,
    confidenceScore: 91,
  },
  { 
    id: '3', 
    name: 'Escrow Agreement', 
    type: 'legal', 
    format: 'pdf',
    pages: 34, 
    size: '1.1 MB',
    status: 'executed', 
    uploadedBy: 'Sarah Chen', 
    date: '2025-01-10',
    starred: false,
    locked: false,
    tags: ['Escrow'],
    versions: [
      { id: 'v1', version: 1, uploadedBy: 'Sarah Chen', date: '2025-01-10', changes: 'Final version' },
    ],
    extractedEntities: 12,
    confidenceScore: 88,
  },
  { 
    id: '4', 
    name: 'Cap Table', 
    type: 'financial', 
    format: 'xlsx',
    pages: 3, 
    size: '245 KB',
    status: 'verified', 
    uploadedBy: 'Finance', 
    date: '2025-01-05',
    starred: true,
    locked: false,
    tags: ['Cap Table', 'Verified'],
    versions: [
      { id: 'v4', version: 4, uploadedBy: 'Finance', date: '2025-01-05', changes: 'Updated ownership percentages' },
    ],
    extractedEntities: 156,
    confidenceScore: 97,
  },
  { 
    id: '5', 
    name: 'W-9 Bundle', 
    type: 'tax', 
    format: 'pdf',
    pages: 12, 
    size: '890 KB',
    status: 'pending', 
    uploadedBy: 'Various', 
    date: '2025-01-11',
    starred: false,
    locked: false,
    tags: ['Tax', 'KYC'],
    versions: [],
    extractedEntities: 8,
    confidenceScore: 72,
  },
  { 
    id: '6', 
    name: 'Payout Schedule', 
    type: 'financial', 
    format: 'xlsx',
    pages: 2, 
    size: '156 KB',
    status: 'verified', 
    uploadedBy: 'Finance', 
    date: '2025-01-09',
    starred: false,
    locked: false,
    tags: ['Waterfall', 'Payments'],
    versions: [],
    extractedEntities: 89,
    confidenceScore: 95,
  },
  { 
    id: '7', 
    name: 'Wire Instructions', 
    type: 'financial', 
    format: 'pdf',
    pages: 5, 
    size: '320 KB',
    status: 'pending', 
    uploadedBy: 'Operations', 
    date: '2025-01-12',
    starred: false,
    locked: false,
    tags: ['Wire', 'Bank'],
    versions: [],
    extractedEntities: 34,
    confidenceScore: 85,
  },
];

const typeColors: Record<string, { bg: string; text: string }> = {
  legal: { bg: 'bg-purple-100', text: 'text-purple-700' },
  financial: { bg: 'bg-green-100', text: 'text-green-700' },
  tax: { bg: 'bg-amber-100', text: 'text-amber-700' },
  kyc: { bg: 'bg-blue-100', text: 'text-blue-700' },
  other: { bg: 'bg-gray-100', text: 'text-gray-700' },
};

const formatIcons: Record<string, React.ReactNode> = {
  pdf: <FileText className="w-5 h-5 text-red-500" />,
  xlsx: <FileSpreadsheet className="w-5 h-5" />,
  docx: <FileText className="w-5 h-5" />,
  png: <FileImage className="w-5 h-5" />,
  jpg: <FileImage className="w-5 h-5" />,
};

export const DocumentsCoverEnhanced: React.FC<DocumentsCoverEnhancedProps> = ({ statusColor }) => {
  const [documents, setDocuments] = useState<Document[]>(initialDocuments);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedDoc, setSelectedDoc] = useState<Document | null>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState<Document | null>(null);
  const [showVersionsModal, setShowVersionsModal] = useState<Document | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [contextMenu, setContextMenu] = useState<{ doc: Document; x: number; y: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredDocs = documents.filter(doc => {
    const matchesSearch = doc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      doc.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesType = !filterType || doc.type === filterType;
    const matchesStatus = !filterStatus || doc.status === filterStatus;
    return matchesSearch && matchesType && matchesStatus;
  });

  const types = [...new Set(documents.map(d => d.type))];
  const statuses = [...new Set(documents.map(d => d.status))];

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      // Handle file upload
      setShowUploadModal(true);
    }
  }, []);

  const toggleStar = (docId: string) => {
    setDocuments(prev => prev.map(d => 
      d.id === docId ? { ...d, starred: !d.starred } : d
    ));
  };

  const toggleLock = (docId: string) => {
    setDocuments(prev => prev.map(d => 
      d.id === docId ? { ...d, locked: !d.locked } : d
    ));
  };

  const deleteDocument = (docId: string) => {
    setDocuments(prev => prev.filter(d => d.id !== docId));
    setContextMenu(null);
  };

  const stats = {
    total: documents.length,
    executed: documents.filter(d => d.status === 'executed').length,
    pending: documents.filter(d => d.status === 'pending').length,
    totalEntities: documents.reduce((sum, d) => sum + (d.extractedEntities || 0), 0),
  };

  return (
    <div className="space-y-6" onDragEnter={handleDrag}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-black">Documents</h1>
          <p className="text-sm text-black/60 mt-1">
            {stats.total} documents • {stats.totalEntities} entities extracted
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
            className="p-2.5 rounded-xl bg-white border border-black/10 hover:bg-black/5 transition-colors"
          >
            {viewMode === 'grid' ? <List className="w-4 h-4 text-black/60" /> : <Grid className="w-4 h-4 text-black/60" />}
          </button>
          <button
            onClick={() => setShowUploadModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-black text-white text-sm font-medium hover:bg-black/90 transition-colors"
          >
            <Upload className="w-4 h-4" />
            Upload
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-4 gap-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-xl p-4 shadow-sm">
          <p className="text-sm text-black/50 mb-1">Total Documents</p>
          <p className="text-2xl font-bold text-black">{stats.total}</p>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="bg-[#00C853]/10 rounded-xl p-4">
          <p className="text-sm text-black/50 mb-1">Executed</p>
          <p className="text-2xl font-bold text-black">{stats.executed}</p>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-[#FF9500]/10 rounded-xl p-4">
          <p className="text-sm text-black/50 mb-1">Pending Review</p>
          <p className="text-2xl font-bold text-black">{stats.pending}</p>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="bg-[#5856D6]/10 rounded-xl p-4">
          <p className="text-sm text-black/50 mb-1">Entities Extracted</p>
          <p className="text-2xl font-bold text-black">{stats.totalEntities}</p>
        </motion.div>
      </div>

      {/* Search and Filters */}
      <div className="flex items-center gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-black/40" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search documents or tags..."
            className="w-full pl-11 pr-4 py-3 rounded-xl bg-white border border-black/10 text-sm outline-none focus:border-black/20 transition-colors"
          />
        </div>
        <div className="flex items-center gap-2">
          <select
            value={filterType || ''}
            onChange={(e) => setFilterType(e.target.value || null)}
            className="px-4 py-2.5 rounded-xl bg-white border border-black/10 text-sm outline-none"
          >
            <option value="">All Types</option>
            {types.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
          <select
            value={filterStatus || ''}
            onChange={(e) => setFilterStatus(e.target.value || null)}
            className="px-4 py-2.5 rounded-xl bg-white border border-black/10 text-sm outline-none"
          >
            <option value="">All Status</option>
            {statuses.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Documents Grid/List */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-3 gap-4">
          {filteredDocs.map((doc, index) => (
            <motion.div
              key={doc.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.03 }}
              className="bg-white rounded-2xl p-5 shadow-sm hover:shadow-md transition-all cursor-pointer group"
              onClick={() => setShowPreviewModal(doc)}
              onContextMenu={(e) => {
                e.preventDefault();
                setContextMenu({ doc, x: e.clientX, y: e.clientY });
              }}
            >
              <div className="flex items-start justify-between mb-4">
                <div className={`w-12 h-12 rounded-xl ${typeColors[doc.type].bg} flex items-center justify-center ${typeColors[doc.type].text}`}>
                  {formatIcons[doc.format]}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={(e) => { e.stopPropagation(); toggleStar(doc.id); }}
                    className="p-1.5 rounded-lg hover:bg-black/5 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    {doc.starred ? (
                      <Star className="w-4 h-4 text-[#FF9500] fill-[#FF9500]" />
                    ) : (
                      <StarOff className="w-4 h-4 text-black/30" />
                    )}
                  </button>
                  {doc.locked && <Lock className="w-4 h-4 text-black/30" />}
                  <span
                    className="px-2 py-0.5 rounded-full text-[10px] font-medium"
                    style={{
                      backgroundColor: `${statusColor(doc.status)}15`,
                      color: statusColor(doc.status),
                    }}
                  >
                    {doc.status}
                  </span>
                </div>
              </div>

              <h3 className="text-[15px] font-medium text-black mb-1 truncate">{doc.name}</h3>
              <p className="text-xs text-black/50 mb-3">
                {doc.format.toUpperCase()} • {doc.pages} pages • {doc.size}
              </p>

              {/* Tags */}
              <div className="flex flex-wrap gap-1 mb-3">
                {doc.tags.slice(0, 3).map(tag => (
                  <span key={tag} className="px-2 py-0.5 bg-black/5 rounded-full text-[10px] text-black/60">
                    {tag}
                  </span>
                ))}
                {doc.tags.length > 3 && (
                  <span className="px-2 py-0.5 bg-black/5 rounded-full text-[10px] text-black/60">
                    +{doc.tags.length - 3}
                  </span>
                )}
              </div>

              {/* Extraction Info */}
              {doc.extractedEntities && (
                <div className="flex items-center justify-between pt-3 border-t border-black/5">
                  <span className="text-xs text-black/50">
                    {doc.extractedEntities} entities
                  </span>
                  <div className="flex items-center gap-1">
                    <div className="w-16 h-1.5 bg-black/10 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#00C853] rounded-full"
                        style={{ width: `${doc.confidenceScore}%` }}
                      />
                    </div>
                    <span className="text-[10px] text-black/50">{doc.confidenceScore}%</span>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex items-center justify-between pt-3 mt-3 border-t border-black/5 opacity-0 group-hover:opacity-100 transition-opacity">
                <span className="text-xs text-black/50">by {doc.uploadedBy}</span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={(e) => { e.stopPropagation(); setShowPreviewModal(doc); }}
                    className="p-1.5 rounded-lg hover:bg-black/5"
                  >
                    <Eye className="w-4 h-4 text-black/40" />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); }}
                    className="p-1.5 rounded-lg hover:bg-black/5"
                  >
                    <Download className="w-4 h-4 text-black/40" />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); setShowVersionsModal(doc); }}
                    className="p-1.5 rounded-lg hover:bg-black/5"
                  >
                    <History className="w-4 h-4 text-black/40" />
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-black/5">
                <th className="text-left px-5 py-3 text-xs font-medium text-black/50 uppercase">Name</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-black/50 uppercase">Type</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-black/50 uppercase">Status</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-black/50 uppercase">Entities</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-black/50 uppercase">Date</th>
                <th className="text-right px-5 py-3 text-xs font-medium text-black/50 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredDocs.map((doc) => (
                <tr
                  key={doc.id}
                  className="border-b border-black/5 last:border-0 hover:bg-black/[0.02] cursor-pointer"
                  onClick={() => setShowPreviewModal(doc)}
                >
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-lg ${typeColors[doc.type].bg} flex items-center justify-center ${typeColors[doc.type].text}`}>
                        {formatIcons[doc.format]}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-black">{doc.name}</p>
                        <p className="text-xs text-black/50">{doc.size} • {doc.pages} pages</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${typeColors[doc.type].bg} ${typeColors[doc.type].text}`}>
                      {doc.type}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className="px-2 py-1 rounded-full text-xs font-medium"
                      style={{
                        backgroundColor: `${statusColor(doc.status)}15`,
                        color: statusColor(doc.status),
                      }}
                    >
                      {doc.status}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-black">{doc.extractedEntities || 0}</span>
                      {doc.confidenceScore && (
                        <span className="text-xs text-black/50">({doc.confidenceScore}%)</span>
                      )}
                    </div>
                  </td>
                  <td className="px-5 py-4 text-sm text-black/60">{doc.date}</td>
                  <td className="px-5 py-4">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={(e) => { e.stopPropagation(); setShowPreviewModal(doc); }}
                        className="p-2 rounded-lg hover:bg-black/5"
                      >
                        <Eye className="w-4 h-4 text-black/40" />
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); }}
                        className="p-2 rounded-lg hover:bg-black/5"
                      >
                        <Download className="w-4 h-4 text-black/40" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Drop Zone Overlay */}
      {dragActive && (
        <div
          className="fixed inset-0 z-50 bg-[#007AFF]/10 backdrop-blur-sm flex items-center justify-center"
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
        >
          <div className="bg-white rounded-3xl p-12 shadow-2xl text-center">
            <Upload className="w-16 h-16 text-[#007AFF] mx-auto mb-4" />
            <p className="text-xl font-semibold text-black">Drop files to upload</p>
            <p className="text-sm text-black/60 mt-2">PDF, Excel, Word, or images</p>
          </div>
        </div>
      )}

      {/* Upload Modal */}
      <AnimatePresence>
        {showUploadModal && (
          <UploadModal
            onClose={() => setShowUploadModal(false)}
            onUpload={(files) => {
              // Handle upload
              setShowUploadModal(false);
            }}
          />
        )}
      </AnimatePresence>

      {/* Preview Modal */}
      <AnimatePresence>
        {showPreviewModal && (
          <PreviewModal
            document={showPreviewModal}
            statusColor={statusColor}
            onClose={() => setShowPreviewModal(null)}
            onToggleStar={() => toggleStar(showPreviewModal.id)}
            onToggleLock={() => toggleLock(showPreviewModal.id)}
          />
        )}
      </AnimatePresence>

      {/* Versions Modal */}
      <AnimatePresence>
        {showVersionsModal && (
          <VersionsModal
            document={showVersionsModal}
            onClose={() => setShowVersionsModal(null)}
          />
        )}
      </AnimatePresence>

      {/* Context Menu */}
      {contextMenu && (
        <ContextMenu
          doc={contextMenu.doc}
          x={contextMenu.x}
          y={contextMenu.y}
          onClose={() => setContextMenu(null)}
          onDelete={() => deleteDocument(contextMenu.doc.id)}
          onPreview={() => { setShowPreviewModal(contextMenu.doc); setContextMenu(null); }}
          onVersions={() => { setShowVersionsModal(contextMenu.doc); setContextMenu(null); }}
        />
      )}

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files) {
            setShowUploadModal(true);
          }
        }}
      />
    </div>
  );
};

// Upload Modal Component
const UploadModal: React.FC<{
  onClose: () => void;
  onUpload: (files: File[]) => void;
}> = ({ onClose, onUpload }) => {
  const [files, setFiles] = useState<File[]>([]);
  const [docType, setDocType] = useState('legal');
  const [tags, setTags] = useState('');

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-black">Upload Documents</h3>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-black/5">
            <X className="w-5 h-5 text-black/40" />
          </button>
        </div>

        {/* Drop Zone */}
        <div className="border-2 border-dashed border-black/10 rounded-xl p-8 text-center mb-6 hover:border-[#007AFF]/50 transition-colors cursor-pointer">
          <Upload className="w-10 h-10 text-black/30 mx-auto mb-3" />
          <p className="text-sm font-medium text-black">Drop files here or click to browse</p>
          <p className="text-xs text-black/50 mt-1">PDF, Excel, Word, or images up to 50MB</p>
        </div>

        {/* Document Type */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-black/70 mb-2">Document Type</label>
          <div className="grid grid-cols-5 gap-2">
            {['legal', 'financial', 'tax', 'kyc', 'other'].map((type) => (
              <button
                key={type}
                onClick={() => setDocType(type)}
                className={`py-2 rounded-lg text-xs font-medium capitalize transition-colors ${
                  docType === type
                    ? 'bg-black text-white'
                    : 'bg-black/5 text-black/60 hover:bg-black/10'
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        {/* Tags */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-black/70 mb-2">Tags (comma separated)</label>
          <input
            type="text"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="e.g., SPA, Critical, Q1"
            className="w-full px-4 py-3 bg-black/5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#007AFF]/20"
          />
        </div>

        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-3 rounded-xl bg-black/5 text-black/70 font-medium hover:bg-black/10 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={() => onUpload(files)}
            className="flex-1 px-4 py-3 rounded-xl bg-[#007AFF] text-white font-medium hover:bg-[#0066CC] transition-colors"
          >
            Upload
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

// Preview Modal Component
const PreviewModal: React.FC<{
  document: Document;
  statusColor: (status: string) => string;
  onClose: () => void;
  onToggleStar: () => void;
  onToggleLock: () => void;
}> = ({ document, statusColor, onClose, onToggleStar, onToggleLock }) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 25 }}
        className="ml-auto bg-white w-full max-w-2xl h-full overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-black/5 p-6 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className={`w-12 h-12 rounded-xl ${typeColors[document.type].bg} flex items-center justify-center ${typeColors[document.type].text}`}>
              {formatIcons[document.format]}
            </div>
            <div>
              <h3 className="text-lg font-semibold text-black">{document.name}</h3>
              <p className="text-sm text-black/50">{document.format.toUpperCase()} • {document.size}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-black/5">
            <X className="w-5 h-5 text-black/40" />
          </button>
        </div>

        {/* Preview Area */}
        <div className="p-6">
          <div className="bg-black/5 rounded-xl h-96 flex items-center justify-center mb-6">
            <div className="text-center">
              <FileText className="w-16 h-16 text-black/20 mx-auto mb-4" />
              <p className="text-sm text-black/50">Document preview</p>
              <button className="mt-4 px-4 py-2 rounded-lg bg-[#007AFF] text-white text-sm font-medium">
                Open in Viewer
              </button>
            </div>
          </div>

          {/* Document Info */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="p-4 bg-black/[0.02] rounded-xl">
              <p className="text-xs text-black/50 mb-1">Status</p>
              <span
                className="px-2 py-1 rounded-full text-xs font-medium"
                style={{
                  backgroundColor: `${statusColor(document.status)}15`,
                  color: statusColor(document.status),
                }}
              >
                {document.status}
              </span>
            </div>
            <div className="p-4 bg-black/[0.02] rounded-xl">
              <p className="text-xs text-black/50 mb-1">Pages</p>
              <p className="text-sm font-medium text-black">{document.pages}</p>
            </div>
            <div className="p-4 bg-black/[0.02] rounded-xl">
              <p className="text-xs text-black/50 mb-1">Uploaded By</p>
              <p className="text-sm font-medium text-black">{document.uploadedBy}</p>
            </div>
            <div className="p-4 bg-black/[0.02] rounded-xl">
              <p className="text-xs text-black/50 mb-1">Date</p>
              <p className="text-sm font-medium text-black">{document.date}</p>
            </div>
          </div>

          {/* Extraction Results */}
          {document.extractedEntities && (
            <div className="p-4 bg-[#5856D6]/10 rounded-xl mb-6">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-medium text-black">Document Intelligence</p>
                <span className="text-xs text-[#5856D6] font-medium">{document.confidenceScore}% confidence</span>
              </div>
              <p className="text-sm text-black/70">
                Extracted {document.extractedEntities} entities including stakeholders, amounts, and dates.
              </p>
              <button className="mt-3 text-sm text-[#5856D6] font-medium hover:underline">
                View Extracted Data →
              </button>
            </div>
          )}

          {/* Tags */}
          <div className="mb-6">
            <p className="text-xs text-black/50 uppercase tracking-wide mb-2">Tags</p>
            <div className="flex flex-wrap gap-2">
              {document.tags.map(tag => (
                <span key={tag} className="px-3 py-1 bg-black/5 rounded-full text-sm text-black/70">
                  {tag}
                </span>
              ))}
              <button className="px-3 py-1 border border-dashed border-black/20 rounded-full text-sm text-black/50 hover:border-black/40">
                + Add Tag
              </button>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <button
              onClick={onToggleStar}
              className="flex items-center gap-2 px-4 py-3 rounded-xl bg-black/5 text-black/70 font-medium hover:bg-black/10 transition-colors"
            >
              {document.starred ? <Star className="w-4 h-4 fill-[#FF9500] text-[#FF9500]" /> : <StarOff className="w-4 h-4" />}
              {document.starred ? 'Starred' : 'Star'}
            </button>
            <button
              onClick={onToggleLock}
              className="flex items-center gap-2 px-4 py-3 rounded-xl bg-black/5 text-black/70 font-medium hover:bg-black/10 transition-colors"
            >
              {document.locked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
              {document.locked ? 'Locked' : 'Lock'}
            </button>
            <button className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#007AFF] text-white font-medium hover:bg-[#0066CC] transition-colors">
              <Download className="w-4 h-4" />
              Download
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

// Versions Modal Component
const VersionsModal: React.FC<{
  document: Document;
  onClose: () => void;
}> = ({ document, onClose }) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <History className="w-5 h-5 text-black/60" />
            <h3 className="text-lg font-semibold text-black">Version History</h3>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-black/5">
            <X className="w-5 h-5 text-black/40" />
          </button>
        </div>

        <div className="space-y-3">
          {document.versions.length > 0 ? (
            document.versions.map((version, index) => (
              <div
                key={version.id}
                className={`p-4 rounded-xl ${index === 0 ? 'bg-[#007AFF]/10 border border-[#007AFF]/20' : 'bg-black/[0.02]'}`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-black">Version {version.version}</span>
                  {index === 0 && (
                    <span className="px-2 py-0.5 bg-[#007AFF] text-white text-[10px] font-medium rounded-full">
                      Current
                    </span>
                  )}
                </div>
                <p className="text-xs text-black/60 mb-1">{version.changes}</p>
                <p className="text-xs text-black/40">
                  {version.uploadedBy} • {version.date}
                </p>
              </div>
            ))
          ) : (
            <p className="text-sm text-black/50 text-center py-8">No version history available</p>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};

// Context Menu Component
const ContextMenu: React.FC<{
  doc: Document;
  x: number;
  y: number;
  onClose: () => void;
  onDelete: () => void;
  onPreview: () => void;
  onVersions: () => void;
}> = ({ doc, x, y, onClose, onDelete, onPreview, onVersions }) => {
  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="fixed z-50 bg-white rounded-xl shadow-xl py-2 min-w-[180px]"
        style={{ left: x, top: y }}
      >
        <button
          onClick={onPreview}
          className="w-full px-4 py-2 text-left text-sm text-black hover:bg-black/5 flex items-center gap-3"
        >
          <Eye className="w-4 h-4 text-black/40" />
          Preview
        </button>
        <button
          onClick={() => {}}
          className="w-full px-4 py-2 text-left text-sm text-black hover:bg-black/5 flex items-center gap-3"
        >
          <Download className="w-4 h-4 text-black/40" />
          Download
        </button>
        <button
          onClick={onVersions}
          className="w-full px-4 py-2 text-left text-sm text-black hover:bg-black/5 flex items-center gap-3"
        >
          <History className="w-4 h-4 text-black/40" />
          Version History
        </button>
        <button
          onClick={() => {}}
          className="w-full px-4 py-2 text-left text-sm text-black hover:bg-black/5 flex items-center gap-3"
        >
          <Share className="w-4 h-4 text-black/40" />
          Share
        </button>
        <div className="border-t border-black/5 my-1" />
        <button
          onClick={onDelete}
          className="w-full px-4 py-2 text-left text-sm text-[#FF3B30] hover:bg-[#FF3B30]/5 flex items-center gap-3"
        >
          <Trash2 className="w-4 h-4" />
          Delete
        </button>
      </motion.div>
    </>
  );
};

export default DocumentsCoverEnhanced;
