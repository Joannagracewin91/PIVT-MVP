/**
 * Document Ingestion Streaming Integration
 * Example and utilities for implementing real-time ingestion with streaming updates
 *
 * Usage:
 * import { ingestWithStreaming } from './_shared/documentIngestionStream.ts';
 *
 * export const handler = ingestWithStreaming(async (streamer, documentId, data) => {
 *   // Your ingestion logic here
 *   await streamer.stream('processing', data, 50);
 *   return result;
 * });
 */

import {
  StreamingExtractor,
  processWithStreaming
} from './streamingExtraction.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

export interface IngestionContext {
  documentId: string;
  dealId?: string;
  fileName: string;
  fileSize: number;
  documentType: string;
  category: string;
}

export interface IngestionResult {
  success: boolean;
  documentId: string;
  extractedEntities: number;
  processingTime: number;
  confidence: number;
  errors?: string[];
}

/**
 * Wrapper for edge functions to handle streaming ingestion
 */
export function ingestWithStreaming(
  processor: (
    streamer: StreamingExtractor,
    context: IngestionContext,
    data: Record<string, any>
  ) => Promise<IngestionResult>
) {
  return async (req: Request) => {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') || '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''
    );

    try {
      const body = await req.json();
      const { documentId, dealId, data, fileName, fileSize, documentType, category } = body;

      const context: IngestionContext = {
        documentId,
        dealId,
        fileName,
        fileSize,
        documentType,
        category
      };

      const result = await processWithStreaming(
        documentId,
        dealId,
        async (streamer) => {
          return await processor(streamer, context, data);
        }
      );

      return new Response(JSON.stringify(result), {
        headers: { 'Content-Type': 'application/json' }
      });
    } catch (error) {
      console.error('Ingestion error:', error);
      return new Response(
        JSON.stringify({
          success: false,
          error: error.message,
          documentId: body?.documentId
        }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }
  };
}

/**
 * Multi-document ingestion with streaming
 */
export function ingestMultipleWithStreaming(
  processor: (
    streamer: StreamingExtractor,
    contexts: IngestionContext[],
    dataArray: Record<string, any>[]
  ) => Promise<IngestionResult[]>
) {
  return async (req: Request) => {
    try {
      const body = await req.json();
      const { documents, dealId } = body;

      const contexts: IngestionContext[] = documents.map((doc: any) => ({
        documentId: doc.documentId,
        dealId,
        fileName: doc.fileName,
        fileSize: doc.fileSize,
        documentType: doc.documentType,
        category: doc.category
      }));

      const dataArray = documents.map((doc: any) => doc.data);

      const results = await processWithStreaming(
        documents[0]?.documentId,
        dealId,
        async (streamer) => {
          return await processor(streamer, contexts, dataArray);
        }
      );

      return new Response(JSON.stringify({ success: true, results }), {
        headers: { 'Content-Type': 'application/json' }
      });
    } catch (error) {
      console.error('Multi-document ingestion error:', error);
      return new Response(
        JSON.stringify({ success: false, error: error.message }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }
  };
}

/**
 * Real-time document processing pipeline
 * Processes documents with multiple stages and streaming updates
 */
export class RealtimeProcessingPipeline {
  private supabase;
  private streamer: StreamingExtractor;

  constructor(documentId: string, dealId?: string) {
    this.supabase = createClient(
      Deno.env.get('SUPABASE_URL') || '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''
    );

    this.streamer = new StreamingExtractor(
      Deno.env.get('SUPABASE_URL') || '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '',
      { documentId, dealId }
    );
  }

  /**
   * Run full ingestion pipeline with stages
   */
  async runPipeline(
    data: Record<string, any>,
    documentType: string
  ): Promise<Record<string, any>> {
    const startTime = Date.now();

    try {
      // Stage 1: Classification
      await this.streamer.stream('classification', {}, 5);
      const classification = await this.classify(data, documentType);
      await this.streamer.stream('classification', classification, 15);

      // Stage 2: Parsing
      await this.streamer.stream('parsing', {}, 20);
      const parsed = await this.parse(data);
      await this.streamer.stream('parsing', parsed, 35);

      // Stage 3: Extraction
      await this.streamer.stream('extraction', {}, 40);
      const extracted = await this.extract(parsed, classification);
      await this.streamer.streamFields(extracted.fields, extracted.confidence, 60);

      // Stage 4: Validation
      await this.streamer.stream('validation', {}, 65);
      const validation = await this.validate(extracted);
      await this.streamer.streamValidation(
        validation.isValid,
        validation.errors,
        validation.warnings,
        80
      );

      // Stage 5: Enrichment
      await this.streamer.stream('enrichment', {}, 85);
      const enriched = await this.enrich(extracted, validation);
      await this.streamer.stream('enrichment', enriched, 95);

      const result = {
        success: true,
        classification,
        extracted: extracted.fields,
        validation,
        enriched,
        processingTime: Date.now() - startTime
      };

      await this.streamer.streamComplete(result);
      return result;
    } catch (error) {
      await this.streamer.streamError(error.message);
      throw error;
    } finally {
      await this.streamer.close();
    }
  }

  private async classify(
    data: Record<string, any>,
    documentType: string
  ): Promise<Record<string, any>> {
    // Implement document classification logic
    return { type: documentType, confidence: 0.95 };
  }

  private async parse(data: Record<string, any>): Promise<Record<string, any>> {
    // Implement parsing logic
    return data;
  }

  private async extract(
    parsed: Record<string, any>,
    classification: Record<string, any>
  ): Promise<{ fields: Record<string, any>; confidence: number }> {
    // Implement extraction logic
    return {
      fields: parsed,
      confidence: 0.9
    };
  }

  private async validate(extracted: {
    fields: Record<string, any>;
    confidence: number;
  }): Promise<{
    isValid: boolean;
    errors: string[];
    warnings: string[];
  }> {
    // Implement validation logic
    return {
      isValid: true,
      errors: [],
      warnings: []
    };
  }

  private async enrich(
    extracted: { fields: Record<string, any>; confidence: number },
    validation: {
      isValid: boolean;
      errors: string[];
      warnings: string[];
    }
  ): Promise<Record<string, any>> {
    // Implement enrichment logic
    return extracted.fields;
  }
}

/**
 * Example handler for edge function
 *
 * export const handler = ingestWithStreaming(async (streamer, context, data) => {
 *   const pipeline = new RealtimeProcessingPipeline(context.documentId, context.dealId);
 *   const result = await pipeline.runPipeline(data, context.documentType);
 *
 *   return {
 *     success: result.success,
 *     documentId: context.documentId,
 *     extractedEntities: Object.keys(result.extracted).length,
 *     processingTime: result.processingTime,
 *     confidence: result.validation?.confidence || 0.9
 *   };
 * });
 */
