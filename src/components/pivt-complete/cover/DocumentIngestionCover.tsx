import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { springConfig } from '@/lib/animations';
import { 
  Upload, FileText, CheckCircle2, Clock, AlertCircle, Search,
  FolderOpen, Eye, Download, Trash2, Filter, ChevronRight,
  FileSpreadsheet, FileCheck, FileClock, FileX, Layers, Zap,
  ChevronDown, File, FileWarning
} from 'lucide-react';
import { PROJECT_ATLAS, PROJECT_BEACON, PROJECT_CIPHER } from '@/stores/enhancedDemoData';

interface DocumentIngestionCoverProps {
  selectedDeal: string;
  onSelectDeal: (dealId: string) => void;
  formatAmount: (n: number) => string;
  statusColor: (status: string) => string;
  onNavigate?: (section: string) => void;
}

const allDeals = [PROJECT_ATLAS, PROJECT_BEACON, PROJECT_CIPHER];

export const DocumentIngestionCover: React.FC<DocumentIngestionCoverProps> = ({
  selectedDeal,
  onSelectDeal,
  formatAmount,
  statusColor,
  onNavigate,
}) => {
  const [activeDeal, setActiveDeal] = useState<string>('atlas');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState<string | null>(null);

  const currentDeal = useMemo(() => 
    allDeals.find(d => d.code.toLowerCase() === activeDeal) || PROJECT_ATLAS,
    [activeDeal]
  );
  
  const documents = currentDeal.documents || [];

  // Get unique categories
  const categories = useMemo(() => 
    Array.from(new Set(documents.map(d => d.category))),
    [documents]
  );
  
  // Document stats
  const stats = useMemo(() => ({
    total: documents.length,
    verified: documents.filter(d => d.status === 'verified' || d.status === 'executed').length,
    pending: documents.filter(d => d.status === 'pending' || d.status === 'review').length,
    missing: documents.filter(d => d.status === 'missing').length,
  }), [documents]);

  // Filter documents
  const filteredDocs = useMemo(() => 
    documents.filter(doc => {
      const matchesSearch = doc.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = !activeCategory || doc.category === activeCategory;
      return matchesSearch && matchesCategory;
    }),
    [documents, searchQuery, activeCategory]
  );

  // Group documents by category
  const docsByCategory = useMemo(() => 
    filteredDocs.reduce((acc, doc) => {
      const cat = doc.category || 'Other';
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(doc);
      return acc;
    }, {} as Record<string, typeof documents>),
    [filteredDocs]
  );

  const statusIcons: Record<string, React.ReactNode> = {
    verified: <CheckCircle2 className="w-4 h-4 text-green-500" />,
    executed: <CheckCircle2 className="w-4 h-4 text-green-500" />,
    pending: <Clock className="w-4 h-4 text-yellow-500" />,
    review: <Clock className="w-4 h-4 text-yellow-500" />,
    missing: <AlertCircle className="w-4 h-4 text-red-500" />,
  };

  const categoryIcons: Record<string, React.ReactNode> = {
    'Transaction Documents': <FileText className="w-4 h-4" />,
    'Disclosure Schedules': <FileSpreadsheet className="w-4 h-4" />,
    'Corporate Authorization': <File className="w-4 h-4" />,
    'Due Diligence': <FolderOpen className="w-4 h-4" />,
    'Financial': <FileSpreadsheet className="w-4 h-4" />,
    'Legal': <FileText className="w-4 h-4" />,
    'Regulatory': <FileWarning className="w-4 h-4" />,
    'Employment': <File className="w-4 h-4" />,
  };

  return (
    <div className="h-full overflow-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-black">Document Ingestion</h1>
          <p className="text-black/60 mt-1">
            {stats.total} documents · {stats.verified} verified · {stats.pending} pending · {currentDeal.name}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-4 py-2.5 bg-white border border-black/10 rounded-xl text-sm font-medium hover:bg-black/5 transition-colors">
            <Download className="w-4 h-4" />
            Export All
          </button>
          <button className="flex items-center gap-2 px-4 py-2.5 bg-black text-white rounded-xl text-sm font-medium hover:bg-black/90 transition-colors">
            <Upload className="w-4 h-4" />
            Upload Documents
          </button>
        </div>
      </div>

      {/* Deal Selector */}
      <div className="flex gap-3">
        {allDeals.map((deal) => (
          <motion.button
            key={deal.code}
            onClick={() => setActiveDeal(deal.code.toLowerCase())}
            className={`flex-1 p-4 rounded-xl border-2 transition-all ${
              activeDeal === deal.code.toLowerCase()
                ? 'border-black bg-black/5'
                : 'border-black/10 bg-white hover:border-black/30'
            }`}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
          >
            <div className="flex items-center justify-between">
              <div className="text-left">
                <div className="text-xs text-black/50 font-medium">Project {deal.code}</div>
                <div className="text-lg font-semibold text-black">{deal.name}</div>
              </div>
              <div className="text-right">
                <div className="text-xs text-black/50">{deal.documents?.length || 0} documents</div>
                <div className="text-sm font-medium text-black">{deal.type}</div>
              </div>
            </div>
          </motion.button>
        ))}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-black/10 p-4">
          <div className="flex items-center gap-2 text-black/50 text-sm mb-2">
            <FileText className="w-4 h-4" />
            Total Documents
          </div>
          <div className="text-2xl font-semibold text-black">{stats.total}</div>
        </div>
        <div className="bg-white rounded-xl border border-black/10 p-4">
          <div className="flex items-center gap-2 text-green-600 text-sm mb-2">
            <CheckCircle2 className="w-4 h-4" />
            Verified
          </div>
          <div className="text-2xl font-semibold text-green-600">{stats.verified}</div>
          <div className="text-xs text-black/50 mt-1">{((stats.verified / stats.total) * 100).toFixed(0)}% complete</div>
        </div>
        <div className="bg-white rounded-xl border border-black/10 p-4">
          <div className="flex items-center gap-2 text-yellow-600 text-sm mb-2">
            <Clock className="w-4 h-4" />
            Pending Review
          </div>
          <div className="text-2xl font-semibold text-yellow-600">{stats.pending}</div>
        </div>
        <div className="bg-white rounded-xl border border-black/10 p-4">
          <div className="flex items-center gap-2 text-red-600 text-sm mb-2">
            <AlertCircle className="w-4 h-4" />
            Missing
          </div>
          <div className="text-2xl font-semibold text-red-600">{stats.missing}</div>
        </div>
      </div>

      {/* Search and Category Filter */}
      <div className="flex items-center gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-black/40" />
          <input
            type="text"
            placeholder="Search documents..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-black/10 rounded-xl text-sm focus:outline-none focus:border-black/30"
          />
        </div>
        <div className="flex items-center gap-2 overflow-x-auto">
          <button
            onClick={() => setActiveCategory(null)}
            className={`px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-colors ${
              !activeCategory
                ? 'bg-black text-white'
                : 'bg-white border border-black/10 text-black hover:bg-black/5'
            }`}
          >
            All ({documents.length})
          </button>
          {categories.slice(0, 5).map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(activeCategory === cat ? null : cat)}
              className={`px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-colors ${
                activeCategory === cat
                  ? 'bg-black text-white'
                  : 'bg-white border border-black/10 text-black hover:bg-black/5'
              }`}
            >
              {cat} ({documents.filter(d => d.category === cat).length})
            </button>
          ))}
        </div>
      </div>

      {/* Upload Drop Zone */}
      <div
        className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
          isDragging ? 'border-black bg-black/5' : 'border-black/20 hover:border-black/40'
        }`}
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => { e.preventDefault(); setIsDragging(false); }}
      >
        <Upload className="w-8 h-8 mx-auto text-black/40 mb-2" />
        <p className="text-sm text-black/60">
          Drag and drop documents here, or <span className="text-black font-medium cursor-pointer">browse</span>
        </p>
        <p className="text-xs text-black/40 mt-1">Supports PDF, DOCX, XLSX, and images</p>
      </div>

      {/* Documents by Category */}
      <div className="space-y-4">
        {Object.entries(docsByCategory).map(([category, docs]) => (
          <div key={category} className="bg-white rounded-xl border border-black/10 overflow-hidden">
            <div 
              className="flex items-center justify-between p-4 cursor-pointer hover:bg-black/5 transition-colors"
              onClick={() => setActiveCategory(activeCategory === category ? null : category)}
            >
              <div className="flex items-center gap-3">
                {categoryIcons[category] || <FolderOpen className="w-5 h-5 text-black/60" />}
                <div>
                  <h3 className="font-semibold text-black">{category}</h3>
                  <p className="text-xs text-black/50">{docs.length} documents</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-green-600">{docs.filter(d => d.status === 'verified' || d.status === 'executed').length} verified</span>
                  <span className="text-xs text-yellow-600">{docs.filter(d => d.status === 'pending' || d.status === 'review').length} pending</span>
                </div>
                <ChevronDown className={`w-5 h-5 text-black/40 transition-transform ${activeCategory === category ? 'rotate-180' : ''}`} />
              </div>
            </div>
            
            <AnimatePresence>
              {(activeCategory === category || !activeCategory) && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="border-t border-black/10"
                >
                  <div className="divide-y divide-black/5">
                    {docs.slice(0, activeCategory ? undefined : 3).map((doc, idx) => (
                      <motion.div
                        key={doc.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.02 }}
                        className={`flex items-center justify-between p-4 hover:bg-black/5 transition-colors cursor-pointer ${
                          selectedDoc === doc.id ? 'bg-black/5' : ''
                        }`}
                        onClick={() => setSelectedDoc(selectedDoc === doc.id ? null : doc.id)}
                      >
                        <div className="flex items-center gap-3">
                          {statusIcons[doc.status] || <FileText className="w-4 h-4 text-black/40" />}
                          <div>
                            <div className="font-medium text-black text-sm">{doc.name}</div>
                            <div className="text-xs text-black/50">
                              {doc.uploadDate || 'Not uploaded'} · {doc.uploadedBy || 'Unknown'}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                            doc.status === 'verified' || doc.status === 'executed' ? 'bg-green-100 text-green-700' :
                            doc.status === 'pending' || doc.status === 'review' ? 'bg-yellow-100 text-yellow-700' :
                            'bg-red-100 text-red-700'
                          }`}>
                            {doc.status}
                          </span>
                          <div className="flex items-center gap-1">
                            <button className="p-1.5 hover:bg-black/10 rounded-lg transition-colors">
                              <Eye className="w-4 h-4 text-black/40" />
                            </button>
                            <button className="p-1.5 hover:bg-black/10 rounded-lg transition-colors">
                              <Download className="w-4 h-4 text-black/40" />
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                    {!activeCategory && docs.length > 3 && (
                      <div 
                        className="p-3 text-center text-sm text-black/60 hover:bg-black/5 cursor-pointer transition-colors"
                        onClick={() => setActiveCategory(category)}
                      >
                        View all {docs.length} documents in {category}
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>
    </div>
  );
};

export default DocumentIngestionCover;
