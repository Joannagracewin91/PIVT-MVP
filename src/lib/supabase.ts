import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/types/supabase';

// Environment variables for Supabase connection
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Validate environment variables
if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    'Supabase environment variables not set. Running in demo mode with mock data.'
  );
}

// Create Supabase client with type safety
export const supabase = supabaseUrl && supabaseAnonKey
  ? createClient<Database>(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
      global: {
        headers: {
          'x-application-name': 'pivt-enterprise',
        },
      },
    })
  : null;

// Helper to check if Supabase is configured
export const isSupabaseConfigured = () => !!supabase;

// Demo mode flag
export const isDemoMode = !supabase;

// Type-safe query helpers
export const db = {
  // Organizations
  organizations: () => supabase?.from('organizations'),
  
  // Deals
  deals: () => supabase?.from('deals'),
  
  // Stakeholders/Recipients
  stakeholders: () => supabase?.from('recipients'),
  
  // Wire Instructions
  wireInstructions: () => supabase?.from('wire_instructions'),
  
  // Funds Flow
  fundsFlowVersions: () => supabase?.from('funds_flow_versions'),
  fundsFlowItems: () => supabase?.from('funds_flow_items'),
  
  // Payments
  paymentBatches: () => supabase?.from('payment_batches'),
  payouts: () => supabase?.from('payouts'),
  
  // Reconciliation
  bankTransactions: () => supabase?.from('bank_transactions'),
  
  // Audit
  auditLog: () => supabase?.from('audit_log'),
  
  // Closing Conditions
  closingConditions: () => supabase?.from('closing_conditions'),
};

// Real-time subscription helpers
export const subscriptions = {
  // Subscribe to deal updates
  onDealUpdate: (dealId: string, callback: (payload: any) => void) => {
    return supabase
      ?.channel(`deal:${dealId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'deals',
          filter: `id=eq.${dealId}`,
        },
        callback
      )
      .subscribe();
  },
  
  // Subscribe to stakeholder updates
  onStakeholderUpdate: (dealId: string, callback: (payload: any) => void) => {
    return supabase
      ?.channel(`stakeholders:${dealId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'recipients',
          filter: `deal_id=eq.${dealId}`,
        },
        callback
      )
      .subscribe();
  },
  
  // Subscribe to payment batch updates
  onPaymentBatchUpdate: (batchId: string, callback: (payload: any) => void) => {
    return supabase
      ?.channel(`batch:${batchId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'payment_batches',
          filter: `id=eq.${batchId}`,
        },
        callback
      )
      .subscribe();
  },
};

// Storage helpers for document uploads
export const storage = {
  // Upload tax form
  uploadTaxForm: async (dealId: string, stakeholderId: string, file: File) => {
    const path = `${dealId}/tax-forms/${stakeholderId}/${file.name}`;
    return supabase?.storage.from('documents').upload(path, file, {
      cacheControl: '3600',
      upsert: true,
    });
  },
  
  // Upload wire instruction document
  uploadWireDoc: async (dealId: string, stakeholderId: string, file: File) => {
    const path = `${dealId}/wire-docs/${stakeholderId}/${file.name}`;
    return supabase?.storage.from('documents').upload(path, file, {
      cacheControl: '3600',
      upsert: true,
    });
  },
  
  // Get signed URL for document
  getSignedUrl: async (path: string, expiresIn = 3600) => {
    return supabase?.storage.from('documents').createSignedUrl(path, expiresIn);
  },
};

// Edge function helpers
export const functions = {
  // Generate audit pack
  generateAuditPack: async (dealId: string, options: {
    redactionLevel: 'none' | 'masked' | 'full';
    includeDocuments: boolean;
    includeAuditTrail: boolean;
  }) => {
    return supabase?.functions.invoke('generate-audit-pack', {
      body: { dealId, ...options },
    });
  },
  
  // Send portal invite
  sendPortalInvite: async (stakeholderId: string, email: string) => {
    return supabase?.functions.invoke('send-portal-invite', {
      body: { stakeholderId, email },
    });
  },
  
  // Verify OTP
  verifyOtp: async (stakeholderId: string, otp: string) => {
    return supabase?.functions.invoke('verify-otp', {
      body: { stakeholderId, otp },
    });
  },
  
  // Execute payment batch
  executePaymentBatch: async (batchId: string, executionMode: 'simulated' | 'manual') => {
    return supabase?.functions.invoke('execute-payment-batch', {
      body: { batchId, executionMode },
    });
  },
};

export default supabase;
