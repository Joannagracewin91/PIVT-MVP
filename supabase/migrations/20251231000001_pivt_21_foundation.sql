-- ============================================
-- PIVT 2.1 FOUNDATION SCHEMA
-- Phase 1: Core Infrastructure
-- ============================================

-- Enable pgcrypto for encryption
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================
-- 1. ENHANCED STAKEHOLDERS (Entity Resolution)
-- ============================================

-- Add entity resolution columns to recipients (stakeholders)
ALTER TABLE public.recipients 
ADD COLUMN IF NOT EXISTS legal_name TEXT,
ADD COLUMN IF NOT EXISTS normalized_name TEXT,
ADD COLUMN IF NOT EXISTS stakeholder_type TEXT CHECK (stakeholder_type IN (
    'shareholder', 'option_holder', 'warrant_holder', 'advisor', 
    'lender', 'escrow_agent', 'tax_authority', 'other'
)),
ADD COLUMN IF NOT EXISTS entity_type TEXT CHECK (entity_type IN (
    'individual', 'corporation', 'llc', 'partnership', 'trust', 'fund'
)),
ADD COLUMN IF NOT EXISTS phone TEXT,
ADD COLUMN IF NOT EXISTS tax_residency TEXT,
ADD COLUMN IF NOT EXISTS is_us_person BOOLEAN,
ADD COLUMN IF NOT EXISTS tax_form_status TEXT DEFAULT 'missing' CHECK (tax_form_status IN (
    'missing', 'requested', 'submitted', 'verified', 'invalid', 'expired'
)),
ADD COLUMN IF NOT EXISTS tax_form_type TEXT,
ADD COLUMN IF NOT EXISTS wire_status TEXT DEFAULT 'missing' CHECK (wire_status IN (
    'missing', 'requested', 'submitted', 'verified', 'rejected'
)),
ADD COLUMN IF NOT EXISTS fingerprint_hash TEXT,
ADD COLUMN IF NOT EXISTS potential_duplicate_of UUID REFERENCES public.recipients(id);

-- Create index for entity resolution
CREATE INDEX IF NOT EXISTS idx_recipients_normalized_name ON public.recipients(normalized_name);
CREATE INDEX IF NOT EXISTS idx_recipients_fingerprint ON public.recipients(fingerprint_hash);

-- Function to normalize stakeholder names for dedup
CREATE OR REPLACE FUNCTION normalize_stakeholder_name(name TEXT)
RETURNS TEXT AS $$
BEGIN
    RETURN LOWER(REGEXP_REPLACE(TRIM(name), '[^a-zA-Z0-9]', '', 'g'));
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Trigger to auto-populate normalized_name
CREATE OR REPLACE FUNCTION set_normalized_name()
RETURNS TRIGGER AS $$
BEGIN
    NEW.normalized_name := normalize_stakeholder_name(COALESCE(NEW.legal_name, NEW.full_name));
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_set_normalized_name ON public.recipients;
CREATE TRIGGER trg_set_normalized_name
    BEFORE INSERT OR UPDATE ON public.recipients
    FOR EACH ROW
    EXECUTE FUNCTION set_normalized_name();

-- ============================================
-- 2. PORTAL INVITES (Hashed Tokens)
-- ============================================

CREATE TABLE IF NOT EXISTS public.portal_invites (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    recipient_id UUID NOT NULL REFERENCES public.recipients(id) ON DELETE CASCADE,
    deal_id UUID NOT NULL REFERENCES public.deals(id) ON DELETE CASCADE,
    
    -- Token security (store hash, not plaintext)
    token_hash TEXT NOT NULL UNIQUE,
    
    -- Invite details
    invite_type TEXT NOT NULL CHECK (invite_type IN ('tax_form', 'wire_instructions', 'full_onboarding')),
    email_sent_to TEXT NOT NULL,
    
    -- Status tracking
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN (
        'pending', 'opened', 'in_progress', 'completed', 'expired', 'revoked'
    )),
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL,
    opened_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    
    -- Tracking
    created_by UUID REFERENCES public.profiles(id),
    ip_address_opened INET,
    user_agent_opened TEXT
);

CREATE INDEX idx_portal_invites_token ON public.portal_invites(token_hash);
CREATE INDEX idx_portal_invites_recipient ON public.portal_invites(recipient_id);
CREATE INDEX idx_portal_invites_status ON public.portal_invites(status) WHERE status = 'pending';

-- Enable RLS
ALTER TABLE public.portal_invites ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Deal staff can manage portal invites"
ON public.portal_invites FOR ALL
USING (
    has_deal_role(auth.uid(), deal_id, 'deal_admin') OR
    has_deal_role(auth.uid(), deal_id, 'finance') OR
    has_deal_role(auth.uid(), deal_id, 'compliance')
);

CREATE POLICY "Users can view invites for their deals"
ON public.portal_invites FOR SELECT
USING (
    EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND deal_id = portal_invites.deal_id)
);

-- ============================================
-- 3. WIRE INSTRUCTIONS VAULT (Encrypted)
-- ============================================

CREATE TABLE IF NOT EXISTS public.wire_instructions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    recipient_id UUID NOT NULL REFERENCES public.recipients(id) ON DELETE CASCADE,
    
    -- Beneficiary info (encrypted)
    beneficiary_name TEXT NOT NULL,
    beneficiary_address_encrypted BYTEA,
    
    -- Bank info (encrypted with AES-256-GCM)
    bank_name TEXT NOT NULL,
    bank_address_encrypted BYTEA,
    routing_number_encrypted BYTEA NOT NULL,
    account_number_encrypted BYTEA NOT NULL,
    swift_code_encrypted BYTEA,
    
    -- Intermediary bank (optional, encrypted)
    intermediary_bank_name TEXT,
    intermediary_routing_encrypted BYTEA,
    intermediary_swift_encrypted BYTEA,
    
    -- For display (last 4 digits only)
    account_last_four TEXT CHECK (length(account_last_four) = 4),
    routing_last_four TEXT CHECK (length(routing_last_four) = 4),
    
    -- Verification
    verification_status TEXT DEFAULT 'pending' CHECK (verification_status IN (
        'pending', 'verified', 'rejected', 'expired'
    )),
    verified_by UUID REFERENCES public.profiles(id),
    verified_at TIMESTAMPTZ,
    rejection_reason TEXT,
    
    -- Metadata
    payment_method TEXT DEFAULT 'wire' CHECK (payment_method IN ('wire', 'ach', 'check')),
    currency TEXT DEFAULT 'USD',
    special_instructions TEXT,
    
    -- Audit
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES public.profiles(id),
    
    -- Version control (for changes)
    version INTEGER DEFAULT 1,
    is_active BOOLEAN DEFAULT true
);

CREATE INDEX idx_wire_instructions_recipient ON public.wire_instructions(recipient_id);
CREATE INDEX idx_wire_instructions_status ON public.wire_instructions(verification_status);
CREATE INDEX idx_wire_instructions_active ON public.wire_instructions(recipient_id, is_active) WHERE is_active = true;

-- Enable RLS
ALTER TABLE public.wire_instructions ENABLE ROW LEVEL SECURITY;

-- Strict RLS - only finance/compliance can view wire details
CREATE POLICY "Finance can view wire instructions"
ON public.wire_instructions FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM recipients r
        JOIN user_roles ur ON ur.deal_id = r.deal_id
        WHERE r.id = wire_instructions.recipient_id
        AND ur.user_id = auth.uid()
        AND ur.role IN ('deal_admin', 'finance', 'compliance')
    )
);

CREATE POLICY "Finance can manage wire instructions"
ON public.wire_instructions FOR ALL
USING (
    EXISTS (
        SELECT 1 FROM recipients r
        JOIN user_roles ur ON ur.deal_id = r.deal_id
        WHERE r.id = wire_instructions.recipient_id
        AND ur.user_id = auth.uid()
        AND ur.role IN ('deal_admin', 'finance')
    )
);

-- ============================================
-- 4. WIRE ACCESS LOG (Audit Trail)
-- ============================================

CREATE TABLE IF NOT EXISTS public.wire_access_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    wire_instruction_id UUID NOT NULL REFERENCES public.wire_instructions(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id),
    
    -- Access details
    access_type TEXT NOT NULL CHECK (access_type IN (
        'view_masked', 'view_full', 'export', 'verify', 'reject', 'create', 'update'
    )),
    
    -- Context
    ip_address INET,
    user_agent TEXT,
    reason TEXT,
    
    -- Timestamp
    accessed_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_wire_access_log_wire ON public.wire_access_log(wire_instruction_id);
CREATE INDEX idx_wire_access_log_user ON public.wire_access_log(user_id);
CREATE INDEX idx_wire_access_log_time ON public.wire_access_log(accessed_at DESC);

-- Enable RLS
ALTER TABLE public.wire_access_log ENABLE ROW LEVEL SECURITY;

-- Only compliance/admin can view access logs
CREATE POLICY "Compliance can view wire access logs"
ON public.wire_access_log FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM wire_instructions wi
        JOIN recipients r ON r.id = wi.recipient_id
        JOIN user_roles ur ON ur.deal_id = r.deal_id
        WHERE wi.id = wire_access_log.wire_instruction_id
        AND ur.user_id = auth.uid()
        AND ur.role IN ('deal_admin', 'compliance')
    )
);

-- System can insert access logs
CREATE POLICY "System can insert wire access logs"
ON public.wire_access_log FOR INSERT
WITH CHECK (true);

-- ============================================
-- 5. PAYOUTS (Waterfall-Calculated Entitlements)
-- ============================================

CREATE TABLE IF NOT EXISTS public.payouts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_id UUID NOT NULL REFERENCES public.deals(id) ON DELETE CASCADE,
    recipient_id UUID NOT NULL REFERENCES public.recipients(id),
    
    -- Waterfall position
    tier_priority INTEGER,
    tier_name TEXT,
    payout_type TEXT NOT NULL CHECK (payout_type IN (
        'liquidation_preference', 'participation', 'common_distribution',
        'escrow_release', 'earnout', 'fee'
    )),
    
    -- Amounts in cents (BIGINT for precision)
    gross_amount_cents BIGINT NOT NULL,
    withholding_amount_cents BIGINT DEFAULT 0,
    net_amount_cents BIGINT NOT NULL,
    currency TEXT DEFAULT 'USD',
    
    -- Withholding details
    withholding_rate DECIMAL(5,4),
    withholding_type TEXT,
    withholding_reason TEXT,
    
    -- Status
    status TEXT DEFAULT 'calculated' CHECK (status IN (
        'calculated', 'pending', 'blocked', 'ready', 'approved',
        'payment_created', 'released', 'settled', 'failed'
    )),
    blocked_reason TEXT,
    
    -- Calculation lineage
    calculation_details JSONB NOT NULL DEFAULT '{}',
    waterfall_version INTEGER NOT NULL DEFAULT 1,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_payouts_deal ON public.payouts(deal_id);
CREATE INDEX idx_payouts_recipient ON public.payouts(recipient_id);
CREATE INDEX idx_payouts_status ON public.payouts(status);

-- Enable RLS
ALTER TABLE public.payouts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view payouts for their deals"
ON public.payouts FOR SELECT
USING (
    EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND deal_id = payouts.deal_id)
);

CREATE POLICY "Finance can manage payouts"
ON public.payouts FOR ALL
USING (
    has_deal_role(auth.uid(), deal_id, 'deal_admin') OR
    has_deal_role(auth.uid(), deal_id, 'finance')
);

-- ============================================
-- 6. PAYMENT BATCHES (Maker/Checker Flow)
-- ============================================

CREATE TABLE IF NOT EXISTS public.payment_batches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_id UUID NOT NULL REFERENCES public.deals(id),
    
    batch_number TEXT,
    
    -- Totals
    total_amount_cents BIGINT NOT NULL,
    total_count INTEGER NOT NULL,
    currency TEXT DEFAULT 'USD',
    
    -- Status (Maker → Checker → Releaser → Confirm)
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN (
        'draft', 'pending_approval', 'approved', 'released',
        'confirmed', 'settled', 'failed', 'cancelled'
    )),
    
    -- Maker/Checker tracking
    created_by UUID NOT NULL REFERENCES public.profiles(id),
    approved_by UUID REFERENCES public.profiles(id),
    approved_at TIMESTAMPTZ,
    released_by UUID REFERENCES public.profiles(id),
    released_at TIMESTAMPTZ,
    
    -- Export
    export_format TEXT,
    export_file_path TEXT,
    exported_at TIMESTAMPTZ,
    
    -- Idempotency (prevents double-execution)
    idempotency_key TEXT UNIQUE,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_payment_batches_deal ON public.payment_batches(deal_id);
CREATE INDEX idx_payment_batches_status ON public.payment_batches(status);

-- Enable RLS
ALTER TABLE public.payment_batches ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view payment batches for their deals"
ON public.payment_batches FOR SELECT
USING (
    EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND deal_id = payment_batches.deal_id)
);

CREATE POLICY "Finance can manage payment batches"
ON public.payment_batches FOR ALL
USING (
    has_deal_role(auth.uid(), deal_id, 'deal_admin') OR
    has_deal_role(auth.uid(), deal_id, 'finance')
);

-- ============================================
-- FOUR-EYES ENFORCEMENT TRIGGER
-- Creator cannot approve their own batch
-- ============================================

CREATE OR REPLACE FUNCTION enforce_maker_checker()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.approved_by IS NOT NULL AND NEW.approved_by = NEW.created_by THEN
        RAISE EXCEPTION 'Maker-checker violation: creator cannot approve their own batch';
    END IF;
    IF NEW.released_by IS NOT NULL AND NEW.released_by = NEW.created_by THEN
        RAISE EXCEPTION 'Maker-checker violation: creator cannot release their own batch';
    END IF;
    IF NEW.released_by IS NOT NULL AND NEW.released_by = NEW.approved_by THEN
        RAISE EXCEPTION 'Maker-checker violation: approver cannot release the same batch';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_maker_checker ON public.payment_batches;
CREATE TRIGGER trg_maker_checker
    BEFORE UPDATE ON public.payment_batches
    FOR EACH ROW
    EXECUTE FUNCTION enforce_maker_checker();

-- ============================================
-- 7. PAYMENTS (Individual Wire Instructions)
-- ============================================

-- Enhance existing payments table
ALTER TABLE public.payments
ADD COLUMN IF NOT EXISTS payment_batch_id UUID REFERENCES public.payment_batches(id),
ADD COLUMN IF NOT EXISTS payout_id UUID REFERENCES public.payouts(id),
ADD COLUMN IF NOT EXISTS amount_cents BIGINT,
ADD COLUMN IF NOT EXISTS wire_instruction_id UUID REFERENCES public.wire_instructions(id),
ADD COLUMN IF NOT EXISTS wire_snapshot JSONB,
ADD COLUMN IF NOT EXISTS bank_reference TEXT,
ADD COLUMN IF NOT EXISTS return_code TEXT,
ADD COLUMN IF NOT EXISTS released_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS confirmed_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS settled_at TIMESTAMPTZ;

-- ============================================
-- 8. DOUBLE-ENTRY LEDGER
-- ============================================

-- Chart of Accounts
CREATE TABLE IF NOT EXISTS public.ledger_accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_id UUID NOT NULL REFERENCES public.deals(id) ON DELETE CASCADE,
    
    code TEXT NOT NULL,
    name TEXT NOT NULL,
    account_type TEXT NOT NULL CHECK (account_type IN (
        'omnibus_cash', 'escrow_cash', 'payable_shareholders',
        'payable_advisors', 'payable_lenders', 'payable_tax',
        'consideration', 'fees', 'withholding', 'suspense'
    )),
    
    parent_account_id UUID REFERENCES public.ledger_accounts(id),
    currency TEXT DEFAULT 'USD',
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(deal_id, code)
);

-- Ledger Transactions
CREATE TABLE IF NOT EXISTS public.ledger_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_id UUID NOT NULL REFERENCES public.deals(id),
    
    transaction_type TEXT NOT NULL CHECK (transaction_type IN (
        'funding_received', 'fee_reserved', 'escrow_reserved',
        'payout_entitled', 'payment_released', 'payment_confirmed',
        'payment_returned', 'adjustment', 'reversal'
    )),
    
    reference_type TEXT,
    reference_id UUID,
    
    -- Three-state lifecycle
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'posted', 'voided')),
    
    description TEXT,
    idempotency_key TEXT UNIQUE,
    
    created_by UUID REFERENCES public.profiles(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    posted_at TIMESTAMPTZ,
    voided_at TIMESTAMPTZ
);

-- Ledger Entries (Double-entry)
CREATE TABLE IF NOT EXISTS public.ledger_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_id UUID NOT NULL REFERENCES public.ledger_transactions(id),
    account_id UUID NOT NULL REFERENCES public.ledger_accounts(id),
    
    direction TEXT NOT NULL CHECK (direction IN ('debit', 'credit')),
    amount_cents BIGINT NOT NULL CHECK (amount_cents > 0),
    currency TEXT NOT NULL DEFAULT 'USD',
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_ledger_entries_transaction ON public.ledger_entries(transaction_id);
CREATE INDEX idx_ledger_entries_account ON public.ledger_entries(account_id);

-- Enable RLS
ALTER TABLE public.ledger_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ledger_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ledger_entries ENABLE ROW LEVEL SECURITY;

-- RLS Policies for ledger tables
CREATE POLICY "Users can view ledger accounts for their deals"
ON public.ledger_accounts FOR SELECT
USING (EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND deal_id = ledger_accounts.deal_id));

CREATE POLICY "Finance can manage ledger accounts"
ON public.ledger_accounts FOR ALL
USING (has_deal_role(auth.uid(), deal_id, 'deal_admin') OR has_deal_role(auth.uid(), deal_id, 'finance'));

CREATE POLICY "Users can view ledger transactions for their deals"
ON public.ledger_transactions FOR SELECT
USING (EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND deal_id = ledger_transactions.deal_id));

CREATE POLICY "Finance can manage ledger transactions"
ON public.ledger_transactions FOR ALL
USING (has_deal_role(auth.uid(), deal_id, 'deal_admin') OR has_deal_role(auth.uid(), deal_id, 'finance'));

CREATE POLICY "Users can view ledger entries"
ON public.ledger_entries FOR SELECT
USING (EXISTS (
    SELECT 1 FROM ledger_transactions lt
    JOIN user_roles ur ON ur.deal_id = lt.deal_id
    WHERE lt.id = ledger_entries.transaction_id AND ur.user_id = auth.uid()
));

CREATE POLICY "Finance can manage ledger entries"
ON public.ledger_entries FOR ALL
USING (EXISTS (
    SELECT 1 FROM ledger_transactions lt
    WHERE lt.id = ledger_entries.transaction_id
    AND (has_deal_role(auth.uid(), lt.deal_id, 'deal_admin') OR has_deal_role(auth.uid(), lt.deal_id, 'finance'))
));

-- ============================================
-- ENFORCE BALANCED TRANSACTION ON POST
-- ============================================

CREATE OR REPLACE FUNCTION enforce_balanced_transaction()
RETURNS TRIGGER AS $$
DECLARE
    total_debits BIGINT;
    total_credits BIGINT;
BEGIN
    IF NEW.status = 'posted' AND OLD.status = 'pending' THEN
        SELECT 
            COALESCE(SUM(CASE WHEN direction = 'debit' THEN amount_cents ELSE 0 END), 0),
            COALESCE(SUM(CASE WHEN direction = 'credit' THEN amount_cents ELSE 0 END), 0)
        INTO total_debits, total_credits
        FROM ledger_entries
        WHERE transaction_id = NEW.id;
        
        IF total_debits != total_credits THEN
            RAISE EXCEPTION 'Unbalanced transaction: debits=% credits=%', total_debits, total_credits;
        END IF;
        
        NEW.posted_at = NOW();
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_balanced_transaction ON public.ledger_transactions;
CREATE TRIGGER trg_balanced_transaction
    BEFORE UPDATE ON public.ledger_transactions
    FOR EACH ROW
    EXECUTE FUNCTION enforce_balanced_transaction();

-- ============================================
-- 9. BANK TRANSACTIONS (Reconciliation)
-- ============================================

CREATE TABLE IF NOT EXISTS public.bank_import_batches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_id UUID NOT NULL REFERENCES public.deals(id),
    
    filename TEXT NOT NULL,
    file_path TEXT,
    
    -- Stats
    total_rows INTEGER,
    matched_count INTEGER DEFAULT 0,
    exception_count INTEGER DEFAULT 0,
    
    -- Status
    status TEXT DEFAULT 'processing' CHECK (status IN (
        'processing', 'completed', 'failed'
    )),
    
    imported_by UUID REFERENCES public.profiles(id),
    imported_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.bank_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_id UUID NOT NULL REFERENCES public.deals(id),
    
    -- Import batch
    import_batch_id UUID REFERENCES public.bank_import_batches(id),
    import_row_number INTEGER,
    
    -- Bank data (from CSV)
    transaction_date DATE NOT NULL,
    post_date DATE,
    description TEXT,
    amount_cents BIGINT NOT NULL,
    currency TEXT DEFAULT 'USD',
    
    -- Identifiers from bank
    bank_reference TEXT,
    check_number TEXT,
    counterparty_name TEXT,
    counterparty_account_last4 TEXT,
    
    -- Matching
    match_status TEXT DEFAULT 'unmatched' CHECK (match_status IN (
        'unmatched', 'auto_matched', 'manual_matched', 'exception'
    )),
    match_confidence DECIMAL(3,2),
    matched_payment_id UUID REFERENCES public.payments(id),
    match_type TEXT,
    
    -- Exception handling
    exception_type TEXT,
    exception_notes TEXT,
    exception_resolved_by UUID REFERENCES public.profiles(id),
    exception_resolved_at TIMESTAMPTZ,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_bank_transactions_deal ON public.bank_transactions(deal_id);
CREATE INDEX idx_bank_transactions_status ON public.bank_transactions(match_status);
CREATE INDEX idx_bank_transactions_batch ON public.bank_transactions(import_batch_id);

-- Enable RLS
ALTER TABLE public.bank_import_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bank_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view bank imports for their deals"
ON public.bank_import_batches FOR SELECT
USING (EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND deal_id = bank_import_batches.deal_id));

CREATE POLICY "Finance can manage bank imports"
ON public.bank_import_batches FOR ALL
USING (has_deal_role(auth.uid(), deal_id, 'deal_admin') OR has_deal_role(auth.uid(), deal_id, 'finance'));

CREATE POLICY "Users can view bank transactions for their deals"
ON public.bank_transactions FOR SELECT
USING (EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND deal_id = bank_transactions.deal_id));

CREATE POLICY "Finance can manage bank transactions"
ON public.bank_transactions FOR ALL
USING (has_deal_role(auth.uid(), deal_id, 'deal_admin') OR has_deal_role(auth.uid(), deal_id, 'finance'));

-- ============================================
-- 10. ENHANCED FUNDS FLOW (Sources = Uses)
-- ============================================

-- Add category column to existing funds_flow_items
ALTER TABLE public.funds_flow_items
ADD COLUMN IF NOT EXISTS category TEXT CHECK (category IN ('source', 'use')),
ADD COLUMN IF NOT EXISTS item_type TEXT CHECK (item_type IN (
    'buyer_equity', 'senior_debt', 'mezzanine_debt', 'rollover_equity_in',
    'shareholder_distribution', 'debt_payoff', 'transaction_fee',
    'escrow_funding', 'tax_withholding', 'working_capital_adjustment',
    'rollover_equity_out', 'seller_note', 'plug'
)),
ADD COLUMN IF NOT EXISTS amount_cents BIGINT,
ADD COLUMN IF NOT EXISTS recipient_id UUID REFERENCES public.recipients(id),
ADD COLUMN IF NOT EXISTS payee_name TEXT,
ADD COLUMN IF NOT EXISTS source_document_id UUID REFERENCES public.deal_documents(id),
ADD COLUMN IF NOT EXISTS source_reference JSONB,
ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'estimated' CHECK (status IN ('estimated', 'confirmed', 'paid'));

-- Funds Flow Balance View
CREATE OR REPLACE VIEW public.funds_flow_balance AS
SELECT 
    deal_id,
    SUM(CASE WHEN category = 'source' THEN COALESCE(amount_cents, amount::BIGINT * 100) ELSE 0 END) AS total_sources_cents,
    SUM(CASE WHEN category = 'use' THEN COALESCE(amount_cents, amount::BIGINT * 100) ELSE 0 END) AS total_uses_cents,
    SUM(CASE WHEN category = 'source' THEN COALESCE(amount_cents, amount::BIGINT * 100) ELSE 0 END) - 
    SUM(CASE WHEN category = 'use' THEN COALESCE(amount_cents, amount::BIGINT * 100) ELSE 0 END) AS variance_cents,
    ABS(SUM(CASE WHEN category = 'source' THEN COALESCE(amount_cents, amount::BIGINT * 100) ELSE 0 END) - 
        SUM(CASE WHEN category = 'use' THEN COALESCE(amount_cents, amount::BIGINT * 100) ELSE 0 END)) <= 100 AS is_balanced
FROM funds_flow_items
WHERE category IS NOT NULL
GROUP BY deal_id;

-- ============================================
-- 11. ENHANCED AUDIT LOG (Append-Only)
-- ============================================

-- Add more fields to audit_log for compliance
ALTER TABLE public.audit_log
ADD COLUMN IF NOT EXISTS ip_address INET,
ADD COLUMN IF NOT EXISTS user_agent TEXT,
ADD COLUMN IF NOT EXISTS old_state JSONB,
ADD COLUMN IF NOT EXISTS new_state JSONB,
ADD COLUMN IF NOT EXISTS idempotency_key TEXT;

-- Prevent updates/deletes on audit_log (append-only)
CREATE OR REPLACE FUNCTION prevent_audit_modification()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'Audit log is append-only. Updates and deletes are not allowed.';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_prevent_audit_update ON public.audit_log;
CREATE TRIGGER trg_prevent_audit_update
    BEFORE UPDATE OR DELETE ON public.audit_log
    FOR EACH ROW
    EXECUTE FUNCTION prevent_audit_modification();

-- ============================================
-- 12. CLOSING SNAPSHOTS (Immutable Records)
-- ============================================

CREATE TABLE IF NOT EXISTS public.closing_snapshots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_id UUID NOT NULL REFERENCES public.deals(id),
    payment_batch_id UUID REFERENCES public.payment_batches(id),
    
    -- Frozen data at time of closing
    funds_flow_snapshot JSONB NOT NULL,
    payouts_snapshot JSONB NOT NULL,
    stakeholders_snapshot JSONB NOT NULL,
    
    -- Execution details
    executed_by UUID NOT NULL REFERENCES public.profiles(id),
    executed_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Checksums for integrity
    checksum TEXT NOT NULL,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_closing_snapshots_deal ON public.closing_snapshots(deal_id);

-- Enable RLS
ALTER TABLE public.closing_snapshots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view closing snapshots for their deals"
ON public.closing_snapshots FOR SELECT
USING (EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND deal_id = closing_snapshots.deal_id));

CREATE POLICY "Finance can create closing snapshots"
ON public.closing_snapshots FOR INSERT
WITH CHECK (has_deal_role(auth.uid(), deal_id, 'deal_admin') OR has_deal_role(auth.uid(), deal_id, 'finance'));

-- Prevent modifications to closing snapshots
DROP TRIGGER IF EXISTS trg_prevent_snapshot_modification ON public.closing_snapshots;
CREATE TRIGGER trg_prevent_snapshot_modification
    BEFORE UPDATE OR DELETE ON public.closing_snapshots
    FOR EACH ROW
    EXECUTE FUNCTION prevent_audit_modification();

-- ============================================
-- 13. UPDATE TRIGGERS
-- ============================================

CREATE TRIGGER update_portal_invites_updated_at
    BEFORE UPDATE ON public.portal_invites
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_wire_instructions_updated_at
    BEFORE UPDATE ON public.wire_instructions
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_payouts_updated_at
    BEFORE UPDATE ON public.payouts
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_payment_batches_updated_at
    BEFORE UPDATE ON public.payment_batches
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================
-- END OF PIVT 2.1 FOUNDATION SCHEMA
-- ============================================
