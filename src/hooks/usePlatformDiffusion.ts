/**
 * Platform-wide Data Diffusion Hooks
 * Hooks for components to subscribe to real-time data changes across the platform
 */

import { useEffect, useRef, useCallback, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import {
  diffusionEngine,
  transformer,
  PlatformDataEvent,
  TransformedData
} from '@/services/realtimeDiffusion';
import registry, { DocumentCategory, EntityType } from '@/services/documentTypeRegistry';
import { useDataIngestionStore } from '@/stores/dataIngestionStore';

// ============================================================================
// HOOK: usePlatformDiffusion
// ============================================================================

/**
 * Subscribe to real-time data diffusion across the platform
 * Automatically handles cleanup and efficient updates
 */
export function usePlatformDiffusion(
  service: string,
  eventType: 'all' | PlatformDataEvent['eventType'] = 'all',
  onData?: (event: PlatformDataEvent) => void
) {
  const [events, setEvents] = useState<PlatformDataEvent[]>([]);
  const [status, setStatus] = useState(diffusionEngine.getStatus());
  const unsubscribeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    // Subscribe to events
    unsubscribeRef.current = diffusionEngine.subscribe(service, eventType, (event) => {
      setEvents(prev => [...prev, event].slice(-100)); // Keep last 100 events
      setStatus(diffusionEngine.getStatus());

      if (onData) {
        onData(event);
      }
    });

    return () => {
      unsubscribeRef.current?.();
    };
  }, [service, eventType, onData]);

  return {
    events,
    status,
    lastEvent: events[events.length - 1],
    eventCount: events.length
  };
}

// ============================================================================
// HOOK: useRealtimeDataIngestion
// ============================================================================

/**
 * Subscribe to real-time ingestion of documents
 * Provides streaming updates as documents are processed
 */
export function useRealtimeDataIngestion(documentId?: string) {
  const [ingestedData, setIngestedData] = useState<TransformedData | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);

  const { events, lastEvent } = usePlatformDiffusion(
    'data-ingestion',
    'data_ingested'
  );

  useEffect(() => {
    if (lastEvent && (!documentId || lastEvent.metadata.documentId === documentId)) {
      setIngestedData({
        original: lastEvent.data,
        transformed: lastEvent.data,
        normalized: lastEvent.data,
        schema: {
          category: lastEvent.data.__metadata?.category || 'general',
          entityType: lastEvent.data.__metadata?.entityType || 'document',
          fields: {},
          version: '1.0'
        },
        validation: {
          isValid: true,
          confidence: 0.9,
          errors: [],
          warnings: []
        }
      });
      setProgress(100);
    }
  }, [lastEvent, documentId]);

  return {
    ingestedData,
    isProcessing,
    progress,
    events
  };
}

// ============================================================================
// HOOK: useEntitySubscription
// ============================================================================

/**
 * Subscribe to changes for specific entity types
 * Filters events by entity type and provides real-time updates
 */
export function useEntitySubscription(entityTypes: EntityType | EntityType[]) {
  const [entities, setEntities] = useState<Record<string, any>[]>([]);
  const types = Array.isArray(entityTypes) ? entityTypes : [entityTypes];

  const { events } = usePlatformDiffusion('entity-subscription', 'all', (event) => {
    const eventType = event.data.__metadata?.entityType || 'document';

    if (types.includes(eventType as EntityType)) {
      setEntities(prev => {
        const updated = [...prev];
        const existingIndex = updated.findIndex(
          e => e.entityId === event.data.entityId
        );

        if (event.eventType === 'data_deleted') {
          return updated.filter(e => e.entityId !== event.data.entityId);
        }

        if (existingIndex >= 0) {
          updated[existingIndex] = event.data;
        } else {
          updated.push(event.data);
        }

        return updated;
      });
    }
  });

  return {
    entities,
    entityCount: entities.length,
    events
  };
}

// ============================================================================
// HOOK: useDocumentProcessingStream
// ============================================================================

/**
 * Stream document processing status in real-time
 * Shows progress as document is ingested and processed
 */
export function useDocumentProcessingStream(documentId: string) {
  const [processingStages, setProcessingStages] = useState<
    Array<{ stage: string; status: 'pending' | 'in-progress' | 'complete' | 'error'; timestamp: Date }>
  >([]);
  const [overallProgress, setOverallProgress] = useState(0);
  const [errors, setErrors] = useState<string[]>([]);

  usePlatformDiffusion('document-processing', 'all', (event) => {
    if (event.metadata.documentId !== documentId) return;

    // Update processing stages
    setProcessingStages(prev => {
      const updated = [...prev];
      const stageData = event.data;

      if (stageData.stage) {
        const existingStage = updated.findIndex(s => s.stage === stageData.stage);
        const newStage = {
          stage: stageData.stage,
          status: event.eventType === 'data_updated' ? 'complete' : 'in-progress',
          timestamp: new Date()
        };

        if (existingStage >= 0) {
          updated[existingStage] = newStage;
        } else {
          updated.push(newStage);
        }
      }

      return updated;
    });

    // Calculate progress
    const stageWeights: Record<string, number> = {
      'ingested': 15,
      'classifying': 25,
      'classified': 35,
      'extracting': 50,
      'extracted': 75,
      'validating': 85,
      'validated': 95,
      'complete': 100
    };

    const stages = Object.keys(stageWeights);
    const completedStages = processingStages.filter(s => s.status === 'complete');
    const currentStage = stageData.stage || '';

    if (stageWeights[currentStage]) {
      setOverallProgress(stageWeights[currentStage]);
    }

    // Handle errors
    if (event.eventType === 'validation_complete' && !event.data.__metadata?.validation?.isValid) {
      setErrors(event.data.__metadata?.validation?.errors || []);
    }
  });

  return {
    processingStages,
    overallProgress,
    errors,
    isComplete: overallProgress === 100
  };
}

// ============================================================================
// HOOK: useMultiDocumentSync
// ============================================================================

/**
 * Synchronize multiple documents in real-time
 * Merges data from multiple sources and provides unified view
 */
export function useMultiDocumentSync(documentIds: string[]) {
  const [syncedData, setSyncedData] = useState<Record<string, TransformedData>>({});
  const [mergedData, setMergedData] = useState<TransformedData | null>(null);
  const [discrepancies, setDiscrepancies] = useState<
    Array<{ field: string; sources: Record<string, any> }>
  >([]);

  const { events } = usePlatformDiffusion('multi-doc-sync', 'all', (event) => {
    if (!documentIds.includes(event.metadata.documentId)) return;

    setSyncedData(prev => ({
      ...prev,
      [event.metadata.documentId]: {
        original: event.data,
        transformed: event.data,
        normalized: event.data,
        schema: {
          category: event.data.__metadata?.category || 'general',
          entityType: event.data.__metadata?.entityType || 'document',
          fields: {},
          version: '1.0'
        },
        validation: event.data.__metadata?.validation || {
          isValid: true,
          confidence: 0.9,
          errors: [],
          warnings: []
        }
      }
    }));
  });

  // Merge data and detect discrepancies
  useEffect(() => {
    const dataArray = Object.values(syncedData);
    if (dataArray.length === 0) return;

    const merged = transformer.mergeData(...dataArray);
    setMergedData(merged);

    // Detect discrepancies
    const disc: Array<{ field: string; sources: Record<string, any> }> = [];
    const keys = new Set<string>();

    dataArray.forEach(data => {
      Object.keys(data.normalized).forEach(k => keys.add(k));
    });

    keys.forEach(key => {
      const values: Record<string, any> = {};
      let hasVariance = false;

      dataArray.forEach((data, idx) => {
        const val = data.normalized[key];
        if (val !== undefined) {
          values[`source_${idx}`] = val;
          if (Object.keys(values).length > 1 && val !== Object.values(values)[0]) {
            hasVariance = true;
          }
        }
      });

      if (hasVariance && Object.keys(values).length > 1) {
        disc.push({ field: key, sources: values });
      }
    });

    setDiscrepancies(disc);
  }, [syncedData]);

  return {
    syncedData,
    mergedData,
    discrepancies,
    discrepancyCount: discrepancies.length
  };
}

// ============================================================================
// HOOK: useOntologySync
// ============================================================================

/**
 * Real-time synchronization with ontology system
 * Automatically updates ontology as new data is ingested
 */
export function useOntologySync(dealId?: string) {
  const [ontologyUpdates, setOntologyUpdates] = useState<
    Array<{ entityId: string; type: string; timestamp: Date }>
  >([]);
  const [syncStatus, setSyncStatus] = useState<'synced' | 'syncing' | 'error'>('synced');

  const { events } = usePlatformDiffusion('ontology-sync', 'all', (event) => {
    if (dealId && event.metadata.dealId !== dealId) return;

    setSyncStatus('syncing');

    setOntologyUpdates(prev => [
      ...prev,
      {
        entityId: event.data.entityId || event.id,
        type: event.data.__metadata?.entityType || 'document',
        timestamp: event.timestamp
      }
    ].slice(-50));

    // Simulate sync completion
    setTimeout(() => setSyncStatus('synced'), 500);
  });

  return {
    ontologyUpdates,
    syncStatus,
    updateCount: ontologyUpdates.length,
    events
  };
}

// ============================================================================
// HOOK: useCacheSync
// ============================================================================

/**
 * Synchronize platform cache with ingested data
 * Keeps cache fresh and consistent
 */
export function useCacheSync() {
  const [cacheStats, setCacheStats] = useState({
    hits: 0,
    misses: 0,
    lastUpdate: new Date(),
    totalEntries: 0
  });

  usePlatformDiffusion('cache-sync', 'all', (event) => {
    setCacheStats(prev => ({
      ...prev,
      totalEntries: prev.totalEntries + 1,
      lastUpdate: event.timestamp
    }));
  });

  const recordHit = useCallback(() => {
    setCacheStats(prev => ({ ...prev, hits: prev.hits + 1 }));
  }, []);

  const recordMiss = useCallback(() => {
    setCacheStats(prev => ({ ...prev, misses: prev.misses + 1 }));
  }, []);

  return {
    cacheStats,
    recordHit,
    recordMiss,
    hitRate: cacheStats.hits / (cacheStats.hits + cacheStats.misses || 1)
  };
}

// ============================================================================
// HOOK: useNotificationStream
// ============================================================================

/**
 * Stream notifications from ingestion system
 * Real-time alerts for important events
 */
export function useNotificationStream(priority: 'all' | 'critical' | 'high' | 'medium' | 'low' = 'all') {
  const [notifications, setNotifications] = useState<PlatformDataEvent[]>([]);

  usePlatformDiffusion('notifications', 'all', (event) => {
    const eventPriority = event.metadata.priority;

    if (
      priority === 'all' ||
      priority === eventPriority ||
      (priority === 'critical' && eventPriority === 'critical') ||
      (priority === 'high' && ['critical', 'high'].includes(eventPriority)) ||
      (priority === 'medium' && ['critical', 'high', 'medium'].includes(eventPriority))
    ) {
      setNotifications(prev => [event, ...prev].slice(0, 50));
    }
  });

  const dismiss = useCallback((eventId: string) => {
    setNotifications(prev => prev.filter(n => n.id !== eventId));
  }, []);

  return {
    notifications,
    count: notifications.length,
    dismiss
  };
}

export default usePlatformDiffusion;
