import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Users,
  FileText,
  Scale,
  Send,
  FileSpreadsheet,
  Shield,
  CheckCircle2,
  AlertTriangle,
  Clock,
  DollarSign,
  TrendingUp,
  Activity,
  Zap,
  ChevronRight,
  ArrowRight,
  Eye,
  Download,
  Settings,
  RefreshCw,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';

// Import components
import WireVault from '@/components/wire-vault/WireVault';
import FundsFlowBalanceScale from '@/components/funds-flow/FundsFlowBalanceScale';
import PaymentBatchWorkflow from '@/components/payments/PaymentBatchWorkflow';
import BankReconciliation from '@/components/reconciliation/BankReconciliation';

interface DealSummary {
  id: string;
  name: string;
  totalValue: number;
  currency: string;
  expectedCloseDate: string;
  phase: 'setup' | 'verification' | 'approval' | 'execution' | 'reconciliation' | 'closed';
  stakeholders: {
    total: number;
    verified: number;
    pending: number;
    blocked: number;
  };
  fundsFlow: {
    isBalanced: boolean;
    totalSources: number;
    totalUses: number;
    variance: number;
  };
  payments: {
    total: number;
    pending: number;
    released: number;
    confirmed: number;
  };
  conditions: {
    total: number;
    satisfied: number;
    pending: number;
    blocked: number;
  };
}

// Mock deal data
const mockDeal: DealSummary = {
  id: 'deal-1',
  name: 'TechCorp Acquisition',
  totalValue: 14000000000, // $140M
  currency: 'USD',
  expectedCloseDate: '2024-01-20',
  phase: 'execution',
  stakeholders: {
    total: 25,
    verified: 18,
    pending: 5,
    blocked: 2,
  },
  fundsFlow: {
    isBalanced: false,
    totalSources: 14000000000,
    totalUses: 13999500000,
    variance: 500000,
  },
  payments: {
    total: 25,
    pending: 12,
    released: 8,
    confirmed: 5,
  },
  conditions: {
    total: 15,
    satisfied: 12,
    pending: 2,
    blocked: 1,
  },
};

const ClosingCenterV2: React.FC = () => {
  const [deal] = useState<DealSummary>(mockDeal);
  const [activeTab, setActiveTab] = useState('overview');
  
  const formatCurrency = (cents: number, currency: string = 'USD') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(cents / 100);
  };
  
  const formatCurrencyShort = (cents: number) => {
    const value = cents / 100;
    if (value >= 1000000000) return `$${(value / 1000000000).toFixed(1)}B`;
    if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`;
    return `$${value.toFixed(0)}`;
  };
  
  const phases = [
    { id: 'setup', label: 'Setup', icon: Settings },
    { id: 'verification', label: 'Verification', icon: Shield },
    { id: 'approval', label: 'Approval', icon: CheckCircle2 },
    { id: 'execution', label: 'Execution', icon: Send },
    { id: 'reconciliation', label: 'Reconciliation', icon: FileSpreadsheet },
    { id: 'closed', label: 'Closed', icon: CheckCircle2 },
  ];
  
  const currentPhaseIndex = phases.findIndex(p => p.id === deal.phase);
  const phaseProgress = ((currentPhaseIndex + 1) / phases.length) * 100;
  
  const stakeholderProgress = (deal.stakeholders.verified / deal.stakeholders.total) * 100;
  const paymentProgress = (deal.payments.confirmed / deal.payments.total) * 100;
  const conditionProgress = (deal.conditions.satisfied / deal.conditions.total) * 100;
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Header */}
      <header className="border-b border-slate-700/50 bg-slate-900/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-[1800px] mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gradient-to-br from-violet-500 to-purple-600 rounded-xl flex items-center justify-center">
                <Zap className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">{deal.name}</h1>
                <div className="flex items-center gap-3 text-sm text-slate-400">
                  <span>Closing Center</span>
                  <span>•</span>
                  <span>Expected Close: {new Date(deal.expectedCloseDate).toLocaleDateString()}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="text-sm text-slate-400">Deal Value</div>
                <div className="text-2xl font-bold text-white">{formatCurrencyShort(deal.totalValue)}</div>
              </div>
              <Badge className={cn(
                "text-sm py-1 px-3",
                deal.phase === 'execution' ? 'bg-violet-500/20 text-violet-400' :
                deal.phase === 'closed' ? 'bg-green-500/20 text-green-400' :
                'bg-amber-500/20 text-amber-400'
              )}>
                {phases.find(p => p.id === deal.phase)?.label}
              </Badge>
            </div>
          </div>
          
          {/* Phase Progress */}
          <div className="mt-4">
            <div className="flex items-center justify-between mb-2">
              {phases.map((phase, index) => {
                const isCompleted = index < currentPhaseIndex;
                const isCurrent = index === currentPhaseIndex;
                const Icon = phase.icon;
                
                return (
                  <div key={phase.id} className="flex items-center">
                    <div
                      className={cn(
                        'w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium transition-all',
                        isCompleted
                          ? 'bg-green-500 text-white'
                          : isCurrent
                          ? 'bg-violet-500 text-white ring-2 ring-violet-500/50'
                          : 'bg-slate-700 text-slate-500'
                      )}
                    >
                      {isCompleted ? <CheckCircle2 className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                    </div>
                    {index < phases.length - 1 && (
                      <div
                        className={cn(
                          'w-24 h-1 mx-1 rounded-full',
                          index < currentPhaseIndex ? 'bg-green-500' : 'bg-slate-700'
                        )}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </header>
      
      {/* Main Content */}
      <main className="max-w-[1800px] mx-auto px-6 py-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="bg-slate-800/50 border border-slate-700 p-1">
            <TabsTrigger value="overview" className="data-[state=active]:bg-slate-700">
              <LayoutDashboard className="w-4 h-4 mr-2" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="stakeholders" className="data-[state=active]:bg-slate-700">
              <Users className="w-4 h-4 mr-2" />
              Stakeholders
            </TabsTrigger>
            <TabsTrigger value="wire-vault" className="data-[state=active]:bg-slate-700">
              <Shield className="w-4 h-4 mr-2" />
              Wire Vault
            </TabsTrigger>
            <TabsTrigger value="funds-flow" className="data-[state=active]:bg-slate-700">
              <Scale className="w-4 h-4 mr-2" />
              Funds Flow
            </TabsTrigger>
            <TabsTrigger value="payments" className="data-[state=active]:bg-slate-700">
              <Send className="w-4 h-4 mr-2" />
              Payments
            </TabsTrigger>
            <TabsTrigger value="reconciliation" className="data-[state=active]:bg-slate-700">
              <FileSpreadsheet className="w-4 h-4 mr-2" />
              Reconciliation
            </TabsTrigger>
          </TabsList>
          
          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            {/* Quick Stats */}
            <div className="grid grid-cols-4 gap-4">
              <Card className="bg-slate-800/50 border-slate-700">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center">
                      <Users className="w-5 h-5 text-blue-400" />
                    </div>
                    <Badge className={cn(
                      deal.stakeholders.blocked > 0 ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400'
                    )}>
                      {deal.stakeholders.blocked > 0 ? `${deal.stakeholders.blocked} Blocked` : 'On Track'}
                    </Badge>
                  </div>
                  <div className="text-2xl font-bold text-white mb-1">
                    {deal.stakeholders.verified}/{deal.stakeholders.total}
                  </div>
                  <div className="text-sm text-slate-400 mb-2">Stakeholders Verified</div>
                  <Progress value={stakeholderProgress} className="h-2" />
                </CardContent>
              </Card>
              
              <Card className="bg-slate-800/50 border-slate-700">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-10 h-10 bg-emerald-500/20 rounded-lg flex items-center justify-center">
                      <Scale className="w-5 h-5 text-emerald-400" />
                    </div>
                    <Badge className={cn(
                      deal.fundsFlow.isBalanced ? 'bg-green-500/20 text-green-400' : 'bg-amber-500/20 text-amber-400'
                    )}>
                      {deal.fundsFlow.isBalanced ? 'Balanced' : 'Variance'}
                    </Badge>
                  </div>
                  <div className="text-2xl font-bold text-white mb-1">
                    {formatCurrencyShort(deal.fundsFlow.totalSources)}
                  </div>
                  <div className="text-sm text-slate-400 mb-2">Total Funds Flow</div>
                  {!deal.fundsFlow.isBalanced && (
                    <div className="text-xs text-amber-400">
                      Variance: {formatCurrency(deal.fundsFlow.variance)}
                    </div>
                  )}
                </CardContent>
              </Card>
              
              <Card className="bg-slate-800/50 border-slate-700">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-10 h-10 bg-violet-500/20 rounded-lg flex items-center justify-center">
                      <Send className="w-5 h-5 text-violet-400" />
                    </div>
                    <Badge className="bg-blue-500/20 text-blue-400">
                      {deal.payments.released} Released
                    </Badge>
                  </div>
                  <div className="text-2xl font-bold text-white mb-1">
                    {deal.payments.confirmed}/{deal.payments.total}
                  </div>
                  <div className="text-sm text-slate-400 mb-2">Payments Confirmed</div>
                  <Progress value={paymentProgress} className="h-2" />
                </CardContent>
              </Card>
              
              <Card className="bg-slate-800/50 border-slate-700">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-10 h-10 bg-amber-500/20 rounded-lg flex items-center justify-center">
                      <FileText className="w-5 h-5 text-amber-400" />
                    </div>
                    <Badge className={cn(
                      deal.conditions.blocked > 0 ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400'
                    )}>
                      {deal.conditions.blocked > 0 ? `${deal.conditions.blocked} Blocked` : 'On Track'}
                    </Badge>
                  </div>
                  <div className="text-2xl font-bold text-white mb-1">
                    {deal.conditions.satisfied}/{deal.conditions.total}
                  </div>
                  <div className="text-sm text-slate-400 mb-2">Conditions Satisfied</div>
                  <Progress value={conditionProgress} className="h-2" />
                </CardContent>
              </Card>
            </div>
            
            {/* Action Cards */}
            <div className="grid grid-cols-3 gap-6">
              {/* Blockers */}
              <Card className="bg-red-500/10 border-red-500/30">
                <CardHeader>
                  <CardTitle className="text-red-400 flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5" />
                    Active Blockers
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-slate-800/50 rounded-lg">
                    <div>
                      <div className="text-white font-medium">Michael Rodriguez</div>
                      <div className="text-sm text-slate-400">Name mismatch on wire instructions</div>
                    </div>
                    <Button size="sm" variant="outline" className="border-red-500/50 text-red-400">
                      Resolve
                    </Button>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-slate-800/50 rounded-lg">
                    <div>
                      <div className="text-white font-medium">HSR Filing</div>
                      <div className="text-sm text-slate-400">Awaiting regulatory approval</div>
                    </div>
                    <Button size="sm" variant="outline" className="border-red-500/50 text-red-400">
                      Track
                    </Button>
                  </div>
                </CardContent>
              </Card>
              
              {/* Pending Actions */}
              <Card className="bg-amber-500/10 border-amber-500/30">
                <CardHeader>
                  <CardTitle className="text-amber-400 flex items-center gap-2">
                    <Clock className="w-5 h-5" />
                    Pending Actions
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-slate-800/50 rounded-lg">
                    <div>
                      <div className="text-white font-medium">Payment Batch #PAY-2024-001</div>
                      <div className="text-sm text-slate-400">Awaiting approval</div>
                    </div>
                    <Button size="sm" className="bg-amber-600 hover:bg-amber-700">
                      Review
                    </Button>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-slate-800/50 rounded-lg">
                    <div>
                      <div className="text-white font-medium">5 Wire Instructions</div>
                      <div className="text-sm text-slate-400">Pending verification</div>
                    </div>
                    <Button size="sm" className="bg-amber-600 hover:bg-amber-700">
                      Verify
                    </Button>
                  </div>
                </CardContent>
              </Card>
              
              {/* Recent Activity */}
              <Card className="bg-slate-800/50 border-slate-700">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <Activity className="w-5 h-5" />
                    Recent Activity
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-start gap-3 p-2">
                    <div className="w-2 h-2 bg-green-400 rounded-full mt-2" />
                    <div>
                      <div className="text-white text-sm">Wire verified for Sarah Chen</div>
                      <div className="text-xs text-slate-500">2 minutes ago</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-2">
                    <div className="w-2 h-2 bg-blue-400 rounded-full mt-2" />
                    <div>
                      <div className="text-white text-sm">Payment batch created</div>
                      <div className="text-xs text-slate-500">15 minutes ago</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-2">
                    <div className="w-2 h-2 bg-amber-400 rounded-full mt-2" />
                    <div>
                      <div className="text-white text-sm">Bank statement imported</div>
                      <div className="text-xs text-slate-500">1 hour ago</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
          
          {/* Stakeholders Tab */}
          <TabsContent value="stakeholders">
            <Card className="bg-slate-800/50 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white">Stakeholder Management</CardTitle>
                <CardDescription className="text-slate-400">
                  Manage stakeholders, send portal invites, and track verification status.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12 text-slate-400">
                  <Users className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>Stakeholder management component will be integrated here.</p>
                  <Button className="mt-4" variant="outline">
                    View Stakeholders
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Wire Vault Tab */}
          <TabsContent value="wire-vault">
            <WireVault />
          </TabsContent>
          
          {/* Funds Flow Tab */}
          <TabsContent value="funds-flow">
            <FundsFlowBalanceScale />
          </TabsContent>
          
          {/* Payments Tab */}
          <TabsContent value="payments">
            <PaymentBatchWorkflow />
          </TabsContent>
          
          {/* Reconciliation Tab */}
          <TabsContent value="reconciliation">
            <BankReconciliation />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default ClosingCenterV2;
