/**
 * PIVT Data Diffusion Provider
 * Context provider that enables data diffusion across all components
 */

import React, { createContext, useContext, useEffect, useMemo, useCallback } from 'react';
import { useDataIngestionStore, MappedEntity, DocumentCategory, UploadedFile } from '@/stores/dataIngestionStore';
import { useOntologyGraphStore } from '@/lib/ontology-ui/ontology-graph-store';

// Types
interface DiffusedDataContext {
  // Data
  stakeholders: TransformedStakeholder[];
  payments: TransformedPayment[];
  tranches: TransformedTranche[];
  kycRecords: TransformedKYC[];
  documents: MappedEntity[];
  
  // Files
  files: UploadedFile[];
  filesByCategory: Record<DocumentCategory, UploadedFile[]>;
  
  // Stats
  stats: {
    totalEntities: number;
    verifiedEntities: number;
    pendingEntities: number;
    totalFiles: number;
    processingFiles: number;
  };
  
  // Actions
  uploadFile: (file: File) => Promise<string>;
  verifyEntity: (entityId: string) => void;
  rejectEntity: (entityId: string, reason: string) => void;
  updateEntity: (entityId: string, data: Record<string, any>) => void;
  importToOntology: () => Promise<void>;
  
  // Utilities
  getEntityById: (id: string) => MappedEntity | undefined;
  getEntitiesByType: (type: string) => MappedEntity[];
  getEntitiesByFile: (fileId: string) => MappedEntity[];
  searchEntities: (query: string) => MappedEntity[];
}

interface TransformedStakeholder {
  id: string;
  name: string;
  legalName?: string;
  email?: string;
  phone?: string;
  address?: string;
  taxId?: string;
  role?: string;
  ownership?: number;
  bankInfo?: {
    bankName?: string;
    accountNumber?: string;
    routingNumber?: string;
  };
  kycStatus: 'pending' | 'verified' | 'rejected';
  verified: boolean;
  confidence: number;
  sourceFile: string;
  sourceRow: number;
  raw: MappedEntity;
}

interface TransformedPayment {
  id: string;
  recipient: string;
  amount: number;
  bankName?: string;
  accountNumber?: string;
  paymentDate?: Date;
  status: 'pending' | 'verified' | 'rejected';
  verified: boolean;
  confidence: number;
  sourceFile: string;
  sourceRow: number;
  raw: MappedEntity;
}

interface TransformedTranche {
  id: string;
  name: string;
  priority: number;
  amount: number;
  percentage?: number;
  recipient?: string;
  paymentType?: string;
  distributed: number;
  status: 'pending' | 'verified' | 'rejected';
  verified: boolean;
  confidence: number;
  sourceFile: string;
  sourceRow: number;
  raw: MappedEntity;
}

interface TransformedKYC {
  id: string;
  name: string;
  taxId?: string;
  address?: string;
  kycStatus: string;
  accreditation?: string;
  beneficialOwner?: string;
  verificationDate?: Date;
  status: 'pending' | 'verified' | 'rejected';
  verified: boolean;
  confidence: number;
  sourceFile: string;
  sourceRow: number;
  raw: MappedEntity;
}

// Context
const DataDiffusionContext = createContext<DiffusedDataContext | null>(null);

// Provider Component
export const DataDiffusionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    files: filesMap,
    entityCache,
    uploadFile,
    verifyEntity,
    rejectEntity,
    updateEntityData,
    importAllVerified,
    getFilesByCategory,
    getProcessingStats,
  } = useDataIngestionStore();

  const {
    addNewDeal,
    addStakeholderToDeal,
    initializeKYCForStakeholder,
    initializeWaterfallForDeal,
  } = useOntologyGraphStore();

  // Transform entities
  const transformedData = useMemo(() => {
    const entities = Array.from(entityCache.values());
    
    const stakeholders: TransformedStakeholder[] = entities
      .filter(e => e.type === 'stakeholder')
      .map(e => ({
        id: e.id,
        name: e.data.name || e.data.legal_name || e.data.shareholder_name || 'Unknown',
        legalName: e.data.legal_name,
        email: e.data.email,
        phone: e.data.phone,
        address: e.data.address,
        taxId: e.data.tax_id,
        role: e.data.role,
        ownership: e.data.ownership_percentage,
        bankInfo: {
          bankName: e.data.bank_name,
          accountNumber: e.data.account_number,
          routingNumber: e.data.routing_number,
        },
        kycStatus: e.data.kyc_status || 'pending',
        verified: e.status === 'verified',
        confidence: e.confidence,
        sourceFile: e.sourceFile,
        sourceRow: e.sourceRow,
        raw: e,
      }));

    const payments: TransformedPayment[] = entities
      .filter(e => e.type === 'payment')
      .map(e => ({
        id: e.id,
        recipient: e.data.recipient_name || e.data.recipient || 'Unknown',
        amount: e.data.payment_amount || e.data.amount || 0,
        bankName: e.data.bank_name,
        accountNumber: e.data.account_number,
        paymentDate: e.data.payment_date ? new Date(e.data.payment_date) : undefined,
        status: e.status,
        verified: e.status === 'verified',
        confidence: e.confidence,
        sourceFile: e.sourceFile,
        sourceRow: e.sourceRow,
        raw: e,
      }));

    const tranches: TransformedTranche[] = entities
      .filter(e => e.type === 'tranche')
      .map(e => ({
        id: e.id,
        name: e.data.tranche_name || e.data.name || `Tranche ${e.sourceRow + 1}`,
        priority: e.data.priority || e.sourceRow + 1,
        amount: e.data.amount || e.data.allocation || 0,
        percentage: e.data.percentage,
        recipient: e.data.recipient,
        paymentType: e.data.payment_type,
        distributed: 0,
        status: e.status,
        verified: e.status === 'verified',
        confidence: e.confidence,
        sourceFile: e.sourceFile,
        sourceRow: e.sourceRow,
        raw: e,
      }));

    const kycRecords: TransformedKYC[] = entities
      .filter(e => {
        const file = filesMap.get(e.sourceFile);
        return file?.category === 'kyc';
      })
      .map(e => ({
        id: e.id,
        name: e.data.name || e.data.legal_name || 'Unknown',
        taxId: e.data.tax_id,
        address: e.data.address,
        kycStatus: e.data.kyc_status || 'pending',
        accreditation: e.data.accreditation,
        beneficialOwner: e.data.beneficial_owner,
        verificationDate: e.data.verification_date ? new Date(e.data.verification_date) : undefined,
        status: e.status,
        verified: e.status === 'verified',
        confidence: e.confidence,
        sourceFile: e.sourceFile,
        sourceRow: e.sourceRow,
        raw: e,
      }));

    const documents = entities.filter(e => e.type === 'document');

    return { stakeholders, payments, tranches, kycRecords, documents };
  }, [entityCache, filesMap]);

  // Files
  const files = useMemo(() => Array.from(filesMap.values()), [filesMap]);
  
  const filesByCategory = useMemo(() => {
    const result: Record<DocumentCategory, UploadedFile[]> = {
      kyc: [],
      waterfall: [],
      cap_table: [],
      financials: [],
      payout: [],
      general: [],
    };
    files.forEach(file => {
      result[file.category].push(file);
    });
    return result;
  }, [files]);

  // Stats
  const stats = useMemo(() => {
    const processingStats = getProcessingStats();
    const entities = Array.from(entityCache.values());
    
    return {
      totalEntities: entities.length,
      verifiedEntities: entities.filter(e => e.status === 'verified').length,
      pendingEntities: entities.filter(e => e.status === 'pending').length,
      totalFiles: files.length,
      processingFiles: processingStats.pending,
    };
  }, [entityCache, files, getProcessingStats]);

  // Actions
  const handleUploadFile = useCallback(async (file: File) => {
    return await uploadFile(file);
  }, [uploadFile]);

  const handleVerifyEntity = useCallback((entityId: string) => {
    verifyEntity(entityId);
  }, [verifyEntity]);

  const handleRejectEntity = useCallback((entityId: string, reason: string) => {
    rejectEntity(entityId, reason);
  }, [rejectEntity]);

  const handleUpdateEntity = useCallback((entityId: string, data: Record<string, any>) => {
    updateEntityData(entityId, data);
  }, [updateEntityData]);

  const handleImportToOntology = useCallback(async () => {
    const verifiedEntities = Array.from(entityCache.values()).filter(e => e.status === 'verified');
    
    // Group by type
    const stakeholders = verifiedEntities.filter(e => e.type === 'stakeholder');
    const tranches = verifiedEntities.filter(e => e.type === 'tranche');
    
    if (stakeholders.length > 0 || tranches.length > 0) {
      // Create deal
      const dealValue = tranches.reduce((sum, t) => sum + (t.data.amount || 0), 0);
      const dealId = addNewDeal('Imported Deal', dealValue);
      
      // Add stakeholders
      for (const entity of stakeholders) {
        const name = entity.data.name || entity.data.legal_name || 'Unknown';
        const role = entity.data.role || 'investor';
        const stakeholderId = addStakeholderToDeal(dealId, name, role);
        
        if (entity.data.kyc_status || entity.data.tax_id) {
          initializeKYCForStakeholder(stakeholderId);
        }
      }
      
      // Add waterfall
      if (tranches.length > 0) {
        const trancheData = tranches.map((t, i) => ({
          name: t.data.tranche_name || t.data.name || `Tranche ${i + 1}`,
          priority: t.data.priority || i + 1,
          amount: t.data.amount || 0,
        }));
        initializeWaterfallForDeal(dealId, trancheData);
      }
    }
    
    await importAllVerified();
  }, [entityCache, addNewDeal, addStakeholderToDeal, initializeKYCForStakeholder, initializeWaterfallForDeal, importAllVerified]);

  // Utilities
  const getEntityById = useCallback((id: string) => {
    return entityCache.get(id);
  }, [entityCache]);

  const getEntitiesByType = useCallback((type: string) => {
    return Array.from(entityCache.values()).filter(e => e.type === type);
  }, [entityCache]);

  const getEntitiesByFile = useCallback((fileId: string) => {
    return Array.from(entityCache.values()).filter(e => e.sourceFile === fileId);
  }, [entityCache]);

  const searchEntities = useCallback((query: string) => {
    const lowerQuery = query.toLowerCase();
    return Array.from(entityCache.values()).filter(e => 
      Object.values(e.data).some(v => 
        String(v).toLowerCase().includes(lowerQuery)
      )
    );
  }, [entityCache]);

  const contextValue: DiffusedDataContext = {
    ...transformedData,
    files,
    filesByCategory,
    stats,
    uploadFile: handleUploadFile,
    verifyEntity: handleVerifyEntity,
    rejectEntity: handleRejectEntity,
    updateEntity: handleUpdateEntity,
    importToOntology: handleImportToOntology,
    getEntityById,
    getEntitiesByType,
    getEntitiesByFile,
    searchEntities,
  };

  return (
    <DataDiffusionContext.Provider value={contextValue}>
      {children}
    </DataDiffusionContext.Provider>
  );
};

// Hook
export function useDiffusedData() {
  const context = useContext(DataDiffusionContext);
  if (!context) {
    throw new Error('useDiffusedData must be used within a DataDiffusionProvider');
  }
  return context;
}

// Specialized hooks for specific data types
export function useDiffusedStakeholders() {
  const { stakeholders, verifyEntity, updateEntity } = useDiffusedData();
  return {
    stakeholders,
    verifyStakeholder: (id: string) => verifyEntity(id),
    updateStakeholder: (id: string, data: Record<string, any>) => updateEntity(id, data),
    totalCount: stakeholders.length,
    verifiedCount: stakeholders.filter(s => s.verified).length,
  };
}

export function useDiffusedPayments() {
  const { payments, verifyEntity, updateEntity } = useDiffusedData();
  return {
    payments,
    verifyPayment: (id: string) => verifyEntity(id),
    updatePayment: (id: string, data: Record<string, any>) => updateEntity(id, data),
    totalAmount: payments.reduce((sum, p) => sum + p.amount, 0),
    verifiedAmount: payments.filter(p => p.verified).reduce((sum, p) => sum + p.amount, 0),
  };
}

export function useDiffusedTranches() {
  const { tranches, verifyEntity, updateEntity } = useDiffusedData();
  return {
    tranches,
    verifyTranche: (id: string) => verifyEntity(id),
    updateTranche: (id: string, data: Record<string, any>) => updateEntity(id, data),
    totalAmount: tranches.reduce((sum, t) => sum + t.amount, 0),
    trancheCount: tranches.length,
  };
}

export function useDiffusedKYC() {
  const { kycRecords, verifyEntity, updateEntity } = useDiffusedData();
  return {
    kycRecords,
    verifyKYC: (id: string) => verifyEntity(id),
    updateKYC: (id: string, data: Record<string, any>) => updateEntity(id, data),
    totalCount: kycRecords.length,
    verifiedCount: kycRecords.filter(k => k.verified).length,
    pendingCount: kycRecords.filter(k => !k.verified).length,
  };
}

export default DataDiffusionProvider;
