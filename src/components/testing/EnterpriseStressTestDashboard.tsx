/**
 * Enterprise Stress Test Dashboard
 * 
 * Comprehensive UI for running and monitoring stress tests
 * to validate PIVT pilot readiness.
 */

import React, { useState, useCallback, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Play,
  Square,
  RefreshCw,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Zap,
  Database,
  Users,
  FileText,
  Activity,
  TrendingUp,
  Clock,
  MemoryStick,
  Shield,
  Target,
  Gauge,
} from 'lucide-react';
import {
  EnterpriseStressTestRunner,
  STRESS_TEST_PRESETS,
  StressTestSuiteResult,
  TestMetrics,
  SystemHealthReport,
} from '@/lib/testing/enterpriseStressTest';

type PresetKey = keyof typeof STRESS_TEST_PRESETS;

interface TestProgress {
  currentTest: string;
  testsCompleted: number;
  totalTests: number;
  status: 'idle' | 'running' | 'completed' | 'error';
}

export const EnterpriseStressTestDashboard: React.FC = () => {
  const [selectedPreset, setSelectedPreset] = useState<PresetKey>('standard');
  const [progress, setProgress] = useState<TestProgress>({
    currentTest: '',
    testsCompleted: 0,
    totalTests: 7,
    status: 'idle',
  });
  const [results, setResults] = useState<StressTestSuiteResult | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);

  const addLog = useCallback((message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [`[${timestamp}] ${message}`, ...prev.slice(0, 99)]);
  }, []);

  const runStressTests = useCallback(async () => {
    setIsRunning(true);
    setResults(null);
    setLogs([]);
    setProgress({
      currentTest: 'Initializing...',
      testsCompleted: 0,
      totalTests: 7,
      status: 'running',
    });

    addLog(`🚀 Starting stress tests with "${selectedPreset}" preset`);
    addLog(`Configuration: ${JSON.stringify(STRESS_TEST_PRESETS[selectedPreset], null, 2)}`);

    try {
      const runner = new EnterpriseStressTestRunner(STRESS_TEST_PRESETS[selectedPreset]);
      
      // Override console.log to capture test progress
      const originalLog = console.log;
      console.log = (...args) => {
        originalLog(...args);
        const message = args.join(' ');
        addLog(message);
        
        // Update progress based on log messages
        if (message.includes('Test 1:')) {
          setProgress(p => ({ ...p, currentTest: 'Data Generation Performance', testsCompleted: 0 }));
        } else if (message.includes('Test 2:')) {
          setProgress(p => ({ ...p, currentTest: 'Entity Resolution Stress', testsCompleted: 1 }));
        } else if (message.includes('Test 3:')) {
          setProgress(p => ({ ...p, currentTest: 'Waterfall Calculation Stress', testsCompleted: 2 }));
        } else if (message.includes('Test 4:')) {
          setProgress(p => ({ ...p, currentTest: 'Data Validation Stress', testsCompleted: 3 }));
        } else if (message.includes('Test 5:')) {
          setProgress(p => ({ ...p, currentTest: 'Concurrent Operations Stress', testsCompleted: 4 }));
        } else if (message.includes('Test 6:')) {
          setProgress(p => ({ ...p, currentTest: 'Memory Stress Test', testsCompleted: 5 }));
        } else if (message.includes('Test 7:')) {
          setProgress(p => ({ ...p, currentTest: 'Edge Case Handling', testsCompleted: 6 }));
        }
      };

      const testResults = await runner.runAllTests();
      
      console.log = originalLog;
      
      setResults(testResults);
      setProgress({
        currentTest: 'Complete',
        testsCompleted: 7,
        totalTests: 7,
        status: 'completed',
      });
      addLog(`✅ All tests completed. Overall score: ${testResults.systemHealth.overallScore}/100`);
    } catch (error) {
      console.error('Stress test error:', error);
      setProgress(p => ({ ...p, status: 'error' }));
      addLog(`❌ Error: ${error}`);
    } finally {
      setIsRunning(false);
    }
  }, [selectedPreset, addLog]);

  const getScoreColor = (score: number): string => {
    if (score >= 90) return 'text-green-500';
    if (score >= 70) return 'text-yellow-500';
    if (score >= 50) return 'text-orange-500';
    return 'text-red-500';
  };

  const getScoreBadge = (score: number): React.ReactNode => {
    if (score >= 90) return <Badge className="bg-green-500">Excellent</Badge>;
    if (score >= 70) return <Badge className="bg-yellow-500">Good</Badge>;
    if (score >= 50) return <Badge className="bg-orange-500">Fair</Badge>;
    return <Badge className="bg-red-500">Poor</Badge>;
  };

  const formatDuration = (ms: number): string => {
    if (ms < 1000) return `${ms.toFixed(0)}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(2)}s`;
    return `${(ms / 60000).toFixed(2)}m`;
  };

  return (
    <div className="p-6 space-y-6 bg-background min-h-screen">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Enterprise Stress Test Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            Validate PIVT pilot readiness with comprehensive stress testing
          </p>
        </div>
        <div className="flex items-center gap-4">
          <Select value={selectedPreset} onValueChange={(v) => setSelectedPreset(v as PresetKey)}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Select preset" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="quick">Quick (10 deals)</SelectItem>
              <SelectItem value="standard">Standard (50 deals)</SelectItem>
              <SelectItem value="pilot">Pilot (100 deals)</SelectItem>
              <SelectItem value="extreme">Extreme (200 deals)</SelectItem>
            </SelectContent>
          </Select>
          <Button
            onClick={runStressTests}
            disabled={isRunning}
            className="gap-2"
            size="lg"
          >
            {isRunning ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                Running...
              </>
            ) : (
              <>
                <Play className="h-4 w-4" />
                Run Stress Tests
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Progress Section */}
      {progress.status !== 'idle' && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <Activity className="h-5 w-5" />
              Test Progress
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">{progress.currentTest}</span>
                <span className="text-sm text-muted-foreground">
                  {progress.testsCompleted}/{progress.totalTests} tests
                </span>
              </div>
              <Progress value={(progress.testsCompleted / progress.totalTests) * 100} />
              <div className="flex items-center gap-2">
                {progress.status === 'running' && (
                  <Badge variant="outline" className="gap-1">
                    <RefreshCw className="h-3 w-3 animate-spin" />
                    Running
                  </Badge>
                )}
                {progress.status === 'completed' && (
                  <Badge className="bg-green-500 gap-1">
                    <CheckCircle2 className="h-3 w-3" />
                    Completed
                  </Badge>
                )}
                {progress.status === 'error' && (
                  <Badge variant="destructive" className="gap-1">
                    <XCircle className="h-3 w-3" />
                    Error
                  </Badge>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Results Section */}
      {results && (
        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="tests">Test Results</TabsTrigger>
            <TabsTrigger value="health">System Health</TabsTrigger>
            <TabsTrigger value="recommendations">Recommendations</TabsTrigger>
            <TabsTrigger value="logs">Logs</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-4">
            {/* Summary Cards */}
            <div className="grid grid-cols-4 gap-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <Target className="h-4 w-4" />
                    Overall Score
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className={`text-4xl font-bold ${getScoreColor(results.systemHealth.overallScore)}`}>
                    {results.systemHealth.overallScore}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">out of 100</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-green-500" />
                    Tests Passed
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-4xl font-bold text-green-500">
                    {results.passed}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">of {results.totalTests} tests</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    Total Duration
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-4xl font-bold">
                    {formatDuration(results.totalDuration)}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">execution time</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-yellow-500" />
                    Warnings
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-4xl font-bold text-yellow-500">
                    {results.warnings}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">issues found</p>
                </CardContent>
              </Card>
            </div>

            {/* Health Scores */}
            <div className="grid grid-cols-4 gap-4">
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="h-5 w-5 text-blue-500" />
                      <span className="font-medium">Scalability</span>
                    </div>
                    {getScoreBadge(results.systemHealth.scalabilityScore)}
                  </div>
                  <Progress 
                    value={results.systemHealth.scalabilityScore} 
                    className="mt-3"
                  />
                  <p className="text-sm text-muted-foreground mt-2">
                    {results.systemHealth.scalabilityScore}/100
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Shield className="h-5 w-5 text-green-500" />
                      <span className="font-medium">Reliability</span>
                    </div>
                    {getScoreBadge(results.systemHealth.reliabilityScore)}
                  </div>
                  <Progress 
                    value={results.systemHealth.reliabilityScore} 
                    className="mt-3"
                  />
                  <p className="text-sm text-muted-foreground mt-2">
                    {results.systemHealth.reliabilityScore}/100
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Zap className="h-5 w-5 text-yellow-500" />
                      <span className="font-medium">Performance</span>
                    </div>
                    {getScoreBadge(results.systemHealth.performanceScore)}
                  </div>
                  <Progress 
                    value={results.systemHealth.performanceScore} 
                    className="mt-3"
                  />
                  <p className="text-sm text-muted-foreground mt-2">
                    {results.systemHealth.performanceScore}/100
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Database className="h-5 w-5 text-purple-500" />
                      <span className="font-medium">Data Integrity</span>
                    </div>
                    {getScoreBadge(results.systemHealth.dataIntegrityScore)}
                  </div>
                  <Progress 
                    value={results.systemHealth.dataIntegrityScore} 
                    className="mt-3"
                  />
                  <p className="text-sm text-muted-foreground mt-2">
                    {results.systemHealth.dataIntegrityScore}/100
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Pilot Readiness Alert */}
            <Alert variant={results.systemHealth.overallScore >= 70 ? 'default' : 'destructive'}>
              {results.systemHealth.overallScore >= 85 ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : results.systemHealth.overallScore >= 70 ? (
                <AlertTriangle className="h-4 w-4" />
              ) : (
                <XCircle className="h-4 w-4" />
              )}
              <AlertTitle>
                {results.systemHealth.overallScore >= 85
                  ? 'Pilot Ready'
                  : results.systemHealth.overallScore >= 70
                  ? 'Nearly Ready'
                  : 'Not Ready for Pilot'}
              </AlertTitle>
              <AlertDescription>
                {results.systemHealth.overallScore >= 85
                  ? 'System has passed stress testing and is ready for pilot deployment.'
                  : results.systemHealth.overallScore >= 70
                  ? 'System needs minor optimizations before pilot deployment.'
                  : 'System requires significant improvements before pilot deployment.'}
              </AlertDescription>
            </Alert>
          </TabsContent>

          {/* Test Results Tab */}
          <TabsContent value="tests" className="space-y-4">
            {results.results.map((test, index) => (
              <Card key={index}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg flex items-center gap-2">
                      {test.passed ? (
                        <CheckCircle2 className="h-5 w-5 text-green-500" />
                      ) : (
                        <XCircle className="h-5 w-5 text-red-500" />
                      )}
                      {test.testName}
                    </CardTitle>
                    <Badge variant={test.passed ? 'default' : 'destructive'}>
                      {test.passed ? 'PASSED' : 'FAILED'}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-4 gap-4 mb-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Duration</p>
                      <p className="font-medium">{formatDuration(test.duration)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Operations</p>
                      <p className="font-medium">{test.operations.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Throughput</p>
                      <p className="font-medium">{test.throughput.toFixed(0)} ops/sec</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">P95 Latency</p>
                      <p className="font-medium">{test.p95Latency.toFixed(2)}ms</p>
                    </div>
                  </div>

                  {test.errors.length > 0 && (
                    <div className="mb-4">
                      <p className="text-sm font-medium text-red-500 mb-2">Errors:</p>
                      <ul className="list-disc list-inside text-sm text-red-400">
                        {test.errors.map((error, i) => (
                          <li key={i}>{error}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {test.warnings.length > 0 && (
                    <div className="mb-4">
                      <p className="text-sm font-medium text-yellow-500 mb-2">Warnings:</p>
                      <ul className="list-disc list-inside text-sm text-yellow-400">
                        {test.warnings.map((warning, i) => (
                          <li key={i}>{warning}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <details className="text-sm">
                    <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
                      View Details
                    </summary>
                    <pre className="mt-2 p-4 bg-muted rounded-lg overflow-auto text-xs">
                      {JSON.stringify(test.details, null, 2)}
                    </pre>
                  </details>
                </CardContent>
              </Card>
            ))}
          </TabsContent>

          {/* System Health Tab */}
          <TabsContent value="health" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>System Health Analysis</CardTitle>
                <CardDescription>
                  Detailed breakdown of system health metrics
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Bottlenecks */}
                {results.systemHealth.bottlenecks.length > 0 && (
                  <div>
                    <h3 className="font-medium mb-2 flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-yellow-500" />
                      Bottlenecks Identified
                    </h3>
                    <ul className="space-y-2">
                      {results.systemHealth.bottlenecks.map((bottleneck, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm">
                          <span className="text-yellow-500">•</span>
                          {bottleneck}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Critical Issues */}
                {results.systemHealth.criticalIssues.length > 0 && (
                  <div>
                    <h3 className="font-medium mb-2 flex items-center gap-2">
                      <XCircle className="h-4 w-4 text-red-500" />
                      Critical Issues
                    </h3>
                    <ul className="space-y-2">
                      {results.systemHealth.criticalIssues.map((issue, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm">
                          <span className="text-red-500">•</span>
                          {issue}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {results.systemHealth.bottlenecks.length === 0 && 
                 results.systemHealth.criticalIssues.length === 0 && (
                  <Alert>
                    <CheckCircle2 className="h-4 w-4" />
                    <AlertTitle>No Critical Issues</AlertTitle>
                    <AlertDescription>
                      No bottlenecks or critical issues were identified during testing.
                    </AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Recommendations Tab */}
          <TabsContent value="recommendations" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Recommendations for Pilot Readiness</CardTitle>
                <CardDescription>
                  Actionable items to improve system performance and reliability
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {results.recommendations.map((rec, i) => (
                    <li key={i} className="flex items-start gap-3 p-3 bg-muted rounded-lg">
                      <span className="text-lg">{rec.charAt(0)}</span>
                      <span className="text-sm">{rec.substring(2)}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Logs Tab */}
          <TabsContent value="logs">
            <Card>
              <CardHeader>
                <CardTitle>Test Execution Logs</CardTitle>
                <CardDescription>
                  Real-time logs from stress test execution
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[500px] w-full rounded-lg border p-4">
                  <div className="space-y-1 font-mono text-xs">
                    {logs.map((log, i) => (
                      <div key={i} className="text-muted-foreground">
                        {log}
                      </div>
                    ))}
                    {logs.length === 0 && (
                      <p className="text-muted-foreground">No logs yet. Run tests to see output.</p>
                    )}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}

      {/* Initial State */}
      {!results && progress.status === 'idle' && (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Gauge className="h-16 w-16 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">Ready to Test</h3>
            <p className="text-muted-foreground text-center max-w-md mb-4">
              Select a test preset and click "Run Stress Tests" to validate PIVT's 
              pilot readiness with comprehensive stress testing.
            </p>
            <div className="flex gap-4 text-sm text-muted-foreground">
              <div className="flex items-center gap-1">
                <Database className="h-4 w-4" />
                <span>Data Generation</span>
              </div>
              <div className="flex items-center gap-1">
                <Users className="h-4 w-4" />
                <span>Entity Resolution</span>
              </div>
              <div className="flex items-center gap-1">
                <FileText className="h-4 w-4" />
                <span>Waterfall Calc</span>
              </div>
              <div className="flex items-center gap-1">
                <Zap className="h-4 w-4" />
                <span>Concurrency</span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default EnterpriseStressTestDashboard;
