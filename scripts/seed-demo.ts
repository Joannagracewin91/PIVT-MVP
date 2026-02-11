#!/usr/bin/env npx tsx
/**
 * PIVT Demo Seed Script
 * Creates a 25-stakeholder demo deal with realistic scenarios:
 * - 3 missing tax forms
 * - 2 missing wires
 * - 1 wire name mismatch warning
 * - 1 post-verification wire change alert
 * 
 * Usage: npm run seed:demo
 */

import { v4 as uuidv4 } from 'uuid';
import * as crypto from 'crypto';
import * as fs from 'fs';

// ============================================
// TYPES
// ============================================

interface DemoStakeholder {
  id: string;
  name: string;
  email: string;
  type: 'individual' | 'entity' | 'trust';
  ownershipPercentage: number;
  shareClass: 'common' | 'preferred_a' | 'preferred_b';
  shareCount: number;
  taxFormStatus: 'received' | 'missing' | 'pending';
  wireStatus: 'verified' | 'pending' | 'missing';
  hasNameMismatch?: boolean;
  hasPostVerificationChange?: boolean;
  wireDetails?: {
    bankName: string;
    routingNumber: string;
    accountNumber: string;
    accountHolderName: string;
    accountType: 'checking' | 'savings';
  };
}

interface DemoData {
  deal: {
    id: string;
    name: string;
    targetCompany: string;
    dealType: string;
    totalConsideration: number;
    expectedCloseDate: string;
    status: string;
  };
  stakeholders: DemoStakeholder[];
  fundsFlow: {
    sources: Array<{ label: string; amount: number; type: string }>;
    uses: Array<{ label: string; amount: number; type: string }>;
  };
  wireAlerts: Array<{
    stakeholderId: string;
    alertType: string;
    severity: string;
    previousValue?: string;
    newValue?: string;
  }>;
  reconciliationExceptions: Array<{
    type: string;
    severity: string;
    description: string;
  }>;
}

// ============================================
// DEMO DATA GENERATION
// ============================================

function generateDemoData(): DemoData {
  const dealId = uuidv4();
  
  // Stakeholder names (realistic PE deal participants)
  const stakeholderTemplates = [
    // Founders (large stakes)
    { name: 'Michael Chen', type: 'individual', shareClass: 'common', baseOwnership: 15.5 },
    { name: 'Sarah Martinez', type: 'individual', shareClass: 'common', baseOwnership: 12.3 },
    { name: 'Chen Family Trust', type: 'trust', shareClass: 'common', baseOwnership: 8.7 },
    
    // Series A Investors
    { name: 'Sequoia Capital Fund XV', type: 'entity', shareClass: 'preferred_a', baseOwnership: 18.2 },
    { name: 'Andreessen Horowitz LP', type: 'entity', shareClass: 'preferred_a', baseOwnership: 12.1 },
    { name: 'Accel Partners XII', type: 'entity', shareClass: 'preferred_a', baseOwnership: 8.5 },
    
    // Series B Investors
    { name: 'Tiger Global Management', type: 'entity', shareClass: 'preferred_b', baseOwnership: 7.8 },
    { name: 'Coatue Management LLC', type: 'entity', shareClass: 'preferred_b', baseOwnership: 5.2 },
    
    // Employees with equity
    { name: 'David Kim', type: 'individual', shareClass: 'common', baseOwnership: 2.1 },
    { name: 'Jennifer Walsh', type: 'individual', shareClass: 'common', baseOwnership: 1.8 },
    { name: 'Robert Thompson', type: 'individual', shareClass: 'common', baseOwnership: 1.5 },
    { name: 'Amanda Foster', type: 'individual', shareClass: 'common', baseOwnership: 1.2 },
    { name: 'James Wilson', type: 'individual', shareClass: 'common', baseOwnership: 0.9 },
    { name: 'Emily Rodriguez', type: 'individual', shareClass: 'common', baseOwnership: 0.8 },
    { name: 'Christopher Lee', type: 'individual', shareClass: 'common', baseOwnership: 0.6 },
    
    // Angel investors
    { name: 'William Davis', type: 'individual', shareClass: 'common', baseOwnership: 0.5 },
    { name: 'Patricia Brown', type: 'individual', shareClass: 'common', baseOwnership: 0.4 },
    { name: 'Thomas Anderson', type: 'individual', shareClass: 'common', baseOwnership: 0.3 },
    
    // Small stakeholders
    { name: 'Lisa Garcia', type: 'individual', shareClass: 'common', baseOwnership: 0.25 },
    { name: 'Mark Johnson', type: 'individual', shareClass: 'common', baseOwnership: 0.2 },
    { name: 'Nancy White', type: 'individual', shareClass: 'common', baseOwnership: 0.15 },
    { name: 'Kevin Taylor', type: 'individual', shareClass: 'common', baseOwnership: 0.12 },
    { name: 'Sandra Moore', type: 'individual', shareClass: 'common', baseOwnership: 0.1 },
    { name: 'Brian Clark', type: 'individual', shareClass: 'common', baseOwnership: 0.08 },
    { name: 'Michelle Lewis', type: 'individual', shareClass: 'common', baseOwnership: 0.05 },
  ] as const;

  // Bank names for wire instructions
  const banks = [
    { name: 'JPMorgan Chase', routing: '021000021' },
    { name: 'Bank of America', routing: '026009593' },
    { name: 'Wells Fargo', routing: '121000248' },
    { name: 'Citibank', routing: '021000089' },
    { name: 'US Bank', routing: '091000022' },
    { name: 'PNC Bank', routing: '043000096' },
    { name: 'Capital One', routing: '051405515' },
    { name: 'TD Bank', routing: '031101266' },
    { name: 'First Republic Bank', routing: '321081669' },
    { name: 'Silicon Valley Bank', routing: '121140399' },
  ];

  // Indices for special scenarios
  const missingTaxFormIndices = [8, 14, 22]; // David Kim, Christopher Lee, Sandra Moore
  const missingWireIndices = [19, 24]; // Lisa Garcia, Michelle Lewis
  const nameMismatchIndex = 11; // Amanda Foster
  const postVerificationChangeIndex = 3; // Sequoia Capital

  // Generate stakeholders
  const stakeholders: DemoStakeholder[] = stakeholderTemplates.map((template, index) => {
    const id = uuidv4();
    const bank = banks[index % banks.length];
    const accountNumber = `${Math.floor(Math.random() * 9000000000) + 1000000000}`;
    
    // Determine tax form status
    let taxFormStatus: 'received' | 'missing' | 'pending' = 'received';
    if (missingTaxFormIndices.includes(index)) {
      taxFormStatus = 'missing';
    }
    
    // Determine wire status
    let wireStatus: 'verified' | 'pending' | 'missing' = 'verified';
    let wireDetails: DemoStakeholder['wireDetails'] | undefined;
    
    if (missingWireIndices.includes(index)) {
      wireStatus = 'missing';
    } else {
      wireStatus = index === postVerificationChangeIndex ? 'verified' : 'verified';
      wireDetails = {
        bankName: bank.name,
        routingNumber: bank.routing,
        accountNumber: accountNumber,
        accountHolderName: index === nameMismatchIndex 
          ? 'Amanda J. Foster-Williams' // Name mismatch
          : template.name,
        accountType: index % 3 === 0 ? 'savings' : 'checking',
      };
    }

    return {
      id,
      name: template.name,
      email: `${template.name.toLowerCase().replace(/\s+/g, '.').replace(/[^a-z.]/g, '')}@example.com`,
      type: template.type as 'individual' | 'entity' | 'trust',
      ownershipPercentage: template.baseOwnership,
      shareClass: template.shareClass as 'common' | 'preferred_a' | 'preferred_b',
      shareCount: Math.round(template.baseOwnership * 100000),
      taxFormStatus,
      wireStatus,
      hasNameMismatch: index === nameMismatchIndex,
      hasPostVerificationChange: index === postVerificationChangeIndex,
      wireDetails,
    };
  });

  // Generate wire alerts
  const wireAlerts = [
    {
      stakeholderId: stakeholders[nameMismatchIndex].id,
      alertType: 'holder_name_mismatch',
      severity: 'warning',
      previousValue: stakeholders[nameMismatchIndex].name,
      newValue: stakeholders[nameMismatchIndex].wireDetails?.accountHolderName,
    },
    {
      stakeholderId: stakeholders[postVerificationChangeIndex].id,
      alertType: 'post_verification_change',
      severity: 'critical',
      previousValue: 'Silicon Valley Bank (****4521)',
      newValue: `${stakeholders[postVerificationChangeIndex].wireDetails?.bankName} (****${stakeholders[postVerificationChangeIndex].wireDetails?.accountNumber.slice(-4)})`,
    },
  ];

  // Total consideration: $250M
  const totalConsideration = 250_000_000;

  return {
    deal: {
      id: dealId,
      name: 'Project Horizon',
      targetCompany: 'TechVentures Inc.',
      dealType: 'Acquisition',
      totalConsideration,
      expectedCloseDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      status: 'active',
    },
    stakeholders,
    fundsFlow: {
      sources: [
        { label: 'Buyer Equity', amount: 150_000_000, type: 'buyer_equity' },
        { label: 'Senior Debt (Term Loan)', amount: 75_000_000, type: 'senior_debt' },
        { label: 'Rollover Equity', amount: 25_000_000, type: 'rollover_equity_in' },
      ],
      uses: [
        { label: 'Shareholder Distributions', amount: 220_000_000, type: 'shareholder_distribution' },
        { label: 'Transaction Fees', amount: 8_500_000, type: 'transaction_fee' },
        { label: 'Escrow Funding', amount: 12_500_000, type: 'escrow_funding' },
        { label: 'Working Capital Adjustment', amount: 5_000_000, type: 'working_capital_adjustment' },
        { label: 'Debt Payoff', amount: 4_000_000, type: 'debt_payoff' },
      ],
    },
    wireAlerts,
    reconciliationExceptions: [], // Will be populated during demo
  };
}

// ============================================
// SQL GENERATION
// ============================================

function generateSQL(data: DemoData): string {
  const lines: string[] = [];
  
  lines.push('-- ============================================');
  lines.push('-- PIVT Demo Seed Data');
  lines.push('-- Generated: ' + new Date().toISOString());
  lines.push('-- ============================================');
  lines.push('');
  lines.push('BEGIN;');
  lines.push('');
  
  // Create deal
  lines.push('-- Create demo deal');
  lines.push(`INSERT INTO deals (id, name, target_company, deal_type, total_consideration_cents, expected_close_date, status, created_at)`);
  lines.push(`VALUES (`);
  lines.push(`  '${data.deal.id}',`);
  lines.push(`  '${data.deal.name}',`);
  lines.push(`  '${data.deal.targetCompany}',`);
  lines.push(`  '${data.deal.dealType}',`);
  lines.push(`  ${data.deal.totalConsideration * 100},`);
  lines.push(`  '${data.deal.expectedCloseDate}',`);
  lines.push(`  '${data.deal.status}',`);
  lines.push(`  NOW()`);
  lines.push(`);`);
  lines.push('');
  
  // Create stakeholders
  lines.push('-- Create stakeholders');
  for (const s of data.stakeholders) {
    lines.push(`INSERT INTO stakeholders (id, deal_id, name, email, type, ownership_percentage, share_class, share_count, tax_form_status, created_at)`);
    lines.push(`VALUES (`);
    lines.push(`  '${s.id}',`);
    lines.push(`  '${data.deal.id}',`);
    lines.push(`  '${s.name.replace(/'/g, "''")}',`);
    lines.push(`  '${s.email}',`);
    lines.push(`  '${s.type}',`);
    lines.push(`  ${s.ownershipPercentage},`);
    lines.push(`  '${s.shareClass}',`);
    lines.push(`  ${s.shareCount},`);
    lines.push(`  '${s.taxFormStatus}',`);
    lines.push(`  NOW()`);
    lines.push(`);`);
    lines.push('');
  }
  
  // Create wire instructions
  lines.push('-- Create wire instructions');
  for (const s of data.stakeholders) {
    if (s.wireDetails) {
      const wireId = uuidv4();
      lines.push(`INSERT INTO wire_instructions (id, stakeholder_id, deal_id, bank_name, routing_number, account_number, account_holder_name, account_type, payment_method, status, verified_at, created_at)`);
      lines.push(`VALUES (`);
      lines.push(`  '${wireId}',`);
      lines.push(`  '${s.id}',`);
      lines.push(`  '${data.deal.id}',`);
      lines.push(`  '${s.wireDetails.bankName}',`);
      lines.push(`  '${s.wireDetails.routingNumber}',`);
      lines.push(`  '${s.wireDetails.accountNumber}',`);
      lines.push(`  '${s.wireDetails.accountHolderName.replace(/'/g, "''")}',`);
      lines.push(`  '${s.wireDetails.accountType}',`);
      lines.push(`  'wire',`);
      lines.push(`  '${s.hasPostVerificationChange ? 'verified' : (s.wireStatus === 'verified' ? 'verified' : 'pending')}',`);
      lines.push(`  ${s.hasPostVerificationChange ? 'NOW() - INTERVAL \'3 days\'' : 'NULL'},`);
      lines.push(`  NOW()`);
      lines.push(`);`);
      lines.push('');
    }
  }
  
  // Create wire alerts
  lines.push('-- Create wire change alerts');
  for (const alert of data.wireAlerts) {
    const alertId = uuidv4();
    lines.push(`INSERT INTO wire_change_alerts (id, wire_instruction_id, stakeholder_id, deal_id, alert_type, severity, previous_value, new_value, risk_score, status, created_at)`);
    lines.push(`SELECT`);
    lines.push(`  '${alertId}',`);
    lines.push(`  wi.id,`);
    lines.push(`  '${alert.stakeholderId}',`);
    lines.push(`  '${data.deal.id}',`);
    lines.push(`  '${alert.alertType}',`);
    lines.push(`  '${alert.severity}',`);
    lines.push(`  '${alert.previousValue?.replace(/'/g, "''")}',`);
    lines.push(`  '${alert.newValue?.replace(/'/g, "''")}',`);
    lines.push(`  ${alert.severity === 'critical' ? 95 : 60},`);
    lines.push(`  'open',`);
    lines.push(`  NOW()`);
    lines.push(`FROM wire_instructions wi WHERE wi.stakeholder_id = '${alert.stakeholderId}' LIMIT 1;`);
    lines.push('');
  }
  
  // Create funds flow version
  const fundsFlowVersionId = uuidv4();
  lines.push('-- Create funds flow version');
  lines.push(`INSERT INTO funds_flow_versions (id, deal_id, version_number, version_label, status, total_sources_cents, total_uses_cents, is_balanced, created_at)`);
  lines.push(`VALUES (`);
  lines.push(`  '${fundsFlowVersionId}',`);
  lines.push(`  '${data.deal.id}',`);
  lines.push(`  1,`);
  lines.push(`  'v1: Initial Draft',`);
  lines.push(`  'draft',`);
  lines.push(`  ${data.fundsFlow.sources.reduce((sum, s) => sum + s.amount, 0) * 100},`);
  lines.push(`  ${data.fundsFlow.uses.reduce((sum, u) => sum + u.amount, 0) * 100},`);
  lines.push(`  TRUE,`);
  lines.push(`  NOW()`);
  lines.push(`);`);
  lines.push('');
  
  // Create funds flow line items
  lines.push('-- Create funds flow line items');
  let lineNumber = 1;
  for (const source of data.fundsFlow.sources) {
    lines.push(`INSERT INTO funds_flow_line_items (id, funds_flow_version_id, line_number, category, item_type, label, amount_cents, created_at)`);
    lines.push(`VALUES ('${uuidv4()}', '${fundsFlowVersionId}', ${lineNumber++}, 'source', '${source.type}', '${source.label}', ${source.amount * 100}, NOW());`);
  }
  for (const use of data.fundsFlow.uses) {
    lines.push(`INSERT INTO funds_flow_line_items (id, funds_flow_version_id, line_number, category, item_type, label, amount_cents, created_at)`);
    lines.push(`VALUES ('${uuidv4()}', '${fundsFlowVersionId}', ${lineNumber++}, 'use', '${use.type}', '${use.label}', ${use.amount * 100}, NOW());`);
  }
  lines.push('');
  
  // Create portal invites for stakeholders with missing items
  lines.push('-- Create portal invites for stakeholders needing action');
  const stakeholdersNeedingAction = data.stakeholders.filter(
    s => s.taxFormStatus === 'missing' || s.wireStatus === 'missing'
  );
  for (const s of stakeholdersNeedingAction) {
    const token = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    lines.push(`INSERT INTO portal_invites (id, deal_id, stakeholder_id, token_hash, expires_at, sent_to_email, created_at)`);
    lines.push(`VALUES ('${uuidv4()}', '${data.deal.id}', '${s.id}', '${tokenHash}', NOW() + INTERVAL '7 days', '${s.email}', NOW());`);
  }
  lines.push('');
  
  lines.push('COMMIT;');
  lines.push('');
  lines.push('-- ============================================');
  lines.push('-- Demo Summary');
  lines.push('-- ============================================');
  lines.push(`-- Deal: ${data.deal.name} (${data.deal.targetCompany})`);
  lines.push(`-- Total Consideration: $${(data.deal.totalConsideration / 1_000_000).toFixed(0)}M`);
  lines.push(`-- Stakeholders: ${data.stakeholders.length}`);
  lines.push(`-- Missing Tax Forms: ${data.stakeholders.filter(s => s.taxFormStatus === 'missing').length}`);
  lines.push(`-- Missing Wires: ${data.stakeholders.filter(s => s.wireStatus === 'missing').length}`);
  lines.push(`-- Wire Alerts: ${data.wireAlerts.length}`);
  lines.push(`--   - Name Mismatch Warnings: ${data.wireAlerts.filter(a => a.alertType === 'holder_name_mismatch').length}`);
  lines.push(`--   - Post-Verification Changes: ${data.wireAlerts.filter(a => a.alertType === 'post_verification_change').length}`);
  lines.push('-- ============================================');
  
  return lines.join('\n');
}

// ============================================
// JSON EXPORT FOR FRONTEND
// ============================================

function generateJSON(data: DemoData): string {
  return JSON.stringify(data, null, 2);
}

// ============================================
// MAIN
// ============================================

async function main() {
  console.log('🚀 PIVT Demo Seed Generator');
  console.log('============================\n');
  
  const data = generateDemoData();
  
  // Summary
  console.log('📊 Demo Data Summary:');
  console.log(`   Deal: ${data.deal.name} (${data.deal.targetCompany})`);
  console.log(`   Total Consideration: $${(data.deal.totalConsideration / 1_000_000).toFixed(0)}M`);
  console.log(`   Stakeholders: ${data.stakeholders.length}`);
  console.log('');
  console.log('📋 Scenario Details:');
  console.log(`   ❌ Missing Tax Forms: ${data.stakeholders.filter(s => s.taxFormStatus === 'missing').length}`);
  data.stakeholders.filter(s => s.taxFormStatus === 'missing').forEach(s => {
    console.log(`      - ${s.name}`);
  });
  console.log(`   ❌ Missing Wires: ${data.stakeholders.filter(s => s.wireStatus === 'missing').length}`);
  data.stakeholders.filter(s => s.wireStatus === 'missing').forEach(s => {
    console.log(`      - ${s.name}`);
  });
  console.log(`   ⚠️  Name Mismatch Warnings: ${data.wireAlerts.filter(a => a.alertType === 'holder_name_mismatch').length}`);
  data.wireAlerts.filter(a => a.alertType === 'holder_name_mismatch').forEach(a => {
    const s = data.stakeholders.find(st => st.id === a.stakeholderId);
    console.log(`      - ${s?.name}: "${a.previousValue}" vs "${a.newValue}"`);
  });
  console.log(`   🚨 Post-Verification Changes: ${data.wireAlerts.filter(a => a.alertType === 'post_verification_change').length}`);
  data.wireAlerts.filter(a => a.alertType === 'post_verification_change').forEach(a => {
    const s = data.stakeholders.find(st => st.id === a.stakeholderId);
    console.log(`      - ${s?.name}: ${a.previousValue} → ${a.newValue}`);
  });
  console.log('');
  
  // Generate SQL
  const sql = generateSQL(data);
  const sqlPath = './scripts/demo-seed.sql';
  fs.writeFileSync(sqlPath, sql);
  console.log(`✅ SQL generated: ${sqlPath}`);
  
  // Generate JSON
  const json = generateJSON(data);
  const jsonPath = './scripts/demo-seed.json';
  fs.writeFileSync(jsonPath, json);
  console.log(`✅ JSON generated: ${jsonPath}`);
  
  console.log('\n============================');
  console.log('🎯 To apply this seed data:');
  console.log('   1. Run: supabase db reset');
  console.log('   2. Run: psql -f scripts/demo-seed.sql');
  console.log('   Or use the Supabase dashboard SQL editor');
  console.log('============================\n');
  
  // Return data for programmatic use
  return data;
}

main().catch(console.error);
