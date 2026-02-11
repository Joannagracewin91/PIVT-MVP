import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileSpreadsheet,
  Upload,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Link2,
  Link2Off,
  Search,
  Filter,
  Download,
  RefreshCw,
  Eye,
  ChevronRight,
  Calendar,
  DollarSign,
  Hash,
  Building2,
  User,
  ArrowRight,
  Check,
  X,
  HelpCircle,
  Zap,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '@/components/ui/alert';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

// Types
interface BankTransaction {
  id: string;
  transactionDate: string;
  postDate: string;
  description: string;
  amountCents: number;
  currency: string;
  bankReference: string;
  counterpartyName?: string;
  counterpartyAccountLast4?: string;
  matchStatus: 'unmatched' | 'auto_matched' | 'manual_matched' | 'exception';
  matchConfidence?: number;
  matchedPaymentId?: string;
  matchedPaymentRecipient?: string;
  exceptionType?: string;
  exceptionNotes?: string;
}

interface ImportBatch {
  id: string;
  filename: string;
  totalRows: number;
  matchedCount: number;
  exceptionCount: number;
  status: 'processing' | 'completed' | 'failed';
  importedAt: string;
  importedBy: string;
}

// Mock data
const mockTransactions: BankTransaction[] = [
  {
    id: 'txn-1',
    transactionDate: '2024-01-16',
    postDate: '2024-01-16',
    description: 'WIRE OUT - SARAH CHEN - REF#WR2024011601',
    amountCents: -3560000000,
    currency: 'USD',
    bankReference: 'WR2024011601',
    counterpartyName: 'SARAH CHEN',
    counterpartyAccountLast4: '4521',
    matchStatus: 'auto_matched',
    matchConfidence: 0.98,
    matchedPaymentId: 'pay-1',
    matchedPaymentRecipient: 'Sarah Chen',
  },
  {
    id: 'txn-2',
    transactionDate: '2024-01-16',
    postDate: '2024-01-16',
    description: 'WIRE OUT - APEX CAPITAL PARTNERS LLC - REF#WR2024011602',
    amountCents: -1520000000,
    currency: 'USD',
    bankReference: 'WR2024011602',
    counterpartyName: 'APEX CAPITAL PARTNERS LLC',
    counterpartyAccountLast4: '7712',
    matchStatus: 'auto_matched',
    matchConfidence: 0.95,
    matchedPaymentId: 'pay-3',
    matchedPaymentRecipient: 'Apex Capital Partners',
  },
  {
    id: 'txn-3',
    transactionDate: '2024-01-16',
    postDate: '2024-01-16',
    description: 'WIRE OUT - M RODRIGUEZ - REF#WR2024011603',
    amountCents: -2880000000,
    currency: 'USD',
    bankReference: 'WR2024011603',
    counterpartyName: 'M RODRIGUEZ',
    counterpartyAccountLast4: '8834',
    matchStatus: 'exception',
    matchConfidence: 0.72,
    exceptionType: 'name_mismatch',
    exceptionNotes: 'Bank name "M RODRIGUEZ" does not match expected "Michael Rodriguez"',
  },
  {
    id: 'txn-4',
    transactionDate: '2024-01-16',
    postDate: '2024-01-16',
    description: 'WIRE OUT - TECHVENTURES FUND II LP - REF#WR2024011604',
    amountCents: -850000000,
    currency: 'USD',
    bankReference: 'WR2024011604',
    counterpartyName: 'TECHVENTURES FUND II LP',
    counterpartyAccountLast4: '3345',
    matchStatus: 'auto_matched',
    matchConfidence: 0.99,
    matchedPaymentId: 'pay-4',
    matchedPaymentRecipient: 'TechVentures Fund II',
  },
  {
    id: 'txn-5',
    transactionDate: '2024-01-16',
    postDate: '2024-01-17',
    description: 'WIRE RETURN - JAMES WILSON - REF#WR2024011605',
    amountCents: 420000000,
    currency: 'USD',
    bankReference: 'WR2024011605-RET',
    counterpartyName: 'JAMES WILSON',
    counterpartyAccountLast4: '9901',
    matchStatus: 'exception',
    exceptionType: 'wire_return',
    exceptionNotes: 'Wire returned - Account closed',
  },
  {
    id: 'txn-6',
    transactionDate: '2024-01-16',
    postDate: '2024-01-16',
    description: 'WIRE OUT - GOLDMAN SACHS - REF#WR2024011606',
    amountCents: -30000000,
    currency: 'USD',
    bankReference: 'WR2024011606',
    counterpartyName: 'GOLDMAN SACHS',
    counterpartyAccountLast4: '1122',
    matchStatus: 'auto_matched',
    matchConfidence: 0.97,
    matchedPaymentId: 'pay-6',
    matchedPaymentRecipient: 'Goldman Sachs',
  },
  {
    id: 'txn-7',
    transactionDate: '2024-01-15',
    postDate: '2024-01-15',
    description: 'WIRE IN - BUYER EQUITY CONTRIBUTION',
    amountCents: 7500000000,
    currency: 'USD',
    bankReference: 'WI2024011501',
    counterpartyName: 'ACQUISITION CO LLC',
    matchStatus: 'unmatched',
  },
];

const mockImportBatch: ImportBatch = {
  id: 'batch-1',
  filename: 'jpmorgan_transactions_20240116.csv',
  totalRows: 7,
  matchedCount: 4,
  exceptionCount: 2,
  status: 'completed',
  importedAt: '2024-01-17T09:30:00Z',
  importedBy: 'John Smith',
};

const BankReconciliation: React.FC = () => {
  const [transactions, setTransactions] = useState<BankTransaction[]>(mockTransactions);
  const [importBatch, setImportBatch] = useState<ImportBatch | null>(mockImportBatch);
  const [selectedTransaction, setSelectedTransaction] = useState<BankTransaction | null>(null);
  const [showMatchDialog, setShowMatchDialog] = useState(false);
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [dragActive, setDragActive] = useState(false);
  
  const formatCurrency = (cents: number, currency: string = 'USD') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(cents / 100);
  };
  
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };
  
  const stats = {
    total: transactions.length,
    matched: transactions.filter(t => t.matchStatus === 'auto_matched' || t.matchStatus === 'manual_matched').length,
    unmatched: transactions.filter(t => t.matchStatus === 'unmatched').length,
    exceptions: transactions.filter(t => t.matchStatus === 'exception').length,
  };
  
  const matchRate = stats.total > 0 ? (stats.matched / stats.total) * 100 : 0;
  
  const getStatusBadge = (status: BankTransaction['matchStatus']) => {
    switch (status) {
      case 'auto_matched':
        return <Badge className="bg-green-500/20 text-green-400">Auto-Matched</Badge>;
      case 'manual_matched':
        return <Badge className="bg-blue-500/20 text-blue-400">Manual Match</Badge>;
      case 'unmatched':
        return <Badge className="bg-slate-500/20 text-slate-400">Unmatched</Badge>;
      case 'exception':
        return <Badge className="bg-red-500/20 text-red-400">Exception</Badge>;
      default:
        return null;
    }
  };
  
  const filteredTransactions = transactions.filter(txn => {
    const matchesSearch = txn.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      txn.counterpartyName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      txn.bankReference.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || txn.matchStatus === statusFilter;
    return matchesSearch && matchesStatus;
  });
  
  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);
  
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  }, []);
  
  const handleFileUpload = async (file: File) => {
    setIsUploading(true);
    setUploadProgress(0);
    
    // Simulate upload progress
    for (let i = 0; i <= 100; i += 10) {
      await new Promise(resolve => setTimeout(resolve, 200));
      setUploadProgress(i);
    }
    
    setIsUploading(false);
    setShowUploadDialog(false);
  };
  
  const handleManualMatch = (transactionId: string, paymentId: string) => {
    setTransactions(prev => prev.map(t => 
      t.id === transactionId 
        ? { ...t, matchStatus: 'manual_matched' as const, matchedPaymentId: paymentId }
        : t
    ));
    setShowMatchDialog(false);
    setSelectedTransaction(null);
  };
  
  const handleResolveException = (transactionId: string) => {
    setTransactions(prev => prev.map(t => 
      t.id === transactionId 
        ? { ...t, matchStatus: 'manual_matched' as const }
        : t
    ));
  };
  
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-amber-600 rounded-lg flex items-center justify-center">
              <FileSpreadsheet className="w-5 h-5 text-white" />
            </div>
            Bank Reconciliation
          </h2>
          <p className="text-slate-400 mt-1">Match bank transactions to payments</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="border-slate-600" onClick={() => setShowUploadDialog(true)}>
            <Upload className="w-4 h-4 mr-2" />
            Import CSV
          </Button>
          <Button variant="outline" className="border-slate-600">
            <Download className="w-4 h-4 mr-2" />
            Export Report
          </Button>
        </div>
      </div>
      
      {/* Stats */}
      <div className="grid grid-cols-5 gap-4">
        <Card className="bg-slate-800/50 border-slate-700">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-400">Total Transactions</p>
                <p className="text-2xl font-bold text-white">{stats.total}</p>
              </div>
              <Hash className="w-8 h-8 text-slate-600" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-slate-800/50 border-slate-700">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-400">Matched</p>
                <p className="text-2xl font-bold text-green-400">{stats.matched}</p>
              </div>
              <Link2 className="w-8 h-8 text-green-500/30" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-slate-800/50 border-slate-700">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-400">Unmatched</p>
                <p className="text-2xl font-bold text-slate-400">{stats.unmatched}</p>
              </div>
              <Link2Off className="w-8 h-8 text-slate-600" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-slate-800/50 border-slate-700">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-400">Exceptions</p>
                <p className="text-2xl font-bold text-red-400">{stats.exceptions}</p>
              </div>
              <AlertTriangle className="w-8 h-8 text-red-500/30" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-slate-800/50 border-slate-700">
          <CardContent className="p-4">
            <div>
              <p className="text-sm text-slate-400">Match Rate</p>
              <p className="text-2xl font-bold text-white">{matchRate.toFixed(0)}%</p>
            </div>
            <Progress value={matchRate} className="h-2 mt-2" />
          </CardContent>
        </Card>
      </div>
      
      {/* Import Info */}
      {importBatch && (
        <Card className="bg-slate-800/50 border-slate-700">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-amber-500/20 rounded-lg flex items-center justify-center">
                  <FileSpreadsheet className="w-5 h-5 text-amber-400" />
                </div>
                <div>
                  <div className="text-white font-medium">{importBatch.filename}</div>
                  <div className="text-sm text-slate-400">
                    Imported by {importBatch.importedBy} on {formatDate(importBatch.importedAt)}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-6 text-sm">
                <div>
                  <span className="text-slate-400">Rows:</span>
                  <span className="text-white ml-1">{importBatch.totalRows}</span>
                </div>
                <div>
                  <span className="text-slate-400">Matched:</span>
                  <span className="text-green-400 ml-1">{importBatch.matchedCount}</span>
                </div>
                <div>
                  <span className="text-slate-400">Exceptions:</span>
                  <span className="text-red-400 ml-1">{importBatch.exceptionCount}</span>
                </div>
                <Badge className="bg-green-500/20 text-green-400">Completed</Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
      
      {/* Exceptions Alert */}
      {stats.exceptions > 0 && (
        <Alert className="bg-red-500/10 border-red-500/30">
          <AlertTriangle className="h-4 w-4 text-red-400" />
          <AlertTitle className="text-red-400">{stats.exceptions} Exception{stats.exceptions !== 1 ? 's' : ''} Require Attention</AlertTitle>
          <AlertDescription className="text-slate-400">
            Some transactions could not be automatically matched or have issues that need manual review.
          </AlertDescription>
        </Alert>
      )}
      
      {/* Filters */}
      <Card className="bg-slate-800/50 border-slate-700">
        <CardContent className="p-4">
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Search by description, reference, or counterparty..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-slate-700/50 border-slate-600 text-white"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-48 bg-slate-700/50 border-slate-600 text-white">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="auto_matched">Auto-Matched</SelectItem>
                <SelectItem value="manual_matched">Manual Match</SelectItem>
                <SelectItem value="unmatched">Unmatched</SelectItem>
                <SelectItem value="exception">Exception</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" className="border-slate-600">
              <Zap className="w-4 h-4 mr-2" />
              Auto-Match All
            </Button>
          </div>
        </CardContent>
      </Card>
      
      {/* Transactions Table */}
      <Card className="bg-slate-800/50 border-slate-700">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="border-slate-700 hover:bg-transparent">
                <TableHead className="text-slate-400">Date</TableHead>
                <TableHead className="text-slate-400">Description</TableHead>
                <TableHead className="text-slate-400">Reference</TableHead>
                <TableHead className="text-slate-400 text-right">Amount</TableHead>
                <TableHead className="text-slate-400">Status</TableHead>
                <TableHead className="text-slate-400">Matched To</TableHead>
                <TableHead className="text-slate-400 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredTransactions.map((txn) => (
                <TableRow 
                  key={txn.id} 
                  className={cn(
                    "border-slate-700 hover:bg-slate-700/30",
                    txn.matchStatus === 'exception' && 'bg-red-500/5'
                  )}
                >
                  <TableCell className="text-slate-300">
                    <div>{formatDate(txn.transactionDate)}</div>
                    {txn.postDate !== txn.transactionDate && (
                      <div className="text-xs text-slate-500">Posted: {formatDate(txn.postDate)}</div>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="text-white max-w-xs truncate">{txn.description}</div>
                    {txn.counterpartyName && (
                      <div className="text-xs text-slate-500">{txn.counterpartyName}</div>
                    )}
                  </TableCell>
                  <TableCell className="font-mono text-slate-400 text-sm">{txn.bankReference}</TableCell>
                  <TableCell className={cn(
                    "text-right font-mono font-medium",
                    txn.amountCents < 0 ? 'text-red-400' : 'text-green-400'
                  )}>
                    {formatCurrency(txn.amountCents)}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {getStatusBadge(txn.matchStatus)}
                      {txn.matchConfidence && txn.matchStatus === 'auto_matched' && (
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger>
                              <span className="text-xs text-slate-500">
                                {(txn.matchConfidence * 100).toFixed(0)}%
                              </span>
                            </TooltipTrigger>
                            <TooltipContent>Match confidence score</TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      )}
                    </div>
                    {txn.exceptionType && (
                      <div className="text-xs text-red-400 mt-1">{txn.exceptionNotes}</div>
                    )}
                  </TableCell>
                  <TableCell>
                    {txn.matchedPaymentRecipient ? (
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-green-400" />
                        <span className="text-white">{txn.matchedPaymentRecipient}</span>
                      </div>
                    ) : (
                      <span className="text-slate-500">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {txn.matchStatus === 'unmatched' && (
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => {
                          setSelectedTransaction(txn);
                          setShowMatchDialog(true);
                        }}
                      >
                        <Link2 className="w-4 h-4 mr-1" />
                        Match
                      </Button>
                    )}
                    {txn.matchStatus === 'exception' && (
                      <Button 
                        variant="ghost" 
                        size="sm"
                        className="text-amber-400 hover:text-amber-300"
                        onClick={() => handleResolveException(txn.id)}
                      >
                        <CheckCircle2 className="w-4 h-4 mr-1" />
                        Resolve
                      </Button>
                    )}
                    {(txn.matchStatus === 'auto_matched' || txn.matchStatus === 'manual_matched') && (
                      <Button variant="ghost" size="sm">
                        <Eye className="w-4 h-4 mr-1" />
                        View
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      
      {/* Upload Dialog */}
      <Dialog open={showUploadDialog} onOpenChange={setShowUploadDialog}>
        <DialogContent className="bg-slate-800 border-slate-700">
          <DialogHeader>
            <DialogTitle className="text-white">Import Bank Statement</DialogTitle>
            <DialogDescription className="text-slate-400">
              Upload a CSV file from your bank to reconcile transactions.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div
              className={cn(
                "border-2 border-dashed rounded-lg p-8 text-center transition-colors",
                dragActive 
                  ? "border-amber-500 bg-amber-500/10" 
                  : "border-slate-600 hover:border-slate-500"
              )}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
            >
              {isUploading ? (
                <div className="space-y-4">
                  <RefreshCw className="w-12 h-12 text-amber-400 mx-auto animate-spin" />
                  <div>
                    <p className="text-white mb-2">Processing file...</p>
                    <Progress value={uploadProgress} className="h-2" />
                  </div>
                </div>
              ) : (
                <>
                  <Upload className="w-12 h-12 text-slate-400 mx-auto mb-4" />
                  <p className="text-white mb-2">Drag and drop your CSV file here</p>
                  <p className="text-sm text-slate-500 mb-4">or</p>
                  <Button variant="outline" className="border-slate-600">
                    Browse Files
                  </Button>
                </>
              )}
            </div>
            
            <Alert className="bg-blue-500/10 border-blue-500/30">
              <HelpCircle className="h-4 w-4 text-blue-400" />
              <AlertTitle className="text-blue-400">Supported Formats</AlertTitle>
              <AlertDescription className="text-slate-400">
                CSV files from JPMorgan, Bank of America, Wells Fargo, and other major banks.
                Required columns: Date, Description, Amount, Reference.
              </AlertDescription>
            </Alert>
          </div>
        </DialogContent>
      </Dialog>
      
      {/* Manual Match Dialog */}
      <Dialog open={showMatchDialog} onOpenChange={setShowMatchDialog}>
        <DialogContent className="bg-slate-800 border-slate-700 max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-white">Manual Match</DialogTitle>
            <DialogDescription className="text-slate-400">
              Select a payment to match with this bank transaction.
            </DialogDescription>
          </DialogHeader>
          {selectedTransaction && (
            <div className="space-y-4">
              <div className="bg-slate-700/30 rounded-lg p-4">
                <h4 className="text-sm text-slate-400 mb-2">Bank Transaction</h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div className="text-slate-400">Description</div>
                  <div className="text-white">{selectedTransaction.description}</div>
                  <div className="text-slate-400">Amount</div>
                  <div className={cn(
                    "font-mono font-medium",
                    selectedTransaction.amountCents < 0 ? 'text-red-400' : 'text-green-400'
                  )}>
                    {formatCurrency(selectedTransaction.amountCents)}
                  </div>
                  <div className="text-slate-400">Reference</div>
                  <div className="text-white font-mono">{selectedTransaction.bankReference}</div>
                </div>
              </div>
              
              <Separator className="bg-slate-700" />
              
              <div>
                <h4 className="text-sm text-slate-400 mb-2">Available Payments</h4>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {[
                    { id: 'pay-unmatched-1', recipient: 'Unmatched Payment 1', amount: -2880000000 },
                    { id: 'pay-unmatched-2', recipient: 'Unmatched Payment 2', amount: -420000000 },
                  ].map((payment) => (
                    <div
                      key={payment.id}
                      className="flex items-center justify-between p-3 bg-slate-700/30 rounded-lg hover:bg-slate-700/50 cursor-pointer"
                      onClick={() => handleManualMatch(selectedTransaction.id, payment.id)}
                    >
                      <div className="flex items-center gap-3">
                        <User className="w-4 h-4 text-blue-400" />
                        <span className="text-white">{payment.recipient}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-red-400">
                          {formatCurrency(payment.amount)}
                        </span>
                        <ArrowRight className="w-4 h-4 text-slate-400" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowMatchDialog(false)}>
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default BankReconciliation;
