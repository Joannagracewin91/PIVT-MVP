-- ============================================
-- PIVT 2.1.1 INTEGRATED DEFINITIVE PATCH
-- This replaces all previous add-on patches
-- ============================================

-- ============================================
-- SECTION 1: LEGAL ENTITIES (Entity-First Party Model)
-- ============================================

CREATE TABLE IF NOT EXISTS legal_entities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id),
    
    -- Identity
    legal_name TEXT NOT NULL,
    dba_name TEXT,
    normalized_name TEXT NOT NULL,
    
    entity_type TEXT NOT NULL CHECK (entity_type IN (
        'fund', 'general_partner', 'limited_partner', 'management_company',
        'blocker', 'spv', 'portfolio_company', 'holding_company',
        'law_firm', 'accounting_firm', 'escrow_agent', 'bank', 'other'
    )),
    
    -- Identifiers
    ein TEXT,
    lei TEXT,
    jurisdiction_country TEXT DEFAULT 'US',
    jurisdiction_state TEXT,
    formation_date DATE,
    
    -- Contact
    primary_contact_name TEXT,
    primary_contact_email TEXT,
    address JSONB,
    
    -- Status
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'dissolved')),
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_legal_entities_org ON legal_entities(organization_id);
CREATE INDEX IF NOT EXISTS idx_legal_entities_name ON legal_entities(normalized_name);

-- ============================================
-- DEAL PARTIES (Replaces buyer/seller fund entity columns)
-- ============================================

CREATE TABLE IF NOT EXISTS deal_parties (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
    
    -- The entity (one of these required)
    legal_entity_id UUID REFERENCES legal_entities(id),
    external_party_name TEXT,
    
    -- Constraint: must have one
    CONSTRAINT party_identity CHECK (
        (legal_entity_id IS NOT NULL) OR (external_party_name IS NOT NULL)
    ),
    
    -- Role on THIS deal
    party_role TEXT NOT NULL CHECK (party_role IN (
        'buyer', 'co_buyer', 'buyer_parent', 'buyer_blocker', 'buyer_spv',
        'seller', 'co_seller', 'seller_parent',
        'target', 'target_subsidiary',
        'buyer_counsel', 'seller_counsel', 'target_counsel',
        'buyer_accountant', 'seller_accountant',
        'paying_agent', 'escrow_agent', 'exchange_agent',
        'senior_lender', 'mezzanine_lender', 'equity_provider',
        'other'
    )),
    
    display_name TEXT,
    contact_name TEXT,
    contact_email TEXT,
    contact_phone TEXT,
    
    funds_flow_role TEXT CHECK (funds_flow_role IN ('source', 'use', 'both', 'none')),
    is_signatory BOOLEAN DEFAULT FALSE,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(deal_id, legal_entity_id, party_role)
);

CREATE INDEX IF NOT EXISTS idx_deal_parties_deal ON deal_parties(deal_id);
CREATE INDEX IF NOT EXISTS idx_deal_parties_role ON deal_parties(deal_id, party_role);

-- ============================================
-- ORGANIZATION MEMBERSHIPS
-- ============================================

CREATE TABLE IF NOT EXISTS organization_memberships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    
    org_role TEXT NOT NULL CHECK (org_role IN (
        'owner', 'admin', 'member', 'guest'
    )),
    
    status TEXT DEFAULT 'active' CHECK (status IN ('invited', 'active', 'suspended', 'removed')),
    
    invited_by UUID REFERENCES auth.users(id),
    invited_at TIMESTAMPTZ DEFAULT NOW(),
    accepted_at TIMESTAMPTZ,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(organization_id, user_id)
);

-- ============================================
-- SECTION 2: VERSIONED FUNDS FLOW
-- ============================================

CREATE TABLE IF NOT EXISTS funds_flow_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
    
    version_number INTEGER NOT NULL,
    version_name TEXT,
    
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN (
        'draft', 'pending_review', 'approved', 'superseded'
    )),
    
    source_type TEXT CHECK (source_type IN ('manual', 'excel_import', 'document_extraction')),
    source_document_id UUID REFERENCES documents(id),
    
    total_sources_cents BIGINT DEFAULT 0,
    total_uses_cents BIGINT DEFAULT 0,
    variance_cents BIGINT DEFAULT 0,
    is_balanced BOOLEAN DEFAULT FALSE,
    
    submitted_for_review_at TIMESTAMPTZ,
    submitted_by UUID REFERENCES auth.users(id),
    approved_at TIMESTAMPTZ,
    approved_by UUID REFERENCES auth.users(id),
    
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(deal_id, version_number)
);

CREATE INDEX IF NOT EXISTS idx_ffv_deal_status ON funds_flow_versions(deal_id, status);

CREATE TABLE IF NOT EXISTS funds_flow_line_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    funds_flow_version_id UUID NOT NULL REFERENCES funds_flow_versions(id) ON DELETE CASCADE,
    deal_id UUID NOT NULL REFERENCES deals(id),
    
    line_number INTEGER NOT NULL,
    section TEXT NOT NULL CHECK (section IN ('sources', 'uses')),
    
    category TEXT NOT NULL CHECK (category IN (
        'equity_contribution', 'debt_proceeds', 'rollover_equity_in',
        'earnout_funding', 'working_capital_true_up', 'other_source',
        'shareholder_proceeds', 'option_proceeds', 'debt_payoff',
        'transaction_expenses', 'escrow_funding', 'tax_withholding',
        'working_capital_adjustment', 'rollover_equity_out', 'seller_note',
        'adjustment', 'plug', 'other_use'
    )),
    
    label TEXT NOT NULL,
    description TEXT,
    
    amount_cents BIGINT NOT NULL,
    currency TEXT DEFAULT 'USD',
    
    payee_type TEXT CHECK (payee_type IN ('stakeholder', 'deal_party', 'external')),
    payee_stakeholder_id UUID REFERENCES stakeholders(id),
    payee_deal_party_id UUID REFERENCES deal_parties(id),
    payee_external_name TEXT,
    
    settlement_group_id UUID,
    
    source_cell_reference TEXT,
    source_document_id UUID REFERENCES documents(id),
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(funds_flow_version_id, line_number)
);

CREATE INDEX IF NOT EXISTS idx_ffli_version ON funds_flow_line_items(funds_flow_version_id);

-- Backwards compatibility view
CREATE OR REPLACE VIEW funds_flow_items_view AS
SELECT 
    fli.id,
    fli.deal_id,
    fli.section AS category,
    fli.category AS item_type,
    fli.label,
    fli.amount_cents,
    fli.currency,
    fli.payee_stakeholder_id AS stakeholder_id,
    fli.source_document_id,
    fli.created_at
FROM funds_flow_line_items fli
JOIN funds_flow_versions ffv ON fli.funds_flow_version_id = ffv.id
WHERE ffv.id = (
    SELECT id FROM funds_flow_versions 
    WHERE deal_id = ffv.deal_id AND status = 'approved'
    ORDER BY version_number DESC LIMIT 1
);

-- Trigger: Prevent edits to approved versions
CREATE OR REPLACE FUNCTION prevent_approved_ff_edit()
RETURNS TRIGGER AS $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM funds_flow_versions 
        WHERE id = COALESCE(NEW.funds_flow_version_id, OLD.funds_flow_version_id)
        AND status IN ('approved', 'superseded')
    ) THEN
        RAISE EXCEPTION 'Cannot modify line items in approved/superseded funds flow version';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_prevent_approved_ff_edit ON funds_flow_line_items;
CREATE TRIGGER trg_prevent_approved_ff_edit
    BEFORE INSERT OR UPDATE OR DELETE ON funds_flow_line_items
    FOR EACH ROW
    EXECUTE FUNCTION prevent_approved_ff_edit();

-- Trigger: Update totals on line item changes
CREATE OR REPLACE FUNCTION update_ff_totals()
RETURNS TRIGGER AS $$
DECLARE
    version_id UUID;
    sources BIGINT;
    uses BIGINT;
BEGIN
    version_id := COALESCE(NEW.funds_flow_version_id, OLD.funds_flow_version_id);
    
    SELECT 
        COALESCE(SUM(CASE WHEN section = 'sources' THEN amount_cents ELSE 0 END), 0),
        COALESCE(SUM(CASE WHEN section = 'uses' THEN amount_cents ELSE 0 END), 0)
    INTO sources, uses
    FROM funds_flow_line_items
    WHERE funds_flow_version_id = version_id;
    
    UPDATE funds_flow_versions SET
        total_sources_cents = sources,
        total_uses_cents = uses,
        variance_cents = sources - uses,
        is_balanced = ABS(sources - uses) <= 100
    WHERE id = version_id;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_update_ff_totals ON funds_flow_line_items;
CREATE TRIGGER trg_update_ff_totals
    AFTER INSERT OR UPDATE OR DELETE ON funds_flow_line_items
    FOR EACH ROW
    EXECUTE FUNCTION update_ff_totals();

-- ============================================
-- SECTION 3: FOUR-EYES WIRE CONTROL
-- ============================================

CREATE TABLE IF NOT EXISTS wire_instruction_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    wire_instruction_id UUID NOT NULL REFERENCES wire_instructions(id) ON DELETE CASCADE,
    
    version_number INTEGER NOT NULL,
    
    bank_name TEXT NOT NULL,
    bank_address TEXT,
    routing_number_enc BYTEA,
    account_number_enc BYTEA,
    swift_enc BYTEA,
    account_holder_name TEXT,
    
    change_type TEXT NOT NULL CHECK (change_type IN (
        'created', 'bank_changed', 'routing_changed', 'account_changed',
        'holder_changed', 'correction'
    )),
    change_reason TEXT,
    
    changed_by_type TEXT NOT NULL CHECK (changed_by_type IN ('stakeholder', 'user')),
    changed_by_id UUID,
    
    verification_status TEXT DEFAULT 'pending' CHECK (verification_status IN (
        'pending', 'verified', 'rejected'
    )),
    verified_by UUID REFERENCES auth.users(id),
    verified_at TIMESTAMPTZ,
    verification_notes TEXT,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(wire_instruction_id, version_number)
);

CREATE TABLE IF NOT EXISTS wire_change_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_id UUID NOT NULL REFERENCES deals(id),
    wire_instruction_id UUID NOT NULL REFERENCES wire_instructions(id),
    stakeholder_id UUID NOT NULL REFERENCES stakeholders(id),
    
    previous_version_id UUID REFERENCES wire_instruction_versions(id),
    new_version_id UUID NOT NULL REFERENCES wire_instruction_versions(id),
    
    alert_type TEXT NOT NULL CHECK (alert_type IN (
        'new_submission', 'bank_changed', 'account_changed',
        'post_verification_change', 'name_mismatch', 'rapid_change'
    )),
    severity TEXT NOT NULL CHECK (severity IN ('info', 'warning', 'critical')),
    message TEXT NOT NULL,
    
    risk_score INTEGER DEFAULT 0,
    risk_factors JSONB,
    
    status TEXT DEFAULT 'open' CHECK (status IN ('open', 'acknowledged', 'resolved', 'escalated')),
    acknowledged_by UUID REFERENCES auth.users(id),
    acknowledged_at TIMESTAMPTZ,
    resolution_notes TEXT,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wire_alerts_deal ON wire_change_alerts(deal_id, status);
CREATE INDEX IF NOT EXISTS idx_wire_alerts_stakeholder ON wire_change_alerts(stakeholder_id);

CREATE TABLE IF NOT EXISTS wire_access_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    wire_instruction_id UUID NOT NULL REFERENCES wire_instructions(id),
    user_id UUID NOT NULL REFERENCES auth.users(id),
    
    action TEXT NOT NULL CHECK (action IN (
        'view_masked', 'view_full', 'decrypt', 'export', 'verify', 'reject'
    )),
    
    ip_address TEXT,
    user_agent TEXT,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wire_access ON wire_access_log(wire_instruction_id, created_at DESC);

-- ============================================
-- SECTION 4: PORTAL OTP
-- ============================================

CREATE TABLE IF NOT EXISTS portal_otp_codes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    portal_invite_id UUID NOT NULL REFERENCES portal_invites(id),
    stakeholder_id UUID NOT NULL REFERENCES stakeholders(id),
    
    code_hash TEXT NOT NULL,
    purpose TEXT NOT NULL CHECK (purpose IN ('access', 'submit', 'wire_confirm')),
    
    delivery_method TEXT NOT NULL CHECK (delivery_method IN ('email', 'sms')),
    delivered_to TEXT NOT NULL,
    delivered_at TIMESTAMPTZ,
    
    expires_at TIMESTAMPTZ NOT NULL,
    attempts INTEGER DEFAULT 0,
    max_attempts INTEGER DEFAULT 3,
    
    status TEXT DEFAULT 'pending' CHECK (status IN (
        'pending', 'delivered', 'verified', 'expired', 'locked'
    )),
    verified_at TIMESTAMPTZ,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS portal_rate_limits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    limit_key TEXT NOT NULL,
    limit_type TEXT NOT NULL CHECK (limit_type IN ('otp_request', 'otp_verify', 'submission')),
    
    request_count INTEGER DEFAULT 1,
    window_start TIMESTAMPTZ DEFAULT NOW(),
    window_seconds INTEGER DEFAULT 3600,
    
    is_blocked BOOLEAN DEFAULT FALSE,
    blocked_until TIMESTAMPTZ,
    
    UNIQUE(limit_key, limit_type)
);

-- ============================================
-- SECTION 5: EXECUTION ADAPTER
-- ============================================

CREATE TABLE IF NOT EXISTS execution_configs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_id UUID NOT NULL REFERENCES deals(id) UNIQUE,
    
    execution_mode TEXT NOT NULL DEFAULT 'simulated' CHECK (execution_mode IN (
        'simulated', 'manual', 'integrated'
    )),
    
    bank_adapter TEXT DEFAULT 'manual_file' CHECK (bank_adapter IN (
        'manual_file', 'modern_treasury', 'jpm_access', 'svb_api'
    )),
    
    simulate_delays BOOLEAN DEFAULT FALSE,
    simulate_failures BOOLEAN DEFAULT FALSE,
    failure_rate DECIMAL(3,2) DEFAULT 0.00,
    
    export_format TEXT DEFAULT 'both' CHECK (export_format IN ('csv', 'pdf', 'both')),
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- SECTION 6: RECONCILIATION WITH EXCEPTIONS
-- ============================================

CREATE TABLE IF NOT EXISTS bank_import_batches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_id UUID NOT NULL REFERENCES deals(id),
    
    filename TEXT NOT NULL,
    file_path TEXT,
    file_hash TEXT,
    
    total_rows INTEGER,
    matched_count INTEGER DEFAULT 0,
    exception_count INTEGER DEFAULT 0,
    
    status TEXT DEFAULT 'processing' CHECK (status IN ('processing', 'completed', 'failed')),
    
    imported_by UUID REFERENCES auth.users(id),
    imported_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bank_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_id UUID NOT NULL REFERENCES deals(id),
    
    import_batch_id UUID NOT NULL REFERENCES bank_import_batches(id),
    import_row_number INTEGER,
    
    transaction_date DATE NOT NULL,
    post_date DATE,
    description TEXT,
    amount_cents BIGINT NOT NULL,
    currency TEXT DEFAULT 'USD',
    
    bank_reference TEXT,
    check_number TEXT,
    counterparty_name TEXT,
    counterparty_account_last4 TEXT,
    
    match_status TEXT DEFAULT 'unmatched' CHECK (match_status IN (
        'unmatched', 'auto_matched', 'manual_matched', 'exception'
    )),
    match_confidence DECIMAL(3,2),
    matched_payment_id UUID REFERENCES payments(id),
    match_type TEXT,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reconciliation_exceptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_id UUID NOT NULL REFERENCES deals(id),
    
    bank_transaction_id UUID REFERENCES bank_transactions(id),
    payment_id UUID REFERENCES payments(id),
    
    exception_type TEXT NOT NULL CHECK (exception_type IN (
        'short_pay', 'over_pay', 'duplicate', 'unmatched_credit',
        'unmatched_debit', 'name_mismatch', 'returned', 'partial', 'unknown'
    )),
    
    severity TEXT NOT NULL DEFAULT 'warning' CHECK (severity IN ('info', 'warning', 'critical')),
    
    message TEXT NOT NULL,
    expected_amount_cents BIGINT,
    actual_amount_cents BIGINT,
    variance_cents BIGINT,
    
    suggested_action TEXT CHECK (suggested_action IN (
        'accept_with_fee_entry', 'reject_duplicate', 'request_new_wire',
        'manual_match', 'create_reversal', 'investigate', 'none'
    )),
    
    status TEXT DEFAULT 'open' CHECK (status IN ('open', 'resolved', 'escalated', 'ignored')),
    resolved_by UUID REFERENCES auth.users(id),
    resolved_at TIMESTAMPTZ,
    resolution_type TEXT,
    resolution_notes TEXT,
    
    resolution_ledger_transaction_id UUID REFERENCES ledger_transactions(id),
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_recon_exceptions_deal ON reconciliation_exceptions(deal_id, status);

-- Trigger: Auto-create exception when bank_transaction marked as exception
CREATE OR REPLACE FUNCTION auto_create_recon_exception()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.match_status = 'exception' AND (OLD.match_status IS NULL OR OLD.match_status != 'exception') THEN
        INSERT INTO reconciliation_exceptions (
            deal_id,
            bank_transaction_id,
            payment_id,
            exception_type,
            severity,
            message,
            actual_amount_cents,
            suggested_action
        ) VALUES (
            NEW.deal_id,
            NEW.id,
            NEW.matched_payment_id,
            'unknown',
            'warning',
            'Exception detected during reconciliation',
            NEW.amount_cents,
            'investigate'
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_auto_recon_exception ON bank_transactions;
CREATE TRIGGER trg_auto_recon_exception
    AFTER INSERT OR UPDATE ON bank_transactions
    FOR EACH ROW
    EXECUTE FUNCTION auto_create_recon_exception();

-- ============================================
-- SECTION 7: GREEN LIGHT GATING
-- ============================================

ALTER TABLE deals ADD COLUMN IF NOT EXISTS 
    green_light_status TEXT DEFAULT 'red' CHECK (green_light_status IN ('red', 'yellow', 'green'));

ALTER TABLE deals ADD COLUMN IF NOT EXISTS 
    green_light_computed_at TIMESTAMPTZ;

ALTER TABLE deals ADD COLUMN IF NOT EXISTS 
    green_light_blockers JSONB DEFAULT '[]';

CREATE TABLE IF NOT EXISTS green_light_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
    
    previous_status TEXT,
    new_status TEXT NOT NULL,
    
    trigger_event TEXT NOT NULL,
    trigger_entity_type TEXT,
    trigger_entity_id UUID,
    
    blockers_snapshot JSONB NOT NULL,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_green_light_history ON green_light_history(deal_id, created_at DESC);

-- ============================================
-- SECTION 8: SPA RECONCILIATION
-- ============================================

CREATE TABLE IF NOT EXISTS spa_reconciliation (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
    funds_flow_version_id UUID NOT NULL REFERENCES funds_flow_versions(id),
    
    spa_document_id UUID REFERENCES documents(id),
    
    reconciliation_status TEXT DEFAULT 'pending' CHECK (reconciliation_status IN (
        'pending', 'matched', 'mismatched', 'overridden'
    )),
    
    has_mismatches BOOLEAN DEFAULT FALSE,
    has_critical BOOLEAN DEFAULT FALSE,
    critical_summary TEXT,
    warning_summary TEXT,
    
    mismatches JSONB DEFAULT '[]',
    
    reconciled_by UUID REFERENCES auth.users(id),
    reconciled_at TIMESTAMPTZ,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(deal_id, funds_flow_version_id)
);

-- ============================================
-- SECTION 9: AUDIT PACK
-- ============================================

CREATE TABLE IF NOT EXISTS audit_pack_generations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_id UUID NOT NULL REFERENCES deals(id),
    
    filename TEXT NOT NULL,
    file_path TEXT NOT NULL,
    file_size_bytes BIGINT,
    
    manifest JSONB NOT NULL,
    file_hashes JSONB NOT NULL,
    
    redaction_applied BOOLEAN DEFAULT FALSE,
    redaction_level TEXT CHECK (redaction_level IN ('none', 'wire_masked', 'full')),
    
    generated_by UUID REFERENCES auth.users(id),
    generated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- SECTION 10: APPROVAL REQUESTS (Four-Eyes)
-- ============================================

CREATE TABLE IF NOT EXISTS approval_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_id UUID NOT NULL REFERENCES deals(id),
    
    approval_type TEXT NOT NULL CHECK (approval_type IN (
        'funds_flow', 'waterfall', 'disbursement', 'payment_batch', 'closing'
    )),
    
    reference_id UUID,
    reference_type TEXT,
    
    status TEXT DEFAULT 'pending' CHECK (status IN (
        'pending', 'approved', 'rejected', 'expired'
    )),
    
    requested_by UUID NOT NULL REFERENCES auth.users(id),
    requested_at TIMESTAMPTZ DEFAULT NOW(),
    
    approved_by UUID REFERENCES auth.users(id),
    approved_at TIMESTAMPTZ,
    
    rejection_reason TEXT,
    notes TEXT,
    
    expires_at TIMESTAMPTZ,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_approval_requests_deal ON approval_requests(deal_id, status);

-- Four-eyes trigger for approval requests
CREATE OR REPLACE FUNCTION enforce_four_eyes_approval()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status = 'approved' AND NEW.approved_by = NEW.requested_by THEN
        RAISE EXCEPTION 'Four-eyes violation: Cannot approve your own request';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_four_eyes_approval ON approval_requests;
CREATE TRIGGER trg_four_eyes_approval
    BEFORE UPDATE ON approval_requests
    FOR EACH ROW
    EXECUTE FUNCTION enforce_four_eyes_approval();

-- ============================================
-- PAYOUTS TABLE (Waterfall-linked)
-- ============================================

CREATE TABLE IF NOT EXISTS payouts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_id UUID NOT NULL REFERENCES deals(id),
    stakeholder_id UUID NOT NULL REFERENCES stakeholders(id),
    funds_flow_version_id UUID REFERENCES funds_flow_versions(id),
    
    -- Amount
    gross_amount_cents BIGINT NOT NULL,
    withholding_cents BIGINT DEFAULT 0,
    net_amount_cents BIGINT NOT NULL,
    currency TEXT DEFAULT 'USD',
    
    -- Status
    status TEXT DEFAULT 'calculated' CHECK (status IN (
        'calculated', 'pending', 'blocked', 'ready', 'approved',
        'payment_created', 'released', 'confirmed', 'settled', 'failed'
    )),
    
    blocked_reason TEXT,
    blocked_at TIMESTAMPTZ,
    
    -- Calculation details (lineage)
    calculation_details JSONB,
    source_line_item_ids UUID[],
    
    -- Payment linkage
    payment_id UUID REFERENCES payments(id),
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payouts_deal ON payouts(deal_id, status);
CREATE INDEX IF NOT EXISTS idx_payouts_stakeholder ON payouts(stakeholder_id);

-- ============================================
-- PAYOUT BLOCKERS
-- ============================================

CREATE TABLE IF NOT EXISTS payout_blockers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_id UUID NOT NULL REFERENCES deals(id),
    payout_id UUID NOT NULL REFERENCES payouts(id),
    stakeholder_id UUID NOT NULL REFERENCES stakeholders(id),
    
    blocker_type TEXT NOT NULL CHECK (blocker_type IN (
        'tax_form', 'wire_instructions', 'kyc', 'name_mismatch',
        'amount_discrepancy', 'condition_pending', 'approval_pending', 'other'
    )),
    
    severity TEXT DEFAULT 'critical' CHECK (severity IN ('info', 'warning', 'critical')),
    
    message TEXT NOT NULL,
    details JSONB,
    
    is_resolved BOOLEAN DEFAULT FALSE,
    resolved_by UUID REFERENCES auth.users(id),
    resolved_at TIMESTAMPTZ,
    resolution_notes TEXT,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payout_blockers_deal ON payout_blockers(deal_id, is_resolved);
CREATE INDEX IF NOT EXISTS idx_payout_blockers_payout ON payout_blockers(payout_id);

-- ============================================
-- ENABLE RLS ON NEW TABLES
-- ============================================

ALTER TABLE legal_entities ENABLE ROW LEVEL SECURITY;
ALTER TABLE deal_parties ENABLE ROW LEVEL SECURITY;
ALTER TABLE organization_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE funds_flow_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE funds_flow_line_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE wire_instruction_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE wire_change_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE wire_access_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE portal_otp_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE portal_rate_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE execution_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE bank_import_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE bank_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE reconciliation_exceptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE green_light_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE spa_reconciliation ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_pack_generations ENABLE ROW LEVEL SECURITY;
ALTER TABLE approval_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE payouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE payout_blockers ENABLE ROW LEVEL SECURITY;

-- ============================================
-- BASIC RLS POLICIES (Org-based access)
-- ============================================

-- Legal entities: org members can access
CREATE POLICY legal_entities_org_access ON legal_entities
    FOR ALL USING (
        organization_id IN (
            SELECT organization_id FROM organization_memberships 
            WHERE user_id = auth.uid() AND status = 'active'
        )
    );

-- Deal parties: deal members can access
CREATE POLICY deal_parties_access ON deal_parties
    FOR ALL USING (
        deal_id IN (
            SELECT deal_id FROM deal_memberships 
            WHERE user_id = auth.uid()
        )
    );

-- Funds flow versions: deal members can access
CREATE POLICY ffv_access ON funds_flow_versions
    FOR ALL USING (
        deal_id IN (
            SELECT deal_id FROM deal_memberships 
            WHERE user_id = auth.uid()
        )
    );

-- Funds flow line items: deal members can access
CREATE POLICY ffli_access ON funds_flow_line_items
    FOR ALL USING (
        deal_id IN (
            SELECT deal_id FROM deal_memberships 
            WHERE user_id = auth.uid()
        )
    );

-- Payouts: deal members can access
CREATE POLICY payouts_access ON payouts
    FOR ALL USING (
        deal_id IN (
            SELECT deal_id FROM deal_memberships 
            WHERE user_id = auth.uid()
        )
    );

-- Payout blockers: deal members can access
CREATE POLICY payout_blockers_access ON payout_blockers
    FOR ALL USING (
        deal_id IN (
            SELECT deal_id FROM deal_memberships 
            WHERE user_id = auth.uid()
        )
    );

-- Approval requests: deal members can access
CREATE POLICY approval_requests_access ON approval_requests
    FOR ALL USING (
        deal_id IN (
            SELECT deal_id FROM deal_memberships 
            WHERE user_id = auth.uid()
        )
    );

-- Bank transactions: deal members can access
CREATE POLICY bank_transactions_access ON bank_transactions
    FOR ALL USING (
        deal_id IN (
            SELECT deal_id FROM deal_memberships 
            WHERE user_id = auth.uid()
        )
    );

-- Reconciliation exceptions: deal members can access
CREATE POLICY recon_exceptions_access ON reconciliation_exceptions
    FOR ALL USING (
        deal_id IN (
            SELECT deal_id FROM deal_memberships 
            WHERE user_id = auth.uid()
        )
    );
