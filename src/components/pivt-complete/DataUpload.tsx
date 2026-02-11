/**
 * PIVT Data Upload Component
 * 
 * Allows users to upload deal data (CSV, JSON, Excel) that flows through
 * all PIVT components. Supports drag-and-drop and file selection.
 */

import React, { useState, useCallback, useRef } from 'react';
import { Upload, FileText, Check, AlertCircle, X, Download, RefreshCw } from 'lucide-react';
import { usePIVTStore, Deal, Stakeholder, Document, Payment, PendingApproval } from '@/stores/pivtStore';

interface ParsedData {
  deals?: Deal[];
  stakeholders?: Stakeholder[];
  documents?: Document[];
  payments?: Payment[];
}

interface UploadState {
  status: 'idle' | 'parsing' | 'preview' | 'importing' | 'success' | 'error';
  fileName?: string;
  fileSize?: number;
  parsedData?: ParsedData;
  error?: string;
  importedCounts?: {
    deals: number;
    stakeholders: number;
    documents: number;
    payments: number;
  };
}

// Sample data template
const sampleDealData = {
  deals: [
    {
      id: "deal-sample",
      name: "Sample Acquisition",
      codeName: "SAMPLE",
      consideration: 50000000,
      status: "closing",
      closingDate: "2025-02-15",
      stakeholderCount: 4,
      documentCount: 12
    }
  ],
  stakeholders: [
    {
      id: "stakeholder-1",
      name: "Buyer Corp",
      type: "buyer",
      amount: 25000000,
      status: "verified",
      email: "legal@buyer.com",
      kycComplete: true,
      bankConnected: true
    },
    {
      id: "stakeholder-2",
      name: "Seller LLC",
      type: "seller",
      amount: 25000000,
      status: "pending",
      email: "finance@seller.com",
      kycComplete: false,
      bankConnected: true,
      missing: ["W-9", "OFAC"]
    }
  ],
  documents: [
    {
      id: "doc-1",
      name: "Purchase Agreement",
      type: "agreement",
      status: "verified",
      uploadedAt: "2025-01-15"
    }
  ],
  payments: [
    {
      id: "pay-1",
      recipientId: "stakeholder-1",
      recipientName: "Buyer Corp",
      amount: 25000000,
      status: "pending",
      tier: 1
    }
  ]
};

export const DataUpload: React.FC<{ onClose?: () => void }> = ({ onClose }) => {
  const [state, setState] = useState<UploadState>({ status: 'idle' });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  
  const { 
    setDeals, 
    setStakeholders, 
    setDocuments, 
    setPayments,
    setPendingApprovals,
    addActivity 
  } = usePIVTStore();

  // Parse JSON data
  const parseJSON = useCallback((content: string): ParsedData => {
    const data = JSON.parse(content);
    return {
      deals: data.deals || [],
      stakeholders: data.stakeholders || [],
      documents: data.documents || [],
      payments: data.payments || [],
    };
  }, []);

  // Parse CSV data (simplified - assumes stakeholder format)
  const parseCSV = useCallback((content: string): ParsedData => {
    const lines = content.trim().split('\n');
    if (lines.length < 2) throw new Error('CSV must have header and at least one data row');
    
    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    const stakeholders: Stakeholder[] = [];
    
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim());
      const row: Record<string, string> = {};
      headers.forEach((h, idx) => { row[h] = values[idx] || ''; });
      
      // Map CSV columns to stakeholder
      stakeholders.push({
        id: row.id || `stakeholder-${i}`,
        name: row.name || row.company || `Stakeholder ${i}`,
        type: (row.type || row.role || 'shareholder') as Stakeholder['type'],
        amount: parseFloat(row.amount || row.value || '0'),
        status: (row.status || 'pending') as Stakeholder['status'],
        email: row.email || '',
        kycComplete: row.kyc === 'true' || row.kyccomplete === 'true',
        bankConnected: row.bank === 'true' || row.bankconnected === 'true',
        missing: row.missing ? row.missing.split(';') : undefined,
      });
    }
    
    return { stakeholders };
  }, []);

  // Handle file selection
  const handleFile = useCallback(async (file: File) => {
    setState({ status: 'parsing', fileName: file.name, fileSize: file.size });
    
    try {
      const content = await file.text();
      let parsedData: ParsedData;
      
      if (file.name.endsWith('.json')) {
        parsedData = parseJSON(content);
      } else if (file.name.endsWith('.csv')) {
        parsedData = parseCSV(content);
      } else {
        throw new Error('Unsupported file format. Please use JSON or CSV.');
      }
      
      setState({ 
        status: 'preview', 
        fileName: file.name, 
        fileSize: file.size,
        parsedData 
      });
    } catch (error) {
      setState({ 
        status: 'error', 
        fileName: file.name,
        error: error instanceof Error ? error.message : 'Failed to parse file' 
      });
    }
  }, [parseJSON, parseCSV]);

  // Handle drag and drop
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  // Import data into store
  const handleImport = useCallback(() => {
    if (!state.parsedData) return;
    
    setState(prev => ({ ...prev, status: 'importing' }));
    
    const { deals, stakeholders, documents, payments } = state.parsedData;
    const counts = { deals: 0, stakeholders: 0, documents: 0, payments: 0 };
    
    // Import deals
    if (deals && deals.length > 0) {
      setDeals(deals);
      counts.deals = deals.length;
    }
    
    // Import stakeholders
    if (stakeholders && stakeholders.length > 0) {
      setStakeholders(stakeholders);
      counts.stakeholders = stakeholders.length;
    }
    
    // Import documents
    if (documents && documents.length > 0) {
      setDocuments(documents);
      counts.documents = documents.length;
    }
    
    // Import payments
    if (payments && payments.length > 0) {
      setPayments(payments);
      counts.payments = payments.length;
      
      // Create pending approvals for pending payments
      const pendingApprovals: PendingApproval[] = payments
        .filter(p => p.status === 'pending')
        .map(p => ({
          id: `approval-${p.id}`,
          type: 'payment' as const,
          entityId: p.id,
          entityName: `${p.recipientName} - $${(p.amount / 1000000).toFixed(1)}M`,
          amount: p.amount,
          requestedAt: new Date().toISOString(),
          requestedBy: 'Data Import',
        }));
      
      if (pendingApprovals.length > 0) {
        setPendingApprovals(pendingApprovals);
      }
    }
    
    // Add activity
    addActivity({
      icon: '📥',
      message: `Imported: ${counts.deals} deals, ${counts.stakeholders} stakeholders, ${counts.documents} docs, ${counts.payments} payments`,
      status: 'complete',
    });
    
    setState(prev => ({ 
      ...prev, 
      status: 'success',
      importedCounts: counts 
    }));
  }, [state.parsedData, setDeals, setStakeholders, setDocuments, setPayments, setPendingApprovals, addActivity]);

  // Download sample template
  const downloadTemplate = useCallback(() => {
    const blob = new Blob([JSON.stringify(sampleDealData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pivt-deal-template.json';
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  // Reset state
  const reset = useCallback(() => {
    setState({ status: 'idle' });
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, []);

  return (
    <div className="bg-white rounded-2xl border border-black/10 p-6 max-w-2xl w-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-semibold text-black">Import Deal Data</h2>
          <p className="text-sm text-black/60 mt-1">
            Upload JSON or CSV files to populate the platform
          </p>
        </div>
        {onClose && (
          <button 
            onClick={onClose}
            className="p-2 hover:bg-black/5 rounded-lg transition-colors"
          >
            <X size={20} className="text-black/60" />
          </button>
        )}
      </div>

      {/* Upload Area */}
      {state.status === 'idle' && (
        <>
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onClick={() => fileInputRef.current?.click()}
            className={`
              border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all
              ${isDragging 
                ? 'border-blue-500 bg-blue-50' 
                : 'border-black/20 hover:border-black/40 hover:bg-black/[0.02]'
              }
            `}
          >
            <Upload size={40} className={`mx-auto mb-4 ${isDragging ? 'text-blue-500' : 'text-black/40'}`} />
            <p className="text-black font-medium mb-1">
              Drop files here or click to browse
            </p>
            <p className="text-sm text-black/60">
              Supports JSON and CSV formats
            </p>
          </div>
          
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.csv"
            onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
            className="hidden"
          />
          
          {/* Template Download */}
          <div className="mt-4 flex items-center justify-between p-4 bg-black/[0.02] rounded-xl">
            <div className="flex items-center gap-3">
              <FileText size={20} className="text-black/60" />
              <div>
                <p className="text-sm font-medium text-black">Need a template?</p>
                <p className="text-xs text-black/60">Download our sample JSON format</p>
              </div>
            </div>
            <button
              onClick={downloadTemplate}
              className="flex items-center gap-2 px-4 py-2 bg-black text-white rounded-lg text-sm font-medium hover:bg-black/80 transition-colors"
            >
              <Download size={16} />
              Download
            </button>
          </div>
        </>
      )}

      {/* Parsing State */}
      {state.status === 'parsing' && (
        <div className="text-center py-12">
          <RefreshCw size={40} className="mx-auto mb-4 text-blue-500 animate-spin" />
          <p className="text-black font-medium">Parsing {state.fileName}...</p>
        </div>
      )}

      {/* Preview State */}
      {state.status === 'preview' && state.parsedData && (
        <div>
          <div className="flex items-center gap-3 p-4 bg-blue-50 rounded-xl mb-4">
            <FileText size={24} className="text-blue-500" />
            <div className="flex-1">
              <p className="font-medium text-black">{state.fileName}</p>
              <p className="text-sm text-black/60">
                {(state.fileSize! / 1024).toFixed(1)} KB
              </p>
            </div>
            <button onClick={reset} className="p-2 hover:bg-blue-100 rounded-lg">
              <X size={18} className="text-blue-500" />
            </button>
          </div>
          
          {/* Data Preview */}
          <div className="space-y-3 mb-6">
            <h3 className="text-sm font-semibold text-black/60 uppercase tracking-wide">
              Data Preview
            </h3>
            
            {state.parsedData.deals && state.parsedData.deals.length > 0 && (
              <div className="flex items-center justify-between p-3 bg-black/[0.02] rounded-lg">
                <span className="text-black">Deals</span>
                <span className="font-mono text-black/80">{state.parsedData.deals.length}</span>
              </div>
            )}
            
            {state.parsedData.stakeholders && state.parsedData.stakeholders.length > 0 && (
              <div className="flex items-center justify-between p-3 bg-black/[0.02] rounded-lg">
                <span className="text-black">Stakeholders</span>
                <span className="font-mono text-black/80">{state.parsedData.stakeholders.length}</span>
              </div>
            )}
            
            {state.parsedData.documents && state.parsedData.documents.length > 0 && (
              <div className="flex items-center justify-between p-3 bg-black/[0.02] rounded-lg">
                <span className="text-black">Documents</span>
                <span className="font-mono text-black/80">{state.parsedData.documents.length}</span>
              </div>
            )}
            
            {state.parsedData.payments && state.parsedData.payments.length > 0 && (
              <div className="flex items-center justify-between p-3 bg-black/[0.02] rounded-lg">
                <span className="text-black">Payments</span>
                <span className="font-mono text-black/80">{state.parsedData.payments.length}</span>
              </div>
            )}
          </div>
          
          {/* Actions */}
          <div className="flex gap-3">
            <button
              onClick={reset}
              className="flex-1 px-4 py-3 border border-black/20 rounded-xl text-black font-medium hover:bg-black/5 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleImport}
              className="flex-1 px-4 py-3 bg-black text-white rounded-xl font-medium hover:bg-black/80 transition-colors"
            >
              Import Data
            </button>
          </div>
        </div>
      )}

      {/* Importing State */}
      {state.status === 'importing' && (
        <div className="text-center py-12">
          <RefreshCw size={40} className="mx-auto mb-4 text-blue-500 animate-spin" />
          <p className="text-black font-medium">Importing data...</p>
        </div>
      )}

      {/* Success State */}
      {state.status === 'success' && state.importedCounts && (
        <div className="text-center py-8">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Check size={32} className="text-green-600" />
          </div>
          <h3 className="text-xl font-semibold text-black mb-2">Import Successful!</h3>
          <p className="text-black/60 mb-6">
            Your data has been imported and is now available across all views.
          </p>
          
          <div className="grid grid-cols-4 gap-4 mb-6">
            <div className="p-3 bg-black/[0.02] rounded-lg">
              <div className="text-2xl font-semibold text-black">{state.importedCounts.deals}</div>
              <div className="text-xs text-black/60">Deals</div>
            </div>
            <div className="p-3 bg-black/[0.02] rounded-lg">
              <div className="text-2xl font-semibold text-black">{state.importedCounts.stakeholders}</div>
              <div className="text-xs text-black/60">Stakeholders</div>
            </div>
            <div className="p-3 bg-black/[0.02] rounded-lg">
              <div className="text-2xl font-semibold text-black">{state.importedCounts.documents}</div>
              <div className="text-xs text-black/60">Documents</div>
            </div>
            <div className="p-3 bg-black/[0.02] rounded-lg">
              <div className="text-2xl font-semibold text-black">{state.importedCounts.payments}</div>
              <div className="text-xs text-black/60">Payments</div>
            </div>
          </div>
          
          <button
            onClick={onClose || reset}
            className="px-6 py-3 bg-black text-white rounded-xl font-medium hover:bg-black/80 transition-colors"
          >
            Done
          </button>
        </div>
      )}

      {/* Error State */}
      {state.status === 'error' && (
        <div className="text-center py-8">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle size={32} className="text-red-600" />
          </div>
          <h3 className="text-xl font-semibold text-black mb-2">Import Failed</h3>
          <p className="text-black/60 mb-6">{state.error}</p>
          
          <button
            onClick={reset}
            className="px-6 py-3 bg-black text-white rounded-xl font-medium hover:bg-black/80 transition-colors"
          >
            Try Again
          </button>
        </div>
      )}
    </div>
  );
};

export default DataUpload;
