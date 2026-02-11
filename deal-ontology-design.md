# B2B Disbursement Deal Ontology - Knowledge Graph Design

## Core Concept
A complex B2B disbursement deal (M&A, private equity, venture capital) involves multiple interconnected entities that must all be verified, validated, and coordinated for successful fund distribution.

## Entity Types and Their Roles

### 1. DEAL (Central Node)
The deal is the central hub connecting all other entities.
- **Attributes**: Name, Code, Type (M&A/PE/VC/Credit), Total Value, Status, Closing Date
- **Connections**: Links to ALL other entity types

### 2. PARTIES (Who is involved)
All legal entities and individuals participating in the transaction.
- **Types**:
  - Buyer/Acquirer
  - Seller/Target
  - Investors (PE firms, VCs, LPs)
  - Lenders (Banks, Credit facilities)
  - Advisors (Legal, Financial, Tax)
  - Escrow Agents
  - Paying Agents
  - Transfer Agents
- **Connections**:
  - PARTY → DEAL (participates_in)
  - PARTY → DOCUMENT (signs, receives, provides)
  - PARTY → BANK_ACCOUNT (owns)
  - PARTY → PAYMENT (receives, authorizes)
  - PARTY → CAP_TABLE (owns_equity_in)
  - PARTY → ESCROW (beneficiary_of, releases)

### 3. DOCUMENTS (Legal foundation)
All legal and financial documents governing the transaction.
- **Categories**:
  - Transaction: Purchase Agreement, Merger Agreement, Stock Purchase Agreement
  - Financing: Credit Agreement, Loan Documents, Security Agreements
  - Disclosure: Disclosure Schedules, Representations & Warranties
  - Corporate: Board Resolutions, Stockholder Consents, Certificates
  - Regulatory: HSR Filing, CFIUS, SEC Filings
  - Due Diligence: Financial Statements, Tax Returns, IP Schedules
  - Employment: Employment Agreements, Severance, Retention
  - Closing: Closing Checklist, Funds Flow Memo, Wire Instructions
- **Connections**:
  - DOCUMENT → DEAL (governs)
  - DOCUMENT → PARTY (signed_by, delivered_to)
  - DOCUMENT → PAYMENT (authorizes)
  - DOCUMENT → WATERFALL (defines)
  - DOCUMENT → ESCROW (establishes)

### 4. CAP TABLE (Ownership structure)
The capitalization table showing ownership before and after the transaction.
- **Components**:
  - Common Stock holders
  - Preferred Stock holders (Series A, B, C, etc.)
  - Option holders (vested/unvested)
  - Warrant holders
  - Convertible note holders
  - RSU/PSU holders
- **Connections**:
  - CAP_TABLE → DEAL (defines_ownership_for)
  - CAP_TABLE → PARTY (owned_by)
  - CAP_TABLE → WATERFALL (determines_distribution)
  - CAP_TABLE → PAYMENT (entitled_to)

### 5. WATERFALL (Distribution logic)
The payment priority and distribution structure.
- **Tiers** (in priority order):
  1. Transaction Expenses (legal, banking, advisory fees)
  2. Existing Debt Payoff (senior debt, credit facilities)
  3. Escrow Holdbacks (indemnity, working capital, earnout)
  4. Preferred Stock (by series, with liquidation preferences)
  5. Common Stock Distribution
  6. Option/Warrant Exercise Proceeds
  7. Earnout Payments (contingent)
- **Connections**:
  - WATERFALL → DEAL (distributes_proceeds_of)
  - WATERFALL → CAP_TABLE (based_on)
  - WATERFALL → PAYMENT (generates)
  - WATERFALL → ESCROW (funds)
  - WATERFALL → PARTY (pays_to)

### 6. ESCROW (Held funds)
Funds held in escrow for various purposes.
- **Types**:
  - Indemnity Escrow (for R&W claims)
  - Working Capital Escrow (for true-up)
  - Earnout Escrow (for performance milestones)
  - Tax Escrow (for tax obligations)
  - Litigation Escrow (for pending claims)
- **Connections**:
  - ESCROW → DEAL (secures)
  - ESCROW → PARTY (held_by, beneficiary)
  - ESCROW → DOCUMENT (governed_by)
  - ESCROW → PAYMENT (releases_to)
  - ESCROW → WATERFALL (funded_from)

### 7. BANK ACCOUNTS (Where money flows)
All bank accounts involved in the transaction.
- **Types**:
  - Buyer Funding Account
  - Seller Receipt Account
  - Escrow Account
  - Paying Agent Account
  - Individual Recipient Accounts
- **Connections**:
  - BANK_ACCOUNT → PARTY (owned_by)
  - BANK_ACCOUNT → PAYMENT (source_of, destination_of)
  - BANK_ACCOUNT → ESCROW (holds)

### 8. PAYMENTS (Money movement)
Individual payment transactions.
- **Types**:
  - Wire Transfer
  - ACH Transfer
  - Check
  - Stock Transfer
- **Attributes**: Amount, Status, Date, Reference
- **Connections**:
  - PAYMENT → DEAL (part_of)
  - PAYMENT → PARTY (from, to)
  - PAYMENT → BANK_ACCOUNT (source, destination)
  - PAYMENT → WATERFALL (tier_of)
  - PAYMENT → DOCUMENT (authorized_by)
  - PAYMENT → ESCROW (funded_by)

### 9. STAKEHOLDERS (People with interest)
Individuals with a stake in the transaction outcome.
- **Types**:
  - Executives (CEO, CFO, etc.)
  - Board Members
  - Key Employees
  - Founders
  - Investors (individual)
- **Connections**:
  - STAKEHOLDER → PARTY (represents, employed_by)
  - STAKEHOLDER → CAP_TABLE (owns_equity)
  - STAKEHOLDER → PAYMENT (receives)
  - STAKEHOLDER → DOCUMENT (signs)

### 10. COMPLIANCE (Verification layer)
KYC/AML and regulatory compliance status.
- **Components**:
  - Identity Verification
  - Bank Account Verification
  - AML Screening
  - Tax ID Verification
  - Accreditation Status
- **Connections**:
  - COMPLIANCE → PARTY (verifies)
  - COMPLIANCE → BANK_ACCOUNT (validates)
  - COMPLIANCE → PAYMENT (clears)

## Relationship Types (Edges)

### Primary Relationships
1. `participates_in` - Party → Deal
2. `governs` - Document → Deal
3. `distributes` - Waterfall → Deal
4. `secures` - Escrow → Deal
5. `owns_equity` - Party → Cap Table
6. `receives` - Party → Payment
7. `authorizes` - Document → Payment
8. `funds` - Waterfall → Payment
9. `holds` - Bank Account → Escrow
10. `verifies` - Compliance → Party

### Secondary Relationships
11. `signs` - Party → Document
12. `owns` - Party → Bank Account
13. `determines` - Cap Table → Waterfall
14. `releases` - Escrow → Payment
15. `represents` - Stakeholder → Party
16. `employs` - Party → Stakeholder
17. `advises` - Party → Party
18. `lends_to` - Party → Party
19. `acquires` - Party → Party

## Visual Hierarchy

```
                              ┌─────────────┐
                              │    DEAL     │
                              │  (Central)  │
                              └──────┬──────┘
                                     │
        ┌────────────────────────────┼────────────────────────────┐
        │                            │                            │
   ┌────▼────┐                 ┌─────▼─────┐                ┌─────▼─────┐
   │ PARTIES │◄───────────────►│ DOCUMENTS │◄──────────────►│ CAP TABLE │
   └────┬────┘                 └─────┬─────┘                └─────┬─────┘
        │                            │                            │
        │    ┌───────────────────────┼───────────────────────┐    │
        │    │                       │                       │    │
   ┌────▼────▼───┐            ┌──────▼──────┐          ┌─────▼────▼───┐
   │ BANK ACCTS  │◄──────────►│  WATERFALL  │◄────────►│   ESCROW     │
   └──────┬──────┘            └──────┬──────┘          └──────┬───────┘
          │                          │                        │
          │         ┌────────────────┼────────────────┐       │
          │         │                │                │       │
          └────────►│           ┌────▼────┐           │◄──────┘
                    │           │ PAYMENTS │           │
                    │           └────┬────┘           │
                    │                │                │
               ┌────▼────┐     ┌─────▼─────┐    ┌─────▼─────┐
               │COMPLIANCE│    │STAKEHOLDERS│   │  AGENTS   │
               └──────────┘    └───────────┘    └───────────┘
```

## Implementation Notes

1. **Force-directed graph** layout with Deal at center
2. **Color coding** by entity type (consistent with existing palette)
3. **Edge labels** showing relationship type
4. **Node size** based on importance/value
5. **Interactive** - click to expand/collapse relationships
6. **Filtering** by entity type and relationship type
7. **Search** across all entities and relationships
8. **Zoom/Pan** for large graphs
9. **Detail panel** showing entity attributes and connections
