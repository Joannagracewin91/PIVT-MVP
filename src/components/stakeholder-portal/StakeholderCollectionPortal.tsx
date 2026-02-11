/**
 * PIVT Stakeholder Collection Portal
 * External-facing forms for collecting wire instructions with built-in validation
 */

import React, { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Building,
  CreditCard,
  User,
  Mail,
  Phone,
  MapPin,
  Shield,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Lock,
  Eye,
  EyeOff,
  HelpCircle,
  ChevronRight,
  ChevronLeft,
  FileText,
  Upload,
  X,
  Info,
  AlertCircle,
} from 'lucide-react';

// Validation types
interface ValidationResult {
  valid: boolean;
  message?: string;
  warning?: string;
}

// Form data types
interface WireInstructionsData {
  // Personal Info
  legalName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  taxId: string;
  
  // Bank Info
  bankName: string;
  accountType: 'checking' | 'savings';
  accountNumber: string;
  confirmAccountNumber: string;
  routingNumber: string;
  swiftCode?: string;
  
  // Additional
  specialInstructions?: string;
  
  // Verification
  acceptedTerms: boolean;
  certifyAccuracy: boolean;
}

// US Bank Routing Number validation
function validateRoutingNumber(routing: string): ValidationResult {
  // Remove any non-digit characters
  const cleaned = routing.replace(/\D/g, '');
  
  if (cleaned.length !== 9) {
    return { valid: false, message: 'Routing number must be 9 digits' };
  }
  
  // ABA routing number checksum validation
  // Formula: 3(d1 + d4 + d7) + 7(d2 + d5 + d8) + (d3 + d6 + d9) mod 10 = 0
  const digits = cleaned.split('').map(Number);
  const checksum = 
    3 * (digits[0] + digits[3] + digits[6]) +
    7 * (digits[1] + digits[4] + digits[7]) +
    (digits[2] + digits[5] + digits[8]);
  
  if (checksum % 10 !== 0) {
    return { valid: false, message: 'Invalid routing number checksum' };
  }
  
  // Check Federal Reserve routing symbol (first two digits)
  const fedSymbol = parseInt(cleaned.substring(0, 2));
  const validRanges = [
    [0, 12], [21, 32], [61, 72], [80, 80]
  ];
  
  const inValidRange = validRanges.some(([min, max]) => fedSymbol >= min && fedSymbol <= max);
  if (!inValidRange) {
    return { valid: false, message: 'Invalid Federal Reserve routing symbol' };
  }
  
  return { valid: true };
}

// Account number validation
function validateAccountNumber(account: string): ValidationResult {
  const cleaned = account.replace(/\D/g, '');
  
  if (cleaned.length < 4) {
    return { valid: false, message: 'Account number is too short' };
  }
  
  if (cleaned.length > 17) {
    return { valid: false, message: 'Account number is too long' };
  }
  
  return { valid: true };
}

// Email validation
function validateEmail(email: string): ValidationResult {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  
  if (!emailRegex.test(email)) {
    return { valid: false, message: 'Please enter a valid email address' };
  }
  
  return { valid: true };
}

// Phone validation
function validatePhone(phone: string): ValidationResult {
  const cleaned = phone.replace(/\D/g, '');
  
  if (cleaned.length < 10) {
    return { valid: false, message: 'Please enter a valid phone number' };
  }
  
  return { valid: true };
}

// Tax ID validation (SSN or EIN)
function validateTaxId(taxId: string): ValidationResult {
  const cleaned = taxId.replace(/\D/g, '');
  
  if (cleaned.length !== 9) {
    return { valid: false, message: 'Tax ID must be 9 digits (SSN or EIN)' };
  }
  
  // Basic SSN validation (not 000, 666, or 900-999 in first 3 digits)
  const firstThree = parseInt(cleaned.substring(0, 3));
  if (firstThree === 0 || firstThree === 666 || (firstThree >= 900 && firstThree <= 999)) {
    return { valid: false, message: 'Invalid Tax ID format' };
  }
  
  return { valid: true };
}

// ZIP code validation
function validateZipCode(zip: string): ValidationResult {
  const zipRegex = /^\d{5}(-\d{4})?$/;
  
  if (!zipRegex.test(zip)) {
    return { valid: false, message: 'Please enter a valid ZIP code' };
  }
  
  return { valid: true };
}

// SWIFT code validation
function validateSwiftCode(swift: string): ValidationResult {
  if (!swift) return { valid: true }; // Optional field
  
  const swiftRegex = /^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/;
  
  if (!swiftRegex.test(swift.toUpperCase())) {
    return { valid: false, message: 'Invalid SWIFT/BIC code format' };
  }
  
  return { valid: true };
}

// Form step configuration
const formSteps = [
  { id: 'personal', title: 'Personal Information', icon: User },
  { id: 'bank', title: 'Bank Details', icon: Building },
  { id: 'review', title: 'Review & Submit', icon: CheckCircle2 },
];

// Input field component
interface FormFieldProps {
  label: string;
  name: string;
  type?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  validation?: ValidationResult;
  helpText?: string;
  icon?: React.ElementType;
  mask?: 'phone' | 'ssn' | 'routing' | 'account';
  showToggle?: boolean;
}

const FormField: React.FC<FormFieldProps> = ({
  label,
  name,
  type = 'text',
  value,
  onChange,
  placeholder,
  required = false,
  validation,
  helpText,
  icon: Icon,
  mask,
  showToggle = false,
}) => {
  const [showValue, setShowValue] = useState(type !== 'password');
  const [touched, setTouched] = useState(false);
  
  // Apply input mask
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let newValue = e.target.value;
    
    if (mask === 'phone') {
      newValue = newValue.replace(/\D/g, '').slice(0, 10);
      if (newValue.length >= 6) {
        newValue = `(${newValue.slice(0, 3)}) ${newValue.slice(3, 6)}-${newValue.slice(6)}`;
      } else if (newValue.length >= 3) {
        newValue = `(${newValue.slice(0, 3)}) ${newValue.slice(3)}`;
      }
    } else if (mask === 'ssn') {
      newValue = newValue.replace(/\D/g, '').slice(0, 9);
      if (newValue.length >= 5) {
        newValue = `${newValue.slice(0, 3)}-${newValue.slice(3, 5)}-${newValue.slice(5)}`;
      } else if (newValue.length >= 3) {
        newValue = `${newValue.slice(0, 3)}-${newValue.slice(3)}`;
      }
    } else if (mask === 'routing') {
      newValue = newValue.replace(/\D/g, '').slice(0, 9);
    } else if (mask === 'account') {
      newValue = newValue.replace(/\D/g, '').slice(0, 17);
    }
    
    onChange(newValue);
  };
  
  const showError = touched && validation && !validation.valid;
  const showWarning = touched && validation?.warning;
  
  return (
    <div className="space-y-1.5">
      <label className="flex items-center gap-2 text-sm font-medium text-zinc-300">
        {label}
        {required && <span className="text-red-400">*</span>}
        {helpText && (
          <div className="group relative">
            <HelpCircle className="w-3.5 h-3.5 text-zinc-500 cursor-help" />
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-zinc-800 rounded-lg text-xs text-zinc-300 w-48 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
              {helpText}
            </div>
          </div>
        )}
      </label>
      
      <div className="relative">
        {Icon && (
          <Icon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
        )}
        <input
          type={showToggle ? (showValue ? 'text' : 'password') : type}
          name={name}
          value={value}
          onChange={handleChange}
          onBlur={() => setTouched(true)}
          placeholder={placeholder}
          className={`
            w-full px-4 py-2.5 rounded-lg bg-zinc-800 border text-zinc-200 placeholder-zinc-500
            focus:outline-none focus:ring-2 transition-all
            ${Icon ? 'pl-10' : ''}
            ${showToggle ? 'pr-10' : ''}
            ${showError 
              ? 'border-red-500/50 focus:ring-red-500/30' 
              : showWarning
                ? 'border-yellow-500/50 focus:ring-yellow-500/30'
                : 'border-zinc-700 focus:ring-blue-500/30 focus:border-blue-500'
            }
          `}
        />
        {showToggle && (
          <button
            type="button"
            onClick={() => setShowValue(!showValue)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
          >
            {showValue ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        )}
      </div>
      
      {showError && (
        <p className="text-xs text-red-400 flex items-center gap-1">
          <AlertCircle className="w-3 h-3" />
          {validation.message}
        </p>
      )}
      {showWarning && (
        <p className="text-xs text-yellow-400 flex items-center gap-1">
          <AlertTriangle className="w-3 h-3" />
          {validation.warning}
        </p>
      )}
    </div>
  );
};

// Main Portal Component
interface StakeholderCollectionPortalProps {
  dealName?: string;
  stakeholderName?: string;
  onSubmit?: (data: WireInstructionsData) => Promise<void>;
  onCancel?: () => void;
}

export const StakeholderCollectionPortal: React.FC<StakeholderCollectionPortalProps> = ({
  dealName = 'TechCorp Acquisition',
  stakeholderName,
  onSubmit,
  onCancel,
}) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  
  const [formData, setFormData] = useState<WireInstructionsData>({
    legalName: stakeholderName || '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    zipCode: '',
    country: 'United States',
    taxId: '',
    bankName: '',
    accountType: 'checking',
    accountNumber: '',
    confirmAccountNumber: '',
    routingNumber: '',
    swiftCode: '',
    specialInstructions: '',
    acceptedTerms: false,
    certifyAccuracy: false,
  });
  
  // Validation state
  const [validations, setValidations] = useState<Record<string, ValidationResult>>({});
  
  // Update form field
  const updateField = useCallback((field: keyof WireInstructionsData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    
    // Run validation
    let validation: ValidationResult = { valid: true };
    
    switch (field) {
      case 'email':
        validation = validateEmail(value);
        break;
      case 'phone':
        validation = validatePhone(value);
        break;
      case 'taxId':
        validation = validateTaxId(value);
        break;
      case 'zipCode':
        validation = validateZipCode(value);
        break;
      case 'routingNumber':
        validation = validateRoutingNumber(value);
        break;
      case 'accountNumber':
        validation = validateAccountNumber(value);
        break;
      case 'confirmAccountNumber':
        if (value !== formData.accountNumber) {
          validation = { valid: false, message: 'Account numbers do not match' };
        }
        break;
      case 'swiftCode':
        validation = validateSwiftCode(value);
        break;
    }
    
    setValidations(prev => ({ ...prev, [field]: validation }));
  }, [formData.accountNumber]);
  
  // Check if step is valid
  const isStepValid = useCallback((step: number): boolean => {
    switch (step) {
      case 0: // Personal info
        return !!(
          formData.legalName &&
          formData.email && validations.email?.valid !== false &&
          formData.phone && validations.phone?.valid !== false &&
          formData.address &&
          formData.city &&
          formData.state &&
          formData.zipCode && validations.zipCode?.valid !== false &&
          formData.taxId && validations.taxId?.valid !== false
        );
      case 1: // Bank info
        return !!(
          formData.bankName &&
          formData.accountNumber && validations.accountNumber?.valid !== false &&
          formData.confirmAccountNumber === formData.accountNumber &&
          formData.routingNumber && validations.routingNumber?.valid !== false &&
          (validations.swiftCode?.valid !== false)
        );
      case 2: // Review
        return formData.acceptedTerms && formData.certifyAccuracy;
      default:
        return false;
    }
  }, [formData, validations]);
  
  // Handle form submission
  const handleSubmit = async () => {
    if (!isStepValid(2)) return;
    
    setIsSubmitting(true);
    setSubmitError(null);
    
    try {
      if (onSubmit) {
        await onSubmit(formData);
      } else {
        // Simulate API call
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
      setSubmitSuccess(true);
    } catch (error) {
      setSubmitError('Failed to submit. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };
  
  // Success state
  if (submitSuccess) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-md w-full bg-zinc-900 rounded-2xl p-8 text-center"
        >
          <div className="w-16 h-16 rounded-full bg-emerald-500/20 flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 className="w-8 h-8 text-emerald-400" />
          </div>
          <h2 className="text-2xl font-bold text-zinc-100 mb-2">Submission Complete!</h2>
          <p className="text-zinc-400 mb-6">
            Your wire instructions have been securely submitted. You'll receive a confirmation email shortly.
          </p>
          <div className="p-4 rounded-lg bg-zinc-800 text-left">
            <div className="text-sm text-zinc-500 mb-1">Reference Number</div>
            <div className="font-mono text-zinc-200">
              PIVT-{Date.now().toString(36).toUpperCase()}
            </div>
          </div>
        </motion.div>
      </div>
    );
  }
  
  return (
    <div className="min-h-screen bg-zinc-950 py-8 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-4">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold text-zinc-100">PIVT</span>
          </div>
          <h1 className="text-2xl font-bold text-zinc-100 mb-2">Wire Instructions Collection</h1>
          <p className="text-zinc-400">
            {dealName} • Secure submission portal
          </p>
        </div>
        
        {/* Progress Steps */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {formSteps.map((step, index) => (
            <React.Fragment key={step.id}>
              <button
                onClick={() => index < currentStep && setCurrentStep(index)}
                disabled={index > currentStep}
                className={`
                  flex items-center gap-2 px-4 py-2 rounded-lg transition-all
                  ${index === currentStep 
                    ? 'bg-blue-600 text-white' 
                    : index < currentStep
                      ? 'bg-emerald-500/20 text-emerald-400 cursor-pointer hover:bg-emerald-500/30'
                      : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                  }
                `}
              >
                <step.icon className="w-4 h-4" />
                <span className="text-sm font-medium hidden sm:inline">{step.title}</span>
              </button>
              {index < formSteps.length - 1 && (
                <ChevronRight className="w-4 h-4 text-zinc-600" />
              )}
            </React.Fragment>
          ))}
        </div>
        
        {/* Form Card */}
        <div className="bg-zinc-900 rounded-2xl border border-zinc-800 overflow-hidden">
          <AnimatePresence mode="wait">
            {/* Step 1: Personal Information */}
            {currentStep === 0 && (
              <motion.div
                key="personal"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="p-6 space-y-6"
              >
                <div className="flex items-center gap-3 pb-4 border-b border-zinc-800">
                  <User className="w-5 h-5 text-blue-400" />
                  <h2 className="text-lg font-semibold text-zinc-100">Personal Information</h2>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <FormField
                      label="Legal Name"
                      name="legalName"
                      value={formData.legalName}
                      onChange={(v) => updateField('legalName', v)}
                      placeholder="Full legal name as it appears on tax documents"
                      required
                      icon={User}
                    />
                  </div>
                  
                  <FormField
                    label="Email Address"
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={(v) => updateField('email', v)}
                    placeholder="email@example.com"
                    required
                    validation={validations.email}
                    icon={Mail}
                  />
                  
                  <FormField
                    label="Phone Number"
                    name="phone"
                    value={formData.phone}
                    onChange={(v) => updateField('phone', v)}
                    placeholder="(555) 123-4567"
                    required
                    validation={validations.phone}
                    icon={Phone}
                    mask="phone"
                  />
                  
                  <div className="md:col-span-2">
                    <FormField
                      label="Street Address"
                      name="address"
                      value={formData.address}
                      onChange={(v) => updateField('address', v)}
                      placeholder="123 Main Street, Suite 100"
                      required
                      icon={MapPin}
                    />
                  </div>
                  
                  <FormField
                    label="City"
                    name="city"
                    value={formData.city}
                    onChange={(v) => updateField('city', v)}
                    placeholder="City"
                    required
                  />
                  
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      label="State"
                      name="state"
                      value={formData.state}
                      onChange={(v) => updateField('state', v)}
                      placeholder="CA"
                      required
                    />
                    
                    <FormField
                      label="ZIP Code"
                      name="zipCode"
                      value={formData.zipCode}
                      onChange={(v) => updateField('zipCode', v)}
                      placeholder="12345"
                      required
                      validation={validations.zipCode}
                    />
                  </div>
                  
                  <div className="md:col-span-2">
                    <FormField
                      label="Tax ID (SSN or EIN)"
                      name="taxId"
                      value={formData.taxId}
                      onChange={(v) => updateField('taxId', v)}
                      placeholder="XXX-XX-XXXX"
                      required
                      validation={validations.taxId}
                      icon={Lock}
                      mask="ssn"
                      showToggle
                      helpText="Your SSN or EIN is required for tax reporting purposes and is encrypted in transit and at rest."
                    />
                  </div>
                </div>
              </motion.div>
            )}
            
            {/* Step 2: Bank Details */}
            {currentStep === 1 && (
              <motion.div
                key="bank"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="p-6 space-y-6"
              >
                <div className="flex items-center gap-3 pb-4 border-b border-zinc-800">
                  <Building className="w-5 h-5 text-blue-400" />
                  <h2 className="text-lg font-semibold text-zinc-100">Bank Details</h2>
                </div>
                
                <div className="p-4 rounded-lg bg-blue-500/10 border border-blue-500/20">
                  <div className="flex items-start gap-3">
                    <Info className="w-5 h-5 text-blue-400 mt-0.5" />
                    <div>
                      <div className="text-sm font-medium text-blue-400 mb-1">Security Notice</div>
                      <div className="text-sm text-zinc-400">
                        Your bank information is encrypted using bank-grade security. We never store your full account number in plain text.
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <FormField
                      label="Bank Name"
                      name="bankName"
                      value={formData.bankName}
                      onChange={(v) => updateField('bankName', v)}
                      placeholder="e.g., Chase Bank, Bank of America"
                      required
                      icon={Building}
                    />
                  </div>
                  
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-zinc-300 mb-1.5">
                      Account Type <span className="text-red-400">*</span>
                    </label>
                    <div className="flex gap-4">
                      {['checking', 'savings'].map((type) => (
                        <button
                          key={type}
                          type="button"
                          onClick={() => updateField('accountType', type)}
                          className={`
                            flex-1 px-4 py-3 rounded-lg border transition-all
                            ${formData.accountType === type
                              ? 'bg-blue-500/20 border-blue-500/50 text-blue-400'
                              : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:border-zinc-600'
                            }
                          `}
                        >
                          <span className="capitalize">{type}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  
                  <FormField
                    label="Routing Number"
                    name="routingNumber"
                    value={formData.routingNumber}
                    onChange={(v) => updateField('routingNumber', v)}
                    placeholder="9 digits"
                    required
                    validation={validations.routingNumber}
                    icon={CreditCard}
                    mask="routing"
                    helpText="The 9-digit number at the bottom left of your check"
                  />
                  
                  <FormField
                    label="Account Number"
                    name="accountNumber"
                    value={formData.accountNumber}
                    onChange={(v) => updateField('accountNumber', v)}
                    placeholder="Account number"
                    required
                    validation={validations.accountNumber}
                    icon={CreditCard}
                    mask="account"
                    showToggle
                  />
                  
                  <div className="md:col-span-2">
                    <FormField
                      label="Confirm Account Number"
                      name="confirmAccountNumber"
                      value={formData.confirmAccountNumber}
                      onChange={(v) => updateField('confirmAccountNumber', v)}
                      placeholder="Re-enter account number"
                      required
                      validation={validations.confirmAccountNumber}
                      icon={CreditCard}
                      mask="account"
                      showToggle
                    />
                  </div>
                  
                  <div className="md:col-span-2">
                    <FormField
                      label="SWIFT/BIC Code (International Only)"
                      name="swiftCode"
                      value={formData.swiftCode || ''}
                      onChange={(v) => updateField('swiftCode', v)}
                      placeholder="e.g., CHASUS33"
                      validation={validations.swiftCode}
                      helpText="Required for international wire transfers"
                    />
                  </div>
                  
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-zinc-300 mb-1.5">
                      Special Instructions (Optional)
                    </label>
                    <textarea
                      value={formData.specialInstructions}
                      onChange={(e) => updateField('specialInstructions', e.target.value)}
                      placeholder="Any additional instructions for the wire transfer..."
                      rows={3}
                      className="w-full px-4 py-2.5 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-200 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 resize-none"
                    />
                  </div>
                </div>
              </motion.div>
            )}
            
            {/* Step 3: Review & Submit */}
            {currentStep === 2 && (
              <motion.div
                key="review"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="p-6 space-y-6"
              >
                <div className="flex items-center gap-3 pb-4 border-b border-zinc-800">
                  <CheckCircle2 className="w-5 h-5 text-blue-400" />
                  <h2 className="text-lg font-semibold text-zinc-100">Review & Submit</h2>
                </div>
                
                {/* Review Summary */}
                <div className="space-y-4">
                  <div className="p-4 rounded-lg bg-zinc-800">
                    <h3 className="text-sm font-medium text-zinc-400 mb-3">Personal Information</h3>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <div className="text-zinc-500">Name</div>
                        <div className="text-zinc-200">{formData.legalName}</div>
                      </div>
                      <div>
                        <div className="text-zinc-500">Email</div>
                        <div className="text-zinc-200">{formData.email}</div>
                      </div>
                      <div>
                        <div className="text-zinc-500">Phone</div>
                        <div className="text-zinc-200">{formData.phone}</div>
                      </div>
                      <div>
                        <div className="text-zinc-500">Tax ID</div>
                        <div className="text-zinc-200">***-**-{formData.taxId.slice(-4)}</div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="p-4 rounded-lg bg-zinc-800">
                    <h3 className="text-sm font-medium text-zinc-400 mb-3">Bank Details</h3>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <div className="text-zinc-500">Bank</div>
                        <div className="text-zinc-200">{formData.bankName}</div>
                      </div>
                      <div>
                        <div className="text-zinc-500">Account Type</div>
                        <div className="text-zinc-200 capitalize">{formData.accountType}</div>
                      </div>
                      <div>
                        <div className="text-zinc-500">Routing Number</div>
                        <div className="text-zinc-200">{formData.routingNumber}</div>
                      </div>
                      <div>
                        <div className="text-zinc-500">Account Number</div>
                        <div className="text-zinc-200">****{formData.accountNumber.slice(-4)}</div>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Certifications */}
                <div className="space-y-4">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.acceptedTerms}
                      onChange={(e) => updateField('acceptedTerms', e.target.checked)}
                      className="mt-1 w-4 h-4 rounded border-zinc-600 bg-zinc-800 text-blue-500 focus:ring-blue-500/30"
                    />
                    <span className="text-sm text-zinc-400">
                      I accept the <a href="#" className="text-blue-400 hover:underline">Terms of Service</a> and <a href="#" className="text-blue-400 hover:underline">Privacy Policy</a>
                    </span>
                  </label>
                  
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.certifyAccuracy}
                      onChange={(e) => updateField('certifyAccuracy', e.target.checked)}
                      className="mt-1 w-4 h-4 rounded border-zinc-600 bg-zinc-800 text-blue-500 focus:ring-blue-500/30"
                    />
                    <span className="text-sm text-zinc-400">
                      I certify that all information provided is accurate and complete. I understand that providing false information may result in delays or rejection of my payment.
                    </span>
                  </label>
                </div>
                
                {submitError && (
                  <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20">
                    <div className="flex items-center gap-2 text-red-400">
                      <AlertTriangle className="w-4 h-4" />
                      <span className="text-sm">{submitError}</span>
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
          
          {/* Navigation */}
          <div className="flex items-center justify-between p-6 border-t border-zinc-800 bg-zinc-900/50">
            <button
              onClick={() => currentStep > 0 ? setCurrentStep(currentStep - 1) : onCancel?.()}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              {currentStep === 0 ? 'Cancel' : 'Back'}
            </button>
            
            {currentStep < 2 ? (
              <button
                onClick={() => setCurrentStep(currentStep + 1)}
                disabled={!isStepValid(currentStep)}
                className="flex items-center gap-2 px-6 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white transition-colors"
              >
                Continue
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={!isStepValid(2) || isSubmitting}
                className="flex items-center gap-2 px-6 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white transition-colors"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    Submit Wire Instructions
                  </>
                )}
              </button>
            )}
          </div>
        </div>
        
        {/* Security Footer */}
        <div className="mt-6 text-center">
          <div className="flex items-center justify-center gap-2 text-zinc-500 text-sm">
            <Lock className="w-4 h-4" />
            <span>256-bit SSL encryption • SOC 2 Type II certified</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StakeholderCollectionPortal;
