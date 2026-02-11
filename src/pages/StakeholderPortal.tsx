import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Shield,
  FileText,
  Building2,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Upload,
  ArrowRight,
  ArrowLeft,
  User,
  Mail,
  Phone,
  Globe,
  CreditCard,
  Landmark,
  FileCheck,
  Clock,
  XCircle,
  Info,
  Eye,
  EyeOff,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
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
import { cn } from '@/lib/utils';

// Types
interface PortalData {
  recipientName: string;
  dealName: string;
  inviteType: 'tax_form' | 'wire_instructions' | 'full_onboarding';
  expectedAmount: string;
  currency: string;
  taxFormRequired: string;
  status: 'pending' | 'in_progress' | 'completed';
}

interface TaxFormData {
  formType: 'W-9' | 'W-8BEN' | 'W-8BEN-E';
  legalName: string;
  businessName?: string;
  entityType: string;
  taxId: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  certificationDate?: string;
  signature?: string;
}

interface WireInstructionData {
  beneficiaryName: string;
  beneficiaryAddress: string;
  bankName: string;
  bankAddress: string;
  routingNumber: string;
  accountNumber: string;
  accountType: 'checking' | 'savings';
  swiftCode?: string;
  intermediaryBankName?: string;
  intermediaryRouting?: string;
  specialInstructions?: string;
}

// Mock data for demo
const mockPortalData: PortalData = {
  recipientName: 'Sarah Chen',
  dealName: 'TechCorp Acquisition',
  inviteType: 'full_onboarding',
  expectedAmount: '$35,600,000.00',
  currency: 'USD',
  taxFormRequired: 'W-9',
  status: 'pending',
};

const StakeholderPortal: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  
  const [isValidating, setIsValidating] = useState(true);
  const [isValid, setIsValid] = useState(false);
  const [portalData, setPortalData] = useState<PortalData | null>(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [showAccountNumber, setShowAccountNumber] = useState(false);
  
  // Form states
  const [taxForm, setTaxForm] = useState<Partial<TaxFormData>>({
    formType: 'W-9',
    entityType: 'individual',
    country: 'US',
  });
  const [wireData, setWireData] = useState<Partial<WireInstructionData>>({
    accountType: 'checking',
  });
  const [acknowledged, setAcknowledged] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  
  // Validate token on mount
  useEffect(() => {
    const validateToken = async () => {
      setIsValidating(true);
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // For demo, accept any token
      if (token && token.length > 10) {
        setIsValid(true);
        setPortalData(mockPortalData);
      } else {
        setIsValid(false);
      }
      setIsValidating(false);
    };
    
    validateToken();
  }, [token]);
  
  const steps = [
    { id: 'welcome', title: 'Welcome', icon: User },
    { id: 'tax', title: 'Tax Information', icon: FileText },
    { id: 'wire', title: 'Wire Instructions', icon: Landmark },
    { id: 'review', title: 'Review & Submit', icon: CheckCircle2 },
  ];
  
  const progress = ((currentStep + 1) / steps.length) * 100;
  
  const handleTaxFormChange = (field: keyof TaxFormData, value: string) => {
    setTaxForm(prev => ({ ...prev, [field]: value }));
  };
  
  const handleWireChange = (field: keyof WireInstructionData, value: string) => {
    setWireData(prev => ({ ...prev, [field]: value }));
  };
  
  const handleSubmit = async () => {
    setIsSubmitting(true);
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 2000));
    setSubmitSuccess(true);
    setIsSubmitting(false);
  };
  
  // Loading state
  if (isValidating) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center"
        >
          <div className="w-16 h-16 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-400">Validating your secure link...</p>
        </motion.div>
      </div>
    );
  }
  
  // Invalid token
  if (!isValid) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card className="max-w-md bg-slate-800/50 border-red-500/30">
            <CardHeader className="text-center">
              <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <XCircle className="w-8 h-8 text-red-400" />
              </div>
              <CardTitle className="text-white">Invalid or Expired Link</CardTitle>
              <CardDescription className="text-slate-400">
                This secure link is no longer valid. It may have expired or already been used.
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center">
              <p className="text-sm text-slate-500 mb-4">
                If you believe this is an error, please contact your deal administrator.
              </p>
              <Button variant="outline" onClick={() => navigate('/')}>
                Return to Home
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }
  
  // Success state
  if (submitSuccess) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <Card className="max-w-md bg-slate-800/50 border-green-500/30">
            <CardHeader className="text-center">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', delay: 0.2 }}
                className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4"
              >
                <CheckCircle2 className="w-10 h-10 text-green-400" />
              </motion.div>
              <CardTitle className="text-white text-2xl">Submission Complete!</CardTitle>
              <CardDescription className="text-slate-400">
                Your information has been securely submitted.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-slate-700/50 rounded-lg p-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Tax Form</span>
                  <Badge className="bg-green-500/20 text-green-400">Submitted</Badge>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Wire Instructions</span>
                  <Badge className="bg-green-500/20 text-green-400">Submitted</Badge>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Acknowledgment</span>
                  <Badge className="bg-green-500/20 text-green-400">Signed</Badge>
                </div>
              </div>
              
              <Alert className="bg-blue-500/10 border-blue-500/30">
                <Info className="h-4 w-4 text-blue-400" />
                <AlertTitle className="text-blue-400">What's Next?</AlertTitle>
                <AlertDescription className="text-slate-400">
                  Your information will be verified by the deal team. You'll receive an email confirmation once your payment is processed.
                </AlertDescription>
              </Alert>
              
              <p className="text-center text-sm text-slate-500">
                You can safely close this window.
              </p>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Header */}
      <header className="border-b border-slate-700/50 bg-slate-900/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-lg flex items-center justify-center">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-white">PIVT Secure Portal</h1>
              <p className="text-xs text-slate-400">{portalData?.dealName}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-sm text-slate-400">
            <Lock className="w-4 h-4 text-green-400" />
            <span>256-bit encrypted</span>
          </div>
        </div>
      </header>
      
      {/* Progress */}
      <div className="max-w-4xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-2">
          {steps.map((step, index) => (
            <div
              key={step.id}
              className={cn(
                'flex items-center gap-2',
                index <= currentStep ? 'text-cyan-400' : 'text-slate-500'
              )}
            >
              <div
                className={cn(
                  'w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium',
                  index < currentStep
                    ? 'bg-cyan-500 text-white'
                    : index === currentStep
                    ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500'
                    : 'bg-slate-700 text-slate-500'
                )}
              >
                {index < currentStep ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  index + 1
                )}
              </div>
              <span className="hidden sm:inline text-sm">{step.title}</span>
            </div>
          ))}
        </div>
        <Progress value={progress} className="h-1" />
      </div>
      
      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 pb-8">
        <AnimatePresence mode="wait">
          {/* Step 0: Welcome */}
          {currentStep === 0 && (
            <motion.div
              key="welcome"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <Card className="bg-slate-800/50 border-slate-700">
                <CardHeader>
                  <CardTitle className="text-2xl text-white">
                    Welcome, {portalData?.recipientName}
                  </CardTitle>
                  <CardDescription className="text-slate-400">
                    You've been invited to provide your payment information for the {portalData?.dealName} transaction.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-slate-700/50 rounded-lg p-4">
                      <div className="text-sm text-slate-400 mb-1">Expected Payment</div>
                      <div className="text-2xl font-bold text-green-400">
                        {portalData?.expectedAmount}
                      </div>
                      <div className="text-xs text-slate-500">{portalData?.currency}</div>
                    </div>
                    <div className="bg-slate-700/50 rounded-lg p-4">
                      <div className="text-sm text-slate-400 mb-1">Required Tax Form</div>
                      <div className="text-2xl font-bold text-white">
                        {portalData?.taxFormRequired}
                      </div>
                      <div className="text-xs text-slate-500">IRS Form</div>
                    </div>
                  </div>
                  
                  <Alert className="bg-amber-500/10 border-amber-500/30">
                    <AlertTriangle className="h-4 w-4 text-amber-400" />
                    <AlertTitle className="text-amber-400">Important</AlertTitle>
                    <AlertDescription className="text-slate-400">
                      Please have the following ready:
                      <ul className="list-disc list-inside mt-2 space-y-1">
                        <li>Your Tax ID (SSN or EIN)</li>
                        <li>Bank account details for wire transfer</li>
                        <li>Bank routing number</li>
                      </ul>
                    </AlertDescription>
                  </Alert>
                  
                  <div className="bg-slate-700/30 rounded-lg p-4 space-y-3">
                    <h4 className="font-medium text-white flex items-center gap-2">
                      <Shield className="w-4 h-4 text-cyan-400" />
                      Security & Privacy
                    </h4>
                    <ul className="text-sm text-slate-400 space-y-2">
                      <li className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                        Your data is encrypted with AES-256-GCM encryption
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                        Wire instructions are stored in a secure vault with access logging
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                        This link expires after use or within 7 days
                      </li>
                    </ul>
                  </div>
                  
                  <Button
                    className="w-full bg-cyan-600 hover:bg-cyan-700"
                    onClick={() => setCurrentStep(1)}
                  >
                    Begin Secure Submission
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          )}
          
          {/* Step 1: Tax Form */}
          {currentStep === 1 && (
            <motion.div
              key="tax"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <Card className="bg-slate-800/50 border-slate-700">
                <CardHeader>
                  <CardTitle className="text-xl text-white flex items-center gap-2">
                    <FileText className="w-5 h-5 text-cyan-400" />
                    Tax Information (W-9)
                  </CardTitle>
                  <CardDescription className="text-slate-400">
                    Please provide your tax information for IRS reporting requirements.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label className="text-slate-300">Entity Type</Label>
                      <RadioGroup
                        value={taxForm.entityType}
                        onValueChange={(v) => handleTaxFormChange('entityType', v)}
                        className="flex flex-wrap gap-4"
                      >
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="individual" id="individual" />
                          <Label htmlFor="individual" className="text-slate-400">Individual</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="corporation" id="corporation" />
                          <Label htmlFor="corporation" className="text-slate-400">Corporation</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="llc" id="llc" />
                          <Label htmlFor="llc" className="text-slate-400">LLC</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="partnership" id="partnership" />
                          <Label htmlFor="partnership" className="text-slate-400">Partnership</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="trust" id="trust" />
                          <Label htmlFor="trust" className="text-slate-400">Trust</Label>
                        </div>
                      </RadioGroup>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="text-slate-300">Legal Name *</Label>
                        <Input
                          value={taxForm.legalName || ''}
                          onChange={(e) => handleTaxFormChange('legalName', e.target.value)}
                          placeholder="As shown on your tax return"
                          className="bg-slate-700/50 border-slate-600 text-white"
                        />
                      </div>
                      {taxForm.entityType !== 'individual' && (
                        <div className="space-y-2">
                          <Label className="text-slate-300">Business Name</Label>
                          <Input
                            value={taxForm.businessName || ''}
                            onChange={(e) => handleTaxFormChange('businessName', e.target.value)}
                            placeholder="If different from legal name"
                            className="bg-slate-700/50 border-slate-600 text-white"
                          />
                        </div>
                      )}
                    </div>
                    
                    <div className="space-y-2">
                      <Label className="text-slate-300">
                        {taxForm.entityType === 'individual' ? 'Social Security Number (SSN)' : 'Employer Identification Number (EIN)'} *
                      </Label>
                      <Input
                        value={taxForm.taxId || ''}
                        onChange={(e) => handleTaxFormChange('taxId', e.target.value)}
                        placeholder={taxForm.entityType === 'individual' ? 'XXX-XX-XXXX' : 'XX-XXXXXXX'}
                        className="bg-slate-700/50 border-slate-600 text-white"
                        type="password"
                      />
                      <p className="text-xs text-slate-500">
                        Your tax ID is encrypted and stored securely.
                      </p>
                    </div>
                    
                    <Separator className="bg-slate-700" />
                    
                    <div className="space-y-2">
                      <Label className="text-slate-300">Address *</Label>
                      <Input
                        value={taxForm.address || ''}
                        onChange={(e) => handleTaxFormChange('address', e.target.value)}
                        placeholder="Street address"
                        className="bg-slate-700/50 border-slate-600 text-white"
                      />
                    </div>
                    
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="space-y-2">
                        <Label className="text-slate-300">City *</Label>
                        <Input
                          value={taxForm.city || ''}
                          onChange={(e) => handleTaxFormChange('city', e.target.value)}
                          className="bg-slate-700/50 border-slate-600 text-white"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-slate-300">State *</Label>
                        <Input
                          value={taxForm.state || ''}
                          onChange={(e) => handleTaxFormChange('state', e.target.value)}
                          className="bg-slate-700/50 border-slate-600 text-white"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-slate-300">ZIP Code *</Label>
                        <Input
                          value={taxForm.zipCode || ''}
                          onChange={(e) => handleTaxFormChange('zipCode', e.target.value)}
                          className="bg-slate-700/50 border-slate-600 text-white"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-slate-300">Country</Label>
                        <Select
                          value={taxForm.country}
                          onValueChange={(v) => handleTaxFormChange('country', v)}
                        >
                          <SelectTrigger className="bg-slate-700/50 border-slate-600 text-white">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="US">United States</SelectItem>
                            <SelectItem value="CA">Canada</SelectItem>
                            <SelectItem value="GB">United Kingdom</SelectItem>
                            <SelectItem value="other">Other</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex justify-between pt-4">
                    <Button
                      variant="outline"
                      onClick={() => setCurrentStep(0)}
                      className="border-slate-600 text-slate-300"
                    >
                      <ArrowLeft className="w-4 h-4 mr-2" />
                      Back
                    </Button>
                    <Button
                      className="bg-cyan-600 hover:bg-cyan-700"
                      onClick={() => setCurrentStep(2)}
                      disabled={!taxForm.legalName || !taxForm.taxId || !taxForm.address}
                    >
                      Continue
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
          
          {/* Step 2: Wire Instructions */}
          {currentStep === 2 && (
            <motion.div
              key="wire"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <Card className="bg-slate-800/50 border-slate-700">
                <CardHeader>
                  <CardTitle className="text-xl text-white flex items-center gap-2">
                    <Landmark className="w-5 h-5 text-cyan-400" />
                    Wire Transfer Instructions
                  </CardTitle>
                  <CardDescription className="text-slate-400">
                    Provide your bank account details for receiving your payment via wire transfer.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <Alert className="bg-blue-500/10 border-blue-500/30">
                    <Shield className="h-4 w-4 text-blue-400" />
                    <AlertTitle className="text-blue-400">Bank-Grade Security</AlertTitle>
                    <AlertDescription className="text-slate-400">
                      Your bank details are encrypted with AES-256-GCM and stored in a secure vault. Only authorized finance personnel can access this information.
                    </AlertDescription>
                  </Alert>
                  
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label className="text-slate-300">Beneficiary Name *</Label>
                      <Input
                        value={wireData.beneficiaryName || ''}
                        onChange={(e) => handleWireChange('beneficiaryName', e.target.value)}
                        placeholder="Name as it appears on bank account"
                        className="bg-slate-700/50 border-slate-600 text-white"
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label className="text-slate-300">Beneficiary Address *</Label>
                      <Input
                        value={wireData.beneficiaryAddress || ''}
                        onChange={(e) => handleWireChange('beneficiaryAddress', e.target.value)}
                        placeholder="Full address"
                        className="bg-slate-700/50 border-slate-600 text-white"
                      />
                    </div>
                    
                    <Separator className="bg-slate-700" />
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="text-slate-300">Bank Name *</Label>
                        <Input
                          value={wireData.bankName || ''}
                          onChange={(e) => handleWireChange('bankName', e.target.value)}
                          placeholder="e.g., JPMorgan Chase"
                          className="bg-slate-700/50 border-slate-600 text-white"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-slate-300">Bank Address</Label>
                        <Input
                          value={wireData.bankAddress || ''}
                          onChange={(e) => handleWireChange('bankAddress', e.target.value)}
                          placeholder="Bank branch address"
                          className="bg-slate-700/50 border-slate-600 text-white"
                        />
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="text-slate-300">ABA Routing Number *</Label>
                        <Input
                          value={wireData.routingNumber || ''}
                          onChange={(e) => handleWireChange('routingNumber', e.target.value)}
                          placeholder="9 digits"
                          maxLength={9}
                          className="bg-slate-700/50 border-slate-600 text-white font-mono"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-slate-300">Account Number *</Label>
                        <div className="relative">
                          <Input
                            value={wireData.accountNumber || ''}
                            onChange={(e) => handleWireChange('accountNumber', e.target.value)}
                            placeholder="Your account number"
                            type={showAccountNumber ? 'text' : 'password'}
                            className="bg-slate-700/50 border-slate-600 text-white font-mono pr-10"
                          />
                          <button
                            type="button"
                            onClick={() => setShowAccountNumber(!showAccountNumber)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                          >
                            {showAccountNumber ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="text-slate-300">Account Type *</Label>
                        <Select
                          value={wireData.accountType}
                          onValueChange={(v) => handleWireChange('accountType', v as 'checking' | 'savings')}
                        >
                          <SelectTrigger className="bg-slate-700/50 border-slate-600 text-white">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="checking">Checking</SelectItem>
                            <SelectItem value="savings">Savings</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-slate-300">SWIFT Code (International)</Label>
                        <Input
                          value={wireData.swiftCode || ''}
                          onChange={(e) => handleWireChange('swiftCode', e.target.value)}
                          placeholder="For international wires"
                          className="bg-slate-700/50 border-slate-600 text-white font-mono"
                        />
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <Label className="text-slate-300">Special Instructions</Label>
                      <Input
                        value={wireData.specialInstructions || ''}
                        onChange={(e) => handleWireChange('specialInstructions', e.target.value)}
                        placeholder="Any additional instructions for the wire"
                        className="bg-slate-700/50 border-slate-600 text-white"
                      />
                    </div>
                  </div>
                  
                  <div className="flex justify-between pt-4">
                    <Button
                      variant="outline"
                      onClick={() => setCurrentStep(1)}
                      className="border-slate-600 text-slate-300"
                    >
                      <ArrowLeft className="w-4 h-4 mr-2" />
                      Back
                    </Button>
                    <Button
                      className="bg-cyan-600 hover:bg-cyan-700"
                      onClick={() => setCurrentStep(3)}
                      disabled={!wireData.beneficiaryName || !wireData.bankName || !wireData.routingNumber || !wireData.accountNumber}
                    >
                      Continue
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
          
          {/* Step 3: Review & Submit */}
          {currentStep === 3 && (
            <motion.div
              key="review"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <Card className="bg-slate-800/50 border-slate-700">
                <CardHeader>
                  <CardTitle className="text-xl text-white flex items-center gap-2">
                    <FileCheck className="w-5 h-5 text-cyan-400" />
                    Review & Submit
                  </CardTitle>
                  <CardDescription className="text-slate-400">
                    Please review your information before submitting.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Tax Info Summary */}
                  <div className="bg-slate-700/30 rounded-lg p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium text-white flex items-center gap-2">
                        <FileText className="w-4 h-4 text-cyan-400" />
                        Tax Information
                      </h4>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setCurrentStep(1)}
                        className="text-cyan-400 hover:text-cyan-300"
                      >
                        Edit
                      </Button>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div className="text-slate-400">Legal Name</div>
                      <div className="text-white">{taxForm.legalName}</div>
                      <div className="text-slate-400">Entity Type</div>
                      <div className="text-white capitalize">{taxForm.entityType}</div>
                      <div className="text-slate-400">Tax ID</div>
                      <div className="text-white">•••••{taxForm.taxId?.slice(-4)}</div>
                      <div className="text-slate-400">Address</div>
                      <div className="text-white">{taxForm.city}, {taxForm.state} {taxForm.zipCode}</div>
                    </div>
                  </div>
                  
                  {/* Wire Info Summary */}
                  <div className="bg-slate-700/30 rounded-lg p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium text-white flex items-center gap-2">
                        <Landmark className="w-4 h-4 text-cyan-400" />
                        Wire Instructions
                      </h4>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setCurrentStep(2)}
                        className="text-cyan-400 hover:text-cyan-300"
                      >
                        Edit
                      </Button>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div className="text-slate-400">Beneficiary</div>
                      <div className="text-white">{wireData.beneficiaryName}</div>
                      <div className="text-slate-400">Bank</div>
                      <div className="text-white">{wireData.bankName}</div>
                      <div className="text-slate-400">Routing</div>
                      <div className="text-white font-mono">•••••{wireData.routingNumber?.slice(-4)}</div>
                      <div className="text-slate-400">Account</div>
                      <div className="text-white font-mono">•••••{wireData.accountNumber?.slice(-4)}</div>
                    </div>
                  </div>
                  
                  {/* Acknowledgment */}
                  <div className="bg-slate-700/30 rounded-lg p-4 space-y-4">
                    <h4 className="font-medium text-white">Certification & Acknowledgment</h4>
                    <div className="flex items-start gap-3">
                      <Checkbox
                        id="acknowledge"
                        checked={acknowledged}
                        onCheckedChange={(checked) => setAcknowledged(checked as boolean)}
                        className="mt-1"
                      />
                      <label htmlFor="acknowledge" className="text-sm text-slate-400 leading-relaxed">
                        I certify that the information provided is true, correct, and complete. I understand that providing false information may result in penalties under applicable law. I authorize the use of this information for the purpose of processing my payment in connection with the {portalData?.dealName} transaction.
                      </label>
                    </div>
                  </div>
                  
                  <div className="flex justify-between pt-4">
                    <Button
                      variant="outline"
                      onClick={() => setCurrentStep(2)}
                      className="border-slate-600 text-slate-300"
                    >
                      <ArrowLeft className="w-4 h-4 mr-2" />
                      Back
                    </Button>
                    <Button
                      className="bg-green-600 hover:bg-green-700"
                      onClick={handleSubmit}
                      disabled={!acknowledged || isSubmitting}
                    >
                      {isSubmitting ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                          Submitting...
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-4 h-4 mr-2" />
                          Submit Securely
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
      
      {/* Footer */}
      <footer className="border-t border-slate-700/50 bg-slate-900/50 py-4">
        <div className="max-w-4xl mx-auto px-4 text-center text-sm text-slate-500">
          <p>Powered by PIVT • Your data is protected with enterprise-grade security</p>
        </div>
      </footer>
    </div>
  );
};

export default StakeholderPortal;
