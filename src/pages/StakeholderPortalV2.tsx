import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Shield,
  User,
  Building,
  FileText,
  CreditCard,
  CheckCircle,
  AlertTriangle,
  Clock,
  Lock,
  Unlock,
  Upload,
  Download,
  Eye,
  EyeOff,
  ChevronRight,
  ArrowRight,
  Phone,
  Mail,
  Key,
  RefreshCw,
  AlertCircle,
  Check,
  X,
  Banknote,
  DollarSign,
  Calendar,
  Info,
} from 'lucide-react';

// Types
interface PortalSession {
  stakeholder_id: string;
  stakeholder_name: string;
  deal_name: string;
  deal_id: string;
  expected_payout: number;
  status: 'pending' | 'in_progress' | 'complete' | 'blocked';
  steps_completed: string[];
  blockers: string[];
}

interface TaxFormStatus {
  form_type: 'W-9' | 'W-8BEN' | 'W-8BEN-E' | null;
  status: 'not_started' | 'uploaded' | 'verified' | 'rejected';
  uploaded_at?: string;
  rejection_reason?: string;
}

interface WireInstructionStatus {
  status: 'not_started' | 'submitted' | 'pending_verification' | 'verified' | 'rejected';
  bank_name?: string;
  account_last4?: string;
  submitted_at?: string;
  verified_at?: string;
  rejection_reason?: string;
}

// Demo data
const DEMO_SESSION: PortalSession = {
  stakeholder_id: 'stk-sarah-chen',
  stakeholder_name: 'Sarah Chen',
  deal_name: 'TechCorp Acquisition',
  deal_id: 'deal-techcorp',
  expected_payout: 1847000000, // $18,470,000.00
  status: 'in_progress',
  steps_completed: ['identity_verified'],
  blockers: [],
};

const formatCurrency = (cents: number): string => {
  const dollars = cents / 100;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(dollars);
};

// OTP Input Component
const OTPInput: React.FC<{
  length?: number;
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
}> = ({ length = 6, value, onChange, onComplete }) => {
  const inputRefs = React.useRef<(HTMLInputElement | null)[]>([]);

  const handleChange = (index: number, char: string) => {
    if (!/^\d*$/.test(char)) return;
    
    const newValue = value.split('');
    newValue[index] = char;
    const joined = newValue.join('').slice(0, length);
    onChange(joined);

    if (char && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }

    if (joined.length === length && onComplete) {
      onComplete(joined);
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !value[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    onChange(pasted);
    if (pasted.length === length && onComplete) {
      onComplete(pasted);
    }
  };

  return (
    <div className="flex gap-2 justify-center">
      {Array.from({ length }).map((_, index) => (
        <input
          key={index}
          ref={(el) => (inputRefs.current[index] = el)}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={value[index] || ''}
          onChange={(e) => handleChange(index, e.target.value)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={handlePaste}
          className="w-12 h-14 text-center text-2xl font-bold bg-slate-800 border-2 border-slate-600 rounded-lg text-white focus:border-blue-500 focus:outline-none transition-colors"
        />
      ))}
    </div>
  );
};

// Step Card Component
const StepCard: React.FC<{
  step: number;
  title: string;
  description: string;
  status: 'complete' | 'current' | 'pending' | 'blocked';
  children?: React.ReactNode;
}> = ({ step, title, description, status, children }) => {
  const statusConfig = {
    complete: {
      bg: 'bg-green-500/10',
      border: 'border-green-500/30',
      icon: CheckCircle,
      iconColor: 'text-green-400',
      stepBg: 'bg-green-500',
    },
    current: {
      bg: 'bg-blue-500/10',
      border: 'border-blue-500/30',
      icon: ArrowRight,
      iconColor: 'text-blue-400',
      stepBg: 'bg-blue-500',
    },
    pending: {
      bg: 'bg-slate-800/50',
      border: 'border-slate-700',
      icon: Clock,
      iconColor: 'text-slate-400',
      stepBg: 'bg-slate-600',
    },
    blocked: {
      bg: 'bg-red-500/10',
      border: 'border-red-500/30',
      icon: AlertTriangle,
      iconColor: 'text-red-400',
      stepBg: 'bg-red-500',
    },
  };

  const config = statusConfig[status];
  const Icon = config.icon;

  return (
    <motion.div
      layout
      className={`${config.bg} border ${config.border} rounded-xl overflow-hidden`}
    >
      <div className="p-6">
        <div className="flex items-start gap-4">
          <div className={`w-10 h-10 ${config.stepBg} rounded-full flex items-center justify-center text-white font-bold flex-shrink-0`}>
            {status === 'complete' ? <Check className="w-5 h-5" /> : step}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-semibold text-white">{title}</h3>
              <Icon className={`w-5 h-5 ${config.iconColor}`} />
            </div>
            <p className="text-slate-400 mt-1">{description}</p>
          </div>
        </div>

        {status === 'current' && children && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="mt-6 pt-6 border-t border-slate-700"
          >
            {children}
          </motion.div>
        )}
      </div>
    </motion.div>
  );
};

// Tax Form Step Component
const TaxFormStep: React.FC<{
  onComplete: () => void;
}> = ({ onComplete }) => {
  const [formType, setFormType] = useState<'W-9' | 'W-8BEN' | 'W-8BEN-E' | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<string | null>(null);

  const handleUpload = async () => {
    setIsUploading(true);
    await new Promise(resolve => setTimeout(resolve, 1500));
    setUploadedFile('W-9_Sarah_Chen.pdf');
    setIsUploading(false);
  };

  return (
    <div className="space-y-6">
      {/* Form Type Selection */}
      <div>
        <label className="block text-slate-300 text-sm font-medium mb-3">
          Select your tax form type:
        </label>
        <div className="grid grid-cols-3 gap-3">
          {[
            { value: 'W-9', label: 'W-9', desc: 'US Person' },
            { value: 'W-8BEN', label: 'W-8BEN', desc: 'Foreign Individual' },
            { value: 'W-8BEN-E', label: 'W-8BEN-E', desc: 'Foreign Entity' },
          ].map((option) => (
            <button
              key={option.value}
              onClick={() => setFormType(option.value as any)}
              className={`p-4 rounded-lg border-2 transition-colors ${
                formType === option.value
                  ? 'bg-blue-500/20 border-blue-500 text-blue-400'
                  : 'bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-600'
              }`}
            >
              <div className="font-semibold">{option.label}</div>
              <div className="text-sm text-slate-500">{option.desc}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Upload Area */}
      {formType && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {!uploadedFile ? (
            <div
              onClick={handleUpload}
              className="border-2 border-dashed border-slate-600 rounded-lg p-8 text-center cursor-pointer hover:border-blue-500 transition-colors"
            >
              {isUploading ? (
                <div className="flex flex-col items-center">
                  <RefreshCw className="w-8 h-8 text-blue-400 animate-spin mb-3" />
                  <p className="text-slate-300">Uploading...</p>
                </div>
              ) : (
                <div className="flex flex-col items-center">
                  <Upload className="w-8 h-8 text-slate-400 mb-3" />
                  <p className="text-slate-300">Click to upload your {formType}</p>
                  <p className="text-slate-500 text-sm mt-1">PDF, PNG, or JPG (max 10MB)</p>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-4 p-4 bg-green-500/10 border border-green-500/30 rounded-lg">
              <CheckCircle className="w-6 h-6 text-green-400" />
              <div className="flex-1">
                <div className="text-white font-medium">{uploadedFile}</div>
                <div className="text-green-400 text-sm">Uploaded successfully</div>
              </div>
              <button
                onClick={() => setUploadedFile(null)}
                className="p-2 hover:bg-slate-700 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
          )}
        </motion.div>
      )}

      {/* Continue Button */}
      {uploadedFile && (
        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          onClick={onComplete}
          className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors text-white font-semibold"
        >
          Continue to Wire Instructions
          <ArrowRight className="w-5 h-5" />
        </motion.button>
      )}
    </div>
  );
};

// Wire Instructions Step Component
const WireInstructionsStep: React.FC<{
  onComplete: () => void;
}> = ({ onComplete }) => {
  const [formData, setFormData] = useState({
    bank_name: '',
    routing_number: '',
    account_number: '',
    account_holder_name: '',
    account_type: 'checking',
  });
  const [showAccountNumber, setShowAccountNumber] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.bank_name) newErrors.bank_name = 'Bank name is required';
    if (!formData.routing_number || formData.routing_number.length !== 9) {
      newErrors.routing_number = 'Valid 9-digit routing number required';
    }
    if (!formData.account_number || formData.account_number.length < 4) {
      newErrors.account_number = 'Valid account number required';
    }
    if (!formData.account_holder_name) {
      newErrors.account_holder_name = 'Account holder name is required';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    
    setIsSubmitting(true);
    await new Promise(resolve => setTimeout(resolve, 2000));
    setIsSubmitting(false);
    onComplete();
  };

  return (
    <div className="space-y-6">
      <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-lg">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-amber-400 font-medium">Important</p>
            <p className="text-slate-400 text-sm mt-1">
              Please ensure your wire instructions are accurate. Incorrect information may delay your payment.
              Your account details are encrypted and will only be used for this transaction.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <label className="block text-slate-300 text-sm font-medium mb-2">Bank Name</label>
          <input
            type="text"
            value={formData.bank_name}
            onChange={(e) => setFormData({ ...formData, bank_name: e.target.value })}
            placeholder="e.g., JPMorgan Chase"
            className={`w-full px-4 py-3 bg-slate-800 border rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 ${
              errors.bank_name ? 'border-red-500' : 'border-slate-700'
            }`}
          />
          {errors.bank_name && <p className="text-red-400 text-sm mt-1">{errors.bank_name}</p>}
        </div>

        <div>
          <label className="block text-slate-300 text-sm font-medium mb-2">Routing Number (ABA)</label>
          <input
            type="text"
            value={formData.routing_number}
            onChange={(e) => setFormData({ ...formData, routing_number: e.target.value.replace(/\D/g, '').slice(0, 9) })}
            placeholder="9 digits"
            className={`w-full px-4 py-3 bg-slate-800 border rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 font-mono ${
              errors.routing_number ? 'border-red-500' : 'border-slate-700'
            }`}
          />
          {errors.routing_number && <p className="text-red-400 text-sm mt-1">{errors.routing_number}</p>}
        </div>

        <div>
          <label className="block text-slate-300 text-sm font-medium mb-2">Account Number</label>
          <div className="relative">
            <input
              type={showAccountNumber ? 'text' : 'password'}
              value={formData.account_number}
              onChange={(e) => setFormData({ ...formData, account_number: e.target.value.replace(/\D/g, '') })}
              placeholder="Account number"
              className={`w-full px-4 py-3 pr-12 bg-slate-800 border rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 font-mono ${
                errors.account_number ? 'border-red-500' : 'border-slate-700'
              }`}
            />
            <button
              type="button"
              onClick={() => setShowAccountNumber(!showAccountNumber)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-300"
            >
              {showAccountNumber ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>
          {errors.account_number && <p className="text-red-400 text-sm mt-1">{errors.account_number}</p>}
        </div>

        <div className="col-span-2">
          <label className="block text-slate-300 text-sm font-medium mb-2">Account Holder Name</label>
          <input
            type="text"
            value={formData.account_holder_name}
            onChange={(e) => setFormData({ ...formData, account_holder_name: e.target.value })}
            placeholder="Name as it appears on account"
            className={`w-full px-4 py-3 bg-slate-800 border rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 ${
              errors.account_holder_name ? 'border-red-500' : 'border-slate-700'
            }`}
          />
          {errors.account_holder_name && <p className="text-red-400 text-sm mt-1">{errors.account_holder_name}</p>}
        </div>

        <div className="col-span-2">
          <label className="block text-slate-300 text-sm font-medium mb-2">Account Type</label>
          <div className="flex gap-4">
            {['checking', 'savings'].map((type) => (
              <label key={type} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="account_type"
                  value={type}
                  checked={formData.account_type === type}
                  onChange={(e) => setFormData({ ...formData, account_type: e.target.value })}
                  className="w-4 h-4"
                />
                <span className="text-slate-300 capitalize">{type}</span>
              </label>
            ))}
          </div>
        </div>
      </div>

      <button
        onClick={handleSubmit}
        disabled={isSubmitting}
        className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors text-white font-semibold disabled:opacity-50"
      >
        {isSubmitting ? (
          <>
            <RefreshCw className="w-5 h-5 animate-spin" />
            Submitting...
          </>
        ) : (
          <>
            <Lock className="w-5 h-5" />
            Submit Wire Instructions
          </>
        )}
      </button>
    </div>
  );
};

// OTP Verification Step Component
const OTPVerificationStep: React.FC<{
  onComplete: () => void;
}> = ({ onComplete }) => {
  const [otpValue, setOtpValue] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendCooldown]);

  const handleVerify = async (code: string) => {
    setIsVerifying(true);
    setError(null);
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Simulate verification (accept any 6-digit code for demo)
    if (code.length === 6) {
      onComplete();
    } else {
      setError('Invalid verification code');
    }
    setIsVerifying(false);
  };

  const handleResend = () => {
    setResendCooldown(60);
    // In real implementation, this would call the API
  };

  return (
    <div className="space-y-6 text-center">
      <div className="p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
        <div className="flex items-center justify-center gap-2 text-blue-400 mb-2">
          <Mail className="w-5 h-5" />
          <span className="font-medium">Verification Code Sent</span>
        </div>
        <p className="text-slate-400 text-sm">
          We've sent a 6-digit code to <span className="text-white">s***n@techcorp.com</span>
        </p>
      </div>

      <div>
        <label className="block text-slate-300 text-sm font-medium mb-4">
          Enter verification code:
        </label>
        <OTPInput
          value={otpValue}
          onChange={setOtpValue}
          onComplete={handleVerify}
        />
        {error && (
          <p className="text-red-400 text-sm mt-3">{error}</p>
        )}
      </div>

      <div className="flex items-center justify-center gap-2 text-slate-400 text-sm">
        <span>Didn't receive the code?</span>
        {resendCooldown > 0 ? (
          <span className="text-slate-500">Resend in {resendCooldown}s</span>
        ) : (
          <button
            onClick={handleResend}
            className="text-blue-400 hover:text-blue-300"
          >
            Resend Code
          </button>
        )}
      </div>

      <button
        onClick={() => handleVerify(otpValue)}
        disabled={otpValue.length !== 6 || isVerifying}
        className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors text-white font-semibold disabled:opacity-50"
      >
        {isVerifying ? (
          <>
            <RefreshCw className="w-5 h-5 animate-spin" />
            Verifying...
          </>
        ) : (
          <>
            <Check className="w-5 h-5" />
            Verify & Complete
          </>
        )}
      </button>
    </div>
  );
};

// Main Component
export const StakeholderPortalV2: React.FC = () => {
  const [session] = useState<PortalSession>(DEMO_SESSION);
  const [currentStep, setCurrentStep] = useState(2); // Start at tax form step
  const [isComplete, setIsComplete] = useState(false);

  const handleTaxFormComplete = () => {
    setCurrentStep(3);
  };

  const handleWireComplete = () => {
    setCurrentStep(4);
  };

  const handleOTPComplete = () => {
    setIsComplete(true);
  };

  if (isComplete) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-6">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="max-w-lg w-full bg-slate-800/50 border border-green-500/30 rounded-2xl p-8 text-center"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: 'spring' }}
            className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6"
          >
            <CheckCircle className="w-10 h-10 text-green-400" />
          </motion.div>
          
          <h1 className="text-2xl font-bold text-white mb-2">Submission Complete!</h1>
          <p className="text-slate-400 mb-6">
            Thank you, {session.stakeholder_name}. Your tax form and wire instructions have been submitted for verification.
          </p>

          <div className="p-4 bg-slate-700/50 rounded-lg mb-6">
            <div className="text-slate-400 text-sm mb-1">Expected Payout</div>
            <div className="text-2xl font-bold text-green-400">
              {formatCurrency(session.expected_payout)}
            </div>
          </div>

          <div className="p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
            <div className="flex items-start gap-3 text-left">
              <Info className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-blue-400 font-medium">What's Next?</p>
                <p className="text-slate-400 text-sm mt-1">
                  Our team will verify your information within 1-2 business days. 
                  You'll receive an email once your payment is ready to be processed.
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Header */}
      <header className="border-b border-slate-700 bg-slate-900/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                <Shield className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">PIVT</h1>
                <p className="text-slate-400 text-sm">Secure Stakeholder Portal</p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-white font-medium">{session.stakeholder_name}</div>
              <div className="text-slate-400 text-sm">{session.deal_name}</div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-6 py-8">
        {/* Payout Summary */}
        <div className="mb-8 p-6 bg-gradient-to-r from-green-500/10 to-emerald-500/10 border border-green-500/30 rounded-xl">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-slate-400 text-sm mb-1">Your Expected Payout</div>
              <div className="text-3xl font-bold text-green-400">
                {formatCurrency(session.expected_payout)}
              </div>
            </div>
            <div className="p-4 bg-green-500/20 rounded-full">
              <DollarSign className="w-8 h-8 text-green-400" />
            </div>
          </div>
        </div>

        {/* Progress Steps */}
        <div className="space-y-4">
          <StepCard
            step={1}
            title="Identity Verification"
            description="Your identity has been verified"
            status="complete"
          />

          <StepCard
            step={2}
            title="Tax Form"
            description="Upload your W-9 or W-8 tax form"
            status={currentStep === 2 ? 'current' : currentStep > 2 ? 'complete' : 'pending'}
          >
            <TaxFormStep onComplete={handleTaxFormComplete} />
          </StepCard>

          <StepCard
            step={3}
            title="Wire Instructions"
            description="Provide your bank account details for payment"
            status={currentStep === 3 ? 'current' : currentStep > 3 ? 'complete' : 'pending'}
          >
            <WireInstructionsStep onComplete={handleWireComplete} />
          </StepCard>

          <StepCard
            step={4}
            title="Verify & Confirm"
            description="Verify your submission with a one-time code"
            status={currentStep === 4 ? 'current' : currentStep > 4 ? 'complete' : 'pending'}
          >
            <OTPVerificationStep onComplete={handleOTPComplete} />
          </StepCard>
        </div>

        {/* Security Notice */}
        <div className="mt-8 p-4 bg-slate-800/50 border border-slate-700 rounded-lg">
          <div className="flex items-start gap-3">
            <Lock className="w-5 h-5 text-slate-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-slate-300 font-medium">Your information is secure</p>
              <p className="text-slate-500 text-sm mt-1">
                All data is encrypted using AES-256 encryption. Wire instructions are stored in a secure vault 
                and can only be accessed by authorized personnel for payment processing.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default StakeholderPortalV2;
