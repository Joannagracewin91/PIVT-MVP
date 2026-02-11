/**
 * Realistic PE Firm Mock Data
 * Complete data for a mock TechCorp acquisition deal
 */

export interface MockStakeholder {
  name: string;
  entity_name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  country: string;
  tax_id: string;
  entity_type: string;
  kyc_status: string;
  accreditation_status: string;
  beneficial_owner: string;
  bank_name: string;
  account_number: string;
  account_type: string;
  routing_number: string;
}

export interface MockCapTable {
  shareholder: string;
  class: string;
  shares: number;
  share_price: number;
  value: number;
  ownership_percentage: number;
  vesting_schedule: string;
  vesting_status: string;
}

export interface MockWaterfall {
  priority: number;
  tranche: string;
  class: string;
  amount: number;
  percentage: number;
  recipient: string;
  distribution_type: string;
  subordination: string;
  timing: string;
}

export interface MockPayment {
  recipient: string;
  entity_name: string;
  bank_name: string;
  account_number: string;
  routing_number: string;
  amount: number;
  payment_type: string;
  payment_date: string;
  status: string;
  reference: string;
}

export interface MockFinancials {
  period: string;
  revenue: number;
  gross_profit: number;
  gross_margin: number;
  ebitda: number;
  ebitda_margin: number;
  operating_income: number;
  operating_margin: number;
  net_income: number;
  net_margin: number;
  total_assets: number;
  total_liabilities: number;
  stockholders_equity: number;
}

// ============================================================================
// TECHCORP ACQUISITION DEAL - REALISTIC PE EXAMPLE
// ============================================================================

export const MOCK_DEAL = {
  dealId: 'deal-techcorp-2024',
  name: 'TechCorp Acquisition',
  codeName: 'Project Phoenix',
  type: 'ma',
  buyer: 'Horizon Capital Partners',
  seller: 'TechCorp Inc.',
  consideration: 450_000_000,
  closingDate: '2024-03-15',
  status: 'diligence',
  description:
    'Acquisition of TechCorp Inc., a leading SaaS provider, by Horizon Capital Partners. Strategic deal to expand platform offerings and accelerate growth.',

  // LBO structure details
  equity_investment: 180_000_000,
  debt_financing: 270_000_000,
  equity_percentage: 40,
  debt_percentage: 60,

  // Key metrics
  entry_multiple: 8.5,
  target_exit_multiple: 12.0,
  projected_irr: 28.5,
  projected_moic: 3.2,
};

export const MOCK_STAKEHOLDERS: MockStakeholder[] = [
  {
    name: 'Horizon Capital Partners',
    entity_name: 'Horizon Capital Fund V, L.P.',
    email: 'deals@horizoncap.com',
    phone: '(212) 555-0100',
    address: '1250 Park Avenue',
    city: 'New York',
    state: 'NY',
    zip: '10128',
    country: 'United States',
    tax_id: '98-7654321',
    entity_type: 'Limited Partnership',
    kyc_status: 'Verified',
    accreditation_status: 'Accredited Investor',
    beneficial_owner: 'Michael Chen, Managing Partner',
    bank_name: 'JPMorgan Chase',
    account_number: '9876543210',
    account_type: 'Money Market',
    routing_number: '021000021',
  },
  {
    name: 'TechCorp Inc.',
    entity_name: 'TechCorp Inc.',
    email: 'ir@techcorp.com',
    phone: '(650) 555-0200',
    address: '500 Market Street',
    city: 'San Francisco',
    state: 'CA',
    zip: '94103',
    country: 'United States',
    tax_id: '12-3456789',
    entity_type: 'Corporation',
    kyc_status: 'Verified',
    accreditation_status: 'Public Company',
    beneficial_owner: 'David Mueller, CEO',
    bank_name: 'Silicon Valley Bank',
    account_number: '1234567890',
    account_type: 'Operating Account',
    routing_number: '121000248',
  },
  {
    name: 'Management Continuation Vehicle',
    entity_name: 'TechCorp Management Partners LLC',
    email: 'management@techcorp.com',
    phone: '(650) 555-0300',
    address: '500 Market Street',
    city: 'San Francisco',
    state: 'CA',
    zip: '94103',
    country: 'United States',
    tax_id: '45-6789012',
    entity_type: 'Limited Liability Company',
    kyc_status: 'In Progress',
    accreditation_status: 'Accredited',
    beneficial_owner: 'David Mueller, CEO & Co-Founder',
    bank_name: 'Silicon Valley Bank',
    account_number: '9876543201',
    account_type: 'Operating Account',
    routing_number: '121000248',
  },
  {
    name: 'Employee Stock Ownership Plan',
    entity_name: 'TechCorp Employee ESOP Trust',
    email: 'esop@techcorp.com',
    phone: '(650) 555-0400',
    address: '500 Market Street',
    city: 'San Francisco',
    state: 'CA',
    zip: '94103',
    country: 'United States',
    tax_id: '78-9012345',
    entity_type: 'Trust',
    kyc_status: 'Verified',
    accreditation_status: 'Qualified Plan',
    beneficial_owner: 'ESOP Trustee',
    bank_name: 'Silicon Valley Bank',
    account_number: '5555666677',
    account_type: 'Trust Account',
    routing_number: '121000248',
  },
  {
    name: 'Series C Preferred Shareholders',
    entity_name: 'Venture Capital Holdings LLC',
    email: 'vcgroup@venture.com',
    phone: '(650) 555-0500',
    address: '555 California Street',
    city: 'San Francisco',
    state: 'CA',
    zip: '94111',
    country: 'United States',
    tax_id: '34-5678901',
    entity_type: 'Limited Liability Company',
    kyc_status: 'Verified',
    accreditation_status: 'Accredited',
    beneficial_owner: 'VC Fund Managing Partner',
    bank_name: 'Goldman Sachs',
    account_number: '2468101214',
    account_type: 'Investment Account',
    routing_number: '026002013',
  },
];

export const MOCK_CAP_TABLE: MockCapTable[] = [
  {
    shareholder: 'Horizon Capital Fund V, L.P.',
    class: 'Common',
    shares: 9_000_000,
    share_price: 50,
    value: 450_000_000,
    ownership_percentage: 40.0,
    vesting_schedule: 'Fully Vested',
    vesting_status: 'Vested',
  },
  {
    shareholder: 'Management Continuation Vehicle',
    class: 'Common',
    shares: 3_600_000,
    share_price: 50,
    value: 180_000_000,
    ownership_percentage: 16.0,
    vesting_schedule: '4-Year / 1-Year Cliff',
    vesting_status: 'In Progress',
  },
  {
    shareholder: 'TechCorp Employee ESOP Trust',
    class: 'Common',
    shares: 2_700_000,
    share_price: 50,
    value: 135_000_000,
    ownership_percentage: 12.0,
    vesting_schedule: '3-Year Vesting',
    vesting_status: 'In Progress',
  },
  {
    shareholder: 'Series C Preferred Shareholders',
    class: 'Preferred C',
    shares: 2_700_000,
    share_price: 50,
    value: 135_000_000,
    ownership_percentage: 12.0,
    vesting_schedule: 'Fully Vested',
    vesting_status: 'Vested',
  },
  {
    shareholder: 'Existing Shareholders & Employee Options',
    class: 'Common',
    shares: 2_250_000,
    share_price: 50,
    value: 112_500_000,
    ownership_percentage: 10.0,
    vesting_schedule: 'Fully Vested',
    vesting_status: 'Vested',
  },
];

export const MOCK_WATERFALL: MockWaterfall[] = [
  {
    priority: 1,
    tranche: 'Debt Payoff & Fees',
    class: 'Senior Debt',
    amount: 270_000_000,
    percentage: 60.0,
    recipient: 'Leveraged Loan Syndicate',
    distribution_type: 'Debt Repayment',
    subordination: 'Senior Secured',
    timing: 'At Closing',
  },
  {
    priority: 2,
    tranche: 'Preferred Return',
    class: 'Preferred Return',
    amount: 18_000_000,
    percentage: 4.0,
    recipient: 'Horizon Capital Fund V, L.P.',
    distribution_type: 'Preferred Return (8%)',
    subordination: 'Subordinated to Debt',
    timing: 'Annually',
  },
  {
    priority: 3,
    tranche: 'Management Carry',
    class: 'Management Incentive',
    amount: 22_500_000,
    percentage: 5.0,
    recipient: 'Management Continuation Vehicle',
    distribution_type: 'Founder / Management Carry',
    subordination: 'Subordinated to Preferred',
    timing: 'Post-Preferred',
  },
  {
    priority: 4,
    tranche: 'Employee Incentive Pool',
    class: 'Employee Incentive',
    amount: 13_500_000,
    percentage: 3.0,
    recipient: 'TechCorp Employee ESOP Trust',
    distribution_type: 'Employee Incentive Pool',
    subordination: 'Subordinated to Carry',
    timing: 'Post-Management',
  },
  {
    priority: 5,
    tranche: 'Horizon Return of Capital',
    class: 'Common Equity',
    amount: 90_000_000,
    percentage: 20.0,
    recipient: 'Horizon Capital Fund V, L.P.',
    distribution_type: 'Return of Capital',
    subordination: 'Common Equity',
    timing: 'Post-Incentive',
  },
  {
    priority: 6,
    tranche: 'Remaining Proceeds',
    class: 'Common Equity',
    amount: 36_000_000,
    percentage: 8.0,
    recipient: 'All Common Shareholders Pro-Rata',
    distribution_type: 'Residual Distribution',
    subordination: 'Common Equity',
    timing: 'Final',
  },
];

export const MOCK_PAYMENTS: MockPayment[] = [
  {
    recipient: 'Horizon Capital Fund V, L.P.',
    entity_name: 'Horizon Capital Partners',
    bank_name: 'JPMorgan Chase',
    account_number: '9876543210',
    routing_number: '021000021',
    amount: 180_000_000,
    payment_type: 'Equity Investment',
    payment_date: '2024-03-15',
    status: 'Completed',
    reference: 'TechCorp Acq - Equity Funding',
  },
  {
    recipient: 'Leveraged Loan Syndicate',
    entity_name: 'JPMorgan Chase Bank',
    bank_name: 'JPMorgan Chase',
    account_number: '0000000001',
    routing_number: '021000021',
    amount: 270_000_000,
    payment_type: 'Debt Financing',
    payment_date: '2024-03-15',
    status: 'Completed',
    reference: 'TechCorp Acq - Debt Funding',
  },
  {
    recipient: 'TechCorp Inc. (Seller)',
    entity_name: 'TechCorp Inc.',
    bank_name: 'Silicon Valley Bank',
    account_number: '1234567890',
    routing_number: '121000248',
    amount: 450_000_000,
    payment_type: 'Purchase Price',
    payment_date: '2024-03-15',
    status: 'Completed',
    reference: 'TechCorp Acq - Purchase Price',
  },
  {
    recipient: 'Goldman Sachs (Advisor)',
    entity_name: 'Goldman Sachs',
    bank_name: 'Goldman Sachs',
    account_number: '8888888888',
    routing_number: '026002013',
    amount: 4_500_000,
    payment_type: 'Advisory Fee',
    payment_date: '2024-03-15',
    status: 'Scheduled',
    reference: 'TechCorp Acq - Advisor Fee (1%)',
  },
  {
    recipient: 'Debevoise & Plimpton (Legal)',
    entity_name: 'Debevoise & Plimpton LLP',
    bank_name: 'Citibank',
    account_number: '7777777777',
    routing_number: '021000089',
    amount: 2_250_000,
    payment_type: 'Legal Fees',
    payment_date: '2024-03-20',
    status: 'Scheduled',
    reference: 'TechCorp Acq - Legal Fees',
  },
];

export const MOCK_FINANCIALS: MockFinancials[] = [
  {
    period: '2023 Q4 (LTM)',
    revenue: 125_000_000,
    gross_profit: 100_000_000,
    gross_margin: 0.8,
    ebitda: 37_500_000,
    ebitda_margin: 0.3,
    operating_income: 25_000_000,
    operating_margin: 0.2,
    net_income: 18_750_000,
    net_margin: 0.15,
    total_assets: 275_000_000,
    total_liabilities: 45_000_000,
    stockholders_equity: 230_000_000,
  },
  {
    period: '2024 Q1 (Projection)',
    revenue: 32_000_000,
    gross_profit: 25_600_000,
    gross_margin: 0.8,
    ebitda: 9_600_000,
    ebitda_margin: 0.3,
    operating_income: 6_400_000,
    operating_margin: 0.2,
    net_income: 4_800_000,
    net_margin: 0.15,
    total_assets: 285_000_000,
    total_liabilities: 305_000_000,
    stockholders_equity: 230_000_000,
  },
  {
    period: '2024 Q2 (Projection)',
    revenue: 33_500_000,
    gross_profit: 26_800_000,
    gross_margin: 0.8,
    ebitda: 10_050_000,
    ebitda_margin: 0.3,
    operating_income: 6_700_000,
    operating_margin: 0.2,
    net_income: 5_025_000,
    net_margin: 0.15,
    total_assets: 290_000_000,
    total_liabilities: 300_000_000,
    stockholders_equity: 235_000_000,
  },
];

// ============================================================================
// CONVERT TO CSV/EXCEL FORMAT FOR TESTING
// ============================================================================

export function generateStakeholderCSV(): string {
  const headers = [
    'name',
    'legal_name',
    'email',
    'phone',
    'address',
    'city',
    'state',
    'zip',
    'country',
    'tax_id',
    'entity_type',
    'kyc_status',
    'accreditation_status',
    'beneficial_owner',
    'bank_name',
    'account_number',
    'account_type',
    'routing_number',
  ];

  const rows = MOCK_STAKEHOLDERS.map(s => [
    s.name,
    s.entity_name,
    s.email,
    s.phone,
    s.address,
    s.city,
    s.state,
    s.zip,
    s.country,
    s.tax_id,
    s.entity_type,
    s.kyc_status,
    s.accreditation_status,
    s.beneficial_owner,
    s.bank_name,
    s.account_number,
    s.account_type,
    s.routing_number,
  ]);

  return [headers, ...rows].map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');
}

export function generateCapTableCSV(): string {
  const headers = [
    'shareholder',
    'class',
    'shares',
    'share_price',
    'value',
    'ownership_percentage',
    'vesting_schedule',
    'vesting_status',
  ];

  const rows = MOCK_CAP_TABLE.map(c => [
    c.shareholder,
    c.class,
    c.shares,
    c.share_price,
    c.value,
    c.ownership_percentage,
    c.vesting_schedule,
    c.vesting_status,
  ]);

  return [headers, ...rows].map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');
}

export function generateWaterfallCSV(): string {
  const headers = [
    'priority',
    'tranche',
    'class',
    'amount',
    'percentage',
    'recipient',
    'distribution_type',
    'subordination',
    'timing',
  ];

  const rows = MOCK_WATERFALL.map(w => [
    w.priority,
    w.tranche,
    w.class,
    w.amount,
    w.percentage,
    w.recipient,
    w.distribution_type,
    w.subordination,
    w.timing,
  ]);

  return [headers, ...rows].map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');
}

export function generatePaymentsCSV(): string {
  const headers = [
    'recipient',
    'entity_name',
    'bank_name',
    'account_number',
    'routing_number',
    'amount',
    'payment_type',
    'payment_date',
    'status',
    'reference',
  ];

  const rows = MOCK_PAYMENTS.map(p => [
    p.recipient,
    p.entity_name,
    p.bank_name,
    p.account_number,
    p.routing_number,
    p.amount,
    p.payment_type,
    p.payment_date,
    p.status,
    p.reference,
  ]);

  return [headers, ...rows].map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');
}

export function generateFinancialsCSV(): string {
  const headers = [
    'period',
    'revenue',
    'gross_profit',
    'gross_margin',
    'ebitda',
    'ebitda_margin',
    'operating_income',
    'operating_margin',
    'net_income',
    'net_margin',
    'total_assets',
    'total_liabilities',
    'stockholders_equity',
  ];

  const rows = MOCK_FINANCIALS.map(f => [
    f.period,
    f.revenue,
    f.gross_profit,
    f.gross_margin,
    f.ebitda,
    f.ebitda_margin,
    f.operating_income,
    f.operating_margin,
    f.net_income,
    f.net_margin,
    f.total_assets,
    f.total_liabilities,
    f.stockholders_equity,
  ]);

  return [headers, ...rows].map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');
}

export function generateAllMockFiles() {
  return {
    stakeholders: {
      name: 'techcorp-stakeholders.csv',
      content: generateStakeholderCSV(),
      type: 'text/csv',
    },
    capTable: {
      name: 'techcorp-cap-table.csv',
      content: generateCapTableCSV(),
      type: 'text/csv',
    },
    waterfall: {
      name: 'techcorp-waterfall.csv',
      content: generateWaterfallCSV(),
      type: 'text/csv',
    },
    payments: {
      name: 'techcorp-payments.csv',
      content: generatePaymentsCSV(),
      type: 'text/csv',
    },
    financials: {
      name: 'techcorp-financials.csv',
      content: generateFinancialsCSV(),
      type: 'text/csv',
    },
  };
}

export default {
  MOCK_DEAL,
  MOCK_STAKEHOLDERS,
  MOCK_CAP_TABLE,
  MOCK_WATERFALL,
  MOCK_PAYMENTS,
  MOCK_FINANCIALS,
  generateStakeholderCSV,
  generateCapTableCSV,
  generateWaterfallCSV,
  generatePaymentsCSV,
  generateFinancialsCSV,
  generateAllMockFiles,
};
