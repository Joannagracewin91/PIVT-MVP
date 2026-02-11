/**
 * Document Intelligence Panel
 * Shows "why" PIVT classified a document the way it did
 * Confidence scores, signals, and data quality assessment
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileText,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Info,
  ChevronDown,
  ChevronUp,
  Target,
  Columns,
  FileSearch,
  BarChart3,
  Shield,
  Zap,
  Eye,
  ThumbsUp,
  ThumbsDown,
} from 'lucide-react';
import {
  ClassificationResult,
  ClassificationSignal,
  DataQualityIssue,
  ExtractedEntity,
  DocumentCategory,
} from '@/lib/document-intelligence/documentIntelligence';

// Category display names and colors
const CATEGORY_INFO: Record<DocumentCategory, { label: string; color: string; icon: React.ReactNode }> = {
  cap_table: { label: 'Cap Table', color: 'blue', icon: <BarChart3 className="w-4 h-4" /> },
  waterfall: { label: 'Waterfall', color: 'purple', icon: <Target className="w-4 h-4" /> },
  kyc: { label: 'KYC Document', color: 'emerald', icon: <Shield className="w-4 h-4" /> },
  wire_instructions: { label: 'Wire Instructions', color: 'amber', icon: <Zap className="w-4 h-4" /> },
  spa: { label: 'SPA', color: 'rose', icon: <FileText className="w-4 h-4" /> },
  payout_schedule: { label: 'Payout Schedule', color: 'cyan', icon: <Columns className="w-4 h-4" /> },
  financials: { label: 'Financials', color: 'orange', icon: <BarChart3 className="w-4 h-4" /> },
  legal: { label: 'Legal Document', color: 'slate', icon: <FileText className="w-4 h-4" /> },
  unknown: { label: 'Unknown', color: 'zinc', icon: <FileSearch className="w-4 h-4" /> },
};

// Props
interface DocumentIntelligencePanelProps {
  filename: string;
  result: ClassificationResult;
  onCategoryOverride?: (category: DocumentCategory) => void;
  onFeedback?: (isCorrect: boolean) => void;
}

// Confidence gauge
const ConfidenceGauge: React.FC<{ confidence: number; level: 'high' | 'medium' | 'low' }> = ({
  confidence,
  level,
}) => {
  const colors = {
    high: 'text-emerald-400 bg-emerald-500',
    medium: 'text-amber-400 bg-amber-500',
    low: 'text-red-400 bg-red-500',
  };
  
  return (
    <div className="flex items-center gap-3">
      <div className="flex-1 h-2 bg-zinc-800 rounded-full overflow-hidden">
        <motion.div
          className={`h-full ${colors[level]} rounded-full`}
          initial={{ width: 0 }}
          animate={{ width: `${confidence}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        />
      </div>
      <span className={`text-sm font-medium ${colors[level].split(' ')[0]}`}>
        {confidence}%
      </span>
    </div>
  );
};

// Signal card
const SignalCard: React.FC<{ signal: ClassificationSignal }> = ({ signal }) => {
  const typeIcons = {
    header: <FileText className="w-4 h-4" />,
    column: <Columns className="w-4 h-4" />,
    content: <FileSearch className="w-4 h-4" />,
    structure: <BarChart3 className="w-4 h-4" />,
    filename: <FileText className="w-4 h-4" />,
  };
  
  const typeColors = {
    header: 'bg-blue-500/20 text-blue-400',
    column: 'bg-purple-500/20 text-purple-400',
    content: 'bg-emerald-500/20 text-emerald-400',
    structure: 'bg-amber-500/20 text-amber-400',
    filename: 'bg-rose-500/20 text-rose-400',
  };
  
  return (
    <div className="p-3 rounded-lg bg-zinc-900 border border-zinc-800">
      <div className="flex items-start gap-3">
        <div className={`p-1.5 rounded ${typeColors[signal.type]}`}>
          {typeIcons[signal.type]}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-medium text-zinc-400 uppercase">{signal.type}</span>
            <span className="text-xs text-zinc-600">•</span>
            <span className="text-xs text-zinc-500">Weight: {(signal.weight * 100).toFixed(0)}%</span>
          </div>
          <p className="text-sm text-zinc-300">{signal.description}</p>
          <div className="mt-2 flex items-center gap-2">
            <span className="text-xs text-zinc-500">Matched:</span>
            <code className="text-xs px-1.5 py-0.5 rounded bg-zinc-800 text-emerald-400">
              {signal.matched}
            </code>
          </div>
        </div>
      </div>
    </div>
  );
};

// Data quality issue card
const IssueCard: React.FC<{ issue: DataQualityIssue }> = ({ issue }) => {
  const severityConfig = {
    error: { icon: <AlertCircle className="w-4 h-4" />, color: 'text-red-400 bg-red-500/20 border-red-500/30' },
    warning: { icon: <AlertTriangle className="w-4 h-4" />, color: 'text-amber-400 bg-amber-500/20 border-amber-500/30' },
    info: { icon: <Info className="w-4 h-4" />, color: 'text-blue-400 bg-blue-500/20 border-blue-500/30' },
  };
  
  const config = severityConfig[issue.severity];
  
  return (
    <div className={`p-3 rounded-lg border ${config.color}`}>
      <div className="flex items-start gap-2">
        <div className={config.color.split(' ')[0]}>{config.icon}</div>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-sm font-medium text-zinc-200">{issue.field}</span>
            <span className={`text-xs px-1.5 py-0.5 rounded ${config.color}`}>
              {issue.severity}
            </span>
          </div>
          <p className="text-sm text-zinc-400">{issue.description}</p>
          {issue.suggestion && (
            <p className="text-xs text-zinc-500 mt-1">💡 {issue.suggestion}</p>
          )}
        </div>
      </div>
    </div>
  );
};

// Entity preview
const EntityPreview: React.FC<{ entity: ExtractedEntity }> = ({ entity }) => {
  const typeColors = {
    stakeholder: 'bg-blue-500/20 text-blue-400',
    payment: 'bg-emerald-500/20 text-emerald-400',
    bank_account: 'bg-amber-500/20 text-amber-400',
    document: 'bg-purple-500/20 text-purple-400',
    date: 'bg-rose-500/20 text-rose-400',
    amount: 'bg-cyan-500/20 text-cyan-400',
  };
  
  return (
    <div className="flex items-center justify-between p-2 rounded bg-zinc-900">
      <div className="flex items-center gap-2">
        <span className={`text-xs px-1.5 py-0.5 rounded ${typeColors[entity.type]}`}>
          {entity.type}
        </span>
        <span className="text-sm text-zinc-300">{entity.value}</span>
      </div>
      <div className="flex items-center gap-2">
        {entity.validation && (
          entity.validation.isValid ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-400" />
          )
        )}
        <span className="text-xs text-zinc-500">{entity.confidence}%</span>
      </div>
    </div>
  );
};

// Main component
export const DocumentIntelligencePanel: React.FC<DocumentIntelligencePanelProps> = ({
  filename,
  result,
  onCategoryOverride,
  onFeedback,
}) => {
  const [expandedSection, setExpandedSection] = useState<string | null>('signals');
  const [showOverrideMenu, setShowOverrideMenu] = useState(false);
  
  const categoryInfo = CATEGORY_INFO[result.category];
  
  const toggleSection = (section: string) => {
    setExpandedSection(expandedSection === section ? null : section);
  };
  
  return (
    <div className="bg-zinc-950 rounded-2xl border border-zinc-800 overflow-hidden">
      {/* Header */}
      <div className="p-6 border-b border-zinc-800">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className={`p-2 rounded-lg bg-${categoryInfo.color}-500/20`}>
                {categoryInfo.icon}
              </div>
              <div>
                <h3 className="font-semibold text-zinc-100">{filename}</h3>
                <p className="text-sm text-zinc-400">Document Intelligence Analysis</p>
              </div>
            </div>
          </div>
          
          {/* Feedback buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => onFeedback?.(true)}
              className="p-2 rounded-lg hover:bg-emerald-500/20 text-zinc-400 hover:text-emerald-400 transition-colors"
              title="Classification is correct"
            >
              <ThumbsUp className="w-4 h-4" />
            </button>
            <button
              onClick={() => onFeedback?.(false)}
              className="p-2 rounded-lg hover:bg-red-500/20 text-zinc-400 hover:text-red-400 transition-colors"
              title="Classification is incorrect"
            >
              <ThumbsDown className="w-4 h-4" />
            </button>
          </div>
        </div>
        
        {/* Classification result */}
        <div className="mt-4 p-4 rounded-xl bg-zinc-900 border border-zinc-800">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="text-sm text-zinc-400">Classified as:</span>
              <span className={`px-2 py-1 rounded-lg bg-${categoryInfo.color}-500/20 text-${categoryInfo.color}-400 font-medium`}>
                {categoryInfo.label}
              </span>
            </div>
            
            <div className="relative">
              <button
                onClick={() => setShowOverrideMenu(!showOverrideMenu)}
                className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
              >
                Override →
              </button>
              
              <AnimatePresence>
                {showOverrideMenu && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="absolute right-0 top-full mt-2 w-48 bg-zinc-900 rounded-lg border border-zinc-700 shadow-xl z-10"
                  >
                    {Object.entries(CATEGORY_INFO).map(([key, info]) => (
                      <button
                        key={key}
                        onClick={() => {
                          onCategoryOverride?.(key as DocumentCategory);
                          setShowOverrideMenu(false);
                        }}
                        className="w-full px-3 py-2 text-left text-sm text-zinc-300 hover:bg-zinc-800 flex items-center gap-2 first:rounded-t-lg last:rounded-b-lg"
                      >
                        {info.icon}
                        {info.label}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
          
          <ConfidenceGauge
            confidence={result.confidence}
            level={result.confidenceLevel}
          />
          
          {/* Alternative classifications */}
          {result.alternativeCategories.length > 0 && (
            <div className="mt-3 pt-3 border-t border-zinc-800">
              <div className="text-xs text-zinc-500 mb-2">Alternative classifications:</div>
              <div className="flex flex-wrap gap-2">
                {result.alternativeCategories.map((alt, i) => (
                  <span
                    key={i}
                    className="text-xs px-2 py-1 rounded bg-zinc-800 text-zinc-400"
                  >
                    {CATEGORY_INFO[alt.category].label} ({alt.confidence}%)
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
      
      {/* Signals section */}
      <div className="border-b border-zinc-800">
        <button
          onClick={() => toggleSection('signals')}
          className="w-full p-4 flex items-center justify-between hover:bg-zinc-900/50 transition-colors"
        >
          <div className="flex items-center gap-2">
            <Eye className="w-4 h-4 text-zinc-400" />
            <span className="font-medium text-zinc-200">Classification Signals</span>
            <span className="text-xs text-zinc-500">({result.signals.length})</span>
          </div>
          {expandedSection === 'signals' ? (
            <ChevronUp className="w-4 h-4 text-zinc-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-zinc-400" />
          )}
        </button>
        
        <AnimatePresence>
          {expandedSection === 'signals' && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="p-4 pt-0 space-y-2">
                {result.signals.length > 0 ? (
                  result.signals.map((signal, i) => (
                    <SignalCard key={i} signal={signal} />
                  ))
                ) : (
                  <p className="text-sm text-zinc-500 text-center py-4">
                    No strong classification signals detected
                  </p>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      
      {/* Data quality section */}
      <div className="border-b border-zinc-800">
        <button
          onClick={() => toggleSection('quality')}
          className="w-full p-4 flex items-center justify-between hover:bg-zinc-900/50 transition-colors"
        >
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-zinc-400" />
            <span className="font-medium text-zinc-200">Data Quality</span>
            <span className={`text-xs px-1.5 py-0.5 rounded ${
              result.dataQuality.overallScore >= 80 ? 'bg-emerald-500/20 text-emerald-400' :
              result.dataQuality.overallScore >= 60 ? 'bg-amber-500/20 text-amber-400' :
              'bg-red-500/20 text-red-400'
            }`}>
              {result.dataQuality.overallScore}%
            </span>
          </div>
          {expandedSection === 'quality' ? (
            <ChevronUp className="w-4 h-4 text-zinc-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-zinc-400" />
          )}
        </button>
        
        <AnimatePresence>
          {expandedSection === 'quality' && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="p-4 pt-0">
                {/* Quality metrics */}
                <div className="grid grid-cols-3 gap-3 mb-4">
                  {[
                    { label: 'Completeness', value: result.dataQuality.completeness },
                    { label: 'Consistency', value: result.dataQuality.consistency },
                    { label: 'Accuracy', value: result.dataQuality.accuracy },
                  ].map(({ label, value }) => (
                    <div key={label} className="p-3 rounded-lg bg-zinc-900 text-center">
                      <div className="text-2xl font-bold text-zinc-100">{value}%</div>
                      <div className="text-xs text-zinc-500">{label}</div>
                    </div>
                  ))}
                </div>
                
                {/* Issues */}
                {result.dataQuality.issues.length > 0 ? (
                  <div className="space-y-2">
                    {result.dataQuality.issues.map((issue, i) => (
                      <IssueCard key={i} issue={issue} />
                    ))}
                  </div>
                ) : (
                  <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-center">
                    <CheckCircle2 className="w-6 h-6 text-emerald-400 mx-auto mb-2" />
                    <p className="text-sm text-emerald-400">No data quality issues detected</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      
      {/* Extracted entities section */}
      <div>
        <button
          onClick={() => toggleSection('entities')}
          className="w-full p-4 flex items-center justify-between hover:bg-zinc-900/50 transition-colors"
        >
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-zinc-400" />
            <span className="font-medium text-zinc-200">Extracted Entities</span>
            <span className="text-xs text-zinc-500">({result.extractedEntities.length})</span>
          </div>
          {expandedSection === 'entities' ? (
            <ChevronUp className="w-4 h-4 text-zinc-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-zinc-400" />
          )}
        </button>
        
        <AnimatePresence>
          {expandedSection === 'entities' && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="p-4 pt-0 space-y-2 max-h-64 overflow-y-auto">
                {result.extractedEntities.length > 0 ? (
                  result.extractedEntities.slice(0, 20).map((entity, i) => (
                    <EntityPreview key={i} entity={entity} />
                  ))
                ) : (
                  <p className="text-sm text-zinc-500 text-center py-4">
                    No entities extracted from this document
                  </p>
                )}
                {result.extractedEntities.length > 20 && (
                  <p className="text-xs text-zinc-500 text-center">
                    +{result.extractedEntities.length - 20} more entities
                  </p>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default DocumentIntelligencePanel;
