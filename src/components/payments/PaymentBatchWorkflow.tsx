import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Send,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  User,
  Users,
  Shield,
  Lock,
  FileText,
  Download,
  Eye,
  ChevronRight,
  ArrowRight,
  RefreshCw,
  Ban,
  Play,
  Pause,
  CheckCheck,
  UserCheck,
  Building2,
  DollarSign,
  Calendar,
  Hash,
  AlertCircle,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Checkbox } from '@/components/ui/checkbox';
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
  Alert,
  AlertDescription,
  AlertTitle,
} from '@/components/ui/alert';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

// Types
interface Payment {
  id: string;
  recipientName: string;
  recipientType: 'individual' | 'entity';
  amountCents: number;
  currency: string;
  bankName: string;
  accountLastFour: string;
  payoutType: string;
  status: 'pending' | 'approved' | 'released' | 'confirmed' | 'failed';
  hasBlockers: boolean;
  blockerCount?: number;
}

interface PaymentBatch {
  id: string;
  batchNumber: string;
  dealName: string;
  totalAmountCents: number;
  totalCount: number;
  currency: string;
  status: 'draft' | 'pending_approval' | 'approved' | 'released' | 'confirmed' | 'settled' | 'failed';
  createdBy: string;
  createdAt: string;
  approvedBy?: string;
  approvedAt?: string;
  releasedBy?: string;
  releasedAt?: string;
  payments: Payment[];
}

// Mock data
const mockBatch: PaymentBatch = {
  id: 'batch-1',
  batchNumber: 'PAY-2024-001',
  dealName: 'TechCorp Acquisition',
  totalAmountCents: 9260000000, // $92.6M
  totalCount: 12,
  currency: 'USD',
  status: 'pending_approval',
  createdBy: 'John Smith',
  createdAt: '2024-01-16T10:30:00Z',
  payments: [
    {
      id: 'pay-1',
      recipientName: 'Sarah Chen',
      recipientType: 'individual',
      amountCents: 3560000000,
      currency: 'USD',
      bankName: 'JPMorgan Chase',
      accountLastFour: '4521',
      payoutType: 'Common Distribution',
      status: 'pending',
      hasBlockers: false,
    },
    {
      id: 'pay-2',
      recipientName: 'Michael Rodriguez',
      recipientType: 'individual',
      amountCents: 2880000000,
      currency: 'USD',
      bankName: 'Bank of America',
      accountLastFour: '8834',
      payoutType: 'Common Distribution',
      status: 'pending',
      hasBlockers: true,
      blockerCount: 1,
    },
    {
      id: 'pay-3',
      recipientName: 'Apex Capital Partners',
      recipientType: 'entity',
      amountCents: 1520000000,
      currency: 'USD',
      bankName: 'Goldman Sachs',
      accountLastFour: '7712',
      payoutType: 'Preferred Distribution',
      status: 'pending',
      hasBlockers: false,
    },
    {
      id: 'pay-4',
      recipientName: 'TechVentures Fund II',
      recipientType: 'entity',
      amountCents: 850000000,
      currency: 'USD',
      bankName: 'Silicon Valley Bank',
      accountLastFour: '3345',
      payoutType: 'Preferred Distribution',
      status: 'pending',
      hasBlockers: false,
    },
    {
      id: 'pay-5',
      recipientName: 'James Wilson',
      recipientType: 'individual',
      amountCents: 420000000,
      currency: 'USD',
      bankName: 'Wells Fargo',
      accountLastFour: '9901',
      payoutType: 'Common Distribution',
      status: 'pending',
      hasBlockers: false,
    },
    {
      id: 'pay-6',
      recipientName: 'Goldman Sachs',
      recipientType: 'entity',
      amountCents: 30000000,
      currency: 'USD',
      bankName: 'Goldman Sachs',
      accountLastFour: '1122',
      payoutType: 'Transaction Fee',
      status: 'pending',
      hasBlockers: false,
    },
  ],
};

const currentUser = {
  id: 'user-2',
  name: 'Jane Doe',
  role: 'finance',
};

const PaymentBatchWorkflow: React.FC = () => {
  const [batch, setBatch] = useState<PaymentBatch>(mockBatch);
  const [selectedPayments, setSelectedPayments] = useState<Set<string>>(new Set());
  const [showApproveDialog, setShowApproveDialog] = useState(false);
  const [showReleaseDialog, setShowReleaseDialog] = useState(false);
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [approvalNotes, setApprovalNotes] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  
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
      hour: '2-digit',
      minute: '2-digit',
    });
  };
  
  // Workflow stages
  const stages = [
    { id: 'draft', label: 'Draft', icon: FileText },
    { id: 'pending_approval', label: 'Pending Approval', icon: Clock },
    { id: 'approved', label: 'Approved', icon: CheckCircle2 },
    { id: 'released', label: 'Released', icon: Send },
    { id: 'confirmed', label: 'Confirmed', icon: CheckCheck },
  ];
  
  const currentStageIndex = stages.findIndex(s => s.id === batch.status);
  
  const getStatusBadge = (status: PaymentBatch['status']) => {
    switch (status) {
      case 'draft':
        return <Badge className="bg-slate-500/20 text-slate-400">Draft</Badge>;
      case 'pending_approval':
        return <Badge className="bg-amber-500/20 text-amber-400">Pending Approval</Badge>;
      case 'approved':
        return <Badge className="bg-blue-500/20 text-blue-400">Approved</Badge>;
      case 'released':
        return <Badge className="bg-purple-500/20 text-purple-400">Released</Badge>;
      case 'confirmed':
        return <Badge className="bg-green-500/20 text-green-400">Confirmed</Badge>;
      case 'settled':
        return <Badge className="bg-green-500/20 text-green-400">Settled</Badge>;
      case 'failed':
        return <Badge className="bg-red-500/20 text-red-400">Failed</Badge>;
      default:
        return null;
    }
  };
  
  const canApprove = batch.status === 'pending_approval' && batch.createdBy !== currentUser.name;
  const canRelease = batch.status === 'approved' && batch.approvedBy !== currentUser.name;
  const hasBlockers = batch.payments.some(p => p.hasBlockers);
  
  const handleApprove = async () => {
    setIsProcessing(true);
    await new Promise(resolve => setTimeout(resolve, 1500));
    setBatch(prev => ({
      ...prev,
      status: 'approved',
      approvedBy: currentUser.name,
      approvedAt: new Date().toISOString(),
    }));
    setIsProcessing(false);
    setShowApproveDialog(false);
    setApprovalNotes('');
  };
  
  const handleRelease = async () => {
    setIsProcessing(true);
    await new Promise(resolve => setTimeout(resolve, 2000));
    setBatch(prev => ({
      ...prev,
      status: 'released',
      releasedBy: currentUser.name,
      releasedAt: new Date().toISOString(),
      payments: prev.payments.map(p => ({ ...p, status: 'released' as const })),
    }));
    setIsProcessing(false);
    setShowReleaseDialog(false);
  };
  
  const handleReject = async () => {
    setIsProcessing(true);
    await new Promise(resolve => setTimeout(resolve, 1000));
    setBatch(prev => ({
      ...prev,
      status: 'draft',
    }));
    setIsProcessing(false);
    setShowRejectDialog(false);
    setRejectionReason('');
  };
  
  const togglePaymentSelection = (paymentId: string) => {
    setSelectedPayments(prev => {
      const next = new Set(prev);
      if (next.has(paymentId)) {
        next.delete(paymentId);
      } else {
        next.add(paymentId);
      }
      return next;
    });
  };
  
  const toggleAllPayments = () => {
    if (selectedPayments.size === batch.payments.length) {
      setSelectedPayments(new Set());
    } else {
      setSelectedPayments(new Set(batch.payments.map(p => p.id)));
    }
  };
  
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-violet-500 to-purple-600 rounded-lg flex items-center justify-center">
              <Send className="w-5 h-5 text-white" />
            </div>
            Payment Batch
          </h2>
          <p className="text-slate-400 mt-1">{batch.batchNumber} • {batch.dealName}</p>
        </div>
        <div className="flex items-center gap-2">
          {getStatusBadge(batch.status)}
        </div>
      </div>
      
      {/* Workflow Progress */}
      <Card className="bg-slate-800/50 border-slate-700">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            {stages.map((stage, index) => {
              const isCompleted = index < currentStageIndex;
              const isCurrent = index === currentStageIndex;
              const Icon = stage.icon;
              
              return (
                <React.Fragment key={stage.id}>
                  <div className="flex flex-col items-center">
                    <div
                      className={cn(
                        'w-12 h-12 rounded-full flex items-center justify-center transition-all',
                        isCompleted
                          ? 'bg-green-500 text-white'
                          : isCurrent
                          ? 'bg-violet-500 text-white ring-4 ring-violet-500/30'
                          : 'bg-slate-700 text-slate-500'
                      )}
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="w-6 h-6" />
                      ) : (
                        <Icon className="w-6 h-6" />
                      )}
                    </div>
                    <span
                      className={cn(
                        'mt-2 text-sm font-medium',
                        isCompleted || isCurrent ? 'text-white' : 'text-slate-500'
                      )}
                    >
                      {stage.label}
                    </span>
                    {stage.id === 'pending_approval' && batch.createdBy && (
                      <span className="text-xs text-slate-500">by {batch.createdBy}</span>
                    )}
                    {stage.id === 'approved' && batch.approvedBy && (
                      <span className="text-xs text-slate-500">by {batch.approvedBy}</span>
                    )}
                    {stage.id === 'released' && batch.releasedBy && (
                      <span className="text-xs text-slate-500">by {batch.releasedBy}</span>
                    )}
                  </div>
                  {index < stages.length - 1 && (
                    <div
                      className={cn(
                        'flex-1 h-1 mx-4 rounded-full',
                        index < currentStageIndex ? 'bg-green-500' : 'bg-slate-700'
                      )}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </CardContent>
      </Card>
      
      {/* Four-Eyes Warning */}
      {batch.status === 'pending_approval' && batch.createdBy === currentUser.name && (
        <Alert className="bg-amber-500/10 border-amber-500/30">
          <Shield className="h-4 w-4 text-amber-400" />
          <AlertTitle className="text-amber-400">Four-Eyes Principle</AlertTitle>
          <AlertDescription className="text-slate-400">
            You created this batch and cannot approve it. Another authorized user must approve before release.
          </AlertDescription>
        </Alert>
      )}
      
      {batch.status === 'approved' && batch.approvedBy === currentUser.name && (
        <Alert className="bg-amber-500/10 border-amber-500/30">
          <Shield className="h-4 w-4 text-amber-400" />
          <AlertTitle className="text-amber-400">Four-Eyes Principle</AlertTitle>
          <AlertDescription className="text-slate-400">
            You approved this batch and cannot release it. Another authorized user must release the payments.
          </AlertDescription>
        </Alert>
      )}
      
      {/* Blockers Warning */}
      {hasBlockers && (
        <Alert className="bg-red-500/10 border-red-500/30">
          <AlertCircle className="h-4 w-4 text-red-400" />
          <AlertTitle className="text-red-400">Payment Blockers Detected</AlertTitle>
          <AlertDescription className="text-slate-400">
            Some payments have unresolved blockers. These must be resolved before the batch can be released.
          </AlertDescription>
        </Alert>
      )}
      
      {/* Batch Summary */}
      <div className="grid grid-cols-4 gap-4">
        <Card className="bg-slate-800/50 border-slate-700">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-400">Total Amount</p>
                <p className="text-2xl font-bold text-white">{formatCurrency(batch.totalAmountCents)}</p>
              </div>
              <DollarSign className="w-8 h-8 text-slate-600" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-slate-800/50 border-slate-700">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-400">Payments</p>
                <p className="text-2xl font-bold text-white">{batch.totalCount}</p>
              </div>
              <Hash className="w-8 h-8 text-slate-600" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-slate-800/50 border-slate-700">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-400">Created</p>
                <p className="text-lg font-medium text-white">{formatDate(batch.createdAt)}</p>
              </div>
              <Calendar className="w-8 h-8 text-slate-600" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-slate-800/50 border-slate-700">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-400">Blockers</p>
                <p className={cn(
                  "text-2xl font-bold",
                  hasBlockers ? 'text-red-400' : 'text-green-400'
                )}>
                  {batch.payments.filter(p => p.hasBlockers).length}
                </p>
              </div>
              {hasBlockers ? (
                <AlertCircle className="w-8 h-8 text-red-500/30" />
              ) : (
                <CheckCircle2 className="w-8 h-8 text-green-500/30" />
              )}
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Payments Table */}
      <Card className="bg-slate-800/50 border-slate-700">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-white">Payments in Batch</CardTitle>
            <Button variant="outline" className="border-slate-600">
              <Download className="w-4 h-4 mr-2" />
              Export CSV
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="border-slate-700 hover:bg-transparent">
                <TableHead className="w-12">
                  <Checkbox
                    checked={selectedPayments.size === batch.payments.length}
                    onCheckedChange={toggleAllPayments}
                  />
                </TableHead>
                <TableHead className="text-slate-400">Recipient</TableHead>
                <TableHead className="text-slate-400">Bank</TableHead>
                <TableHead className="text-slate-400">Type</TableHead>
                <TableHead className="text-slate-400 text-right">Amount</TableHead>
                <TableHead className="text-slate-400">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {batch.payments.map((payment) => (
                <TableRow key={payment.id} className="border-slate-700 hover:bg-slate-700/30">
                  <TableCell>
                    <Checkbox
                      checked={selectedPayments.has(payment.id)}
                      onCheckedChange={() => togglePaymentSelection(payment.id)}
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        "w-8 h-8 rounded-full flex items-center justify-center",
                        payment.recipientType === 'individual' ? 'bg-blue-500/20' : 'bg-purple-500/20'
                      )}>
                        {payment.recipientType === 'individual' ? (
                          <User className="w-4 h-4 text-blue-400" />
                        ) : (
                          <Building2 className="w-4 h-4 text-purple-400" />
                        )}
                      </div>
                      <div>
                        <div className="font-medium text-white">{payment.recipientName}</div>
                        {payment.hasBlockers && (
                          <div className="flex items-center gap-1 text-xs text-red-400">
                            <AlertCircle className="w-3 h-3" />
                            {payment.blockerCount} blocker{payment.blockerCount !== 1 ? 's' : ''}
                          </div>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-slate-300">{payment.bankName}</div>
                    <div className="text-xs text-slate-500 font-mono">••••{payment.accountLastFour}</div>
                  </TableCell>
                  <TableCell className="text-slate-400">{payment.payoutType}</TableCell>
                  <TableCell className="text-right font-mono text-white">
                    {formatCurrency(payment.amountCents)}
                  </TableCell>
                  <TableCell>
                    {payment.hasBlockers ? (
                      <Badge className="bg-red-500/20 text-red-400">Blocked</Badge>
                    ) : payment.status === 'released' ? (
                      <Badge className="bg-purple-500/20 text-purple-400">Released</Badge>
                    ) : payment.status === 'confirmed' ? (
                      <Badge className="bg-green-500/20 text-green-400">Confirmed</Badge>
                    ) : (
                      <Badge className="bg-slate-500/20 text-slate-400">Pending</Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      
      {/* Action Buttons */}
      <div className="flex justify-end gap-3">
        {batch.status === 'pending_approval' && (
          <>
            <Button
              variant="outline"
              className="border-red-500/50 text-red-400 hover:bg-red-500/10"
              onClick={() => setShowRejectDialog(true)}
            >
              <XCircle className="w-4 h-4 mr-2" />
              Reject
            </Button>
            <Button
              className="bg-blue-600 hover:bg-blue-700"
              onClick={() => setShowApproveDialog(true)}
              disabled={!canApprove}
            >
              <CheckCircle2 className="w-4 h-4 mr-2" />
              Approve Batch
            </Button>
          </>
        )}
        {batch.status === 'approved' && (
          <Button
            className="bg-violet-600 hover:bg-violet-700"
            onClick={() => setShowReleaseDialog(true)}
            disabled={!canRelease || hasBlockers}
          >
            <Send className="w-4 h-4 mr-2" />
            Release Payments
          </Button>
        )}
        {batch.status === 'released' && (
          <Button className="bg-green-600 hover:bg-green-700" disabled>
            <CheckCheck className="w-4 h-4 mr-2" />
            Awaiting Bank Confirmation
          </Button>
        )}
      </div>
      
      {/* Approve Dialog */}
      <Dialog open={showApproveDialog} onOpenChange={setShowApproveDialog}>
        <DialogContent className="bg-slate-800 border-slate-700">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-blue-400" />
              Approve Payment Batch
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              You are approving {batch.totalCount} payments totaling {formatCurrency(batch.totalAmountCents)}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Alert className="bg-blue-500/10 border-blue-500/30">
              <Shield className="h-4 w-4 text-blue-400" />
              <AlertDescription className="text-slate-400">
                By approving, you confirm that you have reviewed all payment details and wire instructions.
                A different authorized user will need to release the payments.
              </AlertDescription>
            </Alert>
            <div>
              <label className="text-sm text-slate-400">Approval Notes (Optional)</label>
              <Textarea
                value={approvalNotes}
                onChange={(e) => setApprovalNotes(e.target.value)}
                placeholder="Add any notes about this approval..."
                className="mt-1 bg-slate-700/50 border-slate-600 text-white"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowApproveDialog(false)}>
              Cancel
            </Button>
            <Button
              className="bg-blue-600 hover:bg-blue-700"
              onClick={handleApprove}
              disabled={isProcessing}
            >
              {isProcessing ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                  Confirm Approval
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Release Dialog */}
      <Dialog open={showReleaseDialog} onOpenChange={setShowReleaseDialog}>
        <DialogContent className="bg-slate-800 border-slate-700">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <Send className="w-5 h-5 text-violet-400" />
              Release Payments
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              You are about to release {batch.totalCount} payments totaling {formatCurrency(batch.totalAmountCents)}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Alert className="bg-amber-500/10 border-amber-500/30">
              <AlertTriangle className="h-4 w-4 text-amber-400" />
              <AlertTitle className="text-amber-400">Final Step - Irreversible</AlertTitle>
              <AlertDescription className="text-slate-400">
                Once released, payments will be sent to the bank for processing. This action cannot be undone.
              </AlertDescription>
            </Alert>
            <div className="bg-slate-700/30 rounded-lg p-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Created by</span>
                <span className="text-white">{batch.createdBy}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Approved by</span>
                <span className="text-white">{batch.approvedBy}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Released by</span>
                <span className="text-white">{currentUser.name} (You)</span>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowReleaseDialog(false)}>
              Cancel
            </Button>
            <Button
              className="bg-violet-600 hover:bg-violet-700"
              onClick={handleRelease}
              disabled={isProcessing}
            >
              {isProcessing ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  Releasing...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 mr-2" />
                  Release Payments
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Reject Dialog */}
      <Dialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
        <DialogContent className="bg-slate-800 border-slate-700">
          <DialogHeader>
            <DialogTitle className="text-white">Reject Payment Batch</DialogTitle>
            <DialogDescription className="text-slate-400">
              Please provide a reason for rejecting this batch.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm text-slate-400">Rejection Reason *</label>
              <Textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Explain why this batch is being rejected..."
                className="mt-1 bg-slate-700/50 border-slate-600 text-white"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRejectDialog(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleReject}
              disabled={!rejectionReason.trim() || isProcessing}
            >
              {isProcessing ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4 mr-2" />
                  Reject Batch
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PaymentBatchWorkflow;
