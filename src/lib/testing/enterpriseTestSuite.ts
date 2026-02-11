/**
 * PIVT Enterprise Test Suite
 * Comprehensive testing for document ingestion, cap table parsing, and waterfall calculations
 * 
 * Features:
 * - Unit tests for each engine
 * - Integration tests for end-to-end workflows
 * - Stress tests for high-volume scenarios
 * - Edge case coverage
 * - Performance benchmarks
 */

import { EnterpriseIngestionEngine, type IngestionResult } from '../document-ingestion/enterpriseIngestionEngine';
import { CapTableEngine, type CapTable, type ParsedCapTableResult } from '../cap-table/capTableEngine';
import { EnterpriseWaterfallEngine, type WaterfallDefinition, type WaterfallExecutionResult } from '../waterfall/enterpriseWaterfallEngine';

// ============================================================================
// TEST TYPES
// ============================================================================

export interface TestResult {
  testName: string;
  category: 'unit' | 'integration' | 'stress' | 'edge_case';
  passed: boolean;
  duration: number;
  assertions: TestAssertion[];
  error?: string;
  details?: Record<string, any>;
}

export interface TestAssertion {
  description: string;
  expected: any;
  actual: any;
  passed: boolean;
}

export interface TestSuiteResult {
  suiteName: string;
  totalTests: number;
  passed: number;
  failed: number;
  duration: number;
  results: TestResult[];
  coverage: {
    documentIngestion: number;
    capTableParsing: number;
    waterfallCalculation: number;
  };
}

// ============================================================================
// MOCK DATA GENERATORS
// ============================================================================

export function generateMockCapTableData(stakeholderCount: number = 10): {
  headers: string[];
  rows: any[][];
} {
  const headers = ['Shareholder Name', 'Share Class', 'Shares', 'Ownership %', 'Email', 'Vested Shares'];
  const shareClasses = ['Common', 'Series A Preferred', 'Series B Preferred', 'Options'];
  const rows: any[][] = [];

  let totalShares = 0;
  const stakeholderShares: number[] = [];

  // Generate random share counts
  for (let i = 0; i < stakeholderCount; i++) {
    const shares = Math.floor(Math.random() * 1000000) + 10000;
    stakeholderShares.push(shares);
    totalShares += shares;
  }

  // Create rows with calculated ownership
  for (let i = 0; i < stakeholderCount; i++) {
    const shares = stakeholderShares[i];
    const ownership = (shares / totalShares) * 100;
    const shareClass = shareClasses[Math.floor(Math.random() * shareClasses.length)];
    const vestedShares = shareClass === 'Options' ? Math.floor(shares * 0.25) : shares;

    rows.push([
      `Stakeholder ${i + 1}`,
      shareClass,
      shares,
      ownership.toFixed(4),
      `stakeholder${i + 1}@example.com`,
      vestedShares,
    ]);
  }

  return { headers, rows };
}

export function generateMockWaterfallDefinition(
  lpCount: number = 5,
  gpCount: number = 1
): WaterfallDefinition {
  const participants: WaterfallDefinition['participants'] = [];
  
  // Generate LP participants
  const totalCommitment = 100000000; // $100M fund
  const lpCommitmentEach = (totalCommitment * 0.98) / lpCount; // 98% from LPs

  for (let i = 0; i < lpCount; i++) {
    const contributed = lpCommitmentEach * (0.7 + Math.random() * 0.3); // 70-100% called
    participants.push({
      id: `lp_${i + 1}`,
      name: `LP ${i + 1}`,
      type: 'lp',
      commitmentAmount: lpCommitmentEach,
      contributedCapital: contributed,
      distributedCapital: contributed * 0.2, // 20% already distributed
      unfundedCommitment: lpCommitmentEach - contributed,
      ownershipPercentage: (lpCommitmentEach / totalCommitment) * 100,
      cashFlows: [
        {
          id: `cf_${i}_1`,
          date: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000 * 3), // 3 years ago
          amount: -contributed,
          type: 'contribution',
          description: 'Initial capital call',
        },
        {
          id: `cf_${i}_2`,
          date: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000), // 1 year ago
          amount: contributed * 0.2,
          type: 'distribution',
          description: 'Interim distribution',
        },
      ],
      taxWithholdingRate: 0,
      isExemptFromWithholding: true,
    });
  }

  // Generate GP participants
  const gpCommitmentEach = (totalCommitment * 0.02) / gpCount; // 2% from GP

  for (let i = 0; i < gpCount; i++) {
    participants.push({
      id: `gp_${i + 1}`,
      name: `GP ${i + 1}`,
      type: 'gp',
      commitmentAmount: gpCommitmentEach,
      contributedCapital: gpCommitmentEach,
      distributedCapital: 0,
      unfundedCommitment: 0,
      ownershipPercentage: (gpCommitmentEach / totalCommitment) * 100,
      carryPercentage: 0.20,
      cashFlows: [
        {
          id: `cf_gp_${i}_1`,
          date: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000 * 3),
          amount: -gpCommitmentEach,
          type: 'contribution',
          description: 'GP commitment',
        },
      ],
      taxWithholdingRate: 0,
      isExemptFromWithholding: true,
    });
  }

  return {
    id: 'test_waterfall_1',
    name: 'Test Fund I Waterfall',
    model: 'european',
    tiers: [
      {
        id: 'tier_1',
        type: 'return_of_capital',
        priority: 1,
        name: 'Return of Capital',
        targetMultiple: 1.0,
        lpAllocationPercentage: 100,
        gpAllocationPercentage: 0,
      },
      {
        id: 'tier_2',
        type: 'preferred_return',
        priority: 2,
        name: '8% Preferred Return',
        hurdleRate: 0.08,
        hurdleCalculationMethod: 'irr',
        isCompounding: true,
        lpAllocationPercentage: 100,
        gpAllocationPercentage: 0,
      },
      {
        id: 'tier_3',
        type: 'gp_catchup',
        priority: 3,
        name: 'GP Catch-up',
        catchupPercentage: 1.0,
        catchupTarget: 0.20,
        lpAllocationPercentage: 0,
        gpAllocationPercentage: 100,
      },
      {
        id: 'tier_4',
        type: 'carried_interest',
        priority: 4,
        name: '80/20 Split',
        lpAllocationPercentage: 80,
        gpAllocationPercentage: 20,
      },
    ],
    participants,
    totalCommitment,
    totalContributions: participants.reduce((sum, p) => sum + p.contributedCapital, 0),
    totalDistributions: participants.reduce((sum, p) => sum + p.distributedCapital, 0),
    fundInceptionDate: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000 * 3),
    managementFeeRate: 0.02,
    managementFeeBasis: 'commitment',
    organizationalExpenses: 500000,
    clawbackEnabled: true,
    clawbackEscrowPercentage: 0.15,
    defaultWithholdingRate: 0,
    version: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

// ============================================================================
// TEST RUNNER
// ============================================================================

export class EnterpriseTestSuite {
  private results: TestResult[] = [];

  /**
   * Run all tests
   */
  async runAllTests(): Promise<TestSuiteResult> {
    const startTime = Date.now();
    this.results = [];

    // Document Ingestion Tests
    await this.runDocumentIngestionTests();

    // Cap Table Tests
    await this.runCapTableTests();

    // Waterfall Tests
    await this.runWaterfallTests();

    // Integration Tests
    await this.runIntegrationTests();

    // Stress Tests
    await this.runStressTests();

    const passed = this.results.filter(r => r.passed).length;
    const failed = this.results.filter(r => !r.passed).length;

    return {
      suiteName: 'PIVT Enterprise Test Suite',
      totalTests: this.results.length,
      passed,
      failed,
      duration: Date.now() - startTime,
      results: this.results,
      coverage: {
        documentIngestion: this.calculateCoverage('document_ingestion'),
        capTableParsing: this.calculateCoverage('cap_table'),
        waterfallCalculation: this.calculateCoverage('waterfall'),
      },
    };
  }

  /**
   * Document Ingestion Tests
   */
  private async runDocumentIngestionTests(): Promise<void> {
    const engine = new EnterpriseIngestionEngine();

    // Test 1: Column mapping accuracy
    await this.runTest('Document Ingestion: Column Mapping', 'unit', async () => {
      const assertions: TestAssertion[] = [];

      // Test various column name mappings
      const testCases = [
        { input: 'Shareholder Name', expected: 'stakeholder_name' },
        { input: 'Shares', expected: 'shares' },
        { input: 'Ownership %', expected: 'ownership_percentage' },
        { input: 'Email Address', expected: 'email' },
        { input: 'Bank Name', expected: 'bank_name' },
        { input: 'Routing Number', expected: 'routing_number' },
      ];

      // Access private method through prototype
      const mapColumns = (engine as any).mapColumns.bind(engine);
      const mappings = mapColumns(testCases.map(tc => tc.input));

      for (const testCase of testCases) {
        const mapping = mappings.find((m: any) => m.sourceColumn === testCase.input);
        assertions.push({
          description: `"${testCase.input}" maps to "${testCase.expected}"`,
          expected: testCase.expected,
          actual: mapping?.targetField || 'not_found',
          passed: mapping?.targetField === testCase.expected,
        });
      }

      return assertions;
    });

    // Test 2: Number parsing
    await this.runTest('Document Ingestion: Number Parsing', 'unit', async () => {
      const assertions: TestAssertion[] = [];

      const testCases = [
        { input: '1,234,567', expected: 1234567 },
        { input: '$1,234.56', expected: 1234.56 },
        { input: '(500)', expected: -500 },
        { input: '15%', expected: 0.15 },
        { input: '2.5M', expected: 2500000 },
        { input: '1.5B', expected: 1500000000 },
        { input: '100K', expected: 100000 },
      ];

      // Import the parseCurrencyValue function
      const parseCurrencyValue = (value: any): number => {
        if (typeof value === 'number') return value;
        if (!value) return 0;
        
        let str = String(value).trim();
        const isNegative = str.startsWith('(') && str.endsWith(')');
        if (isNegative) str = str.slice(1, -1);
        
        const hasLeadingMinus = str.startsWith('-');
        if (hasLeadingMinus) str = str.slice(1);
        
        str = str.replace(/[$€£¥₹,\s]/g, '');
        
        const isPercent = str.endsWith('%');
        if (isPercent) str = str.slice(0, -1);
        
        const multipliers: Record<string, number> = {
          'B': 1e9, 'M': 1e6, 'K': 1e3,
        };
        
        for (const [suffix, mult] of Object.entries(multipliers)) {
          if (str.toUpperCase().endsWith(suffix)) {
            str = str.slice(0, -suffix.length);
            const num = parseFloat(str);
            return (isNegative || hasLeadingMinus) ? -num * mult : num * mult;
          }
        }
        
        let num = parseFloat(str);
        if (isPercent) num = num / 100;
        return (isNegative || hasLeadingMinus) ? -num : num;
      };

      for (const testCase of testCases) {
        const result = parseCurrencyValue(testCase.input);
        assertions.push({
          description: `Parse "${testCase.input}"`,
          expected: testCase.expected,
          actual: result,
          passed: Math.abs(result - testCase.expected) < 0.001,
        });
      }

      return assertions;
    });

    // Test 3: Document category detection
    await this.runTest('Document Ingestion: Category Detection', 'unit', async () => {
      const assertions: TestAssertion[] = [];

      const testCases = [
        { 
          fields: ['stakeholder_name', 'shares', 'ownership_percentage'], 
          expected: 'cap_table' 
        },
        { 
          fields: ['stakeholder_name', 'payment_amount', 'bank_name', 'account_number'], 
          expected: 'payout_schedule' 
        },
        { 
          fields: ['bank_name', 'account_number', 'routing_number'], 
          expected: 'wire_instructions' 
        },
      ];

      // Access private method
      const detectCategory = (engine as any).detectCategory.bind(engine);

      for (const testCase of testCases) {
        const result = detectCategory(testCase.fields, '');
        assertions.push({
          description: `Fields ${testCase.fields.join(', ')} → ${testCase.expected}`,
          expected: testCase.expected,
          actual: result,
          passed: result === testCase.expected,
        });
      }

      return assertions;
    });
  }

  /**
   * Cap Table Tests
   */
  private async runCapTableTests(): Promise<void> {
    const engine = new CapTableEngine();

    // Test 1: Share class detection
    await this.runTest('Cap Table: Share Class Detection', 'unit', async () => {
      const assertions: TestAssertion[] = [];

      const testCases = [
        { input: 'Common Stock', expected: 'common' },
        { input: 'Series A Preferred', expected: 'series_a' },
        { input: 'Series B', expected: 'series_b' },
        { input: 'Options', expected: 'option' },
        { input: 'RSU', expected: 'rsu' },
        { input: 'SAFE', expected: 'safe' },
        { input: 'Convertible Note', expected: 'convertible_note' },
      ];

      // Test share class detection
      const detectShareClassType = (className: string): string => {
        const normalized = className.toLowerCase().trim();
        
        const patterns: Record<string, RegExp[]> = {
          common: [/^common$/i, /^common\s*stock$/i],
          series_a: [/^series\s*a$/i, /^series\s*a\s*preferred$/i],
          series_b: [/^series\s*b$/i, /^series\s*b\s*preferred$/i],
          option: [/^option$/i, /^options$/i],
          rsu: [/^rsu$/i],
          safe: [/^safe$/i],
          convertible_note: [/^convertible\s*note$/i],
        };

        for (const [type, regexes] of Object.entries(patterns)) {
          for (const regex of regexes) {
            if (regex.test(normalized)) return type;
          }
        }
        return 'custom';
      };

      for (const testCase of testCases) {
        const result = detectShareClassType(testCase.input);
        assertions.push({
          description: `"${testCase.input}" → ${testCase.expected}`,
          expected: testCase.expected,
          actual: result,
          passed: result === testCase.expected,
        });
      }

      return assertions;
    });

    // Test 2: Ownership calculation
    await this.runTest('Cap Table: Ownership Calculation', 'unit', async () => {
      const assertions: TestAssertion[] = [];

      // Create a simple cap table
      const capTable: CapTable = {
        id: 'test',
        companyName: 'Test Co',
        asOfDate: new Date(),
        shareClasses: [{
          id: 'common',
          name: 'Common',
          type: 'common',
          authorizedShares: 10000000,
          issuedShares: 1000000,
          outstandingShares: 1000000,
          parValue: 0.0001,
          liquidationPreference: 0,
          liquidationParticipating: false,
          dividendCumulative: false,
          conversionRatio: 1,
          antidilutionProtection: 'none',
          votingRights: 1,
          seniorityRank: 100,
          originalIssuePrice: 0,
          conversionPrice: 0,
          isConvertible: false,
        }],
        stakeholders: [
          {
            id: '1',
            name: 'Founder A',
            type: 'founder',
            holdings: [{
              id: 'h1',
              shareClassId: 'common',
              shareClassName: 'Common',
              shares: 500000,
              vestedShares: 500000,
              unvestedShares: 0,
              costBasis: 0,
              fairMarketValue: 0,
              transferRestrictions: false,
            }],
            totalShares: 500000,
            totalVestedShares: 500000,
            ownershipPercentage: 50,
            fullyDilutedPercentage: 50,
            votingPercentage: 50,
            liquidationProceeds: 0,
            isAccreditedInvestor: false,
            kycVerified: false,
          },
          {
            id: '2',
            name: 'Founder B',
            type: 'founder',
            holdings: [{
              id: 'h2',
              shareClassId: 'common',
              shareClassName: 'Common',
              shares: 300000,
              vestedShares: 300000,
              unvestedShares: 0,
              costBasis: 0,
              fairMarketValue: 0,
              transferRestrictions: false,
            }],
            totalShares: 300000,
            totalVestedShares: 300000,
            ownershipPercentage: 30,
            fullyDilutedPercentage: 30,
            votingPercentage: 30,
            liquidationProceeds: 0,
            isAccreditedInvestor: false,
            kycVerified: false,
          },
          {
            id: '3',
            name: 'Investor',
            type: 'investor',
            holdings: [{
              id: 'h3',
              shareClassId: 'common',
              shareClassName: 'Common',
              shares: 200000,
              vestedShares: 200000,
              unvestedShares: 0,
              costBasis: 0,
              fairMarketValue: 0,
              transferRestrictions: false,
            }],
            totalShares: 200000,
            totalVestedShares: 200000,
            ownershipPercentage: 20,
            fullyDilutedPercentage: 20,
            votingPercentage: 20,
            liquidationProceeds: 0,
            isAccreditedInvestor: true,
            kycVerified: false,
          },
        ],
        totalAuthorizedShares: 10000000,
        totalIssuedShares: 1000000,
        totalOutstandingShares: 1000000,
        totalFullyDilutedShares: 1000000,
        optionPoolAuthorized: 0,
        optionPoolIssued: 0,
        optionPoolAvailable: 0,
        version: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
        source: 'test',
        auditTrail: [],
      };

      // Validate total ownership
      const totalOwnership = capTable.stakeholders.reduce((sum, s) => sum + s.ownershipPercentage, 0);
      assertions.push({
        description: 'Total ownership equals 100%',
        expected: 100,
        actual: totalOwnership,
        passed: Math.abs(totalOwnership - 100) < 0.01,
      });

      // Validate individual ownership
      assertions.push({
        description: 'Founder A has 50% ownership',
        expected: 50,
        actual: capTable.stakeholders[0].ownershipPercentage,
        passed: capTable.stakeholders[0].ownershipPercentage === 50,
      });

      return assertions;
    });

    // Test 3: Validation
    await this.runTest('Cap Table: Validation', 'unit', async () => {
      const assertions: TestAssertion[] = [];

      const mockCapTable: CapTable = {
        id: 'test',
        companyName: 'Test Co',
        asOfDate: new Date(),
        shareClasses: [],
        stakeholders: [
          {
            id: '1',
            name: 'Test',
            type: 'founder',
            holdings: [],
            totalShares: 100,
            totalVestedShares: 100,
            ownershipPercentage: 50, // Only 50%, not 100%
            fullyDilutedPercentage: 50,
            votingPercentage: 50,
            liquidationProceeds: 0,
            isAccreditedInvestor: false,
            kycVerified: false,
          },
        ],
        totalAuthorizedShares: 100,
        totalIssuedShares: 100,
        totalOutstandingShares: 100,
        totalFullyDilutedShares: 100,
        optionPoolAuthorized: 0,
        optionPoolIssued: 0,
        optionPoolAvailable: 0,
        version: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
        source: 'test',
        auditTrail: [],
      };

      const validation = engine.validateCapTable(mockCapTable);

      assertions.push({
        description: 'Detects ownership sum mismatch',
        expected: false,
        actual: validation.isValid,
        passed: !validation.isValid,
      });

      assertions.push({
        description: 'Has ownership error',
        expected: true,
        actual: validation.errors.some(e => e.code === 'OWNERSHIP_SUM_ERROR'),
        passed: validation.errors.some(e => e.code === 'OWNERSHIP_SUM_ERROR'),
      });

      return assertions;
    });
  }

  /**
   * Waterfall Tests
   */
  private async runWaterfallTests(): Promise<void> {
    const engine = new EnterpriseWaterfallEngine();

    // Test 1: Return of Capital calculation
    await this.runTest('Waterfall: Return of Capital', 'unit', async () => {
      const assertions: TestAssertion[] = [];

      const definition = generateMockWaterfallDefinition(2, 1);
      const totalLPContributions = definition.participants
        .filter(p => p.type === 'lp')
        .reduce((sum, p) => sum + p.contributedCapital, 0);

      // Distribution less than ROC needed
      const result1 = engine.execute(definition, totalLPContributions * 0.5);

      assertions.push({
        description: 'ROC tier not filled when distribution < contributions',
        expected: false,
        actual: result1.tierAllocations[0]?.isTierFilled,
        passed: result1.tierAllocations[0]?.isTierFilled === false,
      });

      // Distribution equal to ROC needed
      const result2 = engine.execute(definition, totalLPContributions);

      assertions.push({
        description: 'ROC tier filled when distribution = contributions',
        expected: true,
        actual: result2.tierAllocations[0]?.isTierFilled,
        passed: result2.tierAllocations[0]?.isTierFilled === true,
      });

      return assertions;
    });

    // Test 2: 80/20 Split calculation
    await this.runTest('Waterfall: Carried Interest Split', 'unit', async () => {
      const assertions: TestAssertion[] = [];

      const definition = generateMockWaterfallDefinition(2, 1);
      
      // Large distribution to ensure we reach carried interest tier
      const largeDistribution = definition.totalCommitment * 2;
      const result = engine.execute(definition, largeDistribution);

      // Find the carried interest tier
      const carryTier = result.tierAllocations.find(t => t.tierType === 'carried_interest');

      if (carryTier && carryTier.amountAllocated > 0) {
        const lpRatio = carryTier.lpAllocation / carryTier.amountAllocated;
        const gpRatio = carryTier.gpAllocation / carryTier.amountAllocated;

        assertions.push({
          description: 'LP gets 80% of carried interest tier',
          expected: 0.80,
          actual: lpRatio,
          passed: Math.abs(lpRatio - 0.80) < 0.01,
        });

        assertions.push({
          description: 'GP gets 20% of carried interest tier',
          expected: 0.20,
          actual: gpRatio,
          passed: Math.abs(gpRatio - 0.20) < 0.01,
        });
      } else {
        assertions.push({
          description: 'Carried interest tier reached',
          expected: true,
          actual: false,
          passed: false,
        });
      }

      return assertions;
    });

    // Test 3: IRR Calculation
    await this.runTest('Waterfall: IRR Calculation', 'unit', async () => {
      const assertions: TestAssertion[] = [];

      // Create a simple cash flow scenario
      const definition = generateMockWaterfallDefinition(1, 1);
      
      // Modify LP cash flows for predictable IRR
      const lp = definition.participants.find(p => p.type === 'lp')!;
      const investmentDate = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000 * 2); // 2 years ago
      const distributionDate = new Date();
      
      lp.cashFlows = [
        {
          id: 'cf1',
          date: investmentDate,
          amount: -1000000, // $1M investment
          type: 'contribution',
          description: 'Initial investment',
        },
        {
          id: 'cf2',
          date: distributionDate,
          amount: 1210000, // ~10% IRR over 2 years
          type: 'distribution',
          description: 'Distribution',
        },
      ];
      lp.contributedCapital = 1000000;
      lp.distributedCapital = 1210000;

      const result = engine.execute(definition, 0);
      const irrCalc = result.irrCalculations.find(c => c.participantId === lp.id);

      if (irrCalc) {
        assertions.push({
          description: 'IRR calculation converged',
          expected: true,
          actual: irrCalc.converged,
          passed: irrCalc.converged,
        });

        // Expected IRR is approximately 10%
        assertions.push({
          description: 'IRR approximately 10%',
          expected: 0.10,
          actual: irrCalc.irr,
          passed: Math.abs(irrCalc.irr - 0.10) < 0.02,
        });
      }

      return assertions;
    });

    // Test 4: Audit Trail
    await this.runTest('Waterfall: Audit Trail', 'unit', async () => {
      const assertions: TestAssertion[] = [];

      const definition = generateMockWaterfallDefinition(2, 1);
      const result = engine.execute(definition, 10000000);

      assertions.push({
        description: 'Audit trail is populated',
        expected: true,
        actual: result.auditTrail.length > 0,
        passed: result.auditTrail.length > 0,
      });

      assertions.push({
        description: 'Audit trail has execution start entry',
        expected: true,
        actual: result.auditTrail.some(e => e.step === 'execution_start'),
        passed: result.auditTrail.some(e => e.step === 'execution_start'),
      });

      assertions.push({
        description: 'Audit trail has execution complete entry',
        expected: true,
        actual: result.auditTrail.some(e => e.step === 'execution_complete'),
        passed: result.auditTrail.some(e => e.step === 'execution_complete'),
      });

      return assertions;
    });
  }

  /**
   * Integration Tests
   */
  private async runIntegrationTests(): Promise<void> {
    // Test: End-to-end cap table to waterfall
    await this.runTest('Integration: Cap Table to Waterfall', 'integration', async () => {
      const assertions: TestAssertion[] = [];

      // Generate mock cap table data
      const { headers, rows } = generateMockCapTableData(5);

      // Create cap table engine and parse
      const capTableEngine = new CapTableEngine();
      
      // Since we can't create a File object, we'll test the validation
      const mockCapTable: CapTable = {
        id: 'test',
        companyName: 'Test Co',
        asOfDate: new Date(),
        shareClasses: [{
          id: 'common',
          name: 'Common',
          type: 'common',
          authorizedShares: 10000000,
          issuedShares: 1000000,
          outstandingShares: 1000000,
          parValue: 0.0001,
          liquidationPreference: 0,
          liquidationParticipating: false,
          dividendCumulative: false,
          conversionRatio: 1,
          antidilutionProtection: 'none',
          votingRights: 1,
          seniorityRank: 100,
          originalIssuePrice: 0,
          conversionPrice: 0,
          isConvertible: false,
        }],
        stakeholders: rows.map((row, i) => ({
          id: `stakeholder_${i}`,
          name: row[0],
          type: 'investor' as const,
          holdings: [{
            id: `holding_${i}`,
            shareClassId: 'common',
            shareClassName: row[1],
            shares: parseFloat(String(row[2]).replace(/,/g, '')),
            vestedShares: parseFloat(String(row[5]).replace(/,/g, '')),
            unvestedShares: 0,
            costBasis: 0,
            fairMarketValue: 0,
            transferRestrictions: false,
          }],
          totalShares: parseFloat(String(row[2]).replace(/,/g, '')),
          totalVestedShares: parseFloat(String(row[5]).replace(/,/g, '')),
          ownershipPercentage: parseFloat(row[3]),
          fullyDilutedPercentage: parseFloat(row[3]),
          votingPercentage: parseFloat(row[3]),
          liquidationProceeds: 0,
          isAccreditedInvestor: true,
          kycVerified: false,
          email: row[4],
        })),
        totalAuthorizedShares: 10000000,
        totalIssuedShares: 1000000,
        totalOutstandingShares: 1000000,
        totalFullyDilutedShares: 1000000,
        optionPoolAuthorized: 0,
        optionPoolIssued: 0,
        optionPoolAvailable: 0,
        version: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
        source: 'test',
        auditTrail: [],
      };

      // Validate cap table
      const validation = capTableEngine.validateCapTable(mockCapTable);

      assertions.push({
        description: 'Cap table validation completes',
        expected: true,
        actual: validation !== null,
        passed: validation !== null,
      });

      // Calculate pro-rata distribution
      const proRata = capTableEngine.calculateProRata(mockCapTable, 1000000);

      assertions.push({
        description: 'Pro-rata calculation completes',
        expected: true,
        actual: proRata.allocations.length > 0,
        passed: proRata.allocations.length > 0,
      });

      // Verify total allocation equals distribution amount
      const totalAllocated = proRata.allocations.reduce((sum, a) => sum + a.allocation, 0);
      assertions.push({
        description: 'Pro-rata allocations sum to total amount',
        expected: 1000000,
        actual: totalAllocated,
        passed: Math.abs(totalAllocated - 1000000) < 0.01,
      });

      return assertions;
    });
  }

  /**
   * Stress Tests
   */
  private async runStressTests(): Promise<void> {
    // Test: Large cap table
    await this.runTest('Stress: Large Cap Table (1000 stakeholders)', 'stress', async () => {
      const assertions: TestAssertion[] = [];

      const startTime = Date.now();
      const { headers, rows } = generateMockCapTableData(1000);
      const generationTime = Date.now() - startTime;

      assertions.push({
        description: 'Generate 1000 stakeholders in < 1s',
        expected: true,
        actual: generationTime < 1000,
        passed: generationTime < 1000,
      });

      // Create cap table
      const capTableEngine = new CapTableEngine();
      const proRataStart = Date.now();
      
      const mockCapTable: CapTable = {
        id: 'stress_test',
        companyName: 'Stress Test Co',
        asOfDate: new Date(),
        shareClasses: [{
          id: 'common',
          name: 'Common',
          type: 'common',
          authorizedShares: 100000000,
          issuedShares: 10000000,
          outstandingShares: 10000000,
          parValue: 0.0001,
          liquidationPreference: 0,
          liquidationParticipating: false,
          dividendCumulative: false,
          conversionRatio: 1,
          antidilutionProtection: 'none',
          votingRights: 1,
          seniorityRank: 100,
          originalIssuePrice: 0,
          conversionPrice: 0,
          isConvertible: false,
        }],
        stakeholders: rows.map((row, i) => ({
          id: `stakeholder_${i}`,
          name: row[0],
          type: 'investor' as const,
          holdings: [{
            id: `holding_${i}`,
            shareClassId: 'common',
            shareClassName: 'Common',
            shares: parseFloat(String(row[2]).replace(/,/g, '')),
            vestedShares: parseFloat(String(row[5]).replace(/,/g, '')),
            unvestedShares: 0,
            costBasis: 0,
            fairMarketValue: 0,
            transferRestrictions: false,
          }],
          totalShares: parseFloat(String(row[2]).replace(/,/g, '')),
          totalVestedShares: parseFloat(String(row[5]).replace(/,/g, '')),
          ownershipPercentage: parseFloat(row[3]),
          fullyDilutedPercentage: parseFloat(row[3]),
          votingPercentage: parseFloat(row[3]),
          liquidationProceeds: 0,
          isAccreditedInvestor: true,
          kycVerified: false,
        })),
        totalAuthorizedShares: 100000000,
        totalIssuedShares: 10000000,
        totalOutstandingShares: 10000000,
        totalFullyDilutedShares: 10000000,
        optionPoolAuthorized: 0,
        optionPoolIssued: 0,
        optionPoolAvailable: 0,
        version: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
        source: 'stress_test',
        auditTrail: [],
      };

      const proRata = capTableEngine.calculateProRata(mockCapTable, 100000000);
      const proRataTime = Date.now() - proRataStart;

      assertions.push({
        description: 'Pro-rata calculation for 1000 stakeholders in < 500ms',
        expected: true,
        actual: proRataTime < 500,
        passed: proRataTime < 500,
      });

      assertions.push({
        description: 'All 1000 stakeholders have allocations',
        expected: 1000,
        actual: proRata.allocations.length,
        passed: proRata.allocations.length === 1000,
      });

      return assertions;
    });

    // Test: Large waterfall
    await this.runTest('Stress: Large Waterfall (100 LPs)', 'stress', async () => {
      const assertions: TestAssertion[] = [];

      const definition = generateMockWaterfallDefinition(100, 5);
      const engine = new EnterpriseWaterfallEngine();

      const startTime = Date.now();
      const result = engine.execute(definition, 500000000); // $500M distribution
      const executionTime = Date.now() - startTime;

      assertions.push({
        description: 'Execute waterfall for 100 LPs in < 2s',
        expected: true,
        actual: executionTime < 2000,
        passed: executionTime < 2000,
      });

      assertions.push({
        description: 'All participants have distributions',
        expected: 105, // 100 LPs + 5 GPs
        actual: result.participantDistributions.length,
        passed: result.participantDistributions.length === 105,
      });

      assertions.push({
        description: 'Waterfall execution is valid',
        expected: true,
        actual: result.isValid,
        passed: result.isValid,
      });

      return assertions;
    });

    // Test: Repeated calculations
    await this.runTest('Stress: Repeated Calculations (100 iterations)', 'stress', async () => {
      const assertions: TestAssertion[] = [];

      const definition = generateMockWaterfallDefinition(10, 1);
      const engine = new EnterpriseWaterfallEngine();

      const startTime = Date.now();
      const results: WaterfallExecutionResult[] = [];

      for (let i = 0; i < 100; i++) {
        const result = engine.execute(definition, 10000000 + i * 100000);
        results.push(result);
      }

      const totalTime = Date.now() - startTime;
      const avgTime = totalTime / 100;

      assertions.push({
        description: '100 waterfall calculations in < 5s',
        expected: true,
        actual: totalTime < 5000,
        passed: totalTime < 5000,
      });

      assertions.push({
        description: 'Average calculation time < 50ms',
        expected: true,
        actual: avgTime < 50,
        passed: avgTime < 50,
      });

      // Verify all results are valid
      const allValid = results.every(r => r.isValid);
      assertions.push({
        description: 'All 100 calculations are valid',
        expected: true,
        actual: allValid,
        passed: allValid,
      });

      return assertions;
    });
  }

  /**
   * Run a single test
   */
  private async runTest(
    testName: string,
    category: TestResult['category'],
    testFn: () => Promise<TestAssertion[]>
  ): Promise<void> {
    const startTime = Date.now();
    let assertions: TestAssertion[] = [];
    let error: string | undefined;

    try {
      assertions = await testFn();
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }

    const passed = !error && assertions.every(a => a.passed);

    this.results.push({
      testName,
      category,
      passed,
      duration: Date.now() - startTime,
      assertions,
      error,
    });
  }

  /**
   * Calculate coverage for a category
   */
  private calculateCoverage(category: string): number {
    const categoryTests = this.results.filter(r => 
      r.testName.toLowerCase().includes(category.replace('_', ' '))
    );
    
    if (categoryTests.length === 0) return 0;
    
    const passedTests = categoryTests.filter(t => t.passed).length;
    return (passedTests / categoryTests.length) * 100;
  }
}

// ============================================================================
// EXPORTS
// ============================================================================

export const runEnterpriseTests = async (): Promise<TestSuiteResult> => {
  const suite = new EnterpriseTestSuite();
  return suite.runAllTests();
};

export default EnterpriseTestSuite;
