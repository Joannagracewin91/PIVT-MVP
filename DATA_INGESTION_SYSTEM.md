# PIVT Data Ingestion System

A comprehensive file ingestion and data diffusion system that enables spreadsheet and document uploads to flow through the entire PIVT platform.

## Overview

The Data Ingestion System provides:
- **File Upload**: Drag-and-drop support for Excel (.xlsx, .xls), CSV, and PDF files
- **Auto-Detection**: Intelligent document category detection (KYC, Waterfall, Cap Table, etc.)
- **Entity Extraction**: Automatic extraction of stakeholders, payments, tranches from uploaded data
- **Data Mapping**: Interactive column-to-field mapping with confidence scores
- **Entity Review**: Verification workflow for extracted entities
- **Data Diffusion**: Real-time sync of imported data across all components
- **Inline Editing**: Edit entity fields directly in the UI with instant sync

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                     File Upload Zone                             │
│  (Drag & Drop: Excel, CSV, PDF)                                 │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                  Document Category Detection                     │
│  (KYC | Waterfall | Cap Table | Financials | Payout | General)  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Data Mapping Editor                           │
│  (Column → Field mapping with confidence scores)                │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                  Entity Review Panel                             │
│  (Verify / Reject / Edit extracted entities)                    │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                 Data Ingestion Store (Zustand)                   │
│  ┌─────────┐  ┌──────────────┐  ┌─────────────────────────┐    │
│  │  Files  │  │ Entity Cache │  │ Subscribed Components   │    │
│  └─────────┘  └──────────────┘  └─────────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                  Data Diffusion Provider                         │
│  (Context provider for real-time data sync)                     │
└─────────────────────────────────────────────────────────────────┘
                              │
          ┌───────────────────┼───────────────────┐
          ▼                   ▼                   ▼
┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐
│   Ontology      │ │   PIVT Cover    │ │   PIVT Glass    │
│   Canvas        │ │   Mode          │ │   Mode          │
└─────────────────┘ └─────────────────┘ └─────────────────┘
```

## Components

### 1. DataIngestionStore (`src/stores/dataIngestionStore.ts`)

Zustand store managing all file upload and entity state:

```typescript
interface DataIngestionState {
  files: Map<string, UploadedFile>;
  entityCache: Map<string, MappedEntity>;
  subscribedComponents: Set<string>;
  
  // Actions
  uploadFile: (file: File) => Promise<string>;
  processFile: (fileId: string) => Promise<void>;
  verifyEntity: (entityId: string) => void;
  rejectEntity: (entityId: string, reason: string) => void;
  updateEntityData: (entityId: string, data: Record<string, any>) => void;
}
```

### 2. FileUploadZone (`src/components/data-ingestion/FileUploadZone.tsx`)

Drag-and-drop file upload with:
- Visual feedback during drag
- File type validation
- Upload progress tracking
- Multiple file support

### 3. DataMappingEditor (`src/components/data-ingestion/DataMappingEditor.tsx`)

Interactive column mapping:
- Auto-suggested mappings based on column names
- Confidence scores for each mapping
- Manual override capability
- Preview of mapped data

### 4. EntityReviewPanel (`src/components/data-ingestion/EntityReviewPanel.tsx`)

Entity verification workflow:
- List of extracted entities
- Verify/Reject actions
- Inline editing
- Bulk operations

### 5. DataIngestionHub (`src/components/data-ingestion/DataIngestionHub.tsx`)

Main modal combining all components:
- Step-by-step wizard flow
- Progress tracking
- Import summary

### 6. DataDiffusionProvider (`src/components/data-ingestion/DataDiffusionProvider.tsx`)

Context provider for data diffusion:
- Transforms raw entities to typed objects
- Provides specialized hooks for each entity type
- Enables real-time sync across components

### 7. InlineEntityEditor (`src/components/data-ingestion/InlineEntityEditor.tsx`)

Real-time inline editing:
- Click-to-edit fields
- Type-specific inputs (currency, percentage, date)
- Validation support
- Auto-save on blur/enter

## Usage

### Accessing the Enhanced Ontology

Navigate to `/ontology-enhanced` to access the new interactive ontology with file import capabilities.

### Using Data Diffusion Hooks

```typescript
import { useDiffusedStakeholders, useDiffusedPayments } from '@/components/data-ingestion';

function MyComponent() {
  const { stakeholders, verifyStakeholder, updateStakeholder } = useDiffusedStakeholders();
  const { payments, totalAmount } = useDiffusedPayments();
  
  return (
    <div>
      {stakeholders.map(s => (
        <div key={s.id}>
          {s.name} - {s.verified ? '✓' : '○'}
        </div>
      ))}
    </div>
  );
}
```

### Wrapping with DataDiffusionProvider

```typescript
import { DataDiffusionProvider } from '@/components/data-ingestion';

function App() {
  return (
    <DataDiffusionProvider>
      <YourComponents />
    </DataDiffusionProvider>
  );
}
```

## Document Categories

The system auto-detects these document categories:

| Category | Detection Keywords | Entity Types |
|----------|-------------------|--------------|
| **KYC** | kyc, identity, verification, compliance | Stakeholder with KYC data |
| **Waterfall** | waterfall, distribution, tranche, priority | Tranche, Distribution |
| **Cap Table** | cap table, shareholder, ownership, equity | Stakeholder with ownership |
| **Financials** | financial, balance, income, statement | Financial records |
| **Payout** | payout, payment, disbursement, transfer | Payment |
| **General** | (default) | Generic entities |

## Entity Types

### Stakeholder
```typescript
{
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  taxId?: string;
  role?: string;
  ownership?: number;
  bankInfo?: {
    bankName?: string;
    accountNumber?: string;
    routingNumber?: string;
  };
  kycStatus: 'pending' | 'verified' | 'rejected';
}
```

### Payment
```typescript
{
  recipient: string;
  amount: number;
  bankName?: string;
  accountNumber?: string;
  paymentDate?: Date;
  status: 'pending' | 'verified' | 'rejected';
}
```

### Tranche
```typescript
{
  name: string;
  priority: number;
  amount: number;
  percentage?: number;
  recipient?: string;
  paymentType?: string;
}
```

## Performance Optimizations

Following the PIVT "Musk Speed Obsession" mandate:

1. **Parallel Processing**: File parsing and entity extraction run in parallel
2. **Lazy Loading**: Heavy components (ReactFlow) are lazy-loaded
3. **Memoization**: Expensive computations are memoized with useMemo
4. **Optimistic Updates**: UI updates immediately, syncs in background
5. **Batch Operations**: Bulk verify/reject operations for efficiency

## Routes

- `/ontology-enhanced` - Enhanced interactive ontology with file import
- `/pivt` - PIVT Complete with data diffusion integration

## Files Added

```
src/
├── stores/
│   └── dataIngestionStore.ts          # Zustand store for file/entity management
├── components/
│   └── data-ingestion/
│       ├── index.ts                   # Exports
│       ├── FileUploadZone.tsx         # Drag-and-drop upload
│       ├── DataMappingEditor.tsx      # Column mapping
│       ├── EntityReviewPanel.tsx      # Entity verification
│       ├── DataIngestionHub.tsx       # Main modal
│       ├── DataDiffusionProvider.tsx  # Context provider
│       └── InlineEntityEditor.tsx     # Inline editing
├── hooks/
│   └── useDataDiffusion.ts            # Data diffusion hooks
├── lib/
│   └── ontology-ui/
│       └── OntologyCanvasEnhanced.tsx # Enhanced ontology canvas
└── pages/
    └── OntologyEnhanced.tsx           # Enhanced ontology page
```
