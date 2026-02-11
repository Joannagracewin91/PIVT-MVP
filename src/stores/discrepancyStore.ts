/**
 * PIVT Cross-Document Discrepancy Engine
 * Detects mismatches between documents: SPA, payout schedules, wire instructions, cap tables
 */

import { create } from 'zustand';
import { useDataIngestionStore, MappedEntity } from './dataIngestionStore';

// Types
export type DiscrepancySeverity = 'critical' | 'high' | 'medium' | 'low';
export type DiscrepancyCategory = 
  | 'name_mismatch'
  | 'amount_mismatch'
  | 'bank_inconsistency'
  | 'waterfall_error'
  | 'missing_data'
  | 'duplicate_entry'
  | 'ownership_mismatch'
  | 'calculation_error';

export interface Discrepancy {
  id: string;
  category: DiscrepancyCategory;
  severity: DiscrepancySeverity;
  title: string;
  description: string;
  entities: {
    id: string;
    source: string;
    field: string;
    value: any;
  }[];
  suggestedResolution?: string;
  autoResolvable: boolean;
  resolvedAt?: Date;
  resolvedBy?: string;
  resolution?: string;
  createdAt: Date;
  dealId?: string;
}

export interface DiscrepancyStats {
  total: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
  resolved: number;
  byCategory: Record<DiscrepancyCategory, number>;
}

interface DiscrepancyState {
  discrepancies: Map<string, Discrepancy>;
  isScanning: boolean;
  lastScanAt: Date | null;
  
  // Actions
  runFullScan: () => Promise<void>;
  resolveDiscrepancy: (id: string, resolution: string, resolvedBy?: string) => void;
  dismissDiscrepancy: (id: string) => void;
  getDiscrepanciesByDeal: (dealId: string) => Discrepancy[];
  getDiscrepanciesBySeverity: (severity: DiscrepancySeverity) => Discrepancy[];
  getStats: () => DiscrepancyStats;
  clearResolved: () => void;
}

// Fuzzy string matching utilities
function levenshteinDistance(a: string, b: string): number {
  const matrix: number[][] = [];
  
  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }
  
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  
  return matrix[b.length][a.length];
}

function normalizeString(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function fuzzyMatch(a: string, b: string): { match: boolean; similarity: number } {
  const normA = normalizeString(a);
  const normB = normalizeString(b);
  
  if (normA === normB) return { match: true, similarity: 1 };
  
  const maxLen = Math.max(normA.length, normB.length);
  if (maxLen === 0) return { match: true, similarity: 1 };
  
  const distance = levenshteinDistance(normA, normB);
  const similarity = 1 - distance / maxLen;
  
  // Consider a match if similarity > 0.8 or if one contains the other
  const containsMatch = normA.includes(normB) || normB.includes(normA);
  
  return {
    match: similarity > 0.8 || containsMatch,
    similarity,
  };
}

// Name variation detection (J. Smith vs John Smith vs John A. Smith)
function areNamesEquivalent(name1: string, name2: string): { equivalent: boolean; confidence: number } {
  const norm1 = normalizeString(name1);
  const norm2 = normalizeString(name2);
  
  if (norm1 === norm2) return { equivalent: true, confidence: 1 };
  
  // Split into parts
  const parts1 = norm1.split(' ').filter(p => p.length > 0);
  const parts2 = norm2.split(' ').filter(p => p.length > 0);
  
  // Check if initials match full names
  const expandInitial = (initial: string, fullParts: string[]): boolean => {
    if (initial.length === 1) {
      return fullParts.some(p => p.startsWith(initial));
    }
    return false;
  };
  
  let matchedParts = 0;
  const totalParts = Math.max(parts1.length, parts2.length);
  
  for (const p1 of parts1) {
    for (const p2 of parts2) {
      if (p1 === p2) {
        matchedParts++;
        break;
      }
      if (p1.length === 1 && p2.startsWith(p1)) {
        matchedParts += 0.8;
        break;
      }
      if (p2.length === 1 && p1.startsWith(p2)) {
        matchedParts += 0.8;
        break;
      }
    }
  }
  
  const confidence = matchedParts / totalParts;
  return {
    equivalent: confidence > 0.6,
    confidence,
  };
}

// Amount comparison with tolerance
function amountsMatch(a: number, b: number, tolerancePercent: number = 0.01): boolean {
  if (a === b) return true;
  const diff = Math.abs(a - b);
  const avg = (a + b) / 2;
  return diff / avg <= tolerancePercent;
}

// Generate unique ID
function generateId(): string {
  return `disc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// Create the store
export const useDiscrepancyStore = create<DiscrepancyState>((set, get) => ({
  discrepancies: new Map(),
  isScanning: false,
  lastScanAt: null,

  runFullScan: async () => {
    set({ isScanning: true });
    
    const { entityCache, files } = useDataIngestionStore.getState();
    const entities = Array.from(entityCache.values());
    const newDiscrepancies = new Map<string, Discrepancy>();
    
    // Group entities by type
    const stakeholders = entities.filter(e => e.type === 'stakeholder');
    const payments = entities.filter(e => e.type === 'payment');
    const tranches = entities.filter(e => e.type === 'tranche');
    
    // 1. NAME MISMATCH DETECTION
    // Compare names across different documents
    const nameGroups = new Map<string, MappedEntity[]>();
    
    for (const entity of stakeholders) {
      const name = entity.data.name || entity.data.legal_name || entity.data.shareholder_name;
      if (!name) continue;
      
      const normName = normalizeString(name);
      let foundGroup = false;
      
      for (const [groupName, group] of nameGroups) {
        const { equivalent, confidence } = areNamesEquivalent(name, groupName);
        if (equivalent && confidence < 1) {
          // Found a similar but not exact match
          group.push(entity);
          foundGroup = true;
          
          // Create discrepancy if from different files
          const sourceFiles = new Set(group.map(e => e.sourceFile));
          if (sourceFiles.size > 1) {
            const discId = generateId();
            newDiscrepancies.set(discId, {
              id: discId,
              category: 'name_mismatch',
              severity: confidence < 0.8 ? 'high' : 'medium',
              title: 'Name Variation Detected',
              description: `Potential name mismatch across documents: "${group.map(e => e.data.name || e.data.legal_name).join('" vs "')}"`,
              entities: group.map(e => ({
                id: e.id,
                source: files.get(e.sourceFile)?.name || 'Unknown',
                field: 'name',
                value: e.data.name || e.data.legal_name || e.data.shareholder_name,
              })),
              suggestedResolution: `Verify if these refer to the same person/entity and standardize the name`,
              autoResolvable: false,
              createdAt: new Date(),
            });
          }
          break;
        }
      }
      
      if (!foundGroup) {
        nameGroups.set(name, [entity]);
      }
    }
    
    // 2. AMOUNT MISMATCH DETECTION
    // Check if payment amounts sum to expected totals
    const totalPayments = payments.reduce((sum, p) => {
      const amount = p.data.payment_amount || p.data.amount || 0;
      return sum + (typeof amount === 'number' ? amount : parseFloat(amount) || 0);
    }, 0);
    
    const totalTranches = tranches.reduce((sum, t) => {
      const amount = t.data.amount || t.data.allocation || 0;
      return sum + (typeof amount === 'number' ? amount : parseFloat(amount) || 0);
    }, 0);
    
    if (totalPayments > 0 && totalTranches > 0 && !amountsMatch(totalPayments, totalTranches, 0.001)) {
      const discId = generateId();
      const diff = Math.abs(totalPayments - totalTranches);
      newDiscrepancies.set(discId, {
        id: discId,
        category: 'amount_mismatch',
        severity: diff > 10000 ? 'critical' : diff > 1000 ? 'high' : 'medium',
        title: 'Payment Total Mismatch',
        description: `Total payments ($${totalPayments.toLocaleString()}) do not match waterfall total ($${totalTranches.toLocaleString()}). Difference: $${diff.toLocaleString()}`,
        entities: [
          { id: 'payments', source: 'Payout Schedule', field: 'total', value: totalPayments },
          { id: 'tranches', source: 'Waterfall', field: 'total', value: totalTranches },
        ],
        suggestedResolution: `Review waterfall calculations and payment schedule for discrepancy of $${diff.toLocaleString()}`,
        autoResolvable: false,
        createdAt: new Date(),
      });
    }
    
    // 3. BANK ACCOUNT INCONSISTENCY
    // Check for same stakeholder with different bank details
    const stakeholderBankInfo = new Map<string, { entity: MappedEntity; bankKey: string }[]>();
    
    for (const entity of stakeholders) {
      const name = normalizeString(entity.data.name || entity.data.legal_name || '');
      if (!name) continue;
      
      const bankKey = [
        entity.data.bank_name,
        entity.data.account_number,
        entity.data.routing_number,
      ].filter(Boolean).join('|');
      
      if (!bankKey) continue;
      
      if (!stakeholderBankInfo.has(name)) {
        stakeholderBankInfo.set(name, []);
      }
      stakeholderBankInfo.get(name)!.push({ entity, bankKey });
    }
    
    for (const [name, entries] of stakeholderBankInfo) {
      const uniqueBankKeys = new Set(entries.map(e => e.bankKey));
      if (uniqueBankKeys.size > 1) {
        const discId = generateId();
        newDiscrepancies.set(discId, {
          id: discId,
          category: 'bank_inconsistency',
          severity: 'critical',
          title: 'Bank Account Inconsistency',
          description: `Stakeholder "${name}" has different bank details across documents`,
          entities: entries.map(e => ({
            id: e.entity.id,
            source: files.get(e.entity.sourceFile)?.name || 'Unknown',
            field: 'bank_info',
            value: {
              bank: e.entity.data.bank_name,
              account: e.entity.data.account_number,
              routing: e.entity.data.routing_number,
            },
          })),
          suggestedResolution: 'URGENT: Verify correct bank details before processing any payments',
          autoResolvable: false,
          createdAt: new Date(),
        });
      }
    }
    
    // 4. WATERFALL CALCULATION ERRORS
    // Check if percentages sum to 100%
    const percentages = tranches
      .map(t => t.data.percentage)
      .filter(p => typeof p === 'number') as number[];
    
    if (percentages.length > 0) {
      const totalPercentage = percentages.reduce((sum, p) => sum + p, 0);
      if (Math.abs(totalPercentage - 100) > 0.01 && Math.abs(totalPercentage - 1) > 0.0001) {
        const discId = generateId();
        newDiscrepancies.set(discId, {
          id: discId,
          category: 'waterfall_error',
          severity: 'high',
          title: 'Waterfall Percentage Error',
          description: `Waterfall percentages sum to ${totalPercentage.toFixed(2)}% instead of 100%`,
          entities: tranches.map(t => ({
            id: t.id,
            source: files.get(t.sourceFile)?.name || 'Unknown',
            field: 'percentage',
            value: t.data.percentage,
          })),
          suggestedResolution: `Adjust tranche percentages to sum to 100%`,
          autoResolvable: false,
          createdAt: new Date(),
        });
      }
    }
    
    // 5. MISSING CRITICAL DATA
    for (const entity of stakeholders) {
      const missingFields: string[] = [];
      
      if (!entity.data.name && !entity.data.legal_name) missingFields.push('name');
      if (!entity.data.email) missingFields.push('email');
      if (!entity.data.bank_name && !entity.data.account_number) missingFields.push('bank details');
      if (!entity.data.tax_id) missingFields.push('tax ID');
      
      if (missingFields.length > 0) {
        const discId = generateId();
        newDiscrepancies.set(discId, {
          id: discId,
          category: 'missing_data',
          severity: missingFields.includes('bank details') ? 'critical' : 'medium',
          title: 'Missing Required Information',
          description: `Stakeholder "${entity.data.name || entity.data.legal_name || 'Unknown'}" is missing: ${missingFields.join(', ')}`,
          entities: [{
            id: entity.id,
            source: files.get(entity.sourceFile)?.name || 'Unknown',
            field: 'multiple',
            value: missingFields,
          }],
          suggestedResolution: `Collect missing information: ${missingFields.join(', ')}`,
          autoResolvable: false,
          createdAt: new Date(),
        });
      }
    }
    
    // 6. DUPLICATE ENTRIES
    const seenEntities = new Map<string, MappedEntity>();
    
    for (const entity of entities) {
      const key = JSON.stringify({
        type: entity.type,
        name: normalizeString(entity.data.name || entity.data.legal_name || ''),
        amount: entity.data.amount || entity.data.payment_amount,
      });
      
      if (seenEntities.has(key)) {
        const existing = seenEntities.get(key)!;
        if (existing.sourceFile !== entity.sourceFile) {
          const discId = generateId();
          newDiscrepancies.set(discId, {
            id: discId,
            category: 'duplicate_entry',
            severity: 'medium',
            title: 'Potential Duplicate Entry',
            description: `Same ${entity.type} appears in multiple documents`,
            entities: [
              {
                id: existing.id,
                source: files.get(existing.sourceFile)?.name || 'Unknown',
                field: 'all',
                value: existing.data,
              },
              {
                id: entity.id,
                source: files.get(entity.sourceFile)?.name || 'Unknown',
                field: 'all',
                value: entity.data,
              },
            ],
            suggestedResolution: 'Verify if this is intentional or a duplicate that should be removed',
            autoResolvable: false,
            createdAt: new Date(),
          });
        }
      } else {
        seenEntities.set(key, entity);
      }
    }
    
    // 7. OWNERSHIP PERCENTAGE MISMATCH
    const ownershipByStakeholder = new Map<string, { entity: MappedEntity; ownership: number }[]>();
    
    for (const entity of stakeholders) {
      const name = normalizeString(entity.data.name || entity.data.legal_name || '');
      const ownership = entity.data.ownership_percentage || entity.data.ownership;
      
      if (!name || ownership === undefined) continue;
      
      if (!ownershipByStakeholder.has(name)) {
        ownershipByStakeholder.set(name, []);
      }
      ownershipByStakeholder.get(name)!.push({ entity, ownership });
    }
    
    for (const [name, entries] of ownershipByStakeholder) {
      const ownerships = entries.map(e => e.ownership);
      const uniqueOwnerships = new Set(ownerships);
      
      if (uniqueOwnerships.size > 1) {
        const discId = generateId();
        newDiscrepancies.set(discId, {
          id: discId,
          category: 'ownership_mismatch',
          severity: 'high',
          title: 'Ownership Percentage Mismatch',
          description: `Stakeholder "${name}" has different ownership percentages: ${ownerships.join('%, ')}%`,
          entities: entries.map(e => ({
            id: e.entity.id,
            source: files.get(e.entity.sourceFile)?.name || 'Unknown',
            field: 'ownership',
            value: e.ownership,
          })),
          suggestedResolution: 'Reconcile ownership percentages across cap table and other documents',
          autoResolvable: false,
          createdAt: new Date(),
        });
      }
    }
    
    set({
      discrepancies: newDiscrepancies,
      isScanning: false,
      lastScanAt: new Date(),
    });
  },

  resolveDiscrepancy: (id, resolution, resolvedBy) => {
    const { discrepancies } = get();
    const disc = discrepancies.get(id);
    if (disc) {
      discrepancies.set(id, {
        ...disc,
        resolvedAt: new Date(),
        resolvedBy,
        resolution,
      });
      set({ discrepancies: new Map(discrepancies) });
    }
  },

  dismissDiscrepancy: (id) => {
    const { discrepancies } = get();
    discrepancies.delete(id);
    set({ discrepancies: new Map(discrepancies) });
  },

  getDiscrepanciesByDeal: (dealId) => {
    const { discrepancies } = get();
    return Array.from(discrepancies.values()).filter(d => d.dealId === dealId);
  },

  getDiscrepanciesBySeverity: (severity) => {
    const { discrepancies } = get();
    return Array.from(discrepancies.values()).filter(d => d.severity === severity && !d.resolvedAt);
  },

  getStats: () => {
    const { discrepancies } = get();
    const all = Array.from(discrepancies.values());
    const unresolved = all.filter(d => !d.resolvedAt);
    
    const byCategory: Record<DiscrepancyCategory, number> = {
      name_mismatch: 0,
      amount_mismatch: 0,
      bank_inconsistency: 0,
      waterfall_error: 0,
      missing_data: 0,
      duplicate_entry: 0,
      ownership_mismatch: 0,
      calculation_error: 0,
    };
    
    unresolved.forEach(d => {
      byCategory[d.category]++;
    });
    
    return {
      total: unresolved.length,
      critical: unresolved.filter(d => d.severity === 'critical').length,
      high: unresolved.filter(d => d.severity === 'high').length,
      medium: unresolved.filter(d => d.severity === 'medium').length,
      low: unresolved.filter(d => d.severity === 'low').length,
      resolved: all.filter(d => d.resolvedAt).length,
      byCategory,
    };
  },

  clearResolved: () => {
    const { discrepancies } = get();
    const unresolved = new Map<string, Discrepancy>();
    discrepancies.forEach((d, id) => {
      if (!d.resolvedAt) {
        unresolved.set(id, d);
      }
    });
    set({ discrepancies: unresolved });
  },
}));

export default useDiscrepancyStore;
