# Multi-Document Real-Time Ingestion & Platform Diffusion

## Overview

This document describes the enhanced real-time ingestion and data diffusion system that enables:

1. **Multi-Document Type Support** - Extensible registry for different document types (KYC, Waterfall, Financials, etc.)
2. **Real-Time Data Diffusion** - Automatic propagation of ingested data throughout the platform
3. **Streaming Extraction** - Incremental extraction updates with progress tracking
4. **Unified Data Transformation** - Common schema normalization across all document types
5. **Event-Based Architecture** - Pub/sub system for platform-wide data synchronization

## Architecture

### Components

#### 1. Document Type Registry (`src/services/documentTypeRegistry.ts`)

Extensible registry for managing document types and their extraction rules.

**Features:**
- Register custom document type handlers
- Define fields, validators, and transformers per document type
- Support for KYC, Waterfall, Financials, Payout, Banking documents
- Built-in validators for common data types

**Usage:**
```typescript
import registry from '@/services/documentTypeRegistry';

// Get handler for document type
const handler = registry.getHandler('kyc');

// Extract fields from document
const extracted = registry.extractFields('kyc', data);

// Validate extracted data
const result = registry.validate('kyc', data);
// result: { isValid: boolean, errors: ValidationError[], warnings: ValidationWarning[] }

// Subscribe to data changes
const unsubscribe = registry.onDataChange((event) => {
  console.log('Data changed:', event);
});
```

#### 2. Real-Time Diffusion Engine (`src/services/realtimeDiffusion.ts`)

Central engine for handling data transformation and real-time broadcasting.

**Features:**
- Unified data transformation to common platform schema
- Real-time event broadcasting with priority queuing
- Multi-target distribution (ontology, UI, cache, analytics)
- Automatic data merging and conflict detection

**Usage:**
```typescript
import { diffusionEngine, transformer } from '@/services/realtimeDiffusion';

// Transform and ingest data
const event = await diffusionEngine.ingest(
  data,
  'kyc',                    // document category
  'stakeholder',            // entity type
  {
    documentId: 'doc-123',
    dealId: 'deal-456',
    userId: 'user-789',
    priority: 'high'
  },
  [
    { service: 'ontology', requiresAuth: true, queueIfOffline: true },
    { service: 'ui', requiresAuth: true, queueIfOffline: true },
    { service: 'analytics', requiresAuth: true, queueIfOffline: true }
  ]
);

// Update existing data
await diffusionEngine.update(
  'entity-123',
  { updated_field: 'value' },
  'kyc',
  'stakeholder'
);

// Subscribe to events
diffusionEngine.subscribe(
  'my-service',
  'data_ingested',
  (event) => console.log('New data:', event)
);
```

#### 3. Platform Diffusion Hooks (`src/hooks/usePlatformDiffusion.ts`)

React hooks for components to subscribe to real-time data changes.

**Available Hooks:**

##### `usePlatformDiffusion(service, eventType?, onData?)`
Basic subscription to platform data events.

```typescript
const { events, status, lastEvent } = usePlatformDiffusion(
  'my-component',
  'data_ingested'
);
```

##### `useRealtimeDataIngestion(documentId?)`
Subscribe to real-time document ingestion.

```typescript
const { ingestedData, isProcessing, progress } = useRealtimeDataIngestion('doc-123');
```

##### `useEntitySubscription(entityTypes)`
Subscribe to specific entity types.

```typescript
const { entities, entityCount } = useEntitySubscription(['stakeholder', 'payment']);
```

##### `useDocumentProcessingStream(documentId)`
Stream document processing status with stages.

```typescript
const { processingStages, overallProgress, errors } = useDocumentProcessingStream('doc-123');
```

##### `useMultiDocumentSync(documentIds)`
Synchronize multiple documents and detect discrepancies.

```typescript
const { syncedData, mergedData, discrepancies } = useMultiDocumentSync(['doc-1', 'doc-2']);
```

##### `useOntologySync(dealId?)`
Real-time synchronization with ontology system.

```typescript
const { ontologyUpdates, syncStatus } = useOntologySync('deal-123');
```

##### `useCacheSync()`
Keep cache consistent with ingested data.

```typescript
const { cacheStats, recordHit, recordMiss } = useCacheSync();
```

##### `useNotificationStream(priority?)`
Stream notifications with filtering.

```typescript
const { notifications, count, dismiss } = useNotificationStream('high');
```

### 4. Streaming Extraction (`supabase/functions/_shared/streamingExtraction.ts`)

Enable real-time extraction progress updates from edge functions.

**Features:**
- Real-time progress streaming via Supabase Realtime
- Batch buffering and auto-flushing
- Audit trail storage in database
- Error handling and recovery

**Usage in Edge Functions:**

```typescript
import { StreamingExtractor, processWithStreaming } from './_shared/streamingExtraction.ts';

export const handler = async (req: Request) => {
  const body = await req.json();

  return await processWithStreaming(
    body.documentId,
    body.dealId,
    async (streamer) => {
      // Stream extraction progress
      await streamer.stream('parsing', {}, 10);

      // Extract fields
      const fields = await extractFields(body.data);
      await streamer.streamFields(fields, 0.9, 30);

      // Validate
      const validation = await validateFields(fields);
      await streamer.streamValidation(validation.isValid, validation.errors, validation.warnings, 60);

      // Complete
      await streamer.streamComplete({ fields, validation });

      return { success: true, data: fields };
    }
  );
};
```

### 5. Data Ingestion Store Integration (`src/stores/dataIngestionStore.ts`)

Enhanced with automatic diffusion throughout the platform.

```typescript
import { useDataIngestionStore } from '@/stores/dataIngestionStore';

const store = useDataIngestionStore();

// Upload file - automatically triggers diffusion
const fileId = await store.uploadFile(file);

// Verify entity - broadcasts to all subscribers
store.verifyEntity(entityId);

// Import verified entities - diffuses throughout platform
await store.importAllVerified();
```

## Data Flow

### Real-Time Ingestion Flow

```
┌─────────────────────────────────┐
│  User Uploads File              │
│  FileUploadZone Component       │
└──────────────┬──────────────────┘
               │
               ▼
┌─────────────────────────────────┐
│  uploadFile()                   │
│  - Detect file type             │
│  - Read file data               │
│  - Store in dataIngestionStore  │
└──────────────┬──────────────────┘
               │
               ▼
┌─────────────────────────────────┐
│  processFile()                  │
│  - Parse spreadsheet/JSON       │
│  - Detect document category     │
│  - Map columns to fields        │
└──────────────┬──────────────────┘
               │
               ▼
┌─────────────────────────────────┐
│  mapToEntities()                │
│  - Extract entities             │
│  - Validate data                │
│  - Store in entity cache        │
└──────────────┬──────────────────┘
               │
               ▼
┌─────────────────────────────────┐
│  verifyEntity()                 │
│  - User verifies extracted data │
└──────────────┬──────────────────┘
               │
               ▼
┌─────────────────────────────────┐
│  importAllVerified()            │
│  - Transform data               │
│  - Send to diffusionEngine      │
└──────────────┬──────────────────┘
               │
               ▼
┌─────────────────────────────────┐
│  diffusionEngine.ingest()       │
│  - Normalize data               │
│  - Validate schema              │
│  - Queue event                  │
└──────────────┬──────────────────┘
               │
               ▼
┌─────────────────────────────────┐
│  broadcastEvent()               │
│  - Emit to registry             │
│  - Notify subscribers           │
│  - Update caches               │
└──────────────┬──────────────────┘
               │
               ▼
┌─────────────────────────────────┐
│  Components Via Hooks           │
│  usePlatformDiffusion()         │
│  useEntitySubscription()        │
│  useOntologySync()              │
└─────────────────────────────────┘
```

### Streaming Extraction Flow

```
┌─────────────────────────────────┐
│  Edge Function Started          │
│  document-ingest               │
└──────────────┬──────────────────┘
               │
               ▼
┌─────────────────────────────────┐
│  StreamingExtractor Created     │
│  - Setup Realtime channel       │
│  - Configure buffering          │
└──────────────┬──────────────────┘
               │
               ▼
┌─────────────────────────────────┐
│  stream('parsing', {}, 10)      │
│  - Buffer update                │
└──────────────┬──────────────────┘
               │
               ▼
┌─────────────────────────────────┐
│  streamFields(fields, 0.9, 30)  │
│  - Buffer extraction update     │
│  - Auto-flush if full           │
└──────────────┬──────────────────┘
               │
               ▼
┌─────────────────────────────────┐
│  Realtime Broadcast             │
│  extraction_update event        │
│  Subscribers receive live       │
└──────────────┬──────────────────┘
               │
               ▼
┌─────────────────────────────────┐
│  Frontend Hook Receives         │
│  useDocumentProcessingStream    │
│  Component Updates Progress     │
└─────────────────────────────────┘
```

## Implementation Examples

### Example 1: Upload and Watch Progress

```typescript
import { useRealtimeDataIngestion } from '@/hooks/usePlatformDiffusion';
import { useDataIngestionStore } from '@/stores/dataIngestionStore';

function UploadProgressComponent() {
  const uploadFile = useDataIngestionStore(s => s.uploadFile);
  const [docId, setDocId] = useState<string>();

  const { ingestedData, progress } = useRealtimeDataIngestion(docId);

  const handleUpload = async (file: File) => {
    const fileId = await uploadFile(file);
    setDocId(fileId);
  };

  return (
    <div>
      <input type="file" onChange={e => e.target.files && handleUpload(e.target.files[0])} />
      <progress value={progress} max={100} />
      {ingestedData && <pre>{JSON.stringify(ingestedData, null, 2)}</pre>}
    </div>
  );
}
```

### Example 2: Monitor Multiple Document Synchronization

```typescript
import { useMultiDocumentSync } from '@/hooks/usePlatformDiffusion';

function MultiDocumentSync() {
  const { syncedData, mergedData, discrepancies } = useMultiDocumentSync([
    'doc-1',
    'doc-2',
    'doc-3'
  ]);

  return (
    <div>
      <h2>Synced Documents: {Object.keys(syncedData).length}</h2>
      <h2>Discrepancies: {discrepancies.length}</h2>
      {discrepancies.map((d, i) => (
        <div key={i}>
          <strong>{d.field}</strong>
          <pre>{JSON.stringify(d.sources, null, 2)}</pre>
        </div>
      ))}
    </div>
  );
}
```

### Example 3: Real-Time Entity Subscription

```typescript
import { useEntitySubscription } from '@/hooks/usePlatformDiffusion';

function StakeholderMonitor() {
  const { entities, entityCount } = useEntitySubscription(['stakeholder', 'kyc_check']);

  return (
    <div>
      <h2>Active Stakeholders: {entityCount}</h2>
      <ul>
        {entities.map(entity => (
          <li key={entity.entityId}>
            {entity.name} - {entity.kyc_status}
          </li>
        ))}
      </ul>
    </div>
  );
}
```

## Extending Document Types

To add a new document type:

```typescript
import registry, { DocumentTypeHandler, DocumentField } from '@/services/documentTypeRegistry';

const customFields: DocumentField[] = [
  {
    id: 'field_1',
    name: 'field_1',
    label: 'Field 1',
    dataType: 'string',
    required: true,
    searchTerms: ['field1', 'f1']
  }
];

const customHandler: DocumentTypeHandler = {
  name: 'Custom Document Type',
  category: 'custom',
  mimeTypes: ['application/json', 'text/csv'],
  extensions: ['json', 'csv'],
  fields: customFields,
  entityMappings: {
    'custom_entity': 'document'
  }
};

registry.register(customHandler);
```

## Performance Considerations

1. **Event Queue**: Events are prioritized by criticality (critical > high > medium > low)
2. **Batch Buffering**: Streaming updates are batched and auto-flushed every 1s or when buffer reaches 5 items
3. **Lazy Loading**: Components only process events relevant to their entity types
4. **Memoization**: Hook results are memoized to prevent unnecessary re-renders
5. **Offline Support**: Events can be queued for delivery when connection is restored

## Error Handling

- Failed diffusion events are retained in buffer for retry
- Validation errors are tracked and surfaced in UI
- Processing stage errors include detailed error messages
- Failed extractions don't block subsequent stages

## Future Enhancements

1. **Conflict Resolution**: Automatic merging strategies for conflicting data
2. **Custom Transformers**: User-definable data transformation pipelines
3. **Audit Trail**: Full audit log of all data transformations
4. **Machine Learning**: ML-powered field detection and entity linking
5. **Webhook Integration**: Outbound webhooks for external system integration

## Troubleshooting

### Data not diffusing to all components
- Verify component subscribed via `usePlatformDiffusion` hook
- Check network connectivity and Realtime channel status
- Ensure correct `service` and `eventType` filters

### Streaming extraction not showing progress
- Verify edge function uses `StreamingExtractor`
- Check Realtime channel subscription in browser
- Confirm extraction updates being buffered and flushed

### Memory usage growing
- Monitor event queue length via `diffusionEngine.getStatus()`
- Adjust batch size and flush interval in streaming config
- Implement cleanup of old events from cache

## Testing

```bash
# Test document type registry
npm run test -- documentTypeRegistry.test.ts

# Test diffusion engine
npm run test -- realtimeDiffusion.test.ts

# Test hooks
npm run test -- usePlatformDiffusion.test.ts
```
