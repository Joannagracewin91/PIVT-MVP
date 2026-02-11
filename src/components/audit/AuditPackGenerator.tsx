import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Package,
  Download,
  FileText,
  FileSpreadsheet,
  Shield,
  CheckCircle,
  Clock,
  Lock,
  Eye,
  EyeOff,
  Hash,
  Folder,
  File,
  ChevronDown,
  ChevronRight,
  AlertTriangle,
  RefreshCw,
  Zap,
  Calendar,
  User,
  Building,
  DollarSign,
  Scale,
  Users,
  Banknote,
  ClipboardCheck,
  History,
  Link,
} from 'lucide-react';

// Types
interface AuditPackFile {
  name: string;
  description: string;
  format: 'pdf' | 'xlsx' | 'csv' | 'folder';
  size_bytes?: number;
  sha256?: string;
  redacted?: boolean;
  children?: AuditPackFile[];
}

interface AuditPackConfig {
  redaction_level: 'none' | 'wire_masked' | 'full';
  include_documents: boolean;
  include_audit_trail: boolean;
  include_lineage: boolean;
}

// Demo data
const DEMO_AUDIT_PACK_FILES: AuditPackFile[] = [
  {
    name: '00_Manifest.txt',
    description: 'Index of all files with SHA256 hashes',
    format: 'pdf',
    size_bytes: 2048,
    sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
  },
  {
    name: '01_Deal_Summary.pdf',
    description: 'Executive overview of the transaction',
    format: 'pdf',
    size_bytes: 156000,
    sha256: 'a1b2c3d4e5f6789012345678901234567890123456789012345678901234abcd',
  },
  {
    name: '02_Funds_Flow.pdf',
    description: 'Sources and Uses of Funds',
    format: 'pdf',
    size_bytes: 89000,
    sha256: 'b2c3d4e5f6789012345678901234567890123456789012345678901234abcde',
  },
  {
    name: '02_Funds_Flow.xlsx',
    description: 'Sources and Uses (Excel format)',
    format: 'xlsx',
    size_bytes: 45000,
    sha256: 'c3d4e5f6789012345678901234567890123456789012345678901234abcdef',
  },
  {
    name: '03_Waterfall_Calculation.pdf',
    description: 'Detailed waterfall calculation with lineage',
    format: 'pdf',
    size_bytes: 234000,
    sha256: 'd4e5f6789012345678901234567890123456789012345678901234abcdefg',
  },
  {
    name: '03_Payout_Schedule.csv',
    description: 'All stakeholder payouts',
    format: 'csv',
    size_bytes: 12000,
    sha256: 'e5f6789012345678901234567890123456789012345678901234abcdefgh',
  },
  {
    name: '04_Payment_Schedule.pdf',
    description: 'Payment batch details and status',
    format: 'pdf',
    size_bytes: 178000,
    sha256: 'f6789012345678901234567890123456789012345678901234abcdefghi',
  },
  {
    name: '04_Payment_Details.csv',
    description: 'All payment transactions',
    format: 'csv',
    size_bytes: 8000,
    sha256: '789012345678901234567890123456789012345678901234abcdefghij',
  },
  {
    name: '05_Stakeholder_Verification.pdf',
    description: 'KYC, tax form, and wire verification status',
    format: 'pdf',
    size_bytes: 145000,
    sha256: '89012345678901234567890123456789012345678901234abcdefghijk',
    redacted: true,
  },
  {
    name: '06_Closing_Conditions.pdf',
    description: 'Checklist of all closing conditions',
    format: 'pdf',
    size_bytes: 67000,
    sha256: '9012345678901234567890123456789012345678901234abcdefghijkl',
  },
  {
    name: '07_Approval_Log.pdf',
    description: 'All approvals with timestamps and approvers',
    format: 'pdf',
    size_bytes: 34000,
    sha256: '012345678901234567890123456789012345678901234abcdefghijklm',
  },
  {
    name: '08_Wire_Change_History.pdf',
    description: 'All wire instruction changes and alerts',
    format: 'pdf',
    size_bytes: 56000,
    sha256: '12345678901234567890123456789012345678901234abcdefghijklmn',
    redacted: true,
  },
  {
    name: '09_Audit_Trail.csv',
    description: 'Complete audit log of all actions',
    format: 'csv',
    size_bytes: 234000,
    sha256: '2345678901234567890123456789012345678901234abcdefghijklmno',
  },
  {
    name: '10_Documents',
    description: 'Key deal documents',
    format: 'folder',
    children: [
      {
        name: 'SPA_Executed.pdf',
        description: 'Stock Purchase Agreement',
        format: 'pdf',
        size_bytes: 2340000,
        sha256: '345678901234567890123456789012345678901234abcdefghijklmnop',
      },
      {
        name: 'Cap_Table_Final.xlsx',
        description: 'Final capitalization table',
        format: 'xlsx',
        size_bytes: 89000,
        sha256: '45678901234567890123456789012345678901234abcdefghijklmnopq',
      },
      {
        name: 'Funds_Flow_Memo.pdf',
        description: 'Funds flow memorandum',
        format: 'pdf',
        size_bytes: 156000,
        sha256: '5678901234567890123456789012345678901234abcdefghijklmnopqr',
      },
    ],
  },
  {
    name: '11_Data_Lineage.pdf',
    description: 'Calculation proof and data sources',
    format: 'pdf',
    size_bytes: 189000,
    sha256: '678901234567890123456789012345678901234abcdefghijklmnopqrs',
  },
];

const formatBytes = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

// File Icon Component
const FileIcon: React.FC<{ format: string; className?: string }> = ({ format, className = 'w-5 h-5' }) => {
  switch (format) {
    case 'pdf':
      return <FileText className={`${className} text-red-400`} />;
    case 'xlsx':
      return <FileSpreadsheet className={`${className} text-green-400`} />;
    case 'csv':
      return <FileSpreadsheet className={`${className} text-blue-400`} />;
    case 'folder':
      return <Folder className={`${className} text-amber-400`} />;
    default:
      return <File className={`${className} text-slate-400`} />;
  }
};

// File Row Component
const FileRow: React.FC<{
  file: AuditPackFile;
  depth?: number;
}> = ({ file, depth = 0 }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const hasChildren = file.children && file.children.length > 0;

  return (
    <>
      <div
        className={`flex items-center gap-3 p-3 hover:bg-slate-700/30 transition-colors ${
          hasChildren ? 'cursor-pointer' : ''
        }`}
        style={{ paddingLeft: `${depth * 24 + 12}px` }}
        onClick={() => hasChildren && setIsExpanded(!isExpanded)}
      >
        {hasChildren && (
          isExpanded ? (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronRight className="w-4 h-4 text-slate-400" />
          )
        )}
        {!hasChildren && <div className="w-4" />}
        
        <FileIcon format={file.format} />
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-white font-medium">{file.name}</span>
            {file.redacted && (
              <span className="px-1.5 py-0.5 bg-amber-500/20 text-amber-400 rounded text-xs flex items-center gap-1">
                <EyeOff className="w-3 h-3" />
                Redacted
              </span>
            )}
          </div>
          <div className="text-slate-500 text-sm truncate">{file.description}</div>
        </div>

        {file.size_bytes && (
          <div className="text-slate-400 text-sm">{formatBytes(file.size_bytes)}</div>
        )}

        {file.sha256 && (
          <div className="flex items-center gap-1 text-slate-500 text-xs font-mono">
            <Hash className="w-3 h-3" />
            {file.sha256.substring(0, 8)}...
          </div>
        )}
      </div>

      <AnimatePresence>
        {isExpanded && file.children && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
          >
            {file.children.map((child, index) => (
              <FileRow key={index} file={child} depth={depth + 1} />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

// Main Component
export const AuditPackGenerator: React.FC<{ dealId: string }> = ({ dealId }) => {
  const [config, setConfig] = useState<AuditPackConfig>({
    redaction_level: 'wire_masked',
    include_documents: true,
    include_audit_trail: true,
    include_lineage: true,
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedPack, setGeneratedPack] = useState<{
    filename: string;
    size_bytes: number;
    file_count: number;
    generated_at: string;
  } | null>(null);

  const handleGenerate = async () => {
    setIsGenerating(true);
    // Simulate generation
    await new Promise(resolve => setTimeout(resolve, 3000));
    setGeneratedPack({
      filename: 'PIVT_Audit_Pack_TechCorp_Acquisition_20250110_143022.zip',
      size_bytes: 4567890,
      file_count: 15,
      generated_at: new Date().toISOString(),
    });
    setIsGenerating(false);
  };

  const totalSize = DEMO_AUDIT_PACK_FILES.reduce((acc, file) => {
    if (file.children) {
      return acc + file.children.reduce((childAcc, child) => childAcc + (child.size_bytes || 0), 0);
    }
    return acc + (file.size_bytes || 0);
  }, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Package className="w-6 h-6 text-purple-400" />
            Audit Pack Generator
          </h2>
          <p className="text-slate-400 mt-1">Generate comprehensive audit documentation</p>
        </div>
        <button
          onClick={handleGenerate}
          disabled={isGenerating}
          className="flex items-center gap-2 px-6 py-3 bg-purple-600 hover:bg-purple-700 rounded-lg transition-colors text-white font-semibold disabled:opacity-50"
        >
          {isGenerating ? (
            <>
              <RefreshCw className="w-5 h-5 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Zap className="w-5 h-5" />
              Generate Audit Pack
            </>
          )}
        </button>
      </div>

      {/* Generated Pack Banner */}
      {generatedPack && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 bg-green-500/10 border border-green-500/30 rounded-lg"
        >
          <div className="flex items-center gap-4">
            <div className="p-3 bg-green-500/20 rounded-lg">
              <CheckCircle className="w-6 h-6 text-green-400" />
            </div>
            <div className="flex-1">
              <div className="text-green-400 font-semibold">Audit Pack Generated Successfully</div>
              <div className="text-slate-400 text-sm mt-0.5">
                {generatedPack.filename} • {formatBytes(generatedPack.size_bytes)} • {generatedPack.file_count} files
              </div>
            </div>
            <button className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 rounded-lg transition-colors text-white font-medium">
              <Download className="w-4 h-4" />
              Download ZIP
            </button>
          </div>
        </motion.div>
      )}

      {/* Configuration */}
      <div className="grid grid-cols-2 gap-6">
        {/* Options */}
        <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Shield className="w-5 h-5 text-blue-400" />
            Security & Privacy
          </h3>

          <div className="space-y-4">
            <div>
              <label className="block text-slate-400 text-sm mb-2">Redaction Level</label>
              <div className="space-y-2">
                {[
                  { value: 'none', label: 'No Redaction', desc: 'Full wire details visible (Finance only)' },
                  { value: 'wire_masked', label: 'Wire Masked', desc: 'Account numbers masked (••••1234)' },
                  { value: 'full', label: 'Full Redaction', desc: 'All sensitive data redacted' },
                ].map((option) => (
                  <label
                    key={option.value}
                    className={`flex items-start gap-3 p-3 rounded-lg cursor-pointer transition-colors ${
                      config.redaction_level === option.value
                        ? 'bg-blue-500/20 border border-blue-500/30'
                        : 'bg-slate-700/50 border border-transparent hover:bg-slate-700'
                    }`}
                  >
                    <input
                      type="radio"
                      name="redaction"
                      value={option.value}
                      checked={config.redaction_level === option.value}
                      onChange={(e) => setConfig({ ...config, redaction_level: e.target.value as any })}
                      className="mt-1"
                    />
                    <div>
                      <div className="text-white font-medium">{option.label}</div>
                      <div className="text-slate-500 text-sm">{option.desc}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-3 pt-4 border-t border-slate-700">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.include_documents}
                  onChange={(e) => setConfig({ ...config, include_documents: e.target.checked })}
                  className="w-4 h-4 rounded"
                />
                <div>
                  <div className="text-white">Include Key Documents</div>
                  <div className="text-slate-500 text-sm">SPA, Cap Table, Funds Flow Memo</div>
                </div>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.include_audit_trail}
                  onChange={(e) => setConfig({ ...config, include_audit_trail: e.target.checked })}
                  className="w-4 h-4 rounded"
                />
                <div>
                  <div className="text-white">Include Full Audit Trail</div>
                  <div className="text-slate-500 text-sm">Complete log of all actions</div>
                </div>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.include_lineage}
                  onChange={(e) => setConfig({ ...config, include_lineage: e.target.checked })}
                  className="w-4 h-4 rounded"
                />
                <div>
                  <div className="text-white">Include Data Lineage</div>
                  <div className="text-slate-500 text-sm">Calculation proof and sources</div>
                </div>
              </label>
            </div>
          </div>
        </div>

        {/* Summary */}
        <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-green-400" />
            Pack Contents
          </h3>

          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="p-3 bg-slate-700/50 rounded-lg">
              <div className="text-2xl font-bold text-white">{DEMO_AUDIT_PACK_FILES.length}</div>
              <div className="text-slate-400 text-sm">Files</div>
            </div>
            <div className="p-3 bg-slate-700/50 rounded-lg">
              <div className="text-2xl font-bold text-white">{formatBytes(totalSize)}</div>
              <div className="text-slate-400 text-sm">Total Size</div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-slate-300">
              <FileText className="w-4 h-4 text-red-400" />
              <span>Deal Summary & Funds Flow</span>
            </div>
            <div className="flex items-center gap-2 text-slate-300">
              <Scale className="w-4 h-4 text-blue-400" />
              <span>Waterfall Calculation</span>
            </div>
            <div className="flex items-center gap-2 text-slate-300">
              <Banknote className="w-4 h-4 text-green-400" />
              <span>Payment Schedule</span>
            </div>
            <div className="flex items-center gap-2 text-slate-300">
              <Users className="w-4 h-4 text-purple-400" />
              <span>Stakeholder Verification</span>
            </div>
            <div className="flex items-center gap-2 text-slate-300">
              <Shield className="w-4 h-4 text-amber-400" />
              <span>Closing Conditions</span>
            </div>
            <div className="flex items-center gap-2 text-slate-300">
              <History className="w-4 h-4 text-cyan-400" />
              <span>Approval & Audit Log</span>
            </div>
            <div className="flex items-center gap-2 text-slate-300">
              <Link className="w-4 h-4 text-pink-400" />
              <span>Data Lineage</span>
            </div>
          </div>

          <div className="mt-6 p-3 bg-purple-500/10 border border-purple-500/30 rounded-lg">
            <div className="flex items-center gap-2 text-purple-400 text-sm">
              <Lock className="w-4 h-4" />
              <span className="font-medium">Tamper-Evident</span>
            </div>
            <p className="text-slate-400 text-sm mt-1">
              All files include SHA256 hashes in the manifest for integrity verification.
            </p>
          </div>
        </div>
      </div>

      {/* File Preview */}
      <div className="bg-slate-800/50 border border-slate-700 rounded-lg overflow-hidden">
        <div className="p-4 border-b border-slate-700 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
            <Folder className="w-5 h-5 text-amber-400" />
            File Preview
          </h3>
          <div className="flex items-center gap-2 text-slate-400 text-sm">
            <Hash className="w-4 h-4" />
            SHA256 Integrity Hashes
          </div>
        </div>

        <div className="divide-y divide-slate-700/50">
          {DEMO_AUDIT_PACK_FILES.map((file, index) => (
            <FileRow key={index} file={file} />
          ))}
        </div>
      </div>

      {/* Integrity Notice */}
      <div className="p-4 bg-slate-800/50 border border-slate-700 rounded-lg">
        <div className="flex items-start gap-3">
          <Shield className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
          <div>
            <h4 className="text-white font-medium">Audit Pack Integrity</h4>
            <p className="text-slate-400 text-sm mt-1">
              Each file in the audit pack includes a SHA256 hash recorded in the manifest. 
              This allows recipients to verify that no files have been modified after generation.
              The manifest itself is signed with the deal's cryptographic seal.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuditPackGenerator;
