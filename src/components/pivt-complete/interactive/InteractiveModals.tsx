/**
 * Interactive Modals - Reusable modal components for full platform interactivity
 */

import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, Check, AlertTriangle, Clock, DollarSign, User, FileText, 
  Building, Mail, Phone, CreditCard, Calendar, Edit2, Trash2,
  Download, Upload, Send, Eye, EyeOff, Copy, ExternalLink,
  ChevronRight, ChevronDown, Plus, Minus, Search, Filter
} from 'lucide-react';

// Base Modal Component
interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  showClose?: boolean;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  size = 'md',
  showClose = true,
}) => {
  const sizeClasses = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
    full: 'max-w-6xl',
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className={`bg-white rounded-2xl shadow-2xl w-full ${sizeClasses[size]} max-h-[90vh] overflow-hidden`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-black/5">
              <div>
                <h2 className="text-xl font-semibold text-black">{title}</h2>
                {subtitle && <p className="text-sm text-black/60 mt-1">{subtitle}</p>}
              </div>
              {showClose && (
                <button
                  onClick={onClose}
                  className="w-8 h-8 rounded-lg bg-black/5 flex items-center justify-center hover:bg-black/10 transition-colors"
                >
                  <X className="w-4 h-4 text-black/60" />
                </button>
              )}
            </div>
            {/* Content */}
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
              {children}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

// Confirmation Dialog
interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'warning' | 'info';
  loading?: boolean;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  variant = 'info',
  loading = false,
}) => {
  const variantStyles = {
    danger: { icon: AlertTriangle, color: '#FF3B30', bg: 'bg-red-50' },
    warning: { icon: AlertTriangle, color: '#FF9500', bg: 'bg-orange-50' },
    info: { icon: Check, color: '#007AFF', bg: 'bg-blue-50' },
  };

  const { icon: Icon, color, bg } = variantStyles[variant];

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} size="sm" showClose={false}>
      <div className="text-center">
        <div className={`w-16 h-16 rounded-full ${bg} flex items-center justify-center mx-auto mb-4`}>
          <Icon className="w-8 h-8" style={{ color }} />
        </div>
        <p className="text-black/70 mb-6">{message}</p>
        <div className="flex gap-3">
          <button
            onClick={onClose}
            disabled={loading}
            className="flex-1 px-4 py-3 rounded-xl bg-black/5 text-black/70 font-medium hover:bg-black/10 transition-colors disabled:opacity-50"
          >
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className="flex-1 px-4 py-3 rounded-xl text-white font-medium transition-colors disabled:opacity-50"
            style={{ backgroundColor: color }}
          >
            {loading ? 'Processing...' : confirmText}
          </button>
        </div>
      </div>
    </Modal>
  );
};

// Stakeholder Detail Modal
interface StakeholderDetailProps {
  isOpen: boolean;
  onClose: () => void;
  stakeholder: {
    id: string;
    name: string;
    role: string;
    email: string;
    phone?: string;
    company?: string;
    ownership?: number;
    amount?: number;
    status: string;
    kycStatus?: string;
    wireStatus?: string;
    bankAccount?: {
      bankName: string;
      accountLast4: string;
      routingNumber: string;
    };
    documents?: { name: string; status: string; date: string }[];
    timeline?: { action: string; date: string; user: string }[];
  } | null;
  onEdit?: () => void;
  onSendKYC?: () => void;
  onRequestWire?: () => void;
  formatAmount?: (n: number) => string;
}

export const StakeholderDetailModal: React.FC<StakeholderDetailProps> = ({
  isOpen,
  onClose,
  stakeholder,
  onEdit,
  onSendKYC,
  onRequestWire,
  formatAmount = (n) => `$${n.toLocaleString()}`,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'documents' | 'timeline'>('overview');
  const [showBankDetails, setShowBankDetails] = useState(false);

  if (!stakeholder) return null;

  const statusColors: Record<string, string> = {
    verified: '#00C853',
    pending: '#FF9500',
    blocked: '#FF3B30',
    ready: '#00C853',
    missing: '#FF3B30',
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={stakeholder.name} subtitle={stakeholder.role} size="lg">
      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-black/5 rounded-xl mb-6">
        {(['overview', 'documents', 'timeline'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === tab ? 'bg-white text-black shadow-sm' : 'text-black/60 hover:text-black'
            }`}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Status Cards */}
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-black/5 rounded-xl p-4">
              <p className="text-xs text-black/50 mb-1">Verification</p>
              <div className="flex items-center gap-2">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: statusColors[stakeholder.status] || '#8E8E93' }}
                />
                <span className="text-sm font-medium capitalize">{stakeholder.status}</span>
              </div>
            </div>
            <div className="bg-black/5 rounded-xl p-4">
              <p className="text-xs text-black/50 mb-1">KYC Status</p>
              <div className="flex items-center gap-2">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: statusColors[stakeholder.kycStatus || 'pending'] }}
                />
                <span className="text-sm font-medium capitalize">{stakeholder.kycStatus || 'Pending'}</span>
              </div>
            </div>
            <div className="bg-black/5 rounded-xl p-4">
              <p className="text-xs text-black/50 mb-1">Wire Status</p>
              <div className="flex items-center gap-2">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: statusColors[stakeholder.wireStatus || 'missing'] }}
                />
                <span className="text-sm font-medium capitalize">{stakeholder.wireStatus || 'Missing'}</span>
              </div>
            </div>
          </div>

          {/* Contact Info */}
          <div className="bg-black/5 rounded-xl p-4 space-y-3">
            <h3 className="text-sm font-medium text-black mb-3">Contact Information</h3>
            <div className="flex items-center gap-3">
              <Mail className="w-4 h-4 text-black/40" />
              <span className="text-sm text-black/70">{stakeholder.email}</span>
              <button className="ml-auto p-1 hover:bg-black/10 rounded">
                <Copy className="w-3 h-3 text-black/40" />
              </button>
            </div>
            {stakeholder.phone && (
              <div className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-black/40" />
                <span className="text-sm text-black/70">{stakeholder.phone}</span>
              </div>
            )}
            {stakeholder.company && (
              <div className="flex items-center gap-3">
                <Building className="w-4 h-4 text-black/40" />
                <span className="text-sm text-black/70">{stakeholder.company}</span>
              </div>
            )}
          </div>

          {/* Financial Info */}
          <div className="bg-black/5 rounded-xl p-4 space-y-3">
            <h3 className="text-sm font-medium text-black mb-3">Financial Details</h3>
            {stakeholder.ownership !== undefined && (
              <div className="flex items-center justify-between">
                <span className="text-sm text-black/60">Ownership</span>
                <span className="text-sm font-medium">{stakeholder.ownership}%</span>
              </div>
            )}
            {stakeholder.amount !== undefined && (
              <div className="flex items-center justify-between">
                <span className="text-sm text-black/60">Disbursement Amount</span>
                <span className="text-sm font-medium">{formatAmount(stakeholder.amount)}</span>
              </div>
            )}
          </div>

          {/* Bank Account */}
          {stakeholder.bankAccount && (
            <div className="bg-black/5 rounded-xl p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-medium text-black">Bank Account</h3>
                <button
                  onClick={() => setShowBankDetails(!showBankDetails)}
                  className="text-xs text-[#007AFF] font-medium"
                >
                  {showBankDetails ? 'Hide' : 'Show'} Details
                </button>
              </div>
              <div className="flex items-center gap-3">
                <CreditCard className="w-4 h-4 text-black/40" />
                <span className="text-sm text-black/70">
                  {stakeholder.bankAccount.bankName} ••••{stakeholder.bankAccount.accountLast4}
                </span>
                <span className="ml-auto px-2 py-0.5 bg-[#00C853]/10 text-[#00C853] text-xs rounded-full">
                  Verified
                </span>
              </div>
              {showBankDetails && (
                <div className="mt-3 pt-3 border-t border-black/10 text-sm text-black/60">
                  <p>Routing: {stakeholder.bankAccount.routingNumber}</p>
                </div>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3">
            {onEdit && (
              <button
                onClick={onEdit}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-black/5 text-black/70 font-medium hover:bg-black/10 transition-colors"
              >
                <Edit2 className="w-4 h-4" />
                Edit Details
              </button>
            )}
            {onSendKYC && stakeholder.kycStatus !== 'verified' && (
              <button
                onClick={onSendKYC}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#007AFF] text-white font-medium hover:bg-[#0066CC] transition-colors"
              >
                <Send className="w-4 h-4" />
                Send KYC Request
              </button>
            )}
            {onRequestWire && !stakeholder.bankAccount && (
              <button
                onClick={onRequestWire}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#00C853] text-white font-medium hover:bg-[#00A843] transition-colors"
              >
                <CreditCard className="w-4 h-4" />
                Request Wire Info
              </button>
            )}
          </div>
        </div>
      )}

      {/* Documents Tab */}
      {activeTab === 'documents' && (
        <div className="space-y-3">
          {stakeholder.documents?.length ? (
            stakeholder.documents.map((doc, i) => (
              <div key={i} className="flex items-center gap-3 p-3 bg-black/5 rounded-xl">
                <FileText className="w-5 h-5 text-black/40" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-black">{doc.name}</p>
                  <p className="text-xs text-black/50">{doc.date}</p>
                </div>
                <span
                  className="px-2 py-0.5 rounded-full text-xs font-medium"
                  style={{
                    backgroundColor: statusColors[doc.status] + '20',
                    color: statusColors[doc.status],
                  }}
                >
                  {doc.status}
                </span>
                <button className="p-2 hover:bg-black/10 rounded-lg">
                  <Download className="w-4 h-4 text-black/40" />
                </button>
              </div>
            ))
          ) : (
            <div className="text-center py-8 text-black/50">
              <FileText className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>No documents uploaded</p>
            </div>
          )}
          <button className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-black/10 text-black/50 hover:border-black/20 hover:text-black/70 transition-colors">
            <Upload className="w-4 h-4" />
            Upload Document
          </button>
        </div>
      )}

      {/* Timeline Tab */}
      {activeTab === 'timeline' && (
        <div className="space-y-4">
          {stakeholder.timeline?.length ? (
            stakeholder.timeline.map((event, i) => (
              <div key={i} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <div className="w-2 h-2 rounded-full bg-[#007AFF]" />
                  {i < (stakeholder.timeline?.length || 0) - 1 && (
                    <div className="w-0.5 h-full bg-black/10 mt-1" />
                  )}
                </div>
                <div className="flex-1 pb-4">
                  <p className="text-sm font-medium text-black">{event.action}</p>
                  <p className="text-xs text-black/50">
                    {event.date} • {event.user}
                  </p>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-8 text-black/50">
              <Clock className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>No activity yet</p>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
};

// Payment Detail Modal
interface PaymentDetailProps {
  isOpen: boolean;
  onClose: () => void;
  payment: {
    id: string;
    recipient: string;
    amount: number;
    status: string;
    type: string;
    date?: string;
    bankName?: string;
    accountLast4?: string;
    reference?: string;
    approvals?: { user: string; status: string; date: string }[];
  } | null;
  onApprove?: () => void;
  onReject?: () => void;
  onExecute?: () => void;
  formatAmount?: (n: number) => string;
}

export const PaymentDetailModal: React.FC<PaymentDetailProps> = ({
  isOpen,
  onClose,
  payment,
  onApprove,
  onReject,
  onExecute,
  formatAmount = (n) => `$${n.toLocaleString()}`,
}) => {
  if (!payment) return null;

  const statusColors: Record<string, string> = {
    pending: '#FF9500',
    approved: '#00C853',
    rejected: '#FF3B30',
    executed: '#007AFF',
    ready: '#00C853',
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Payment Details" subtitle={payment.recipient} size="md">
      <div className="space-y-6">
        {/* Amount */}
        <div className="text-center py-6 bg-black/5 rounded-xl">
          <p className="text-sm text-black/50 mb-1">Payment Amount</p>
          <p className="text-3xl font-bold text-black">{formatAmount(payment.amount)}</p>
          <span
            className="inline-block mt-2 px-3 py-1 rounded-full text-sm font-medium"
            style={{
              backgroundColor: statusColors[payment.status] + '20',
              color: statusColors[payment.status],
            }}
          >
            {payment.status.charAt(0).toUpperCase() + payment.status.slice(1)}
          </span>
        </div>

        {/* Details */}
        <div className="space-y-3">
          <div className="flex items-center justify-between py-2 border-b border-black/5">
            <span className="text-sm text-black/60">Payment Type</span>
            <span className="text-sm font-medium">{payment.type}</span>
          </div>
          {payment.bankName && (
            <div className="flex items-center justify-between py-2 border-b border-black/5">
              <span className="text-sm text-black/60">Bank</span>
              <span className="text-sm font-medium">{payment.bankName}</span>
            </div>
          )}
          {payment.accountLast4 && (
            <div className="flex items-center justify-between py-2 border-b border-black/5">
              <span className="text-sm text-black/60">Account</span>
              <span className="text-sm font-medium">••••{payment.accountLast4}</span>
            </div>
          )}
          {payment.reference && (
            <div className="flex items-center justify-between py-2 border-b border-black/5">
              <span className="text-sm text-black/60">Reference</span>
              <span className="text-sm font-medium font-mono">{payment.reference}</span>
            </div>
          )}
          {payment.date && (
            <div className="flex items-center justify-between py-2 border-b border-black/5">
              <span className="text-sm text-black/60">Date</span>
              <span className="text-sm font-medium">{payment.date}</span>
            </div>
          )}
        </div>

        {/* Approvals */}
        {payment.approvals && payment.approvals.length > 0 && (
          <div>
            <h3 className="text-sm font-medium text-black mb-3">Approval Chain</h3>
            <div className="space-y-2">
              {payment.approvals.map((approval, i) => (
                <div key={i} className="flex items-center gap-3 p-3 bg-black/5 rounded-lg">
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center"
                    style={{ backgroundColor: statusColors[approval.status] + '20' }}
                  >
                    {approval.status === 'approved' ? (
                      <Check className="w-4 h-4" style={{ color: statusColors[approval.status] }} />
                    ) : approval.status === 'rejected' ? (
                      <X className="w-4 h-4" style={{ color: statusColors[approval.status] }} />
                    ) : (
                      <Clock className="w-4 h-4" style={{ color: statusColors[approval.status] }} />
                    )}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-black">{approval.user}</p>
                    <p className="text-xs text-black/50">{approval.date}</p>
                  </div>
                  <span
                    className="text-xs font-medium capitalize"
                    style={{ color: statusColors[approval.status] }}
                  >
                    {approval.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3">
          {onReject && payment.status === 'pending' && (
            <button
              onClick={onReject}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#FF3B30]/10 text-[#FF3B30] font-medium hover:bg-[#FF3B30]/20 transition-colors"
            >
              <X className="w-4 h-4" />
              Reject
            </button>
          )}
          {onApprove && payment.status === 'pending' && (
            <button
              onClick={onApprove}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#00C853] text-white font-medium hover:bg-[#00A843] transition-colors"
            >
              <Check className="w-4 h-4" />
              Approve
            </button>
          )}
          {onExecute && payment.status === 'approved' && (
            <button
              onClick={onExecute}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#007AFF] text-white font-medium hover:bg-[#0066CC] transition-colors"
            >
              <DollarSign className="w-4 h-4" />
              Execute Payment
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
};

// Document Preview Modal
interface DocumentPreviewProps {
  isOpen: boolean;
  onClose: () => void;
  document: {
    id: string;
    name: string;
    type: string;
    size: string;
    uploadedBy: string;
    uploadedAt: string;
    status: string;
    previewUrl?: string;
  } | null;
  onDownload?: () => void;
  onDelete?: () => void;
  onApprove?: () => void;
}

export const DocumentPreviewModal: React.FC<DocumentPreviewProps> = ({
  isOpen,
  onClose,
  document,
  onDownload,
  onDelete,
  onApprove,
}) => {
  if (!document) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={document.name} subtitle={document.type} size="xl">
      <div className="space-y-6">
        {/* Preview Area */}
        <div className="aspect-[4/3] bg-black/5 rounded-xl flex items-center justify-center">
          {document.previewUrl ? (
            <img src={document.previewUrl} alt={document.name} className="max-w-full max-h-full object-contain" />
          ) : (
            <div className="text-center">
              <FileText className="w-16 h-16 mx-auto mb-3 text-black/20" />
              <p className="text-black/50">Preview not available</p>
            </div>
          )}
        </div>

        {/* Metadata */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-black/5 rounded-xl p-4">
            <p className="text-xs text-black/50 mb-1">File Size</p>
            <p className="text-sm font-medium">{document.size}</p>
          </div>
          <div className="bg-black/5 rounded-xl p-4">
            <p className="text-xs text-black/50 mb-1">Status</p>
            <p className="text-sm font-medium capitalize">{document.status}</p>
          </div>
          <div className="bg-black/5 rounded-xl p-4">
            <p className="text-xs text-black/50 mb-1">Uploaded By</p>
            <p className="text-sm font-medium">{document.uploadedBy}</p>
          </div>
          <div className="bg-black/5 rounded-xl p-4">
            <p className="text-xs text-black/50 mb-1">Uploaded At</p>
            <p className="text-sm font-medium">{document.uploadedAt}</p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          {onDelete && (
            <button
              onClick={onDelete}
              className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#FF3B30]/10 text-[#FF3B30] font-medium hover:bg-[#FF3B30]/20 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              Delete
            </button>
          )}
          {onDownload && (
            <button
              onClick={onDownload}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-black/5 text-black/70 font-medium hover:bg-black/10 transition-colors"
            >
              <Download className="w-4 h-4" />
              Download
            </button>
          )}
          {onApprove && document.status === 'pending' && (
            <button
              onClick={onApprove}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#00C853] text-white font-medium hover:bg-[#00A843] transition-colors"
            >
              <Check className="w-4 h-4" />
              Approve
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
};

// Quick Actions Menu
interface QuickAction {
  id: string;
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  variant?: 'default' | 'primary' | 'danger';
}

interface QuickActionsMenuProps {
  isOpen: boolean;
  onClose: () => void;
  actions: QuickAction[];
  position?: { x: number; y: number };
}

export const QuickActionsMenu: React.FC<QuickActionsMenuProps> = ({
  isOpen,
  onClose,
  actions,
  position,
}) => {
  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="fixed z-50 bg-white rounded-xl shadow-lg border border-black/5 py-2 min-w-[200px]"
        style={{
          left: position?.x || '50%',
          top: position?.y || '50%',
          transform: position ? 'none' : 'translate(-50%, -50%)',
        }}
      >
        {actions.map((action) => (
          <button
            key={action.id}
            onClick={() => {
              action.onClick();
              onClose();
            }}
            className={`w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-black/5 transition-colors ${
              action.variant === 'danger' ? 'text-[#FF3B30]' : action.variant === 'primary' ? 'text-[#007AFF]' : 'text-black/70'
            }`}
          >
            {action.icon}
            <span className="text-sm font-medium">{action.label}</span>
          </button>
        ))}
      </motion.div>
    </>
  );
};

// Toast Notification
interface ToastProps {
  message: string;
  type?: 'success' | 'error' | 'warning' | 'info';
  onClose: () => void;
}

export const Toast: React.FC<ToastProps> = ({ message, type = 'info', onClose }) => {
  const typeStyles = {
    success: { bg: 'bg-[#00C853]', icon: Check },
    error: { bg: 'bg-[#FF3B30]', icon: X },
    warning: { bg: 'bg-[#FF9500]', icon: AlertTriangle },
    info: { bg: 'bg-[#007AFF]', icon: Check },
  };

  const { bg, icon: Icon } = typeStyles[type];

  React.useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 50 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 50 }}
      className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-4 py-3 rounded-xl ${bg} text-white shadow-lg`}
    >
      <Icon className="w-5 h-5" />
      <span className="text-sm font-medium">{message}</span>
      <button onClick={onClose} className="ml-2 p-1 hover:bg-white/20 rounded">
        <X className="w-4 h-4" />
      </button>
    </motion.div>
  );
};

export default {
  Modal,
  ConfirmDialog,
  StakeholderDetailModal,
  PaymentDetailModal,
  DocumentPreviewModal,
  QuickActionsMenu,
  Toast,
};
