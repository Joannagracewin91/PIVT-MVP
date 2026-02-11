/**
 * Scale Test Dashboard
 * Run and monitor scale tests with 500-50,000 stakeholders
 */

import React, { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play, Pause, RotateCcw, Download, CheckCircle, XCircle,
  AlertTriangle, Clock, Zap, Database, Users, TrendingUp,
  BarChart3, Activity, Timer, Server, Cpu, HardDrive
} from 'lucide-react';
import { 
  generateScaleTestData, 
  SCALE_TEST_TIERS, 
  PERFORMANCE_TARGETS,
  type ScaleTestResult,
  type Stakeholder
} from '@/lib/scaleTestSeed';
import { VirtualStakeholderTable } from '@/components/scale/VirtualStakeholderTable';

// Performance metric card
const MetricCard: React.FC<{
  label: string;
  value: string | number;
  target?: number;
  unit?: string;
  icon: React.ReactNode;
  status?: 'pass' | 'fail' | 'warning';
}> = ({ label, value, target, unit, icon, status }) => {
  const statusColors = {
    pass: 'border-green-500/50 bg-green-500/10',
    fail: 'border-red-500/50 bg-red-500/10',
    warning: 'border-amber-500/50 bg-amber-500/10',
  };
  
  return (
    <div className={`p-4 rounded-xl border ${status ? statusColors[status] : 'border-slate-700 bg-slate-800/50'}`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-slate-400 text-sm">{label}</span>
        <span className={`${status === 'pass' ? 'text-green-400' : status === 'fail' ? 'text-red-400' : 'text-slate-400'}`}>
          {icon}
        </span>
      </div>
      <div className="flex items-baseline gap-1">
        <span className="text-2xl font-bold text-white">{value}</span>
        {unit && <span className="text-slate-400 text-sm">{unit}</span>}
      </div>
      {target && (
        <div className="mt-1 text-xs text-slate-500">
          Target: {target}{unit}
        </div>
      )}
    </div>
  );
};

// Progress bar with animation
const ProgressBar: React.FC<{ progress: number; label: string }> = ({ progress, label }) => (
  <div className="space-y-1">
    <div className="flex justify-between text-sm">
      <span className="text-slate-400">{label}</span>
      <span className="text-white font-medium">{Math.round(progress)}%</span>
    </div>
    <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
      <motion.div
        className="h-full bg-gradient-to-r from-blue-500 to-cyan-500"
        initial={{ width: 0 }}
        animate={{ width: `${progress}%` }}
        transition={{ duration: 0.5 }}
      />
    </div>
  </div>
);

// Test tier button
const TierButton: React.FC<{
  tier: { count: number; name: string };
  selected: boolean;
  onClick: () => void;
  disabled?: boolean;
}> = ({ tier, selected, onClick, disabled }) => (
  <button
    onClick={onClick}
    disabled={disabled}
    className={`p-4 rounded-xl border transition-all ${
      selected
        ? 'border-blue-500 bg-blue-500/20 text-white'
        : 'border-slate-700 bg-slate-800/50 text-slate-400 hover:border-slate-600 hover:text-white'
    } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
  >
    <div className="text-2xl font-bold mb-1">{tier.count.toLocaleString()}</div>
    <div className="text-sm">{tier.name}</div>
  </button>
);

export const ScaleTestDashboard: React.FC = () => {
  const [selectedTier, setSelectedTier] = useState<number>(500);
  const [isRunning, setIsRunning] = useState(false);
  const [testResult, setTestResult] = useState<ScaleTestResult | null>(null);
  const [progress, setProgress] = useState(0);
  const [benchmarks, setBenchmarks] = useState<Record<string, number>>({});
  const [selectedStakeholder, setSelectedStakeholder] = useState<Stakeholder | null>(null);
  
  // Run scale test
  const runScaleTest = useCallback(async () => {
    setIsRunning(true);
    setProgress(0);
    setTestResult(null);
    setBenchmarks({});
    
    // Simulate progress for UX
    const progressInterval = setInterval(() => {
      setProgress(p => Math.min(p + Math.random() * 15, 90));
    }, 200);
    
    try {
      // Generate test data
      const startGen = performance.now();
      const result = generateScaleTestData(selectedTier, `Scale Test - ${selectedTier} Stakeholders`);
      const genTime = performance.now() - startGen;
      
      // Run benchmarks
      const newBenchmarks: Record<string, number> = {
        generation: genTime,
      };
      
      // Benchmark: Filter/search
      const startFilter = performance.now();
      const filtered = result.stakeholders.filter(s => 
        s.legalName.toLowerCase().includes('a') || s.taxFormStatus === 'verified'
      );
      newBenchmarks.filter = performance.now() - startFilter;
      
      // Benchmark: Sort
      const startSort = performance.now();
      const sorted = [...result.stakeholders].sort((a, b) => b.payoutCents - a.payoutCents);
      newBenchmarks.sort = performance.now() - startSort;
      
      // Benchmark: Aggregate calculations
      const startAgg = performance.now();
      const totalPayout = result.stakeholders.reduce((sum, s) => sum + s.payoutCents, 0);
      const verifiedCount = result.stakeholders.filter(s => s.taxFormStatus === 'verified').length;
      newBenchmarks.aggregate = performance.now() - startAgg;
      
      // Benchmark: Waterfall calculation (simulated)
      const startWaterfall = performance.now();
      // Simulate waterfall by iterating through security classes
      for (const sc of result.securityClasses) {
        const holders = result.stakeholders.filter(s => s.securityClassId === sc.id);
        const totalShares = holders.reduce((sum, h) => sum + h.shares, 0);
        // Calculate per-share amount
        const perShare = totalShares > 0 ? Math.floor(totalPayout * 0.8 / totalShares) : 0;
      }
      newBenchmarks.waterfall = performance.now() - startWaterfall;
      
      // Benchmark: CSV export (simulated)
      const startExport = performance.now();
      const csvRows = result.stakeholders.map(s => 
        `${s.legalName},${s.email},${s.entityType},${s.payoutCents},${s.taxFormStatus},${s.wireStatus}`
      );
      const csvContent = csvRows.join('\n');
      newBenchmarks.csvExport = performance.now() - startExport;
      
      setBenchmarks(newBenchmarks);
      setTestResult(result);
      setProgress(100);
      
    } catch (error) {
      console.error('Scale test failed:', error);
    } finally {
      clearInterval(progressInterval);
      setIsRunning(false);
    }
  }, [selectedTier]);
  
  // Get performance status
  const getPerformanceStatus = (metric: string, value: number): 'pass' | 'fail' | 'warning' => {
    const targets: Record<string, Record<number, number>> = {
      generation: { 500: 1000, 2000: 3000, 10000: 10000, 50000: 60000 },
      filter: { 500: 50, 2000: 100, 10000: 500, 50000: 2000 },
      sort: { 500: 50, 2000: 100, 10000: 500, 50000: 2000 },
      waterfall: { 500: 1000, 2000: 3000, 10000: 10000, 50000: 60000 },
      csvExport: { 500: 500, 2000: 2000, 10000: 10000, 50000: 60000 },
    };
    
    const target = targets[metric]?.[selectedTier] || 1000;
    if (value <= target) return 'pass';
    if (value <= target * 1.5) return 'warning';
    return 'fail';
  };
  
  // Export test results
  const exportResults = () => {
    if (!testResult) return;
    
    const report = {
      timestamp: new Date().toISOString(),
      tier: selectedTier,
      summary: testResult.summary,
      performance: testResult.performanceMetrics,
      benchmarks,
    };
    
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `scale-test-${selectedTier}-${Date.now()}.json`;
    a.click();
  };
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white flex items-center gap-3">
              <Zap className="w-8 h-8 text-yellow-400" />
              Scale Test Dashboard
            </h1>
            <p className="text-slate-400 mt-1">
              Test PIVT performance with 500 to 50,000 stakeholders
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            {testResult && (
              <button
                onClick={exportResults}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Export Results
              </button>
            )}
            <button
              onClick={runScaleTest}
              disabled={isRunning}
              className={`px-6 py-2 rounded-lg flex items-center gap-2 font-medium ${
                isRunning
                  ? 'bg-slate-700 text-slate-400 cursor-not-allowed'
                  : 'bg-blue-600 hover:bg-blue-500 text-white'
              }`}
            >
              {isRunning ? (
                <>
                  <Activity className="w-4 h-4 animate-pulse" />
                  Running...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  Run Test
                </>
              )}
            </button>
          </div>
        </div>
        
        {/* Tier Selection */}
        <div className="bg-slate-800/50 rounded-xl border border-slate-700 p-6">
          <h2 className="text-lg font-semibold text-white mb-4">Select Test Tier</h2>
          <div className="grid grid-cols-4 gap-4">
            {Object.values(SCALE_TEST_TIERS).map((tier) => (
              <TierButton
                key={tier.count}
                tier={tier}
                selected={selectedTier === tier.count}
                onClick={() => setSelectedTier(tier.count)}
                disabled={isRunning}
              />
            ))}
          </div>
        </div>
        
        {/* Progress */}
        <AnimatePresence>
          {isRunning && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="bg-slate-800/50 rounded-xl border border-slate-700 p-6"
            >
              <ProgressBar progress={progress} label="Generating test data..." />
            </motion.div>
          )}
        </AnimatePresence>
        
        {/* Results */}
        {testResult && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            {/* Summary Stats */}
            <div className="grid grid-cols-4 gap-4">
              <MetricCard
                label="Total Stakeholders"
                value={testResult.summary.totalStakeholders.toLocaleString()}
                icon={<Users className="w-5 h-5" />}
              />
              <MetricCard
                label="Verified"
                value={testResult.summary.verifiedCount.toLocaleString()}
                icon={<CheckCircle className="w-5 h-5" />}
                status="pass"
              />
              <MetricCard
                label="Missing Tax Forms"
                value={testResult.summary.missingTaxCount.toLocaleString()}
                icon={<AlertTriangle className="w-5 h-5" />}
                status={testResult.summary.missingTaxCount > 0 ? 'warning' : 'pass'}
              />
              <MetricCard
                label="Wire Alerts"
                value={testResult.summary.alertCount.toLocaleString()}
                icon={<AlertTriangle className="w-5 h-5" />}
                status={testResult.summary.alertCount > 0 ? 'warning' : 'pass'}
              />
            </div>
            
            {/* Performance Benchmarks */}
            <div className="bg-slate-800/50 rounded-xl border border-slate-700 p-6">
              <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <Timer className="w-5 h-5 text-blue-400" />
                Performance Benchmarks
              </h2>
              <div className="grid grid-cols-5 gap-4">
                <MetricCard
                  label="Data Generation"
                  value={Math.round(benchmarks.generation || 0)}
                  unit="ms"
                  icon={<Database className="w-5 h-5" />}
                  status={getPerformanceStatus('generation', benchmarks.generation || 0)}
                />
                <MetricCard
                  label="Filter/Search"
                  value={Math.round(benchmarks.filter || 0)}
                  unit="ms"
                  icon={<Activity className="w-5 h-5" />}
                  status={getPerformanceStatus('filter', benchmarks.filter || 0)}
                />
                <MetricCard
                  label="Sort"
                  value={Math.round(benchmarks.sort || 0)}
                  unit="ms"
                  icon={<BarChart3 className="w-5 h-5" />}
                  status={getPerformanceStatus('sort', benchmarks.sort || 0)}
                />
                <MetricCard
                  label="Waterfall Calc"
                  value={Math.round(benchmarks.waterfall || 0)}
                  unit="ms"
                  icon={<TrendingUp className="w-5 h-5" />}
                  status={getPerformanceStatus('waterfall', benchmarks.waterfall || 0)}
                />
                <MetricCard
                  label="CSV Export"
                  value={Math.round(benchmarks.csvExport || 0)}
                  unit="ms"
                  icon={<Download className="w-5 h-5" />}
                  status={getPerformanceStatus('csvExport', benchmarks.csvExport || 0)}
                />
              </div>
              
              {/* Throughput */}
              <div className="mt-4 p-4 bg-slate-900/50 rounded-lg">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Generation Throughput</span>
                  <span className="text-2xl font-bold text-green-400">
                    {testResult.performanceMetrics.stakeholdersPerSecond.toLocaleString()} stakeholders/sec
                  </span>
                </div>
              </div>
            </div>
            
            {/* Funds Flow Summary */}
            <div className="bg-slate-800/50 rounded-xl border border-slate-700 p-6">
              <h2 className="text-lg font-semibold text-white mb-4">Funds Flow Summary</h2>
              <div className="grid grid-cols-3 gap-4">
                <div className="p-4 bg-green-500/10 border border-green-500/30 rounded-lg">
                  <div className="text-sm text-green-400 mb-1">Total Sources</div>
                  <div className="text-2xl font-bold text-white">
                    ${(testResult.summary.totalSourcesCents / 100).toLocaleString()}
                  </div>
                </div>
                <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-lg">
                  <div className="text-sm text-red-400 mb-1">Total Uses</div>
                  <div className="text-2xl font-bold text-white">
                    ${(testResult.summary.totalUsesCents / 100).toLocaleString()}
                  </div>
                </div>
                <div className={`p-4 rounded-lg ${
                  testResult.summary.isBalanced 
                    ? 'bg-green-500/10 border border-green-500/30' 
                    : 'bg-red-500/10 border border-red-500/30'
                }`}>
                  <div className="text-sm text-slate-400 mb-1">Balance Status</div>
                  <div className="flex items-center gap-2">
                    {testResult.summary.isBalanced ? (
                      <>
                        <CheckCircle className="w-6 h-6 text-green-400" />
                        <span className="text-xl font-bold text-green-400">Balanced</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-6 h-6 text-red-400" />
                        <span className="text-xl font-bold text-red-400">Imbalanced</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
            
            {/* Stakeholder Table */}
            <div>
              <h2 className="text-lg font-semibold text-white mb-4">
                Stakeholders ({testResult.stakeholders.length.toLocaleString()})
              </h2>
              <VirtualStakeholderTable
                stakeholders={testResult.stakeholders}
                onSelectStakeholder={setSelectedStakeholder}
                onBulkAction={(action, ids) => {
                  console.log(`Bulk action: ${action} on ${ids.length} stakeholders`);
                }}
              />
            </div>
          </motion.div>
        )}
        
        {/* Empty state */}
        {!testResult && !isRunning && (
          <div className="bg-slate-800/50 rounded-xl border border-slate-700 p-12 text-center">
            <Database className="w-16 h-16 text-slate-600 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-white mb-2">No Test Results</h3>
            <p className="text-slate-400 mb-6">
              Select a test tier and click "Run Test" to generate scale test data
            </p>
            <button
              onClick={runScaleTest}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-medium"
            >
              Run Your First Test
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ScaleTestDashboard;
