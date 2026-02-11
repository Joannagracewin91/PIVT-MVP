import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Shield,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  Search,
  Filter,
  Download,
  History,
  User,
  Building2,
  CreditCard,
  Landmark,
  FileText,
  ChevronRight,
  RefreshCw,
  Copy,
  ExternalLink,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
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
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

// Types
interface WireInstruction {
  id: string;
  recipientId: string;
  recipientName: string;
  recipientType: 'individual' | 'entity';
  beneficiaryName: string;
  bankName: string;
  accountLastFour: string;
  routingLastFour: string;
  paymentAmount: number;
  currency: string;
  verificationStatus: 'pending' | 'verified' | 'rejected' | 'expired';
  verifiedBy?: string;
  verifiedAt?: string;
  submittedAt: string;
  version: number;
  hasIntermediaryBank: boolean;
}

interface AccessLogEntry {
  id: string;
  userId: string;
  userName: string;
  accessType: 'view_masked' | 'view_full' | 'export' | 'verify' | 'reject';
  timestamp: string;
  ipAddress: string;
  reason?: string;
}

// Mock data
const mockWireInstructions: WireInstruction[] = [
  {
    id: 'wire-1',
    recipientId: 'rec-1',
    recipientName: 'Sarah Chen',
    recipientType: 'individual',
    beneficiaryName: 'Sarah Chen',
    bankName: 'JPMorgan Chase',
    accountLastFour: '4521',
    routingLastFour: '0021',
    paymentAmount: 35600000,
    currency: 'USD',
    verificationStatus: 'verified',
    verifiedBy: 'John Smith',
    verifiedAt: '2024-01-15T10:30:00Z',
    submittedAt: '2024-01-14T14:22:00Z',
    version: 1,
    hasIntermediaryBank: false,
  },
  {
    id: 'wire-2',
    recipientId: 'rec-2',
    recipientName: 'Michael Rodriguez',
    recipientType: 'individual',
    beneficiaryName: 'Michael Rodriguez',
    bankName: 'Bank of America',
    accountLastFour: '8834',
    routingLastFour: '0026',
    paymentAmount: 28800000,
    currency: 'USD',
    verificationStatus: 'pending',
    submittedAt: '2024-01-16T09:15:00Z',
    version: 1,
    hasIntermediaryBank: false,
  },
  {
    id: 'wire-3',
    recipientId: 'rec-3',
    recipientName: 'Apex Capital Partners',
    recipientType: 'entity',
    beneficiaryName: 'Apex Capital Partners LLC',
    bankName: 'Goldman Sachs',
    accountLastFour: '7712',
    routingLastFour: '0021',
    paymentAmount: 15200000,
    currency: 'USD',
    verificationStatus: 'verified',
    verifiedBy: 'Jane Doe',
    verifiedAt: '2024-01-15T16:45:00Z',
    submittedAt: '2024-01-14T11:30:00Z',
    version: 2,
    hasIntermediaryBank: true,
  },
  {
    id: 'wire-4',
    recipientId: 'rec-4',
    recipientName: 'TechVentures Fund II',
    recipientType: 'entity',
    beneficiaryName: 'TechVentures Fund II LP',
    bankName: 'Silicon Valley Bank',
    accountLastFour: '3345',
    routingLastFour: '1210',
    paymentAmount: 8500000,
    currency: 'USD',
    verificationStatus: 'rejected',
    submittedAt: '2024-01-13T08:00:00Z',
    version: 1,
    hasIntermediaryBank: false,
  },
  {
    id: 'wire-5',
    recipientId: 'rec-5',
    recipientName: 'James Wilson',
    recipientType: 'individual',
    beneficiaryName: 'James Wilson',
    bankName: 'Wells Fargo',
    accountLastFour: '9901',
    routingLastFour: '1200',
    paymentAmount: 4200000,
    currency: 'USD',
    verificationStatus: 'pending',
    submittedAt: '2024-01-16T11:00:00Z',
    version: 1,
    hasIntermediaryBank: false,
  },
];

const mockAccessLog: AccessLogEntry[] = [
  {
    id: 'log-1',
    userId: 'user-1',
    userName: 'John Smith',
    accessType: 'verify',
    timestamp: '2024-01-15T10:30:00Z',
    ipAddress: '192.168.1.100',
    reason: 'Verification of wire instructions',
  },
  {
    id: 'log-2',
    userId: 'user-2',
    userName: 'Jane Doe',
    accessType: 'view_full',
    timestamp: '2024-01-15T10:25:00Z',
    ipAddress: '192.168.1.101',
    reason: 'Pre-verification review',
  },
  {
    id: 'log-3',
    userId: 'user-1',
    userName: 'John Smith',
    accessType: 'view_masked',
    timestamp: '2024-01-15T10:20:00Z',
    ipAddress: '192.168.1.100',
  },
];

const WireVault: React.FC = () => {
  const [wireInstructions, setWireInstructions] = useState(mockWireInstructions);
  const [selectedWire, setSelectedWire] = useState<WireInstruction | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const [showFullDetails, setShowFullDetails] = useState(false);
  const [showAccessLog, setShowAccessLog] = useState(false);
  const [showVerifyDialog, setShowVerifyDialog] = useState(false);
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [verificationReason, setVerificationReason] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  
  const formatCurrency = (amount: number, currency: string = 'USD') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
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
  
  const getStatusBadge = (status: WireInstruction['verificationStatus']) => {
    switch (status) {
      case 'verified':
        return <Badge className="bg-green-500/20 text-green-400 border-green-500/30">Verified</Badge>;
      case 'pending':
        return <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30">Pending</Badge>;
      case 'rejected':
        return <Badge className="bg-red-500/20 text-red-400 border-red-500/30">Rejected</Badge>;
      case 'expired':
        return <Badge className="bg-slate-500/20 text-slate-400 border-slate-500/30">Expired</Badge>;
      default:
        return null;
    }
  };
  
  const filteredWires = wireInstructions.filter(wire => {
    const matchesSearch = wire.recipientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      wire.bankName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || wire.verificationStatus === statusFilter;
    return matchesSearch && matchesStatus;
  });
  
  const stats = {
    total: wireInstructions.length,
    verified: wireInstructions.filter(w => w.verificationStatus === 'verified').length,
    pending: wireInstructions.filter(w => w.verificationStatus === 'pending').length,
    rejected: wireInstructions.filter(w => w.verificationStatus === 'rejected').length,
  };
  
  const handleViewDetails = (wire: WireInstruction) => {
    setSelectedWire(wire);
    setShowDetails(true);
    setShowFullDetails(false);
    // Log access
    console.log('Access logged: view_masked', wire.id);
  };
  
  const handleViewFullDetails = () => {
    setShowFullDetails(true);
    // Log access
    console.log('Access logged: view_full', selectedWire?.id);
  };
  
  const handleVerify = () => {
    if (selectedWire) {
      setWireInstructions(prev => prev.map(w => 
        w.id === selectedWire.id 
          ? { ...w, verificationStatus: 'verified' as const, verifiedBy: 'Current User', verifiedAt: new Date().toISOString() }
          : w
      ));
      setShowVerifyDialog(false);
      setShowDetails(false);
      setVerificationReason('');
    }
  };
  
  const handleReject = () => {
    if (selectedWire) {
      setWireInstructions(prev => prev.map(w => 
        w.id === selectedWire.id 
          ? { ...w, verificationStatus: 'rejected' as const }
          : w
      ));
      setShowRejectDialog(false);
      setShowDetails(false);
      setRejectionReason('');
    }
  };
  
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-lg flex items-center justify-center">
              <Shield className="w-5 h-5 text-white" />
            </div>
            Wire Vault
          </h2>
          <p className="text-slate-400 mt-1">Secure wire instruction management with access logging</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="border-slate-600" onClick={() => setShowAccessLog(true)}>
            <History className="w-4 h-4 mr-2" />
            Access Log
          </Button>
          <Button variant="outline" className="border-slate-600">
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
        </div>
      </div>
      
      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        <Card className="bg-slate-800/50 border-slate-700">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-400">Total Instructions</p>
                <p className="text-2xl font-bold text-white">{stats.total}</p>
              </div>
              <Landmark className="w-8 h-8 text-slate-600" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-slate-800/50 border-slate-700">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-400">Verified</p>
                <p className="text-2xl font-bold text-green-400">{stats.verified}</p>
              </div>
              <CheckCircle2 className="w-8 h-8 text-green-500/30" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-slate-800/50 border-slate-700">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-400">Pending Review</p>
                <p className="text-2xl font-bold text-amber-400">{stats.pending}</p>
              </div>
              <Clock className="w-8 h-8 text-amber-500/30" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-slate-800/50 border-slate-700">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-400">Rejected</p>
                <p className="text-2xl font-bold text-red-400">{stats.rejected}</p>
              </div>
              <XCircle className="w-8 h-8 text-red-500/30" />
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Filters */}
      <Card className="bg-slate-800/50 border-slate-700">
        <CardContent className="p-4">
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Search by recipient or bank..."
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
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="verified">Verified</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>
      
      {/* Wire Instructions Table */}
      <Card className="bg-slate-800/50 border-slate-700">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="border-slate-700 hover:bg-transparent">
                <TableHead className="text-slate-400">Recipient</TableHead>
                <TableHead className="text-slate-400">Bank</TableHead>
                <TableHead className="text-slate-400">Account</TableHead>
                <TableHead className="text-slate-400">Amount</TableHead>
                <TableHead className="text-slate-400">Status</TableHead>
                <TableHead className="text-slate-400">Submitted</TableHead>
                <TableHead className="text-slate-400 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredWires.map((wire) => (
                <TableRow 
                  key={wire.id} 
                  className="border-slate-700 hover:bg-slate-700/30 cursor-pointer"
                  onClick={() => handleViewDetails(wire)}
                >
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        "w-8 h-8 rounded-full flex items-center justify-center",
                        wire.recipientType === 'individual' ? 'bg-blue-500/20' : 'bg-purple-500/20'
                      )}>
                        {wire.recipientType === 'individual' ? (
                          <User className="w-4 h-4 text-blue-400" />
                        ) : (
                          <Building2 className="w-4 h-4 text-purple-400" />
                        )}
                      </div>
                      <div>
                        <div className="font-medium text-white">{wire.recipientName}</div>
                        <div className="text-xs text-slate-500">{wire.beneficiaryName}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-slate-300">{wire.bankName}</TableCell>
                  <TableCell>
                    <div className="font-mono text-slate-300">
                      ••••{wire.accountLastFour}
                    </div>
                    <div className="text-xs text-slate-500">
                      Routing: ••••{wire.routingLastFour}
                    </div>
                  </TableCell>
                  <TableCell className="text-white font-medium">
                    {formatCurrency(wire.paymentAmount, wire.currency)}
                  </TableCell>
                  <TableCell>{getStatusBadge(wire.verificationStatus)}</TableCell>
                  <TableCell className="text-slate-400 text-sm">
                    {formatDate(wire.submittedAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleViewDetails(wire);
                      }}
                    >
                      <Eye className="w-4 h-4 mr-1" />
                      View
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      
      {/* Wire Details Dialog */}
      <Dialog open={showDetails} onOpenChange={setShowDetails}>
        <DialogContent className="bg-slate-800 border-slate-700 max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <Lock className="w-5 h-5 text-cyan-400" />
              Wire Instruction Details
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              {showFullDetails ? 'Full details visible - access logged' : 'Masked view - click to reveal full details'}
            </DialogDescription>
          </DialogHeader>
          
          {selectedWire && (
            <div className="space-y-6">
              {/* Recipient Info */}
              <div className="bg-slate-700/30 rounded-lg p-4 space-y-3">
                <h4 className="text-sm font-medium text-slate-400 uppercase tracking-wider">Recipient</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-xs text-slate-500">Name</div>
                    <div className="text-white">{selectedWire.recipientName}</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Type</div>
                    <div className="text-white capitalize">{selectedWire.recipientType}</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Payment Amount</div>
                    <div className="text-green-400 font-medium">
                      {formatCurrency(selectedWire.paymentAmount, selectedWire.currency)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Status</div>
                    {getStatusBadge(selectedWire.verificationStatus)}
                  </div>
                </div>
              </div>
              
              {/* Bank Info */}
              <div className="bg-slate-700/30 rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-medium text-slate-400 uppercase tracking-wider">Bank Details</h4>
                  {!showFullDetails && (
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={handleViewFullDetails}
                      className="border-cyan-500/50 text-cyan-400 hover:bg-cyan-500/10"
                    >
                      <Eye className="w-4 h-4 mr-1" />
                      Reveal Full Details
                    </Button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-xs text-slate-500">Beneficiary Name</div>
                    <div className="text-white">{selectedWire.beneficiaryName}</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Bank Name</div>
                    <div className="text-white">{selectedWire.bankName}</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Routing Number</div>
                    <div className="text-white font-mono">
                      {showFullDetails ? '021000021' : `•••••${selectedWire.routingLastFour}`}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Account Number</div>
                    <div className="text-white font-mono flex items-center gap-2">
                      {showFullDetails ? '123456784521' : `••••••••${selectedWire.accountLastFour}`}
                      {showFullDetails && (
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                                <Copy className="w-3 h-3" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Copy to clipboard</TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      )}
                    </div>
                  </div>
                </div>
                
                {selectedWire.hasIntermediaryBank && (
                  <>
                    <Separator className="bg-slate-600" />
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <div className="text-xs text-slate-500">Intermediary Bank</div>
                        <div className="text-white">Bank of New York Mellon</div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-500">Intermediary Routing</div>
                        <div className="text-white font-mono">
                          {showFullDetails ? '021000018' : '•••••0018'}
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
              
              {/* Verification Info */}
              {selectedWire.verificationStatus === 'verified' && (
                <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4">
                  <div className="flex items-center gap-2 text-green-400 mb-2">
                    <CheckCircle2 className="w-5 h-5" />
                    <span className="font-medium">Verified</span>
                  </div>
                  <div className="text-sm text-slate-400">
                    Verified by {selectedWire.verifiedBy} on {formatDate(selectedWire.verifiedAt!)}
                  </div>
                </div>
              )}
              
              {/* Action Buttons */}
              {selectedWire.verificationStatus === 'pending' && (
                <div className="flex justify-end gap-3">
                  <Button 
                    variant="outline" 
                    className="border-red-500/50 text-red-400 hover:bg-red-500/10"
                    onClick={() => setShowRejectDialog(true)}
                  >
                    <XCircle className="w-4 h-4 mr-2" />
                    Reject
                  </Button>
                  <Button 
                    className="bg-green-600 hover:bg-green-700"
                    onClick={() => setShowVerifyDialog(true)}
                  >
                    <CheckCircle2 className="w-4 h-4 mr-2" />
                    Verify
                  </Button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
      
      {/* Verify Confirmation Dialog */}
      <Dialog open={showVerifyDialog} onOpenChange={setShowVerifyDialog}>
        <DialogContent className="bg-slate-800 border-slate-700">
          <DialogHeader>
            <DialogTitle className="text-white">Verify Wire Instructions</DialogTitle>
            <DialogDescription className="text-slate-400">
              Confirm that you have verified the wire instructions for {selectedWire?.recipientName}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm text-slate-400">Verification Notes (Optional)</label>
              <Textarea
                value={verificationReason}
                onChange={(e) => setVerificationReason(e.target.value)}
                placeholder="Add any notes about the verification..."
                className="mt-1 bg-slate-700/50 border-slate-600 text-white"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowVerifyDialog(false)}>
              Cancel
            </Button>
            <Button className="bg-green-600 hover:bg-green-700" onClick={handleVerify}>
              <CheckCircle2 className="w-4 h-4 mr-2" />
              Confirm Verification
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Reject Dialog */}
      <Dialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
        <DialogContent className="bg-slate-800 border-slate-700">
          <DialogHeader>
            <DialogTitle className="text-white">Reject Wire Instructions</DialogTitle>
            <DialogDescription className="text-slate-400">
              Please provide a reason for rejecting the wire instructions.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm text-slate-400">Rejection Reason *</label>
              <Textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Explain why the wire instructions are being rejected..."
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
              disabled={!rejectionReason.trim()}
            >
              <XCircle className="w-4 h-4 mr-2" />
              Reject
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Access Log Dialog */}
      <Dialog open={showAccessLog} onOpenChange={setShowAccessLog}>
        <DialogContent className="bg-slate-800 border-slate-700 max-w-3xl">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <History className="w-5 h-5 text-cyan-400" />
              Wire Vault Access Log
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Complete audit trail of all wire instruction access
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-96 overflow-y-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-slate-700">
                  <TableHead className="text-slate-400">User</TableHead>
                  <TableHead className="text-slate-400">Action</TableHead>
                  <TableHead className="text-slate-400">IP Address</TableHead>
                  <TableHead className="text-slate-400">Timestamp</TableHead>
                  <TableHead className="text-slate-400">Reason</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {mockAccessLog.map((log) => (
                  <TableRow key={log.id} className="border-slate-700">
                    <TableCell className="text-white">{log.userName}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={cn(
                        log.accessType === 'verify' ? 'border-green-500/50 text-green-400' :
                        log.accessType === 'view_full' ? 'border-amber-500/50 text-amber-400' :
                        'border-slate-500/50 text-slate-400'
                      )}>
                        {log.accessType.replace('_', ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-slate-400 font-mono text-sm">{log.ipAddress}</TableCell>
                    <TableCell className="text-slate-400 text-sm">{formatDate(log.timestamp)}</TableCell>
                    <TableCell className="text-slate-400 text-sm">{log.reason || '-'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default WireVault;
