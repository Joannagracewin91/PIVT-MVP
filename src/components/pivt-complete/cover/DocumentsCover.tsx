import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { springConfig } from '@/lib/animations';
import { Search, Upload, FileText, Download, Eye, Check, Clock, AlertCircle, Filter } from 'lucide-react';

interface Document {
  id: number;
  name: string;
  type: string;
  pages: number;
  status: string;
  uploadedBy: string;
  date: string;
}

interface DocumentsCoverProps {
  statusColor: (status: string) => string;
}

const documents: Document[] = [
  { id: 1, name: 'Stock Purchase Agreement', type: 'Legal', pages: 127, status: 'executed', uploadedBy: 'Sarah Chen', date: '2025-01-08' },
  { id: 2, name: 'Credit Agreement', type: 'Legal', pages: 89, status: 'executed', uploadedBy: 'Legal Team', date: '2025-01-08' },
  { id: 3, name: 'Escrow Agreement', type: 'Legal', pages: 34, status: 'executed', uploadedBy: 'Sarah Chen', date: '2025-01-10' },
  { id: 4, name: 'Cap Table', type: 'Financial', pages: 3, status: 'verified', uploadedBy: 'Finance', date: '2025-01-05' },
  { id: 5, name: 'W-9 Bundle', type: 'Tax', pages: 12, status: 'partial', uploadedBy: 'Various', date: '2025-01-11' },
];

export const DocumentsCover: React.FC<DocumentsCoverProps> = ({ statusColor }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<string | null>(null);

  const filteredDocs = documents.filter(doc => {
    const matchesSearch = doc.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = !filterType || doc.type === filterType;
    return matchesSearch && matchesFilter;
  });

  const types = [...new Set(documents.map(d => d.type))];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-black">Documents</h1>
          <p className="text-sm text-black/60 mt-1">{documents.length} documents in this deal</p>
        </div>
        <button className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-black text-white text-sm font-medium hover:bg-black/90 transition-colors">
          <Upload className="w-4 h-4" />
          <span>Upload</span>
        </button>
      </div>

      {/* Search and Filter */}
      <div className="flex items-center gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-black/60" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search documents..."
            className="w-full pl-11 pr-4 py-3 rounded-xl bg-white border border-black/10 text-sm outline-none focus:border-black/20 transition-colors"
          />
        </div>
        <div className="flex items-center gap-2">
          {types.map(type => (
            <button
              key={type}
              onClick={() => setFilterType(filterType === type ? null : type)}
              className={`px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                filterType === type
                  ? 'bg-black text-white'
                  : 'bg-white border border-black/10 text-black/60 hover:bg-black/5'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {/* Documents Grid */}
      <div className="grid grid-cols-2 gap-4">
        {filteredDocs.map((doc, index) => (
          <motion.div
            key={doc.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...springConfig.standard, delay: index * 0.05 }}
            className="bg-white rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="w-12 h-12 rounded-xl bg-black/5 flex items-center justify-center">
                <FileText className="w-6 h-6 text-black/60" />
              </div>
              <span
                className="px-2 py-0.5 rounded-full text-[11px] font-medium"
                style={{
                  backgroundColor: `${statusColor(doc.status)}15`,
                  color: statusColor(doc.status),
                }}
              >
                {doc.status}
              </span>
            </div>

            <h3 className="text-[15px] font-medium text-black mb-1">{doc.name}</h3>
            <p className="text-xs text-black/60 mb-4">
              {doc.type} · {doc.pages} pages · {doc.date}
            </p>

            <div className="flex items-center justify-between pt-4 border-t border-black/5">
              <span className="text-xs text-black/60">by {doc.uploadedBy}</span>
              <div className="flex items-center gap-2">
                <button className="w-8 h-8 rounded-lg hover:bg-black/5 flex items-center justify-center transition-colors">
                  <Eye className="w-4 h-4 text-black/60" />
                </button>
                <button className="w-8 h-8 rounded-lg hover:bg-black/5 flex items-center justify-center transition-colors">
                  <Download className="w-4 h-4 text-black/60" />
                </button>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Upload Zone */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...springConfig.standard, delay: 0.2 }}
        className="border-2 border-dashed border-black/10 rounded-2xl p-12 text-center hover:border-black/20 transition-colors cursor-pointer"
      >
        <Upload className="w-12 h-12 text-black/40 mx-auto mb-4" />
        <p className="text-lg font-medium text-black">Drop files here to upload</p>
        <p className="text-sm text-black/60 mt-1">or click to browse</p>
      </motion.div>
    </div>
  );
};
