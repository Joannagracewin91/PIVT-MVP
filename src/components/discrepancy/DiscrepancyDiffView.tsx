/**
 * Visual Discrepancy Diff View
 * Git-diff style comparison for financial document discrepancies
 * The demo centerpiece that makes ops leads "get it"
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileText,
  ArrowLeftRight,
  CheckCircle2,
  XCircle,
  Edit3,
  Clock,
  User,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  History,
  MessageSquare,
  Shield,
  Zap,
} from 'lucide-react';
import { useDiscrepancyStore, Discrepancy } from '@/stores/discrepancyStore';

// Source document representation
interface DocumentSource {
  documentName: string;
  documentType: string;
  location: string; // e.g., "Row 47, Column D" or "Page 3, Line 12"
  field: string;
  value: string;
  context?: string[]; // Surrounding lines for context
  uploadedAt?: Date;
  uploadedBy?: string;
}

// Resolution record
interface Resolution {
  id: string;
  action: 'use_source_a' | 'use_source_b' | 'manual_override';
  resolvedValue: string;
  note?: string;
  resolvedBy: string;
  resolvedAt: Date;
}

// Extended discrepancy with source details
interface DiscrepancyWithSources extends Discrepancy {
  sourceA: DocumentSource;
  sourceB: DocumentSource;
  resolution?: Resolution;
}

// Props for the diff view
interface DiscrepancyDiffViewProps {
  discrepancy: Discrepancy;
  onResolve?: (discrepancyId: string, resolution: Resolution) => void;
  onClose?: () => void;
}

// Highlight differences in text
function highlightDifferences(textA: string, textB: string): { a: React.ReactNode; b: React.ReactNode } {
  const wordsA = textA.split(/(\s+)/);
  const wordsB = textB.split(/(\s+)/);
  
  const highlightedA: React.ReactNode[] = [];
  const highlightedB: React.ReactNode[] = [];
  
  // Simple word-by-word comparison
  const maxLen = Math.max(wordsA.length, wordsB.length);
  
  for (let i = 0; i < maxLen; i++) {
    const wordA = wordsA[i] || '';
    const wordB = wordsB[i] || '';
    
    if (wordA.toLowerCase() !== wordB.toLowerCase()) {
      highlightedA.push(
        <span key={`a-${i}`} className="bg-red-500/30 text-red-300 px-0.5 rounded">
          {wordA}
        </span>
      );
      highlightedB.push(
        <span key={`b-${i}`} className="bg-emerald-500/30 text-emerald-300 px-0.5 rounded">
          {wordB}
        </span>
      );
    } else {
      highlightedA.push(<span key={`a-${i}`}>{wordA}</span>);
      highlightedB.push(<span key={`b-${i}`}>{wordB}</span>);
    }
  }
  
  return { a: highlightedA, b: highlightedB };
}

// Character-level diff for detailed comparison
function characterDiff(textA: string, textB: string): { a: React.ReactNode; b: React.ReactNode } {
  const result: { a: React.ReactNode[]; b: React.ReactNode[] } = { a: [], b: [] };
  
  let i = 0, j = 0;
  
  while (i < textA.length || j < textB.length) {
    if (i < textA.length && j < textB.length && textA[i] === textB[j]) {
      result.a.push(<span key={`a-${i}`}>{textA[i]}</span>);
      result.b.push(<span key={`b-${j}`}>{textB[j]}</span>);
      i++;
      j++;
    } else {
      // Find where they match again
      let matchA = -1, matchB = -1;
      for (let k = i; k < Math.min(i + 10, textA.length); k++) {
        for (let l = j; l < Math.min(j + 10, textB.length); l++) {
          if (textA[k] === textB[l]) {
            matchA = k;
            matchB = l;
            break;
          }
        }
        if (matchA !== -1) break;
      }
      
      if (matchA === -1) matchA = textA.length;
      if (matchB === -1) matchB = textB.length;
      
      // Highlight the different parts
      if (i < matchA) {
        result.a.push(
          <span key={`a-diff-${i}`} className="bg-red-500/40 text-red-200 px-0.5 rounded font-semibold">
            {textA.slice(i, matchA)}
          </span>
        );
      }
      if (j < matchB) {
        result.b.push(
          <span key={`b-diff-${j}`} className="bg-emerald-500/40 text-emerald-200 px-0.5 rounded font-semibold">
            {textB.slice(j, matchB)}
          </span>
        );
      }
      
      i = matchA;
      j = matchB;
    }
  }
  
  return { a: result.a, b: result.b };
}

// Generate mock source data from discrepancy
function generateSourceData(discrepancy: Discrepancy): { sourceA: DocumentSource; sourceB: DocumentSource } {
  // Map discrepancy categories to realistic document sources
  const sourceMapping: Record<string, { docA: string; docB: string; typeA: string; typeB: string }> = {
    name_mismatch: {
      docA: 'Cap Table - Series B.xlsx',
      docB: 'Wire Instructions - Final.pdf',
      typeA: 'Cap Table',
      typeB: 'Wire Instructions',
    },
    amount_mismatch: {
      docA: 'Waterfall Model v3.xlsx',
      docB: 'Payout Schedule - Approved.xlsx',
      typeA: 'Waterfall',
      typeB: 'Payout Schedule',
    },
    bank_inconsistency: {
      docA: 'Wire Instructions - 2024-01-15.pdf',
      docB: 'Wire Instructions - 2024-01-20.pdf',
      typeA: 'Wire Instructions',
      typeB: 'Wire Instructions (Updated)',
    },
    waterfall_error: {
      docA: 'Waterfall Model v3.xlsx',
      docB: 'SPA - Exhibit A.pdf',
      typeA: 'Waterfall',
      typeB: 'SPA',
    },
    missing_data: {
      docA: 'KYC Submission Form.pdf',
      docB: 'Required Fields Checklist',
      typeA: 'KYC Form',
      typeB: 'Requirements',
    },
    duplicate: {
      docA: 'Cap Table - Series B.xlsx',
      docB: 'Cap Table - Series B.xlsx',
      typeA: 'Cap Table',
      typeB: 'Cap Table',
    },
    ownership_mismatch: {
      docA: 'Cap Table - Series B.xlsx',
      docB: 'SPA - Schedule 1.pdf',
      typeA: 'Cap Table',
      typeB: 'SPA',
    },
  };
  
  const mapping = sourceMapping[discrepancy.category] || {
    docA: 'Document A',
    docB: 'Document B',
    typeA: 'Source',
    typeB: 'Source',
  };
  
  // Generate realistic context lines
  const contextA = [
    '...',
    `Previous row: ${discrepancy.entities[0] || 'Entity'} - Related data`,
    `→ ${discrepancy.field}: ${discrepancy.expectedValue}`,
    `Next row: Additional information`,
    '...',
  ];
  
  const contextB = [
    '...',
    `Section: ${discrepancy.entities[0] || 'Entity'} Details`,
    `→ ${discrepancy.field}: ${discrepancy.actualValue}`,
    `Verified: Pending`,
    '...',
  ];
  
  return {
    sourceA: {
      documentName: mapping.docA,
      documentType: mapping.typeA,
      location: `Row ${Math.floor(Math.random() * 100) + 1}, Column ${String.fromCharCode(65 + Math.floor(Math.random() * 8))}`,
      field: discrepancy.field,
      value: discrepancy.expectedValue,
      context: contextA,
      uploadedAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000),
      uploadedBy: 'Deal Team',
    },
    sourceB: {
      documentName: mapping.docB,
      documentType: mapping.typeB,
      location: `Page ${Math.floor(Math.random() * 20) + 1}, Line ${Math.floor(Math.random() * 50) + 1}`,
      field: discrepancy.field,
      value: discrepancy.actualValue,
      context: contextB,
      uploadedAt: new Date(Date.now() - Math.random() * 3 * 24 * 60 * 60 * 1000),
      uploadedBy: 'Stakeholder',
    },
  };
}

export const DiscrepancyDiffView: React.FC<DiscrepancyDiffViewProps> = ({
  discrepancy,
  onResolve,
  onClose,
}) => {
  const [showContext, setShowContext] = useState(true);
  const [resolutionMode, setResolutionMode] = useState<'use_source_a' | 'use_source_b' | 'manual_override' | null>(null);
  const [manualValue, setManualValue] = useState('');
  const [resolutionNote, setResolutionNote] = useState('');
  const [isResolving, setIsResolving] = useState(false);
  const [showAuditTrail, setShowAuditTrail] = useState(false);
  
  const discrepancyStore = useDiscrepancyStore();
  
  // Generate source data
  const { sourceA, sourceB } = generateSourceData(discrepancy);
  
  // Get highlighted differences
  const { a: highlightedA, b: highlightedB } = characterDiff(sourceA.value, sourceB.value);
  
  // Handle resolution
  const handleResolve = async () => {
    if (!resolutionMode) return;
    
    setIsResolving(true);
    
    const resolvedValue = resolutionMode === 'use_source_a' 
      ? sourceA.value 
      : resolutionMode === 'use_source_b' 
        ? sourceB.value 
        : manualValue;
    
    const resolution: Resolution = {
      id: `res-${Date.now()}`,
      action: resolutionMode,
      resolvedValue,
      note: resolutionNote,
      resolvedBy: 'Current User',
      resolvedAt: new Date(),
    };
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Update store
    discrepancyStore.resolveDiscrepancy(discrepancy.id, resolutionNote);
    
    if (onResolve) {
      onResolve(discrepancy.id, resolution);
    }
    
    setIsResolving(false);
    setResolutionMode(null);
  };
  
  // Severity colors
  const severityColors = {
    critical: 'border-red-500/50 bg-red-500/5',
    high: 'border-orange-500/50 bg-orange-500/5',
    medium: 'border-yellow-500/50 bg-yellow-500/5',
    low: 'border-zinc-500/50 bg-zinc-500/5',
  };
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      className="bg-zinc-900 rounded-2xl border border-zinc-800 overflow-hidden"
    >
      {/* Header */}
      <div className={`p-4 border-b border-zinc-800 ${severityColors[discrepancy.severity]}`}>
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-3">
            <div className={`p-2 rounded-lg ${
              discrepancy.severity === 'critical' ? 'bg-red-500/20' :
              discrepancy.severity === 'high' ? 'bg-orange-500/20' :
              discrepancy.severity === 'medium' ? 'bg-yellow-500/20' :
              'bg-zinc-500/20'
            }`}>
              <AlertTriangle className={`w-5 h-5 ${
                discrepancy.severity === 'critical' ? 'text-red-400' :
                discrepancy.severity === 'high' ? 'text-orange-400' :
                discrepancy.severity === 'medium' ? 'text-yellow-400' :
                'text-zinc-400'
              }`} />
            </div>
            <div>
              <h3 className="font-semibold text-zinc-100">{discrepancy.title}</h3>
              <p className="text-sm text-zinc-400 mt-0.5">{discrepancy.description}</p>
              <div className="flex items-center gap-3 mt-2">
                <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                  discrepancy.severity === 'critical' ? 'bg-red-500/20 text-red-400' :
                  discrepancy.severity === 'high' ? 'bg-orange-500/20 text-orange-400' :
                  discrepancy.severity === 'medium' ? 'bg-yellow-500/20 text-yellow-400' :
                  'bg-zinc-500/20 text-zinc-400'
                }`}>
                  {discrepancy.severity.toUpperCase()}
                </span>
                <span className="text-xs text-zinc-500">
                  {discrepancy.category.replace(/_/g, ' ')}
                </span>
                {discrepancy.entities.length > 0 && (
                  <span className="text-xs text-zinc-500">
                    • {discrepancy.entities.join(', ')}
                  </span>
                )}
              </div>
            </div>
          </div>
          
          {onClose && (
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-zinc-800 text-zinc-400 transition-colors"
            >
              <XCircle className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>
      
      {/* Diff View */}
      <div className="grid grid-cols-2 divide-x divide-zinc-800">
        {/* Source A */}
        <div className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-red-400" />
              <span className="text-sm font-medium text-zinc-300">Source A</span>
            </div>
            <span className="text-xs text-zinc-500">{sourceA.documentType}</span>
          </div>
          
          <div className="bg-zinc-950 rounded-lg border border-zinc-800 overflow-hidden">
            {/* Document header */}
            <div className="px-3 py-2 bg-zinc-900/50 border-b border-zinc-800 flex items-center justify-between">
              <span className="text-xs text-zinc-400 font-mono">{sourceA.documentName}</span>
              <span className="text-xs text-zinc-500">{sourceA.location}</span>
            </div>
            
            {/* Context lines */}
            {showContext && sourceA.context && (
              <div className="px-3 py-2 text-xs font-mono text-zinc-500 border-b border-zinc-800/50">
                {sourceA.context.slice(0, 2).map((line, i) => (
                  <div key={i} className="py-0.5 opacity-60">{line}</div>
                ))}
              </div>
            )}
            
            {/* Main value - highlighted */}
            <div className="px-3 py-3 bg-red-500/5">
              <div className="flex items-start gap-2">
                <span className="text-xs text-zinc-500 font-mono w-16 flex-shrink-0">{discrepancy.field}:</span>
                <div className="text-sm font-mono text-zinc-200 break-all">
                  {highlightedA}
                </div>
              </div>
            </div>
            
            {/* Context lines after */}
            {showContext && sourceA.context && (
              <div className="px-3 py-2 text-xs font-mono text-zinc-500 border-t border-zinc-800/50">
                {sourceA.context.slice(3).map((line, i) => (
                  <div key={i} className="py-0.5 opacity-60">{line}</div>
                ))}
              </div>
            )}
          </div>
          
          {/* Source metadata */}
          <div className="mt-3 flex items-center gap-4 text-xs text-zinc-500">
            <div className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {sourceA.uploadedAt?.toLocaleDateString()}
            </div>
            <div className="flex items-center gap-1">
              <User className="w-3 h-3" />
              {sourceA.uploadedBy}
            </div>
          </div>
          
          {/* Use this value button */}
          <button
            onClick={() => setResolutionMode('use_source_a')}
            className={`mt-3 w-full py-2 rounded-lg text-sm font-medium transition-colors ${
              resolutionMode === 'use_source_a'
                ? 'bg-red-500 text-white'
                : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300'
            }`}
          >
            Use This Value
          </button>
        </div>
        
        {/* Source B */}
        <div className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-emerald-400" />
              <span className="text-sm font-medium text-zinc-300">Source B</span>
            </div>
            <span className="text-xs text-zinc-500">{sourceB.documentType}</span>
          </div>
          
          <div className="bg-zinc-950 rounded-lg border border-zinc-800 overflow-hidden">
            {/* Document header */}
            <div className="px-3 py-2 bg-zinc-900/50 border-b border-zinc-800 flex items-center justify-between">
              <span className="text-xs text-zinc-400 font-mono">{sourceB.documentName}</span>
              <span className="text-xs text-zinc-500">{sourceB.location}</span>
            </div>
            
            {/* Context lines */}
            {showContext && sourceB.context && (
              <div className="px-3 py-2 text-xs font-mono text-zinc-500 border-b border-zinc-800/50">
                {sourceB.context.slice(0, 2).map((line, i) => (
                  <div key={i} className="py-0.5 opacity-60">{line}</div>
                ))}
              </div>
            )}
            
            {/* Main value - highlighted */}
            <div className="px-3 py-3 bg-emerald-500/5">
              <div className="flex items-start gap-2">
                <span className="text-xs text-zinc-500 font-mono w-16 flex-shrink-0">{discrepancy.field}:</span>
                <div className="text-sm font-mono text-zinc-200 break-all">
                  {highlightedB}
                </div>
              </div>
            </div>
            
            {/* Context lines after */}
            {showContext && sourceB.context && (
              <div className="px-3 py-2 text-xs font-mono text-zinc-500 border-t border-zinc-800/50">
                {sourceB.context.slice(3).map((line, i) => (
                  <div key={i} className="py-0.5 opacity-60">{line}</div>
                ))}
              </div>
            )}
          </div>
          
          {/* Source metadata */}
          <div className="mt-3 flex items-center gap-4 text-xs text-zinc-500">
            <div className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {sourceB.uploadedAt?.toLocaleDateString()}
            </div>
            <div className="flex items-center gap-1">
              <User className="w-3 h-3" />
              {sourceB.uploadedBy}
            </div>
          </div>
          
          {/* Use this value button */}
          <button
            onClick={() => setResolutionMode('use_source_b')}
            className={`mt-3 w-full py-2 rounded-lg text-sm font-medium transition-colors ${
              resolutionMode === 'use_source_b'
                ? 'bg-emerald-500 text-white'
                : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300'
            }`}
          >
            Use This Value
          </button>
        </div>
      </div>
      
      {/* Comparison Summary */}
      <div className="px-4 py-3 bg-zinc-950 border-t border-zinc-800">
        <div className="flex items-center justify-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-red-500/40" />
            <span className="text-xs text-zinc-400">Removed/Changed</span>
          </div>
          <ArrowLeftRight className="w-4 h-4 text-zinc-600" />
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-emerald-500/40" />
            <span className="text-xs text-zinc-400">Added/New</span>
          </div>
        </div>
      </div>
      
      {/* Manual Override Option */}
      <div className="p-4 border-t border-zinc-800">
        <button
          onClick={() => setResolutionMode(resolutionMode === 'manual_override' ? null : 'manual_override')}
          className="flex items-center gap-2 text-sm text-zinc-400 hover:text-zinc-300 transition-colors"
        >
          <Edit3 className="w-4 h-4" />
          Manual Override
          {resolutionMode === 'manual_override' ? (
            <ChevronUp className="w-4 h-4" />
          ) : (
            <ChevronDown className="w-4 h-4" />
          )}
        </button>
        
        <AnimatePresence>
          {resolutionMode === 'manual_override' && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="mt-3 space-y-3">
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">Correct Value</label>
                  <input
                    type="text"
                    value={manualValue}
                    onChange={(e) => setManualValue(e.target.value)}
                    placeholder="Enter the correct value..."
                    className="w-full px-3 py-2 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-200 text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      
      {/* Resolution Note & Submit */}
      {resolutionMode && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          className="p-4 border-t border-zinc-800 bg-zinc-900/50"
        >
          <div className="space-y-3">
            <div>
              <label className="block text-xs text-zinc-500 mb-1">Resolution Note (optional)</label>
              <textarea
                value={resolutionNote}
                onChange={(e) => setResolutionNote(e.target.value)}
                placeholder="Add a note explaining this resolution..."
                rows={2}
                className="w-full px-3 py-2 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-200 text-sm focus:outline-none focus:border-blue-500 resize-none"
              />
            </div>
            
            <div className="flex items-center justify-between">
              <div className="text-xs text-zinc-500">
                Resolving as: <span className="text-zinc-300 font-medium">
                  {resolutionMode === 'use_source_a' ? 'Use Source A' :
                   resolutionMode === 'use_source_b' ? 'Use Source B' :
                   'Manual Override'}
                </span>
              </div>
              
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setResolutionMode(null)}
                  className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-sm transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleResolve}
                  disabled={isResolving || (resolutionMode === 'manual_override' && !manualValue)}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isResolving ? (
                    <>
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                      >
                        <Zap className="w-4 h-4" />
                      </motion.div>
                      Resolving...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      Resolve Discrepancy
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
      
      {/* Audit Trail */}
      <div className="border-t border-zinc-800">
        <button
          onClick={() => setShowAuditTrail(!showAuditTrail)}
          className="w-full px-4 py-3 flex items-center justify-between text-sm text-zinc-400 hover:bg-zinc-800/50 transition-colors"
        >
          <div className="flex items-center gap-2">
            <History className="w-4 h-4" />
            Audit Trail
          </div>
          {showAuditTrail ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
        
        <AnimatePresence>
          {showAuditTrail && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="px-4 pb-4 space-y-2">
                <div className="flex items-start gap-3 text-xs">
                  <div className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5" />
                  <div>
                    <span className="text-zinc-400">Discrepancy detected</span>
                    <span className="text-zinc-500 ml-2">
                      {discrepancy.detectedAt.toLocaleString()}
                    </span>
                  </div>
                </div>
                <div className="flex items-start gap-3 text-xs">
                  <div className="w-1.5 h-1.5 rounded-full bg-zinc-600 mt-1.5" />
                  <div>
                    <span className="text-zinc-400">Source A uploaded by {sourceA.uploadedBy}</span>
                    <span className="text-zinc-500 ml-2">
                      {sourceA.uploadedAt?.toLocaleString()}
                    </span>
                  </div>
                </div>
                <div className="flex items-start gap-3 text-xs">
                  <div className="w-1.5 h-1.5 rounded-full bg-zinc-600 mt-1.5" />
                  <div>
                    <span className="text-zinc-400">Source B uploaded by {sourceB.uploadedBy}</span>
                    <span className="text-zinc-500 ml-2">
                      {sourceB.uploadedAt?.toLocaleString()}
                    </span>
                  </div>
                </div>
                {discrepancy.status === 'resolved' && (
                  <div className="flex items-start gap-3 text-xs">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5" />
                    <div>
                      <span className="text-emerald-400">Resolved</span>
                      <span className="text-zinc-500 ml-2">
                        {discrepancy.resolvedAt?.toLocaleString()}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};

// Compact version for list views
export const DiscrepancyDiffPreview: React.FC<{
  discrepancy: Discrepancy;
  onClick?: () => void;
}> = ({ discrepancy, onClick }) => {
  const { a: highlightedA, b: highlightedB } = characterDiff(
    discrepancy.expectedValue,
    discrepancy.actualValue
  );
  
  return (
    <button
      onClick={onClick}
      className="w-full text-left p-3 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-zinc-700 transition-colors"
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium text-zinc-200">{discrepancy.title}</span>
        <span className={`px-2 py-0.5 rounded text-xs ${
          discrepancy.severity === 'critical' ? 'bg-red-500/20 text-red-400' :
          discrepancy.severity === 'high' ? 'bg-orange-500/20 text-orange-400' :
          discrepancy.severity === 'medium' ? 'bg-yellow-500/20 text-yellow-400' :
          'bg-zinc-500/20 text-zinc-400'
        }`}>
          {discrepancy.severity}
        </span>
      </div>
      
      <div className="grid grid-cols-2 gap-2 text-xs font-mono">
        <div className="p-2 rounded bg-red-500/10 border border-red-500/20">
          <div className="text-zinc-500 mb-1">Expected:</div>
          <div className="text-zinc-300 truncate">{highlightedA}</div>
        </div>
        <div className="p-2 rounded bg-emerald-500/10 border border-emerald-500/20">
          <div className="text-zinc-500 mb-1">Found:</div>
          <div className="text-zinc-300 truncate">{highlightedB}</div>
        </div>
      </div>
      
      <div className="mt-2 flex items-center gap-2 text-xs text-blue-400">
        <ExternalLink className="w-3 h-3" />
        Click to view full comparison
      </div>
    </button>
  );
};

export default DiscrepancyDiffView;
