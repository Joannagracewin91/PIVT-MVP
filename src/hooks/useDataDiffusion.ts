/**
 * PIVT Data Diffusion Hook
 * Enables real-time data synchronization across all components
 */

import { useEffect, useCallback, useMemo } from 'react';
import { useDataIngestionStore, MappedEntity, DocumentCategory } from '@/stores/dataIngestionStore';
import { useOntologyGraphStore } from '@/lib/ontology-ui/ontology-graph-store';

interface DiffusionOptions {
  componentId: string;
  entityTypes?: string[];
  categories?: DocumentCategory[];
  autoSync?: boolean;
}

interface DiffusedData {
  stakeholders: MappedEntity[];
  payments: MappedEntity[];
  tranches: MappedEntity[];
  documents: MappedEntity[];
  all: MappedEntity[];
  byCategory: Record<DocumentCategory, MappedEntity[]>;
  stats: {
    total: number;
    verified: number;
    pending: number;
    byType: Record<string, number>;
  };
}

/**
 * Hook for accessing diffused data from file uploads across the application
 */
export function useDataDiffusion(options: DiffusionOptions): DiffusedData & {
  refresh: () => void;
  importEntity: (entity: MappedEntity) => void;
  updateEntity: (entityId: string, data: Partial<Record<string, any>>) => void;
} {
  const {
    entityCache,
    files,
    subscribeComponent,
    unsubscribeComponent,
    getEntitiesForComponent,
    updateEntityData,
    verifyEntity,
  } = useDataIngestionStore();

  const {
    addNewDeal,
    addStakeholderToDeal,
    initializeKYCForStakeholder,
    initializeWaterfallForDeal,
    addEntity,
  } = useOntologyGraphStore();

  // Subscribe/unsubscribe component
  useEffect(() => {
    subscribeComponent(options.componentId);
    return () => unsubscribeComponent(options.componentId);
  }, [options.componentId, subscribeComponent, unsubscribeComponent]);

  // Get all entities
  const allEntities = useMemo(() => {
    let entities = Array.from(entityCache.values());
    
    // Filter by entity types if specified
    if (options.entityTypes?.length) {
      entities = entities.filter(e => options.entityTypes!.includes(e.type));
    }
    
    // Filter by categories if specified
    if (options.categories?.length) {
      const fileIds = Array.from(files.values())
        .filter(f => options.categories!.includes(f.category))
        .map(f => f.id);
      entities = entities.filter(e => fileIds.includes(e.sourceFile));
    }
    
    return entities;
  }, [entityCache, files, options.entityTypes, options.categories]);

  // Categorized entities
  const diffusedData = useMemo<DiffusedData>(() => {
    const stakeholders = allEntities.filter(e => e.type === 'stakeholder');
    const payments = allEntities.filter(e => e.type === 'payment');
    const tranches = allEntities.filter(e => e.type === 'tranche');
    const documents = allEntities.filter(e => e.type === 'document');

    const byCategory: Record<DocumentCategory, MappedEntity[]> = {
      kyc: [],
      waterfall: [],
      cap_table: [],
      financials: [],
      payout: [],
      general: [],
    };

    allEntities.forEach(entity => {
      const file = files.get(entity.sourceFile);
      if (file) {
        byCategory[file.category].push(entity);
      }
    });

    const byType: Record<string, number> = {};
    allEntities.forEach(e => {
      byType[e.type] = (byType[e.type] || 0) + 1;
    });

    return {
      stakeholders,
      payments,
      tranches,
      documents,
      all: allEntities,
      byCategory,
      stats: {
        total: allEntities.length,
        verified: allEntities.filter(e => e.status === 'verified').length,
        pending: allEntities.filter(e => e.status === 'pending').length,
        byType,
      },
    };
  }, [allEntities, files]);

  // Import entity to ontology
  const importEntity = useCallback((entity: MappedEntity) => {
    if (entity.status !== 'verified') {
      verifyEntity(entity.id);
    }

    // Add to ontology based on type
    switch (entity.type) {
      case 'stakeholder': {
        const name = entity.data.name || entity.data.legal_name || 'Unknown';
        // Would need a deal ID - for now just log
        console.log('Importing stakeholder:', name);
        break;
      }
      case 'payment': {
        console.log('Importing payment:', entity.data.amount);
        break;
      }
      case 'tranche': {
        console.log('Importing tranche:', entity.data.tranche_name);
        break;
      }
    }
  }, [verifyEntity]);

  // Update entity data
  const updateEntity = useCallback((entityId: string, data: Partial<Record<string, any>>) => {
    updateEntityData(entityId, data);
  }, [updateEntityData]);

  // Refresh data
  const refresh = useCallback(() => {
    // Force re-render by touching the store
    // In a real implementation, this would trigger a re-fetch
  }, []);

  return {
    ...diffusedData,
    refresh,
    importEntity,
    updateEntity,
  };
}

/**
 * Hook for getting stakeholder data from uploads
 */
export function useStakeholderData(componentId: string) {
  const { stakeholders, stats, updateEntity } = useDataDiffusion({
    componentId,
    entityTypes: ['stakeholder'],
  });

  return {
    stakeholders: stakeholders.map(s => ({
      id: s.id,
      name: s.data.name || s.data.legal_name || s.data.shareholder_name || 'Unknown',
      email: s.data.email,
      phone: s.data.phone,
      address: s.data.address,
      taxId: s.data.tax_id,
      bankName: s.data.bank_name,
      accountNumber: s.data.account_number,
      routingNumber: s.data.routing_number,
      kycStatus: s.data.kyc_status,
      role: s.data.role,
      ownership: s.data.ownership_percentage,
      verified: s.status === 'verified',
      sourceRow: s.sourceRow,
      confidence: s.confidence,
      raw: s,
    })),
    count: stats.byType.stakeholder || 0,
    verifiedCount: stakeholders.filter(s => s.status === 'verified').length,
    updateStakeholder: (id: string, data: any) => updateEntity(id, data),
  };
}

/**
 * Hook for getting waterfall/tranche data from uploads
 */
export function useWaterfallData(componentId: string) {
  const { tranches, byCategory, stats, updateEntity } = useDataDiffusion({
    componentId,
    categories: ['waterfall'],
  });

  return {
    tranches: tranches.map(t => ({
      id: t.id,
      name: t.data.tranche_name || t.data.name || `Tranche ${t.sourceRow + 1}`,
      priority: t.data.priority || t.sourceRow + 1,
      amount: t.data.amount || t.data.allocation || 0,
      percentage: t.data.percentage,
      recipient: t.data.recipient,
      paymentType: t.data.payment_type,
      verified: t.status === 'verified',
      sourceRow: t.sourceRow,
      confidence: t.confidence,
      raw: t,
    })),
    totalAmount: tranches.reduce((sum, t) => sum + (t.data.amount || 0), 0),
    count: tranches.length,
    updateTranche: (id: string, data: any) => updateEntity(id, data),
  };
}

/**
 * Hook for getting payment data from uploads
 */
export function usePaymentData(componentId: string) {
  const { payments, byCategory, stats, updateEntity } = useDataDiffusion({
    componentId,
    categories: ['payout'],
  });

  return {
    payments: payments.map(p => ({
      id: p.id,
      recipient: p.data.recipient_name || p.data.recipient || 'Unknown',
      amount: p.data.payment_amount || p.data.amount || 0,
      bankName: p.data.bank_name,
      accountNumber: p.data.account_number,
      paymentDate: p.data.payment_date,
      status: p.status,
      verified: p.status === 'verified',
      sourceRow: p.sourceRow,
      confidence: p.confidence,
      raw: p,
    })),
    totalAmount: payments.reduce((sum, p) => sum + (p.data.payment_amount || p.data.amount || 0), 0),
    count: payments.length,
    updatePayment: (id: string, data: any) => updateEntity(id, data),
  };
}

/**
 * Hook for getting KYC data from uploads
 */
export function useKYCData(componentId: string) {
  const { byCategory, stats, updateEntity } = useDataDiffusion({
    componentId,
    categories: ['kyc'],
  });

  const kycEntities = byCategory.kyc;

  return {
    entities: kycEntities.map(e => ({
      id: e.id,
      name: e.data.name || e.data.legal_name || 'Unknown',
      taxId: e.data.tax_id,
      address: e.data.address,
      kycStatus: e.data.kyc_status || 'pending',
      accreditation: e.data.accreditation,
      beneficialOwner: e.data.beneficial_owner,
      verified: e.status === 'verified',
      sourceRow: e.sourceRow,
      confidence: e.confidence,
      raw: e,
    })),
    count: kycEntities.length,
    verifiedCount: kycEntities.filter(e => e.status === 'verified').length,
    pendingCount: kycEntities.filter(e => e.status === 'pending').length,
    updateKYC: (id: string, data: any) => updateEntity(id, data),
  };
}

export default useDataDiffusion;
