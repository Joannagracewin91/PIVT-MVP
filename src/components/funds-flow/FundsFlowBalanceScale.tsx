import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Scale,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Plus,
  Minus,
  ChevronDown,
  ChevronRight,
  Edit2,
  Trash2,
  FileText,
  Building2,
  User,
  DollarSign,
  Lock,
  Unlock,
  RefreshCw,
  Download,
  Eye,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

// Types
interface FundsFlowItem {
  id: string;
  category: 'source' | 'use';
  itemType: string;
  description: string;
  amountCents: number;
  recipientName?: string;
  sourceDocument?: string;
  status: 'estimated' | 'confirmed' | 'paid';
  isLocked: boolean;
}

// Mock data
const mockFundsFlowItems: FundsFlowItem[] = [
  // Sources
  {
    id: 'src-1',
    category: 'source',
    itemType: 'buyer_equity',
    description: 'Buyer Equity Contribution',
    amountCents: 7500000000, // $75M
    sourceDocument: 'Equity Commitment Letter',
    status: 'confirmed',
    isLocked: true,
  },
  {
    id: 'src-2',
    category: 'source',
    itemType: 'senior_debt',
    description: 'Senior Secured Term Loan',
    amountCents: 5000000000, // $50M
    sourceDocument: 'Credit Agreement',
    status: 'confirmed',
    isLocked: true,
  },
  {
    id: 'src-3',
    category: 'source',
    itemType: 'rollover_equity_in',
    description: 'Management Rollover',
    amountCents: 1500000000, // $15M
    sourceDocument: 'Rollover Agreement',
    status: 'estimated',
    isLocked: false,
  },
  // Uses
  {
    id: 'use-1',
    category: 'use',
    itemType: 'shareholder_distribution',
    description: 'Common Shareholders',
    amountCents: 8920000000, // $89.2M
    recipientName: 'Per Waterfall',
    sourceDocument: 'Cap Table',
    status: 'confirmed',
    isLocked: true,
  },
  {
    id: 'use-2',
    category: 'use',
    itemType: 'debt_payoff',
    description: 'Existing Debt Payoff',
    amountCents: 2500000000, // $25M
    recipientName: 'First National Bank',
    sourceDocument: 'Payoff Letter',
    status: 'confirmed',
    isLocked: true,
  },
  {
    id: 'use-3',
    category: 'use',
    itemType: 'transaction_fee',
    description: 'Investment Banking Fee',
    amountCents: 350000000, // $3.5M
    recipientName: 'Goldman Sachs',
    sourceDocument: 'Engagement Letter',
    status: 'confirmed',
    isLocked: true,
  },
  {
    id: 'use-4',
    category: 'use',
    itemType: 'transaction_fee',
    description: 'Legal Fees - Buyer',
    amountCents: 125000000, // $1.25M
    recipientName: 'Kirkland & Ellis',
    sourceDocument: 'Fee Agreement',
    status: 'estimated',
    isLocked: false,
  },
  {
    id: 'use-5',
    category: 'use',
    itemType: 'transaction_fee',
    description: 'Legal Fees - Seller',
    amountCents: 100000000, // $1M
    recipientName: 'Latham & Watkins',
    sourceDocument: 'Fee Agreement',
    status: 'estimated',
    isLocked: false,
  },
  {
    id: 'use-6',
    category: 'use',
    itemType: 'escrow_funding',
    description: 'Indemnity Escrow',
    amountCents: 500000000, // $5M
    recipientName: 'JPMorgan Escrow',
    sourceDocument: 'Escrow Agreement',
    status: 'confirmed',
    isLocked: true,
  },
  {
    id: 'use-7',
    category: 'use',
    itemType: 'tax_withholding',
    description: 'Tax Withholding Reserve',
    amountCents: 5000000, // $50K (to create imbalance)
    recipientName: 'IRS',
    status: 'estimated',
    isLocked: false,
  },
];

const itemTypeLabels: Record<string, string> = {
  buyer_equity: 'Buyer Equity',
  senior_debt: 'Senior Debt',
  mezzanine_debt: 'Mezzanine Debt',
  rollover_equity_in: 'Rollover Equity',
  shareholder_distribution: 'Shareholder Distribution',
  debt_payoff: 'Debt Payoff',
  transaction_fee: 'Transaction Fee',
  escrow_funding: 'Escrow',
  tax_withholding: 'Tax Withholding',
  working_capital_adjustment: 'Working Capital',
  plug: 'Plug / Adjustment',
};

const FundsFlowBalanceScale: React.FC = () => {
  const [items, setItems] = useState<FundsFlowItem[]>(mockFundsFlowItems);
  const [expandedSources, setExpandedSources] = useState(true);
  const [expandedUses, setExpandedUses] = useState(true);
  const [showAddItem, setShowAddItem] = useState<'source' | 'use' | null>(null);
  
  const formatCurrency = (cents: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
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
  
  // Calculate totals
  const totals = useMemo(() => {
    const sources = items.filter(i => i.category === 'source');
    const uses = items.filter(i => i.category === 'use');
    
    const totalSources = sources.reduce((sum, i) => sum + i.amountCents, 0);
    const totalUses = uses.reduce((sum, i) => sum + i.amountCents, 0);
    const variance = totalSources - totalUses;
    const isBalanced = Math.abs(variance) <= 100; // Within $1
    
    return {
      sources,
      uses,
      totalSources,
      totalUses,
      variance,
      isBalanced,
      confirmedSources: sources.filter(i => i.status === 'confirmed').reduce((sum, i) => sum + i.amountCents, 0),
      confirmedUses: uses.filter(i => i.status === 'confirmed').reduce((sum, i) => sum + i.amountCents, 0),
    };
  }, [items]);
  
  // Calculate scale tilt
  const scaleTilt = useMemo(() => {
    if (totals.isBalanced) return 0;
    const diff = totals.totalSources - totals.totalUses;
    const maxTilt = 15; // degrees
    const scale = Math.min(Math.abs(diff) / (totals.totalSources * 0.1), 1);
    return diff > 0 ? -scale * maxTilt : scale * maxTilt;
  }, [totals]);
  
  const getStatusBadge = (status: FundsFlowItem['status']) => {
    switch (status) {
      case 'confirmed':
        return <Badge className="bg-green-500/20 text-green-400 text-xs">Confirmed</Badge>;
      case 'estimated':
        return <Badge className="bg-amber-500/20 text-amber-400 text-xs">Estimated</Badge>;
      case 'paid':
        return <Badge className="bg-blue-500/20 text-blue-400 text-xs">Paid</Badge>;
      default:
        return null;
    }
  };
  
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-lg flex items-center justify-center">
              <Scale className="w-5 h-5 text-white" />
            </div>
            Funds Flow
          </h2>
          <p className="text-slate-400 mt-1">Sources must equal Uses for closing</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="border-slate-600">
            <Eye className="w-4 h-4 mr-2" />
            Preview Statement
          </Button>
          <Button variant="outline" className="border-slate-600">
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
        </div>
      </div>
      
      {/* Balance Scale Visualization */}
      <Card className="bg-slate-800/50 border-slate-700 overflow-hidden">
        <CardContent className="p-6">
          <div className="relative h-64">
            {/* Scale Base */}
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-4 h-24 bg-slate-600 rounded-t-lg" />
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-32 h-4 bg-slate-600 rounded-lg" />
            
            {/* Scale Beam */}
            <motion.div
              className="absolute bottom-24 left-1/2 -translate-x-1/2 w-[90%] h-2 bg-gradient-to-r from-emerald-500 via-slate-400 to-cyan-500 rounded-full origin-center"
              animate={{ rotate: scaleTilt }}
              transition={{ type: 'spring', stiffness: 100, damping: 15 }}
            >
              {/* Pivot Point */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 bg-slate-500 rounded-full border-4 border-slate-400" />
              
              {/* Sources Pan (Left) */}
              <motion.div 
                className="absolute -left-4 top-0 -translate-y-full"
                animate={{ y: scaleTilt > 0 ? -10 : scaleTilt < 0 ? 10 : 0 }}
              >
                <div className="w-2 h-16 bg-slate-500 mx-auto" />
                <div className="w-40 h-24 bg-emerald-500/20 border-2 border-emerald-500 rounded-lg flex flex-col items-center justify-center">
                  <ArrowDown className="w-5 h-5 text-emerald-400 mb-1" />
                  <div className="text-xs text-emerald-400 uppercase tracking-wider">Sources</div>
                  <div className="text-xl font-bold text-emerald-400">{formatCurrencyShort(totals.totalSources)}</div>
                </div>
              </motion.div>
              
              {/* Uses Pan (Right) */}
              <motion.div 
                className="absolute -right-4 top-0 -translate-y-full"
                animate={{ y: scaleTilt < 0 ? -10 : scaleTilt > 0 ? 10 : 0 }}
              >
                <div className="w-2 h-16 bg-slate-500 mx-auto" />
                <div className="w-40 h-24 bg-cyan-500/20 border-2 border-cyan-500 rounded-lg flex flex-col items-center justify-center">
                  <ArrowUp className="w-5 h-5 text-cyan-400 mb-1" />
                  <div className="text-xs text-cyan-400 uppercase tracking-wider">Uses</div>
                  <div className="text-xl font-bold text-cyan-400">{formatCurrencyShort(totals.totalUses)}</div>
                </div>
              </motion.div>
            </motion.div>
            
            {/* Balance Status */}
            <div className="absolute top-4 left-1/2 -translate-x-1/2">
              {totals.isBalanced ? (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="flex items-center gap-2 bg-green-500/20 border border-green-500/50 rounded-full px-4 py-2"
                >
                  <CheckCircle2 className="w-5 h-5 text-green-400" />
                  <span className="text-green-400 font-medium">Balanced</span>
                </motion.div>
              ) : (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="flex items-center gap-2 bg-amber-500/20 border border-amber-500/50 rounded-full px-4 py-2"
                >
                  <AlertTriangle className="w-5 h-5 text-amber-400" />
                  <span className="text-amber-400 font-medium">
                    {totals.variance > 0 ? 'Sources exceed Uses by ' : 'Uses exceed Sources by '}
                    {formatCurrency(Math.abs(totals.variance))}
                  </span>
                </motion.div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
      
      {/* Detailed Breakdown */}
      <div className="grid grid-cols-2 gap-6">
        {/* Sources */}
        <Card className="bg-slate-800/50 border-slate-700">
          <Collapsible open={expandedSources} onOpenChange={setExpandedSources}>
            <CollapsibleTrigger asChild>
              <CardHeader className="cursor-pointer hover:bg-slate-700/30 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-emerald-500/20 rounded-lg flex items-center justify-center">
                      <ArrowDown className="w-5 h-5 text-emerald-400" />
                    </div>
                    <div>
                      <CardTitle className="text-white">Sources of Funds</CardTitle>
                      <CardDescription className="text-slate-400">
                        {totals.sources.length} items
                      </CardDescription>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="text-2xl font-bold text-emerald-400">
                        {formatCurrency(totals.totalSources)}
                      </div>
                      <div className="text-xs text-slate-500">
                        {formatCurrency(totals.confirmedSources)} confirmed
                      </div>
                    </div>
                    {expandedSources ? (
                      <ChevronDown className="w-5 h-5 text-slate-400" />
                    ) : (
                      <ChevronRight className="w-5 h-5 text-slate-400" />
                    )}
                  </div>
                </div>
              </CardHeader>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <CardContent className="pt-0 space-y-2">
                {totals.sources.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-3 bg-slate-700/30 rounded-lg hover:bg-slate-700/50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      {item.isLocked ? (
                        <Lock className="w-4 h-4 text-slate-500" />
                      ) : (
                        <Unlock className="w-4 h-4 text-amber-400" />
                      )}
                      <div>
                        <div className="text-white font-medium">{item.description}</div>
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span>{itemTypeLabels[item.itemType]}</span>
                          {item.sourceDocument && (
                            <>
                              <span>•</span>
                              <span className="flex items-center gap-1">
                                <FileText className="w-3 h-3" />
                                {item.sourceDocument}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {getStatusBadge(item.status)}
                      <div className="text-emerald-400 font-mono font-medium">
                        {formatCurrency(item.amountCents)}
                      </div>
                    </div>
                  </div>
                ))}
                <Button
                  variant="ghost"
                  className="w-full border border-dashed border-slate-600 text-slate-400 hover:text-white hover:border-emerald-500"
                  onClick={() => setShowAddItem('source')}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Source
                </Button>
              </CardContent>
            </CollapsibleContent>
          </Collapsible>
        </Card>
        
        {/* Uses */}
        <Card className="bg-slate-800/50 border-slate-700">
          <Collapsible open={expandedUses} onOpenChange={setExpandedUses}>
            <CollapsibleTrigger asChild>
              <CardHeader className="cursor-pointer hover:bg-slate-700/30 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-cyan-500/20 rounded-lg flex items-center justify-center">
                      <ArrowUp className="w-5 h-5 text-cyan-400" />
                    </div>
                    <div>
                      <CardTitle className="text-white">Uses of Funds</CardTitle>
                      <CardDescription className="text-slate-400">
                        {totals.uses.length} items
                      </CardDescription>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="text-2xl font-bold text-cyan-400">
                        {formatCurrency(totals.totalUses)}
                      </div>
                      <div className="text-xs text-slate-500">
                        {formatCurrency(totals.confirmedUses)} confirmed
                      </div>
                    </div>
                    {expandedUses ? (
                      <ChevronDown className="w-5 h-5 text-slate-400" />
                    ) : (
                      <ChevronRight className="w-5 h-5 text-slate-400" />
                    )}
                  </div>
                </div>
              </CardHeader>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <CardContent className="pt-0 space-y-2">
                {totals.uses.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-3 bg-slate-700/30 rounded-lg hover:bg-slate-700/50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      {item.isLocked ? (
                        <Lock className="w-4 h-4 text-slate-500" />
                      ) : (
                        <Unlock className="w-4 h-4 text-amber-400" />
                      )}
                      <div>
                        <div className="text-white font-medium">{item.description}</div>
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span>{itemTypeLabels[item.itemType]}</span>
                          {item.recipientName && (
                            <>
                              <span>•</span>
                              <span className="flex items-center gap-1">
                                <User className="w-3 h-3" />
                                {item.recipientName}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {getStatusBadge(item.status)}
                      <div className="text-cyan-400 font-mono font-medium">
                        {formatCurrency(item.amountCents)}
                      </div>
                    </div>
                  </div>
                ))}
                <Button
                  variant="ghost"
                  className="w-full border border-dashed border-slate-600 text-slate-400 hover:text-white hover:border-cyan-500"
                  onClick={() => setShowAddItem('use')}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Use
                </Button>
              </CardContent>
            </CollapsibleContent>
          </Collapsible>
        </Card>
      </div>
      
      {/* Variance Resolution */}
      {!totals.isBalanced && (
        <Card className="bg-amber-500/10 border-amber-500/30">
          <CardContent className="p-4">
            <div className="flex items-start gap-4">
              <AlertTriangle className="w-6 h-6 text-amber-400 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <h4 className="text-amber-400 font-medium mb-1">Balance Variance Detected</h4>
                <p className="text-slate-400 text-sm mb-3">
                  {totals.variance > 0 
                    ? `Sources exceed Uses by ${formatCurrency(totals.variance)}. Consider adding a use item or reducing sources.`
                    : `Uses exceed Sources by ${formatCurrency(Math.abs(totals.variance))}. Consider adding a source item or reducing uses.`
                  }
                </p>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" className="border-amber-500/50 text-amber-400 hover:bg-amber-500/10">
                    <Plus className="w-4 h-4 mr-1" />
                    Add Plug Item
                  </Button>
                  <Button size="sm" variant="outline" className="border-slate-600 text-slate-300">
                    <RefreshCw className="w-4 h-4 mr-1" />
                    Recalculate from Documents
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
      
      {/* Summary Bar */}
      <Card className="bg-slate-800/50 border-slate-700">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-8">
              <div>
                <div className="text-xs text-slate-500 uppercase tracking-wider">Total Sources</div>
                <div className="text-xl font-bold text-emerald-400">{formatCurrency(totals.totalSources)}</div>
              </div>
              <div className="text-2xl text-slate-500">=</div>
              <div>
                <div className="text-xs text-slate-500 uppercase tracking-wider">Total Uses</div>
                <div className="text-xl font-bold text-cyan-400">{formatCurrency(totals.totalUses)}</div>
              </div>
              <div className="text-2xl text-slate-500">
                {totals.isBalanced ? (
                  <CheckCircle2 className="w-8 h-8 text-green-400" />
                ) : (
                  <XCircle className="w-8 h-8 text-amber-400" />
                )}
              </div>
              <div>
                <div className="text-xs text-slate-500 uppercase tracking-wider">Variance</div>
                <div className={cn(
                  "text-xl font-bold",
                  totals.isBalanced ? 'text-green-400' : 'text-amber-400'
                )}>
                  {totals.isBalanced ? '$0' : formatCurrency(Math.abs(totals.variance))}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className="flex items-center gap-2 text-sm text-slate-400">
                      <div className="w-3 h-3 bg-green-500 rounded-full" />
                      <span>{items.filter(i => i.status === 'confirmed').length} Confirmed</span>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>Items with confirmed amounts from source documents</TooltipContent>
                </Tooltip>
              </TooltipProvider>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className="flex items-center gap-2 text-sm text-slate-400">
                      <div className="w-3 h-3 bg-amber-500 rounded-full" />
                      <span>{items.filter(i => i.status === 'estimated').length} Estimated</span>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>Items with estimated amounts pending confirmation</TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default FundsFlowBalanceScale;
