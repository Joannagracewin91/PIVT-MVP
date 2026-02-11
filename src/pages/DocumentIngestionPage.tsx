/**
 * PIVT Document Ingestion Page
 * Full-featured document upload, parsing, and validation UI
 * Every element is clickable with drill-down details
 */

import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Upload, FileText, Table, CheckCircle, AlertTriangle, XCircle,
  ChevronRight, ChevronDown, Eye, Download, Trash2, RefreshCw,
  FileSpreadsheet, File, Clock, User, Building, DollarSign,
  Percent, Hash, Mail, MapPin, Calendar, ArrowRight, X,
  Zap, Target, Shield, Info, ExternalLink, Copy, Edit,
  Plus, Filter, Search, MoreVertical, Check
} from 'lucide-react';

// Types
interface ParsedDocument {
  id: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  uploadedAt: string;
  status: 'processing' | 'completed' | 'failed' | 'needs_review';
  documentType: string;
  confidence: 'high' | 'medium' | 'low';
  extractedData: any;
  validationIssues: ValidationIssue[];
  processingTime: number;
}

interface ValidationIssue {
  id: string;
  severity: 'error' | 'warning' | 'info';
  field: string;
  message: string;
  suggestion?: string;
  autoFixable: boolean;
  row?: number;
}

interface ExtractedRow {
  id: string;
  holderName: string;
  holderType: string;
  shareClass: string;
  shares: number;
  ownershipPercent: number;
  email?: string;
  vestedShares?: number;
  unvestedShares?: number;
  exercisePrice?: number;
  confidence: 'high' | 'medium' | 'low';
  issues: ValidationIssue[];
}

// Demo data
const DEMO_DOCUMENTS: ParsedDocument[] = [
  {
    id: 'doc-1',
    fileName: 'TechCorp_CapTable_Q4_2024.xlsx',
    fileType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    fileSize: 245760,
    uploadedAt: new Date().toISOString(),
    status: 'completed',
    documentType: 'cap_table',
    confidence: 'high',
    processingTime: 1234,
    validationIssues: [
      { id: 'v1', severity: 'warning', field: 'ownership', message: 'Total ownership is 99.87%, expected 100%', suggestion: 'Check for rounding or missing shareholders', autoFixable: false },
      { id: 'v2', severity: 'info', field: 'email', message: '3 shareholders missing email addresses', suggestion: 'Collect emails for portal invitations', autoFixable: false },
    ],
    extractedData: {
      companyName: 'TechCorp Inc.',
      asOfDate: '2024-12-31',
      totalShares: 10000000,
      shareClasses: ['Common', 'Series A Preferred', 'Series B Preferred', 'Options'],
      rows: generateDemoRows(),
    },
  },
];

function generateDemoRows(): ExtractedRow[] {
  const holders = [
    { name: 'Sarah Chen', type: 'founder', class: 'Common', shares: 2500000, percent: 25.0, email: 'sarah@techcorp.com' },
    { name: 'Michael Rodriguez', type: 'founder', class: 'Common', shares: 2000000, percent: 20.0, email: 'michael@techcorp.com' },
    { name: 'Sequoia Capital Fund XV', type: 'investor_institutional', class: 'Series B Preferred', shares: 1500000, percent: 15.0, email: 'ir@sequoia.com' },
    { name: 'Andreessen Horowitz', type: 'investor_institutional', class: 'Series A Preferred', shares: 1000000, percent: 10.0, email: 'deals@a16z.com' },
    { name: 'Accel Partners XII', type: 'investor_institutional', class: 'Series A Preferred', shares: 800000, percent: 8.0, email: 'investments@accel.com' },
    { name: 'James Wilson', type: 'employee', class: 'Options', shares: 500000, percent: 5.0, email: 'james@techcorp.com', vestedShares: 375000, unvestedShares: 125000, exercisePrice: 0.50 },
    { name: 'Emily Davis', type: 'employee', class: 'Options', shares: 400000, percent: 4.0, email: 'emily@techcorp.com', vestedShares: 200000, unvestedShares: 200000, exercisePrice: 0.75 },
    { name: 'Chen Family Trust', type: 'trust', class: 'Common', shares: 350000, percent: 3.5 },
    { name: 'Robert Kim', type: 'advisor', class: 'Options', shares: 250000, percent: 2.5, email: 'rkim@advisory.com', vestedShares: 250000, exercisePrice: 0.25 },
    { name: 'TechVentures LLC', type: 'entity', class: 'Series A Preferred', shares: 200000, percent: 2.0, email: 'admin@techventures.com' },
    { name: 'David Park', type: 'employee', class: 'Options', shares: 180000, percent: 1.8, vestedShares: 90000, unvestedShares: 90000, exercisePrice: 1.00 },
    { name: 'Lisa Thompson', type: 'employee', class: 'Options', shares: 150000, percent: 1.5, email: 'lisa@techcorp.com', vestedShares: 75000, unvestedShares: 75000, exercisePrice: 1.25 },
    { name: 'Angel Syndicate Group', type: 'investor_angel', class: 'Common', shares: 120000, percent: 1.2, email: 'syndicate@angels.com' },
    { name: 'Mark Johnson', type: 'board_member', class: 'Options', shares: 50000, percent: 0.5, email: 'mjohnson@board.com', vestedShares: 50000, exercisePrice: 0.10 },
  ];

  return holders.map((h, i) => ({
    id: `row-${i}`,
    holderName: h.name,
    holderType: h.type,
    shareClass: h.class,
    shares: h.shares,
    ownershipPercent: h.percent,
    email: h.email,
    vestedShares: h.vestedShares,
    unvestedShares: h.unvestedShares,
    exercisePrice: h.exercisePrice,
    confidence: h.email ? 'high' : 'medium',
    issues: !h.email ? [{ id: `issue-${i}`, severity: 'info' as const, field: 'email', message: 'Missing email', autoFixable: false }] : [],
  }));
}

export default function DocumentIngestionPage() {
  const [documents, setDocuments] = useState<ParsedDocument[]>(DEMO_DOCUMENTS);
  const [selectedDoc, setSelectedDoc] = useState<ParsedDocument | null>(DEMO_DOCUMENTS[0]);
  const [selectedRow, setSelectedRow] = useState<ExtractedRow | null>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showRowDetail, setShowRowDetail] = useState(false);
  const [showValidationPanel, setShowValidationPanel] = useState(false);
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['shareholders', 'summary']));
  const [searchQuery, setSearchQuery] = useState('');
  const [filterClass, setFilterClass] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'name' | 'shares' | 'percent'>('shares');
  const [isDragging, setIsDragging] = useState(false);

  const toggleSection = (section: string) => {
    const newExpanded = new Set(expandedSections);
    if (newExpanded.has(section)) {
      newExpanded.delete(section);
    } else {
      newExpanded.add(section);
    }
    setExpandedSections(newExpanded);
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    // Handle file upload
    const files = Array.from(e.dataTransfer.files);
    console.log('Dropped files:', files);
  }, []);

  const handleRowClick = (row: ExtractedRow) => {
    setSelectedRow(row);
    setShowRowDetail(true);
  };

  const filteredRows = selectedDoc?.extractedData?.rows?.filter((row: ExtractedRow) => {
    const matchesSearch = row.holderName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesClass = filterClass === 'all' || row.shareClass === filterClass;
    return matchesSearch && matchesClass;
  }).sort((a: ExtractedRow, b: ExtractedRow) => {
    if (sortBy === 'name') return a.holderName.localeCompare(b.holderName);
    if (sortBy === 'shares') return b.shares - a.shares;
    return b.ownershipPercent - a.ownershipPercent;
  }) || [];

  const getHolderTypeIcon = (type: string) => {
    switch (type) {
      case 'founder': return <User className="w-4 h-4 text-purple-400" />;
      case 'employee': return <User className="w-4 h-4 text-blue-400" />;
      case 'investor_institutional': return <Building className="w-4 h-4 text-green-400" />;
      case 'investor_angel': return <Zap className="w-4 h-4 text-yellow-400" />;
      case 'trust': return <Shield className="w-4 h-4 text-orange-400" />;
      case 'entity': return <Building className="w-4 h-4 text-slate-400" />;
      case 'advisor': return <Target className="w-4 h-4 text-cyan-400" />;
      case 'board_member': return <User className="w-4 h-4 text-pink-400" />;
      default: return <User className="w-4 h-4 text-slate-400" />;
    }
  };

  const getConfidenceBadge = (confidence: string) => {
    const colors = {
      high: 'bg-green-500/20 text-black border-green-500/30',
      medium: 'bg-yellow-500/20 text-black border-yellow-500/30',
      low: 'bg-red-500/20 text-black border-red-500/30',
    };
    return colors[confidence as keyof typeof colors] || colors.medium;
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      {/* Header */}
      <header className="border-b border-zinc-800 bg-zinc-900/50 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-[1800px] mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">Document Ingestion</h1>
              <p className="text-zinc-400 text-sm mt-1">Upload, parse, and validate deal documents</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowValidationPanel(!showValidationPanel)}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors"
              >
                <AlertTriangle className="w-4 h-4 text-yellow-400" />
                <span>{selectedDoc?.validationIssues.length || 0} Issues</span>
              </button>
              <button
                onClick={() => setShowUploadModal(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 transition-colors"
              >
                <Upload className="w-4 h-4" />
                Upload Document
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-[1800px] mx-auto px-6 py-6">
        <div className="grid grid-cols-12 gap-6">
          {/* Left Sidebar - Document List */}
          <div className="col-span-3">
            <div className="bg-zinc-900 rounded-xl border border-zinc-800 overflow-hidden">
              <div className="p-4 border-b border-zinc-800">
                <h2 className="font-semibold flex items-center gap-2">
                  <FileText className="w-4 h-4 text-blue-400" />
                  Documents
                </h2>
              </div>
              
              {/* Upload Drop Zone */}
              <div
                className={`m-4 p-6 border-2 border-dashed rounded-lg transition-colors cursor-pointer ${
                  isDragging ? 'border-blue-500 bg-blue-500/10' : 'border-zinc-700 hover:border-zinc-600'
                }`}
                onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => setShowUploadModal(true)}
              >
                <div className="text-center">
                  <Upload className="w-8 h-8 text-zinc-500 mx-auto mb-2" />
                  <p className="text-sm text-zinc-400">Drop files here or click to upload</p>
                  <p className="text-xs text-zinc-500 mt-1">Excel, PDF, CSV supported</p>
                </div>
              </div>

              {/* Document List */}
              <div className="p-2">
                {documents.map((doc) => (
                  <button
                    key={doc.id}
                    onClick={() => setSelectedDoc(doc)}
                    className={`w-full p-3 rounded-lg text-left transition-colors ${
                      selectedDoc?.id === doc.id
                        ? 'bg-blue-600/20 border border-blue-500/30'
                        : 'hover:bg-zinc-800'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`p-2 rounded-lg ${
                        doc.status === 'completed' ? 'bg-green-500/20 text-black' :
                        doc.status === 'failed' ? 'bg-red-500/20 text-black' :
                        doc.status === 'needs_review' ? 'bg-yellow-500/20 text-black' :
                        'bg-blue-500/20'
                      }`}>
                        {doc.fileType.includes('spreadsheet') || doc.fileName.endsWith('.xlsx') ? (
                          <FileSpreadsheet className="w-5 h-5 text-green-400" />
                        ) : (
                          <FileText className="w-5 h-5 text-blue-400" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{doc.fileName}</p>
                        <p className="text-xs text-zinc-500 mt-1">
                          {(doc.fileSize / 1024).toFixed(1)} KB • {doc.documentType.replace('_', ' ')}
                        </p>
                        <div className="flex items-center gap-2 mt-2">
                          {doc.status === 'completed' && (
                            <span className="flex items-center gap-1 text-xs text-green-400">
                              <CheckCircle className="w-3 h-3" /> Parsed
                            </span>
                          )}
                          {doc.validationIssues.length > 0 && (
                            <span className="flex items-center gap-1 text-xs text-yellow-400">
                              <AlertTriangle className="w-3 h-3" /> {doc.validationIssues.length}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="col-span-9">
            {selectedDoc ? (
              <div className="space-y-6">
                {/* Document Header */}
                <div className="bg-zinc-900 rounded-xl border border-zinc-800 p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-4">
                      <div className="p-3 rounded-xl bg-green-500/20">
                        <FileSpreadsheet className="w-8 h-8 text-green-400" />
                      </div>
                      <div>
                        <h2 className="text-xl font-bold">{selectedDoc.fileName}</h2>
                        <p className="text-zinc-400 mt-1">
                          {selectedDoc.extractedData?.companyName} • As of {selectedDoc.extractedData?.asOfDate}
                        </p>
                        <div className="flex items-center gap-4 mt-3">
                          <span className={`px-2 py-1 rounded-full text-xs border ${getConfidenceBadge(selectedDoc.confidence)}`}>
                            {selectedDoc.confidence.toUpperCase()} CONFIDENCE
                          </span>
                          <span className="text-sm text-zinc-500">
                            <Clock className="w-4 h-4 inline mr-1" />
                            Processed in {selectedDoc.processingTime}ms
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button className="p-2 rounded-lg hover:bg-zinc-800 transition-colors" title="View Original">
                        <Eye className="w-5 h-5 text-zinc-400" />
                      </button>
                      <button className="p-2 rounded-lg hover:bg-zinc-800 transition-colors" title="Download">
                        <Download className="w-5 h-5 text-zinc-400" />
                      </button>
                      <button className="p-2 rounded-lg hover:bg-zinc-800 transition-colors" title="Re-process">
                        <RefreshCw className="w-5 h-5 text-zinc-400" />
                      </button>
                      <button className="p-2 rounded-lg hover:bg-zinc-800 text-red-400 transition-colors" title="Delete">
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Summary Cards */}
                <div className="grid grid-cols-4 gap-4">
                  <button
                    onClick={() => toggleSection('summary')}
                    className="bg-zinc-900 rounded-xl border border-zinc-800 p-4 hover:border-zinc-700 transition-colors text-left"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-zinc-400 text-sm">Total Shares</span>
                      <Hash className="w-4 h-4 text-blue-400" />
                    </div>
                    <p className="text-2xl font-bold mt-2">
                      {selectedDoc.extractedData?.totalShares?.toLocaleString()}
                    </p>
                    <p className="text-xs text-zinc-500 mt-1">Click for breakdown</p>
                  </button>

                  <button
                    onClick={() => toggleSection('classes')}
                    className="bg-zinc-900 rounded-xl border border-zinc-800 p-4 hover:border-zinc-700 transition-colors text-left"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-zinc-400 text-sm">Share Classes</span>
                      <Table className="w-4 h-4 text-purple-400" />
                    </div>
                    <p className="text-2xl font-bold mt-2">
                      {selectedDoc.extractedData?.shareClasses?.length}
                    </p>
                    <p className="text-xs text-zinc-500 mt-1">Click to view classes</p>
                  </button>

                  <button
                    onClick={() => toggleSection('shareholders')}
                    className="bg-zinc-900 rounded-xl border border-zinc-800 p-4 hover:border-zinc-700 transition-colors text-left"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-zinc-400 text-sm">Shareholders</span>
                      <User className="w-4 h-4 text-green-400" />
                    </div>
                    <p className="text-2xl font-bold mt-2">
                      {selectedDoc.extractedData?.rows?.length}
                    </p>
                    <p className="text-xs text-zinc-500 mt-1">Click to view all</p>
                  </button>

                  <button
                    onClick={() => setShowValidationPanel(true)}
                    className="bg-zinc-900 rounded-xl border border-zinc-800 p-4 hover:border-zinc-700 transition-colors text-left"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-zinc-400 text-sm">Validation</span>
                      {selectedDoc.validationIssues.some(i => i.severity === 'error') ? (
                        <XCircle className="w-4 h-4 text-red-400" />
                      ) : selectedDoc.validationIssues.some(i => i.severity === 'warning') ? (
                        <AlertTriangle className="w-4 h-4 text-yellow-400" />
                      ) : (
                        <CheckCircle className="w-4 h-4 text-green-400" />
                      )}
                    </div>
                    <p className="text-2xl font-bold mt-2">
                      {selectedDoc.validationIssues.length === 0 ? 'Valid' : `${selectedDoc.validationIssues.length} Issues`}
                    </p>
                    <p className="text-xs text-zinc-500 mt-1">Click to review</p>
                  </button>
                </div>

                {/* Share Classes Section */}
                <AnimatePresence>
                  {expandedSections.has('classes') && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="bg-zinc-900 rounded-xl border border-zinc-800 overflow-hidden"
                    >
                      <div
                        className="p-4 border-b border-zinc-800 flex items-center justify-between cursor-pointer"
                        onClick={() => toggleSection('classes')}
                      >
                        <h3 className="font-semibold flex items-center gap-2">
                          <Table className="w-4 h-4 text-purple-400" />
                          Share Classes
                        </h3>
                        <ChevronDown className="w-5 h-5 text-zinc-400" />
                      </div>
                      <div className="p-4 grid grid-cols-4 gap-4">
                        {selectedDoc.extractedData?.shareClasses?.map((className: string, i: number) => {
                          const classRows = selectedDoc.extractedData?.rows?.filter((r: ExtractedRow) => r.shareClass === className) || [];
                          const totalShares = classRows.reduce((sum: number, r: ExtractedRow) => sum + r.shares, 0);
                          const totalPercent = classRows.reduce((sum: number, r: ExtractedRow) => sum + r.ownershipPercent, 0);
                          
                          return (
                            <button
                              key={className}
                              onClick={() => setFilterClass(className)}
                              className="p-4 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors text-left"
                            >
                              <div className="flex items-center gap-2 mb-2">
                                <div className={`w-3 h-3 rounded-full ${
                                  className.includes('Preferred') ? 'bg-purple-500' :
                                  className.includes('Option') ? 'bg-yellow-500' :
                                  'bg-blue-500'
                                }`} />
                                <span className="font-medium">{className}</span>
                              </div>
                              <p className="text-xl font-bold">{totalShares.toLocaleString()}</p>
                              <p className="text-sm text-zinc-400">{totalPercent.toFixed(1)}% • {classRows.length} holders</p>
                            </button>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Shareholders Table */}
                <div className="bg-zinc-900 rounded-xl border border-zinc-800 overflow-hidden">
                  <div className="p-4 border-b border-zinc-800">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold flex items-center gap-2">
                        <User className="w-4 h-4 text-green-400" />
                        Extracted Shareholders
                        <span className="text-zinc-500 font-normal">({filteredRows.length})</span>
                      </h3>
                      <div className="flex items-center gap-3">
                        <div className="relative">
                          <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            placeholder="Search holders..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-9 pr-4 py-2 bg-zinc-800 border border-zinc-700 rounded-lg text-sm focus:outline-none focus:border-blue-500"
                          />
                        </div>
                        <select
                          value={filterClass}
                          onChange={(e) => setFilterClass(e.target.value)}
                          className="px-3 py-2 bg-zinc-800 border border-zinc-700 rounded-lg text-sm focus:outline-none focus:border-blue-500"
                        >
                          <option value="all">All Classes</option>
                          {selectedDoc.extractedData?.shareClasses?.map((c: string) => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                        <select
                          value={sortBy}
                          onChange={(e) => setSortBy(e.target.value as any)}
                          className="px-3 py-2 bg-zinc-800 border border-zinc-700 rounded-lg text-sm focus:outline-none focus:border-blue-500"
                        >
                          <option value="shares">Sort by Shares</option>
                          <option value="percent">Sort by %</option>
                          <option value="name">Sort by Name</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-zinc-800/50">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-medium text-zinc-400 uppercase tracking-wider">Holder</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-zinc-400 uppercase tracking-wider">Type</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-zinc-400 uppercase tracking-wider">Share Class</th>
                          <th className="px-4 py-3 text-right text-xs font-medium text-zinc-400 uppercase tracking-wider">Shares</th>
                          <th className="px-4 py-3 text-right text-xs font-medium text-zinc-400 uppercase tracking-wider">Ownership</th>
                          <th className="px-4 py-3 text-center text-xs font-medium text-zinc-400 uppercase tracking-wider">Confidence</th>
                          <th className="px-4 py-3 text-center text-xs font-medium text-zinc-400 uppercase tracking-wider">Status</th>
                          <th className="px-4 py-3 text-right text-xs font-medium text-zinc-400 uppercase tracking-wider">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800">
                        {filteredRows.map((row: ExtractedRow) => (
                          <tr
                            key={row.id}
                            onClick={() => handleRowClick(row)}
                            className="hover:bg-zinc-800/50 cursor-pointer transition-colors"
                          >
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-3">
                                {getHolderTypeIcon(row.holderType)}
                                <div>
                                  <p className="font-medium">{row.holderName}</p>
                                  {row.email && (
                                    <p className="text-xs text-zinc-500">{row.email}</p>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <span className="text-sm text-zinc-400 capitalize">
                                {row.holderType.replace('_', ' ')}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <span className={`px-2 py-1 rounded-full text-xs ${
                                row.shareClass.includes('Preferred') ? 'bg-purple-500/20 text-purple-400' :
                                row.shareClass.includes('Option') ? 'bg-yellow-500/20 text-yellow-400' :
                                'bg-blue-500/20 text-blue-400'
                              }`}>
                                {row.shareClass}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right font-mono">
                              {row.shares.toLocaleString()}
                            </td>
                            <td className="px-4 py-3 text-right font-mono">
                              {row.ownershipPercent.toFixed(2)}%
                            </td>
                            <td className="px-4 py-3 text-center">
                              <span className={`px-2 py-1 rounded-full text-xs ${getConfidenceBadge(row.confidence)}`}>
                                {row.confidence}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-center">
                              {row.issues.length > 0 ? (
                                <span className="flex items-center justify-center gap-1 text-yellow-400">
                                  <AlertTriangle className="w-4 h-4" />
                                  <span className="text-xs">{row.issues.length}</span>
                                </span>
                              ) : (
                                <CheckCircle className="w-4 h-4 text-green-400 mx-auto" />
                              )}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <button
                                onClick={(e) => { e.stopPropagation(); handleRowClick(row); }}
                                className="p-1 rounded hover:bg-zinc-700 transition-colors"
                              >
                                <ChevronRight className="w-4 h-4 text-zinc-400" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <button className="flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors text-black">
                      <Download className="w-4 h-4" />
                      Export CSV
                    </button>
                    <button className="flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors">
                      <Copy className="w-4 h-4" />
                      Copy to Clipboard
                    </button>
                  </div>
                  <div className="flex items-center gap-3">
                    <button className="flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors">
                      <Edit className="w-4 h-4" />
                      Edit Data
                    </button>
                    <button className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 transition-colors">
                      <ArrowRight className="w-4 h-4" />
                      Create Cap Table
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-zinc-900 rounded-xl border border-zinc-800 p-12 text-center">
                <FileText className="w-16 h-16 text-zinc-600 mx-auto mb-4" />
                <h3 className="text-xl font-semibold mb-2">No Document Selected</h3>
                <p className="text-zinc-400 mb-6">Upload a document or select one from the list to view extracted data</p>
                <button
                  onClick={() => setShowUploadModal(true)}
                  className="px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-500 transition-colors"
                >
                  Upload Document
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Row Detail Modal */}
      <AnimatePresence>
        {showRowDetail && selectedRow && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowRowDetail(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-zinc-900 rounded-2xl border border-zinc-800 w-full max-w-2xl max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6 border-b border-zinc-800 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-xl bg-blue-500/20">
                    {getHolderTypeIcon(selectedRow.holderType)}
                  </div>
                  <div>
                    <h2 className="text-xl font-bold">{selectedRow.holderName}</h2>
                    <p className="text-zinc-400 capitalize">{selectedRow.holderType.replace('_', ' ')}</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowRowDetail(false)}
                  className="p-2 rounded-lg hover:bg-zinc-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-6">
                {/* Holdings Summary */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 rounded-lg bg-zinc-800">
                    <p className="text-sm text-zinc-400 mb-1">Total Shares</p>
                    <p className="text-2xl font-bold">{selectedRow.shares.toLocaleString()}</p>
                  </div>
                  <div className="p-4 rounded-lg bg-zinc-800">
                    <p className="text-sm text-zinc-400 mb-1">Ownership</p>
                    <p className="text-2xl font-bold">{selectedRow.ownershipPercent.toFixed(2)}%</p>
                  </div>
                </div>

                {/* Details */}
                <div className="space-y-4">
                  <h3 className="font-semibold">Details</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex items-center gap-3 p-3 rounded-lg bg-zinc-800/50">
                      <Table className="w-5 h-5 text-purple-400" />
                      <div>
                        <p className="text-xs text-zinc-500">Share Class</p>
                        <p className="font-medium">{selectedRow.shareClass}</p>
                      </div>
                    </div>
                    {selectedRow.email && (
                      <div className="flex items-center gap-3 p-3 rounded-lg bg-zinc-800/50">
                        <Mail className="w-5 h-5 text-blue-400" />
                        <div>
                          <p className="text-xs text-zinc-500">Email</p>
                          <p className="font-medium">{selectedRow.email}</p>
                        </div>
                      </div>
                    )}
                    {selectedRow.vestedShares !== undefined && (
                      <div className="flex items-center gap-3 p-3 rounded-lg bg-zinc-800/50">
                        <CheckCircle className="w-5 h-5 text-green-400" />
                        <div>
                          <p className="text-xs text-zinc-500">Vested Shares</p>
                          <p className="font-medium">{selectedRow.vestedShares.toLocaleString()}</p>
                        </div>
                      </div>
                    )}
                    {selectedRow.unvestedShares !== undefined && (
                      <div className="flex items-center gap-3 p-3 rounded-lg bg-zinc-800/50">
                        <Clock className="w-5 h-5 text-yellow-400" />
                        <div>
                          <p className="text-xs text-zinc-500">Unvested Shares</p>
                          <p className="font-medium">{selectedRow.unvestedShares.toLocaleString()}</p>
                        </div>
                      </div>
                    )}
                    {selectedRow.exercisePrice !== undefined && (
                      <div className="flex items-center gap-3 p-3 rounded-lg bg-zinc-800/50">
                        <DollarSign className="w-5 h-5 text-green-400" />
                        <div>
                          <p className="text-xs text-zinc-500">Exercise Price</p>
                          <p className="font-medium">${selectedRow.exercisePrice.toFixed(2)}</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Validation Issues */}
                {selectedRow.issues.length > 0 && (
                  <div className="space-y-4">
                    <h3 className="font-semibold flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-yellow-400" />
                      Validation Issues
                    </h3>
                    <div className="space-y-2">
                      {selectedRow.issues.map((issue) => (
                        <div
                          key={issue.id}
                          className={`p-3 rounded-lg border ${
                            issue.severity === 'error' ? 'bg-red-500/10 border-red-500/30' :
                            issue.severity === 'warning' ? 'bg-yellow-500/10 border-yellow-500/30' :
                            'bg-blue-500/10 border-blue-500/30'
                          }`}
                        >
                          <p className="font-medium">{issue.message}</p>
                          {issue.suggestion && (
                            <p className="text-sm text-zinc-400 mt-1">{issue.suggestion}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Data Lineage */}
                <div className="space-y-4">
                  <h3 className="font-semibold flex items-center gap-2">
                    <Info className="w-4 h-4 text-blue-400" />
                    Data Lineage
                  </h3>
                  <div className="p-4 rounded-lg bg-zinc-800/50 text-sm">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-zinc-400">Source Document</span>
                      <span>{selectedDoc?.fileName}</span>
                    </div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-zinc-400">Extraction Confidence</span>
                      <span className={`px-2 py-0.5 rounded-full text-xs ${getConfidenceBadge(selectedRow.confidence)}`}>
                        {selectedRow.confidence}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-zinc-400">Last Verified</span>
                      <span>Not verified</span>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-3 pt-4 border-t border-zinc-800">
                  <button className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors">
                    <Edit className="w-4 h-4" />
                    Edit
                  </button>
                  <button className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors">
                    <Mail className="w-4 h-4" />
                    Send Portal Invite
                  </button>
                  <button className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 transition-colors">
                    <Check className="w-4 h-4" />
                    Verify
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Validation Panel */}
      <AnimatePresence>
        {showValidationPanel && (
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25 }}
            className="fixed right-0 top-0 bottom-0 w-96 bg-zinc-900 border-l border-zinc-800 z-50 overflow-y-auto"
          >
            <div className="p-4 border-b border-zinc-800 flex items-center justify-between sticky top-0 bg-zinc-900">
              <h3 className="font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-yellow-400" />
                Validation Issues
              </h3>
              <button
                onClick={() => setShowValidationPanel(false)}
                className="p-2 rounded-lg hover:bg-zinc-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 space-y-4">
              {selectedDoc?.validationIssues.map((issue) => (
                <button
                  key={issue.id}
                  className={`w-full p-4 rounded-lg border text-left transition-colors hover:bg-zinc-800/50 ${
                    issue.severity === 'error' ? 'bg-red-500/10 border-red-500/30' :
                    issue.severity === 'warning' ? 'bg-yellow-500/10 border-yellow-500/30' :
                    'bg-blue-500/10 border-blue-500/30'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {issue.severity === 'error' ? (
                      <XCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
                    ) : issue.severity === 'warning' ? (
                      <AlertTriangle className="w-5 h-5 text-yellow-400 flex-shrink-0" />
                    ) : (
                      <Info className="w-5 h-5 text-blue-400 flex-shrink-0" />
                    )}
                    <div>
                      <p className="font-medium">{issue.message}</p>
                      {issue.suggestion && (
                        <p className="text-sm text-zinc-400 mt-1">{issue.suggestion}</p>
                      )}
                      <div className="flex items-center gap-2 mt-3">
                        {issue.autoFixable && (
                          <span className="px-2 py-1 rounded bg-green-500/20 text-green-400 text-xs">
                            Auto-fixable
                          </span>
                        )}
                        <span className="px-2 py-1 rounded bg-zinc-700 text-zinc-400 text-xs">
                          {issue.field}
                        </span>
                      </div>
                    </div>
                  </div>
                </button>
              ))}
              {selectedDoc?.validationIssues.length === 0 && (
                <div className="text-center py-8">
                  <CheckCircle className="w-12 h-12 text-green-400 mx-auto mb-3" />
                  <p className="font-medium">All Validations Passed</p>
                  <p className="text-sm text-zinc-400 mt-1">No issues found in this document</p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Upload Modal */}
      <AnimatePresence>
        {showUploadModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowUploadModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-zinc-900 rounded-2xl border border-zinc-800 w-full max-w-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6 border-b border-zinc-800 flex items-center justify-between">
                <h2 className="text-xl font-bold">Upload Document</h2>
                <button
                  onClick={() => setShowUploadModal(false)}
                  className="p-2 rounded-lg hover:bg-zinc-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6">
                <div
                  className="border-2 border-dashed border-zinc-700 rounded-xl p-12 text-center hover:border-blue-500 transition-colors cursor-pointer"
                  onClick={() => document.getElementById('file-input')?.click()}
                >
                  <Upload className="w-12 h-12 text-zinc-500 mx-auto mb-4" />
                  <p className="text-lg font-medium mb-2">Drop files here or click to upload</p>
                  <p className="text-zinc-400">Supports Excel (.xlsx), PDF, CSV</p>
                  <input id="file-input" type="file" className="hidden" accept=".xlsx,.xls,.pdf,.csv" />
                </div>
                <div className="mt-6 space-y-3">
                  <p className="text-sm text-zinc-400">Supported document types:</p>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { icon: FileSpreadsheet, label: 'Cap Tables', desc: 'Excel, CSV' },
                      { icon: FileText, label: 'SPAs', desc: 'PDF, Word' },
                      { icon: File, label: 'Wire Instructions', desc: 'PDF' },
                      { icon: FileText, label: 'Tax Forms', desc: 'PDF, Image' },
                    ].map((type, i) => (
                      <div key={i} className="flex items-center gap-3 p-3 rounded-lg bg-zinc-800/50">
                        <type.icon className="w-5 h-5 text-blue-400" />
                        <div>
                          <p className="text-sm font-medium">{type.label}</p>
                          <p className="text-xs text-zinc-500">{type.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
