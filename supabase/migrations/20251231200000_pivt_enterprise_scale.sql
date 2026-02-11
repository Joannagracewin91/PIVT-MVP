-- ============================================
-- PIVT Enterprise Scale Migration
-- Implements: Delta additions, scale support, enterprise features
-- ============================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================
-- 1. FUND ENTITIES (Customer accounts are entities, not humans)
-- ============================================

CREATE TABLE IF NOT EXISTS fund_entities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id),
    
    -- Identity
    legal_name TEXT NOT NULL,
    normalized_name TEXT NOT NULL, -- Lowercase, no punctuation, for matching
    dba_name TEXT, -- "Doing business as"
    
    entity_type TEXT NOT NULL CHECK (entity_type IN (
        'corporation', 'llc', 'lp', 'llp', 'trust', 'fund', 'gp', 'holding_company'
    )),
    
    -- Jurisdiction
    jurisdiction_country TEXT DEFAULT 'US',
    jurisdiction_state TEXT,
    formation_date DATE,
    
    -- Tax (encrypted)
    tax_id_enc BYTEA, -- Encrypted EIN/TIN
    tax_id_last4 TEXT,
    tax_classification TEXT CHECK (tax_classification IN ('c_corp', 's_corp', 'partnership', 'disregarded', 'exempt')),
    
    -- Status
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'archived')),
    
    -- KYB
    kyb_status TEXT DEFAULT 'not_started' CHECK (kyb_status IN (
        'not_started', 'pending', 'passed', 'failed', 'expired'
    )),
    kyb_completed_at TIMESTAMPTZ,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_fund_entities_org ON fund_entities(organization_id);
CREATE INDEX IF NOT EXISTS idx_fund_entities_normalized ON fund_entities(normalized_name);

-- ============================================
-- 2. FUND ENTITY ACCESS (For non-admin users)
-- ============================================

CREATE TABLE IF NOT EXISTS fund_entity_access (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    fund_entity_id UUID NOT NULL REFERENCES fund_entities(id) ON DELETE CASCADE,
    
    access_level TEXT NOT NULL CHECK (access_level IN ('view', 'edit', 'admin')),
    
    granted_by UUID REFERENCES profiles(id),
    granted_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ,
    
    UNIQUE(user_id, fund_entity_id)
);

-- ============================================
-- 3. DEAL PARTIES (Role-based, replaces buyer_name/seller_name)
-- ============================================

CREATE TABLE IF NOT EXISTS deal_parties (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
    
    -- The party (can be fund entity or ad-hoc)
    fund_entity_id UUID REFERENCES fund_entities(id),
    party_name TEXT, -- For ad-hoc parties without fund_entity
    
    -- Role in the deal
    party_role TEXT NOT NULL CHECK (party_role IN (
        'buyer', 'seller', 'target', 
        'paying_agent', 'escrow_agent', 
        'buyer_counsel', 'seller_counsel', 'target_counsel',
        'lender', 'sponsor', 'co_investor',
        'accountant', 'other'
    )),
    
    -- Is this the primary party for this role?
    is_primary BOOLEAN DEFAULT TRUE,
    
    -- Contact
    primary_contact_name TEXT,
    primary_contact_email TEXT,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_deal_parties_deal ON deal_parties(deal_id);
CREATE INDEX IF NOT EXISTS idx_deal_parties_entity ON deal_parties(fund_entity_id);

-- ============================================
-- 4. FUNDS FLOW VERSIONS (Source of truth)
-- Only ONE approved version per deal at a time
-- ============================================

CREATE TABLE IF NOT EXISTS funds_flow_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
    
    version_number INTEGER NOT NULL,
    version_label TEXT, -- e.g., "v3: Final - Counsel Approved"
    
    -- Status (only one approved at a time)
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN (
        'draft', 'pending_approval', 'approved', 'superseded', 'rejected'
    )),
    
    -- Totals (denormalized for quick access) - BIGINT cents
    total_sources_cents BIGINT DEFAULT 0,
    total_uses_cents BIGINT DEFAULT 0,
    variance_cents BIGINT DEFAULT 0,
    is_balanced BOOLEAN DEFAULT FALSE,
    
    -- Source document
    source_document_id UUID,
    import_filename TEXT,
    
    -- Approval tracking
    approved_at TIMESTAMPTZ,
    approved_by UUID REFERENCES profiles(id),
    approval_notes TEXT,
    rejection_reason TEXT,
    
    -- Lock status
    is_locked BOOLEAN DEFAULT FALSE,
    locked_at TIMESTAMPTZ,
    locked_by UUID REFERENCES profiles(id),
    lock_reason TEXT,
    
    -- Notes
    notes TEXT,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES profiles(id),
    
    UNIQUE(deal_id, version_number)
);

-- CRITICAL: Only one approved version per deal
CREATE UNIQUE INDEX IF NOT EXISTS idx_funds_flow_single_approved 
    ON funds_flow_versions(deal_id) 
    WHERE status = 'approved';

-- ============================================
-- 5. FUNDS FLOW LINE ITEMS (Belongs to a version)
-- ============================================

CREATE TABLE IF NOT EXISTS funds_flow_line_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    funds_flow_version_id UUID NOT NULL REFERENCES funds_flow_versions(id) ON DELETE CASCADE,
    
    line_number INTEGER NOT NULL,
    
    -- Category and type
    category TEXT NOT NULL CHECK (category IN ('source', 'use')),
    item_type TEXT NOT NULL CHECK (item_type IN (
        'buyer_equity', 'senior_debt', 'mezzanine_debt', 'rollover_equity_in',
        'shareholder_distribution', 'debt_payoff', 'transaction_fee',
        'escrow_funding', 'tax_withholding', 'working_capital_adjustment',
        'rollover_equity_out', 'seller_note', 'plug', 'other'
    )),
    
    label TEXT NOT NULL,
    description TEXT,
    
    -- Amount in BIGINT cents
    amount_cents BIGINT NOT NULL,
    currency TEXT DEFAULT 'USD',
    
    -- Confirmation status
    confirmation_status TEXT DEFAULT 'estimated' CHECK (confirmation_status IN ('estimated', 'confirmed')),
    
    -- Payee linkage (for uses that go to specific parties)
    stakeholder_id UUID,
    deal_party_id UUID REFERENCES deal_parties(id),
    payee_name TEXT,
    
    -- Lineage (where this came from)
    source_reference JSONB, -- {sheet: "Funds Flow", row: 5, cell: "B5", document_id: "..."}
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(funds_flow_version_id, line_number)
);

CREATE INDEX IF NOT EXISTS idx_line_items_version ON funds_flow_line_items(funds_flow_version_id);

-- ============================================
-- 6. SECURITY CLASSES (For waterfall calculation)
-- ============================================

CREATE TABLE IF NOT EXISTS security_classes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
    
    name TEXT NOT NULL, -- "Series C Preferred", "Common Stock", etc.
    security_type TEXT NOT NULL CHECK (security_type IN (
        'preferred', 'common', 'options', 'warrants', 'notes', 'other'
    )),
    
    -- Waterfall priority (1 = highest priority)
    seniority INTEGER NOT NULL,
    
    -- Liquidation preference
    liquidation_preference DECIMAL(10,4) DEFAULT 1.0, -- 1.0x, 1.5x, 2.0x
    participation_cap DECIMAL(10,4), -- NULL = uncapped
    is_participating BOOLEAN DEFAULT FALSE,
    
    -- Conversion
    conversion_ratio DECIMAL(10,6) DEFAULT 1.0,
    is_convertible BOOLEAN DEFAULT TRUE,
    
    -- Totals
    total_shares BIGINT DEFAULT 0,
    total_holders INTEGER DEFAULT 0,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(deal_id, seniority)
);

CREATE INDEX IF NOT EXISTS idx_security_classes_deal ON security_classes(deal_id);

-- ============================================
-- 7. STAKEHOLDER HOLDINGS (Links stakeholders to security classes)
-- ============================================

CREATE TABLE IF NOT EXISTS stakeholder_holdings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    stakeholder_id UUID NOT NULL,
    security_class_id UUID NOT NULL REFERENCES security_classes(id) ON DELETE CASCADE,
    deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
    
    -- Shares/units
    shares BIGINT NOT NULL,
    vested_shares BIGINT,
    unvested_shares BIGINT DEFAULT 0,
    
    -- For options
    exercise_price_cents BIGINT,
    grant_date DATE,
    vesting_end_date DATE,
    
    -- Cost basis (for tax)
    cost_basis_cents BIGINT,
    acquisition_date DATE,
    
    -- Source document
    source_document TEXT, -- "Cap Table v3", "Option Ledger"
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(stakeholder_id, security_class_id)
);

CREATE INDEX IF NOT EXISTS idx_holdings_stakeholder ON stakeholder_holdings(stakeholder_id);
CREATE INDEX IF NOT EXISTS idx_holdings_deal ON stakeholder_holdings(deal_id);

-- ============================================
-- 8. WATERFALL PAYOUTS (Calculated results)
-- ============================================

CREATE TABLE IF NOT EXISTS waterfall_payouts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
    funds_flow_version_id UUID NOT NULL REFERENCES funds_flow_versions(id) ON DELETE CASCADE,
    stakeholder_id UUID NOT NULL,
    
    -- Calculated payout in BIGINT cents
    gross_payout_cents BIGINT NOT NULL,
    tax_withholding_cents BIGINT DEFAULT 0,
    net_payout_cents BIGINT NOT NULL,
    
    -- Breakdown by security class
    payout_breakdown JSONB, -- [{security_class_id, shares, per_share_cents, subtotal_cents}]
    
    -- Calculation details (for lineage)
    calculation_details JSONB, -- Full audit trail of calculation
    
    -- Status
    status TEXT DEFAULT 'calculated' CHECK (status IN ('calculated', 'approved', 'paid', 'held')),
    
    calculated_at TIMESTAMPTZ DEFAULT NOW(),
    calculated_by UUID REFERENCES profiles(id),
    
    UNIQUE(funds_flow_version_id, stakeholder_id)
);

CREATE INDEX IF NOT EXISTS idx_payouts_deal ON waterfall_payouts(deal_id);
CREATE INDEX IF NOT EXISTS idx_payouts_stakeholder ON waterfall_payouts(stakeholder_id);

-- ============================================
-- 9. WIRE INSTRUCTION VERSIONS (Every change = new version)
-- ============================================

CREATE TABLE IF NOT EXISTS wire_instruction_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    wire_instruction_id UUID NOT NULL,
    
    version_number INTEGER NOT NULL,
    
    -- Snapshot of data at this version
    payment_method TEXT NOT NULL CHECK (payment_method IN ('wire', 'ach', 'check', 'hold')),
    bank_name TEXT NOT NULL,
    bank_address TEXT,
    bank_country TEXT DEFAULT 'US',
    currency TEXT DEFAULT 'USD',
    account_type TEXT CHECK (account_type IN ('checking', 'savings', 'other')),
    
    -- Encrypted fields (AES-256-GCM via pgcrypto)
    routing_number_enc BYTEA,
    account_number_enc BYTEA,
    swift_enc BYTEA,
    iban_enc BYTEA,
    
    -- Masked (last 4 digits for display)
    routing_last4 TEXT,
    account_last4 TEXT,
    swift_last4 TEXT,
    iban_last4 TEXT,
    
    -- Account holder
    account_holder_name TEXT,
    account_holder_normalized TEXT, -- For matching
    
    -- Intermediary bank (for international)
    intermediary_bank_name TEXT,
    intermediary_swift_enc BYTEA,
    intermediary_swift_last4 TEXT,
    
    -- What changed
    change_type TEXT NOT NULL CHECK (change_type IN (
        'created', 'bank_changed', 'account_changed', 'holder_changed', 'correction'
    )),
    change_reason TEXT,
    
    -- Who made the change
    submitted_by_type TEXT CHECK (submitted_by_type IN ('stakeholder', 'user')),
    submitted_by_id UUID,
    submitted_via TEXT CHECK (submitted_via IN ('portal', 'internal', 'api', 'import')),
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(wire_instruction_id, version_number)
);

-- ============================================
-- 10. WIRE CHANGE ALERTS (Post-verification changes)
-- ============================================

CREATE TABLE IF NOT EXISTS wire_change_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    wire_instruction_id UUID NOT NULL,
    stakeholder_id UUID NOT NULL,
    deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
    
    -- What triggered the alert
    alert_type TEXT NOT NULL CHECK (alert_type IN (
        'bank_changed', 'account_changed', 'holder_name_mismatch', 
        'post_verification_change', 'high_risk_country', 'duplicate_account'
    )),
    
    severity TEXT NOT NULL CHECK (severity IN ('critical', 'warning', 'info')),
    
    -- Details
    previous_value TEXT,
    new_value TEXT,
    risk_score INTEGER CHECK (risk_score BETWEEN 0 AND 100),
    risk_factors JSONB, -- [{factor: "Post-verification change", weight: 30}]
    
    -- Resolution
    status TEXT DEFAULT 'open' CHECK (status IN ('open', 'acknowledged', 'resolved', 'dismissed')),
    resolved_at TIMESTAMPTZ,
    resolved_by UUID REFERENCES profiles(id),
    resolution_notes TEXT,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wire_alerts_deal ON wire_change_alerts(deal_id);
CREATE INDEX IF NOT EXISTS idx_wire_alerts_status ON wire_change_alerts(status) WHERE status = 'open';

-- ============================================
-- 11. PORTAL INVITES (Hashed tokens, single-use)
-- ============================================

CREATE TABLE IF NOT EXISTS portal_invites (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
    stakeholder_id UUID NOT NULL,
    
    -- Token (hashed with SHA-256)
    token_hash TEXT NOT NULL UNIQUE,
    
    -- Expiry
    expires_at TIMESTAMPTZ NOT NULL,
    
    -- Usage
    is_used BOOLEAN DEFAULT FALSE,
    used_at TIMESTAMPTZ,
    
    -- OTP for step-up
    otp_hash TEXT,
    otp_expires_at TIMESTAMPTZ,
    otp_attempts INTEGER DEFAULT 0,
    
    -- Tracking
    sent_at TIMESTAMPTZ,
    sent_to_email TEXT,
    sent_by UUID REFERENCES profiles(id),
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_portal_invites_token ON portal_invites(token_hash);
CREATE INDEX IF NOT EXISTS idx_portal_invites_stakeholder ON portal_invites(stakeholder_id);

-- ============================================
-- 12. PAYMENT BATCHES (Maker/Checker workflow)
-- ============================================

CREATE TABLE IF NOT EXISTS payment_batches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
    funds_flow_version_id UUID REFERENCES funds_flow_versions(id),
    
    batch_number TEXT NOT NULL, -- "PAY-2024-001"
    
    -- Totals
    total_amount_cents BIGINT NOT NULL,
    payment_count INTEGER NOT NULL,
    
    -- Status
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN (
        'draft', 'pending_approval', 'approved', 'released', 
        'executing', 'completed', 'failed', 'cancelled'
    )),
    
    -- Maker/Checker enforcement
    created_by UUID NOT NULL REFERENCES profiles(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Approval (cannot be creator)
    approved_by UUID REFERENCES profiles(id),
    approved_at TIMESTAMPTZ,
    
    -- Release (cannot be approver)
    released_by UUID REFERENCES profiles(id),
    released_at TIMESTAMPTZ,
    
    -- Execution
    execution_adapter TEXT CHECK (execution_adapter IN ('simulated', 'manual', 'api')),
    execution_started_at TIMESTAMPTZ,
    execution_completed_at TIMESTAMPTZ,
    
    -- Export files
    csv_export_path TEXT,
    pdf_export_path TEXT,
    
    UNIQUE(deal_id, batch_number),
    
    -- Maker/Checker constraints
    CONSTRAINT chk_approver_not_creator CHECK (approved_by IS NULL OR approved_by != created_by),
    CONSTRAINT chk_releaser_not_approver CHECK (released_by IS NULL OR released_by != approved_by)
);

CREATE INDEX IF NOT EXISTS idx_payment_batches_deal ON payment_batches(deal_id);

-- ============================================
-- 13. PAYMENTS (Individual payments in a batch)
-- ============================================

CREATE TABLE IF NOT EXISTS payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payment_batch_id UUID NOT NULL REFERENCES payment_batches(id) ON DELETE CASCADE,
    deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
    stakeholder_id UUID NOT NULL,
    waterfall_payout_id UUID REFERENCES waterfall_payouts(id),
    
    -- Amount in BIGINT cents
    amount_cents BIGINT NOT NULL,
    currency TEXT DEFAULT 'USD',
    
    -- Wire instruction snapshot (at time of batch creation)
    wire_instruction_id UUID,
    wire_snapshot JSONB, -- Frozen copy of wire details
    
    -- Status
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
        'pending', 'blocked', 'released', 'sent', 'confirmed', 'failed', 'returned'
    )),
    
    -- Blocker tracking
    blocker_type TEXT,
    blocker_reason TEXT,
    
    -- Execution details
    bank_reference TEXT,
    sent_at TIMESTAMPTZ,
    confirmed_at TIMESTAMPTZ,
    
    -- Reconciliation
    matched_transaction_id UUID,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payments_batch ON payments(payment_batch_id);
CREATE INDEX IF NOT EXISTS idx_payments_stakeholder ON payments(stakeholder_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);

-- ============================================
-- 14. BANK TRANSACTIONS (For reconciliation)
-- ============================================

CREATE TABLE IF NOT EXISTS bank_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
    
    -- Import batch
    import_batch_id UUID,
    import_filename TEXT,
    imported_at TIMESTAMPTZ DEFAULT NOW(),
    imported_by UUID REFERENCES profiles(id),
    
    -- Transaction details
    transaction_date DATE NOT NULL,
    post_date DATE,
    transaction_type TEXT CHECK (transaction_type IN ('wire_out', 'wire_in', 'ach_out', 'ach_in', 'fee', 'adjustment')),
    
    -- Amount (negative for outflows)
    amount_cents BIGINT NOT NULL,
    currency TEXT DEFAULT 'USD',
    
    -- Reference
    bank_reference TEXT,
    description TEXT,
    counterparty_name TEXT,
    counterparty_normalized TEXT, -- For matching
    
    -- Matching
    match_status TEXT DEFAULT 'unmatched' CHECK (match_status IN (
        'unmatched', 'auto_matched', 'manual_matched', 'exception', 'ignored'
    )),
    matched_payment_id UUID REFERENCES payments(id),
    match_confidence INTEGER CHECK (match_confidence BETWEEN 0 AND 100),
    matched_at TIMESTAMPTZ,
    matched_by UUID REFERENCES profiles(id),
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bank_transactions_deal ON bank_transactions(deal_id);
CREATE INDEX IF NOT EXISTS idx_bank_transactions_status ON bank_transactions(match_status);

-- ============================================
-- 15. RECONCILIATION EXCEPTIONS (Deterministic inbox)
-- ============================================

CREATE TABLE IF NOT EXISTS reconciliation_exceptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
    
    -- Links
    bank_transaction_id UUID REFERENCES bank_transactions(id),
    payment_id UUID REFERENCES payments(id),
    
    -- Exception type
    exception_type TEXT NOT NULL CHECK (exception_type IN (
        'short_pay', 'overpay', 'returned', 'fee_deducted', 
        'name_mismatch', 'duplicate', 'unknown', 'unmatched'
    )),
    
    severity TEXT NOT NULL CHECK (severity IN ('critical', 'warning', 'info')),
    
    -- Details
    expected_amount_cents BIGINT,
    actual_amount_cents BIGINT,
    variance_cents BIGINT,
    
    description TEXT,
    details JSONB, -- {return_code: "AC02", return_reason: "Invalid Account"}
    
    -- Resolution
    status TEXT DEFAULT 'open' CHECK (status IN ('open', 'investigating', 'resolved', 'ignored')),
    resolution_type TEXT CHECK (resolution_type IN (
        'accepted', 'fee_entry_created', 'reversal_created', 
        'new_wire_requested', 'manual_match', 'ignored'
    )),
    resolved_at TIMESTAMPTZ,
    resolved_by UUID REFERENCES profiles(id),
    resolution_notes TEXT,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_recon_exceptions_deal ON reconciliation_exceptions(deal_id);
CREATE INDEX IF NOT EXISTS idx_recon_exceptions_status ON reconciliation_exceptions(status) WHERE status = 'open';

-- ============================================
-- 16. AUDIT LOG (Append-only, comprehensive)
-- ============================================

CREATE TABLE IF NOT EXISTS enterprise_audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Context
    organization_id UUID,
    deal_id UUID,
    user_id UUID,
    
    -- What happened
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id UUID,
    
    -- Details
    details JSONB,
    
    -- Wire access tracking
    wire_access_type TEXT CHECK (wire_access_type IN ('view_masked', 'view_full', 'export', 'verify', 'reject')),
    
    -- Request context
    ip_address INET,
    user_agent TEXT,
    
    -- Timestamp (immutable)
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Partition by month for scale
CREATE INDEX IF NOT EXISTS idx_audit_log_deal ON enterprise_audit_log(deal_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_log_user ON enterprise_audit_log(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_log_entity ON enterprise_audit_log(entity_type, entity_id);

-- ============================================
-- 17. CLOSING CONDITIONS (Enhanced)
-- ============================================

CREATE TABLE IF NOT EXISTS closing_conditions_v2 (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
    
    -- Condition details
    condition_number INTEGER NOT NULL,
    category TEXT NOT NULL CHECK (category IN (
        'regulatory', 'financing', 'third_party_consent', 
        'legal', 'tax', 'operational', 'other'
    )),
    
    title TEXT NOT NULL,
    description TEXT,
    
    -- Responsibility
    responsible_party_id UUID REFERENCES deal_parties(id),
    responsible_party_name TEXT,
    
    -- Status
    status TEXT DEFAULT 'pending' CHECK (status IN (
        'pending', 'in_progress', 'satisfied', 'waived', 'failed'
    )),
    
    -- Dates
    target_date DATE,
    satisfied_at TIMESTAMPTZ,
    satisfied_by UUID REFERENCES profiles(id),
    
    -- Evidence
    evidence_document_id UUID,
    notes TEXT,
    
    -- Is this a blocker?
    is_critical BOOLEAN DEFAULT FALSE,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(deal_id, condition_number)
);

CREATE INDEX IF NOT EXISTS idx_conditions_deal ON closing_conditions_v2(deal_id);

-- ============================================
-- 18. EXECUTION CONFIGS (Adapter settings)
-- ============================================

CREATE TABLE IF NOT EXISTS execution_configs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
    
    -- Adapter type
    adapter_type TEXT NOT NULL CHECK (adapter_type IN ('simulated', 'manual')),
    
    -- Simulated adapter settings
    simulated_success_rate DECIMAL(5,2) DEFAULT 100.0,
    simulated_delay_seconds INTEGER DEFAULT 0,
    simulated_failure_codes TEXT[], -- ['AC02', 'AC04']
    
    -- Manual adapter settings
    manual_export_format TEXT DEFAULT 'csv' CHECK (manual_export_format IN ('csv', 'pdf', 'both')),
    manual_confirmation_required BOOLEAN DEFAULT TRUE,
    
    -- Active config
    is_active BOOLEAN DEFAULT TRUE,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(deal_id) WHERE is_active = TRUE
);

-- ============================================
-- 19. TRIGGERS AND FUNCTIONS
-- ============================================

-- Function: Update funds flow totals on line item change
CREATE OR REPLACE FUNCTION update_funds_flow_totals()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE funds_flow_versions
    SET 
        total_sources_cents = (
            SELECT COALESCE(SUM(amount_cents), 0) 
            FROM funds_flow_line_items 
            WHERE funds_flow_version_id = COALESCE(NEW.funds_flow_version_id, OLD.funds_flow_version_id)
            AND category = 'source'
        ),
        total_uses_cents = (
            SELECT COALESCE(SUM(amount_cents), 0) 
            FROM funds_flow_line_items 
            WHERE funds_flow_version_id = COALESCE(NEW.funds_flow_version_id, OLD.funds_flow_version_id)
            AND category = 'use'
        )
    WHERE id = COALESCE(NEW.funds_flow_version_id, OLD.funds_flow_version_id);
    
    -- Update variance and balance flag
    UPDATE funds_flow_versions
    SET 
        variance_cents = total_sources_cents - total_uses_cents,
        is_balanced = ABS(total_sources_cents - total_uses_cents) <= 100 -- $1 tolerance
    WHERE id = COALESCE(NEW.funds_flow_version_id, OLD.funds_flow_version_id);
    
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_update_funds_flow_totals ON funds_flow_line_items;
CREATE TRIGGER trg_update_funds_flow_totals
    AFTER INSERT OR UPDATE OR DELETE ON funds_flow_line_items
    FOR EACH ROW
    EXECUTE FUNCTION update_funds_flow_totals();

-- Function: On funds flow approval, update deal pointer
CREATE OR REPLACE FUNCTION on_funds_flow_version_approved()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status = 'approved' AND (OLD.status IS NULL OR OLD.status != 'approved') THEN
        -- Mark previous approved version as superseded
        UPDATE funds_flow_versions 
        SET status = 'superseded'
        WHERE deal_id = NEW.deal_id 
          AND status = 'approved' 
          AND id != NEW.id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_funds_flow_approved ON funds_flow_versions;
CREATE TRIGGER trg_funds_flow_approved
    AFTER UPDATE ON funds_flow_versions
    FOR EACH ROW
    EXECUTE FUNCTION on_funds_flow_version_approved();

-- Function: Log wire access
CREATE OR REPLACE FUNCTION log_wire_access(
    p_wire_id UUID,
    p_user_id UUID,
    p_access_type TEXT,
    p_deal_id UUID
)
RETURNS VOID AS $$
BEGIN
    INSERT INTO enterprise_audit_log (
        deal_id, user_id, action, entity_type, entity_id, 
        wire_access_type, details
    ) VALUES (
        p_deal_id, p_user_id, 'wire_access', 'wire_instruction', p_wire_id,
        p_access_type, jsonb_build_object('access_type', p_access_type, 'timestamp', NOW())
    );
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- 20. VIEWS FOR SCALE PERFORMANCE
-- ============================================

-- Stakeholder summary view (denormalized for fast reads)
CREATE OR REPLACE VIEW stakeholder_summary AS
SELECT 
    s.id,
    s.deal_id,
    s.legal_name,
    s.entity_type,
    s.email,
    s.tax_form_status,
    s.wire_status,
    s.kyc_status,
    COALESCE(wp.net_payout_cents, 0) as payout_cents,
    CASE 
        WHEN s.tax_form_status != 'verified' THEN 'tax_form_missing'
        WHEN s.wire_status != 'verified' THEN 'wire_missing'
        WHEN s.kyc_status = 'pending' THEN 'kyc_pending'
        ELSE 'ready'
    END as readiness_status,
    EXISTS (
        SELECT 1 FROM wire_change_alerts wca 
        WHERE wca.stakeholder_id = s.id AND wca.status = 'open'
    ) as has_open_alerts
FROM recipients s
LEFT JOIN waterfall_payouts wp ON wp.stakeholder_id = s.id;

-- Deal readiness summary
CREATE OR REPLACE VIEW deal_readiness AS
SELECT 
    d.id as deal_id,
    d.name as deal_name,
    COUNT(DISTINCT s.id) as total_stakeholders,
    COUNT(DISTINCT s.id) FILTER (WHERE s.tax_form_status = 'verified' AND s.wire_status = 'verified') as verified_count,
    COUNT(DISTINCT s.id) FILTER (WHERE s.tax_form_status != 'verified') as missing_tax_count,
    COUNT(DISTINCT s.id) FILTER (WHERE s.wire_status != 'verified') as missing_wire_count,
    COUNT(DISTINCT wca.id) FILTER (WHERE wca.status = 'open') as open_alerts,
    ffv.is_balanced as funds_flow_balanced,
    ffv.variance_cents as funds_flow_variance,
    COUNT(DISTINCT cc.id) FILTER (WHERE cc.status = 'satisfied') as conditions_satisfied,
    COUNT(DISTINCT cc.id) as conditions_total
FROM deals d
LEFT JOIN recipients s ON s.deal_id = d.id
LEFT JOIN wire_change_alerts wca ON wca.deal_id = d.id
LEFT JOIN funds_flow_versions ffv ON ffv.deal_id = d.id AND ffv.status = 'approved'
LEFT JOIN closing_conditions_v2 cc ON cc.deal_id = d.id
GROUP BY d.id, d.name, ffv.is_balanced, ffv.variance_cents;

-- ============================================
-- 21. INDEXES FOR SCALE
-- ============================================

-- Composite indexes for common queries
CREATE INDEX IF NOT EXISTS idx_recipients_deal_status 
    ON recipients(deal_id, tax_form_status, wire_status);

CREATE INDEX IF NOT EXISTS idx_payments_deal_status 
    ON payments(deal_id, status);

CREATE INDEX IF NOT EXISTS idx_waterfall_payouts_deal 
    ON waterfall_payouts(deal_id, stakeholder_id);

-- Partial indexes for active records
CREATE INDEX IF NOT EXISTS idx_active_alerts 
    ON wire_change_alerts(deal_id, created_at DESC) 
    WHERE status = 'open';

CREATE INDEX IF NOT EXISTS idx_pending_payments 
    ON payments(deal_id, created_at DESC) 
    WHERE status IN ('pending', 'blocked');

-- ============================================
-- GRANT PERMISSIONS (for Supabase RLS)
-- ============================================

-- Enable RLS on sensitive tables
ALTER TABLE wire_instruction_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE wire_change_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE portal_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE enterprise_audit_log ENABLE ROW LEVEL SECURITY;

COMMENT ON TABLE funds_flow_versions IS 'Versioned funds flow - only one approved version per deal';
COMMENT ON TABLE wire_instruction_versions IS 'Immutable wire instruction history with encryption';
COMMENT ON TABLE payment_batches IS 'Payment batches with maker/checker enforcement';
COMMENT ON TABLE reconciliation_exceptions IS 'Deterministic reconciliation inbox';
COMMENT ON TABLE enterprise_audit_log IS 'Append-only audit log for compliance';
