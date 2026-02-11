/**
 * PIVT Data Ingestion Hub
 * Central hub for file upload, mapping, review, and ontology integration
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Upload,
  Database,
  GitBranch,
  CheckCircle,
  ArrowRight,
  FileSpreadsheet,
  Layers,
  Settings,
  RefreshCw,
  X,
  ChevronLeft,
  Sparkles,
  Zap,
} from 'lucide-react';
import { FileUploadZone } from './FileUploadZone';
import { DataMappingEditor } from './DataMappingEditor';
import { EntityReviewPanel } from './EntityReviewPanel';
import { useDataIngestionStore } from '@/stores/dataIngestionStore';
import { useOntologyGraphStore } from '@/lib/ontology-ui/ontology-graph-store';

type Step = 'upload' | 'map' | 'review' | 'complete';

interface DataIngestionHubProps {
  onComplete?: () => void;
  embedded?: boolean;
}

const steps: { id: Step; label: string; icon: React.ElementType }[] = [
  { id: 'upload', label: 'Upload', icon: Upload },
  { id: 'map', label: 'Map Columns', icon: GitBranch },
  { id: 'review', label: 'Review', icon: CheckCircle },
  { id: 'complete', label: 'Import', icon: Database },
];

export const DataIngestionHub: React.FC<DataIngestionHubProps> = ({ onComplete, embedded = false }) => {
  const [currentStep, setCurrentStep] = useState<Step>('upload');
  const [selectedFileId, setSelectedFileId] = useState<string | null>(null);
  
  const { 
    files, 
    getProcessingStats, 
    entityCache,
    importAllVerified,
  } = useDataIngestionStore();
  
  const { 
    addNewDeal,
    addStakeholderToDeal,
    initializeKYCForStakeholder,
    initializeWaterfallForDeal,
  } = useOntologyGraphStore();

  const stats = getProcessingStats();
  const verifiedCount = Array.from(entityCache.values()).filter(e => e.status === 'verified').length;

  // Auto-advance when file is processed
  useEffect(() => {
    if (selectedFileId) {
      const file = files.get(selectedFileId);
      if (file?.status === 'complete' && currentStep === 'upload') {
        setCurrentStep('map');
      }
    }
  }, [selectedFileId, files, currentStep]);

  const handleFileProcessed = (fileId: string) => {
    setSelectedFileId(fileId);
  };

  const handleMappingComplete = () => {
    setCurrentStep('review');
  };

  const handleImportToOntology = async () => {
    // Get verified entities
    const verifiedEntities = Array.from(entityCache.values()).filter(e => e.status === 'verified');
    
    // Group by type
    const stakeholders = verifiedEntities.filter(e => e.type === 'stakeholder');
    const tranches = verifiedEntities.filter(e => e.type === 'tranche');
    const payments = verifiedEntities.filter(e => e.type === 'payment');
    
    // Create a deal if we have data
    if (stakeholders.length > 0 || tranches.length > 0) {
      const dealId = addNewDeal('Imported Deal', 0);
      
      // Add stakeholders
      for (const entity of stakeholders) {
        const name = entity.data.name || entity.data.legal_name || entity.data.shareholder_name || 'Unknown';
        const role = entity.data.role || 'investor';
        const stakeholderId = addStakeholderToDeal(dealId, name, role);
        
        // Initialize KYC if we have KYC data
        if (entity.data.kyc_status || entity.data.tax_id) {
          initializeKYCForStakeholder(stakeholderId);
        }
      }
      
      // Add waterfall tranches
      if (tranches.length > 0) {
        const trancheData = tranches.map((t, i) => ({
          name: t.data.tranche_name || t.data.name || `Tranche ${i + 1}`,
          priority: t.data.priority || i + 1,
          amount: t.data.amount || t.data.allocation || 0,
        }));
        initializeWaterfallForDeal(dealId, trancheData);
      }
    }
    
    await importAllVerified();
    setCurrentStep('complete');
    onComplete?.();
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 'upload':
        return (
          <div className="p-6">
            <FileUploadZone onFileProcessed={handleFileProcessed} />
            
            {stats.complete > 0 && (
              <div className="mt-6 flex justify-end">
                <button
                  onClick={() => setCurrentStep('map')}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 transition-colors"
                >
                  Continue to Mapping
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        );
        
      case 'map':
        return selectedFileId ? (
          <DataMappingEditor 
            fileId={selectedFileId} 
            onComplete={handleMappingComplete}
          />
        ) : (
          <div className="p-6">
            <h3 className="text-lg font-medium text-zinc-200 mb-4">Select a file to map</h3>
            <div className="space-y-2">
              {Array.from(files.values())
                .filter(f => f.status === 'complete')
                .map(file => (
                  <button
                    key={file.id}
                    onClick={() => setSelectedFileId(file.id)}
                    className="w-full flex items-center gap-3 p-4 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors text-left"
                  >
                    <FileSpreadsheet className="w-5 h-5 text-zinc-400" />
                    <div className="flex-1">
                      <div className="text-zinc-200">{file.name}</div>
                      <div className="text-xs text-zinc-500">
                        {file.parsedData?.metadata.totalRows || 0} rows • {file.category}
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-zinc-500" />
                  </button>
                ))}
            </div>
          </div>
        );
        
      case 'review':
        return (
          <div className="flex flex-col h-full">
            <EntityReviewPanel fileId={selectedFileId || undefined} />
            
            <div className="p-4 border-t border-zinc-800 bg-zinc-900/50">
              <div className="flex items-center justify-between">
                <button
                  onClick={() => setCurrentStep('map')}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Back to Mapping
                </button>
                
                <button
                  onClick={handleImportToOntology}
                  disabled={verifiedCount === 0}
                  className="flex items-center gap-2 px-6 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <Sparkles className="w-4 h-4" />
                  Import to Ontology
                </button>
              </div>
            </div>
          </div>
        );
        
      case 'complete':
        return (
          <div className="flex flex-col items-center justify-center h-full p-8 text-center">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', duration: 0.5 }}
              className="w-20 h-20 rounded-full bg-emerald-500/20 flex items-center justify-center mb-6"
            >
              <CheckCircle className="w-10 h-10 text-emerald-400" />
            </motion.div>
            
            <h2 className="text-2xl font-semibold text-zinc-100 mb-2">Import Complete!</h2>
            <p className="text-zinc-500 mb-6 max-w-md">
              {verifiedCount} entities have been imported to the ontology graph. 
              They are now available across all views and components.
            </p>
            
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  setCurrentStep('upload');
                  setSelectedFileId(null);
                }}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                Import More
              </button>
              
              <button
                onClick={onComplete}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 transition-colors"
              >
                View in Ontology
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        );
    }
  };

  if (embedded) {
    return (
      <div className="h-full flex flex-col bg-zinc-950">
        {renderStepContent()}
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="w-full max-w-5xl h-[80vh] bg-zinc-950 rounded-2xl border border-zinc-800 shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-gradient-to-br from-blue-500/20 to-purple-500/20">
              <Database className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-zinc-100">Data Ingestion Hub</h1>
              <p className="text-sm text-zinc-500">Import spreadsheets into the ontology</p>
            </div>
          </div>
          
          <button
            onClick={onComplete}
            className="p-2 rounded-lg hover:bg-zinc-800 transition-colors"
          >
            <X className="w-5 h-5 text-zinc-400" />
          </button>
        </div>

        {/* Step Indicator */}
        <div className="flex items-center justify-center gap-2 p-4 border-b border-zinc-800 bg-zinc-900/50">
          {steps.map((step, index) => {
            const StepIcon = step.icon;
            const isActive = step.id === currentStep;
            const isPast = steps.findIndex(s => s.id === currentStep) > index;
            
            return (
              <React.Fragment key={step.id}>
                {index > 0 && (
                  <div className={`w-12 h-0.5 ${isPast ? 'bg-blue-500' : 'bg-zinc-700'}`} />
                )}
                <button
                  onClick={() => {
                    if (isPast) setCurrentStep(step.id);
                  }}
                  disabled={!isPast && !isActive}
                  className={`
                    flex items-center gap-2 px-4 py-2 rounded-lg transition-colors
                    ${isActive ? 'bg-blue-600 text-white' : 
                      isPast ? 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700' : 
                      'bg-zinc-900 text-zinc-600 cursor-not-allowed'}
                  `}
                >
                  <StepIcon className="w-4 h-4" />
                  <span className="text-sm font-medium">{step.label}</span>
                </button>
              </React.Fragment>
            );
          })}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
              className="h-full"
            >
              {renderStepContent()}
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
};

export default DataIngestionHub;
