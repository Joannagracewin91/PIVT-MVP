/**
 * PE Analytics Dashboard
 * Shows investment metrics, returns analysis, and deal performance
 */

import React, { useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import { TrendingUp, Target, DollarSign, Percent } from 'lucide-react';
import { MOCK_DEAL, MOCK_WATERFALL, MOCK_CAP_TABLE, MOCK_FINANCIALS } from '@/data/mockPEDealData';

export function PEAnalyticsDashboard() {
  // Calculate deal metrics
  const metrics = useMemo(() => {
    const totalConsideration = MOCK_DEAL.consideration;
    const entryMultiple = MOCK_DEAL.entry_multiple;
    const exitMultiple = MOCK_DEAL.target_exit_multiple;
    const equityInvestment = MOCK_DEAL.equity_investment;
    const debtFinancing = MOCK_DEAL.debt_financing;

    // LTM EBITDA
    const ltmEbitda = MOCK_FINANCIALS[0].ebitda;

    // Calculate returns
    const entryEV = totalConsideration;
    const entryEbitdaMultiple = entryEV / ltmEbitda;

    // Assume 5-year exit
    const projectedEbitda = ltmEbitda * 1.25; // 5% annual growth
    const exitEV = projectedEbitda * exitMultiple;

    // Cash generation
    const totalCashGenerated = projectedEbitda * 5; // 5 years

    // Debt paydown
    const debtPaydown = debtFinancing * 0.4; // Assume 40% paydown

    // Exit calculation
    const exitProceeds = exitEV;
    const equityValue = exitProceeds - (debtFinancing - debtPaydown);
    const totalReturn = equityValue;
    const moic = totalReturn / equityInvestment;

    // Waterfall analysis
    const totalWaterfallAmount = MOCK_WATERFALL.reduce((sum, w) => sum + w.amount, 0);

    return {
      entryEV,
      entryMultiple: entryEbitdaMultiple.toFixed(1),
      ltmEbitda,
      projectedEbitda,
      exitEV: exitEV.toFixed(0),
      exitMultiple,
      equityInvestment,
      debtFinancing,
      debtPaydown,
      totalCashGenerated: totalCashGenerated.toFixed(0),
      totalReturn: totalReturn.toFixed(0),
      moic: moic.toFixed(2),
      irr: MOCK_DEAL.projected_irr,
      totalWaterfallAmount
    };
  }, []);

  // Cap table data for pie chart
  const capTableData = MOCK_CAP_TABLE.map(c => ({
    name: c.shareholder.split(' ').slice(0, 2).join(' '),
    value: c.ownership_percentage,
    amount: c.value
  }));

  // Waterfall data for waterfall chart
  const waterfallData = MOCK_WATERFALL.map(w => ({
    name: w.tranche,
    amount: w.amount,
    percentage: w.percentage
  })).sort((a, b) => a.percentage - b.percentage);

  // Returns projection chart
  const returnsData = [
    { year: 'Entry', equity: MOCK_DEAL.equity_investment / 1_000_000, debt: MOCK_DEAL.debt_financing / 1_000_000 },
    { year: 'Yr1', equity: MOCK_DEAL.equity_investment / 1_000_000, debt: (MOCK_DEAL.debt_financing * 0.95) / 1_000_000 },
    { year: 'Yr2', equity: MOCK_DEAL.equity_investment / 1_000_000, debt: (MOCK_DEAL.debt_financing * 0.9) / 1_000_000 },
    { year: 'Yr3', equity: MOCK_DEAL.equity_investment / 1_000_000, debt: (MOCK_DEAL.debt_financing * 0.8) / 1_000_000 },
    { year: 'Yr4', equity: MOCK_DEAL.equity_investment / 1_000_000, debt: (MOCK_DEAL.debt_financing * 0.6) / 1_000_000 },
    { year: 'Exit', equity: (parseFloat(metrics.totalReturn) / 1_000_000), debt: ((MOCK_DEAL.debt_financing - parseFloat(metrics.debtPaydown)) / 1_000_000) }
  ];

  // Revenue projection
  const revenueData = [
    { year: 'LTM', revenue: MOCK_FINANCIALS[0].revenue / 1_000_000 },
    { year: 'Q1', revenue: MOCK_FINANCIALS[1].revenue / 1_000_000 },
    { year: 'Q2', revenue: MOCK_FINANCIALS[2].revenue / 1_000_000 }
  ];

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

  return (
    <div className="w-full space-y-6">
      {/* Key Investment Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          icon={<Target className="w-5 h-5" />}
          label="Entry Multiple"
          value={`${metrics.entryMultiple}x`}
          subtext="Entry EBITDA Multiple"
          trend="neutral"
        />
        <MetricCard
          icon={<TrendingUp className="w-5 h-5" />}
          label="Target Exit Multiple"
          value={`${metrics.exitMultiple}x`}
          subtext="LBO to PubCo equivalent"
          trend="up"
        />
        <MetricCard
          icon={<DollarSign className="w-5 h-5" />}
          label="Projected MOIC"
          value={`${metrics.moic}x`}
          subtext="Multiple on Invested Capital"
          trend="up"
          highlight
        />
        <MetricCard
          icon={<Percent className="w-5 h-5" />}
          label="Projected IRR"
          value={`${metrics.irr}%`}
          subtext="Internal Rate of Return"
          trend="up"
          highlight
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Transaction Structure */}
        <Card>
          <CardHeader>
            <CardTitle>Transaction Structure</CardTitle>
            <CardDescription>Entry funding composition</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={[
                    { name: 'Equity', value: MOCK_DEAL.equity_percentage },
                    { name: 'Debt', value: MOCK_DEAL.debt_percentage }
                  ]}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${value}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  <Cell fill="#3b82f6" />
                  <Cell fill="#ef4444" />
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span>Equity Investment:</span>
                <span className="font-semibold">${(MOCK_DEAL.equity_investment / 1_000_000).toFixed(1)}M</span>
              </div>
              <div className="flex justify-between">
                <span>Debt Financing:</span>
                <span className="font-semibold">${(MOCK_DEAL.debt_financing / 1_000_000).toFixed(1)}M</span>
              </div>
              <div className="flex justify-between border-t pt-2">
                <span>Total Consideration:</span>
                <span className="font-semibold">${(MOCK_DEAL.consideration / 1_000_000).toFixed(1)}M</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Capitalization Table */}
        <Card>
          <CardHeader>
            <CardTitle>Capitalization Table</CardTitle>
            <CardDescription>Post-acquisition ownership</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={capTableData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ value }) => `${value.toFixed(1)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {capTableData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => `${value.toFixed(1)}%`} />
              </PieChart>
            </ResponsiveContainer>
            <div className="mt-4 space-y-1 text-xs">
              {capTableData.map((item, i) => (
                <div key={i} className="flex justify-between">
                  <span className="flex items-center gap-2">
                    <div
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: COLORS[i % COLORS.length] }}
                    />
                    {item.name}
                  </span>
                  <span className="font-semibold">{item.value.toFixed(1)}%</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Waterfall Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Distribution Waterfall</CardTitle>
            <CardDescription>Exit proceeds allocation by priority</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={waterfallData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis dataKey="name" type="category" width={150} />
                <Tooltip formatter={(value) => `$${(value / 1_000_000).toFixed(1)}M`} />
                <Bar dataKey="amount" fill="#3b82f6" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Returns Projection */}
        <Card>
          <CardHeader>
            <CardTitle>Capital Structure Evolution</CardTitle>
            <CardDescription>Equity and debt over time</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={returnsData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="year" />
                <YAxis label={{ value: '$ Millions', angle: -90, position: 'insideLeft' }} />
                <Tooltip formatter={(value) => `$${value.toFixed(1)}M`} />
                <Legend />
                <Bar dataKey="equity" stackId="a" fill="#10b981" name="Equity Value" />
                <Bar dataKey="debt" stackId="a" fill="#ef4444" name="Debt Outstanding" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Financial Metrics */}
      <Card>
        <CardHeader>
          <CardTitle>Financial Metrics Summary</CardTitle>
          <CardDescription>LTM and projected performance</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <MetricDetail
              label="LTM Revenue"
              value={`$${(metrics.ltmEbitda / 0.3).toFixed(0)}M`}
              detail="Based on 30% EBITDA margin"
            />
            <MetricDetail
              label="LTM EBITDA"
              value={`$${(metrics.ltmEbitda / 1_000_000).toFixed(1)}M`}
              detail="30% margin"
            />
            <MetricDetail
              label="Entry EV/EBITDA"
              value={`${metrics.entryMultiple}x`}
              detail="$450M consideration"
            />
            <MetricDetail
              label="Total Cash Gen. (5yr)"
              value={`$${(parseFloat(metrics.totalCashGenerated) / 1_000_000).toFixed(1)}M`}
              detail="EBITDA projection"
            />
            <MetricDetail
              label="Debt Paydown"
              value={`$${(metrics.debtPaydown / 1_000_000).toFixed(1)}M`}
              detail="40% of debt"
            />
            <MetricDetail
              label="Exit EV"
              value={`$${(parseFloat(metrics.exitEV) / 1_000_000).toFixed(1)}M`}
              detail={`${metrics.exitMultiple}x EBITDA`}
            />
            <MetricDetail
              label="Equity Value at Exit"
              value={`$${(parseFloat(metrics.totalReturn) / 1_000_000).toFixed(1)}M`}
              detail="After debt payoff"
            />
            <MetricDetail
              label="Total Return"
              value={`${metrics.moic}x`}
              detail={`${metrics.irr}% IRR`}
              highlight
            />
          </div>
        </CardContent>
      </Card>

      {/* Key Assumptions */}
      <Card className="bg-blue-50 border-blue-200">
        <CardHeader>
          <CardTitle className="text-base">Key Investment Assumptions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div>
              <p className="text-gray-600">Revenue Growth</p>
              <p className="font-semibold text-lg">5% annually</p>
            </div>
            <div>
              <p className="text-gray-600">EBITDA Margin</p>
              <p className="font-semibold text-lg">30% (constant)</p>
            </div>
            <div>
              <p className="text-gray-600">Debt Paydown</p>
              <p className="font-semibold text-lg">40% of FCF</p>
            </div>
            <div>
              <p className="text-gray-600">Exit Multiple</p>
              <p className="font-semibold text-lg">{MOCK_DEAL.target_exit_multiple}x EBITDA</p>
            </div>
            <div>
              <p className="text-gray-600">Hold Period</p>
              <p className="font-semibold text-lg">5 years</p>
            </div>
            <div>
              <p className="text-gray-600">Tax Rate</p>
              <p className="font-semibold text-lg">21%</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

/**
 * Metric Card Component
 */
function MetricCard({
  icon,
  label,
  value,
  subtext,
  trend,
  highlight
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  subtext: string;
  trend?: 'up' | 'down' | 'neutral';
  highlight?: boolean;
}) {
  const bgColor = highlight ? 'bg-gradient-to-br from-green-50 to-emerald-50' : 'bg-white';
  const borderColor = highlight ? 'border-green-200' : 'border-gray-200';

  return (
    <Card className={`${bgColor} border-2 ${borderColor}`}>
      <CardContent className="pt-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-gray-600">{label}</p>
            <p className={`text-3xl font-bold mt-2 ${highlight ? 'text-green-600' : 'text-gray-900'}`}>
              {value}
            </p>
            <p className="text-xs text-gray-600 mt-2">{subtext}</p>
          </div>
          <div className={`text-gray-400 ${highlight ? 'text-green-400' : ''}`}>{icon}</div>
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * Metric Detail Component
 */
function MetricDetail({
  label,
  value,
  detail,
  highlight
}: {
  label: string;
  value: string;
  detail: string;
  highlight?: boolean;
}) {
  return (
    <div className={`p-3 rounded-lg border ${highlight ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-gray-200'}`}>
      <p className="text-xs text-gray-600">{label}</p>
      <p className={`text-lg font-bold mt-1 ${highlight ? 'text-green-600' : 'text-gray-900'}`}>
        {value}
      </p>
      <p className="text-xs text-gray-500 mt-1">{detail}</p>
    </div>
  );
}

export default PEAnalyticsDashboard;
