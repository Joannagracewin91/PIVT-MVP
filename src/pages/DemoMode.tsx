/**
 * PIVT Demo Mode Page
 * Interactive demo with pre-loaded deal and guided walkthrough
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Play,
  Pause,
  SkipForward,
  RotateCcw,
  Clock,
  Zap,
  AlertTriangle,
  CheckCircle2,
  Users,
  FileText,
  DollarSign,
  ArrowRight,
  X,
  ChevronRight,
  Sparkles,
  Timer,
  TrendingUp,
  Shield,
  MessageSquare,
} from 'lucide-react';
import {
  DEMO_DEAL,
  DEMO_STAKEHOLDERS,
  DEMO_DISCREPANCIES,
  DEMO_FILES,
  DEMO_WALKTHROUGH,
  TIME_COMPARISON,
  WalkthroughStep,
} from '@/lib/demo/demoData';
import { useDataIngestionStore } from '@/stores/dataIngestionStore';
import { useDiscrepancyStore } from '@/stores/discrepancyStore';
import { DiscrepancyDetector } from '@/components/discrepancy';
import { NewtonChatPanel } from '@/components/newton';

const DemoMode: React.FC = () => {
  const navigate = useNavigate();
  const [isWalkthroughActive, setIsWalkthroughActive] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [showNewton, setShowNewton] = useState(false);
  const [demoLoaded, setDemoLoaded] = useState(false);
  const [processingTime, setProcessingTime] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  
  const dataStore = useDataIngestionStore();
  const discrepancyStore = useDiscrepancyStore();

  // Load demo data
  useEffect(() => {
    if (!demoLoaded) {
      loadDemoData();
    }
  }, [demoLoaded]);

  const loadDemoData = async () => {
    setIsProcessing(true);
    setProcessingTime(0);
    
    // Simulate processing time
    const startTime = Date.now();
    const interval = setInterval(() => {
      setProcessingTime((Date.now() - startTime) / 1000);
    }, 100);

    // Load files
    for (const file of DEMO_FILES) {
      dataStore.addFile({
        id: file.id,
        name: file.name,
        type: file.type,
        size: file.size,
        uploadedAt: file.uploadedAt,
      });
      dataStore.updateFileStatus(file.id, 'processed', file.category);
    }

    // Load stakeholders
    for (const stakeholder of DEMO_STAKEHOLDERS) {
      dataStore.addEntity(stakeholder);
    }

    // Load discrepancies
    for (const discrepancy of DEMO_DISCREPANCIES) {
      discrepancyStore.addDiscrepancy(discrepancy);
    }

    // Simulate realistic processing delay
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    clearInterval(interval);
    setProcessingTime(47); // Final time
    setIsProcessing(false);
    setDemoLoaded(true);
  };

  const resetDemo = () => {
    dataStore.clearAll();
    discrepancyStore.clearAll();
    setDemoLoaded(false);
    setCurrentStep(0);
    setIsWalkthroughActive(false);
  };

  const startWalkthrough = () => {
    setIsWalkthroughActive(true);
    setCurrentStep(0);
  };

  const nextStep = () => {
    if (currentStep < DEMO_WALKTHROUGH.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      setIsWalkthroughActive(false);
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  // Calculate stats
  const stats = discrepancyStore.getStats();
  const verifiedStakeholders = DEMO_STAKEHOLDERS.filter(s => s.status === 'verified').length;
  const totalPayments = DEMO_STAKEHOLDERS.reduce((sum, s) => sum + (s.data.payment_amount || 0), 0);

  // Current walkthrough step
  const currentWalkthroughStep = DEMO_WALKTHROUGH[currentStep];

  return (
    <div className="min-h-screen bg-zinc-950">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-zinc-950/90 backdrop-blur-lg border-b border-zinc-800">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-white" />
                </div>
                <span className="text-xl font-bold text-zinc-100">PIVT</span>
                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 text-xs font-medium">
                  DEMO MODE
                </span>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              {!isWalkthroughActive ? (
                <button
                  onClick={startWalkthrough}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white transition-colors"
                >
                  <Play className="w-4 h-4" />
                  Start Guided Tour
                </button>
              ) : (
                <button
                  onClick={() => setIsWalkthroughActive(false)}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-700 hover:bg-zinc-600 text-zinc-300 transition-colors"
                >
                  <Pause className="w-4 h-4" />
                  Pause Tour
                </button>
              )}
              
              <button
                onClick={resetDemo}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                Reset
              </button>
              
              <button
                onClick={() => navigate('/deal-command')}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition-colors"
              >
                Try with Your Data
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Deal Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-zinc-100 mb-2">{DEMO_DEAL.name}</h1>
          <p className="text-zinc-400">
            {DEMO_DEAL.buyer} acquiring {DEMO_DEAL.seller} • ${(DEMO_DEAL.purchasePrice / 1000000).toFixed(0)}M transaction
          </p>
        </div>

        {/* Time Comparison Banner */}
        <div id="time-comparison" className="mb-8 p-6 rounded-2xl bg-gradient-to-r from-blue-500/20 via-purple-500/20 to-emerald-500/20 border border-zinc-800">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-red-500/20 flex items-center justify-center">
                  <Clock className="w-6 h-6 text-red-400" />
                </div>
                <div>
                  <div className="text-sm text-zinc-500">Manual Review</div>
                  <div className="text-2xl font-bold text-red-400">{TIME_COMPARISON.manual.time}</div>
                </div>
              </div>
              
              <div className="text-4xl text-zinc-600">→</div>
              
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-emerald-500/20 flex items-center justify-center">
                  <Zap className="w-6 h-6 text-emerald-400" />
                </div>
                <div>
                  <div className="text-sm text-zinc-500">PIVT</div>
                  <div className="text-2xl font-bold text-emerald-400">
                    {isProcessing ? `${processingTime.toFixed(1)}s` : TIME_COMPARISON.pivt.time}
                  </div>
                </div>
              </div>
            </div>
            
            <div className="text-right">
              <div className="text-sm text-zinc-500">Time Saved</div>
              <div className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400">
                {TIME_COMPARISON.savings.percentage}%
              </div>
              <div className="text-sm text-zinc-500">
                {TIME_COMPARISON.savings.annualHoursSaved} hours/year at {TIME_COMPARISON.savings.dealsPerYear} deals
              </div>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div id="deal-stats" className="grid grid-cols-4 gap-4 mb-8">
          <div className="p-4 rounded-xl bg-zinc-900 border border-zinc-800">
            <div className="flex items-center gap-2 text-zinc-400 text-sm mb-2">
              <Users className="w-4 h-4" />
              Stakeholders
            </div>
            <div className="text-2xl font-bold text-zinc-100">
              {verifiedStakeholders}
              <span className="text-sm font-normal text-zinc-500">/{DEMO_STAKEHOLDERS.length}</span>
            </div>
            <div className="text-xs text-emerald-400 mt-1">
              {Math.round((verifiedStakeholders / DEMO_STAKEHOLDERS.length) * 100)}% verified
            </div>
          </div>
          
          <div className="p-4 rounded-xl bg-zinc-900 border border-zinc-800">
            <div className="flex items-center gap-2 text-zinc-400 text-sm mb-2">
              <DollarSign className="w-4 h-4" />
              Total Payments
            </div>
            <div className="text-2xl font-bold text-zinc-100">
              ${(totalPayments / 1000000).toFixed(1)}M
            </div>
            <div className="text-xs text-zinc-500 mt-1">
              {DEMO_STAKEHOLDERS.length} recipients
            </div>
          </div>
          
          <div className="p-4 rounded-xl bg-zinc-900 border border-zinc-800">
            <div className="flex items-center gap-2 text-zinc-400 text-sm mb-2">
              <FileText className="w-4 h-4" />
              Documents
            </div>
            <div className="text-2xl font-bold text-zinc-100">
              {DEMO_FILES.length}
            </div>
            <div className="text-xs text-emerald-400 mt-1">
              All processed
            </div>
          </div>
          
          <div className="p-4 rounded-xl bg-zinc-900 border border-zinc-800">
            <div className="flex items-center gap-2 text-zinc-400 text-sm mb-2">
              <AlertTriangle className="w-4 h-4" />
              Discrepancies
            </div>
            <div className="text-2xl font-bold text-zinc-100">
              {stats.total}
            </div>
            <div className="text-xs text-red-400 mt-1">
              {stats.critical} critical, {stats.high} high
            </div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-3 gap-6">
          {/* Discrepancy List */}
          <div id="discrepancy-list" className="col-span-2">
            <div className="bg-zinc-900 rounded-2xl border border-zinc-800 overflow-hidden">
              <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
                <h2 className="font-semibold text-zinc-100">Detected Discrepancies</h2>
                <span className="px-2 py-1 rounded-full bg-red-500/20 text-red-400 text-xs">
                  {stats.critical + stats.high} require attention
                </span>
              </div>
              
              <div className="divide-y divide-zinc-800">
                {DEMO_DISCREPANCIES.map((disc, index) => (
                  <div
                    key={disc.id}
                    className={`p-4 hover:bg-zinc-800/50 transition-colors ${
                      disc.category === 'bank_inconsistency' ? 'discrepancy-critical' :
                      disc.category === 'name_mismatch' ? 'discrepancy-name-mismatch' :
                      disc.category === 'waterfall_error' ? 'discrepancy-waterfall' : ''
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`w-2 h-2 rounded-full mt-2 ${
                        disc.severity === 'critical' ? 'bg-red-500' :
                        disc.severity === 'high' ? 'bg-orange-500' :
                        disc.severity === 'medium' ? 'bg-yellow-500' :
                        'bg-zinc-500'
                      }`} />
                      
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium text-zinc-100">{disc.title}</span>
                          <span className={`px-2 py-0.5 rounded text-xs ${
                            disc.severity === 'critical' ? 'bg-red-500/20 text-red-400' :
                            disc.severity === 'high' ? 'bg-orange-500/20 text-orange-400' :
                            disc.severity === 'medium' ? 'bg-yellow-500/20 text-yellow-400' :
                            'bg-zinc-500/20 text-zinc-400'
                          }`}>
                            {disc.severity}
                          </span>
                        </div>
                        <p className="text-sm text-zinc-400 mb-2">{disc.description}</p>
                        <div className="flex items-center gap-4 text-xs text-zinc-500">
                          <span>Expected: <code className="text-emerald-400">{disc.expectedValue}</code></span>
                          <span>Found: <code className="text-red-400">{disc.actualValue}</code></span>
                        </div>
                      </div>
                      
                      <button className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-sm transition-colors">
                        Resolve
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* NEWTON Quick Access */}
            <div id="newton-chat" className="bg-zinc-900 rounded-2xl border border-zinc-800 p-4">
              <div className="flex items-center gap-2 mb-3">
                <MessageSquare className="w-5 h-5 text-blue-400" />
                <h3 className="font-semibold text-zinc-100">Ask NEWTON</h3>
              </div>
              <p className="text-sm text-zinc-400 mb-3">
                Try asking: "What's blocking closing?"
              </p>
              <button
                onClick={() => setShowNewton(true)}
                className="w-full py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm transition-colors"
              >
                Open NEWTON Chat
              </button>
            </div>

            {/* Wire Export */}
            <div className="bg-zinc-900 rounded-2xl border border-zinc-800 p-4">
              <div className="flex items-center gap-2 mb-3">
                <Shield className="w-5 h-5 text-emerald-400" />
                <h3 className="font-semibold text-zinc-100">Wire Instructions</h3>
              </div>
              <p className="text-sm text-zinc-400 mb-3">
                {verifiedStakeholders} stakeholders ready for wire generation
              </p>
              <button
                id="wire-export-btn"
                onClick={() => navigate('/deal-command?tab=payments')}
                className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm transition-colors"
              >
                Generate Wire Instructions
              </button>
            </div>

            {/* Processing Steps */}
            <div className="bg-zinc-900 rounded-2xl border border-zinc-800 p-4">
              <h3 className="font-semibold text-zinc-100 mb-3">What PIVT Did</h3>
              <div className="space-y-2">
                {TIME_COMPARISON.pivt.steps.map((step, i) => (
                  <div key={i} className="flex items-center gap-2 text-sm">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                    <span className="text-zinc-400">{step}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Walkthrough Overlay */}
      {isWalkthroughActive && currentWalkthroughStep && (
        <div className="fixed inset-0 z-50 pointer-events-none">
          {/* Backdrop */}
          <div className="absolute inset-0 bg-black/60" />
          
          {/* Tooltip */}
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 pointer-events-auto">
            <div className="bg-zinc-900 rounded-2xl border border-zinc-700 p-6 max-w-md shadow-2xl">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-zinc-500">
                  Step {currentStep + 1} of {DEMO_WALKTHROUGH.length}
                </span>
                <button
                  onClick={() => setIsWalkthroughActive(false)}
                  className="p-1 rounded hover:bg-zinc-800 text-zinc-400"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              
              <h3 className="text-lg font-semibold text-zinc-100 mb-2">
                {currentWalkthroughStep.title}
              </h3>
              <p className="text-zinc-400 mb-4">
                {currentWalkthroughStep.description}
              </p>
              
              <div className="flex items-center justify-between">
                <button
                  onClick={prevStep}
                  disabled={currentStep === 0}
                  className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                
                <div className="flex gap-1">
                  {DEMO_WALKTHROUGH.map((_, i) => (
                    <div
                      key={i}
                      className={`w-2 h-2 rounded-full transition-colors ${
                        i === currentStep ? 'bg-blue-500' : 'bg-zinc-700'
                      }`}
                    />
                  ))}
                </div>
                
                <button
                  onClick={nextStep}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm transition-colors"
                >
                  {currentStep === DEMO_WALKTHROUGH.length - 1 ? 'Finish' : 'Next'}
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* NEWTON Chat Panel */}
      <NewtonChatPanel
        isOpen={showNewton}
        onClose={() => setShowNewton(false)}
        onMinimize={() => {}}
        isMinimized={false}
      />
    </div>
  );
};

export default DemoMode;
