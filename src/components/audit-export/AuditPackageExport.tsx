/**
 * Audit Package Export Component
 * One-click export of closing package - what law firms charge $500/hour for
 */

import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileText,
  Download,
  CheckCircle2,
  Loader2,
  Shield,
  Clock,
  Users,
  AlertTriangle,
  FileJson,
  FileCode,
  Printer,
  Eye,
  Settings,
  ChevronDown,
  ChevronUp,
  Hash,
  Calendar,
  Building,
} from 'lucide-react';
import {
  generateAuditPackage,
  generatePackageHTML,
  generatePackageJSON,
  AuditPackageConfig,
  StakeholderSummary,
  DiscrepancyLogEntry,
  TimelineEvent,
  DocumentManifestEntry,
  WireInstructionSummary,
  AuditPackage,
} from '@/lib/audit-export/auditPackageGenerator';

// Props
interface AuditPackageExportProps {
  dealName?: string;
  dealId?: string;
  closingDate?: Date;
  stakeholders?: StakeholderSummary[];
  discrepancies?: DiscrepancyLogEntry[];
  timeline?: TimelineEvent[];
  documents?: DocumentManifestEntry[];
  wireInstructions?: WireInstructionSummary[];
  onExport?: (pkg: AuditPackage, format: 'html' | 'json') => void;
}

// Sample data for demo
const SAMPLE_STAKEHOLDERS: StakeholderSummary[] = [
  { id: 's1', name: 'Sarah Chen', type: 'individual', ownershipPercentage: 28.5, paymentAmount: 35625000, kycStatus: 'verified', wireStatus: 'verified', bankName: 'Chase Bank', lastFourAccount: '4567' },
  { id: 's2', name: 'Michael Rodriguez', type: 'individual', ownershipPercentage: 15.2, paymentAmount: 19000000, kycStatus: 'verified', wireStatus: 'verified', bankName: 'Bank of America', lastFourAccount: '8901' },
  { id: 's3', name: 'Apex Capital Partners', type: 'entity', ownershipPercentage: 22.0, paymentAmount: 27500000, kycStatus: 'verified', wireStatus: 'pending', bankName: 'JPMorgan', lastFourAccount: '2345' },
  { id: 's4', name: 'Innovation Ventures LLC', type: 'entity', ownershipPercentage: 18.5, paymentAmount: 23125000, kycStatus: 'pending', wireStatus: 'not_submitted' },
  { id: 's5', name: 'James Wilson', type: 'individual', ownershipPercentage: 8.3, paymentAmount: 10375000, kycStatus: 'verified', wireStatus: 'verified', bankName: 'Wells Fargo', lastFourAccount: '6789' },
];

const SAMPLE_DISCREPANCIES: DiscrepancyLogEntry[] = [
  { id: 'd1', title: 'Bank Account Mismatch', category: 'bank_inconsistency', severity: 'critical', detectedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), resolvedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), resolvedBy: 'Deal Team', resolution: 'Verified with stakeholder via phone', entities: ['Sarah Chen'] },
  { id: 'd2', title: 'Name Variation', category: 'name_mismatch', severity: 'high', detectedAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000), resolvedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), resolvedBy: 'Deal Team', resolution: 'Confirmed legal name from ID', entities: ['Michael Rodriguez'] },
  { id: 'd3', title: 'Missing Tax ID', category: 'missing_data', severity: 'medium', detectedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), entities: ['Innovation Ventures LLC'] },
];

const SAMPLE_TIMELINE: TimelineEvent[] = [
  { id: 't1', timestamp: new Date(Date.now() - 1 * 60 * 60 * 1000), type: 'verification', description: 'Wire instructions verified', actor: 'Deal Team', details: 'James Wilson' },
  { id: 't2', timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000), type: 'resolution', description: 'Discrepancy resolved', actor: 'Deal Team', details: 'Name variation - Michael Rodriguez' },
  { id: 't3', timestamp: new Date(Date.now() - 8 * 60 * 60 * 1000), type: 'document_upload', description: 'Document uploaded', actor: 'Sarah Chen', details: 'Wire Instructions.pdf' },
  { id: 't4', timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000), type: 'discrepancy', description: 'Discrepancy detected', actor: 'PIVT', details: 'Bank account mismatch' },
  { id: 't5', timestamp: new Date(Date.now() - 48 * 60 * 60 * 1000), type: 'document_upload', description: 'Cap table uploaded', actor: 'Deal Team', details: 'Cap Table - Series B.xlsx' },
];

const SAMPLE_DOCUMENTS: DocumentManifestEntry[] = [
  { id: 'doc1', name: 'Cap Table - Series B.xlsx', type: 'Cap Table', uploadedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), uploadedBy: 'Deal Team', hash: '', size: 245000, status: 'processed' },
  { id: 'doc2', name: 'Waterfall Model v3.xlsx', type: 'Waterfall', uploadedAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000), uploadedBy: 'Deal Team', hash: '', size: 189000, status: 'processed' },
  { id: 'doc3', name: 'Wire Instructions - Sarah Chen.pdf', type: 'Wire Instructions', uploadedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), uploadedBy: 'Sarah Chen', hash: '', size: 125000, status: 'processed' },
  { id: 'doc4', name: 'SPA - Final.pdf', type: 'SPA', uploadedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000), uploadedBy: 'Legal', hash: '', size: 2450000, status: 'processed' },
];

const SAMPLE_WIRE_INSTRUCTIONS: WireInstructionSummary[] = [
  { stakeholderId: 's1', stakeholderName: 'Sarah Chen', bankName: 'Chase Bank', routingNumber: '021000021', accountLastFour: '4567', accountType: 'Checking', amount: 35625000, verifiedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), verifiedBy: 'Deal Team' },
  { stakeholderId: 's2', stakeholderName: 'Michael Rodriguez', bankName: 'Bank of America', routingNumber: '026009593', accountLastFour: '8901', accountType: 'Checking', amount: 19000000, verifiedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), verifiedBy: 'Deal Team' },
  { stakeholderId: 's5', stakeholderName: 'James Wilson', bankName: 'Wells Fargo', routingNumber: '121000248', accountLastFour: '6789', accountType: 'Checking', amount: 10375000, verifiedAt: new Date(Date.now() - 1 * 60 * 60 * 1000), verifiedBy: 'Deal Team' },
];

export const AuditPackageExport: React.FC<AuditPackageExportProps> = ({
  dealName = 'TechCorp Acquisition',
  dealId = 'deal-001',
  closingDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  stakeholders = SAMPLE_STAKEHOLDERS,
  discrepancies = SAMPLE_DISCREPANCIES,
  timeline = SAMPLE_TIMELINE,
  documents = SAMPLE_DOCUMENTS,
  wireInstructions = SAMPLE_WIRE_INSTRUCTIONS,
  onExport,
}) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedPackage, setGeneratedPackage] = useState<AuditPackage | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  
  // Configuration state
  const [config, setConfig] = useState<Partial<AuditPackageConfig>>({
    includeWireInstructions: true,
    includeDiscrepancyLog: true,
    includeVerificationSummary: true,
    includeTimeline: true,
    includeDocumentManifest: true,
  });
  
  // Calculate stats
  const stats = useMemo(() => ({
    totalValue: stakeholders.reduce((sum, s) => sum + s.paymentAmount, 0),
    verifiedKYC: stakeholders.filter(s => s.kycStatus === 'verified').length,
    verifiedWire: stakeholders.filter(s => s.wireStatus === 'verified').length,
    resolvedDiscrepancies: discrepancies.filter(d => d.resolvedAt).length,
  }), [stakeholders, discrepancies]);
  
  // Generate package
  const handleGenerate = async () => {
    setIsGenerating(true);
    
    // Simulate generation time
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    const fullConfig: AuditPackageConfig = {
      dealName,
      dealId,
      closingDate,
      preparedBy: 'PIVT Platform',
      preparedAt: new Date(),
      ...config,
    } as AuditPackageConfig;
    
    const pkg = generateAuditPackage(
      fullConfig,
      stakeholders,
      discrepancies,
      timeline,
      documents,
      wireInstructions
    );
    
    setGeneratedPackage(pkg);
    setIsGenerating(false);
  };
  
  // Download HTML
  const handleDownloadHTML = () => {
    if (!generatedPackage) return;
    
    const html = generatePackageHTML(generatedPackage);
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${dealName.replace(/\s+/g, '_')}_Closing_Package.html`;
    a.click();
    URL.revokeObjectURL(url);
    
    onExport?.(generatedPackage, 'html');
  };
  
  // Download JSON
  const handleDownloadJSON = () => {
    if (!generatedPackage) return;
    
    const json = generatePackageJSON(generatedPackage);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${dealName.replace(/\s+/g, '_')}_Closing_Package.json`;
    a.click();
    URL.revokeObjectURL(url);
    
    onExport?.(generatedPackage, 'json');
  };
  
  // Print
  const handlePrint = () => {
    if (!generatedPackage) return;
    
    const html = generatePackageHTML(generatedPackage);
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(html);
      printWindow.document.close();
      printWindow.print();
    }
  };
  
  return (
    <div className="bg-zinc-900 rounded-2xl border border-zinc-800 overflow-hidden">
      {/* Header */}
      <div className="p-6 border-b border-zinc-800">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-4">
            <div className="p-3 rounded-xl bg-blue-500/20">
              <FileText className="w-6 h-6 text-blue-400" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-zinc-100">Generate Closing Package</h2>
              <p className="text-sm text-zinc-400 mt-1">
                One-click export of verification summary, wire instructions, and audit trail
              </p>
            </div>
          </div>
          
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="p-2 rounded-lg hover:bg-zinc-800 text-zinc-400 transition-colors"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </div>
      
      {/* Settings panel */}
      <AnimatePresence>
        {showSettings && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="border-b border-zinc-800 overflow-hidden"
          >
            <div className="p-4 bg-zinc-950">
              <h3 className="text-sm font-medium text-zinc-300 mb-3">Include Sections</h3>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { key: 'includeVerificationSummary', label: 'Verification Summary' },
                  { key: 'includeWireInstructions', label: 'Wire Instructions' },
                  { key: 'includeDiscrepancyLog', label: 'Discrepancy Log' },
                  { key: 'includeTimeline', label: 'Activity Timeline' },
                  { key: 'includeDocumentManifest', label: 'Document Manifest' },
                ].map(({ key, label }) => (
                  <label key={key} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config[key as keyof typeof config] as boolean}
                      onChange={(e) => setConfig({ ...config, [key]: e.target.checked })}
                      className="w-4 h-4 rounded border-zinc-600 bg-zinc-800 text-blue-500 focus:ring-blue-500"
                    />
                    <span className="text-sm text-zinc-400">{label}</span>
                  </label>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* Stats */}
      <div className="p-6 grid grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800">
          <div className="flex items-center gap-2 text-zinc-500 text-sm mb-2">
            <Building className="w-4 h-4" />
            Total Value
          </div>
          <div className="text-2xl font-bold text-zinc-100">
            ${(stats.totalValue / 1000000).toFixed(1)}M
          </div>
        </div>
        
        <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800">
          <div className="flex items-center gap-2 text-zinc-500 text-sm mb-2">
            <Users className="w-4 h-4" />
            KYC Verified
          </div>
          <div className="text-2xl font-bold text-zinc-100">
            {stats.verifiedKYC}/{stakeholders.length}
          </div>
        </div>
        
        <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800">
          <div className="flex items-center gap-2 text-zinc-500 text-sm mb-2">
            <Shield className="w-4 h-4" />
            Wire Verified
          </div>
          <div className="text-2xl font-bold text-zinc-100">
            {stats.verifiedWire}/{stakeholders.length}
          </div>
        </div>
        
        <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800">
          <div className="flex items-center gap-2 text-zinc-500 text-sm mb-2">
            <AlertTriangle className="w-4 h-4" />
            Discrepancies
          </div>
          <div className="text-2xl font-bold text-zinc-100">
            {stats.resolvedDiscrepancies}/{discrepancies.length}
          </div>
        </div>
      </div>
      
      {/* Generate button */}
      {!generatedPackage ? (
        <div className="p-6 border-t border-zinc-800">
          <button
            onClick={handleGenerate}
            disabled={isGenerating}
            className="w-full py-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Generating Package...
              </>
            ) : (
              <>
                <FileText className="w-5 h-5" />
                Generate Closing Package
              </>
            )}
          </button>
          <p className="text-xs text-zinc-500 text-center mt-3">
            Includes cryptographic hash for tamper evidence
          </p>
        </div>
      ) : (
        <div className="p-6 border-t border-zinc-800 space-y-4">
          {/* Success message */}
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-medium text-emerald-300">Package Generated Successfully</h3>
              <p className="text-sm text-emerald-400/80 mt-1">
                {generatedPackage.pageCount} pages • {generatedPackage.sections.length} sections • Generated at {generatedPackage.generatedAt.toLocaleTimeString()}
              </p>
            </div>
          </div>
          
          {/* Hash */}
          <div className="p-3 rounded-lg bg-zinc-950 border border-zinc-800 flex items-center gap-3">
            <Hash className="w-4 h-4 text-zinc-500" />
            <div className="flex-1">
              <div className="text-xs text-zinc-500">Document Hash</div>
              <div className="text-sm font-mono text-zinc-400">{generatedPackage.hash}</div>
            </div>
          </div>
          
          {/* Export buttons */}
          <div className="grid grid-cols-4 gap-3">
            <button
              onClick={handleDownloadHTML}
              className="flex flex-col items-center gap-2 p-4 rounded-xl bg-zinc-800 hover:bg-zinc-700 transition-colors"
            >
              <FileCode className="w-6 h-6 text-blue-400" />
              <span className="text-sm text-zinc-300">HTML</span>
            </button>
            
            <button
              onClick={handleDownloadJSON}
              className="flex flex-col items-center gap-2 p-4 rounded-xl bg-zinc-800 hover:bg-zinc-700 transition-colors"
            >
              <FileJson className="w-6 h-6 text-amber-400" />
              <span className="text-sm text-zinc-300">JSON</span>
            </button>
            
            <button
              onClick={handlePrint}
              className="flex flex-col items-center gap-2 p-4 rounded-xl bg-zinc-800 hover:bg-zinc-700 transition-colors"
            >
              <Printer className="w-6 h-6 text-emerald-400" />
              <span className="text-sm text-zinc-300">Print</span>
            </button>
            
            <button
              onClick={() => setShowPreview(true)}
              className="flex flex-col items-center gap-2 p-4 rounded-xl bg-zinc-800 hover:bg-zinc-700 transition-colors"
            >
              <Eye className="w-6 h-6 text-purple-400" />
              <span className="text-sm text-zinc-300">Preview</span>
            </button>
          </div>
          
          {/* Regenerate */}
          <button
            onClick={() => setGeneratedPackage(null)}
            className="w-full py-2 text-sm text-zinc-500 hover:text-zinc-300 transition-colors"
          >
            Generate New Package
          </button>
        </div>
      )}
      
      {/* Preview modal */}
      <AnimatePresence>
        {showPreview && generatedPackage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-8"
            onClick={() => setShowPreview(false)}
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="bg-white rounded-xl overflow-hidden max-w-4xl w-full max-h-[90vh] overflow-y-auto"
              onClick={e => e.stopPropagation()}
            >
              <div 
                dangerouslySetInnerHTML={{ __html: generatePackageHTML(generatedPackage) }}
                className="[&_.page]:min-h-0 [&_.page]:page-break-after-auto"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AuditPackageExport;
