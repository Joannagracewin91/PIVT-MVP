/**
 * Real-Time Deal Creation with Multi-Document Ingestion
 * Enables creation of deals and real-time diffusion of ingested data
 */

import React, { useState, useCallback, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AlertCircle, CheckCircle2, Loader, Upload, FileText, BarChart3, Users } from 'lucide-react';
import { diffusionEngine } from '@/services/realtimeDiffusion';
import { usePlatformDiffusion, useRealtimeDataIngestion, useOntologySync } from '@/hooks/usePlatformDiffusion';
import { useDataIngestionStore } from '@/stores/dataIngestionStore';

interface DealCreationSteps {
  basic: boolean;
  documents: boolean;
  verification: boolean;
}

interface RealTimeDealCreationProps {
  onDealCreated?: (dealId: string) => void;
}

export function RealTimeDealCreation({ onDealCreated }: RealTimeDealCreationProps) {
  // Form state
  const [dealName, setDealName] = useState('');
  const [dealDescription, setDealDescription] = useState('');
  const [dealType, setDealType] = useState<'ma' | 'credit' | 'treasury'>('ma');
  const [buyer, setBuyer] = useState('');
  const [seller, setSeller] = useState('');
  const [consideration, setConsideration] = useState('');

  // Deal lifecycle
  const [dealId, setDealId] = useState<string | null>(null);
  const [createdAt, setCreatedAt] = useState<Date | null>(null);

  // Ingestion state
  const uploadFile = useDataIngestionStore(s => s.uploadFile);
  const verifyEntity = useDataIngestionStore(s => s.verifyEntity);
  const importAllVerified = useDataIngestionStore(s => s.importAllVerified);
  const entityCache = useDataIngestionStore(s => Array.from(s.entityCache.values()));
  const mappedEntities = useDataIngestionStore(s => {
    const files = Array.from(s.files.values());
    return files.flatMap(f => f.mappedEntities || []);
  });

  // Real-time subscriptions
  const { events: diffusionEvents } = usePlatformDiffusion(`deal-${dealId}`, 'all');
  const { ontologyUpdates, syncStatus } = useOntologySync(dealId || undefined);

  // Track steps
  const [completedSteps, setCompletedSteps] = useState<DealCreationSteps>({
    basic: false,
    documents: false,
    verification: false
  });

  // Create deal
  const handleCreateDeal = useCallback(async () => {
    if (!dealName || !buyer || !seller || !consideration) {
      alert('Please fill in all required fields');
      return;
    }

    try {
      // Generate deal ID
      const newDealId = `deal-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
      setDealId(newDealId);
      setCreatedAt(new Date());

      // Broadcast deal creation through diffusion
      await diffusionEngine.ingest(
        {
          dealId: newDealId,
          name: dealName,
          description: dealDescription,
          type: dealType,
          buyer,
          seller,
          consideration: parseFloat(consideration),
          status: 'drafting',
          createdAt: new Date()
        },
        'general',
        'document',
        {
          documentId: newDealId,
          dealId: newDealId,
          userId: 'system',
          priority: 'high'
        },
        [
          { service: 'ontology', requiresAuth: true, queueIfOffline: true },
          { service: 'ui', requiresAuth: true, queueIfOffline: true },
          { service: 'analytics', requiresAuth: true, queueIfOffline: true },
          { service: 'notifications', requiresAuth: true, queueIfOffline: true }
        ]
      );

      setCompletedSteps(prev => ({ ...prev, basic: true }));
      onDealCreated?.(newDealId);
    } catch (error) {
      console.error('Failed to create deal:', error);
      alert('Failed to create deal');
    }
  }, [dealName, dealDescription, dealType, buyer, seller, consideration, onDealCreated]);

  // Handle file upload
  const handleFileUpload = useCallback(
    async (files: FileList) => {
      if (!dealId) {
        alert('Please create a deal first');
        return;
      }

      try {
        for (let i = 0; i < files.length; i++) {
          const file = files[i];
          const fileId = await uploadFile(file);

          // Broadcast file upload event with deal context
          await diffusionEngine.ingest(
            {
              fileName: file.name,
              fileSize: file.size,
              fileType: file.type,
              uploadedAt: new Date()
            },
            'general',
            'document',
            {
              documentId: fileId,
              dealId: dealId,
              userId: 'system',
              priority: 'high'
            },
            [
              { service: 'ontology', requiresAuth: true, queueIfOffline: true },
              { service: 'ui', requiresAuth: true, queueIfOffline: true }
            ]
          );
        }

        setCompletedSteps(prev => ({ ...prev, documents: true }));
      } catch (error) {
        console.error('Upload failed:', error);
        alert('Failed to upload files');
      }
    },
    [dealId, uploadFile]
  );

  // Verify and import all entities
  const handleVerifyAndImport = useCallback(async () => {
    try {
      // Verify all entities
      entityCache.forEach(entity => {
        if (entity.status === 'pending') {
          verifyEntity(entity.id);
        }
      });

      // Import to ontology with deal context
      await importAllVerified();

      setCompletedSteps(prev => ({ ...prev, verification: true }));
    } catch (error) {
      console.error('Verification failed:', error);
      alert('Failed to verify and import entities');
    }
  }, [entityCache, verifyEntity, importAllVerified]);

  const isComplete = completedSteps.basic && completedSteps.documents && completedSteps.verification;

  return (
    <div className="w-full space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Create Deal with Real-Time Data Ingestion</CardTitle>
          <CardDescription>
            Create a new deal and upload documents. Data will diffuse in real-time throughout the platform.
          </CardDescription>
        </CardHeader>
      </Card>

      <Tabs value="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="overview" disabled={!completedSteps.basic}>
            {completedSteps.basic ? <CheckCircle2 className="w-4 h-4 mr-2" /> : <span>1.</span>}
            Deal Basics
          </TabsTrigger>
          <TabsTrigger value="documents" disabled={!completedSteps.basic}>
            {completedSteps.documents ? <CheckCircle2 className="w-4 h-4 mr-2" /> : <span>2.</span>}
            Upload Documents
          </TabsTrigger>
          <TabsTrigger value="status" disabled={!completedSteps.documents}>
            {completedSteps.verification ? <CheckCircle2 className="w-4 h-4 mr-2" /> : <span>3.</span>}
            Diffusion Status
          </TabsTrigger>
        </TabsList>

        {/* Step 1: Deal Basics */}
        <TabsContent value="overview" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Deal Information</CardTitle>
              <CardDescription>Create a new deal and set basic information</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Deal Name *</label>
                  <Input
                    placeholder="e.g., Acme Corp Acquisition"
                    value={dealName}
                    onChange={e => setDealName(e.target.value)}
                    disabled={completedSteps.basic}
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Deal Type *</label>
                  <select
                    className="w-full px-3 py-2 border rounded-md"
                    value={dealType}
                    onChange={e => setDealType(e.target.value as 'ma' | 'credit' | 'treasury')}
                    disabled={completedSteps.basic}
                  >
                    <option value="ma">M&A</option>
                    <option value="credit">Credit</option>
                    <option value="treasury">Treasury</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Buyer *</label>
                  <Input
                    placeholder="Buyer name"
                    value={buyer}
                    onChange={e => setBuyer(e.target.value)}
                    disabled={completedSteps.basic}
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Seller *</label>
                  <Input
                    placeholder="Seller name"
                    value={seller}
                    onChange={e => setSeller(e.target.value)}
                    disabled={completedSteps.basic}
                  />
                </div>

                <div className="space-y-2 col-span-2">
                  <label className="text-sm font-medium">Consideration ($) *</label>
                  <Input
                    type="number"
                    placeholder="Deal amount"
                    value={consideration}
                    onChange={e => setConsideration(e.target.value)}
                    disabled={completedSteps.basic}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Description</label>
                <Textarea
                  placeholder="Deal description"
                  value={dealDescription}
                  onChange={e => setDealDescription(e.target.value)}
                  disabled={completedSteps.basic}
                  rows={3}
                />
              </div>

              {dealId && (
                <div className="p-3 bg-green-50 border border-green-200 rounded-md flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-green-600" />
                  <div>
                    <p className="text-sm font-medium text-green-900">Deal Created</p>
                    <p className="text-xs text-green-800">ID: {dealId}</p>
                  </div>
                </div>
              )}

              <Button
                onClick={handleCreateDeal}
                disabled={completedSteps.basic}
                className="w-full"
              >
                {completedSteps.basic ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 mr-2" />
                    Deal Created
                  </>
                ) : (
                  <>
                    Create Deal & Start Diffusion
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Step 2: Upload Documents */}
        <TabsContent value="documents" className="space-y-4">
          <DocumentUploadPanel dealId={dealId} onFilesUploaded={handleFileUpload} />
        </TabsContent>

        {/* Step 3: Diffusion Status */}
        <TabsContent value="status" className="space-y-4">
          <DiffusionStatusPanel
            dealId={dealId}
            entities={mappedEntities}
            ontologyUpdates={ontologyUpdates}
            syncStatus={syncStatus}
            diffusionEvents={diffusionEvents}
            onVerifyAndImport={handleVerifyAndImport}
            isComplete={isComplete}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

/**
 * Document Upload Panel with Real-Time Status
 */
function DocumentUploadPanel({
  dealId,
  onFilesUploaded
}: {
  dealId: string | null;
  onFilesUploaded: (files: FileList) => void;
}) {
  const [dragActive, setDragActive] = useState(false);
  const files = useDataIngestionStore(s => Array.from(s.files.values()));

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(e.type === 'dragenter' || e.type === 'dragover');
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      onFilesUploaded(e.dataTransfer.files);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      onFilesUploaded(e.target.files);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Upload Documents</CardTitle>
        <CardDescription>
          Upload any document type: Excel, CSV, JSON, PDF. Data will be automatically extracted and diffused.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
            dragActive ? 'border-blue-500 bg-blue-50' : 'border-gray-300'
          } ${!dealId ? 'opacity-50 cursor-not-allowed' : ''}`}
        >
          <Upload className="w-8 h-8 mx-auto mb-2 text-gray-400" />
          <p className="text-sm font-medium mb-1">Drag and drop files here</p>
          <p className="text-xs text-gray-500 mb-4">or</p>
          <label>
            <input
              type="file"
              multiple
              onChange={handleChange}
              className="hidden"
              accept=".xlsx,.csv,.json,.pdf"
              disabled={!dealId}
            />
            <span className="text-sm text-blue-600 hover:text-blue-700 cursor-pointer font-medium">
              Browse files
            </span>
          </label>
          <p className="text-xs text-gray-500 mt-4">
            Supports: Excel, CSV, JSON, PDF
          </p>
        </div>

        {files.length > 0 && (
          <div className="space-y-2">
            <p className="text-sm font-medium">Uploaded Documents ({files.length})</p>
            <div className="space-y-2">
              {files.map(file => (
                <FileUploadStatus key={file.id} file={file} />
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/**
 * File Upload Status Component
 */
function FileUploadStatus({ file }: { file: any }) {
  const statusColors: Record<string, string> = {
    pending: 'text-gray-500',
    parsing: 'text-blue-500',
    mapping: 'text-blue-500',
    validating: 'text-amber-500',
    complete: 'text-green-500',
    error: 'text-red-500'
  };

  const statusIcons: Record<string, React.ReactNode> = {
    pending: <Loader className="w-4 h-4 animate-pulse" />,
    parsing: <Loader className="w-4 h-4 animate-spin" />,
    mapping: <Loader className="w-4 h-4 animate-spin" />,
    validating: <Loader className="w-4 h-4 animate-spin" />,
    complete: <CheckCircle2 className="w-4 h-4" />,
    error: <AlertCircle className="w-4 h-4" />
  };

  return (
    <div className="flex items-center gap-3 p-3 border rounded-md">
      <div className={statusColors[file.status]}>
        {statusIcons[file.status]}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{file.name}</p>
        <p className="text-xs text-gray-500">
          {file.category || 'Detecting...'} • {(file.size / 1024).toFixed(1)}KB
        </p>
      </div>
      <div className="text-right">
        {file.status === 'complete' && (
          <p className="text-xs text-green-600 font-medium">
            {file.mappedEntities?.length || 0} entities
          </p>
        )}
        {file.status === 'error' && (
          <p className="text-xs text-red-600">{file.error}</p>
        )}
      </div>
    </div>
  );
}

/**
 * Diffusion Status Panel
 */
function DiffusionStatusPanel({
  dealId,
  entities,
  ontologyUpdates,
  syncStatus,
  diffusionEvents,
  onVerifyAndImport,
  isComplete
}: {
  dealId: string | null;
  entities: any[];
  ontologyUpdates: any[];
  syncStatus: string;
  diffusionEvents: any[];
  onVerifyAndImport: () => void;
  isComplete: boolean;
}) {
  const verifiedCount = entities.filter(e => e.status === 'verified').length;
  const pendingCount = entities.filter(e => e.status === 'pending').length;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Real-Time Diffusion Status</CardTitle>
        <CardDescription>
          Monitor data as it diffuses throughout the platform
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 border rounded-lg">
            <p className="text-2xl font-bold text-blue-600">{entities.length}</p>
            <p className="text-xs text-gray-600 mt-1">Total Entities</p>
          </div>
          <div className="p-4 border rounded-lg">
            <p className="text-2xl font-bold text-green-600">{verifiedCount}</p>
            <p className="text-xs text-gray-600 mt-1">Verified</p>
          </div>
          <div className="p-4 border rounded-lg">
            <p className="text-2xl font-bold text-amber-600">{pendingCount}</p>
            <p className="text-xs text-gray-600 mt-1">Pending Review</p>
          </div>
          <div className="p-4 border rounded-lg">
            <p className="text-2xl font-bold text-purple-600">{ontologyUpdates.length}</p>
            <p className="text-xs text-gray-600 mt-1">Synced to Ontology</p>
          </div>
        </div>

        {/* Diffusion Status */}
        <div className="space-y-2">
          <p className="text-sm font-medium">Diffusion Pipeline Status</p>
          <div className="space-y-2">
            <DiffusionStatusItem
              label="Data Extraction"
              status={entities.length > 0 ? 'complete' : 'pending'}
              message={`${entities.length} entities extracted`}
            />
            <DiffusionStatusItem
              label="Ontology Sync"
              status={syncStatus as 'syncing' | 'synced' | 'error'}
              message={`${ontologyUpdates.length} updates sent`}
            />
            <DiffusionStatusItem
              label="Platform Diffusion"
              status={diffusionEvents.length > 0 ? 'complete' : 'pending'}
              message={`${diffusionEvents.length} broadcast events`}
            />
          </div>
        </div>

        {/* Recent Diffusion Events */}
        {diffusionEvents.length > 0 && (
          <div className="space-y-2">
            <p className="text-sm font-medium">Recent Diffusion Events</p>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {diffusionEvents.slice(-5).map((event, i) => (
                <div key={i} className="p-3 bg-gray-50 border rounded-md text-xs">
                  <p className="font-medium">{event.eventType}</p>
                  <p className="text-gray-600">
                    {event.targets?.map((t: any) => t.service).join(', ') || 'Unknown'}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Verify and Import Button */}
        <Button
          onClick={onVerifyAndImport}
          disabled={pendingCount === 0}
          className="w-full"
          size="lg"
        >
          {isComplete ? (
            <>
              <CheckCircle2 className="w-4 h-4 mr-2" />
              All Data Diffused
            </>
          ) : (
            <>
              Verify & Import to Ontology ({pendingCount} pending)
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}

/**
 * Diffusion Status Item
 */
function DiffusionStatusItem({
  label,
  status,
  message
}: {
  label: string;
  status: 'pending' | 'syncing' | 'complete' | 'error';
  message: string;
}) {
  const statusConfig = {
    pending: { color: 'text-gray-500', icon: '○', bg: 'bg-gray-50' },
    syncing: { color: 'text-blue-500', icon: '◌', bg: 'bg-blue-50' },
    complete: { color: 'text-green-500', icon: '●', bg: 'bg-green-50' },
    error: { color: 'text-red-500', icon: '✕', bg: 'bg-red-50' }
  };

  const config = statusConfig[status];

  return (
    <div className={`p-3 border rounded-md ${config.bg}`}>
      <div className="flex items-center gap-3">
        <span className={`text-xl ${config.color}`}>{config.icon}</span>
        <div className="flex-1">
          <p className="text-sm font-medium">{label}</p>
          <p className="text-xs text-gray-600">{message}</p>
        </div>
      </div>
    </div>
  );
}

export default RealTimeDealCreation;
