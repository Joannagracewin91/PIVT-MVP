import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { springConfig } from '@/lib/animations';
import { 
  Play, Pause, RotateCcw, ChevronRight, CheckCircle2, 
  Circle, FileText, Users, DollarSign, Layers, Upload,
  Eye, Settings, Zap, ArrowRight
} from 'lucide-react';
import { PROJECT_ATLAS, PROJECT_BEACON, PROJECT_CIPHER } from '@/stores/enhancedDemoData';

interface DemoModeCoverProps {
  selectedDeal: string;
  onSelectDeal: (dealId: string) => void;
  formatAmount: (n: number) => string;
  statusColor: (status: string) => string;
  onNavigate?: (section: string) => void;
}

const allDeals = [PROJECT_ATLAS, PROJECT_BEACON, PROJECT_CIPHER];

// Demo steps
const demoSteps = [
  { 
    id: 'upload', 
    title: 'Document Upload', 
    description: 'Upload deal documents for AI-powered extraction',
    icon: Upload,
    section: 'ingest',
    duration: '2 min'
  },
  { 
    id: 'extract', 
    title: 'Data Extraction', 
    description: 'AI extracts parties, terms, and key data points',
    icon: FileText,
    section: 'documents',
    duration: '3 min'
  },
  { 
    id: 'parties', 
    title: 'Party Verification', 
    description: 'Verify stakeholders and complete KYC checks',
    icon: Users,
    section: 'stakeholders',
    duration: '2 min'
  },
  { 
    id: 'waterfall', 
    title: 'Waterfall Setup', 
    description: 'Configure distribution tiers and calculations',
    icon: Layers,
    section: 'waterfall-calc',
    duration: '3 min'
  },
  { 
    id: 'payment', 
    title: 'Payment Execution', 
    description: 'Review and execute disbursements',
    icon: DollarSign,
    section: 'payments-mgmt',
    duration: '2 min'
  },
];

export const DemoModeCover: React.FC<DemoModeCoverProps> = ({
  selectedDeal,
  onSelectDeal,
  formatAmount,
  statusColor,
  onNavigate,
}) => {
  const [activeDeal, setActiveDeal] = useState<string>('atlas');
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [completedSteps, setCompletedSteps] = useState<string[]>([]);

  const currentDeal = allDeals.find(d => d.code.toLowerCase() === activeDeal) || PROJECT_ATLAS;

  const handleStepClick = (stepIndex: number) => {
    setCurrentStep(stepIndex);
    const step = demoSteps[stepIndex];
    onNavigate?.(step.section);
  };

  const handlePlayPause = () => {
    setIsPlaying(!isPlaying);
    if (!isPlaying) {
      // Auto-advance simulation
      const interval = setInterval(() => {
        setCurrentStep(prev => {
          if (prev < demoSteps.length - 1) {
            setCompletedSteps(completed => [...completed, demoSteps[prev].id]);
            return prev + 1;
          }
          clearInterval(interval);
          setIsPlaying(false);
          return prev;
        });
      }, 3000);
    }
  };

  const handleReset = () => {
    setCurrentStep(0);
    setCompletedSteps([]);
    setIsPlaying(false);
  };

  const progress = ((completedSteps.length) / demoSteps.length) * 100;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-black">Demo Mode</h1>
          <p className="text-black/60 mt-1">
            Interactive walkthrough of PIVT platform capabilities
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={handleReset}
            className="flex items-center gap-2 px-4 py-2.5 bg-white border border-black/10 rounded-xl text-sm font-medium hover:bg-black/5 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            Reset
          </button>
          <button 
            onClick={handlePlayPause}
            className="flex items-center gap-2 px-4 py-2.5 bg-black text-white rounded-xl text-sm font-medium hover:bg-black/90 transition-colors"
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {isPlaying ? 'Pause' : 'Start Demo'}
          </button>
        </div>
      </div>

      {/* Deal Selector */}
      <div className="flex gap-3">
        {allDeals.map(deal => (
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
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-black/50">{deal.type}</span>
              <span className={`text-xs px-2 py-0.5 rounded-full ${
                deal.status === 'active' ? 'bg-green-100 text-green-700' :
                deal.status === 'ready' ? 'bg-blue-100 text-blue-700' :
                'bg-amber-100 text-amber-700'
              }`}>
                {deal.status}
              </span>
            </div>
            <h3 className="text-lg font-semibold text-black text-left">{deal.name}</h3>
            <p className="text-sm text-black/60 text-left">{formatAmount(deal.totalValue)}</p>
          </motion.button>
        ))}
      </div>

      {/* Progress Bar */}
      <div className="bg-white rounded-xl p-4 border border-black/5">
        <div className="flex items-center justify-between mb-2">
          <p className="text-sm font-medium text-black">Demo Progress</p>
          <p className="text-sm text-black/60">{completedSteps.length}/{demoSteps.length} steps</p>
        </div>
        <div className="h-2 bg-black/5 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-green-500 rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={springConfig.standard}
          />
        </div>
      </div>

      {/* Demo Steps */}
      <div className="grid grid-cols-2 gap-6">
        {/* Step List */}
        <div className="bg-white rounded-2xl p-6 border border-black/5">
          <h3 className="text-lg font-semibold text-black mb-4">Demo Steps</h3>
          <div className="space-y-3">
            {demoSteps.map((step, idx) => {
              const isCompleted = completedSteps.includes(step.id);
              const isCurrent = idx === currentStep;
              return (
                <motion.button
                  key={step.id}
                  onClick={() => handleStepClick(idx)}
                  className={`w-full flex items-center gap-4 p-4 rounded-xl transition-all ${
                    isCurrent ? 'bg-black text-white' :
                    isCompleted ? 'bg-green-50 border border-green-200' :
                    'bg-black/[0.02] hover:bg-black/5'
                  }`}
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    isCurrent ? 'bg-white/20' :
                    isCompleted ? 'bg-green-100' :
                    'bg-black/5'
                  }`}>
                    {isCompleted ? (
                      <CheckCircle2 className="w-5 h-5 text-green-600" />
                    ) : (
                      <step.icon className={`w-5 h-5 ${isCurrent ? 'text-white' : 'text-black/60'}`} />
                    )}
                  </div>
                  <div className="flex-1 text-left">
                    <p className={`text-sm font-medium ${isCurrent ? 'text-white' : 'text-black'}`}>
                      {step.title}
                    </p>
                    <p className={`text-xs ${isCurrent ? 'text-white/70' : 'text-black/50'}`}>
                      {step.description}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs ${isCurrent ? 'text-white/70' : 'text-black/50'}`}>
                      {step.duration}
                    </span>
                    <ChevronRight className={`w-4 h-4 ${isCurrent ? 'text-white/50' : 'text-black/30'}`} />
                  </div>
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Current Step Detail */}
        <div className="space-y-6">
          {/* Step Preview */}
          <div className="bg-white rounded-2xl p-6 border border-black/5">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-xl bg-black flex items-center justify-center">
                {React.createElement(demoSteps[currentStep].icon, { className: 'w-6 h-6 text-white' })}
              </div>
              <div>
                <h3 className="text-lg font-semibold text-black">{demoSteps[currentStep].title}</h3>
                <p className="text-sm text-black/60">{demoSteps[currentStep].description}</p>
              </div>
            </div>
            
            {/* Step-specific content */}
            <div className="p-4 bg-black/[0.02] rounded-xl">
              {currentStep === 0 && (
                <div className="space-y-3">
                  <p className="text-sm text-black/70">Upload documents for {currentDeal.name}:</p>
                  <div className="flex flex-wrap gap-2">
                    {currentDeal.documents.slice(0, 5).map(doc => (
                      <span key={doc.id} className="text-xs px-2 py-1 bg-white rounded-lg border border-black/10">
                        {doc.name}
                      </span>
                    ))}
                    <span className="text-xs px-2 py-1 text-black/50">
                      +{currentDeal.documents.length - 5} more
                    </span>
                  </div>
                </div>
              )}
              {currentStep === 1 && (
                <div className="space-y-3">
                  <p className="text-sm text-black/70">AI will extract:</p>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="p-2 bg-white rounded-lg border border-black/10">
                      <p className="text-xs text-black/50">Parties</p>
                      <p className="text-sm font-medium text-black">{currentDeal.parties.length}</p>
                    </div>
                    <div className="p-2 bg-white rounded-lg border border-black/10">
                      <p className="text-xs text-black/50">Documents</p>
                      <p className="text-sm font-medium text-black">{currentDeal.documents.length}</p>
                    </div>
                  </div>
                </div>
              )}
              {currentStep === 2 && (
                <div className="space-y-3">
                  <p className="text-sm text-black/70">Parties requiring verification:</p>
                  <div className="space-y-2">
                    {currentDeal.parties.slice(0, 3).map(party => (
                      <div key={party.id} className="flex items-center justify-between p-2 bg-white rounded-lg border border-black/10">
                        <span className="text-sm text-black">{party.name}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${
                          party.kycStatus === 'verified' ? 'bg-green-100 text-green-700' :
                          'bg-amber-100 text-amber-700'
                        }`}>
                          {party.kycStatus}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {currentStep === 3 && (
                <div className="space-y-3">
                  <p className="text-sm text-black/70">Waterfall tiers to configure:</p>
                  <div className="space-y-2">
                    {currentDeal.waterfall.slice(0, 3).map(tier => (
                      <div key={tier.id} className="flex items-center justify-between p-2 bg-white rounded-lg border border-black/10">
                        <span className="text-sm text-black">{tier.name}</span>
                        <span className="text-sm font-medium text-black">{formatAmount(tier.amount)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {currentStep === 4 && (
                <div className="space-y-3">
                  <p className="text-sm text-black/70">Ready for disbursement:</p>
                  <div className="p-4 bg-white rounded-lg border border-black/10 text-center">
                    <p className="text-2xl font-semibold text-black pivt-financial-number">
                      {formatAmount(currentDeal.readyToDisburse)}
                    </p>
                    <p className="text-xs text-black/50 mt-1">
                      {currentDeal.readyPercentage}% of total value
                    </p>
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={() => onNavigate?.(demoSteps[currentStep].section)}
              className="w-full mt-4 flex items-center justify-center gap-2 px-4 py-3 bg-black text-white rounded-xl text-sm font-medium hover:bg-black/90 transition-colors"
            >
              <Eye className="w-4 h-4" />
              View in Platform
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Deal Stats */}
          <div className="bg-white rounded-2xl p-6 border border-black/5">
            <h3 className="text-lg font-semibold text-black mb-4">Demo Deal Stats</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-black/[0.02] rounded-xl">
                <p className="text-xs text-black/50">Total Value</p>
                <p className="text-lg font-semibold text-black pivt-financial-number">
                  {formatAmount(currentDeal.totalValue)}
                </p>
              </div>
              <div className="p-3 bg-black/[0.02] rounded-xl">
                <p className="text-xs text-black/50">Parties</p>
                <p className="text-lg font-semibold text-black">{currentDeal.parties.length}</p>
              </div>
              <div className="p-3 bg-black/[0.02] rounded-xl">
                <p className="text-xs text-black/50">Documents</p>
                <p className="text-lg font-semibold text-black">{currentDeal.documents.length}</p>
              </div>
              <div className="p-3 bg-black/[0.02] rounded-xl">
                <p className="text-xs text-black/50">Waterfall Tiers</p>
                <p className="text-lg font-semibold text-black">{currentDeal.waterfall.length}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DemoModeCover;
