/**
 * Demo Orchestrator
 * Runs through a complete PE deal workflow with mock data
 * Shows data flowing through all platform systems in real-time
 */

import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import {
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  Clock,
  AlertCircle,
  Zap,
  Database,
  Network,
  Gauge,
  Loader
} from 'lucide-react';
import { diffusionEngine } from '@/services/realtimeDiffusion';
import { useDataIngestionStore } from '@/stores/dataIngestionStore';
import {
  usePlatformDiffusion,
  useEntitySubscription,
  useOntologySync
} from '@/hooks/usePlatformDiffusion';
import {
  MOCK_DEAL,
  MOCK_STAKEHOLDERS,
  MOCK_CAP_TABLE,
  MOCK_WATERFALL,
  MOCK_PAYMENTS,
  MOCK_FINANCIALS,
  generateAllMockFiles
} from '@/data/mockPEDealData';

interface DemoStep {
  id: string;
  title: string;
  description: string;
  status: 'pending' | 'in-progress' | 'completed' | 'error';
  timestamp?: Date;
  details?: Record<string, any>;
}

export function DemoOrchestrator() {
  // Demo state
  const [isRunning, setIsRunning] = useState(false);
  const [dealId, setDealId] = useState<string | null>(null);
  const [steps, setSteps] = useState<DemoStep[]>([
    {
      id: 'create-deal',
      title: 'Create Deal',
      description: 'Create TechCorp Acquisition deal and broadcast',
      status: 'pending'
    },
    {
      id: 'upload-stakeholders',
      title: 'Upload Stakeholders',
      description: 'Upload KYC and stakeholder data',
      status: 'pending'
    },
    {
      id: 'upload-cap-table',
      title: 'Upload Cap Table',
      description: 'Upload capitalization table',
      status: 'pending'
    },
    {
      id: 'upload-waterfall',
      title: 'Upload Waterfall',
      description: 'Upload distribution waterfall',
      status: 'pending'
    },
    {
      id: 'upload-payments',
      title: 'Upload Payments',
      description: 'Upload payment schedule',
      status: 'pending'
    },
    {
      id: 'upload-financials',
      title: 'Upload Financials',
      description: 'Upload financial statements',
      status: 'pending'
    },
    {
      id: 'verify-entities',
      title: 'Verify Entities',
      description: 'Verify all extracted entities',
      status: 'pending'
    },
    {
      id: 'import-ontology',
      title: 'Import to Ontology',
      description: 'Sync all data to knowledge graph',
      status: 'pending'
    },
    {
      id: 'verify-diffusion',
      title: 'Verify Diffusion',
      description: 'Confirm data reached all platforms',
      status: 'pending'
    }
  ]);

  // Store hooks
  const uploadFile = useDataIngestionStore(s => s.uploadFile);
  const verifyEntity = useDataIngestionStore(s => s.verifyEntity);
  const importAllVerified = useDataIngestionStore(s => s.importAllVerified);
  const entityCache = useDataIngestionStore(s => Array.from(s.entityCache.values()));

  // Real-time subscriptions
  const { events: diffusionEvents } = usePlatformDiffusion(`demo-${dealId}`, 'all');
  const { entities: stakeholders } = useEntitySubscription(['stakeholder']);
  const { entities: payments } = useEntitySubscription(['payment']);
  const { entities: tranches } = useEntitySubscription(['tranche']);
  const { ontologyUpdates, syncStatus } = useOntologySync(dealId || undefined);

  // Demo metrics
  const [metrics, setMetrics] = useState({
    totalEntitiesExtracted: 0,
    totalEntitiesVerified: 0,
    totalEntitiesDiffused: 0,
    totalEventsBroadcast: 0,
    completionPercentage: 0
  });

  // Update metrics
  useEffect(() => {
    const total = entityCache.length;
    const verified = entityCache.filter(e => e.status === 'verified').length;

    setMetrics(prev => ({
      ...prev,
      totalEntitiesExtracted: total,
      totalEntitiesVerified: verified,
      totalEntitiesDiffused: ontologyUpdates.length,
      totalEventsBroadcast: diffusionEvents.length,
      completionPercentage: steps.filter(s => s.status === 'completed').length / steps.length * 100
    }));
  }, [entityCache, ontologyUpdates, diffusionEvents, steps]);

  // Update step
  const updateStep = useCallback((stepId: string, status: DemoStep['status'], details?: Record<string, any>) => {
    setSteps(prev =>
      prev.map(s =>
        s.id === stepId ? { ...s, status, timestamp: new Date(), details } : s
      )
    );
  }, []);

  // Step 1: Create Deal
  const createDeal = useCallback(async () => {
    updateStep('create-deal', 'in-progress');

    try {
      const newDealId = `deal-demo-${Date.now()}`;
      setDealId(newDealId);

      // Broadcast deal creation
      await diffusionEngine.ingest(
        {
          dealId: newDealId,
          ...MOCK_DEAL,
          createdAt: new Date()
        },
        'general',
        'document',
        {
          documentId: newDealId,
          dealId: newDealId,
          userId: 'demo',
          priority: 'critical'
        },
        [
          { service: 'ontology', requiresAuth: false, queueIfOffline: true },
          { service: 'ui', requiresAuth: false, queueIfOffline: true },
          { service: 'analytics', requiresAuth: false, queueIfOffline: true }
        ]
      );

      updateStep('create-deal', 'completed', { dealId: newDealId });
      return newDealId;
    } catch (error) {
      updateStep('create-deal', 'error', { error: String(error) });
      throw error;
    }
  }, [updateStep]);

  // Step 2-6: Upload Mock Files
  const uploadMockFile = useCallback(
    async (stepId: string, fileName: string, fileContent: string, category: string) => {
      updateStep(stepId, 'in-progress');

      try {
        // Create blob from content
        const blob = new Blob([fileContent], { type: 'text/csv' });
        const file = new File([blob], fileName, { type: 'text/csv' });

        // Upload file
        const fileId = await uploadFile(file);

        // Broadcast file upload
        await diffusionEngine.ingest(
          {
            fileName,
            fileSize: file.size,
            category,
            uploadedAt: new Date()
          },
          category as any,
          'document',
          {
            documentId: fileId,
            dealId: dealId || 'unknown',
            userId: 'demo',
            priority: 'high'
          },
          [
            { service: 'ui', requiresAuth: false, queueIfOffline: true },
            { service: 'analytics', requiresAuth: false, queueIfOffline: true }
          ]
        );

        // Wait for file to be processed
        await new Promise(resolve => setTimeout(resolve, 1000));

        updateStep(stepId, 'completed', { fileId, fileName });
      } catch (error) {
        updateStep(stepId, 'error', { error: String(error) });
        throw error;
      }
    },
    [dealId, uploadFile, updateStep]
  );

  // Step 7: Verify Entities
  const verifyAllEntities = useCallback(async () => {
    updateStep('verify-entities', 'in-progress');

    try {
      let verifiedCount = 0;
      entityCache.forEach(entity => {
        if (entity.status === 'pending') {
          verifyEntity(entity.id);
          verifiedCount++;
        }
      });

      updateStep('verify-entities', 'completed', { verifiedCount });
      await new Promise(resolve => setTimeout(resolve, 500));
    } catch (error) {
      updateStep('verify-entities', 'error', { error: String(error) });
      throw error;
    }
  }, [entityCache, verifyEntity, updateStep]);

  // Step 8: Import to Ontology
  const importToOntology = useCallback(async () => {
    updateStep('import-ontology', 'in-progress');

    try {
      await importAllVerified();

      // Wait for ontology sync
      await new Promise(resolve => setTimeout(resolve, 1500));

      updateStep('import-ontology', 'completed', {
        ontologyUpdates: ontologyUpdates.length
      });
    } catch (error) {
      updateStep('import-ontology', 'error', { error: String(error) });
      throw error;
    }
  }, [importAllVerified, ontologyUpdates, updateStep]);

  // Step 9: Verify Diffusion
  const verifyDiffusion = useCallback(async () => {
    updateStep('verify-diffusion', 'in-progress');

    try {
      const verification = {
        stakeholdersExtracted: stakeholders.length,
        paymentsExtracted: payments.length,
        tranchesExtracted: tranches.length,
        ontologySynced: ontologyUpdates.length,
        eventsReceived: diffusionEvents.length
      };

      // Check if all data diffused correctly
      const allDiffused =
        verification.stakeholdersExtracted > 0 &&
        verification.paymentsExtracted > 0 &&
        verification.tranchesExtracted > 0 &&
        verification.ontologySynced > 0 &&
        verification.eventsReceived > 0;

      if (allDiffused) {
        updateStep('verify-diffusion', 'completed', verification);
      } else {
        throw new Error('Not all data diffused correctly');
      }
    } catch (error) {
      updateStep('verify-diffusion', 'error', { error: String(error) });
      throw error;
    }
  }, [stakeholders, payments, tranches, ontologyUpdates, diffusionEvents, updateStep]);

  // Run complete demo
  const runDemo = useCallback(async () => {
    setIsRunning(true);

    try {
      // Step 1: Create Deal
      const demoId = await createDeal();
      if (!demoId) throw new Error('Failed to create deal');
      await new Promise(resolve => setTimeout(resolve, 500));

      // Step 2-6: Upload Files
      const mockFiles = generateAllMockFiles();

      await uploadMockFile(
        'upload-stakeholders',
        mockFiles.stakeholders.name,
        mockFiles.stakeholders.content,
        'kyc'
      );
      await new Promise(resolve => setTimeout(resolve, 300));

      await uploadMockFile(
        'upload-cap-table',
        mockFiles.capTable.name,
        mockFiles.capTable.content,
        'cap_table'
      );
      await new Promise(resolve => setTimeout(resolve, 300));

      await uploadMockFile(
        'upload-waterfall',
        mockFiles.waterfall.name,
        mockFiles.waterfall.content,
        'waterfall'
      );
      await new Promise(resolve => setTimeout(resolve, 300));

      await uploadMockFile(
        'upload-payments',
        mockFiles.payments.name,
        mockFiles.payments.content,
        'payout'
      );
      await new Promise(resolve => setTimeout(resolve, 300));

      await uploadMockFile(
        'upload-financials',
        mockFiles.financials.name,
        mockFiles.financials.content,
        'financials'
      );
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Step 7: Verify Entities
      await verifyAllEntities();
      await new Promise(resolve => setTimeout(resolve, 500));

      // Step 8: Import to Ontology
      await importToOntology();
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Step 9: Verify Diffusion
      await verifyDiffusion();

      setIsRunning(false);
    } catch (error) {
      console.error('Demo error:', error);
      setIsRunning(false);
    }
  }, [createDeal, uploadMockFile, verifyAllEntities, importToOntology, verifyDiffusion]);

  const resetDemo = useCallback(() => {
    setDealId(null);
    setSteps(steps.map(s => ({ ...s, status: 'pending', timestamp: undefined, details: undefined })));
    setMetrics({
      totalEntitiesExtracted: 0,
      totalEntitiesVerified: 0,
      totalEntitiesDiffused: 0,
      totalEventsBroadcast: 0,
      completionPercentage: 0
    });
  }, [steps]);

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="w-6 h-6 text-yellow-500" />
            PE Deal Demo: TechCorp Acquisition
          </CardTitle>
          <CardDescription>
            Watch a realistic $450M LBO with multi-document ingestion and real-time platform diffusion
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Controls */}
      <Card>
        <CardContent className="pt-6 flex gap-3">
          <Button onClick={runDemo} disabled={isRunning} size="lg" className="flex-1">
            {isRunning ? (
              <>
                <Loader className="w-4 h-4 mr-2 animate-spin" />
                Running Demo...
              </>
            ) : (
              <>
                <Play className="w-4 h-4 mr-2" />
                Start Complete Demo
              </>
            )}
          </Button>
          <Button onClick={resetDemo} variant="outline" size="lg">
            <RotateCcw className="w-4 h-4 mr-2" />
            Reset
          </Button>
        </CardContent>
      </Card>

      <Tabs defaultValue="workflow" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="workflow">Workflow</TabsTrigger>
          <TabsTrigger value="metrics">Metrics</TabsTrigger>
          <TabsTrigger value="data">Data</TabsTrigger>
          <TabsTrigger value="events">Events</TabsTrigger>
        </TabsList>

        {/* Workflow Tab */}
        <TabsContent value="workflow" className="space-y-4">
          <div className="space-y-2 mb-6">
            <div className="flex justify-between text-sm">
              <span className="font-medium">Overall Progress</span>
              <span className="text-gray-600">{metrics.completionPercentage.toFixed(0)}%</span>
            </div>
            <Progress value={metrics.completionPercentage} className="h-2" />
          </div>

          <div className="space-y-3">
            {steps.map((step, i) => (
              <DemoStepCard key={step.id} step={step} stepNumber={i + 1} />
            ))}
          </div>
        </TabsContent>

        {/* Metrics Tab */}
        <TabsContent value="metrics" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <MetricBox
              icon={<Database className="w-5 h-5" />}
              label="Entities Extracted"
              value={metrics.totalEntitiesExtracted}
              detail={`${metrics.totalEntitiesVerified} verified`}
            />
            <MetricBox
              icon={<CheckCircle2 className="w-5 h-5" />}
              label="Entities Verified"
              value={metrics.totalEntitiesVerified}
              detail={`${entityCache.filter(e => e.status === 'verified').length} / ${metrics.totalEntitiesExtracted}`}
            />
            <MetricBox
              icon={<Network className="w-5 h-5" />}
              label="Ontology Synced"
              value={metrics.totalEntitiesDiffused}
              detail={syncStatus}
            />
            <MetricBox
              icon={<Zap className="w-5 h-5" />}
              label="Events Broadcast"
              value={metrics.totalEventsBroadcast}
              detail="Platform-wide"
            />
            <MetricBox
              icon={<Gauge className="w-5 h-5" />}
              label="Stakeholders"
              value={stakeholders.length}
              detail="Extracted & diffused"
            />
            <MetricBox
              icon={<Gauge className="w-5 h-5" />}
              label="Payments"
              value={payments.length}
              detail="Extracted & diffused"
            />
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Deal Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Deal Name:</span>
                <span className="font-medium">{MOCK_DEAL.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Buyer:</span>
                <span className="font-medium">{MOCK_DEAL.buyer}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Seller:</span>
                <span className="font-medium">{MOCK_DEAL.seller}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Consideration:</span>
                <span className="font-medium">${MOCK_DEAL.consideration.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Entry Multiple:</span>
                <span className="font-medium">{MOCK_DEAL.entry_multiple}x EBITDA</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Projected IRR:</span>
                <span className="font-medium text-green-600">{MOCK_DEAL.projected_irr}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Projected MOIC:</span>
                <span className="font-medium text-green-600">{MOCK_DEAL.projected_moic}x</span>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Data Tab */}
        <TabsContent value="data" className="space-y-4">
          <DataViewer
            title="Stakeholders"
            data={stakeholders}
            columns={['name', 'entity_type', 'kyc_status']}
          />
          <DataViewer
            title="Capitalization Table"
            data={MOCK_CAP_TABLE}
            columns={['shareholder', 'class', 'ownership_percentage', 'vesting_status']}
          />
          <DataViewer
            title="Waterfall Distribution"
            data={MOCK_WATERFALL}
            columns={['priority', 'tranche', 'recipient', 'amount', 'percentage']}
          />
          <DataViewer
            title="Payments"
            data={MOCK_PAYMENTS}
            columns={['recipient', 'amount', 'payment_type', 'status']}
          />
        </TabsContent>

        {/* Events Tab */}
        <TabsContent value="events" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Real-Time Diffusion Events</CardTitle>
              <CardDescription>Shows each event as it broadcasts through the platform</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {diffusionEvents.length === 0 ? (
                  <p className="text-center text-gray-500 py-8">No events yet</p>
                ) : (
                  diffusionEvents.slice(-20).reverse().map((event, i) => (
                    <div key={i} className="p-3 border rounded-md bg-slate-50 text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="font-mono text-xs text-gray-600">{event.id}</p>
                          <p className="font-medium text-blue-600">{event.eventType}</p>
                          <p className="text-xs text-gray-600 mt-1">
                            Priority: {event.metadata.priority} | Source: {event.source}
                          </p>
                          {event.targets && (
                            <p className="text-xs text-gray-600 mt-1">
                              Targets: {event.targets.map((t: any) => t.service).join(', ')}
                            </p>
                          )}
                        </div>
                        <p className="text-xs text-gray-500 flex-shrink-0 text-right">
                          {new Date(event.timestamp).toLocaleTimeString()}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

/**
 * Demo Step Card
 */
function DemoStepCard({ step, stepNumber }: { step: DemoStep; stepNumber: number }) {
  const statusConfig = {
    pending: {
      icon: <Clock className="w-5 h-5 text-gray-400" />,
      color: 'border-gray-200 bg-gray-50'
    },
    'in-progress': {
      icon: <Loader className="w-5 h-5 text-blue-500 animate-spin" />,
      color: 'border-blue-200 bg-blue-50'
    },
    completed: {
      icon: <CheckCircle2 className="w-5 h-5 text-green-600" />,
      color: 'border-green-200 bg-green-50'
    },
    error: {
      icon: <AlertCircle className="w-5 h-5 text-red-600" />,
      color: 'border-red-200 bg-red-50'
    }
  };

  const config = statusConfig[step.status];

  return (
    <div className={`border-2 rounded-lg p-4 ${config.color}`}>
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 mt-0.5">{config.icon}</div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-gray-600">Step {stepNumber}:</span>
            <h3 className="font-semibold">{step.title}</h3>
          </div>
          <p className="text-sm text-gray-600 mt-1">{step.description}</p>
          {step.timestamp && (
            <p className="text-xs text-gray-500 mt-2">
              {step.timestamp.toLocaleTimeString()}
            </p>
          )}
          {step.details && (
            <div className="mt-2 p-2 bg-white/50 rounded text-xs font-mono">
              {Object.entries(step.details).map(([key, value]) => (
                <div key={key} className="text-gray-700">
                  {key}: <span className="font-semibold">{JSON.stringify(value)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Metric Box
 */
function MetricBox({
  icon,
  label,
  value,
  detail
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  detail: string;
}) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-gray-600">{label}</p>
            <p className="text-3xl font-bold mt-2">{value}</p>
            <p className="text-xs text-gray-600 mt-2">{detail}</p>
          </div>
          <div className="text-gray-300">{icon}</div>
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * Data Viewer
 */
function DataViewer({
  title,
  data,
  columns
}: {
  title: string;
  data: any[];
  columns: string[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        <CardDescription>{data.length} records</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                {columns.map(col => (
                  <th key={col} className="text-left py-2 px-3 font-semibold text-gray-700">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.slice(0, 5).map((row, i) => (
                <tr key={i} className="border-b hover:bg-gray-50">
                  {columns.map(col => (
                    <td key={col} className="py-2 px-3 text-gray-600">
                      {typeof row[col] === 'number' && row[col] > 100
                        ? `$${row[col].toLocaleString()}`
                        : String(row[col])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {data.length > 5 && (
          <p className="text-xs text-gray-500 text-center mt-4">+{data.length - 5} more rows</p>
        )}
      </CardContent>
    </Card>
  );
}

export default DemoOrchestrator;
