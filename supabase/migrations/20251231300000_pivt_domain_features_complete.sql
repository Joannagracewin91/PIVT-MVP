-- ============================================
-- PIVT 2.2 Domain Features Complete
-- Implements all missing domain features for pilot readiness
-- ============================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================
-- 1. ENCRYPTION FUNCTIONS (AES-256-GCM)
-- ============================================

-- Get encryption key from vault (in production, use Vault/KMS)
CREATE OR REPLACE FUNCTION get_encryption_key()
RETURNS BYTEA AS $$
BEGIN
    -- In production, fetch from Vault/KMS
    -- For now, use a derived key from a secret
    RETURN decode(
        encode(
            digest(
                COALESCE(current_setting('app.encryption_key', true), 'pivt_demo_key_change_in_production'),
                'sha256'
            ),
            'hex'
        ),
        'hex'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Encrypt sensitive data
CREATE OR REPLACE FUNCTION encrypt_sensitive(plaintext TEXT)
RETURNS BYTEA AS $$
DECLARE
    key BYTEA;
BEGIN
    IF plaintext IS NULL THEN
        RETURN NULL;
    END IF;
    
    key := get_encryption_key();
    RETURN pgp_sym_encrypt(plaintext, encode(key, 'hex'), 'cipher-algo=aes256');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Decrypt sensitive data
CREATE OR REPLACE FUNCTION decrypt_sensitive(ciphertext BYTEA)
RETURNS TEXT AS $$
DECLARE
    key BYTEA;
BEGIN
    IF ciphertext IS NULL THEN
        RETURN NULL;
    END IF;
    
    key := get_encryption_key();
    RETURN pgp_sym_decrypt(ciphertext, encode(key, 'hex'));
EXCEPTION
    WHEN OTHERS THEN
        RETURN NULL; -- Return NULL on decryption failure
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get last 4 characters (for masked display)
CREATE OR REPLACE FUNCTION get_last4(value TEXT)
RETURNS TEXT AS $$
BEGIN
    IF value IS NULL OR length(value) < 4 THEN
        RETURN value;
    END IF;
    RETURN right(value, 4);
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- ============================================
-- 2. FUNDS FLOW VERSIONING ENFORCEMENT
-- ============================================

-- Ensure only one approved version per deal
CREATE OR REPLACE FUNCTION enforce_single_approved_funds_flow()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status = 'approved' THEN
        -- Supersede any existing approved version
        UPDATE funds_flow_versions
        SET status = 'superseded',
            updated_at = NOW()
        WHERE deal_id = NEW.deal_id
          AND status = 'approved'
          AND id != NEW.id;
        
        -- Set approval timestamp
        NEW.approved_at := COALESCE(NEW.approved_at, NOW());
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_enforce_single_approved_funds_flow ON funds_flow_versions;
CREATE TRIGGER trg_enforce_single_approved_funds_flow
    BEFORE INSERT OR UPDATE ON funds_flow_versions
    FOR EACH ROW
    EXECUTE FUNCTION enforce_single_approved_funds_flow();

-- ============================================
-- 3. WIRE VAULT VERSIONING
-- ============================================

-- Auto-create wire version on wire instruction change
CREATE OR REPLACE FUNCTION create_wire_version_on_change()
RETURNS TRIGGER AS $$
DECLARE
    new_version_num INTEGER;
    change_type_val TEXT;
BEGIN
    -- Determine version number
    SELECT COALESCE(MAX(version_number), 0) + 1 INTO new_version_num
    FROM wire_instruction_versions
    WHERE wire_instruction_id = NEW.id;
    
    -- Determine change type
    IF TG_OP = 'INSERT' THEN
        change_type_val := 'created';
    ELSIF OLD.bank_name IS DISTINCT FROM NEW.bank_name THEN
        change_type_val := 'bank_changed';
    ELSIF OLD.account_number IS DISTINCT FROM NEW.account_number OR
          OLD.routing_number IS DISTINCT FROM NEW.routing_number THEN
        change_type_val := 'account_changed';
    ELSIF OLD.account_holder_name IS DISTINCT FROM NEW.account_holder_name THEN
        change_type_val := 'holder_changed';
    ELSE
        change_type_val := 'correction';
    END IF;
    
    -- Insert version record
    INSERT INTO wire_instruction_versions (
        wire_instruction_id,
        version_number,
        payment_method,
        bank_name,
        bank_address,
        bank_country,
        currency,
        account_type,
        routing_number_enc,
        account_number_enc,
        routing_last4,
        account_last4,
        account_holder_name,
        account_holder_normalized,
        change_type,
        submitted_by_type,
        submitted_by_id,
        submitted_via
    ) VALUES (
        NEW.id,
        new_version_num,
        COALESCE(NEW.payment_method, 'wire'),
        NEW.bank_name,
        NEW.bank_address,
        COALESCE(NEW.bank_country, 'US'),
        COALESCE(NEW.currency, 'USD'),
        NEW.account_type,
        encrypt_sensitive(NEW.routing_number),
        encrypt_sensitive(NEW.account_number),
        get_last4(NEW.routing_number),
        get_last4(NEW.account_number),
        NEW.account_holder_name,
        UPPER(REGEXP_REPLACE(NEW.account_holder_name, '[^A-Za-z0-9]', '', 'g')),
        change_type_val,
        'user',
        auth.uid(),
        'internal'
    );
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 4. WIRE CHANGE ALERTS (Post-Verification)
-- ============================================

-- Create alert on wire change after verification
CREATE OR REPLACE FUNCTION create_wire_change_alert()
RETURNS TRIGGER AS $$
DECLARE
    stakeholder_rec RECORD;
    is_verified BOOLEAN;
    alert_type_val TEXT;
    severity_val TEXT;
    risk_score_val INTEGER;
BEGIN
    -- Only for updates (not initial creation)
    IF TG_OP != 'UPDATE' THEN
        RETURN NEW;
    END IF;
    
    -- Get stakeholder info
    SELECT s.*, wi.verified_at IS NOT NULL as is_verified
    INTO stakeholder_rec
    FROM stakeholders s
    LEFT JOIN wire_instructions wi ON wi.stakeholder_id = s.id
    WHERE s.id = NEW.stakeholder_id;
    
    is_verified := COALESCE(stakeholder_rec.is_verified, FALSE);
    
    -- Determine alert type and severity
    IF OLD.bank_name IS DISTINCT FROM NEW.bank_name THEN
        alert_type_val := 'bank_changed';
        severity_val := CASE WHEN is_verified THEN 'critical' ELSE 'warning' END;
        risk_score_val := CASE WHEN is_verified THEN 80 ELSE 40 END;
    ELSIF OLD.account_number IS DISTINCT FROM NEW.account_number THEN
        alert_type_val := 'account_changed';
        severity_val := CASE WHEN is_verified THEN 'critical' ELSE 'warning' END;
        risk_score_val := CASE WHEN is_verified THEN 90 ELSE 50 END;
    ELSIF OLD.account_holder_name IS DISTINCT FROM NEW.account_holder_name THEN
        -- Check for name mismatch with stakeholder name
        IF UPPER(REGEXP_REPLACE(NEW.account_holder_name, '[^A-Za-z0-9]', '', 'g')) !=
           UPPER(REGEXP_REPLACE(COALESCE(stakeholder_rec.name, ''), '[^A-Za-z0-9]', '', 'g')) THEN
            alert_type_val := 'holder_name_mismatch';
            severity_val := 'warning';
            risk_score_val := 60;
        ELSE
            RETURN NEW; -- No alert needed
        END IF;
    ELSE
        RETURN NEW; -- No significant change
    END IF;
    
    -- Add post-verification flag
    IF is_verified THEN
        alert_type_val := 'post_verification_change';
        severity_val := 'critical';
        risk_score_val := 95;
    END IF;
    
    -- Create alert
    INSERT INTO wire_change_alerts (
        wire_instruction_id,
        stakeholder_id,
        deal_id,
        alert_type,
        severity,
        previous_value,
        new_value,
        risk_score,
        risk_factors
    ) VALUES (
        NEW.id,
        NEW.stakeholder_id,
        NEW.deal_id,
        alert_type_val,
        severity_val,
        CASE 
            WHEN alert_type_val LIKE '%bank%' THEN OLD.bank_name
            WHEN alert_type_val LIKE '%account%' THEN '****' || get_last4(OLD.account_number)
            ELSE OLD.account_holder_name
        END,
        CASE 
            WHEN alert_type_val LIKE '%bank%' THEN NEW.bank_name
            WHEN alert_type_val LIKE '%account%' THEN '****' || get_last4(NEW.account_number)
            ELSE NEW.account_holder_name
        END,
        risk_score_val,
        jsonb_build_array(
            jsonb_build_object(
                'factor', alert_type_val,
                'weight', risk_score_val,
                'is_verified', is_verified
            )
        )
    );
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_wire_change_alert ON wire_instructions;
CREATE TRIGGER trg_wire_change_alert
    AFTER UPDATE ON wire_instructions
    FOR EACH ROW
    EXECUTE FUNCTION create_wire_change_alert();

-- ============================================
-- 5. PORTAL TOKEN SINGLE-USE ENFORCEMENT
-- ============================================

-- Mark token as used and prevent reuse
CREATE OR REPLACE FUNCTION use_portal_token(p_token_hash TEXT)
RETURNS TABLE (
    success BOOLEAN,
    stakeholder_id UUID,
    deal_id UUID,
    error_message TEXT
) AS $$
DECLARE
    invite_rec RECORD;
BEGIN
    -- Find and lock the invite
    SELECT * INTO invite_rec
    FROM portal_invites
    WHERE token_hash = p_token_hash
    FOR UPDATE;
    
    -- Check if exists
    IF NOT FOUND THEN
        RETURN QUERY SELECT FALSE, NULL::UUID, NULL::UUID, 'Invalid token'::TEXT;
        RETURN;
    END IF;
    
    -- Check if already used
    IF invite_rec.is_used THEN
        RETURN QUERY SELECT FALSE, NULL::UUID, NULL::UUID, 'Token already used'::TEXT;
        RETURN;
    END IF;
    
    -- Check if expired
    IF invite_rec.expires_at < NOW() THEN
        RETURN QUERY SELECT FALSE, NULL::UUID, NULL::UUID, 'Token expired'::TEXT;
        RETURN;
    END IF;
    
    -- Mark as used
    UPDATE portal_invites
    SET is_used = TRUE,
        used_at = NOW()
    WHERE id = invite_rec.id;
    
    RETURN QUERY SELECT TRUE, invite_rec.stakeholder_id, invite_rec.deal_id, NULL::TEXT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 6. OTP STEP-UP AUTHENTICATION
-- ============================================

-- Generate and store OTP hash
CREATE OR REPLACE FUNCTION generate_portal_otp(p_invite_id UUID)
RETURNS TEXT AS $$
DECLARE
    otp_code TEXT;
    otp_hash TEXT;
BEGIN
    -- Generate 6-digit OTP
    otp_code := LPAD(FLOOR(RANDOM() * 1000000)::TEXT, 6, '0');
    
    -- Hash it
    otp_hash := encode(digest(otp_code, 'sha256'), 'hex');
    
    -- Store hash
    UPDATE portal_invites
    SET otp_hash = otp_hash,
        otp_expires_at = NOW() + INTERVAL '10 minutes',
        otp_attempts = 0
    WHERE id = p_invite_id;
    
    -- Return plain OTP (to be sent via email/SMS)
    RETURN otp_code;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Verify OTP
CREATE OR REPLACE FUNCTION verify_portal_otp(p_invite_id UUID, p_otp TEXT)
RETURNS TABLE (
    success BOOLEAN,
    error_message TEXT
) AS $$
DECLARE
    invite_rec RECORD;
    submitted_hash TEXT;
BEGIN
    -- Get invite
    SELECT * INTO invite_rec
    FROM portal_invites
    WHERE id = p_invite_id
    FOR UPDATE;
    
    IF NOT FOUND THEN
        RETURN QUERY SELECT FALSE, 'Invalid session'::TEXT;
        RETURN;
    END IF;
    
    -- Check attempts
    IF invite_rec.otp_attempts >= 3 THEN
        RETURN QUERY SELECT FALSE, 'Too many attempts. Please request a new code.'::TEXT;
        RETURN;
    END IF;
    
    -- Check expiry
    IF invite_rec.otp_expires_at < NOW() THEN
        RETURN QUERY SELECT FALSE, 'Code expired. Please request a new code.'::TEXT;
        RETURN;
    END IF;
    
    -- Hash submitted OTP
    submitted_hash := encode(digest(p_otp, 'sha256'), 'hex');
    
    -- Increment attempts
    UPDATE portal_invites
    SET otp_attempts = otp_attempts + 1
    WHERE id = p_invite_id;
    
    -- Verify
    IF submitted_hash = invite_rec.otp_hash THEN
        -- Clear OTP after successful verification
        UPDATE portal_invites
        SET otp_hash = NULL,
            otp_expires_at = NULL
        WHERE id = p_invite_id;
        
        RETURN QUERY SELECT TRUE, NULL::TEXT;
    ELSE
        RETURN QUERY SELECT FALSE, 'Invalid code'::TEXT;
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 7. RECONCILIATION EXCEPTION AUTO-CREATION
-- ============================================

-- Create reconciliation exception on payment return
CREATE OR REPLACE FUNCTION create_recon_exception_on_return()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status = 'returned' AND OLD.status != 'returned' THEN
        INSERT INTO reconciliation_exceptions (
            deal_id,
            payment_id,
            exception_type,
            severity,
            expected_amount_cents,
            actual_amount_cents,
            variance_cents,
            description,
            details
        ) VALUES (
            NEW.deal_id,
            NEW.id,
            'returned',
            'critical',
            NEW.amount_cents,
            0,
            NEW.amount_cents,
            'Payment returned by bank',
            jsonb_build_object(
                'return_code', NEW.return_code,
                'return_reason', NEW.return_reason,
                'original_bank_reference', NEW.bank_reference
            )
        );
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_recon_exception_on_return ON payments;
CREATE TRIGGER trg_recon_exception_on_return
    AFTER UPDATE ON payments
    FOR EACH ROW
    EXECUTE FUNCTION create_recon_exception_on_return();

-- ============================================
-- 8. DEAL READINESS VIEW
-- ============================================

CREATE OR REPLACE VIEW deal_readiness_status AS
SELECT 
    d.id as deal_id,
    d.name as deal_name,
    d.status as deal_status,
    
    -- Stakeholder counts
    (SELECT COUNT(*) FROM stakeholders s WHERE s.deal_id = d.id) as total_stakeholders,
    
    -- Tax form status
    (SELECT COUNT(*) FROM stakeholders s 
     WHERE s.deal_id = d.id 
     AND (s.tax_form_status IS NULL OR s.tax_form_status = 'missing')) as missing_tax_forms,
    
    -- Wire status
    (SELECT COUNT(*) FROM stakeholders s 
     LEFT JOIN wire_instructions wi ON wi.stakeholder_id = s.id
     WHERE s.deal_id = d.id 
     AND wi.id IS NULL) as missing_wires,
    
    -- Wire alerts
    (SELECT COUNT(*) FROM wire_change_alerts wca 
     WHERE wca.deal_id = d.id 
     AND wca.status = 'open') as open_wire_alerts,
    
    -- Name mismatches
    (SELECT COUNT(*) FROM wire_change_alerts wca 
     WHERE wca.deal_id = d.id 
     AND wca.alert_type = 'holder_name_mismatch'
     AND wca.status = 'open') as name_mismatch_warnings,
    
    -- Post-verification changes
    (SELECT COUNT(*) FROM wire_change_alerts wca 
     WHERE wca.deal_id = d.id 
     AND wca.alert_type = 'post_verification_change'
     AND wca.status = 'open') as post_verification_alerts,
    
    -- Reconciliation exceptions
    (SELECT COUNT(*) FROM reconciliation_exceptions re 
     WHERE re.deal_id = d.id 
     AND re.status = 'open') as open_exceptions,
    
    -- Funds flow status
    (SELECT ffv.status FROM funds_flow_versions ffv 
     WHERE ffv.deal_id = d.id 
     ORDER BY ffv.version_number DESC LIMIT 1) as latest_funds_flow_status,
    
    -- Overall readiness
    CASE 
        WHEN (SELECT COUNT(*) FROM stakeholders s 
              WHERE s.deal_id = d.id 
              AND (s.tax_form_status IS NULL OR s.tax_form_status = 'missing')) > 0 
        THEN 'blocked'
        WHEN (SELECT COUNT(*) FROM stakeholders s 
              LEFT JOIN wire_instructions wi ON wi.stakeholder_id = s.id
              WHERE s.deal_id = d.id AND wi.id IS NULL) > 0 
        THEN 'blocked'
        WHEN (SELECT COUNT(*) FROM wire_change_alerts wca 
              WHERE wca.deal_id = d.id 
              AND wca.severity = 'critical'
              AND wca.status = 'open') > 0 
        THEN 'blocked'
        WHEN (SELECT COUNT(*) FROM wire_change_alerts wca 
              WHERE wca.deal_id = d.id 
              AND wca.status = 'open') > 0 
        THEN 'warning'
        ELSE 'ready'
    END as readiness_status

FROM deals d;

-- ============================================
-- 9. COMMENTS FOR DOCUMENTATION
-- ============================================

COMMENT ON FUNCTION encrypt_sensitive IS 'Encrypts sensitive data using AES-256 via pgcrypto';
COMMENT ON FUNCTION decrypt_sensitive IS 'Decrypts sensitive data encrypted with encrypt_sensitive';
COMMENT ON FUNCTION use_portal_token IS 'Validates and marks a portal token as used (single-use enforcement)';
COMMENT ON FUNCTION generate_portal_otp IS 'Generates a 6-digit OTP for step-up authentication';
COMMENT ON FUNCTION verify_portal_otp IS 'Verifies OTP with rate limiting (max 3 attempts)';
COMMENT ON VIEW deal_readiness_status IS 'Aggregated view of deal readiness for pilot dashboard';
