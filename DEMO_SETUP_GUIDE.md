# PE Deal Ingestion Demo Setup Guide

## Overview

This guide walks you through setting up and running a complete PE deal ingestion demo that showcases:

- Real-time multi-document upload and ingestion
- Automatic document categorization and entity extraction
- Live platform diffusion across all systems
- Real-time metrics and investment analysis
- Complete end-to-end workflow from deal creation to data synchronization

## Prerequisites

Before running the demo, ensure you have:

1. **Node.js** - v16 or higher
2. **Supabase Account** - For database and Realtime
3. **Project Dependencies** - All npm packages installed
4. **Environment Variables** - Properly configured

## Quick Start (5 minutes)

### Step 1: Navigate to Demo Page

```bash
# In your browser, go to:
http://localhost:3000/demo

# Or add a route in your router:
import { DemoPage } from '@/pages/DemoPage';
<Route path="/demo" element={<DemoPage />} />
```

### Step 2: Click "Start Complete Demo"

The demo will automatically:
1. Create a deal (TechCorp Acquisition - $450M)
2. Upload 5 mock CSV documents
3. Extract ~26 entities
4. Verify all entities
5. Import to ontology
6. Verify diffusion across platform

**Total time:** ~10-15 seconds

### Step 3: Watch Real-Time Metrics

The dashboard updates live showing:
- Entities extracted count
- Entities verified count
- Entities synced to ontology
- Real-time events broadcast
- Deal investment metrics

## What You're Looking At

### Demo Page Structure

```
┌─ Demo Page
│
├─ Tabs: Orchestrator | Analytics | How It Works
│
├─ Orchestrator Tab
│  ├─ Control buttons (Start, Reset)
│  ├─ Overall progress bar
│  ├─ 9-step workflow visualization
│  └─ Real-time metrics and event stream
│
├─ Analytics Tab
│  ├─ Investment metrics (IRR, MOIC, multiples)
│  ├─ Transaction structure charts
│  ├─ Capitalization table
│  ├─ Waterfall distribution
│  └─ Financial projections
│
└─ How It Works Tab
   ├─ Step-by-step explanation
   ├─ Data flow diagram
   └─ Entity extraction list
```

## The Demo Deal: TechCorp Acquisition

### Deal Summary

| Metric | Value |
|--------|-------|
| **Target** | TechCorp Inc. (SaaS platform) |
| **Consideration** | $450,000,000 |
| **Entry Multiple** | 8.5x EBITDA |
| **Buyer** | Horizon Capital Partners |
| **Seller** | TechCorp Inc. |
| **Structure** | Leveraged Buyout (LBO) |
| **Equity** | $180M (40%) |
| **Debt** | $270M (60%) |
| **Projected IRR** | 28.5% |
| **Projected MOIC** | 3.2x |
| **Target Exit** | 5 years at 12x EBITDA |

### Mock Documents Uploaded

The demo simulates uploading 5 documents:

#### 1. **Stakeholders.csv** (KYC Document)
- Contains 5 stakeholders with full details
- Fields: name, tax_id, email, address, bank info, kyc_status
- **Entities Extracted:** 5 stakeholders
- **Auto-Categorized As:** KYC

#### 2. **Cap Table.csv** (Capitalization)
- Shows post-acquisition ownership structure
- Fields: shareholder, class, shares, ownership %, vesting
- **Entities Extracted:** 5 cap table entries
- **Auto-Categorized As:** Cap Table

#### 3. **Waterfall.csv** (Distribution)
- Priority waterfall for exit proceeds
- Fields: priority, tranche, amount, recipient, timing
- **Entities Extracted:** 6 waterfall tranches
- **Auto-Categorized As:** Waterfall

#### 4. **Payments.csv** (Payout Schedule)
- Payment schedule and wiring instructions
- Fields: recipient, amount, bank, account, routing
- **Entities Extracted:** 5 payments
- **Auto-Categorized As:** Payout

#### 5. **Financials.csv** (Financial Statements)
- LTM and projected financial metrics
- Fields: revenue, EBITDA, margins, ratios
- **Entities Extracted:** Financial records
- **Auto-Categorized As:** Financials

**Total Entities Extracted: 26+**

## Workflow Step-by-Step

### Step 1: Create Deal
```
Status: IN-PROGRESS → COMPLETED
Output: Deal ID generated and broadcast
Result: Deal available in real-time subscriptions
```

### Step 2-6: Upload Documents
```
Status: Each file processes sequentially
Output: File metadata broadcast with deal context
Result: Each file appears in dashboard as "Parsing"
Timeline: 300ms between file uploads (for demo visibility)
```

### Step 7: Verify Entities
```
Status: Entity verification triggered
Output: All pending entities marked as verified
Result: Verified count increases in dashboard
Timing: ~500ms wait for batch processing
```

### Step 8: Import to Ontology
```
Status: Verified entities sent to diffusion engine
Output: Each entity transformed and normalized
Result: Data synced to knowledge graph (ontology)
Timing: ~1.5s for ontology sync
```

### Step 9: Verify Diffusion
```
Status: Final verification that data reached all systems
Output: Confirmation dashboard with metrics
Result: Demo complete with all data diffused
```

## Metrics Explained

### Real-Time Metrics (Orchestrator Tab)

**Entities Extracted**
- Total count of entities pulled from documents
- Shows breakdown: 5 stakeholders, 5 cap table, 6 waterfall, 5 payments

**Entities Verified**
- Count of entities marked as correct/ready for import
- In demo: all entities auto-verified
- In real use: users review and correct here

**Entities Synced to Ontology**
- Count of entities successfully imported to knowledge graph
- Indicates successful platform diffusion

**Events Broadcast**
- Total number of events sent through diffusion engine
- Each change triggers an event
- Shows platform-wide communication happening

### Investment Analytics (Analytics Tab)

**Entry Multiple**
- Purchase price ÷ LTM EBITDA
- Shows valuation paid for the company

**Exit Multiple**
- Target sale multiple (typically public company equivalent)
- Used to project exit value

**Projected IRR**
- Internal Rate of Return over 5 years
- PE target typically 20%+ IRR

**Projected MOIC**
- Multiple on Invested Capital
- Total return ÷ equity invested
- PE target typically 2.5x+ MOIC

**Transaction Structure**
- Pie chart showing equity vs debt split

**Cap Table**
- Ownership percentages after acquisition

**Waterfall**
- Priority order of distributions at exit

## Monitoring Real-Time Diffusion

### What to Watch For

1. **Progress Bar**
   - Shows overall workflow completion
   - Updates as each step completes

2. **Step Cards**
   - Turn green when completed
   - Show timestamp of completion
   - Display relevant metrics (entity count, etc.)

3. **Metrics Panel**
   - Live updating numbers
   - Shows data reaching different systems
   - Cache hit rates, sync status

4. **Event Stream**
   - Shows each broadcast event
   - Includes target systems
   - Timestamps and priorities

## Checking Data in Console

While the demo runs, you can check the browser console (F12) for:

```javascript
// Real-time diffusion events
diffusionEngine.subscribe('demo', 'all', (event) => {
  console.log('Event received:', event);
});

// Entity cache
const entityCache = useDataIngestionStore.getState().entityCache;
console.log('Entities:', Array.from(entityCache.values()));

// Diffusion status
const status = diffusionEngine.getStatus();
console.log('Queue length:', status.queueLength);
```

## Troubleshooting

### Demo Doesn't Start

**Issue:** Click starts but nothing happens

**Solutions:**
1. Check browser console for errors (F12)
2. Verify all stores are initialized
3. Try resetting with "Reset" button
4. Refresh page and try again

### Metrics Not Updating

**Issue:** Dashboard shows 0 entities

**Solutions:**
1. Demo might still be processing (wait 10s)
2. Check that file parsing succeeded (look at step 2-6)
3. Verify entity extraction step completed
4. Check browser network tab for failed requests

### Ontology Sync Shows "Error"

**Issue:** Step 8 shows error status

**Solutions:**
1. Ensure Supabase is connected
2. Check that previous steps completed successfully
3. Verify database tables exist
4. Check Supabase credentials in .env

### Some Data Missing

**Issue:** Dashboard shows fewer entities than expected

**Solutions:**
1. Some entities might fail validation (this is normal)
2. Check the error details in the step card
3. Verify the mock data isn't corrupted
4. Regenerate mock files with: `generateAllMockFiles()`

## Advanced: Understanding the Code Flow

### File Structure

```
src/
├── data/
│  └── mockPEDealData.ts          # Mock data generation
├── services/
│  ├── documentTypeRegistry.ts     # Document type handling
│  └── realtimeDiffusion.ts        # Diffusion engine
├── hooks/
│  └── usePlatformDiffusion.ts     # Real-time hooks
├── stores/
│  └── dataIngestionStore.ts       # State management
├── components/
│  └── demo/
│     ├── DemoOrchestrator.tsx      # Workflow orchestration
│     └── PEAnalyticsDashboard.tsx  # Analytics display
└── pages/
   └── DemoPage.tsx                # Main demo page
```

### Key Functions

**generateAllMockFiles()**
```typescript
// Generates CSV content for all 5 mock documents
const mockFiles = generateAllMockFiles();
mockFiles.stakeholders.content  // CSV string
mockFiles.capTable.content      // CSV string
// etc.
```

**diffusionEngine.ingest()**
```typescript
// Broadcast data through platform
await diffusionEngine.ingest(
  data,              // The data object
  'category',        // Document category (kyc, waterfall, etc.)
  'entityType',      // Entity type (stakeholder, payment, etc.)
  metadata,          // Deal context
  targets            // Target services
);
```

**usePlatformDiffusion()**
```typescript
// Subscribe to real-time data
const { events, status } = usePlatformDiffusion(
  'service-name',
  'event-type',
  (event) => { /* handle event */ }
);
```

## Customizing the Demo

### Change Deal Values

Edit `src/data/mockPEDealData.ts`:

```typescript
export const MOCK_DEAL = {
  name: 'Your Deal Name',
  consideration: 500_000_000,  // Different amount
  buyer: 'Your PE Firm',
  seller: 'Target Company',
  // ... etc
};
```

### Add More Stakeholders

```typescript
export const MOCK_STAKEHOLDERS: MockStakeholder[] = [
  // ... existing
  {
    name: 'New Stakeholder',
    // ... fields
  }
];
```

### Change Waterfall Priority

Edit the MOCK_WATERFALL array to adjust distribution order or amounts.

### Add Custom Document Type

Add to document type registry in `src/services/documentTypeRegistry.ts`.

## Performance Notes

- **Upload speed:** ~100ms per file in demo
- **Entity extraction:** ~500ms total
- **Diffusion latency:** <100ms per event
- **Dashboard updates:** Real-time via React hooks
- **Metrics calculation:** Sub-10ms

## Real-World Usage

This demo shows how the system works, but in production:

1. **Real Files:** Users upload actual deal documents
2. **Manual Verification:** Users review extracted entities
3. **Corrections:** Users can edit incorrect data
4. **Batch Operations:** Multiple entities processed together
5. **Error Handling:** Failed extractions flagged for review
6. **Audit Trail:** All changes logged

## Next Steps

After running the demo:

1. **Explore Analytics Tab** - See PE investment metrics
2. **Review How It Works** - Understand data flow
3. **Check Event Stream** - See real-time broadcasts
4. **Customize Data** - Try different deal scenarios
5. **Integrate Real Data** - Connect to actual deal documents

## Support & Questions

If you encounter issues:

1. **Check Console:** Browser F12 → Console tab
2. **Review Logs:** Look at step details for errors
3. **Verify Setup:** Ensure all environment variables set
4. **Test Individually:** Try each component separately
5. **Check Documentation:** See MULTI_DOCUMENT_REALTIME_INGESTION.md

## Summary

The demo successfully shows:

✅ Multi-document ingestion from different sources
✅ Automatic categorization based on content
✅ Entity extraction with confidence scoring
✅ Real-time platform diffusion
✅ Live dashboard updates
✅ Investment analytics and metrics
✅ Complete end-to-end workflow
✅ Data synchronization across systems

**Run time:** ~10-15 seconds for complete workflow
**Entities extracted:** 26+ from 5 documents
**Data diffused to:** Ontology, UI, Analytics, Notifications
**Real-time updates:** All metrics updated live

Enjoy the demo! 🎉
