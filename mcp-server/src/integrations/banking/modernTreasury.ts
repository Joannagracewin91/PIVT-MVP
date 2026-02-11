/**
 * Modern Treasury Banking Integration
 * Wire transfers, payment orders, bank account verification, reconciliation
 */

import { gateway } from '../gateway.js';
import crypto from 'crypto';

// Types
interface PaymentOrder {
  id: string;
  type: 'wire' | 'ach';
  status: 'pending' | 'processing' | 'sent' | 'completed' | 'returned' | 'failed';
  amount: number;
  currency: string;
  direction: 'credit' | 'debit';
  originatingAccountId: string;
  receivingAccountId?: string;
  receivingAccountType?: 'internal_account' | 'external_account';
  counterpartyId?: string;
  metadata?: Record<string, string>;
  referenceNumbers?: { referenceNumber: string; referenceNumberType: string }[];
  createdAt: string;
  effectiveDate?: string;
}

interface Counterparty {
  id: string;
  name: string;
  email?: string;
  accounts: {
    id: string;
    accountType: 'checking' | 'savings';
    routingNumber: string;
    accountNumber: string;
    bankName?: string;
  }[];
  metadata?: Record<string, string>;
}

interface InternalAccount {
  id: string;
  name: string;
  accountType: string;
  currency: string;
  bankName: string;
  accountNumber: string;
  routingNumber: string;
  balance: {
    currentBalance: number;
    availableBalance: number;
  };
}

interface Transaction {
  id: string;
  type: string;
  amount: number;
  direction: 'credit' | 'debit';
  internalAccountId: string;
  counterpartyId?: string;
  description?: string;
  postedAt: string;
  metadata?: Record<string, string>;
  reconciled: boolean;
}

// Modern Treasury Client
export class ModernTreasuryClient {
  constructor() {
    // Organization ID configured via environment
    process.env.MODERN_TREASURY_ORG_ID || 'demo-org';
  }

  /**
   * Create a counterparty (external recipient)
   */
  async createCounterparty(params: {
    name: string;
    email?: string;
    accountNumber: string;
    routingNumber: string;
    accountType: 'checking' | 'savings';
    bankName?: string;
    metadata?: Record<string, string>;
  }): Promise<Counterparty> {
    // Demo mode
    if (!process.env.MODERN_TREASURY_API_KEY) {
      const id = `cp_${crypto.randomUUID().slice(0, 12)}`;
      return {
        id,
        name: params.name,
        email: params.email,
        accounts: [{
          id: `acct_${crypto.randomUUID().slice(0, 12)}`,
          accountType: params.accountType,
          routingNumber: params.routingNumber,
          accountNumber: params.accountNumber,
          bankName: params.bankName
        }],
        metadata: params.metadata
      };
    }

    return gateway.request<Counterparty>(
      'modern_treasury',
      'POST',
      '/counterparties',
      {
        body: {
          name: params.name,
          email: params.email,
          accounts: [{
            account_type: params.accountType,
            routing_number: params.routingNumber,
            account_number: params.accountNumber,
            bank_name: params.bankName
          }],
          metadata: params.metadata
        }
      }
    );
  }

  /**
   * Verify bank account via micro-deposits
   */
  async verifyAccount(counterpartyId: string, accountId: string): Promise<{
    verificationId: string;
    status: 'pending' | 'verified' | 'failed';
    microDeposits?: { amount1: number; amount2: number };
  }> {
    if (!process.env.MODERN_TREASURY_API_KEY) {
      return {
        verificationId: `ver_${crypto.randomUUID().slice(0, 12)}`,
        status: 'pending',
        microDeposits: { amount1: 0.12, amount2: 0.34 }
      };
    }

    return gateway.request(
      'modern_treasury',
      'POST',
      `/counterparties/${counterpartyId}/accounts/${accountId}/verify`,
      { body: { verification_type: 'micro_deposits' } }
    );
  }

  /**
   * Confirm micro-deposit verification
   */
  async confirmVerification(
    verificationId: string,
    amounts: [number, number]
  ): Promise<{ status: 'verified' | 'failed' }> {
    if (!process.env.MODERN_TREASURY_API_KEY) {
      return { status: 'verified' };
    }

    return gateway.request(
      'modern_treasury',
      'POST',
      `/verifications/${verificationId}/confirm`,
      { body: { amounts } }
    );
  }

  /**
   * Create wire transfer payment order
   */
  async createWireTransfer(params: {
    amount: number;
    currency?: string;
    originatingAccountId: string;
    counterpartyId: string;
    counterpartyAccountId: string;
    description?: string;
    metadata?: Record<string, string>;
    effectiveDate?: string;
  }): Promise<PaymentOrder> {
    if (!process.env.MODERN_TREASURY_API_KEY) {
      const id = `po_${crypto.randomUUID().slice(0, 12)}`;
      return {
        id,
        type: 'wire',
        status: 'pending',
        amount: params.amount,
        currency: params.currency || 'USD',
        direction: 'credit',
        originatingAccountId: params.originatingAccountId,
        counterpartyId: params.counterpartyId,
        metadata: params.metadata,
        createdAt: new Date().toISOString(),
        effectiveDate: params.effectiveDate
      };
    }

    return gateway.request<PaymentOrder>(
      'modern_treasury',
      'POST',
      '/payment_orders',
      {
        body: {
          type: 'wire',
          amount: Math.round(params.amount * 100), // Convert to cents
          currency: params.currency || 'USD',
          direction: 'credit',
          originating_account_id: params.originatingAccountId,
          receiving_account_type: 'external_account',
          counterparty_id: params.counterpartyId,
          receiving_account_id: params.counterpartyAccountId,
          description: params.description,
          metadata: params.metadata,
          effective_date: params.effectiveDate
        }
      }
    );
  }

  /**
   * Create batch wire transfers
   */
  async createBatchWireTransfers(params: {
    originatingAccountId: string;
    payments: {
      counterpartyId: string;
      counterpartyAccountId: string;
      amount: number;
      description?: string;
      metadata?: Record<string, string>;
    }[];
    effectiveDate?: string;
  }): Promise<{ batchId: string; paymentOrders: PaymentOrder[] }> {
    const paymentOrders: PaymentOrder[] = [];

    for (const payment of params.payments) {
      const order = await this.createWireTransfer({
        amount: payment.amount,
        originatingAccountId: params.originatingAccountId,
        counterpartyId: payment.counterpartyId,
        counterpartyAccountId: payment.counterpartyAccountId,
        description: payment.description,
        metadata: payment.metadata,
        effectiveDate: params.effectiveDate
      });
      paymentOrders.push(order);
    }

    return {
      batchId: `batch_${crypto.randomUUID().slice(0, 12)}`,
      paymentOrders
    };
  }

  /**
   * Get payment order status
   */
  async getPaymentOrder(paymentOrderId: string): Promise<PaymentOrder> {
    if (!process.env.MODERN_TREASURY_API_KEY) {
      return {
        id: paymentOrderId,
        type: 'wire',
        status: 'completed',
        amount: 1000000,
        currency: 'USD',
        direction: 'credit',
        originatingAccountId: 'acct_demo',
        createdAt: new Date().toISOString(),
        referenceNumbers: [
          { referenceNumber: `FED${Date.now()}`, referenceNumberType: 'fedwire_imad' }
        ]
      };
    }

    return gateway.request<PaymentOrder>(
      'modern_treasury',
      'GET',
      `/payment_orders/${paymentOrderId}`,
      { cacheKey: `payment:${paymentOrderId}` }
    );
  }

  /**
   * Cancel payment order (if not yet sent)
   */
  async cancelPaymentOrder(paymentOrderId: string): Promise<{ success: boolean }> {
    if (!process.env.MODERN_TREASURY_API_KEY) {
      return { success: true };
    }

    await gateway.request(
      'modern_treasury',
      'POST',
      `/payment_orders/${paymentOrderId}/actions/cancel`,
      {}
    );

    return { success: true };
  }

  /**
   * Get internal accounts (escrow accounts, operating accounts)
   */
  async getInternalAccounts(): Promise<InternalAccount[]> {
    if (!process.env.MODERN_TREASURY_API_KEY) {
      return [
        {
          id: 'acct_escrow_001',
          name: 'Deal Escrow Account',
          accountType: 'checking',
          currency: 'USD',
          bankName: 'Silicon Valley Bank',
          accountNumber: '****4521',
          routingNumber: '121140399',
          balance: { currentBalance: 50000000, availableBalance: 50000000 }
        },
        {
          id: 'acct_operating_001',
          name: 'Operating Account',
          accountType: 'checking',
          currency: 'USD',
          bankName: 'JPMorgan Chase',
          accountNumber: '****8834',
          routingNumber: '021000021',
          balance: { currentBalance: 5000000, availableBalance: 4500000 }
        }
      ];
    }

    const response = await gateway.request<{ data: InternalAccount[] }>(
      'modern_treasury',
      'GET',
      '/internal_accounts',
      { cacheKey: 'internal_accounts' }
    );

    return response.data;
  }

  /**
   * Get transactions for reconciliation
   */
  async getTransactions(params: {
    internalAccountId?: string;
    afterDate?: string;
    beforeDate?: string;
    reconciled?: boolean;
    limit?: number;
  }): Promise<Transaction[]> {
    if (!process.env.MODERN_TREASURY_API_KEY) {
      return [
        {
          id: 'txn_001',
          type: 'wire',
          amount: 35600000,
          direction: 'debit',
          internalAccountId: 'acct_escrow_001',
          counterpartyId: 'cp_sarah_chen',
          description: 'Wire to Sarah Chen - Common Distribution',
          postedAt: new Date().toISOString(),
          reconciled: false
        },
        {
          id: 'txn_002',
          type: 'wire',
          amount: 28800000,
          direction: 'debit',
          internalAccountId: 'acct_escrow_001',
          counterpartyId: 'cp_michael_rodriguez',
          description: 'Wire to Michael Rodriguez - Common Distribution',
          postedAt: new Date().toISOString(),
          reconciled: false
        },
        {
          id: 'txn_003',
          type: 'wire',
          amount: 15200000,
          direction: 'debit',
          internalAccountId: 'acct_escrow_001',
          counterpartyId: 'cp_apex_capital',
          description: 'Wire to Apex Capital Partners - Preferred Distribution',
          postedAt: new Date().toISOString(),
          reconciled: true
        }
      ];
    }

    const queryParams = new URLSearchParams();
    if (params.internalAccountId) queryParams.set('internal_account_id', params.internalAccountId);
    if (params.afterDate) queryParams.set('after_date', params.afterDate);
    if (params.beforeDate) queryParams.set('before_date', params.beforeDate);
    if (params.reconciled !== undefined) queryParams.set('reconciled', String(params.reconciled));
    if (params.limit) queryParams.set('per_page', String(params.limit));

    const response = await gateway.request<{ data: Transaction[] }>(
      'modern_treasury',
      'GET',
      `/transactions?${queryParams.toString()}`,
      {}
    );

    return response.data;
  }

  /**
   * Reconcile transaction with payment
   */
  async reconcileTransaction(
    transactionId: string,
    paymentOrderId: string
  ): Promise<{ success: boolean }> {
    if (!process.env.MODERN_TREASURY_API_KEY) {
      return { success: true };
    }

    await gateway.request(
      'modern_treasury',
      'POST',
      `/transactions/${transactionId}/reconcile`,
      { body: { payment_order_id: paymentOrderId } }
    );

    return { success: true };
  }

  /**
   * Get account balance
   */
  async getAccountBalance(internalAccountId: string): Promise<{
    currentBalance: number;
    availableBalance: number;
    pendingBalance: number;
  }> {
    if (!process.env.MODERN_TREASURY_API_KEY) {
      return {
        currentBalance: 50000000,
        availableBalance: 45000000,
        pendingBalance: 5000000
      };
    }

    const account = await gateway.request<InternalAccount>(
      'modern_treasury',
      'GET',
      `/internal_accounts/${internalAccountId}`,
      { cacheKey: `account:${internalAccountId}` }
    );

    return {
      currentBalance: account.balance.currentBalance,
      availableBalance: account.balance.availableBalance,
      pendingBalance: account.balance.currentBalance - account.balance.availableBalance
    };
  }
}

// Export singleton
export const modernTreasury = new ModernTreasuryClient();

// Export MCP tool handlers
export const bankingTools = {
  async createCounterparty(params: {
    name: string;
    email?: string;
    accountNumber: string;
    routingNumber: string;
    accountType: 'checking' | 'savings';
    bankName?: string;
    stakeholderId?: string;
  }) {
    return modernTreasury.createCounterparty({
      ...params,
      metadata: params.stakeholderId ? { stakeholder_id: params.stakeholderId } : undefined
    });
  },

  async verifyBankAccount(params: { counterpartyId: string; accountId: string }) {
    return modernTreasury.verifyAccount(params.counterpartyId, params.accountId);
  },

  async initiateWireTransfer(params: {
    amount: number;
    counterpartyId: string;
    counterpartyAccountId: string;
    description?: string;
    dealId?: string;
    paymentId?: string;
  }) {
    const accounts = await modernTreasury.getInternalAccounts();
    const escrowAccount = accounts.find(a => a.name.includes('Escrow')) || accounts[0];

    return modernTreasury.createWireTransfer({
      amount: params.amount,
      originatingAccountId: escrowAccount.id,
      counterpartyId: params.counterpartyId,
      counterpartyAccountId: params.counterpartyAccountId,
      description: params.description,
      metadata: {
        deal_id: params.dealId || '',
        payment_id: params.paymentId || ''
      }
    });
  },

  async initiateBatchWireTransfers(params: {
    dealId: string;
    payments: {
      counterpartyId: string;
      counterpartyAccountId: string;
      amount: number;
      stakeholderName: string;
      paymentId: string;
    }[];
  }) {
    const accounts = await modernTreasury.getInternalAccounts();
    const escrowAccount = accounts.find(a => a.name.includes('Escrow')) || accounts[0];

    return modernTreasury.createBatchWireTransfers({
      originatingAccountId: escrowAccount.id,
      payments: params.payments.map(p => ({
        counterpartyId: p.counterpartyId,
        counterpartyAccountId: p.counterpartyAccountId,
        amount: p.amount,
        description: `Wire to ${p.stakeholderName}`,
        metadata: { deal_id: params.dealId, payment_id: p.paymentId }
      }))
    });
  },

  async getPaymentStatus(params: { paymentOrderId: string }) {
    return modernTreasury.getPaymentOrder(params.paymentOrderId);
  },

  async cancelPayment(params: { paymentOrderId: string }) {
    return modernTreasury.cancelPaymentOrder(params.paymentOrderId);
  },

  async getAccountBalances() {
    const accounts = await modernTreasury.getInternalAccounts();
    return Promise.all(
      accounts.map(async account => ({
        accountId: account.id,
        accountName: account.name,
        bankName: account.bankName,
        ...(await modernTreasury.getAccountBalance(account.id))
      }))
    );
  },

  async getTransactionsForReconciliation(params: {
    afterDate?: string;
    beforeDate?: string;
    unreconciledOnly?: boolean;
  }) {
    return modernTreasury.getTransactions({
      afterDate: params.afterDate,
      beforeDate: params.beforeDate,
      reconciled: params.unreconciledOnly ? false : undefined
    });
  },

  async reconcileTransaction(params: { transactionId: string; paymentOrderId: string }) {
    return modernTreasury.reconcileTransaction(params.transactionId, params.paymentOrderId);
  }
};
