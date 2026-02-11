# Deal Relationship Graph (DealOntologyView) Test Plan

## Overview

This document provides a comprehensive test plan for the Deal Relationship Graph component (`DealOntologyView.tsx`), which serves as the "God View" of the PIVT platform. The component visualizes how all entities in a deal connect to each other through an interactive knowledge graph.

**Component Location:** `src/components/deal-graph/DealOntologyView.tsx`  
**Route:** `/deal-ontology` or `/deal-ontology/:dealId`  
**Test Environment:** https://pivt-flow.vercel.app/deal-ontology

---

## 1. Entity Type Tests

### 1.1 Node Type Rendering

| Test ID | Test Case | Expected Result | Priority |
|---------|-----------|-----------------|----------|
| ENT-001 | Stakeholder nodes display User icon | Blue User icon (👤) with `#60A5FA` color | High |
| ENT-002 | Payment nodes display Dollar icon | Green DollarSign icon (💵) with `#34D399` color | High |
| ENT-003 | Document nodes display File icon | Purple FileText icon (📄) with `#A78BFA` color | High |
| ENT-004 | Discrepancy nodes display Warning icon | Yellow AlertTriangle icon (⚠️) with `#FBBF24` color | High |
| ENT-005 | Wire nodes display Building icon | Pink Building icon (🏦) with `#F472B6` color | High |

### 1.2 Node Type Configuration

```typescript
// Expected configuration
const ENTITY_CONFIG = {
  stakeholder: { icon: User, color: '#60A5FA', bgColor: 'rgba(96, 165, 250, 0.2)' },
  payment: { icon: DollarSign, color: '#34D399', bgColor: 'rgba(52, 211, 153, 0.2)' },
  document: { icon: FileText, color: '#A78BFA', bgColor: 'rgba(167, 139, 250, 0.2)' },
  discrepancy: { icon: AlertTriangle, color: '#FBBF24', bgColor: 'rgba(251, 191, 36, 0.2)' },
  wire: { icon: Building, color: '#F472B6', bgColor: 'rgba(244, 114, 182, 0.2)' },
};
```

**Test Steps:**
1. Navigate to `/deal-ontology`
2. Verify each entity type has correct icon
3. Verify each entity type has correct color scheme
4. Verify background colors match specification

---

## 2. Status Color-Coding Tests

### 2.1 Status Color Matrix

| Test ID | Status | Fill Color | Stroke Color | Glow Color | Ring Style |
|---------|--------|------------|--------------|------------|------------|
| STA-001 | Verified | `#10B981` (Green) | `#059669` | `rgba(16, 185, 129, 0.5)` | Solid green ring |
| STA-002 | Pending | `#F59E0B` (Yellow) | `#D97706` | `rgba(245, 158, 11, 0.5)` | Solid yellow ring |
| STA-003 | Critical | `#EF4444` (Red) | `#DC2626` | `rgba(239, 68, 68, 0.5)` | Solid red ring + pulse animation |
| STA-004 | Resolved | `#6B7280` (Gray) | `#4B5563` | `rgba(107, 114, 128, 0.3)` | Solid gray ring |

### 2.2 Status Visual Tests

| Test ID | Test Case | Expected Result | Priority |
|---------|-----------|-----------------|----------|
| STA-005 | Verified nodes have green ring | Green outer ring visible around node | High |
| STA-006 | Pending nodes have yellow ring | Yellow outer ring visible around node | High |
| STA-007 | Critical nodes have red ring | Red outer ring visible around node | High |
| STA-008 | Critical nodes pulse animation | Red nodes have animated pulse effect | High |
| STA-009 | Resolved nodes have gray ring | Gray outer ring visible around node | Medium |
| STA-010 | Status ring visibility at zoom levels | Rings visible at 50%, 100%, 200% zoom | Medium |

**Test Steps:**
1. Navigate to `/deal-ontology`
2. Identify nodes of each status type
3. Verify ring colors match specification
4. Verify critical nodes have pulsing animation
5. Test visibility at different zoom levels

---

## 3. Relationship Edge Tests

### 3.1 Edge Type Configuration

| Test ID | Relation | Color | Line Style | Label |
|---------|----------|-------|------------|-------|
| EDG-001 | `owns` | `#60A5FA` (Blue) | Solid | "owns" |
| EDG-002 | `receives` | `#34D399` (Green) | Solid | "receives" |
| EDG-003 | `flagged_in` | `#FBBF24` (Yellow) | Solid | "flagged in" |
| EDG-004 | `verified_by` | `#10B981` (Green) | Solid | "verified by" |
| EDG-005 | `references` | `#A78BFA` (Purple) | Solid | "references" |
| EDG-006 | `blocks` | `#EF4444` (Red) | **Dashed** | "blocks" |

### 3.2 Edge Visual Tests

| Test ID | Test Case | Expected Result | Priority |
|---------|-----------|-----------------|----------|
| EDG-007 | `blocks` edges are dashed | Red dashed line (`strokeDasharray: '4,4'`) | High |
| EDG-008 | Arrow heads point to target | Arrow polygon at end of edge | High |
| EDG-009 | Edge labels show on hover | Relation label appears when edge highlighted | High |
| EDG-010 | Edges connect node centers | Lines originate/terminate at node boundaries | Medium |
| EDG-011 | Edge opacity changes on selection | Selected edges: 100%, others: 40%, dimmed: 15% | Medium |

**Test Steps:**
1. Navigate to `/deal-ontology`
2. Identify edges of each relation type
3. Verify `blocks` edges are dashed red
4. Hover over edges to verify labels appear
5. Click nodes to verify edge highlighting

---

## 4. Interactive Node Tests

### 4.1 Click Interactions

| Test ID | Test Case | Expected Result | Priority |
|---------|-----------|-----------------|----------|
| INT-001 | Click node opens details panel | Right panel slides in with node info | High |
| INT-002 | Click same node closes panel | Panel slides out | High |
| INT-003 | Click different node switches panel | Panel updates to new node | High |
| INT-004 | Click outside panel closes it | Panel closes when clicking graph area | Medium |
| INT-005 | Click connected entity in panel | Navigates to that node | High |

### 4.2 Hover Interactions

| Test ID | Test Case | Expected Result | Priority |
|---------|-----------|-----------------|----------|
| INT-006 | Hover node shows highlight | Node scales up slightly, glow effect | High |
| INT-007 | Hover shows connected edges | Connected edges become fully opaque | High |
| INT-008 | Hover shows relationship labels | Edge labels appear on connected edges | High |
| INT-009 | Hover dimms unconnected nodes | Non-connected nodes fade to 15% opacity | Medium |
| INT-010 | Mouse leave resets state | All nodes return to normal opacity | Medium |

**Test Steps:**
1. Navigate to `/deal-ontology`
2. Click on "Sarah Chen" stakeholder node
3. Verify details panel opens with correct info
4. Click on connected entity in panel
5. Verify navigation to new node
6. Hover over nodes and verify highlighting

---

## 5. Details Panel Tests

### 5.1 Panel Content

| Test ID | Test Case | Expected Result | Priority |
|---------|-----------|-----------------|----------|
| PAN-001 | Panel shows entity icon | Correct icon for entity type | High |
| PAN-002 | Panel shows entity label | Entity name displayed | High |
| PAN-003 | Panel shows entity type | Type label (stakeholder, payment, etc.) | High |
| PAN-004 | Panel shows status badge | Colored badge with status text | High |
| PAN-005 | Panel shows all data fields | All `node.data` properties displayed | High |
| PAN-006 | Panel shows connected entities | List of connected nodes with icons | High |
| PAN-007 | Panel shows relationship labels | Each connection shows relation type | Medium |
| PAN-008 | Critical nodes show resolve button | "Resolve Issue" button for critical status | High |

### 5.2 Panel Interactions

| Test ID | Test Case | Expected Result | Priority |
|---------|-----------|-----------------|----------|
| PAN-009 | Close button works | X button closes panel | High |
| PAN-010 | Connected entity click works | Clicking entity navigates to it | High |
| PAN-011 | Panel scrolls for long content | Overflow scroll enabled | Medium |
| PAN-012 | Panel animation smooth | Slide-in/out animation (400px, opacity) | Low |

**Test Steps:**
1. Click on "Michael Rodriguez" (critical status)
2. Verify panel shows:
   - User icon with blue background
   - "Michael Rodriguez" label
   - "stakeholder" type
   - "Critical Issue" red badge
   - Data: role, ownership, email, verified, issue
   - Connected entities list
   - "Resolve Issue" button
3. Click X to close panel
4. Verify smooth animation

---

## 6. Zoom and Pan Tests

### 6.1 Zoom Controls

| Test ID | Test Case | Expected Result | Priority |
|---------|-----------|-----------------|----------|
| ZOM-001 | Zoom in button works | Graph scales up (zoom += 0.2) | High |
| ZOM-002 | Zoom out button works | Graph scales down (zoom -= 0.2) | High |
| ZOM-003 | Fit to view button works | Graph resets to fit container | High |
| ZOM-004 | Zoom limits enforced | Min: 0.3, Max: 3.0 | Medium |
| ZOM-005 | Zoom preserves center | Zoom centers on viewport center | Medium |

### 6.2 Pan Controls

| Test ID | Test Case | Expected Result | Priority |
|---------|-----------|-----------------|----------|
| PAN-013 | Mouse drag pans graph | Graph moves with mouse drag | High |
| PAN-014 | Pan boundaries respected | Graph doesn't pan beyond limits | Medium |
| PAN-015 | Pan resets on fit | Fit button resets pan to (0, 0) | Medium |

**Test Steps:**
1. Click zoom in button (+) multiple times
2. Verify graph scales up
3. Click zoom out button (-) multiple times
4. Verify graph scales down
5. Click fit button (⊡)
6. Verify graph fits to container
7. Drag graph to pan
8. Verify smooth panning

---

## 7. Filter Tests

### 7.1 Entity Type Filters

| Test ID | Test Case | Expected Result | Priority |
|---------|-----------|-----------------|----------|
| FIL-001 | Toggle stakeholder filter | Stakeholder nodes show/hide | High |
| FIL-002 | Toggle payment filter | Payment nodes show/hide | High |
| FIL-003 | Toggle document filter | Document nodes show/hide | High |
| FIL-004 | Toggle discrepancy filter | Discrepancy nodes show/hide | High |
| FIL-005 | Toggle wire filter | Wire nodes show/hide | High |
| FIL-006 | Multiple filters work together | Only selected types visible | High |
| FIL-007 | Edges update with filters | Edges to hidden nodes disappear | High |

### 7.2 Status Filters

| Test ID | Test Case | Expected Result | Priority |
|---------|-----------|-----------------|----------|
| FIL-008 | Filter by verified | Only verified nodes visible | High |
| FIL-009 | Filter by pending | Only pending nodes visible | High |
| FIL-010 | Filter by critical | Only critical nodes visible | High |
| FIL-011 | Filter by resolved | Only resolved nodes visible | High |
| FIL-012 | "All" shows all statuses | All nodes visible regardless of status | High |

**Test Steps:**
1. Click filter button to open filter panel
2. Toggle off "stakeholder" filter
3. Verify all stakeholder nodes disappear
4. Verify edges to stakeholders disappear
5. Toggle stakeholder back on
6. Select "critical" status filter
7. Verify only critical nodes visible
8. Select "all" to reset

---

## 8. Force Layout Tests

### 8.1 Layout Behavior

| Test ID | Test Case | Expected Result | Priority |
|---------|-----------|-----------------|----------|
| LAY-001 | Initial layout clusters by type | Similar node types group together | Medium |
| LAY-002 | Nodes don't overlap | Minimum spacing maintained | High |
| LAY-003 | Layout stabilizes | Animation settles within 3 seconds | Medium |
| LAY-004 | Connected nodes stay close | Linked nodes have shorter distance | Medium |
| LAY-005 | Layout responds to filter changes | Graph re-layouts when nodes filtered | Medium |

**Test Steps:**
1. Navigate to `/deal-ontology`
2. Observe initial layout animation
3. Verify nodes cluster by type
4. Verify no overlapping nodes
5. Toggle filters and verify re-layout

---

## 9. Demo Data Tests

### 9.1 Demo Data Verification

| Test ID | Test Case | Expected Result | Priority |
|---------|-----------|-----------------|----------|
| DEM-001 | 8 stakeholder nodes present | Sarah Chen, Michael Rodriguez, Apex Capital, etc. | High |
| DEM-002 | 5 payment nodes present | $35.6M, $28.8M, $18.5M, $8.8M, $4.2M | High |
| DEM-003 | 5 document nodes present | Cap Table, Payout Schedule, SPA, Wire, KYC | High |
| DEM-004 | 4 discrepancy nodes present | Name Mismatch, Amount, Bank Change, Missing Tax ID | High |
| DEM-005 | 4 wire instruction nodes present | Sarah, Michael, Apex, Innovation wires | High |
| DEM-006 | 24 edges present | All relationships correctly linked | High |

### 9.2 Demo Scenario Tests

| Test ID | Test Case | Expected Result | Priority |
|---------|-----------|-----------------|----------|
| DEM-007 | Michael Rodriguez is critical | Red ring, pulsing, has discrepancy | High |
| DEM-008 | Discrepancy blocks payment | Dashed red line from disc-1 to pay-2 | High |
| DEM-009 | Sarah Chen has bank issue | Connected to disc-3 (Bank Account Changed) | High |
| DEM-010 | Apex Capital is verified | Green ring, no issues | High |

**Test Steps:**
1. Navigate to `/deal-ontology`
2. Count nodes of each type
3. Click on "Michael Rodriguez"
4. Verify critical status and connected discrepancy
5. Trace dashed red line to blocked payment
6. Click on "Apex Capital"
7. Verify verified status

---

## 10. Performance Tests

### 10.1 Rendering Performance

| Test ID | Test Case | Expected Result | Priority |
|---------|-----------|-----------------|----------|
| PRF-001 | Initial render < 1 second | Graph appears within 1s | High |
| PRF-002 | Layout animation smooth | 60fps during force simulation | Medium |
| PRF-003 | Filter toggle < 100ms | Instant visual feedback | High |
| PRF-004 | Panel open < 200ms | Smooth slide-in animation | Medium |
| PRF-005 | Zoom/pan smooth | No jank during interactions | Medium |

### 10.2 Scale Tests

| Test ID | Test Case | Expected Result | Priority |
|---------|-----------|-----------------|----------|
| PRF-006 | 50 nodes renders smoothly | No performance degradation | Medium |
| PRF-007 | 100 nodes renders | May have slight delay, still usable | Low |
| PRF-008 | 200+ nodes renders | Performance warning acceptable | Low |

---

## 11. Accessibility Tests

| Test ID | Test Case | Expected Result | Priority |
|---------|-----------|-----------------|----------|
| ACC-001 | Keyboard navigation | Tab through controls | Medium |
| ACC-002 | Focus indicators | Visible focus rings on buttons | Medium |
| ACC-003 | Color contrast | WCAG AA compliance | Medium |
| ACC-004 | Screen reader labels | ARIA labels on interactive elements | Low |

---

## 12. Edge Case Tests

| Test ID | Test Case | Expected Result | Priority |
|---------|-----------|-----------------|----------|
| EDG-012 | Empty graph data | Shows "No data" message | Medium |
| EDG-013 | Single node | Renders centered, no edges | Low |
| EDG-014 | All filters off | Shows empty graph state | Medium |
| EDG-015 | Rapid filter toggling | No race conditions | Medium |
| EDG-016 | Window resize | Graph re-centers and re-layouts | Medium |

---

## Test Execution Checklist

### Pre-Test Setup
- [ ] Navigate to https://pivt-flow.vercel.app/deal-ontology
- [ ] Clear browser cache
- [ ] Open browser dev tools for performance monitoring

### Test Execution Order
1. [ ] Entity Type Tests (ENT-001 to ENT-005)
2. [ ] Status Color Tests (STA-001 to STA-010)
3. [ ] Edge Tests (EDG-001 to EDG-011)
4. [ ] Interactive Tests (INT-001 to INT-010)
5. [ ] Panel Tests (PAN-001 to PAN-012)
6. [ ] Zoom/Pan Tests (ZOM-001 to PAN-015)
7. [ ] Filter Tests (FIL-001 to FIL-012)
8. [ ] Layout Tests (LAY-001 to LAY-005)
9. [ ] Demo Data Tests (DEM-001 to DEM-010)
10. [ ] Performance Tests (PRF-001 to PRF-008)
11. [ ] Accessibility Tests (ACC-001 to ACC-004)
12. [ ] Edge Case Tests (EDG-012 to EDG-016)

### Post-Test
- [ ] Document any failures with screenshots
- [ ] Log performance metrics
- [ ] Report bugs with reproduction steps

---

## Appendix: Color Reference

### Entity Colors
| Entity | Primary | Background |
|--------|---------|------------|
| Stakeholder | `#60A5FA` | `rgba(96, 165, 250, 0.2)` |
| Payment | `#34D399` | `rgba(52, 211, 153, 0.2)` |
| Document | `#A78BFA` | `rgba(167, 139, 250, 0.2)` |
| Discrepancy | `#FBBF24` | `rgba(251, 191, 36, 0.2)` |
| Wire | `#F472B6` | `rgba(244, 114, 182, 0.2)` |

### Status Colors
| Status | Fill | Stroke | Glow |
|--------|------|--------|------|
| Verified | `#10B981` | `#059669` | `rgba(16, 185, 129, 0.5)` |
| Pending | `#F59E0B` | `#D97706` | `rgba(245, 158, 11, 0.5)` |
| Critical | `#EF4444` | `#DC2626` | `rgba(239, 68, 68, 0.5)` |
| Resolved | `#6B7280` | `#4B5563` | `rgba(107, 114, 128, 0.3)` |

### Edge Colors
| Relation | Color |
|----------|-------|
| owns | `#60A5FA` |
| receives | `#34D399` |
| flagged_in | `#FBBF24` |
| verified_by | `#10B981` |
| references | `#A78BFA` |
| blocks | `#EF4444` |

---

*Test Plan Version: 1.0*  
*Last Updated: December 2024*  
*Component Version: DealOntologyView.tsx*
