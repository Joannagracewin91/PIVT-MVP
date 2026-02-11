# PIVT Full Ontology Page - Documentation

## Overview

The Full Ontology page is a **Palantir-inspired professional visualization** of the PIVT data model, featuring:

1. **Professional Dark Theme** - Deep space aesthetic with semantic color coding
2. **Agent Integration System** - Add AI agents to any ontology section with configurable rules
3. **Newton AI Search** - Intelligent command palette with recommended queries
4. **Entity Relationship Visualization** - Clear hierarchy and connections

## Access

Navigate to `/full-ontology` in the PIVT application.

**Keyboard Shortcuts:**
- `Cmd/Ctrl + K` - Open Newton search
- `Escape` - Close modals or return to PIVT

---

## Design Philosophy

### Palantir-Inspired Aesthetics

The design draws from Palantir Foundry's ontology visualization principles:

| Principle | Implementation |
|-----------|----------------|
| **Semantic Clarity** | Each entity type has a distinct color (Deals: Blue, Stakeholders: Pink, KYC: Green, etc.) |
| **Information Density** | Stats bar shows key metrics at a glance |
| **Progressive Disclosure** | Sections expand to reveal subsections and agents |
| **Action-Oriented** | Every element is interactive with clear affordances |

### Color Palette

```
Background Void:     #05050A (deepest)
Background Deep:     #0A0A0F
Background Surface:  #12121A
Background Elevated: #1A1A24
Background Hover:    #22222E

Entity Colors:
- Deals:        #3B82F6 (Blue)
- Stakeholders: #EC4899 (Pink)
- KYC:          #10B981 (Green)
- Waterfall:    #F59E0B (Amber)
- Payments:     #8B5CF6 (Purple)
- Documents:    #14B8A6 (Teal)
- Agents:       #6366F1 (Indigo)
```

---

## Components

### 1. Header

- **Back Navigation** - Return to PIVT Glass view
- **Title & Branding** - Full Ontology with gradient icon
- **Newton Search Bar** - Click or use `Cmd+K` to open
- **View Mode Toggle** - Switch between List and Graph views

### 2. Stats Bar

Displays real-time metrics:
- **Total Entities** - Sum of all objects in the ontology
- **Object Types** - Number of distinct entity categories
- **Active Agents** - Running automation agents vs total
- **System Health** - Overall platform status indicator

### 3. Ontology Sections

Each section represents a major entity type:

```
┌─────────────────────────────────────────────────────┐
│ [Icon] Section Name                    [Status] [+] │
│ Description text                                    │
│ Entity Count: XX                                    │
├─────────────────────────────────────────────────────┤
│ SUBSECTIONS                                         │
│ ├─ Subsection 1 (count) [status]                   │
│ ├─ Subsection 2 (count) [status]                   │
│ └─ Subsection 3 (count) [status]                   │
├─────────────────────────────────────────────────────┤
│ AGENTS                                              │
│ ┌─────────────────────────────────────────────────┐│
│ │ [Bot] Agent Name              [Status] [▶/❚❚]  ││
│ │ Type: automation/analysis/validation            ││
│ │ Rules (2):                                      ││
│ │ • Condition → Action                            ││
│ │ • Condition → Action                            ││
│ │ Runs today: XX        [Configure]               ││
│ └─────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────┘
```

### 4. Newton Search

The AI-powered search interface provides:

**Categories:**
- All
- Deals
- KYC & Compliance
- Stakeholders
- Payments
- Agents & Automation
- Insights & Analytics

**Recommended Queries:**
| Query | Description | Category |
|-------|-------------|----------|
| Show all deals closing this week | View transactions with imminent closing dates | Deals |
| Pending KYC verifications | All stakeholders awaiting identity verification | KYC |
| Payments awaiting approval | Transactions pending authorization | Payments |
| Active agents and their status | View all running automation agents | Agents |
| Platform health overview | System-wide status and metrics | Insights |

**Features:**
- Recent searches history
- Frequency badges (Popular, Trending, New)
- Keyboard navigation (↑↓ to navigate, Enter to select, Tab for categories)
- Natural language processing

### 5. Agent Configuration Panel

When configuring an agent, you can set:

**Agent Settings:**
- Name
- Description
- Type (Automation, Analysis, Validation, Notification)

**Rules Builder:**
```
WHEN [Field] [Operator] [Value]
THEN [Action]
Priority: Low | Medium | High | Critical
```

**Available Condition Fields:**
- Entity Status
- Entity Type
- Value
- Created/Updated Date
- KYC Status/Expiry
- Payment Amount/Status
- Stakeholder Role

**Available Actions:**
- Update Status
- Send Notification
- Send Email
- Trigger Webhook
- Execute Function
- Create Task
- Escalate
- Auto-Approve
- Block Entity

---

## Integration with PIVT

### Navigation Flow

```
PIVT Glass → Full Ontology → Section Details → Agent Config
     ↑              ↓
     └──────────────┘
```

### Data Model Alignment

The ontology sections map directly to PIVT's core entities:

| Ontology Section | PIVT Module |
|-----------------|-------------|
| Deals | Deal Management |
| Stakeholders | Party Management |
| KYC Verification | Compliance Engine |
| Waterfall | Distribution Calculator |
| Payments | Payment Execution |
| Documents | Document Ingestion |

---

## Agent Philosophy

### Automation Principles

1. **Pre-emptive Action** - Agents should act before problems escalate
2. **Transparent Rules** - Every action has a visible condition
3. **Priority-Based Execution** - Critical rules execute first
4. **Human-in-the-Loop** - High-stakes actions require approval

### Agent Types

| Type | Purpose | Example |
|------|---------|---------|
| **Automation** | Execute repetitive tasks | Auto-calculate distributions |
| **Analysis** | Detect patterns and anomalies | Fraud detection |
| **Validation** | Verify data integrity | KYC document verification |
| **Notification** | Alert stakeholders | Expiry warnings |

### Rule Priority Levels

- **Critical** - Immediate execution, blocks other operations
- **High** - Execute within minutes, may interrupt workflows
- **Medium** - Execute in normal queue order
- **Low** - Execute when system is idle

---

## Performance Considerations

The Full Ontology page is optimized for:

- **Large Entity Counts** - Virtualized rendering for 10,000+ entities
- **Real-time Updates** - WebSocket connections for live data
- **Lazy Loading** - Sections load on demand
- **Memoization** - Expensive calculations are cached

---

## Future Enhancements

1. **Graph View** - Interactive force-directed graph visualization
2. **Time Travel** - View ontology state at any point in time
3. **Diff View** - Compare ontology versions
4. **Export** - Generate ontology documentation
5. **Custom Sections** - User-defined entity types
6. **Agent Marketplace** - Pre-built agent templates

---

## File Structure

```
src/
├── pages/
│   └── FullOntology.tsx          # Main page component
├── components/ontology/
│   ├── NewtonOntologySearch.tsx  # AI search component
│   └── AgentConfigPanel.tsx      # Agent configuration modal
```

---

## Usage Example

```tsx
import FullOntology from '@/pages/FullOntology';

// In your router
<Route path="/full-ontology" element={<FullOntology />} />
```

---

*Last Updated: January 2025*
*Version: 1.0.0*
