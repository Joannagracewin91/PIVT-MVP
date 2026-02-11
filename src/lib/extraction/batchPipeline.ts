/**
 * High-Volume Batch Processing Pipeline
 * Handles ultra-complex deals with 100+ documents
 */

import { create } from 'zustand';
import { 
  AdvancedExtractor, 
  ExtractionResult, 
  BatchExtractionResult,
  ExtractedEntity,
  DEFAULT_EXTRACTION_CONFIG 
} from './advancedExtractor';

// ============================================================================
// TYPES
// ============================================================================

export interface DocumentQueueItem {
  id: string;
  file: File;
  filename: string;
  fileSize: number;
  status: 'queued' | 'processing' | 'completed' | 'failed' | 'paused';
  progress: number;
  result?: ExtractionResult;
  error?: string;
  priority: number;
  addedAt: number;
  startedAt?: number;
  completedAt?: number;
  retryCount: number;
}

export interface PipelineStats {
  totalDocuments: number;
  completedDocuments: number;
  failedDocuments: number;
  totalEntities: number;
  averageConfidence: number;
  totalProcessingTime: number;
  estimatedTimeRemaining: number;
  documentsPerMinute: number;
  entitiesPerDocument: number;
}

export interface PipelineConfig {
  maxConcurrent: number;
  maxRetries: number;
  chunkSize: number;
  priorityBoost: Record<string, number>;
  autoStart: boolean;
  pauseOnError: boolean;
}

export interface PipelineState {
  // Queue
  queue: DocumentQueueItem[];
  processing: DocumentQueueItem[];
  completed: DocumentQueueItem[];
  failed: DocumentQueueItem[];
  
  // Status
  status: 'idle' | 'running' | 'paused' | 'completed' | 'error';
  currentBatchId: string | null;
  
  // Stats
  stats: PipelineStats;
  
  // Config
  config: PipelineConfig;
  
  // Results
  batchResult: BatchExtractionResult | null;
  allEntities: ExtractedEntity[];
  
  // Actions
  addDocuments: (files: File[]) => void;
  removeDocument: (id: string) => void;
  clearQueue: () => void;
  start: () => Promise<void>;
  pause: () => void;
  resume: () => void;
  retry: (id: string) => void;
  retryAll: () => void;
  updateConfig: (config: Partial<PipelineConfig>) => void;
  setPriority: (id: string, priority: number) => void;
}

// ============================================================================
// DEFAULT CONFIG
// ============================================================================

const DEFAULT_PIPELINE_CONFIG: PipelineConfig = {
  maxConcurrent: 4,
  maxRetries: 3,
  chunkSize: 1000, // rows per chunk for large files
  priorityBoost: {
    cap_table: 10,
    payout_schedule: 9,
    wire_instructions: 8,
    kyc_document: 7,
    waterfall: 6,
  },
  autoStart: false,
  pauseOnError: false,
};

// ============================================================================
// PIPELINE STORE
// ============================================================================

export const usePipelineStore = create<PipelineState>((set, get) => {
  const extractor = new AdvancedExtractor({
    ...DEFAULT_EXTRACTION_CONFIG,
    parallelProcessing: true,
  });

  let processingPromise: Promise<void> | null = null;

  const calculateStats = (): PipelineStats => {
    const state = get();
    const allItems = [...state.queue, ...state.processing, ...state.completed, ...state.failed];
    const completedItems = state.completed;
    
    const totalEntities = completedItems.reduce((sum, item) => 
      sum + (item.result?.entities.length || 0), 0);
    
    const totalConfidence = completedItems.reduce((sum, item) => 
      sum + (item.result?.totalConfidence || 0), 0);
    
    const totalProcessingTime = completedItems.reduce((sum, item) => 
      sum + (item.result?.processingTime || 0), 0);

    // Calculate processing rate
    const recentCompleted = completedItems.filter(item => 
      item.completedAt && Date.now() - item.completedAt < 60000);
    const documentsPerMinute = recentCompleted.length;

    // Estimate remaining time
    const remainingDocs = state.queue.length + state.processing.length;
    const avgTimePerDoc = completedItems.length > 0 
      ? totalProcessingTime / completedItems.length 
      : 5000; // default 5s estimate
    const estimatedTimeRemaining = remainingDocs * avgTimePerDoc;

    return {
      totalDocuments: allItems.length,
      completedDocuments: completedItems.length,
      failedDocuments: state.failed.length,
      totalEntities,
      averageConfidence: completedItems.length > 0 ? totalConfidence / completedItems.length : 0,
      totalProcessingTime,
      estimatedTimeRemaining,
      documentsPerMinute,
      entitiesPerDocument: completedItems.length > 0 ? totalEntities / completedItems.length : 0,
    };
  };

  const parseFile = async (file: File): Promise<{ data: Record<string, unknown>[]; columns: string[] }> => {
    const text = await file.text();
    const extension = file.name.split('.').pop()?.toLowerCase();

    if (extension === 'csv') {
      return parseCSV(text);
    } else if (extension === 'json') {
      const data = JSON.parse(text);
      const rows = Array.isArray(data) ? data : [data];
      const columns = rows.length > 0 ? Object.keys(rows[0]) : [];
      return { data: rows, columns };
    } else {
      // For Excel files, we'd use xlsx library in real implementation
      // For now, return empty - the actual parsing happens in documentProcessor
      return { data: [], columns: [] };
    }
  };

  const parseCSV = (text: string): { data: Record<string, unknown>[]; columns: string[] } => {
    const lines = text.split(/\r?\n/).filter(line => line.trim());
    if (lines.length === 0) return { data: [], columns: [] };

    const parseCSVLine = (line: string): string[] => {
      const result: string[] = [];
      let current = '';
      let inQuotes = false;

      for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') {
          if (inQuotes && line[i + 1] === '"') {
            current += '"';
            i++;
          } else {
            inQuotes = !inQuotes;
          }
        } else if (char === ',' && !inQuotes) {
          result.push(current.trim());
          current = '';
        } else {
          current += char;
        }
      }
      result.push(current.trim());
      return result;
    };

    const columns = parseCSVLine(lines[0]);
    const data: Record<string, unknown>[] = [];

    for (let i = 1; i < lines.length; i++) {
      const values = parseCSVLine(lines[i]);
      const row: Record<string, unknown> = {};
      columns.forEach((col, idx) => {
        row[col] = values[idx] || '';
      });
      data.push(row);
    }

    return { data, columns };
  };

  const processDocument = async (item: DocumentQueueItem): Promise<ExtractionResult> => {
    const { data, columns } = await parseFile(item.file);
    
    if (data.length === 0) {
      throw new Error('No data found in document');
    }

    return extractor.processDocument(data, columns, item.filename, item.fileSize);
  };

  const processQueue = async () => {
    const state = get();
    if (state.status !== 'running') return;

    const availableSlots = state.config.maxConcurrent - state.processing.length;
    if (availableSlots <= 0 || state.queue.length === 0) {
      // Check if we're done
      if (state.processing.length === 0 && state.queue.length === 0) {
        // Compile final results
        const completedResults = get().completed
          .filter(item => item.result)
          .map(item => item.result!);

        const allEntities = completedResults.flatMap(r => r.entities);

        set({
          status: 'completed',
          stats: calculateStats(),
          allEntities,
          batchResult: {
            batchId: state.currentBatchId || `batch-${Date.now()}`,
            documents: completedResults,
            totalEntities: allEntities.length,
            averageConfidence: completedResults.length > 0
              ? completedResults.reduce((sum, r) => sum + r.totalConfidence, 0) / completedResults.length
              : 0,
            totalProcessingTime: completedResults.reduce((sum, r) => sum + r.processingTime, 0),
            crossDocumentValidation: { discrepancies: [], consistencyScore: 1 },
            entityResolution: { mergedEntities: [], potentialDuplicates: [] },
          },
        });
      }
      return;
    }

    // Sort queue by priority
    const sortedQueue = [...state.queue].sort((a, b) => b.priority - a.priority);
    const toProcess = sortedQueue.slice(0, availableSlots);

    // Move items to processing
    set(state => ({
      queue: state.queue.filter(item => !toProcess.find(p => p.id === item.id)),
      processing: [
        ...state.processing,
        ...toProcess.map(item => ({
          ...item,
          status: 'processing' as const,
          startedAt: Date.now(),
        })),
      ],
    }));

    // Process each document
    const promises = toProcess.map(async item => {
      try {
        const result = await processDocument(item);
        
        set(state => ({
          processing: state.processing.filter(p => p.id !== item.id),
          completed: [
            ...state.completed,
            {
              ...item,
              status: 'completed' as const,
              progress: 100,
              result,
              completedAt: Date.now(),
            },
          ],
          stats: calculateStats(),
        }));
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        const currentItem = get().processing.find(p => p.id === item.id);
        
        if (currentItem && currentItem.retryCount < get().config.maxRetries) {
          // Retry
          set(state => ({
            processing: state.processing.filter(p => p.id !== item.id),
            queue: [
              ...state.queue,
              {
                ...item,
                status: 'queued' as const,
                retryCount: item.retryCount + 1,
                priority: item.priority - 1, // Lower priority on retry
              },
            ],
          }));
        } else {
          // Mark as failed
          set(state => ({
            processing: state.processing.filter(p => p.id !== item.id),
            failed: [
              ...state.failed,
              {
                ...item,
                status: 'failed' as const,
                error: errorMessage,
                completedAt: Date.now(),
              },
            ],
            stats: calculateStats(),
          }));

          if (get().config.pauseOnError) {
            set({ status: 'paused' });
          }
        }
      }
    });

    await Promise.all(promises);

    // Continue processing
    if (get().status === 'running') {
      await processQueue();
    }
  };

  return {
    // Initial state
    queue: [],
    processing: [],
    completed: [],
    failed: [],
    status: 'idle',
    currentBatchId: null,
    stats: {
      totalDocuments: 0,
      completedDocuments: 0,
      failedDocuments: 0,
      totalEntities: 0,
      averageConfidence: 0,
      totalProcessingTime: 0,
      estimatedTimeRemaining: 0,
      documentsPerMinute: 0,
      entitiesPerDocument: 0,
    },
    config: DEFAULT_PIPELINE_CONFIG,
    batchResult: null,
    allEntities: [],

    // Actions
    addDocuments: (files: File[]) => {
      const newItems: DocumentQueueItem[] = files.map(file => {
        const extension = file.name.split('.').pop()?.toLowerCase() || '';
        const basePriority = ['xlsx', 'xls'].includes(extension) ? 5 : 
                           extension === 'csv' ? 4 : 3;

        return {
          id: `doc-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          file,
          filename: file.name,
          fileSize: file.size,
          status: 'queued' as const,
          progress: 0,
          priority: basePriority,
          addedAt: Date.now(),
          retryCount: 0,
        };
      });

      set(state => ({
        queue: [...state.queue, ...newItems],
        stats: calculateStats(),
      }));

      if (get().config.autoStart && get().status === 'idle') {
        get().start();
      }
    },

    removeDocument: (id: string) => {
      set(state => ({
        queue: state.queue.filter(item => item.id !== id),
        stats: calculateStats(),
      }));
    },

    clearQueue: () => {
      set({
        queue: [],
        processing: [],
        completed: [],
        failed: [],
        status: 'idle',
        currentBatchId: null,
        batchResult: null,
        allEntities: [],
        stats: {
          totalDocuments: 0,
          completedDocuments: 0,
          failedDocuments: 0,
          totalEntities: 0,
          averageConfidence: 0,
          totalProcessingTime: 0,
          estimatedTimeRemaining: 0,
          documentsPerMinute: 0,
          entitiesPerDocument: 0,
        },
      });
    },

    start: async () => {
      if (get().status === 'running') return;

      set({
        status: 'running',
        currentBatchId: `batch-${Date.now()}`,
      });

      processingPromise = processQueue();
      await processingPromise;
    },

    pause: () => {
      set({ status: 'paused' });
    },

    resume: () => {
      if (get().status !== 'paused') return;
      set({ status: 'running' });
      processQueue();
    },

    retry: (id: string) => {
      const item = get().failed.find(f => f.id === id);
      if (!item) return;

      set(state => ({
        failed: state.failed.filter(f => f.id !== id),
        queue: [
          ...state.queue,
          {
            ...item,
            status: 'queued' as const,
            error: undefined,
            retryCount: 0,
            priority: item.priority + 1,
          },
        ],
      }));
    },

    retryAll: () => {
      const failedItems = get().failed;
      set(state => ({
        failed: [],
        queue: [
          ...state.queue,
          ...failedItems.map(item => ({
            ...item,
            status: 'queued' as const,
            error: undefined,
            retryCount: 0,
          })),
        ],
      }));
    },

    updateConfig: (config: Partial<PipelineConfig>) => {
      set(state => ({
        config: { ...state.config, ...config },
      }));
    },

    setPriority: (id: string, priority: number) => {
      set(state => ({
        queue: state.queue.map(item =>
          item.id === id ? { ...item, priority } : item
        ),
      }));
    },
  };
});

// ============================================================================
// PIPELINE UI COMPONENT
// ============================================================================

export interface PipelineProgress {
  overall: number;
  byStatus: {
    queued: number;
    processing: number;
    completed: number;
    failed: number;
  };
  currentDocument: string | null;
  eta: string;
}

export const calculatePipelineProgress = (state: PipelineState): PipelineProgress => {
  const total = state.queue.length + state.processing.length + 
                state.completed.length + state.failed.length;
  
  const completed = state.completed.length;
  const overall = total > 0 ? (completed / total) * 100 : 0;

  const currentDocument = state.processing.length > 0 
    ? state.processing[0].filename 
    : null;

  // Format ETA
  const etaMs = state.stats.estimatedTimeRemaining;
  let eta = 'Calculating...';
  if (etaMs > 0) {
    const minutes = Math.floor(etaMs / 60000);
    const seconds = Math.floor((etaMs % 60000) / 1000);
    eta = minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;
  } else if (state.status === 'completed') {
    eta = 'Complete';
  }

  return {
    overall,
    byStatus: {
      queued: state.queue.length,
      processing: state.processing.length,
      completed: state.completed.length,
      failed: state.failed.length,
    },
    currentDocument,
    eta,
  };
};
