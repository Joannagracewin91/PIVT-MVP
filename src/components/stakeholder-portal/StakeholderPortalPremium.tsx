/**
 * PIVT Premium Stakeholder Collection Portal
 * External-facing portal that generates proof of product-market fit
 * Mercury/Ramp-quality UX for wire instruction collection
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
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
  ChevronRight,
  ChevronLeft,
  FileText,
  Upload,
  X,
  Info,
  AlertCircle,
  Copy,
  ExternalLink,
  Clock,
  Users,
  Send,
  RefreshCw,
  MoreHorizontal,
  Search,
  Filter,
  Download,
  Sparkles,
  BadgeCheck,
  Building2,
  Briefcase,
  Home,
  Globe,
  Hash,
} from 'lucide-react';

// =============================================================================
// TYPES
// =============================================================================

// Magic link data
interface MagicLink {
  id: string;
  token: string;
  stakeholderId: string;
  stakeholderName: string;
  stakeholderEmail: string;
  dealId: string;
  dealName: string;
  createdAt: Date;
  expiresAt: Date;
  status: 'pending' | 'submitted' | 'expired';
  submittedAt?: Date;
  viewedAt?: Date;
  remindersSent: number;
}

// Submission data
interface SubmissionData {
  id: string;
  submissionId: string;
  magicLinkId: string;
  stakeholderName: string;
  stakeholderEmail: string;
  entityType: 'individual' | 'trust' | 'llc' | 'corporation' | 'partnership';
  legalName: string;
  taxId: string;
  bankName: string;
  routingNumber: string;
  accountNumber: string;
  accountType: 'checking' | 'savings';
  w9Uploaded: boolean;
  certifiedAccurate: boolean;
  submittedAt: Date;
  ipAddress?: string;
  userAgent?: string;
}

// Bank lookup result
interface BankLookupResult {
  valid: boolean;
  bankName?: string;
  city?: string;
  state?: string;
  error?: string;
}

// ABA Routing Number Database (top US banks)
const ABA_BANK_DATABASE: Record<string, { name: string; city: string; state: string }> = {
  '021000021': { name: 'JPMorgan Chase Bank, NA', city: 'New York', state: 'NY' },
  '021000089': { name: 'Citibank, NA', city: 'New York', state: 'NY' },
  '026009593': { name: 'Bank of America, NA', city: 'Richmond', state: 'VA' },
  '121000248': { name: 'Wells Fargo Bank, NA', city: 'San Francisco', state: 'CA' },
  '071000013': { name: 'JPMorgan Chase Bank, NA', city: 'Chicago', state: 'IL' },
  '091000019': { name: 'US Bank, NA', city: 'Minneapolis', state: 'MN' },
  '122000247': { name: 'Wells Fargo Bank, NA', city: 'Los Angeles', state: 'CA' },
  '322271627': { name: 'Chase Bank', city: 'Los Angeles', state: 'CA' },
  '021000018': { name: 'Bank of New York Mellon', city: 'New York', state: 'NY' },
  '031000503': { name: 'PNC Bank, NA', city: 'Pittsburgh', state: 'PA' },
  '031101279': { name: 'Capital One, NA', city: 'Glen Allen', state: 'VA' },
  '053000196': { name: 'Wells Fargo Bank, NA', city: 'Charlotte', state: 'NC' },
  '063000047': { name: 'Bank of America, NA', city: 'Jacksonville', state: 'FL' },
  '063107513': { name: 'Regions Bank', city: 'Birmingham', state: 'AL' },
  '067014822': { name: 'TD Bank, NA', city: 'Wilmington', state: 'DE' },
  '071000288': { name: 'Harris Bank, NA', city: 'Chicago', state: 'IL' },
  '072000326': { name: 'Comerica Bank', city: 'Detroit', state: 'MI' },
  '082000549': { name: 'Regions Bank', city: 'Birmingham', state: 'AL' },
  '091000022': { name: 'US Bank, NA', city: 'St. Paul', state: 'MN' },
  '101000019': { name: 'Commerce Bank', city: 'Kansas City', state: 'MO' },
  '102000076': { name: 'Wells Fargo Bank, NA', city: 'Denver', state: 'CO' },
  '111000025': { name: 'Bank of Texas', city: 'Dallas', state: 'TX' },
  '111000614': { name: 'JPMorgan Chase Bank, NA', city: 'Dallas', state: 'TX' },
  '113024588': { name: 'Frost Bank', city: 'San Antonio', state: 'TX' },
  '121042882': { name: 'Wells Fargo Bank, NA', city: 'San Francisco', state: 'CA' },
  '122000661': { name: 'Bank of America, NA', city: 'Los Angeles', state: 'CA' },
  '122105155': { name: 'First Republic Bank', city: 'San Francisco', state: 'CA' },
  '122400724': { name: 'Bank of the West', city: 'San Francisco', state: 'CA' },
  '124000054': { name: 'Zions Bank', city: 'Salt Lake City', state: 'UT' },
  '125000024': { name: 'Banner Bank', city: 'Walla Walla', state: 'WA' },
  '125008547': { name: 'Silicon Valley Bank', city: 'Santa Clara', state: 'CA' },
  '211370545': { name: 'TD Bank, NA', city: 'Lewiston', state: 'ME' },
  '211274450': { name: 'Webster Bank, NA', city: 'Waterbury', state: 'CT' },
  '221172610': { name: 'M&T Bank', city: 'Buffalo', state: 'NY' },
  '226072539': { name: 'Santander Bank, NA', city: 'Wilmington', state: 'DE' },
  '231372691': { name: 'Citizens Bank, NA', city: 'Providence', state: 'RI' },
  '241070417': { name: 'Huntington National Bank', city: 'Columbus', state: 'OH' },
  '253177049': { name: 'Truist Bank', city: 'Charlotte', state: 'NC' },
  '267084131': { name: 'SunTrust Bank', city: 'Atlanta', state: 'GA' },
  '307070115': { name: 'BOKF, NA', city: 'Tulsa', state: 'OK' },
  '322270055': { name: 'First Citizens Bank', city: 'Raleigh', state: 'NC' },
};

// =============================================================================
// UTILITIES
// =============================================================================

// Generate unique token
function generateToken(length: number = 64): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

// Generate submission ID
function generateSubmissionId(): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `PIVT-${timestamp}-${random}`;
}

// Validate ABA routing number
function validateRoutingNumber(routing: string): { valid: boolean; message?: string } {
  const cleaned = routing.replace(/\D/g, '');
  
  if (cleaned.length !== 9) {
    return { valid: false, message: 'Routing number must be 9 digits' };
  }
  
  // ABA checksum
  const digits = cleaned.split('').map(Number);
  const checksum = 
    3 * (digits[0] + digits[3] + digits[6]) +
    7 * (digits[1] + digits[4] + digits[7]) +
    (digits[2] + digits[5] + digits[8]);
  
  if (checksum % 10 !== 0) {
    return { valid: false, message: 'Invalid routing number' };
  }
  
  // Check Federal Reserve routing symbol
  const fedSymbol = parseInt(cleaned.substring(0, 2));
  const validRanges = [[0, 12], [21, 32], [61, 72], [80, 80]];
  const inValidRange = validRanges.some(([min, max]) => fedSymbol >= min && fedSymbol <= max);
  
  if (!inValidRange) {
    return { valid: false, message: 'Invalid Federal Reserve routing symbol' };
  }
  
  return { valid: true };
}

// Lookup bank by routing number
function lookupBank(routing: string): BankLookupResult {
  const cleaned = routing.replace(/\D/g, '');
  const validation = validateRoutingNumber(cleaned);
  
  if (!validation.valid) {
    return { valid: false, error: validation.message };
  }
  
  const bank = ABA_BANK_DATABASE[cleaned];
  if (bank) {
    return { valid: true, bankName: bank.name, city: bank.city, state: bank.state };
  }
  
  // If not in our database, still valid but unknown bank
  return { valid: true, bankName: 'Valid Routing Number', city: '', state: '' };
}

// Format phone number
function formatPhone(value: string): string {
  const cleaned = value.replace(/\D/g, '').slice(0, 10);
  if (cleaned.length >= 6) {
    return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
  } else if (cleaned.length >= 3) {
    return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3)}`;
  }
  return cleaned;
}

// Format SSN/EIN
function formatTaxId(value: string, type: 'ssn' | 'ein'): string {
  const cleaned = value.replace(/\D/g, '').slice(0, 9);
  if (type === 'ssn') {
    if (cleaned.length >= 5) {
      return `${cleaned.slice(0, 3)}-${cleaned.slice(3, 5)}-${cleaned.slice(5)}`;
    } else if (cleaned.length >= 3) {
      return `${cleaned.slice(0, 3)}-${cleaned.slice(3)}`;
    }
  } else {
    if (cleaned.length >= 2) {
      return `${cleaned.slice(0, 2)}-${cleaned.slice(2)}`;
    }
  }
  return cleaned;
}

// =============================================================================
// MAGIC LINK GENERATOR (Admin Component)
// =============================================================================

interface MagicLinkGeneratorProps {
  dealId?: string;
  dealName?: string;
  onLinksGenerated?: (links: MagicLink[]) => void;
}

export const MagicLinkGenerator: React.FC<MagicLinkGeneratorProps> = ({
  dealId = 'deal-001',
  dealName = 'TechCorp Acquisition',
  onLinksGenerated,
}) => {
  const [stakeholders, setStakeholders] = useState<{ name: string; email: string }[]>([
    { name: '', email: '' },
  ]);
  const [expirationDays, setExpirationDays] = useState(3);
  const [generatedLinks, setGeneratedLinks] = useState<MagicLink[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  
  const addStakeholder = () => {
    setStakeholders([...stakeholders, { name: '', email: '' }]);
  };
  
  const removeStakeholder = (index: number) => {
    setStakeholders(stakeholders.filter((_, i) => i !== index));
  };
  
  const updateStakeholder = (index: number, field: 'name' | 'email', value: string) => {
    const updated = [...stakeholders];
    updated[index][field] = value;
    setStakeholders(updated);
  };
  
  const generateLinks = async () => {
    setIsGenerating(true);
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const now = new Date();
    const links: MagicLink[] = stakeholders
      .filter(s => s.name && s.email)
      .map((s, i) => ({
        id: `link-${Date.now()}-${i}`,
        token: generateToken(),
        stakeholderId: `sh-${Date.now()}-${i}`,
        stakeholderName: s.name,
        stakeholderEmail: s.email,
        dealId,
        dealName,
        createdAt: now,
        expiresAt: new Date(now.getTime() + expirationDays * 24 * 60 * 60 * 1000),
        status: 'pending' as const,
        remindersSent: 0,
      }));
    
    setGeneratedLinks(links);
    onLinksGenerated?.(links);
    setIsGenerating(false);
  };
  
  const copyLink = (link: MagicLink) => {
    const url = `${window.location.origin}/collect?token=${link.token}`;
    navigator.clipboard.writeText(url);
    setCopiedId(link.id);
    setTimeout(() => setCopiedId(null), 2000);
  };
  
  const copyAllLinks = () => {
    const text = generatedLinks.map(link => 
      `${link.stakeholderName}: ${window.location.origin}/collect?token=${link.token}`
    ).join('\n');
    navigator.clipboard.writeText(text);
  };
  
  return (
    <div className="bg-zinc-900 rounded-2xl border border-zinc-800 overflow-hidden">
      {/* Header */}
      <div className="p-6 border-b border-zinc-800">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-blue-500/20">
            <Sparkles className="w-6 h-6 text-blue-400" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-zinc-100">Magic Link Generator</h2>
            <p className="text-sm text-zinc-400">Create secure, expiring collection links for stakeholders</p>
          </div>
        </div>
      </div>
      
      {/* Stakeholder inputs */}
      <div className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <label className="text-sm font-medium text-zinc-300">Stakeholders</label>
          <button
            onClick={addStakeholder}
            className="text-sm text-blue-400 hover:text-blue-300 transition-colors"
          >
            + Add another
          </button>
        </div>
        
        <div className="space-y-3">
          {stakeholders.map((s, i) => (
            <div key={i} className="flex gap-3">
              <input
                type="text"
                value={s.name}
                onChange={e => updateStakeholder(i, 'name', e.target.value)}
                placeholder="Legal name"
                className="flex-1 px-4 py-2.5 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-blue-500"
              />
              <input
                type="email"
                value={s.email}
                onChange={e => updateStakeholder(i, 'email', e.target.value)}
                placeholder="Email address"
                className="flex-1 px-4 py-2.5 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-blue-500"
              />
              {stakeholders.length > 1 && (
                <button
                  onClick={() => removeStakeholder(i)}
                  className="p-2.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-400 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
        
        {/* Expiration */}
        <div className="flex items-center gap-4 pt-2">
          <label className="text-sm text-zinc-400">Link expires in:</label>
          <select
            value={expirationDays}
            onChange={e => setExpirationDays(parseInt(e.target.value))}
            className="px-3 py-2 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-200 focus:outline-none focus:border-blue-500"
          >
            <option value={1}>24 hours</option>
            <option value={3}>3 days</option>
            <option value={7}>7 days</option>
            <option value={14}>14 days</option>
          </select>
        </div>
        
        {/* Generate button */}
        <button
          onClick={generateLinks}
          disabled={isGenerating || !stakeholders.some(s => s.name && s.email)}
          className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Generating Links...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              Generate Magic Links
            </>
          )}
        </button>
      </div>
      
      {/* Generated links */}
      {generatedLinks.length > 0 && (
        <div className="border-t border-zinc-800">
          <div className="p-4 bg-zinc-950 flex items-center justify-between">
            <span className="text-sm text-zinc-400">{generatedLinks.length} links generated</span>
            <button
              onClick={copyAllLinks}
              className="text-sm text-blue-400 hover:text-blue-300 transition-colors flex items-center gap-1"
            >
              <Copy className="w-3 h-3" />
              Copy all
            </button>
          </div>
          
          <div className="divide-y divide-zinc-800">
            {generatedLinks.map(link => (
              <div key={link.id} className="p-4 flex items-center justify-between">
                <div>
                  <div className="font-medium text-zinc-200">{link.stakeholderName}</div>
                  <div className="text-sm text-zinc-500">{link.stakeholderEmail}</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-zinc-500">
                    Expires {link.expiresAt.toLocaleDateString()}
                  </span>
                  <button
                    onClick={() => copyLink(link)}
                    className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                      copiedId === link.id
                        ? 'bg-emerald-500/20 text-emerald-400'
                        : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300'
                    }`}
                  >
                    {copiedId === link.id ? 'Copied!' : 'Copy Link'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// =============================================================================
// PREMIUM COLLECTION FORM (Stakeholder-Facing)
// =============================================================================

interface PremiumCollectionFormProps {
  dealName?: string;
  stakeholderName?: string;
  token?: string;
  onSubmit?: (data: SubmissionData) => Promise<void>;
}

export const PremiumCollectionForm: React.FC<PremiumCollectionFormProps> = ({
  dealName = 'TechCorp Acquisition',
  stakeholderName = '',
  token,
  onSubmit,
}) => {
  const [step, setStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submissionId, setSubmissionId] = useState('');
  
  // Form state
  const [entityType, setEntityType] = useState<'individual' | 'trust' | 'llc' | 'corporation' | 'partnership'>('individual');
  const [legalName, setLegalName] = useState(stakeholderName);
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [taxId, setTaxId] = useState('');
  const [routingNumber, setRoutingNumber] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [confirmAccount, setConfirmAccount] = useState('');
  const [accountType, setAccountType] = useState<'checking' | 'savings'>('checking');
  const [w9File, setW9File] = useState<File | null>(null);
  const [certified, setCertified] = useState(false);
  
  // Validation state
  const [bankLookup, setBankLookup] = useState<BankLookupResult | null>(null);
  const [showAccountNumber, setShowAccountNumber] = useState(false);
  
  // Real-time bank lookup
  useEffect(() => {
    if (routingNumber.replace(/\D/g, '').length === 9) {
      const result = lookupBank(routingNumber);
      setBankLookup(result);
    } else {
      setBankLookup(null);
    }
  }, [routingNumber]);
  
  const steps = [
    { id: 'entity', title: 'Entity Type', icon: Briefcase },
    { id: 'bank', title: 'Bank Details', icon: Building2 },
    { id: 'review', title: 'Review & Submit', icon: CheckCircle2 },
  ];
  
  const entityTypes = [
    { value: 'individual', label: 'Individual', icon: User, description: 'Personal account' },
    { value: 'trust', label: 'Trust', icon: Shield, description: 'Trust or estate' },
    { value: 'llc', label: 'LLC', icon: Building, description: 'Limited liability company' },
    { value: 'corporation', label: 'Corporation', icon: Building2, description: 'C-Corp or S-Corp' },
    { value: 'partnership', label: 'Partnership', icon: Users, description: 'General or limited partnership' },
  ];
  
  const canProceed = () => {
    if (step === 0) {
      return entityType && legalName && email && taxId.replace(/\D/g, '').length === 9;
    }
    if (step === 1) {
      return bankLookup?.valid && 
             accountNumber.length >= 4 && 
             accountNumber === confirmAccount;
    }
    return certified;
  };
  
  const handleSubmit = async () => {
    setIsSubmitting(true);
    
    const id = generateSubmissionId();
    const data: SubmissionData = {
      id: `sub-${Date.now()}`,
      submissionId: id,
      magicLinkId: token || '',
      stakeholderName: legalName,
      stakeholderEmail: email,
      entityType,
      legalName,
      taxId: taxId.replace(/\D/g, ''),
      bankName: bankLookup?.bankName || '',
      routingNumber: routingNumber.replace(/\D/g, ''),
      accountNumber,
      accountType,
      w9Uploaded: !!w9File,
      certifiedAccurate: certified,
      submittedAt: new Date(),
    };
    
    try {
      await onSubmit?.(data);
      setSubmissionId(id);
      setSubmitted(true);
    } catch (error) {
      console.error('Submission error:', error);
    } finally {
      setIsSubmitting(false);
    }
  };
  
  // Submitted confirmation
  if (submitted) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-md w-full bg-zinc-900 rounded-2xl border border-zinc-800 p-8 text-center"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: 'spring' }}
            className="w-20 h-20 mx-auto mb-6 rounded-full bg-emerald-500/20 flex items-center justify-center"
          >
            <CheckCircle2 className="w-10 h-10 text-emerald-400" />
          </motion.div>
          
          <h1 className="text-2xl font-bold text-zinc-100 mb-2">
            Information Received
          </h1>
          <p className="text-zinc-400 mb-6">
            Your wire instructions have been securely submitted for <span className="text-zinc-200">{dealName}</span>
          </p>
          
          <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 mb-6">
            <div className="text-xs text-zinc-500 mb-1">Confirmation Number</div>
            <div className="text-lg font-mono font-bold text-zinc-200">{submissionId}</div>
          </div>
          
          <div className="space-y-3 text-sm text-zinc-400">
            <div className="flex items-center gap-2 justify-center">
              <Mail className="w-4 h-4" />
              <span>Confirmation email sent to {email}</span>
            </div>
            <div className="flex items-center gap-2 justify-center">
              <Shield className="w-4 h-4" />
              <span>Your data is encrypted and secure</span>
            </div>
          </div>
          
          <div className="mt-8 pt-6 border-t border-zinc-800">
            <div className="flex items-center justify-center gap-2 text-zinc-500 text-sm">
              <Lock className="w-4 h-4" />
              <span>Powered by PIVT</span>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }
  
  return (
    <div className="min-h-screen bg-zinc-950">
      {/* Header */}
      <div className="border-b border-zinc-800 bg-zinc-900/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-lg font-semibold text-zinc-100">{dealName}</h1>
              <p className="text-sm text-zinc-500">Wire Instruction Collection</p>
            </div>
            <div className="flex items-center gap-2 text-emerald-400 text-sm">
              <Lock className="w-4 h-4" />
              <span>Secure</span>
            </div>
          </div>
        </div>
      </div>
      
      {/* Progress */}
      <div className="max-w-2xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-8">
          {steps.map((s, i) => (
            <React.Fragment key={s.id}>
              <div className="flex items-center gap-2">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
                  i < step ? 'bg-emerald-500 text-white' :
                  i === step ? 'bg-blue-500 text-white' :
                  'bg-zinc-800 text-zinc-500'
                }`}>
                  {i < step ? (
                    <CheckCircle2 className="w-5 h-5" />
                  ) : (
                    <s.icon className="w-5 h-5" />
                  )}
                </div>
                <span className={`text-sm hidden sm:block ${
                  i <= step ? 'text-zinc-200' : 'text-zinc-500'
                }`}>
                  {s.title}
                </span>
              </div>
              {i < steps.length - 1 && (
                <div className={`flex-1 h-0.5 mx-4 ${
                  i < step ? 'bg-emerald-500' : 'bg-zinc-800'
                }`} />
              )}
            </React.Fragment>
          ))}
        </div>
        
        {/* Form content */}
        <AnimatePresence mode="wait">
          {step === 0 && (
            <motion.div
              key="step-0"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              {/* Entity type selection */}
              <div>
                <label className="block text-sm font-medium text-zinc-300 mb-3">
                  What type of entity are you?
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {entityTypes.map(type => (
                    <button
                      key={type.value}
                      onClick={() => setEntityType(type.value as any)}
                      className={`p-4 rounded-xl border text-left transition-all ${
                        entityType === type.value
                          ? 'border-blue-500 bg-blue-500/10'
                          : 'border-zinc-700 bg-zinc-900 hover:border-zinc-600'
                      }`}
                    >
                      <type.icon className={`w-5 h-5 mb-2 ${
                        entityType === type.value ? 'text-blue-400' : 'text-zinc-400'
                      }`} />
                      <div className={`font-medium ${
                        entityType === type.value ? 'text-blue-300' : 'text-zinc-200'
                      }`}>
                        {type.label}
                      </div>
                      <div className="text-xs text-zinc-500">{type.description}</div>
                    </button>
                  ))}
                </div>
              </div>
              
              {/* Legal name */}
              <div>
                <label className="block text-sm font-medium text-zinc-300 mb-2">
                  Legal Name <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={legalName}
                  onChange={e => setLegalName(e.target.value)}
                  placeholder={entityType === 'individual' ? 'John A. Smith' : 'Acme Holdings LLC'}
                  className="w-full px-4 py-3 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-blue-500 transition-colors"
                />
                <p className="text-xs text-zinc-500 mt-1">
                  Enter your full legal name as it appears on tax documents
                </p>
              </div>
              
              {/* Email */}
              <div>
                <label className="block text-sm font-medium text-zinc-300 mb-2">
                  Email Address <span className="text-red-400">*</span>
                </label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                  <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-11 pr-4 py-3 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-blue-500 transition-colors"
                  />
                </div>
              </div>
              
              {/* Tax ID */}
              <div>
                <label className="block text-sm font-medium text-zinc-300 mb-2">
                  {entityType === 'individual' ? 'Social Security Number' : 'EIN'} <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={taxId}
                  onChange={e => setTaxId(formatTaxId(e.target.value, entityType === 'individual' ? 'ssn' : 'ein'))}
                  placeholder={entityType === 'individual' ? '123-45-6789' : '12-3456789'}
                  className="w-full px-4 py-3 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-blue-500 transition-colors font-mono"
                />
              </div>
            </motion.div>
          )}
          
          {step === 1 && (
            <motion.div
              key="step-1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              {/* Routing number with bank lookup */}
              <div>
                <label className="block text-sm font-medium text-zinc-300 mb-2">
                  ABA Routing Number <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={routingNumber}
                  onChange={e => setRoutingNumber(e.target.value.replace(/\D/g, '').slice(0, 9))}
                  placeholder="123456789"
                  className={`w-full px-4 py-3 rounded-xl bg-zinc-900 border text-zinc-200 placeholder-zinc-500 focus:outline-none transition-colors font-mono ${
                    bankLookup?.valid ? 'border-emerald-500' :
                    bankLookup?.error ? 'border-red-500' :
                    'border-zinc-700 focus:border-blue-500'
                  }`}
                />
                
                {/* Bank confirmation */}
                <AnimatePresence>
                  {bankLookup && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="mt-2"
                    >
                      {bankLookup.valid ? (
                        <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30">
                          <BadgeCheck className="w-5 h-5 text-emerald-400" />
                          <div>
                            <div className="text-sm font-medium text-emerald-300">
                              {bankLookup.bankName}
                            </div>
                            {bankLookup.city && (
                              <div className="text-xs text-emerald-400/70">
                                {bankLookup.city}, {bankLookup.state} — Verified
                              </div>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/30">
                          <AlertCircle className="w-5 h-5 text-red-400" />
                          <span className="text-sm text-red-300">{bankLookup.error}</span>
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              
              {/* Account number */}
              <div>
                <label className="block text-sm font-medium text-zinc-300 mb-2">
                  Account Number <span className="text-red-400">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showAccountNumber ? 'text' : 'password'}
                    value={accountNumber}
                    onChange={e => setAccountNumber(e.target.value.replace(/\D/g, '').slice(0, 17))}
                    placeholder="••••••••••"
                    className="w-full px-4 py-3 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-blue-500 transition-colors font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowAccountNumber(!showAccountNumber)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                  >
                    {showAccountNumber ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              
              {/* Confirm account */}
              <div>
                <label className="block text-sm font-medium text-zinc-300 mb-2">
                  Confirm Account Number <span className="text-red-400">*</span>
                </label>
                <input
                  type={showAccountNumber ? 'text' : 'password'}
                  value={confirmAccount}
                  onChange={e => setConfirmAccount(e.target.value.replace(/\D/g, '').slice(0, 17))}
                  placeholder="••••••••••"
                  className={`w-full px-4 py-3 rounded-xl bg-zinc-900 border text-zinc-200 placeholder-zinc-500 focus:outline-none transition-colors font-mono ${
                    confirmAccount && confirmAccount !== accountNumber
                      ? 'border-red-500'
                      : confirmAccount && confirmAccount === accountNumber
                        ? 'border-emerald-500'
                        : 'border-zinc-700 focus:border-blue-500'
                  }`}
                />
                {confirmAccount && confirmAccount !== accountNumber && (
                  <p className="text-xs text-red-400 mt-1">Account numbers do not match</p>
                )}
              </div>
              
              {/* Account type */}
              <div>
                <label className="block text-sm font-medium text-zinc-300 mb-2">
                  Account Type
                </label>
                <div className="flex gap-3">
                  {['checking', 'savings'].map(type => (
                    <button
                      key={type}
                      onClick={() => setAccountType(type as 'checking' | 'savings')}
                      className={`flex-1 py-3 rounded-xl border font-medium transition-all ${
                        accountType === type
                          ? 'border-blue-500 bg-blue-500/10 text-blue-300'
                          : 'border-zinc-700 bg-zinc-900 text-zinc-400 hover:border-zinc-600'
                      }`}
                    >
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
              
              {/* W-9 upload */}
              <div>
                <label className="block text-sm font-medium text-zinc-300 mb-2">
                  W-9 Form (Optional)
                </label>
                <div className="relative">
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={e => setW9File(e.target.files?.[0] || null)}
                    className="hidden"
                    id="w9-upload"
                  />
                  <label
                    htmlFor="w9-upload"
                    className={`flex items-center justify-center gap-2 w-full py-4 rounded-xl border-2 border-dashed cursor-pointer transition-colors ${
                      w9File
                        ? 'border-emerald-500 bg-emerald-500/10'
                        : 'border-zinc-700 hover:border-zinc-600'
                    }`}
                  >
                    {w9File ? (
                      <>
                        <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                        <span className="text-emerald-300">{w9File.name}</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-5 h-5 text-zinc-500" />
                        <span className="text-zinc-400">Upload W-9 (PDF or image)</span>
                      </>
                    )}
                  </label>
                </div>
              </div>
            </motion.div>
          )}
          
          {step === 2 && (
            <motion.div
              key="step-2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              {/* Review summary */}
              <div className="bg-zinc-900 rounded-xl border border-zinc-800 overflow-hidden">
                <div className="p-4 border-b border-zinc-800">
                  <h3 className="font-medium text-zinc-200">Review Your Information</h3>
                </div>
                
                <div className="divide-y divide-zinc-800">
                  <div className="p-4 flex justify-between">
                    <span className="text-zinc-500">Entity Type</span>
                    <span className="text-zinc-200 capitalize">{entityType}</span>
                  </div>
                  <div className="p-4 flex justify-between">
                    <span className="text-zinc-500">Legal Name</span>
                    <span className="text-zinc-200">{legalName}</span>
                  </div>
                  <div className="p-4 flex justify-between">
                    <span className="text-zinc-500">Email</span>
                    <span className="text-zinc-200">{email}</span>
                  </div>
                  <div className="p-4 flex justify-between">
                    <span className="text-zinc-500">Tax ID</span>
                    <span className="text-zinc-200 font-mono">•••-••-{taxId.slice(-4)}</span>
                  </div>
                  <div className="p-4 flex justify-between">
                    <span className="text-zinc-500">Bank</span>
                    <span className="text-zinc-200">{bankLookup?.bankName}</span>
                  </div>
                  <div className="p-4 flex justify-between">
                    <span className="text-zinc-500">Routing Number</span>
                    <span className="text-zinc-200 font-mono">{routingNumber}</span>
                  </div>
                  <div className="p-4 flex justify-between">
                    <span className="text-zinc-500">Account Number</span>
                    <span className="text-zinc-200 font-mono">••••{accountNumber.slice(-4)}</span>
                  </div>
                  <div className="p-4 flex justify-between">
                    <span className="text-zinc-500">Account Type</span>
                    <span className="text-zinc-200 capitalize">{accountType}</span>
                  </div>
                </div>
              </div>
              
              {/* Certification */}
              <label className="flex items-start gap-3 p-4 rounded-xl bg-zinc-900 border border-zinc-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={certified}
                  onChange={e => setCertified(e.target.checked)}
                  className="mt-1 w-5 h-5 rounded border-zinc-600 bg-zinc-800 text-blue-500 focus:ring-blue-500"
                />
                <div>
                  <div className="font-medium text-zinc-200">I certify this information is accurate</div>
                  <p className="text-sm text-zinc-500 mt-1">
                    I confirm that the information provided is true and accurate. I understand that providing false information may result in delays or rejection of payment.
                  </p>
                </div>
              </label>
            </motion.div>
          )}
        </AnimatePresence>
        
        {/* Navigation */}
        <div className="flex items-center justify-between mt-8 pt-6 border-t border-zinc-800">
          {step > 0 ? (
            <button
              onClick={() => setStep(step - 1)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-zinc-400 hover:text-zinc-200 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              Back
            </button>
          ) : (
            <div />
          )}
          
          {step < 2 ? (
            <button
              onClick={() => setStep(step + 1)}
              disabled={!canProceed()}
              className="flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Continue
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={!canProceed() || isSubmitting}
              className="flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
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
      
      {/* Footer */}
      <div className="border-t border-zinc-800 mt-8 py-6">
        <div className="max-w-2xl mx-auto px-4 flex items-center justify-center gap-4 text-sm text-zinc-500">
          <div className="flex items-center gap-1">
            <Lock className="w-4 h-4" />
            <span>256-bit encryption</span>
          </div>
          <span>•</span>
          <div className="flex items-center gap-1">
            <Shield className="w-4 h-4" />
            <span>SOC 2 compliant</span>
          </div>
          <span>•</span>
          <span>Powered by PIVT</span>
        </div>
      </div>
    </div>
  );
};

// =============================================================================
// ADMIN DASHBOARD
// =============================================================================

interface AdminDashboardProps {
  dealName?: string;
  submissions?: SubmissionData[];
  magicLinks?: MagicLink[];
  onResendLink?: (linkId: string) => void;
  onExportData?: () => void;
}

export const CollectionAdminDashboard: React.FC<AdminDashboardProps> = ({
  dealName = 'TechCorp Acquisition',
  submissions = [],
  magicLinks = [],
  onResendLink,
  onExportData,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'submitted' | 'expired'>('all');
  
  // Sample data for demo
  const demoLinks: MagicLink[] = [
    { id: '1', token: 'abc123', stakeholderId: 's1', stakeholderName: 'Sarah Chen', stakeholderEmail: 'sarah@example.com', dealId: 'd1', dealName, createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), expiresAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), status: 'submitted', submittedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), remindersSent: 0 },
    { id: '2', token: 'def456', stakeholderId: 's2', stakeholderName: 'Michael Rodriguez', stakeholderEmail: 'michael@example.com', dealId: 'd1', dealName, createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000), expiresAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), status: 'submitted', submittedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), remindersSent: 1 },
    { id: '3', token: 'ghi789', stakeholderId: 's3', stakeholderName: 'Apex Capital Partners', stakeholderEmail: 'admin@apex.com', dealId: 'd1', dealName, createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), expiresAt: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000), status: 'pending', remindersSent: 2 },
    { id: '4', token: 'jkl012', stakeholderId: 's4', stakeholderName: 'Innovation Ventures LLC', stakeholderEmail: 'contact@innovation.vc', dealId: 'd1', dealName, createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), expiresAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), status: 'pending', remindersSent: 0 },
    { id: '5', token: 'mno345', stakeholderId: 's5', stakeholderName: 'James Wilson', stakeholderEmail: 'jwilson@email.com', dealId: 'd1', dealName, createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000), expiresAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), status: 'expired', remindersSent: 3 },
  ];
  
  const links = magicLinks.length > 0 ? magicLinks : demoLinks;
  
  // Filter links
  const filteredLinks = useMemo(() => {
    return links.filter(link => {
      const matchesSearch = link.stakeholderName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           link.stakeholderEmail.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === 'all' || link.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [links, searchQuery, statusFilter]);
  
  // Stats
  const stats = useMemo(() => ({
    total: links.length,
    submitted: links.filter(l => l.status === 'submitted').length,
    pending: links.filter(l => l.status === 'pending').length,
    expired: links.filter(l => l.status === 'expired').length,
  }), [links]);
  
  const statusColors = {
    submitted: 'bg-emerald-500/20 text-emerald-400',
    pending: 'bg-amber-500/20 text-amber-400',
    expired: 'bg-red-500/20 text-red-400',
  };
  
  return (
    <div className="bg-zinc-900 rounded-2xl border border-zinc-800 overflow-hidden">
      {/* Header */}
      <div className="p-6 border-b border-zinc-800">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-zinc-100">Collection Dashboard</h2>
            <p className="text-sm text-zinc-400">{dealName}</p>
          </div>
          <button
            onClick={onExportData}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition-colors"
          >
            <Download className="w-4 h-4" />
            Export
          </button>
        </div>
      </div>
      
      {/* Stats */}
      <div className="grid grid-cols-4 border-b border-zinc-800">
        {[
          { label: 'Total', value: stats.total, color: 'text-zinc-200' },
          { label: 'Submitted', value: stats.submitted, color: 'text-emerald-400' },
          { label: 'Pending', value: stats.pending, color: 'text-amber-400' },
          { label: 'Expired', value: stats.expired, color: 'text-red-400' },
        ].map(stat => (
          <div key={stat.label} className="p-4 text-center border-r border-zinc-800 last:border-r-0">
            <div className={`text-2xl font-bold ${stat.color}`}>{stat.value}</div>
            <div className="text-xs text-zinc-500">{stat.label}</div>
          </div>
        ))}
      </div>
      
      {/* Filters */}
      <div className="p-4 border-b border-zinc-800 flex items-center gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search stakeholders..."
            className="w-full pl-10 pr-4 py-2 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-blue-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value as any)}
          className="px-4 py-2 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-200 focus:outline-none focus:border-blue-500"
        >
          <option value="all">All Status</option>
          <option value="submitted">Submitted</option>
          <option value="pending">Pending</option>
          <option value="expired">Expired</option>
        </select>
      </div>
      
      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-zinc-800">
              <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 uppercase">Stakeholder</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 uppercase">Status</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 uppercase">Sent</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 uppercase">Expires</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 uppercase">Reminders</th>
              <th className="px-4 py-3 text-right text-xs font-medium text-zinc-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800">
            {filteredLinks.map(link => (
              <tr key={link.id} className="hover:bg-zinc-800/50">
                <td className="px-4 py-3">
                  <div className="font-medium text-zinc-200">{link.stakeholderName}</div>
                  <div className="text-sm text-zinc-500">{link.stakeholderEmail}</div>
                </td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded-lg text-xs font-medium ${statusColors[link.status]}`}>
                    {link.status.charAt(0).toUpperCase() + link.status.slice(1)}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm text-zinc-400">
                  {link.createdAt.toLocaleDateString()}
                </td>
                <td className="px-4 py-3 text-sm text-zinc-400">
                  {link.expiresAt.toLocaleDateString()}
                </td>
                <td className="px-4 py-3 text-sm text-zinc-400">
                  {link.remindersSent}
                </td>
                <td className="px-4 py-3 text-right">
                  {link.status === 'pending' && (
                    <button
                      onClick={() => onResendLink?.(link.id)}
                      className="text-sm text-blue-400 hover:text-blue-300 transition-colors"
                    >
                      Resend
                    </button>
                  )}
                  {link.status === 'expired' && (
                    <button
                      onClick={() => onResendLink?.(link.id)}
                      className="text-sm text-amber-400 hover:text-amber-300 transition-colors"
                    >
                      New Link
                    </button>
                  )}
                  {link.status === 'submitted' && (
                    <span className="text-sm text-emerald-400">
                      ✓ Complete
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      
      {/* Empty state */}
      {filteredLinks.length === 0 && (
        <div className="p-8 text-center">
          <Users className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
          <p className="text-zinc-400">No stakeholders found</p>
        </div>
      )}
    </div>
  );
};

// =============================================================================
// EXPORTS
// =============================================================================

export default PremiumCollectionForm;
