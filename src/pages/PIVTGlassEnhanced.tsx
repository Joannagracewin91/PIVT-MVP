/**
 * Enhanced Glass Page - Deal Management Dashboard
 * Multiple tabs showing different aspects of deal with full utility
 */

import React, { useState, useMemo, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  AreaChart,
  Area
} from 'recharts';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  DollarSign,
  FileText,
  TrendingUp,
  Users,
  Zap,
  AlertTriangle,
  Calendar,
  Activity,
  Shield,
  ArrowRight,
  Download,
  RefreshCw
} from 'lucide-react';

// Demo data structures
interface DealOverview {
  id: string;
  name: string;
  status: 'drafting' | 'diligence' | 'closing' | 'completed';
  buyer: string;
  seller: string;
  consideration: number;
  closingDate?: string;
  readyPercentage: number;
  stakeholderCount: number;
  documentCount: number;
  description?: string;
}

interface PaymentStatus {
  tier: number;
  name: string;
  amount: number;
  recipients: number;
  status: 'pending' | 'ready' | 'disbursing' | 'completed';
  completionPercentage: number;
  disbursedAmount: number;
}

interface ComplianceItem {
  id: string;
  type: 'kyc' | 'aml' | 'sanctions' | 'document';
  status: 'verified' | 'pending' | 'failed';
  description: string;
  dueDate?: string;
  owner?: string;
}

interface Activity {
  id: string;
  type: 'deal_created' | 'document_uploaded' | 'approval_granted' | 'payment_processed' | 'status_changed';
  timestamp: Date;
  actor: string;
  description: string;
  details?: Record<string, any>;
}

interface Risk {
  id: string;
  title: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  category: string;
  description: string;
  status: 'open' | 'mitigating' | 'resolved';
  owner?: string;
}

// Demo data
const DEMO_DEAL: DealOverview = {
  id: 'deal-001',
  name: 'TechCorp Acquisition',
  status: 'diligence',
  buyer: 'Horizon Capital',
  seller: 'TechCorp Inc',
  consideration: 450_000_000,
  closingDate: '2024-03-15',
  readyPercentage: 78,
  stakeholderCount: 12,
  documentCount: 45,
  description: 'Strategic acquisition of SaaS platform targeting 28.5% IRR'
};

const DEMO_PAYMENTS: PaymentStatus[] = [
  { tier: 1, name: 'Debt Payoff', amount: 270_000_000, recipients: 3, status: 'ready', completionPercentage: 0, disbursedAmount: 0 },
  { tier: 2, name: 'Preferred Return', amount: 18_000_000, recipients: 1, status: 'pending', completionPercentage: 0, disbursedAmount: 0 },
  { tier: 3, name: 'Management Carry', amount: 22_500_000, recipients: 1, status: 'pending', completionPercentage: 0, disbursedAmount: 0 },
  { tier: 4, name: 'Employee Pool', amount: 13_500_000, recipients: 250, status: 'pending', completionPercentage: 0, disbursedAmount: 0 }
];

const DEMO_COMPLIANCE: ComplianceItem[] = [
  { id: '1', type: 'kyc', status: 'verified', description: 'Horizon Capital Partners KYC', owner: 'Compliance' },
  { id: '2', type: 'kyc', status: 'pending', description: 'TechCorp Management KYC', dueDate: '2024-02-28', owner: 'Compliance' },
  { id: '3', type: 'aml', status: 'verified', description: 'AML Screening Complete', owner: 'Compliance' },
  { id: '4', type: 'sanctions', status: 'verified', description: 'OFAC Sanctions Check', owner: 'Legal' },
  { id: '5', type: 'document', status: 'pending', description: 'Purchase Agreement Executed', dueDate: '2024-03-01', owner: 'Legal' }
];

const DEMO_ACTIVITIES: Activity[] = [
  {
    id: '1',
    type: 'deal_created',
    timestamp: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
    actor: 'John Smith',
    description: 'Created TechCorp Acquisition deal'
  },
  {
    id: '2',
    type: 'document_uploaded',
    timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
    actor: 'Sarah Chen',
    description: 'Uploaded 15 due diligence documents'
  },
  {
    id: '3',
    type: 'approval_granted',
    timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    actor: 'Michael Lee',
    description: 'Investment committee approved deal'
  },
  {
    id: '4',
    type: 'status_changed',
    timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
    actor: 'Jennifer Davis',
    description: 'Transitioned to diligence phase'
  }
];

const DEMO_RISKS: Risk[] = [
  {
    id: '1',
    title: 'Regulatory Approval Pending',
    severity: 'medium',
    category: 'Regulatory',
    description: 'Waiting for FCC approval on spectrum transfer',
    status: 'open',
    owner: 'Legal Team'
  },
  {
    id: '2',
    title: 'Key Employee Retention',
    severity: 'high',
    category: 'Operational',
    description: '3 key employees have not signed retention agreements',
    status: 'mitigating',
    owner: 'HR Team'
  },
  {
    id: '3',
    title: 'Revenue Concentration',
    severity: 'medium',
    category: 'Financial',
    description: '35% of revenue from single customer',
    status: 'open'
  }
];

const METRICS_DATA = [
  { name: 'Jan', ready: 40, pending: 30, blocked: 5 },
  { name: 'Feb', ready: 60, pending: 25, blocked: 8 },
  { name: 'Mar', ready: 78, pending: 15, blocked: 3 }
];

export function PIVTGlassEnhanced() {
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedPaymentTier, setSelectedPaymentTier] = useState<number | null>(null);

  // Calculate metrics
  const metrics = useMemo(() => {
    const totalPayments = DEMO_PAYMENTS.reduce((sum, p) => sum + p.amount, 0);
    const readyPayments = DEMO_PAYMENTS.filter(p => p.status === 'ready').reduce((sum, p) => sum + p.amount, 0);
    const completedCompliance = DEMO_COMPLIANCE.filter(c => c.status === 'verified').length;
    const totalCompliance = DEMO_COMPLIANCE.length;

    return {
      totalPayments,
      readyPayments,
      completedCompliance,
      totalCompliance,
      compliancePercentage: (completedCompliance / totalCompliance) * 100,
      paymentReadiness: (readyPayments / totalPayments) * 100
    };
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-white">{DEMO_DEAL.name}</h1>
              <p className="text-slate-400 mt-1">
                {DEMO_DEAL.buyer} → {DEMO_DEAL.seller} • ${(DEMO_DEAL.consideration / 1_000_000).toFixed(0)}M
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm">
                <Download className="w-4 h-4 mr-2" />
                Export
              </Button>
              <Button variant="outline" size="sm">
                <RefreshCw className="w-4 h-4 mr-2" />
                Refresh
              </Button>
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard label="Deal Ready" value={`${DEMO_DEAL.readyPercentage}%`} icon={<TrendingUp />} />
          <StatCard label="Stakeholders" value={DEMO_DEAL.stakeholderCount} icon={<Users />} />
          <StatCard label="Documents" value={DEMO_DEAL.documentCount} icon={<FileText />} />
          <StatCard label="Compliance" value={`${metrics.compliancePercentage.toFixed(0)}%`} icon={<Shield />} />
        </div>

        {/* Main Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-8">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="payments">Payments</TabsTrigger>
            <TabsTrigger value="compliance">Compliance</TabsTrigger>
            <TabsTrigger value="metrics">Metrics</TabsTrigger>
            <TabsTrigger value="documents">Documents</TabsTrigger>
            <TabsTrigger value="timeline">Timeline</TabsTrigger>
            <TabsTrigger value="risks">Risks</TabsTrigger>
            <TabsTrigger value="team">Team</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle>Deal Summary</CardTitle>
                  <CardDescription>Key deal information and progress</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <InfoItem label="Buyer" value={DEMO_DEAL.buyer} />
                    <InfoItem label="Seller" value={DEMO_DEAL.seller} />
                    <InfoItem label="Status" value={DEMO_DEAL.status.charAt(0).toUpperCase() + DEMO_DEAL.status.slice(1)} />
                    <InfoItem label="Closing Date" value={DEMO_DEAL.closingDate || 'TBD'} />
                    <InfoItem label="Consideration" value={`$${(DEMO_DEAL.consideration / 1_000_000).toFixed(0)}M`} />
                    <InfoItem label="Deal Ready" value={`${DEMO_DEAL.readyPercentage}%`} />
                  </div>
                  {DEMO_DEAL.description && (
                    <div className="pt-4 border-t">
                      <p className="text-sm text-slate-300">{DEMO_DEAL.description}</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Readiness</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between text-sm mb-2">
                        <span>Overall Progress</span>
                        <span className="font-bold">{DEMO_DEAL.readyPercentage}%</span>
                      </div>
                      <div className="w-full bg-slate-700 rounded-full h-2">
                        <div
                          className="bg-gradient-to-r from-green-500 to-blue-500 h-2 rounded-full"
                          style={{ width: `${DEMO_DEAL.readyPercentage}%` }}
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-sm">
                        <CheckCircle2 className="w-4 h-4 text-green-500" />
                        <span>KYC Verified: 10/12</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <CheckCircle2 className="w-4 h-4 text-green-500" />
                        <span>Documents: 45/45</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <Clock className="w-4 h-4 text-amber-500" />
                        <span>Approvals: 2 pending</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Payments Tab */}
          <TabsContent value="payments" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle>Waterfall Distribution</CardTitle>
                  <CardDescription>Payment tiers and execution status</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {DEMO_PAYMENTS.map((payment, i) => (
                      <div key={i} className="border rounded-lg p-4 cursor-pointer hover:bg-slate-800 transition">
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <h4 className="font-semibold text-white">{payment.name}</h4>
                            <p className="text-xs text-slate-400">{payment.recipients} recipient(s)</p>
                          </div>
                          <StatusBadge status={payment.status} />
                        </div>
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <span className="text-slate-400">Amount</span>
                            <p className="font-semibold text-white">${(payment.amount / 1_000_000).toFixed(1)}M</p>
                          </div>
                          <div>
                            <span className="text-slate-400">Completion</span>
                            <p className="font-semibold text-white">{payment.completionPercentage}%</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Payment Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <p className="text-sm text-slate-400">Total to Disburse</p>
                    <p className="text-2xl font-bold text-white">
                      ${(metrics.totalPayments / 1_000_000).toFixed(0)}M
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">Ready to Disburse</p>
                    <p className="text-2xl font-bold text-green-500">
                      ${(metrics.readyPayments / 1_000_000).toFixed(0)}M
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">Payment Readiness</p>
                    <p className="text-2xl font-bold text-blue-500">{metrics.paymentReadiness.toFixed(0)}%</p>
                  </div>
                  <Button className="w-full mt-4">Initiate Disbursement</Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Compliance Tab */}
          <TabsContent value="compliance" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle>Compliance Checklist</CardTitle>
                  <CardDescription>KYC, AML, and document verification status</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {DEMO_COMPLIANCE.map(item => (
                      <div key={item.id} className="flex items-start gap-3 p-3 border rounded-lg">
                        <div className="flex-shrink-0 mt-1">
                          {item.status === 'verified' && <CheckCircle2 className="w-5 h-5 text-green-500" />}
                          {item.status === 'pending' && <Clock className="w-5 h-5 text-amber-500" />}
                          {item.status === 'failed' && <AlertCircle className="w-5 h-5 text-red-500" />}
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold text-white text-sm">{item.description}</p>
                          <div className="flex gap-2 mt-1">
                            <Badge variant="outline" className="text-xs">
                              {item.type.toUpperCase()}
                            </Badge>
                            {item.owner && (
                              <Badge variant="outline" className="text-xs">
                                {item.owner}
                              </Badge>
                            )}
                          </div>
                          {item.dueDate && (
                            <p className="text-xs text-slate-400 mt-1">
                              Due: {new Date(item.dueDate).toLocaleDateString()}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Compliance Score</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="text-center">
                      <div className="text-4xl font-bold text-blue-500">{metrics.compliancePercentage.toFixed(0)}%</div>
                      <p className="text-sm text-slate-400 mt-2">
                        {metrics.completedCompliance} of {metrics.totalCompliance} items verified
                      </p>
                    </div>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span>KYC</span>
                        <span className="text-green-500">✓ 2/2</span>
                      </div>
                      <div className="flex justify-between">
                        <span>AML</span>
                        <span className="text-green-500">✓ 1/1</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Sanctions</span>
                        <span className="text-green-500">✓ 1/1</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Documents</span>
                        <span className="text-amber-500">⏳ 0/1</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Metrics Tab */}
          <TabsContent value="metrics" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle>Deal Readiness Progress</CardTitle>
                  <CardDescription>Historical readiness trend</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <AreaChart data={METRICS_DATA}>
                      <defs>
                        <linearGradient id="colorReady" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.8} />
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                      <XAxis dataKey="name" stroke="#94a3b8" />
                      <YAxis stroke="#94a3b8" />
                      <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px' }} />
                      <Area type="monotone" dataKey="ready" stroke="#10b981" fillOpacity={1} fill="url(#colorReady)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Status Distribution</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={METRICS_DATA}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                      <XAxis dataKey="name" stroke="#94a3b8" />
                      <YAxis stroke="#94a3b8" />
                      <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px' }} />
                      <Legend />
                      <Bar dataKey="ready" stackId="a" fill="#10b981" />
                      <Bar dataKey="pending" stackId="a" fill="#f59e0b" />
                      <Bar dataKey="blocked" stackId="a" fill="#ef4444" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Documents Tab */}
          <TabsContent value="documents" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Document Status</CardTitle>
                <CardDescription>{DEMO_DEAL.documentCount} documents uploaded and processed</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {[
                    { name: 'Purchase Agreement', status: 'verified', uploaded: '2024-02-15' },
                    { name: 'Cap Table', status: 'verified', uploaded: '2024-02-14' },
                    { name: 'Financial Statements (3yr)', status: 'verified', uploaded: '2024-02-14' },
                    { name: 'Management Bios', status: 'verified', uploaded: '2024-02-13' },
                    { name: 'Customer Contracts', status: 'pending', uploaded: '2024-02-13' },
                    { name: 'KYC Forms', status: 'pending', uploaded: '2024-02-12' }
                  ].map((doc, i) => (
                    <div key={i} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <FileText className="w-5 h-5 text-blue-500" />
                        <div>
                          <p className="font-semibold text-white text-sm">{doc.name}</p>
                          <p className="text-xs text-slate-400">Uploaded {new Date(doc.uploaded).toLocaleDateString()}</p>
                        </div>
                      </div>
                      <StatusBadge status={doc.status as any} />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Timeline Tab */}
          <TabsContent value="timeline" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Deal Timeline</CardTitle>
                <CardDescription>Recent activities and events</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {DEMO_ACTIVITIES.map((activity, i) => (
                    <div key={i} className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <div className="w-3 h-3 bg-blue-500 rounded-full" />
                        {i < DEMO_ACTIVITIES.length - 1 && <div className="w-0.5 h-12 bg-slate-700 mt-2" />}
                      </div>
                      <div className="pb-4">
                        <p className="font-semibold text-white text-sm">{activity.description}</p>
                        <div className="flex gap-2 mt-1">
                          <Badge variant="outline" className="text-xs">
                            {activity.actor}
                          </Badge>
                          <span className="text-xs text-slate-400">
                            {activity.timestamp.toLocaleDateString()} at{' '}
                            {activity.timestamp.toLocaleTimeString()}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Risks Tab */}
          <TabsContent value="risks" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {DEMO_RISKS.map(risk => (
                <Card key={risk.id} className={`border-l-4 ${
                  risk.severity === 'critical' ? 'border-l-red-500' :
                  risk.severity === 'high' ? 'border-l-orange-500' :
                  risk.severity === 'medium' ? 'border-l-amber-500' :
                  'border-l-yellow-500'
                }`}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <CardTitle className="text-sm">{risk.title}</CardTitle>
                      <Badge variant={risk.severity === 'critical' || risk.severity === 'high' ? 'destructive' : 'outline'}>
                        {risk.severity}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    <p className="text-slate-400">{risk.description}</p>
                    <div className="flex gap-2">
                      <Badge variant="outline" className="text-xs">{risk.category}</Badge>
                      {risk.status === 'open' && <Badge variant="outline" className="text-xs bg-red-900/20">Open</Badge>}
                      {risk.status === 'mitigating' && <Badge variant="outline" className="text-xs bg-yellow-900/20">Mitigating</Badge>}
                    </div>
                    {risk.owner && <p className="text-xs text-slate-500">Owner: {risk.owner}</p>}
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Team Tab */}
          <TabsContent value="team" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Deal Team</CardTitle>
                <CardDescription>Key stakeholders and approvals</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {[
                    { name: 'John Smith', role: 'Deal Lead', status: 'active', approval: 'approved' },
                    { name: 'Sarah Chen', role: 'Legal', status: 'active', approval: 'approved' },
                    { name: 'Michael Lee', role: 'Investment Committee', status: 'active', approval: 'approved' },
                    { name: 'Jennifer Davis', role: 'Compliance', status: 'active', approval: 'pending' },
                    { name: 'Robert Wilson', role: 'Finance', status: 'active', approval: 'pending' }
                  ].map((member, i) => (
                    <div key={i} className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="font-semibold text-white">{member.name}</p>
                        <p className="text-xs text-slate-400">{member.role}</p>
                      </div>
                      <div className="flex gap-2">
                        {member.approval === 'approved' ? (
                          <Badge className="bg-green-600">✓ Approved</Badge>
                        ) : (
                          <Badge className="bg-amber-600">⏳ Pending</Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

/**
 * Stat Card Component
 */
function StatCard({
  label,
  value,
  icon
}: {
  label: string;
  value: string | number;
  icon: React.ReactNode;
}) {
  return (
    <Card className="bg-slate-800 border-slate-700">
      <CardContent className="pt-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400 uppercase">{label}</p>
            <p className="text-2xl font-bold text-white mt-1">{value}</p>
          </div>
          <div className="text-slate-600">{icon}</div>
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * Info Item Component
 */
function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-slate-400 uppercase">{label}</p>
      <p className="text-sm font-semibold text-white mt-1">{value}</p>
    </div>
  );
}

/**
 * Status Badge Component
 */
function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    verified: 'bg-green-600',
    pending: 'bg-amber-600',
    failed: 'bg-red-600',
    ready: 'bg-green-600',
    disbursing: 'bg-blue-600',
    completed: 'bg-green-600',
    blocked: 'bg-red-600'
  };

  const icons: Record<string, React.ReactNode> = {
    verified: <CheckCircle2 className="w-3 h-3" />,
    pending: <Clock className="w-3 h-3" />,
    failed: <AlertCircle className="w-3 h-3" />,
    ready: <CheckCircle2 className="w-3 h-3" />,
    disbursing: <Zap className="w-3 h-3" />,
    completed: <CheckCircle2 className="w-3 h-3" />,
    blocked: <AlertTriangle className="w-3 h-3" />
  };

  return (
    <Badge className={`${colors[status] || 'bg-slate-600'} flex gap-1`}>
      {icons[status]}
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </Badge>
  );
}

export default PIVTGlassEnhanced;
