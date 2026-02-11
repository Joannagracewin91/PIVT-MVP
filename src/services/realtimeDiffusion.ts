/**
 * Real-time Data Diffusion System
 * Handles real-time synchronization of ingested data across the platform
 */

import registry, { DocumentCategory, EntityType, DataChangeEvent, DiffusionTarget } from './documentTypeRegistry';

export interface PlatformDataEvent {
  id: string;
  timestamp: Date;
  eventType: 'data_ingested' | 'data_updated' | 'data_deleted' | 'data_merged' | 'validation_complete';
  source: 'document-ingest' | 'user-edit' | 'api' | 'webhook';
  data: Record<string, any>;
  metadata: {
    documentId: string;
    dealId?: string;
    userId?: string;
    priority: 'low' | 'medium' | 'high' | 'critical';
  };
  targets: PlatformTarget[];
}

export interface PlatformTarget {
  service: 'ontology' | 'analytics' | 'notifications' | 'ui' | 'cache' | 'webhooks' | 'all';
  requiresAuth: boolean;
  queueIfOffline: boolean;
}

export interface TransformedData {
  original: Record<string, any>;
  transformed: Record<string, any>;
  normalized: Record<string, any>;
  schema: SchemaDefinition;
  validation: ValidationInfo;
}

export interface SchemaDefinition {
  category: DocumentCategory;
  entityType: EntityType;
  fields: Record<string, FieldDefinition>;
  version: string;
}

export interface FieldDefinition {
  type: string;
  required: boolean;
  searchable: boolean;
  indexed: boolean;
  encrypted: boolean;
}

export interface ValidationInfo {
  isValid: boolean;
  confidence: number;
  errors: string[];
  warnings: string[];
}

// ============================================================================
// DATA TRANSFORMER
// ============================================================================

class UnifiedDataTransformer {
  /**
   * Transform raw document data into platform-normalized format
   */
  transform(
    data: Record<string, any>,
    category: DocumentCategory,
    entityType: EntityType
  ): TransformedData {
    // Extract fields using registry
    const extracted = registry.extractFields(category, data);

    // Transform using document-type-specific transformer
    const transformed = registry.transform(category, extracted);

    // Normalize to common schema
    const normalized = this.normalize(transformed, category, entityType);

    // Validate
    const validation = this.validate(normalized, category);

    // Build schema
    const schema = this.buildSchema(category, entityType);

    return {
      original: data,
      transformed,
      normalized,
      schema,
      validation
    };
  }

  /**
   * Normalize data to common platform schema
   */
  private normalize(
    data: Record<string, any>,
    category: DocumentCategory,
    entityType: EntityType
  ): Record<string, any> {
    const normalized: Record<string, any> = {
      __metadata: {
        category,
        entityType,
        normalizedAt: new Date(),
        version: '1.0'
      }
    };

    // Flatten nested objects and arrays
    const flatten = (obj: any, prefix = ''): void => {
      Object.entries(obj).forEach(([key, value]) => {
        const fullKey = prefix ? `${prefix}.${key}` : key;

        if (value === null || value === undefined) {
          return;
        }

        if (Array.isArray(value)) {
          normalized[fullKey] = value.map(v =>
            typeof v === 'object' ? JSON.stringify(v) : v
          );
        } else if (typeof value === 'object' && !(value instanceof Date)) {
          flatten(value, fullKey);
        } else {
          normalized[fullKey] = value;
        }
      });
    };

    flatten(data);
    return normalized;
  }

  /**
   * Validate transformed data
   */
  private validate(data: Record<string, any>, category: DocumentCategory): ValidationInfo {
    const result = registry.validate(category, data);
    const confidence = result.isValid ? 1.0 : Math.max(0, 1.0 - result.errors.length * 0.1);

    return {
      isValid: result.isValid,
      confidence,
      errors: result.errors.map(e => e.message),
      warnings: result.warnings.map(w => w.message)
    };
  }

  /**
   * Build schema for normalized data
   */
  private buildSchema(category: DocumentCategory, entityType: EntityType): SchemaDefinition {
    const handler = registry.getHandler(category);
    const fields: Record<string, FieldDefinition> = {};

    if (handler) {
      handler.fields.forEach(field => {
        fields[field.id] = {
          type: field.dataType,
          required: field.required,
          searchable: true,
          indexed: true,
          encrypted: false
        };
      });
    }

    return {
      category,
      entityType,
      fields,
      version: '1.0'
    };
  }

  /**
   * Merge multiple data sources
   */
  mergeData(...sources: TransformedData[]): TransformedData {
    const merged: Record<string, any> = {};

    sources.forEach(source => {
      Object.entries(source.normalized).forEach(([key, value]) => {
        if (!key.startsWith('__')) {
          if (merged[key] === undefined) {
            merged[key] = value;
          } else if (Array.isArray(value) && Array.isArray(merged[key])) {
            merged[key] = [...new Set([...merged[key], ...value])];
          }
        }
      });
    });

    // Use first source's category and entity type
    const first = sources[0];
    return {
      original: merged,
      transformed: merged,
      normalized: merged,
      schema: first.schema,
      validation: {
        isValid: sources.every(s => s.validation.isValid),
        confidence: sources.reduce((a, b) => a + b.validation.confidence, 0) / sources.length,
        errors: sources.flatMap(s => s.validation.errors),
        warnings: sources.flatMap(s => s.validation.warnings)
      }
    };
  }
}

// ============================================================================
// REAL-TIME DIFFUSION ENGINE
// ============================================================================

class RealtimeDiffusionEngine {
  private transformer = new UnifiedDataTransformer();
  private eventQueue: PlatformDataEvent[] = [];
  private subscribers: Map<string, Set<(event: PlatformDataEvent) => void>> = new Map();
  private platformTargets: Map<string, Set<PlatformTarget>> = new Map();
  private queuedEvents: Map<string, PlatformDataEvent> = new Map();
  private isProcessing = false;

  constructor() {
    // Initialize subscribers and targets
  }

  /**
   * Ingest data and broadcast throughout platform
   */
  async ingest(
    data: Record<string, any>,
    category: DocumentCategory,
    entityType: EntityType,
    metadata: {
      documentId: string;
      dealId?: string;
      userId?: string;
      priority?: 'low' | 'medium' | 'high' | 'critical';
    },
    targets: PlatformTarget[] = [{ service: 'all', requiresAuth: true, queueIfOffline: true }]
  ): Promise<PlatformDataEvent> {
    // Transform data
    const transformed = this.transformer.transform(data, category, entityType);

    // Create event
    const event: PlatformDataEvent = {
      id: `event-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      timestamp: new Date(),
      eventType: 'data_ingested',
      source: 'document-ingest',
      data: transformed.normalized,
      metadata: {
        ...metadata,
        priority: metadata.priority || 'medium'
      },
      targets
    };

    // Queue event
    this.eventQueue.push(event);

    // Process queue
    await this.processQueue();

    return event;
  }

  /**
   * Update existing data
   */
  async update(
    entityId: string,
    updates: Record<string, any>,
    category: DocumentCategory,
    entityType: EntityType
  ): Promise<PlatformDataEvent> {
    const event: PlatformDataEvent = {
      id: `event-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      timestamp: new Date(),
      eventType: 'data_updated',
      source: 'user-edit',
      data: { ...updates, entityId },
      metadata: {
        documentId: entityId,
        priority: 'high'
      },
      targets: [{ service: 'all', requiresAuth: true, queueIfOffline: false }]
    };

    this.eventQueue.push(event);
    await this.processQueue();

    return event;
  }

  /**
   * Delete entity
   */
  async delete(entityId: string): Promise<PlatformDataEvent> {
    const event: PlatformDataEvent = {
      id: `event-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      timestamp: new Date(),
      eventType: 'data_deleted',
      source: 'user-edit',
      data: { entityId, deletedAt: new Date() },
      metadata: {
        documentId: entityId,
        priority: 'high'
      },
      targets: [{ service: 'all', requiresAuth: true, queueIfOffline: false }]
    };

    this.eventQueue.push(event);
    await this.processQueue();

    return event;
  }

  /**
   * Subscribe to data events
   */
  subscribe(
    service: string,
    eventType: 'all' | PlatformDataEvent['eventType'] = 'all',
    listener: (event: PlatformDataEvent) => void
  ): () => void {
    const key = `${service}:${eventType}`;

    if (!this.subscribers.has(key)) {
      this.subscribers.set(key, new Set());
    }

    this.subscribers.get(key)!.add(listener);

    // Return unsubscribe function
    return () => {
      this.subscribers.get(key)?.delete(listener);
    };
  }

  /**
   * Register platform targets
   */
  registerTargets(service: string, targets: PlatformTarget[]): void {
    this.platformTargets.set(service, new Set(targets));
  }

  /**
   * Process event queue
   */
  private async processQueue(): Promise<void> {
    if (this.isProcessing) return;

    this.isProcessing = true;

    try {
      // Sort by priority
      this.eventQueue.sort((a, b) => {
        const priorityMap = { critical: 4, high: 3, medium: 2, low: 1 };
        return priorityMap[b.metadata.priority] - priorityMap[a.metadata.priority];
      });

      while (this.eventQueue.length > 0) {
        const event = this.eventQueue.shift();
        if (!event) continue;

        await this.broadcastEvent(event);
      }
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * Broadcast event to subscribers
   */
  private async broadcastEvent(event: PlatformDataEvent): Promise<void> {
    // Emit to registry change listeners
    registry.broadcastChange({
      id: event.id,
      timestamp: event.timestamp,
      documentId: event.metadata.documentId,
      documentType: event.data.__metadata?.category || 'general',
      entityId: event.data.entityId || event.id,
      entityType: event.data.__metadata?.entityType || 'document',
      changeType: 'create',
      newValue: event.data,
      confidence: event.data.__metadata?.validation?.confidence || 1,
      source: event.source,
      targets: []
    });

    // Notify all subscribers
    for (const [key, listeners] of this.subscribers.entries()) {
      const [service, eventType] = key.split(':');

      // Check if this event matches subscriber filters
      if (eventType === 'all' || eventType === event.eventType) {
        listeners.forEach(listener => {
          try {
            listener(event);
          } catch (error) {
            console.error(`Error in subscriber ${service}:`, error);
          }
        });
      }
    }
  }

  /**
   * Get queue status
   */
  getStatus() {
    return {
      queueLength: this.eventQueue.length,
      isProcessing: this.isProcessing,
      subscriberCount: this.subscribers.size,
      queuedEvents: Array.from(this.queuedEvents.keys())
    };
  }
}

// ============================================================================
// SINGLETON INSTANCES
// ============================================================================

export const transformer = new UnifiedDataTransformer();
export const diffusionEngine = new RealtimeDiffusionEngine();

// ============================================================================
// EXPORT
// ============================================================================

export { UnifiedDataTransformer, RealtimeDiffusionEngine };
export default diffusionEngine;
