/**
 * PIVT Wire Instruction Generator
 * Generates formatted wire instructions from verified entities
 */

// Wire format types
export type WireFormat = 'fedwire' | 'swift' | 'ach' | 'generic';

// Wire instruction data structure
export interface WireInstruction {
  id: string;
  format: WireFormat;
  beneficiary: {
    name: string;
    address?: string;
    accountNumber: string;
    accountType?: 'checking' | 'savings';
  };
  bank: {
    name: string;
    address?: string;
    routingNumber?: string; // ABA for domestic
    swiftCode?: string; // BIC for international
    intermediaryBank?: {
      name: string;
      swiftCode: string;
    };
  };
  payment: {
    amount: number;
    currency: string;
    reference: string;
    purpose?: string;
  };
  verification: {
    verifiedAt: Date;
    verifiedBy: string;
    checksCompleted: string[];
    discrepanciesResolved: number;
  };
  metadata: {
    dealId: string;
    dealName: string;
    stakeholderId: string;
    generatedAt: Date;
    expiresAt?: Date;
  };
}

// Verification check types
export interface VerificationCheck {
  name: string;
  status: 'pass' | 'fail' | 'warning' | 'skipped';
  message: string;
  timestamp: Date;
}

// Generate unique wire instruction ID
function generateWireId(): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `PIVT-WIRE-${timestamp}-${random}`;
}

// Format currency
function formatCurrency(amount: number, currency: string = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

// Format date
function formatDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'short',
  });
}

// Mask account number for display
function maskAccountNumber(accountNumber: string): string {
  if (accountNumber.length <= 4) return accountNumber;
  return '*'.repeat(accountNumber.length - 4) + accountNumber.slice(-4);
}

// Generate Fedwire format
export function generateFedwireFormat(wire: WireInstruction): string {
  const lines: string[] = [];
  
  lines.push('═══════════════════════════════════════════════════════════════════');
  lines.push('                    FEDWIRE PAYMENT INSTRUCTIONS');
  lines.push('═══════════════════════════════════════════════════════════════════');
  lines.push('');
  lines.push(`Wire Reference: ${wire.id}`);
  lines.push(`Generated: ${formatDate(wire.metadata.generatedAt)}`);
  lines.push(`Deal: ${wire.metadata.dealName}`);
  lines.push('');
  lines.push('───────────────────────────────────────────────────────────────────');
  lines.push('PAYMENT DETAILS');
  lines.push('───────────────────────────────────────────────────────────────────');
  lines.push(`Amount: ${formatCurrency(wire.payment.amount, wire.payment.currency)}`);
  lines.push(`Reference: ${wire.payment.reference}`);
  if (wire.payment.purpose) {
    lines.push(`Purpose: ${wire.payment.purpose}`);
  }
  lines.push('');
  lines.push('───────────────────────────────────────────────────────────────────');
  lines.push('BENEFICIARY INFORMATION');
  lines.push('───────────────────────────────────────────────────────────────────');
  lines.push(`Name: ${wire.beneficiary.name}`);
  if (wire.beneficiary.address) {
    lines.push(`Address: ${wire.beneficiary.address}`);
  }
  lines.push(`Account Number: ${wire.beneficiary.accountNumber}`);
  if (wire.beneficiary.accountType) {
    lines.push(`Account Type: ${wire.beneficiary.accountType.toUpperCase()}`);
  }
  lines.push('');
  lines.push('───────────────────────────────────────────────────────────────────');
  lines.push('RECEIVING BANK');
  lines.push('───────────────────────────────────────────────────────────────────');
  lines.push(`Bank Name: ${wire.bank.name}`);
  if (wire.bank.address) {
    lines.push(`Bank Address: ${wire.bank.address}`);
  }
  lines.push(`ABA Routing Number: ${wire.bank.routingNumber}`);
  lines.push('');
  lines.push('───────────────────────────────────────────────────────────────────');
  lines.push('VERIFICATION ATTESTATION');
  lines.push('───────────────────────────────────────────────────────────────────');
  lines.push(`Verified By: ${wire.verification.verifiedBy}`);
  lines.push(`Verified At: ${formatDate(wire.verification.verifiedAt)}`);
  lines.push(`Checks Completed: ${wire.verification.checksCompleted.length}`);
  wire.verification.checksCompleted.forEach(check => {
    lines.push(`  ✓ ${check}`);
  });
  if (wire.verification.discrepanciesResolved > 0) {
    lines.push(`Discrepancies Resolved: ${wire.verification.discrepanciesResolved}`);
  }
  lines.push('');
  lines.push('═══════════════════════════════════════════════════════════════════');
  lines.push('This wire instruction was generated and verified by PIVT.');
  lines.push('Verification ID: ' + wire.id);
  lines.push('═══════════════════════════════════════════════════════════════════');
  
  return lines.join('\n');
}

// Generate SWIFT format
export function generateSwiftFormat(wire: WireInstruction): string {
  const lines: string[] = [];
  
  lines.push('═══════════════════════════════════════════════════════════════════');
  lines.push('                    SWIFT PAYMENT INSTRUCTIONS');
  lines.push('                         (MT103 Format)');
  lines.push('═══════════════════════════════════════════════════════════════════');
  lines.push('');
  lines.push(`Wire Reference: ${wire.id}`);
  lines.push(`Generated: ${formatDate(wire.metadata.generatedAt)}`);
  lines.push(`Deal: ${wire.metadata.dealName}`);
  lines.push('');
  lines.push('───────────────────────────────────────────────────────────────────');
  lines.push('SWIFT MESSAGE FIELDS');
  lines.push('───────────────────────────────────────────────────────────────────');
  lines.push(`:20: Transaction Reference: ${wire.id.substring(0, 16)}`);
  lines.push(`:23B: Bank Operation Code: CRED`);
  lines.push(`:32A: Value Date/Currency/Amount:`);
  lines.push(`      ${new Date().toISOString().split('T')[0].replace(/-/g, '')}${wire.payment.currency}${wire.payment.amount.toFixed(2)}`);
  lines.push(`:50K: Ordering Customer:`);
  lines.push(`      /${wire.metadata.dealName}`);
  lines.push(`:59: Beneficiary:`);
  lines.push(`      /${wire.beneficiary.accountNumber}`);
  lines.push(`      ${wire.beneficiary.name}`);
  if (wire.beneficiary.address) {
    lines.push(`      ${wire.beneficiary.address}`);
  }
  lines.push(`:57A: Account With Institution:`);
  lines.push(`      ${wire.bank.swiftCode || 'N/A'}`);
  lines.push(`      ${wire.bank.name}`);
  if (wire.bank.intermediaryBank) {
    lines.push(`:56A: Intermediary Bank:`);
    lines.push(`      ${wire.bank.intermediaryBank.swiftCode}`);
    lines.push(`      ${wire.bank.intermediaryBank.name}`);
  }
  lines.push(`:70: Remittance Information:`);
  lines.push(`      ${wire.payment.reference}`);
  lines.push(`:71A: Details of Charges: SHA`);
  lines.push('');
  lines.push('───────────────────────────────────────────────────────────────────');
  lines.push('VERIFICATION ATTESTATION');
  lines.push('───────────────────────────────────────────────────────────────────');
  lines.push(`Verified By: ${wire.verification.verifiedBy}`);
  lines.push(`Verified At: ${formatDate(wire.verification.verifiedAt)}`);
  lines.push(`Checks Completed: ${wire.verification.checksCompleted.length}`);
  wire.verification.checksCompleted.forEach(check => {
    lines.push(`  ✓ ${check}`);
  });
  lines.push('');
  lines.push('═══════════════════════════════════════════════════════════════════');
  lines.push('This wire instruction was generated and verified by PIVT.');
  lines.push('═══════════════════════════════════════════════════════════════════');
  
  return lines.join('\n');
}

// Generate ACH format
export function generateAchFormat(wire: WireInstruction): string {
  const lines: string[] = [];
  
  lines.push('═══════════════════════════════════════════════════════════════════');
  lines.push('                    ACH PAYMENT INSTRUCTIONS');
  lines.push('═══════════════════════════════════════════════════════════════════');
  lines.push('');
  lines.push(`Reference: ${wire.id}`);
  lines.push(`Generated: ${formatDate(wire.metadata.generatedAt)}`);
  lines.push('');
  lines.push('───────────────────────────────────────────────────────────────────');
  lines.push('PAYMENT DETAILS');
  lines.push('───────────────────────────────────────────────────────────────────');
  lines.push(`Amount: ${formatCurrency(wire.payment.amount, wire.payment.currency)}`);
  lines.push(`SEC Code: CCD (Corporate Credit or Debit)`);
  lines.push(`Entry Description: ${wire.payment.reference.substring(0, 10)}`);
  lines.push('');
  lines.push('───────────────────────────────────────────────────────────────────');
  lines.push('RECEIVER INFORMATION');
  lines.push('───────────────────────────────────────────────────────────────────');
  lines.push(`Receiver Name: ${wire.beneficiary.name}`);
  lines.push(`Receiver ID: ${wire.beneficiary.accountNumber}`);
  lines.push(`DFI Account Number: ${wire.beneficiary.accountNumber}`);
  lines.push(`Transaction Type: ${wire.beneficiary.accountType === 'savings' ? '32' : '22'} (${wire.beneficiary.accountType || 'checking'})`);
  lines.push('');
  lines.push('───────────────────────────────────────────────────────────────────');
  lines.push('RECEIVING DFI');
  lines.push('───────────────────────────────────────────────────────────────────');
  lines.push(`Receiving DFI Name: ${wire.bank.name}`);
  lines.push(`Receiving DFI ID: ${wire.bank.routingNumber}`);
  lines.push('');
  lines.push('───────────────────────────────────────────────────────────────────');
  lines.push('VERIFICATION');
  lines.push('───────────────────────────────────────────────────────────────────');
  lines.push(`Verified: ${formatDate(wire.verification.verifiedAt)}`);
  lines.push(`By: ${wire.verification.verifiedBy}`);
  lines.push('');
  lines.push('═══════════════════════════════════════════════════════════════════');
  
  return lines.join('\n');
}

// Generate generic format
export function generateGenericFormat(wire: WireInstruction): string {
  const lines: string[] = [];
  
  lines.push('═══════════════════════════════════════════════════════════════════');
  lines.push('                    WIRE TRANSFER INSTRUCTIONS');
  lines.push('═══════════════════════════════════════════════════════════════════');
  lines.push('');
  lines.push(`Reference Number: ${wire.id}`);
  lines.push(`Date Generated: ${formatDate(wire.metadata.generatedAt)}`);
  lines.push(`Deal: ${wire.metadata.dealName}`);
  lines.push('');
  lines.push('───────────────────────────────────────────────────────────────────');
  lines.push('PAYMENT AMOUNT');
  lines.push('───────────────────────────────────────────────────────────────────');
  lines.push(`Amount: ${formatCurrency(wire.payment.amount, wire.payment.currency)}`);
  lines.push(`Purpose: ${wire.payment.purpose || wire.payment.reference}`);
  lines.push('');
  lines.push('───────────────────────────────────────────────────────────────────');
  lines.push('BENEFICIARY (PAYEE)');
  lines.push('───────────────────────────────────────────────────────────────────');
  lines.push(`Name: ${wire.beneficiary.name}`);
  if (wire.beneficiary.address) {
    lines.push(`Address: ${wire.beneficiary.address}`);
  }
  lines.push('');
  lines.push('───────────────────────────────────────────────────────────────────');
  lines.push('BENEFICIARY BANK');
  lines.push('───────────────────────────────────────────────────────────────────');
  lines.push(`Bank Name: ${wire.bank.name}`);
  if (wire.bank.address) {
    lines.push(`Address: ${wire.bank.address}`);
  }
  if (wire.bank.routingNumber) {
    lines.push(`Routing/ABA Number: ${wire.bank.routingNumber}`);
  }
  if (wire.bank.swiftCode) {
    lines.push(`SWIFT/BIC Code: ${wire.bank.swiftCode}`);
  }
  lines.push(`Account Number: ${wire.beneficiary.accountNumber}`);
  if (wire.beneficiary.accountType) {
    lines.push(`Account Type: ${wire.beneficiary.accountType.charAt(0).toUpperCase() + wire.beneficiary.accountType.slice(1)}`);
  }
  lines.push('');
  if (wire.bank.intermediaryBank) {
    lines.push('───────────────────────────────────────────────────────────────────');
    lines.push('INTERMEDIARY BANK (IF REQUIRED)');
    lines.push('───────────────────────────────────────────────────────────────────');
    lines.push(`Bank Name: ${wire.bank.intermediaryBank.name}`);
    lines.push(`SWIFT/BIC: ${wire.bank.intermediaryBank.swiftCode}`);
    lines.push('');
  }
  lines.push('───────────────────────────────────────────────────────────────────');
  lines.push('VERIFICATION & COMPLIANCE');
  lines.push('───────────────────────────────────────────────────────────────────');
  lines.push(`Verified By: ${wire.verification.verifiedBy}`);
  lines.push(`Verification Date: ${formatDate(wire.verification.verifiedAt)}`);
  lines.push('');
  lines.push('Compliance Checks Completed:');
  wire.verification.checksCompleted.forEach(check => {
    lines.push(`  ✓ ${check}`);
  });
  lines.push('');
  if (wire.verification.discrepanciesResolved > 0) {
    lines.push(`Discrepancies Identified & Resolved: ${wire.verification.discrepanciesResolved}`);
    lines.push('');
  }
  lines.push('═══════════════════════════════════════════════════════════════════');
  lines.push('');
  lines.push('IMPORTANT: Please verify all details before initiating the wire');
  lines.push('transfer. This document serves as the official record of verified');
  lines.push('payment instructions for the referenced transaction.');
  lines.push('');
  lines.push(`Verification ID: ${wire.id}`);
  lines.push('Generated by PIVT - Intelligent Deal Disbursement Platform');
  lines.push('═══════════════════════════════════════════════════════════════════');
  
  return lines.join('\n');
}

// Generate wire instruction from entity data
export function generateWireInstruction(
  entity: {
    id: string;
    name: string;
    email?: string;
    address?: string;
    bank_name: string;
    routing_number: string;
    account_number: string;
    account_type?: 'checking' | 'savings';
    swift_code?: string;
    payment_amount: number;
  },
  dealInfo: {
    id: string;
    name: string;
    reference?: string;
  },
  verificationInfo: {
    verifiedBy: string;
    checksCompleted: string[];
    discrepanciesResolved?: number;
  }
): WireInstruction {
  const isInternational = !!entity.swift_code;
  
  return {
    id: generateWireId(),
    format: isInternational ? 'swift' : 'fedwire',
    beneficiary: {
      name: entity.name,
      address: entity.address,
      accountNumber: entity.account_number,
      accountType: entity.account_type,
    },
    bank: {
      name: entity.bank_name,
      routingNumber: entity.routing_number,
      swiftCode: entity.swift_code,
    },
    payment: {
      amount: entity.payment_amount,
      currency: 'USD',
      reference: dealInfo.reference || `${dealInfo.name} - Payment to ${entity.name}`,
      purpose: 'M&A Transaction Disbursement',
    },
    verification: {
      verifiedAt: new Date(),
      verifiedBy: verificationInfo.verifiedBy,
      checksCompleted: verificationInfo.checksCompleted,
      discrepanciesResolved: verificationInfo.discrepanciesResolved || 0,
    },
    metadata: {
      dealId: dealInfo.id,
      dealName: dealInfo.name,
      stakeholderId: entity.id,
      generatedAt: new Date(),
    },
  };
}

// Generate formatted output based on wire format
export function generateFormattedWire(wire: WireInstruction, format?: WireFormat): string {
  const outputFormat = format || wire.format;
  
  switch (outputFormat) {
    case 'fedwire':
      return generateFedwireFormat(wire);
    case 'swift':
      return generateSwiftFormat(wire);
    case 'ach':
      return generateAchFormat(wire);
    default:
      return generateGenericFormat(wire);
  }
}

// Generate batch wire instructions
export function generateBatchWireInstructions(
  entities: Array<{
    id: string;
    name: string;
    email?: string;
    address?: string;
    bank_name: string;
    routing_number: string;
    account_number: string;
    account_type?: 'checking' | 'savings';
    swift_code?: string;
    payment_amount: number;
  }>,
  dealInfo: {
    id: string;
    name: string;
    reference?: string;
  },
  verificationInfo: {
    verifiedBy: string;
    checksCompleted: string[];
  }
): { wires: WireInstruction[]; summary: string } {
  const wires = entities.map(entity => 
    generateWireInstruction(entity, dealInfo, verificationInfo)
  );
  
  const totalAmount = wires.reduce((sum, w) => sum + w.payment.amount, 0);
  
  const summary = [
    '═══════════════════════════════════════════════════════════════════',
    '                    BATCH WIRE INSTRUCTION SUMMARY',
    '═══════════════════════════════════════════════════════════════════',
    '',
    `Deal: ${dealInfo.name}`,
    `Generated: ${formatDate(new Date())}`,
    `Total Wires: ${wires.length}`,
    `Total Amount: ${formatCurrency(totalAmount)}`,
    '',
    '───────────────────────────────────────────────────────────────────',
    'WIRE BREAKDOWN',
    '───────────────────────────────────────────────────────────────────',
    ...wires.map((w, i) => 
      `${i + 1}. ${w.beneficiary.name.padEnd(30)} ${formatCurrency(w.payment.amount).padStart(15)} [${w.id}]`
    ),
    '',
    '───────────────────────────────────────────────────────────────────',
    'VERIFICATION',
    '───────────────────────────────────────────────────────────────────',
    `Verified By: ${verificationInfo.verifiedBy}`,
    `Checks Applied: ${verificationInfo.checksCompleted.join(', ')}`,
    '',
    '═══════════════════════════════════════════════════════════════════',
  ].join('\n');
  
  return { wires, summary };
}

// Export for use in components
export default {
  generateWireInstruction,
  generateFormattedWire,
  generateBatchWireInstructions,
  generateFedwireFormat,
  generateSwiftFormat,
  generateAchFormat,
  generateGenericFormat,
};
