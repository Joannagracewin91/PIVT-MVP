# Unified Cover/Glass Mode Implementation

## Overview

This implementation unifies Cover Mode and Glass Mode into **ONE connected system** for the PIVT disbursement platform. Both modes now share the same data store, and context is preserved during mode transitions.

## Architecture

### Single Source of Truth: Zustand Store

The new `pivtStore.ts` provides a centralized state management solution:

```typescript
// src/stores/pivtStore.ts
interface PIVTStore {
  // Data
  deals: Deal[];
  stakeholders: Stakeholder[];
  documents: Document[];
  payments: Payment[];
  
  // Selection State
  selectedDealId: string | null;
  selectedEntity: SelectedEntity | null;
  
  // UI State
  mode: ViewMode;  // 'cover' | 'glass'
  activeSection: ActiveSection;
  inspectorOpen: boolean;
  searchOpen: boolean;
  
  // Actions
  toggleMode: () => void;
  selectEntityById: (id: string, type: EntityType) => void;
  // ... more actions
}
```

### Key Components

| Component | Purpose |
|-----------|---------|
| `PIVTCompleteUnified.tsx` | Main unified interface component |
| `pivtStore.ts` | Zustand store for shared state |
| `EntityInspector.tsx` | Slide-out panel for entity details |
| `HeaderModeToggle.tsx` | Persistent mode toggle in header |
| `StakeholdersCoverEnhanced.tsx` | Cover mode stakeholders with sync |
| `StakeholdersGlassEnhanced.tsx` | Glass mode stakeholders with sync |
| `ApprovalsCoverEnhanced.tsx` | Approvals with SlideToConfirm |

## Features Implemented

### 1. Mode Toggle with Context Preservation

The mode toggle preserves the current section and selected entity when switching between Cover and Glass modes. The URL structure reflects both mode and section:

```
/pivt                           → Cover mode, Command Center
/pivt?mode=glass                → Glass mode, Command Center
/pivt?section=stakeholders      → Cover mode, Stakeholders
/pivt?mode=glass&section=stakeholders → Glass mode, Stakeholders
```

### 2. Entity Selection Sync

When you select an entity (stakeholder, payment, document) in one mode, the selection persists when you toggle to the other mode. A toast notification shows the selected entity and prompts to switch modes.

### 3. EntityInspector Panel

A slide-out panel that appears when an entity is selected, showing:

- Entity name and type with status badge
- Contact information
- Compliance status (KYC, Bank connection)
- Disbursement amount
- Related entities (documents, payments)
- Audit trail
- Action buttons (Contact, Open)

### 4. Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `⌘K` / `Ctrl+K` | Open global search |
| `⌘G` / `Ctrl+G` | Toggle Cover/Glass mode |
| `⌘O` / `Ctrl+O` | Open full ontology view |
| `Escape` | Close search/inspector |

### 5. Enhanced Approvals

The `ApprovalsCoverEnhanced` component integrates:

- **FlightCheck**: Pre-flight verification checklist
- **SlideToConfirm**: Swipe-to-approve payment gesture
- **Payment Queue**: List of pending payments
- **Recent Activity**: Audit trail of recent actions

## File Changes

### New Files

```
src/stores/
├── index.ts
└── pivtStore.ts

src/components/pivt-complete/
├── PIVTCompleteUnified.tsx
├── shared/
│   ├── EntityInspector.tsx
│   └── HeaderModeToggle.tsx
├── cover/
│   ├── StakeholdersCoverEnhanced.tsx
│   └── ApprovalsCoverEnhanced.tsx
└── glass/
    └── StakeholdersGlassEnhanced.tsx
```

### Modified Files

```
src/pages/PIVTCompletePage.tsx
src/components/pivt-complete/index.ts
src/components/pivt-complete/shared/index.ts
src/components/pivt-complete/cover/index.ts
src/components/pivt-complete/glass/index.ts
```

## Usage

The unified interface is automatically used when navigating to `/pivt`. The `PIVTCompletePage` now wraps `PIVTCompleteUnified` instead of the original `PIVTComplete`.

### Selecting Entities

Click on any stakeholder, payment, or document to:
1. Open the EntityInspector panel
2. Highlight the entity in the list/graph
3. Show a toast with mode switch prompt

### Switching Modes

Use any of these methods:
1. Click the Cover/Glass toggle in the header
2. Click the toggle in the sidebar
3. Press `⌘G` / `Ctrl+G`

### Viewing Ontology

In Glass mode, additional options appear:
- "Full Ontology" button in header (`⌘O`)
- Quick links in sidebar to full views

## Technical Notes

### State Persistence

The Zustand store uses `subscribeWithSelector` middleware for efficient re-renders. Only components that subscribe to specific slices will re-render when those slices change.

### URL Sync

The component uses React Router's `useSearchParams` to sync state with the URL. This enables:
- Deep linking to specific modes/sections
- Browser back/forward navigation
- Shareable URLs

### Animation

All transitions use Framer Motion with the shared `springConfig` for consistent, smooth animations across the application.

## Future Enhancements

Potential improvements for future iterations:

1. **Persist mode preference** in localStorage
2. **Entity history** for quick navigation to recently viewed entities
3. **Bulk selection** for batch operations
4. **Filter sync** between modes
5. **Real-time updates** via WebSocket integration
