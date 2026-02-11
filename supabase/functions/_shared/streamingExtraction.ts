/**
 * Streaming Extraction Helper
 * Enables real-time streaming of extraction results from edge functions
 * Used to provide incremental updates to the client during processing
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

export interface StreamingUpdate {
  id: string;
  timestamp: Date;
  stage: string;
  progress: number;
  data?: Record<string, any>;
  error?: string;
}

export interface StreamingConfig {
  documentId: string;
  dealId?: string;
  batchSize?: number;
  flushInterval?: number;
}

export class StreamingExtractor {
  private supabase;
  private channel;
  private config: StreamingConfig;
  private buffer: StreamingUpdate[] = [];
  private flushTimer?: number;

  constructor(
    supabaseUrl: string,
    supabaseKey: string,
    config: StreamingConfig
  ) {
    this.supabase = createClient(supabaseUrl, supabaseKey);
    this.config = {
      batchSize: 5,
      flushInterval: 1000,
      ...config
    };

    // Create broadcast channel for real-time updates
    this.channel = this.supabase.channel(
      `extraction:${config.documentId}`,
      {
        config: {
          broadcast: { self: true }
        }
      }
    );

    this.channel.subscribe();
  }

  /**
   * Stream an extraction update
   */
  async stream(
    stage: string,
    data: Record<string, any>,
    progress: number,
    error?: string
  ): Promise<void> {
    const update: StreamingUpdate = {
      id: `update-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      timestamp: new Date(),
      stage,
      progress,
      data,
      error
    };

    this.buffer.push(update);

    // Flush if buffer is full
    if (this.buffer.length >= this.config.batchSize!) {
      await this.flush();
    } else {
      // Schedule flush
      this.scheduledFlush();
    }
  }

  /**
   * Stream extraction with fields
   */
  async streamFields(
    fields: Record<string, any>,
    confidence: number,
    progress: number
  ): Promise<void> {
    await this.stream('extraction', { fields, confidence }, progress);
  }

  /**
   * Stream validation results
   */
  async streamValidation(
    isValid: boolean,
    errors: string[],
    warnings: string[],
    progress: number
  ): Promise<void> {
    await this.stream(
      'validation',
      { isValid, errors, warnings },
      progress
    );
  }

  /**
   * Stream extraction complete
   */
  async streamComplete(data: Record<string, any>): Promise<void> {
    await this.flush();
    await this.stream('complete', data, 100);
    await this.flush();
  }

  /**
   * Stream extraction error
   */
  async streamError(error: string): Promise<void> {
    await this.stream('error', {}, 0, error);
    await this.flush();
  }

  /**
   * Flush buffered updates to Realtime
   */
  private async flush(): Promise<void> {
    if (this.buffer.length === 0) return;

    const updates = this.buffer.splice(0);

    try {
      // Broadcast to Realtime subscribers
      for (const update of updates) {
        this.channel.send({
          type: 'broadcast',
          event: 'extraction_update',
          payload: {
            documentId: this.config.documentId,
            dealId: this.config.dealId,
            ...update
          }
        });
      }

      // Also store in database for audit trail
      await this.storeUpdates(updates);
    } catch (error) {
      console.error('Failed to flush streaming updates:', error);
      // Re-add to buffer for retry
      this.buffer.unshift(...updates);
    }

    this.clearScheduledFlush();
  }

  /**
   * Schedule a flush if not already scheduled
   */
  private scheduledFlush(): void {
    if (this.flushTimer) return;

    this.flushTimer = setTimeout(() => {
      this.flush();
    }, this.config.flushInterval!) as unknown as number;
  }

  /**
   * Clear scheduled flush
   */
  private clearScheduledFlush(): void {
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = undefined;
    }
  }

  /**
   * Store updates in database for audit trail
   */
  private async storeUpdates(updates: StreamingUpdate[]): Promise<void> {
    try {
      const records = updates.map(u => ({
        document_id: this.config.documentId,
        deal_id: this.config.dealId,
        stage: u.stage,
        progress: u.progress,
        data: u.data,
        error: u.error,
        created_at: u.timestamp
      }));

      await this.supabase
        .from('extraction_updates')
        .insert(records);
    } catch (error) {
      console.error('Failed to store extraction updates:', error);
    }
  }

  /**
   * Clean up resources
   */
  async close(): Promise<void> {
    await this.flush();
    this.clearScheduledFlush();
    await this.channel.unsubscribe();
  }
}

/**
 * Helper to process documents with streaming updates
 */
export async function processWithStreaming(
  documentId: string,
  dealId: string | undefined,
  processFn: (streamer: StreamingExtractor) => Promise<Record<string, any>>
): Promise<Record<string, any>> {
  const streamer = new StreamingExtractor(
    Deno.env.get('SUPABASE_URL') || '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '',
    { documentId, dealId }
  );

  try {
    return await processFn(streamer);
  } finally {
    await streamer.close();
  }
}

/**
 * Streaming extraction template
 * Use this pattern for extraction functions
 */
export async function extractWithStreaming(
  documentData: Record<string, any>,
  documentId: string,
  category: string,
  streamer: StreamingExtractor
): Promise<Record<string, any>> {
  const result: Record<string, any> = {};

  try {
    // Step 1: Parse document
    await streamer.stream('parsing', {}, 10);

    // Step 2: Extract fields
    const fields = extractFields(documentData);
    await streamer.streamFields(fields, 0.9, 30);

    // Step 3: Validate fields
    const validation = validateFields(fields, category);
    await streamer.streamValidation(validation.isValid, validation.errors, validation.warnings, 60);

    // Step 4: Transform data
    const transformed = transformData(fields);
    await streamer.stream('transformation', { transformed }, 80);

    // Step 5: Enrich data
    const enriched = await enrichData(transformed);
    await streamer.stream('enrichment', { enriched }, 95);

    result.success = true;
    result.data = enriched;
    result.validation = validation;

    await streamer.streamComplete(result);
  } catch (error) {
    await streamer.streamError(error.message);
    throw error;
  }

  return result;
}

/**
 * Placeholder extraction functions (implement based on your logic)
 */
function extractFields(data: Record<string, any>): Record<string, any> {
  return data;
}

function validateFields(
  fields: Record<string, any>,
  category: string
): { isValid: boolean; errors: string[]; warnings: string[] } {
  return { isValid: true, errors: [], warnings: [] };
}

function transformData(fields: Record<string, any>): Record<string, any> {
  return fields;
}

async function enrichData(data: Record<string, any>): Promise<Record<string, any>> {
  return data;
}
