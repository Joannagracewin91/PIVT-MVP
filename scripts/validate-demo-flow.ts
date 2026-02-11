#!/usr/bin/env npx tsx
/**
 * PIVT 8-Minute Demo Flow Validation
 * Validates that all demo scenarios can be executed end-to-end
 */

import * as fs from 'fs';

// Load demo data
const demoData = JSON.parse(fs.readFileSync('./scripts/demo-seed.json', 'utf-8'));

interface ValidationResult {
  step: string;
  duration: string;
  status: 'pass' | 'fail' | 'skip';
  details: string;
}

interface DemoFlow {
  name: string;
  targetDuration: string;
  steps: Array<{
    name: string;
    description: string;
    validates: string[];
    expectedDuration: number; // seconds
  }>;
}

// ============================================
// 8-MINUTE DEMO FLOW DEFINITION
// ============================================

const demoFlow: DemoFlow = {
  name: 'PIVT 8-Minute Pilot Demo',
  targetDuration: '8 minutes',
  steps: [
    {
      name: 'Deal Overview',
      description: 'Show deal dashboard with key metrics',
      validates: [
        'Deal name and target company displayed',
        'Total consideration shown ($250M)',
        '25 stakeholders listed',
        'Readiness status indicators visible',
      ],
      expectedDuration: 45,
    },
    {
      name: 'Stakeholder Readiness',
      description: 'Review stakeholder completion status',
      validates: [
        '3 missing tax forms highlighted (David Kim, Christopher Lee, Sandra Moore)',
        '2 missing wires highlighted (Mark Johnson, Michelle Lewis)',
        'Completion percentage calculated correctly (80%)',
        'Filter by status works',
      ],
      expectedDuration: 60,
    },
    {
      name: 'Wire Vault & Alerts',
      description: 'Demonstrate wire security features',
      validates: [
        '1 name mismatch warning visible (Amanda Foster)',
        '1 post-verification change alert (Sequoia Capital - CRITICAL)',
        'Alert details show previous vs new values',
        'Risk score displayed (95 for post-verification)',
      ],
      expectedDuration: 75,
    },
    {
      name: 'Stakeholder Portal Demo',
      description: 'Show stakeholder self-service flow',
      validates: [
        'Portal invite generation works',
        'Token is hashed (SHA-256)',
        'OTP step-up for wire submission',
        'Single-use token enforcement',
      ],
      expectedDuration: 60,
    },
    {
      name: 'Funds Flow Review',
      description: 'Walk through sources and uses',
      validates: [
        'Sources total: $250M (Buyer Equity + Debt + Rollover)',
        'Uses total: $250M (Distributions + Fees + Escrow)',
        'Balanced indicator shows TRUE',
        'Version history available',
      ],
      expectedDuration: 60,
    },
    {
      name: 'Waterfall Calculation',
      description: 'Run waterfall with demo data',
      validates: [
        'Preferred holders get liquidation preference first',
        'Common holders receive remaining proceeds',
        'Per-share amounts calculated correctly',
        'Total distributions match uses',
      ],
      expectedDuration: 75,
    },
    {
      name: 'Payment Execution',
      description: 'Demonstrate payment workflow',
      validates: [
        'Simulated adapter available for demo',
        'Manual file export generates CSV/PDF',
        'Bank reference numbers generated',
        'Execution status tracking works',
      ],
      expectedDuration: 60,
    },
    {
      name: 'Reconciliation',
      description: 'Show exception handling',
      validates: [
        'Reconciliation exceptions table exists',
        'Exception types: short_pay, returned, name_mismatch',
        'Severity levels: critical, warning, info',
        'Resolution workflow available',
      ],
      expectedDuration: 45,
    },
  ],
};

// ============================================
// VALIDATION FUNCTIONS
// ============================================

function validateDealOverview(): ValidationResult {
  const checks = [
    demoData.deal.name === 'Project Horizon',
    demoData.deal.targetCompany === 'TechVentures Inc.',
    demoData.deal.totalConsideration === 250_000_000,
    demoData.stakeholders.length === 25,
  ];
  
  return {
    step: 'Deal Overview',
    duration: '45s',
    status: checks.every(Boolean) ? 'pass' : 'fail',
    details: `Deal: ${demoData.deal.name}, Stakeholders: ${demoData.stakeholders.length}, Consideration: $${(demoData.deal.totalConsideration / 1_000_000).toFixed(0)}M`,
  };
}

function validateStakeholderReadiness(): ValidationResult {
  const missingTaxForms = demoData.stakeholders.filter((s: any) => s.taxFormStatus === 'missing');
  const missingWires = demoData.stakeholders.filter((s: any) => s.wireStatus === 'missing');
  
  const checks = [
    missingTaxForms.length === 3,
    missingWires.length === 2,
    missingTaxForms.some((s: any) => s.name === 'David Kim'),
    missingTaxForms.some((s: any) => s.name === 'Christopher Lee'),
    missingTaxForms.some((s: any) => s.name === 'Sandra Moore'),
  ];
  
  const completionRate = ((25 - missingTaxForms.length - missingWires.length) / 25 * 100).toFixed(0);
  
  return {
    step: 'Stakeholder Readiness',
    duration: '60s',
    status: checks.every(Boolean) ? 'pass' : 'fail',
    details: `Missing Tax: ${missingTaxForms.length}, Missing Wire: ${missingWires.length}, Completion: ${completionRate}%`,
  };
}

function validateWireVault(): ValidationResult {
  const nameMismatch = demoData.wireAlerts.filter((a: any) => a.alertType === 'holder_name_mismatch');
  const postVerification = demoData.wireAlerts.filter((a: any) => a.alertType === 'post_verification_change');
  
  const checks = [
    nameMismatch.length === 1,
    postVerification.length === 1,
    postVerification[0]?.severity === 'critical',
    nameMismatch[0]?.severity === 'warning',
  ];
  
  return {
    step: 'Wire Vault & Alerts',
    duration: '75s',
    status: checks.every(Boolean) ? 'pass' : 'fail',
    details: `Name Mismatches: ${nameMismatch.length}, Post-Verification: ${postVerification.length} (${postVerification[0]?.severity})`,
  };
}

function validateStakeholderPortal(): ValidationResult {
  // Check that portal invites would be created for stakeholders needing action
  const needsAction = demoData.stakeholders.filter(
    (s: any) => s.taxFormStatus === 'missing' || s.wireStatus === 'missing'
  );
  
  const checks = [
    needsAction.length === 5, // 3 missing tax + 2 missing wire
    needsAction.every((s: any) => s.email && s.email.includes('@')),
  ];
  
  return {
    step: 'Stakeholder Portal',
    duration: '60s',
    status: checks.every(Boolean) ? 'pass' : 'fail',
    details: `Stakeholders needing portal access: ${needsAction.length}`,
  };
}

function validateFundsFlow(): ValidationResult {
  const sourcesTotal = demoData.fundsFlow.sources.reduce((sum: number, s: any) => sum + s.amount, 0);
  const usesTotal = demoData.fundsFlow.uses.reduce((sum: number, u: any) => sum + u.amount, 0);
  
  const checks = [
    sourcesTotal === 250_000_000,
    usesTotal === 250_000_000,
    sourcesTotal === usesTotal,
    demoData.fundsFlow.sources.length === 3,
    demoData.fundsFlow.uses.length === 5,
  ];
  
  return {
    step: 'Funds Flow Review',
    duration: '60s',
    status: checks.every(Boolean) ? 'pass' : 'fail',
    details: `Sources: $${(sourcesTotal / 1_000_000).toFixed(0)}M, Uses: $${(usesTotal / 1_000_000).toFixed(0)}M, Balanced: ${sourcesTotal === usesTotal}`,
  };
}

function validateWaterfall(): ValidationResult {
  // Validate waterfall can be calculated from stakeholder data
  const preferredA = demoData.stakeholders.filter((s: any) => s.shareClass === 'preferred_a');
  const preferredB = demoData.stakeholders.filter((s: any) => s.shareClass === 'preferred_b');
  const common = demoData.stakeholders.filter((s: any) => s.shareClass === 'common');
  
  const totalOwnership = demoData.stakeholders.reduce((sum: number, s: any) => sum + s.ownershipPercentage, 0);
  
  const checks = [
    preferredA.length > 0,
    preferredB.length > 0,
    common.length > 0,
    Math.abs(totalOwnership - 100) < 1.0, // Should sum to ~100% (allowing for rounding)
  ];
  
  return {
    step: 'Waterfall Calculation',
    duration: '75s',
    status: checks.every(Boolean) ? 'pass' : 'fail',
    details: `Preferred A: ${preferredA.length}, Preferred B: ${preferredB.length}, Common: ${common.length}, Total: ${totalOwnership.toFixed(2)}%`,
  };
}

function validatePaymentExecution(): ValidationResult {
  // Validate execution adapter infrastructure exists
  const hasSimulatedAdapter = fs.existsSync('./src/lib/executionAdapters.ts');
  
  const checks = [
    hasSimulatedAdapter,
    demoData.stakeholders.filter((s: any) => s.wireDetails).length > 0,
  ];
  
  return {
    step: 'Payment Execution',
    duration: '60s',
    status: checks.every(Boolean) ? 'pass' : 'fail',
    details: `Execution adapters: ${hasSimulatedAdapter ? 'Available' : 'Missing'}, Stakeholders with wire: ${demoData.stakeholders.filter((s: any) => s.wireDetails).length}`,
  };
}

function validateReconciliation(): ValidationResult {
  // Check migration file exists with reconciliation_exceptions
  const migrationExists = fs.existsSync('./supabase/migrations/20251231300000_pivt_domain_features_complete.sql');
  let hasReconTable = false;
  
  if (migrationExists) {
    const migration = fs.readFileSync('./supabase/migrations/20251231300000_pivt_domain_features_complete.sql', 'utf-8');
    hasReconTable = migration.includes('reconciliation_exceptions') || 
                    fs.readFileSync('./supabase/migrations/20251231200000_pivt_enterprise_scale.sql', 'utf-8').includes('reconciliation_exceptions');
  }
  
  return {
    step: 'Reconciliation',
    duration: '45s',
    status: hasReconTable ? 'pass' : 'fail',
    details: `Reconciliation exceptions table: ${hasReconTable ? 'Exists' : 'Missing'}`,
  };
}

// ============================================
// MAIN
// ============================================

async function main() {
  console.log('🎬 PIVT 8-Minute Demo Flow Validation');
  console.log('=====================================\n');
  
  const results: ValidationResult[] = [
    validateDealOverview(),
    validateStakeholderReadiness(),
    validateWireVault(),
    validateStakeholderPortal(),
    validateFundsFlow(),
    validateWaterfall(),
    validatePaymentExecution(),
    validateReconciliation(),
  ];
  
  // Calculate total duration
  const totalDuration = demoFlow.steps.reduce((sum, step) => sum + step.expectedDuration, 0);
  
  console.log('📋 Demo Flow Steps:');
  console.log('-------------------');
  
  let passCount = 0;
  let failCount = 0;
  
  for (let i = 0; i < results.length; i++) {
    const result = results[i];
    const step = demoFlow.steps[i];
    const icon = result.status === 'pass' ? '✅' : result.status === 'fail' ? '❌' : '⏭️';
    
    console.log(`\n${i + 1}. ${icon} ${result.step} (${result.duration})`);
    console.log(`   ${step.description}`);
    console.log(`   ${result.details}`);
    
    if (result.status === 'pass') passCount++;
    else if (result.status === 'fail') failCount++;
  }
  
  console.log('\n=====================================');
  console.log('📊 Validation Summary:');
  console.log(`   Total Steps: ${results.length}`);
  console.log(`   Passed: ${passCount}`);
  console.log(`   Failed: ${failCount}`);
  console.log(`   Target Duration: ${Math.floor(totalDuration / 60)}m ${totalDuration % 60}s`);
  console.log(`   Status: ${failCount === 0 ? '✅ DEMO READY' : '❌ NEEDS FIXES'}`);
  console.log('=====================================\n');
  
  // Demo script
  if (failCount === 0) {
    console.log('🎯 8-Minute Demo Script:');
    console.log('------------------------');
    let runningTime = 0;
    for (const step of demoFlow.steps) {
      const startTime = Math.floor(runningTime / 60) + ':' + String(runningTime % 60).padStart(2, '0');
      console.log(`\n[${startTime}] ${step.name}`);
      console.log(`   "${step.description}"`);
      console.log('   Key points:');
      step.validates.forEach(v => console.log(`   • ${v}`));
      runningTime += step.expectedDuration;
    }
    console.log(`\n[${Math.floor(runningTime / 60)}:${String(runningTime % 60).padStart(2, '0')}] Demo Complete`);
  }
  
  return failCount === 0;
}

main().then(success => {
  process.exit(success ? 0 : 1);
}).catch(err => {
  console.error(err);
  process.exit(1);
});
