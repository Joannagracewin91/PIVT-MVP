/**
 * PIVT Execution Adapters
 * Simulated and Manual adapters for payment execution
 */

import { v4 as uuidv4 } from 'uuid';

// Types
export interface PaymentInstruction {
  id: string;
  stakeholderId: string;
  stakeholderName: string;
  amountCents: number;
  currency: string;
  wireInstructions: {
    bankName: string;
    routingNumber: string;
    accountNumber: string;
    accountHolderName: string;
    accountType: 'checking' | 'savings';
    swiftCode?: string;
    iban?: string;
    intermediaryBank?: string;
  };
  reference: string;
  memo?: string;
}

export interface ExecutionResult {
  paymentId: string;
  status: 'sent' | 'failed' | 'pending';
  bankReference?: string;
  errorCode?: string;
  errorMessage?: string;
  timestamp: Date;
  confirmationDetails?: {
    traceNumber?: string;
    fedReference?: string;
    valueDate?: Date;
  };
}

export interface ExecutionBatch {
  batchId: string;
  payments: PaymentInstruction[];
  totalAmountCents: number;
  createdAt: Date;
  status: 'pending' | 'executing' | 'completed' | 'failed';
  results: ExecutionResult[];
}

export interface ExecutionConfig {
  type: 'simulated' | 'manual';
  simulated?: {
    successRate: number; // 0-100
    delayMs: number;
    failureCodes: string[];
    returnProbability: number; // 0-100
  };
  manual?: {
    exportFormat: 'csv' | 'pdf' | 'both';
    confirmationRequired: boolean;
  };
}

// Error codes for simulated failures
const ERROR_CODES = {
  AC02: 'Invalid Account Number',
  AC04: 'Closed Account',
  AC06: 'Blocked Account',
  AM04: 'Insufficient Funds',
  BE04: 'Missing Creditor Address',
  RC01: 'Bank Identifier Incorrect',
  FOCR: 'Following Cancellation Request',
  DUPL: 'Duplicate Payment',
  TECH: 'Technical Error',
};

/**
 * Base Execution Adapter
 */
abstract class ExecutionAdapter {
  protected config: ExecutionConfig;
  
  constructor(config: ExecutionConfig) {
    this.config = config;
  }
  
  abstract execute(batch: ExecutionBatch): Promise<ExecutionResult[]>;
  abstract getStatus(paymentId: string): Promise<ExecutionResult | null>;
  abstract cancel(paymentId: string): Promise<boolean>;
}

/**
 * Simulated Execution Adapter
 * For testing and demo purposes
 */
export class SimulatedExecutionAdapter extends ExecutionAdapter {
  private executionLog: Map<string, ExecutionResult> = new Map();
  
  constructor(config: ExecutionConfig) {
    super(config);
    if (config.type !== 'simulated') {
      throw new Error('SimulatedExecutionAdapter requires simulated config');
    }
  }
  
  async execute(batch: ExecutionBatch): Promise<ExecutionResult[]> {
    const results: ExecutionResult[] = [];
    const simConfig = this.config.simulated!;
    
    for (const payment of batch.payments) {
      // Simulate processing delay
      if (simConfig.delayMs > 0) {
        await new Promise(resolve => setTimeout(resolve, simConfig.delayMs));
      }
      
      // Determine success/failure based on success rate
      const isSuccess = Math.random() * 100 < simConfig.successRate;
      
      let result: ExecutionResult;
      
      if (isSuccess) {
        // Check for simulated return
        const isReturned = Math.random() * 100 < simConfig.returnProbability;
        
        if (isReturned) {
          const errorCode = simConfig.failureCodes[
            Math.floor(Math.random() * simConfig.failureCodes.length)
          ] || 'AC02';
          
          result = {
            paymentId: payment.id,
            status: 'failed',
            errorCode,
            errorMessage: ERROR_CODES[errorCode as keyof typeof ERROR_CODES] || 'Unknown Error',
            timestamp: new Date(),
          };
        } else {
          result = {
            paymentId: payment.id,
            status: 'sent',
            bankReference: `SIM-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`,
            timestamp: new Date(),
            confirmationDetails: {
              traceNumber: `T${Date.now()}`,
              fedReference: `FED${Math.random().toString(36).substr(2, 12).toUpperCase()}`,
              valueDate: new Date(Date.now() + 24 * 60 * 60 * 1000), // T+1
            },
          };
        }
      } else {
        const errorCode = simConfig.failureCodes[
          Math.floor(Math.random() * simConfig.failureCodes.length)
        ] || 'TECH';
        
        result = {
          paymentId: payment.id,
          status: 'failed',
          errorCode,
          errorMessage: ERROR_CODES[errorCode as keyof typeof ERROR_CODES] || 'Technical Error',
          timestamp: new Date(),
        };
      }
      
      this.executionLog.set(payment.id, result);
      results.push(result);
    }
    
    return results;
  }
  
  async getStatus(paymentId: string): Promise<ExecutionResult | null> {
    return this.executionLog.get(paymentId) || null;
  }
  
  async cancel(paymentId: string): Promise<boolean> {
    const existing = this.executionLog.get(paymentId);
    if (existing && existing.status === 'pending') {
      this.executionLog.set(paymentId, {
        ...existing,
        status: 'failed',
        errorCode: 'FOCR',
        errorMessage: 'Following Cancellation Request',
        timestamp: new Date(),
      });
      return true;
    }
    return false;
  }
}

/**
 * Manual Execution Adapter
 * Exports payment files for manual processing
 */
export class ManualExecutionAdapter extends ExecutionAdapter {
  private pendingPayments: Map<string, PaymentInstruction> = new Map();
  private confirmations: Map<string, ExecutionResult> = new Map();
  
  constructor(config: ExecutionConfig) {
    super(config);
    if (config.type !== 'manual') {
      throw new Error('ManualExecutionAdapter requires manual config');
    }
  }
  
  async execute(batch: ExecutionBatch): Promise<ExecutionResult[]> {
    const results: ExecutionResult[] = [];
    
    // Mark all payments as pending
    for (const payment of batch.payments) {
      this.pendingPayments.set(payment.id, payment);
      
      results.push({
        paymentId: payment.id,
        status: 'pending',
        timestamp: new Date(),
      });
    }
    
    return results;
  }
  
  /**
   * Generate CSV export for manual processing
   */
  generateCSV(batch: ExecutionBatch): string {
    const headers = [
      'Payment ID',
      'Stakeholder Name',
      'Amount',
      'Currency',
      'Bank Name',
      'Routing Number',
      'Account Number',
      'Account Holder',
      'Account Type',
      'Reference',
      'Memo',
    ];
    
    const rows = batch.payments.map(p => [
      p.id,
      p.stakeholderName,
      (p.amountCents / 100).toFixed(2),
      p.currency,
      p.wireInstructions.bankName,
      p.wireInstructions.routingNumber,
      p.wireInstructions.accountNumber,
      p.wireInstructions.accountHolderName,
      p.wireInstructions.accountType,
      p.reference,
      p.memo || '',
    ]);
    
    return [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(',')),
    ].join('\n');
  }
  
  /**
   * Generate PDF export (returns HTML for PDF generation)
   */
  generatePDFContent(batch: ExecutionBatch): string {
    const totalAmount = batch.payments.reduce((sum, p) => sum + p.amountCents, 0);
    
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; padding: 40px; }
          h1 { color: #1a1a2e; }
          .header { margin-bottom: 30px; }
          .summary { background: #f5f5f5; padding: 20px; border-radius: 8px; margin-bottom: 30px; }
          table { width: 100%; border-collapse: collapse; }
          th, td { padding: 12px; text-align: left; border-bottom: 1px solid #ddd; }
          th { background: #1a1a2e; color: white; }
          .amount { text-align: right; font-family: monospace; }
          .footer { margin-top: 40px; font-size: 12px; color: #666; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Payment Batch Export</h1>
          <p>Batch ID: ${batch.batchId}</p>
          <p>Generated: ${new Date().toISOString()}</p>
        </div>
        
        <div class="summary">
          <h3>Summary</h3>
          <p>Total Payments: ${batch.payments.length}</p>
          <p>Total Amount: $${(totalAmount / 100).toLocaleString()}</p>
        </div>
        
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Stakeholder</th>
              <th>Bank</th>
              <th>Account</th>
              <th class="amount">Amount</th>
            </tr>
          </thead>
          <tbody>
            ${batch.payments.map((p, i) => `
              <tr>
                <td>${i + 1}</td>
                <td>${p.stakeholderName}</td>
                <td>${p.wireInstructions.bankName}</td>
                <td>****${p.wireInstructions.accountNumber.slice(-4)}</td>
                <td class="amount">$${(p.amountCents / 100).toLocaleString()}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        
        <div class="footer">
          <p>This document is confidential. Handle according to your organization's security policies.</p>
        </div>
      </body>
      </html>
    `;
  }
  
  /**
   * Confirm a payment was processed
   */
  confirmPayment(paymentId: string, bankReference: string): ExecutionResult {
    const result: ExecutionResult = {
      paymentId,
      status: 'sent',
      bankReference,
      timestamp: new Date(),
    };
    
    this.confirmations.set(paymentId, result);
    this.pendingPayments.delete(paymentId);
    
    return result;
  }
  
  /**
   * Mark a payment as failed
   */
  failPayment(paymentId: string, errorCode: string, errorMessage: string): ExecutionResult {
    const result: ExecutionResult = {
      paymentId,
      status: 'failed',
      errorCode,
      errorMessage,
      timestamp: new Date(),
    };
    
    this.confirmations.set(paymentId, result);
    this.pendingPayments.delete(paymentId);
    
    return result;
  }
  
  async getStatus(paymentId: string): Promise<ExecutionResult | null> {
    if (this.confirmations.has(paymentId)) {
      return this.confirmations.get(paymentId)!;
    }
    if (this.pendingPayments.has(paymentId)) {
      return {
        paymentId,
        status: 'pending',
        timestamp: new Date(),
      };
    }
    return null;
  }
  
  async cancel(paymentId: string): Promise<boolean> {
    if (this.pendingPayments.has(paymentId)) {
      this.pendingPayments.delete(paymentId);
      this.confirmations.set(paymentId, {
        paymentId,
        status: 'failed',
        errorCode: 'FOCR',
        errorMessage: 'Cancelled before processing',
        timestamp: new Date(),
      });
      return true;
    }
    return false;
  }
  
  getPendingPayments(): PaymentInstruction[] {
    return Array.from(this.pendingPayments.values());
  }
}

/**
 * Create execution adapter based on config
 */
export function createExecutionAdapter(config: ExecutionConfig): ExecutionAdapter {
  switch (config.type) {
    case 'simulated':
      return new SimulatedExecutionAdapter(config);
    case 'manual':
      return new ManualExecutionAdapter(config);
    default:
      throw new Error(`Unknown adapter type: ${config.type}`);
  }
}

/**
 * Default configs
 */
export const DEFAULT_SIMULATED_CONFIG: ExecutionConfig = {
  type: 'simulated',
  simulated: {
    successRate: 95,
    delayMs: 500,
    failureCodes: ['AC02', 'AC04', 'AM04', 'TECH'],
    returnProbability: 5,
  },
};

export const DEFAULT_MANUAL_CONFIG: ExecutionConfig = {
  type: 'manual',
  manual: {
    exportFormat: 'both',
    confirmationRequired: true,
  },
};

/**
 * Bank transaction matching utilities
 */
export interface BankTransaction {
  id: string;
  date: Date;
  amount: number; // Negative for outflows
  description: string;
  reference?: string;
  counterparty?: string;
}

export interface MatchResult {
  transactionId: string;
  paymentId: string | null;
  confidence: number; // 0-100
  matchType: 'exact' | 'fuzzy' | 'amount_only' | 'unmatched';
  variance?: number;
}

/**
 * Auto-match bank transactions to payments
 */
export function autoMatchTransactions(
  transactions: BankTransaction[],
  payments: PaymentInstruction[]
): MatchResult[] {
  const results: MatchResult[] = [];
  const matchedPayments = new Set<string>();
  
  for (const tx of transactions) {
    let bestMatch: MatchResult = {
      transactionId: tx.id,
      paymentId: null,
      confidence: 0,
      matchType: 'unmatched',
    };
    
    for (const payment of payments) {
      if (matchedPayments.has(payment.id)) continue;
      
      const txAmount = Math.abs(tx.amount);
      const paymentAmount = payment.amountCents / 100;
      
      // Exact amount match
      if (Math.abs(txAmount - paymentAmount) < 0.01) {
        // Check for name match
        const nameMatch = tx.counterparty?.toLowerCase().includes(
          payment.stakeholderName.toLowerCase().split(' ')[0]
        ) || tx.description.toLowerCase().includes(
          payment.stakeholderName.toLowerCase().split(' ')[0]
        );
        
        // Check for reference match
        const refMatch = tx.reference === payment.reference ||
          tx.description.includes(payment.reference);
        
        let confidence = 50; // Base for amount match
        if (nameMatch) confidence += 30;
        if (refMatch) confidence += 20;
        
        if (confidence > bestMatch.confidence) {
          bestMatch = {
            transactionId: tx.id,
            paymentId: payment.id,
            confidence,
            matchType: refMatch ? 'exact' : nameMatch ? 'fuzzy' : 'amount_only',
          };
        }
      }
      // Close amount match (within $500 for fees)
      else if (Math.abs(txAmount - paymentAmount) <= 500) {
        const nameMatch = tx.counterparty?.toLowerCase().includes(
          payment.stakeholderName.toLowerCase().split(' ')[0]
        );
        
        if (nameMatch) {
          const confidence = 40;
          if (confidence > bestMatch.confidence) {
            bestMatch = {
              transactionId: tx.id,
              paymentId: payment.id,
              confidence,
              matchType: 'fuzzy',
              variance: txAmount - paymentAmount,
            };
          }
        }
      }
    }
    
    if (bestMatch.paymentId) {
      matchedPayments.add(bestMatch.paymentId);
    }
    
    results.push(bestMatch);
  }
  
  return results;
}

/**
 * Parse bank CSV file
 */
export function parseBankCSV(csvContent: string): BankTransaction[] {
  const lines = csvContent.trim().split('\n');
  if (lines.length < 2) return [];
  
  const headers = lines[0].toLowerCase().split(',').map(h => h.trim().replace(/"/g, ''));
  const transactions: BankTransaction[] = [];
  
  // Find column indices
  const dateIdx = headers.findIndex(h => h.includes('date'));
  const amountIdx = headers.findIndex(h => h.includes('amount'));
  const descIdx = headers.findIndex(h => h.includes('description') || h.includes('memo'));
  const refIdx = headers.findIndex(h => h.includes('reference') || h.includes('trace'));
  
  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',').map(v => v.trim().replace(/"/g, ''));
    
    if (values.length < Math.max(dateIdx, amountIdx, descIdx) + 1) continue;
    
    const amount = parseFloat(values[amountIdx]?.replace(/[$,]/g, '') || '0');
    if (isNaN(amount)) continue;
    
    transactions.push({
      id: uuidv4(),
      date: new Date(values[dateIdx] || new Date()),
      amount,
      description: values[descIdx] || '',
      reference: refIdx >= 0 ? values[refIdx] : undefined,
    });
  }
  
  return transactions;
}

export type { ExecutionAdapter };
