# PIVT MCP Server

Enterprise-grade Model Context Protocol (MCP) server for the PIVT M&A deal closing platform.

## Features

### 50+ Specialized Tools

#### Document Intelligence
- `pivt_ingest_document` - AI-powered document ingestion with extraction
- `pivt_parse_cap_table` - Automatic cap table structure detection
- `pivt_extract_spa_terms` - Extract SPA terms and conditions
- `pivt_list_documents` - List all deal documents
- `pivt_get_document` - Get document details and extracted data
- `pivt_validate_document` - Validate document against schema

#### Cap Table Management
- `pivt_get_cap_table` - Get full cap table with ownership
- `pivt_add_share_class` - Add new share class
- `pivt_add_holding` - Add shareholder holding
- `pivt_update_holding` - Update existing holding
- `pivt_get_ownership_summary` - Get ownership breakdown

#### Waterfall Calculation
- `pivt_calculate_waterfall` - Real-time waterfall calculation
- `pivt_sensitivity_analysis` - Multi-scenario sensitivity analysis
- `pivt_get_stakeholder_payout` - Individual payout calculation
- `pivt_compare_scenarios` - Compare waterfall scenarios
- `pivt_export_waterfall` - Export waterfall to Excel/PDF

#### Stakeholder Management
- `pivt_list_stakeholders` - List all stakeholders
- `pivt_get_stakeholder` - Get stakeholder details
- `pivt_create_stakeholder` - Create new stakeholder
- `pivt_update_stakeholder` - Update stakeholder info
- `pivt_verify_stakeholder` - Verify stakeholder identity
- `pivt_get_blockers` - Get active blockers
- `pivt_resolve_blocker` - Resolve a blocker

#### Payment Workflow
- `pivt_create_payment_batch` - Create payment batch
- `pivt_get_payment_batch` - Get batch details
- `pivt_approve_payment_batch` - Approve batch (Maker/Checker)
- `pivt_release_payment_batch` - Release for execution
- `pivt_reconcile_payments` - Reconcile against bank statement

#### Wire Vault
- `pivt_get_wire_instructions` - Get wire instructions (masked)
- `pivt_verify_wire_instructions` - Verify wire instructions
- `pivt_get_wire_alerts` - Get wire change alerts
- `pivt_acknowledge_wire_alert` - Acknowledge alert

#### Deal Management
- `pivt_get_deal` - Get deal details with metrics
- `pivt_list_deals` - List all deals
- `pivt_create_deal` - Create new deal
- `pivt_advance_deal_phase` - Advance deal phase
- `pivt_get_green_light_status` - Get deal readiness

#### Audit & Compliance
- `pivt_get_audit_log` - Get audit log entries
- `pivt_generate_audit_pack` - Generate audit pack ZIP

#### Enterprise Integrations
- `pivt_docusign_send_envelope` - Send for e-signature
- `pivt_docusign_get_status` - Get signature status
- `pivt_banking_initiate_wire` - Initiate wire transfer
- `pivt_kyc_verify_identity` - KYC verification

#### AI-Powered Analysis
- `pivt_analyze_deal` - AI deal analysis
- `pivt_explain_waterfall` - Plain language explanation
- `pivt_suggest_resolution` - AI blocker resolution

### Resources

Access deal data through MCP resources:

- `pivt://deals` - List all deals
- `pivt://deal/{dealId}` - Deal details
- `pivt://deal/{dealId}/cap-table` - Cap table
- `pivt://deal/{dealId}/waterfall` - Waterfall calculation
- `pivt://deal/{dealId}/stakeholders` - Stakeholders
- `pivt://deal/{dealId}/documents` - Documents
- `pivt://deal/{dealId}/blockers` - Active blockers
- `pivt://deal/{dealId}/audit-log` - Audit log
- `pivt://deal/{dealId}/green-light` - Green light status

### Prompts

Pre-built prompts for common workflows:

- `analyze_deal` - Comprehensive deal analysis
- `calculate_payout` - Stakeholder payout calculation
- `review_cap_table` - Cap table review
- `prepare_closing` - Closing checklist
- `explain_waterfall` - Plain language explanation
- `resolve_blockers` - Blocker resolution recommendations
- `sensitivity_report` - Sensitivity analysis report

## Installation

```bash
npm install @pivt/mcp-server
```

## Usage

### With Claude Desktop

Add to your Claude Desktop config (`~/Library/Application Support/Claude/claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "pivt": {
      "command": "npx",
      "args": ["@pivt/mcp-server"],
      "env": {
        "PIVT_API_KEY": "your-api-key",
        "SUPABASE_URL": "https://your-project.supabase.co",
        "SUPABASE_KEY": "your-supabase-key"
      }
    }
  }
}
```

### With Manus

```bash
manus-mcp-cli tool list --server pivt
manus-mcp-cli tool call pivt_get_deal --server pivt --input '{"dealId": "deal-001"}'
```

### Programmatic Usage

```typescript
import { handleToolCall } from '@pivt/mcp-server';

// Calculate waterfall
const waterfall = await handleToolCall('pivt_calculate_waterfall', {
  dealId: 'deal-001',
  exitValue: 120000000
});

// Get stakeholder payout
const payout = await handleToolCall('pivt_get_stakeholder_payout', {
  dealId: 'deal-001',
  stakeholderId: 'sh-001',
  exitValue: 120000000
});
```

## Security

### Authentication

- API Key authentication
- JWT token support
- Role-based access control (RBAC)

### Encryption

- AES-256-GCM for wire instructions
- SHA-256 hashing for sensitive data
- TLS 1.3 for transport

### Audit Logging

- All tool calls logged
- Sensitive data access tracked
- Tamper-evident audit trail
- Export for compliance

### Rate Limiting

- Token bucket algorithm
- Per-API-key limits
- Configurable thresholds

## Environment Variables

```env
# Supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-supabase-key

# Authentication
JWT_SECRET=your-jwt-secret
ENCRYPTION_KEY=your-32-byte-encryption-key

# Integrations
DOCUSIGN_INTEGRATION_KEY=your-docusign-key
DOCUSIGN_USER_ID=your-docusign-user-id
DOCUSIGN_ACCOUNT_ID=your-docusign-account-id

# AI
OPENAI_API_KEY=your-openai-key
ANTHROPIC_API_KEY=your-anthropic-key
```

## Development

```bash
# Install dependencies
npm install

# Build
npm run build

# Run in development
npm run dev

# Run tests
npm test
```

## License

MIT
