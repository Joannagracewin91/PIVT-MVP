/**
 * PIVT Stress Test Dashboard
 * Visual interface for running and viewing stress test results
 */

import React, { useState, useCallback, useEffect } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Clock,
  Zap,
  Database,
  GitBranch,
  Activity,
  TrendingUp,
  TrendingDown,
  BarChart3,
  FileText,
  Download,
  Settings,
  ChevronDown,
  ChevronRight,
  Loader2,
} from 'lucide-react';
import {
  StressTestSuite,
  FullTestReport,
  TestSuiteResult,
  TestResult,
  StressTestConfig,
} from '../../lib/testing/stressTestSuite';
import { MockDataGenerator } from '../../lib/testing/mockDataGenerator';

// ============================================================================
// TYPES
// ============================================================================

type TestStatus = 'idle' | 'running' | 'complete' | 'error';
type Scale = 'small' | 'medium' | 'large' | 'extreme';

// ============================================================================
// SUB-COMPONENTS
// ============================================================================

const StatusBadge: React.FC<{ passed: boolean }> = ({ passed }) => (
  <span
    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
      passed
        ? 'bg-emerald-500/20 text-emerald-400'
        : 'bg-red-500/20 text-red-400'
    }`}
  >
    {passed ? (
      <>
        <CheckCircle className="w-3 h-3" />
        Passed
      </>
    ) : (
      <>
        <XCircle className="w-3 h-3" />
        Failed
      </>
    )}
  </span>
);

const MetricCard: React.FC<{
  label: string;
  value: string | number;
  icon: React.ReactNode;
  trend?: 'up' | 'down' | 'neutral';
  color?: 'blue' | 'green' | 'yellow' | 'red' | 'purple';
}> = ({ label, value, icon, trend, color = 'blue' }) => {
  const colors = {
    blue: 'from-blue-500/20 to-blue-600/10 border-blue-500/30',
    green: 'from-emerald-500/20 to-emerald-600/10 border-emerald-500/30',
    yellow: 'from-amber-500/20 to-amber-600/10 border-amber-500/30',
    red: 'from-red-500/20 to-red-600/10 border-red-500/30',
    purple: 'from-purple-500/20 to-purple-600/10 border-purple-500/30',
  };

  return (
    <div
      className={`bg-gradient-to-br ${colors[color]} border rounded-xl p-4`}
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-zinc-400 text-sm">{label}</span>
        <div className="text-zinc-500">{icon}</div>
      </div>
      <div className="flex items-end gap-2">
        <span className="text-2xl font-bold text-zinc-100">{value}</span>
        {trend && (
          <span
            className={`flex items-center text-sm ${
              trend === 'up'
                ? 'text-emerald-400'
                : trend === 'down'
                ? 'text-red-400'
                : 'text-zinc-500'
            }`}
          >
            {trend === 'up' ? (
              <TrendingUp className="w-4 h-4" />
            ) : trend === 'down' ? (
              <TrendingDown className="w-4 h-4" />
            ) : null}
          </span>
        )}
      </div>
    </div>
  );
};

const TestResultRow: React.FC<{
  result: TestResult;
  isExpanded: boolean;
  onToggle: () => void;
}> = ({ result, isExpanded, onToggle }) => (
  <div className="border border-zinc-800 rounded-lg overflow-hidden">
    <div
      className="flex items-center justify-between p-4 cursor-pointer hover:bg-zinc-800/50 transition-colors"
      onClick={onToggle}
    >
      <div className="flex items-center gap-3">
        {isExpanded ? (
          <ChevronDown className="w-4 h-4 text-zinc-500" />
        ) : (
          <ChevronRight className="w-4 h-4 text-zinc-500" />
        )}
        <span className="font-medium text-zinc-200">{result.name}</span>
        <StatusBadge passed={result.passed} />
      </div>
      <div className="flex items-center gap-4 text-sm text-zinc-400">
        <span>{result.duration.toFixed(0)}ms</span>
        {result.warnings.length > 0 && (
          <span className="flex items-center gap-1 text-amber-400">
            <AlertTriangle className="w-4 h-4" />
            {result.warnings.length}
          </span>
        )}
      </div>
    </div>

    {isExpanded && (
      <div className="border-t border-zinc-800 p-4 bg-zinc-900/50">
        {/* Metrics */}
        <div className="mb-4">
          <h4 className="text-sm font-medium text-zinc-400 mb-2">Metrics</h4>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {Object.entries(result.metrics).map(([key, value]) => (
              <div
                key={key}
                className="bg-zinc-800/50 rounded px-3 py-2"
              >
                <div className="text-xs text-zinc-500 capitalize">
                  {key.replace(/([A-Z])/g, ' $1').trim()}
                </div>
                <div className="text-sm font-medium text-zinc-200">{value}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Errors */}
        {result.errors.length > 0 && (
          <div className="mb-4">
            <h4 className="text-sm font-medium text-red-400 mb-2">Errors</h4>
            <ul className="space-y-1">
              {result.errors.map((error, idx) => (
                <li
                  key={idx}
                  className="text-sm text-red-300 bg-red-500/10 rounded px-3 py-2"
                >
                  {error}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Warnings */}
        {result.warnings.length > 0 && (
          <div>
            <h4 className="text-sm font-medium text-amber-400 mb-2">Warnings</h4>
            <ul className="space-y-1">
              {result.warnings.map((warning, idx) => (
                <li
                  key={idx}
                  className="text-sm text-amber-300 bg-amber-500/10 rounded px-3 py-2"
                >
                  {warning}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    )}
  </div>
);

const SuiteCard: React.FC<{
  suite: TestSuiteResult;
  isExpanded: boolean;
  onToggle: () => void;
}> = ({ suite, isExpanded, onToggle }) => {
  const [expandedTests, setExpandedTests] = useState<Set<string>>(new Set());

  const toggleTest = (name: string) => {
    setExpandedTests(prev => {
      const next = new Set(prev);
      if (next.has(name)) {
        next.delete(name);
      } else {
        next.add(name);
      }
      return next;
    });
  };

  const passRate = (suite.passed / suite.totalTests) * 100;

  return (
    <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl overflow-hidden">
      <div
        className="flex items-center justify-between p-4 cursor-pointer hover:bg-zinc-800/30 transition-colors"
        onClick={onToggle}
      >
        <div className="flex items-center gap-3">
          {isExpanded ? (
            <ChevronDown className="w-5 h-5 text-zinc-500" />
          ) : (
            <ChevronRight className="w-5 h-5 text-zinc-500" />
          )}
          <div>
            <h3 className="font-semibold text-zinc-100">{suite.suiteName}</h3>
            <p className="text-sm text-zinc-500">
              {suite.passed}/{suite.totalTests} tests passed
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* Pass rate bar */}
          <div className="w-32 h-2 bg-zinc-800 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-500 ${
                passRate === 100
                  ? 'bg-emerald-500'
                  : passRate >= 80
                  ? 'bg-amber-500'
                  : 'bg-red-500'
              }`}
              style={{ width: `${passRate}%` }}
            />
          </div>
          <span className="text-sm text-zinc-400 w-16 text-right">
            {passRate.toFixed(0)}%
          </span>
          <span className="text-sm text-zinc-500">
            {(suite.duration / 1000).toFixed(2)}s
          </span>
        </div>
      </div>

      {isExpanded && (
        <div className="border-t border-zinc-800 p-4 space-y-3">
          {suite.results.map(result => (
            <TestResultRow
              key={result.name}
              result={result}
              isExpanded={expandedTests.has(result.name)}
              onToggle={() => toggleTest(result.name)}
            />
          ))}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export const StressTestDashboard: React.FC = () => {
  const [status, setStatus] = useState<TestStatus>('idle');
  const [report, setReport] = useState<FullTestReport | null>(null);
  const [expandedSuites, setExpandedSuites] = useState<Set<string>>(new Set());
  const [config, setConfig] = useState<StressTestConfig>({
    iterations: 50,
    warmupIterations: 5,
    concurrency: 3,
    timeout: 60000,
    scale: 'medium',
  });
  const [showConfig, setShowConfig] = useState(false);
  const [progress, setProgress] = useState(0);

  const toggleSuite = (name: string) => {
    setExpandedSuites(prev => {
      const next = new Set(prev);
      if (next.has(name)) {
        next.delete(name);
      } else {
        next.add(name);
      }
      return next;
    });
  };

  const runTests = useCallback(async () => {
    setStatus('running');
    setProgress(0);
    setReport(null);

    // Simulate progress updates
    const progressInterval = setInterval(() => {
      setProgress(prev => Math.min(prev + Math.random() * 15, 95));
    }, 500);

    try {
      // Run tests (this is synchronous in our implementation)
      await new Promise(resolve => setTimeout(resolve, 100)); // Allow UI to update
      const result = StressTestSuite.runFullStressTest(config);
      
      clearInterval(progressInterval);
      setProgress(100);
      setReport(result);
      setStatus('complete');

      // Auto-expand all suites
      setExpandedSuites(new Set(result.suites.map(s => s.suiteName)));
    } catch (error) {
      clearInterval(progressInterval);
      setStatus('error');
      console.error('Test error:', error);
    }
  }, [config]);

  const resetTests = () => {
    setStatus('idle');
    setReport(null);
    setProgress(0);
    setExpandedSuites(new Set());
  };

  const downloadReport = () => {
    if (!report) return;
    
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pivt-stress-test-${report.timestamp.split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Header */}
      <div className="border-b border-zinc-800 bg-zinc-900/50">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-500/20 rounded-lg">
                <Activity className="w-6 h-6 text-blue-400" />
              </div>
              <div>
                <h1 className="text-xl font-bold">PIVT Stress Test Suite</h1>
                <p className="text-sm text-zinc-500">
                  Performance benchmarking and validation
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowConfig(!showConfig)}
                className="flex items-center gap-2 px-3 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-sm transition-colors"
              >
                <Settings className="w-4 h-4" />
                Config
              </button>

              {status === 'idle' && (
                <button
                  onClick={runTests}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg font-medium transition-colors"
                >
                  <Play className="w-4 h-4" />
                  Run Tests
                </button>
              )}

              {status === 'running' && (
                <button
                  disabled
                  className="flex items-center gap-2 px-4 py-2 bg-zinc-700 rounded-lg font-medium cursor-not-allowed"
                >
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Running...
                </button>
              )}

              {(status === 'complete' || status === 'error') && (
                <button
                  onClick={resetTests}
                  className="flex items-center gap-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg font-medium transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  Reset
                </button>
              )}

              {report && (
                <button
                  onClick={downloadReport}
                  className="flex items-center gap-2 px-3 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-sm transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Export
                </button>
              )}
            </div>
          </div>

          {/* Config Panel */}
          {showConfig && (
            <div className="mt-4 p-4 bg-zinc-800/50 rounded-xl border border-zinc-700">
              <h3 className="font-medium mb-3">Test Configuration</h3>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">Scale</label>
                  <select
                    value={config.scale}
                    onChange={e => setConfig({ ...config, scale: e.target.value as Scale })}
                    className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-sm"
                  >
                    <option value="small">Small (10 stakeholders)</option>
                    <option value="medium">Medium (50 stakeholders)</option>
                    <option value="large">Large (150 stakeholders)</option>
                    <option value="extreme">Extreme (500 stakeholders)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">Iterations</label>
                  <input
                    type="number"
                    value={config.iterations}
                    onChange={e => setConfig({ ...config, iterations: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-sm"
                    min={1}
                    max={1000}
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">Concurrency</label>
                  <input
                    type="number"
                    value={config.concurrency}
                    onChange={e => setConfig({ ...config, concurrency: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-sm"
                    min={1}
                    max={10}
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">Warmup</label>
                  <input
                    type="number"
                    value={config.warmupIterations}
                    onChange={e => setConfig({ ...config, warmupIterations: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-sm"
                    min={0}
                    max={50}
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">Timeout (ms)</label>
                  <input
                    type="number"
                    value={config.timeout}
                    onChange={e => setConfig({ ...config, timeout: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-sm"
                    min={1000}
                    max={300000}
                    step={1000}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Progress Bar */}
      {status === 'running' && (
        <div className="h-1 bg-zinc-800">
          <div
            className="h-full bg-blue-500 transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Idle State */}
        {status === 'idle' && !report && (
          <div className="text-center py-20">
            <div className="inline-flex p-4 bg-zinc-800/50 rounded-2xl mb-6">
              <BarChart3 className="w-12 h-12 text-zinc-500" />
            </div>
            <h2 className="text-2xl font-bold mb-2">Ready to Run Tests</h2>
            <p className="text-zinc-500 mb-6 max-w-md mx-auto">
              Configure your test parameters and click "Run Tests" to start the stress test suite.
              Tests will validate extraction, entity resolution, and ontology performance.
            </p>
            <div className="flex items-center justify-center gap-4 text-sm text-zinc-500">
              <span className="flex items-center gap-2">
                <Database className="w-4 h-4" />
                {config.scale === 'small' ? '10' : config.scale === 'medium' ? '50' : config.scale === 'large' ? '150' : '500'} stakeholders
              </span>
              <span className="flex items-center gap-2">
                <Zap className="w-4 h-4" />
                {config.iterations} iterations
              </span>
              <span className="flex items-center gap-2">
                <GitBranch className="w-4 h-4" />
                {config.concurrency} concurrent
              </span>
            </div>
          </div>
        )}

        {/* Running State */}
        {status === 'running' && (
          <div className="text-center py-20">
            <Loader2 className="w-12 h-12 text-blue-500 animate-spin mx-auto mb-6" />
            <h2 className="text-2xl font-bold mb-2">Running Stress Tests</h2>
            <p className="text-zinc-500 mb-4">
              Testing extraction, resolution, and ontology performance...
            </p>
            <div className="w-64 h-2 bg-zinc-800 rounded-full mx-auto overflow-hidden">
              <div
                className="h-full bg-blue-500 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-sm text-zinc-500 mt-2">{progress.toFixed(0)}% complete</p>
          </div>
        )}

        {/* Results */}
        {report && (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              <MetricCard
                label="Total Tests"
                value={report.overall.totalTests}
                icon={<FileText className="w-5 h-5" />}
                color="blue"
              />
              <MetricCard
                label="Passed"
                value={report.overall.passed}
                icon={<CheckCircle className="w-5 h-5" />}
                color="green"
              />
              <MetricCard
                label="Failed"
                value={report.overall.failed}
                icon={<XCircle className="w-5 h-5" />}
                color={report.overall.failed > 0 ? 'red' : 'green'}
              />
              <MetricCard
                label="Duration"
                value={`${(report.overall.duration / 1000).toFixed(2)}s`}
                icon={<Clock className="w-5 h-5" />}
                color="purple"
              />
            </div>

            {/* Pass Rate */}
            <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6 mb-8">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold">Overall Pass Rate</h3>
                <span
                  className={`text-3xl font-bold ${
                    report.overall.passRate === 1
                      ? 'text-emerald-400'
                      : report.overall.passRate >= 0.8
                      ? 'text-amber-400'
                      : 'text-red-400'
                  }`}
                >
                  {(report.overall.passRate * 100).toFixed(1)}%
                </span>
              </div>
              <div className="h-4 bg-zinc-800 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-1000 ${
                    report.overall.passRate === 1
                      ? 'bg-emerald-500'
                      : report.overall.passRate >= 0.8
                      ? 'bg-amber-500'
                      : 'bg-red-500'
                  }`}
                  style={{ width: `${report.overall.passRate * 100}%` }}
                />
              </div>
            </div>

            {/* Test Suites */}
            <div className="space-y-4 mb-8">
              <h3 className="font-semibold text-lg">Test Suites</h3>
              {report.suites.map(suite => (
                <SuiteCard
                  key={suite.suiteName}
                  suite={suite}
                  isExpanded={expandedSuites.has(suite.suiteName)}
                  onToggle={() => toggleSuite(suite.suiteName)}
                />
              ))}
            </div>

            {/* Recommendations */}
            {report.recommendations.length > 0 && (
              <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6">
                <h3 className="font-semibold mb-4 flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-amber-400" />
                  Recommendations
                </h3>
                <ul className="space-y-2">
                  {report.recommendations.map((rec, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 text-sm text-zinc-300"
                    >
                      <span className="text-zinc-500">•</span>
                      {rec}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default StressTestDashboard;
