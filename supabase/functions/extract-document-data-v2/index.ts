import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// ═══════════════════════════════════════════════════════════════════════════════
// PIVT ULTRA-HIGH-ACCURACY EXTRACTION ENGINE v2.0
// Target: 100% accuracy through multi-model ensemble + validation
// ═══════════════════════════════════════════════════════════════════════════════

type DocumentCategory = 'deal_documents' | 'kyc' | 'waterfall' | 'financial' | 'legal' | 'other';

interface ExtractionResult {
  value: any;
  confidence: number;
  source: string;
  excerpt?: string;
  validationStatus: 'verified' | 'needs_review' | 'conflict';
  alternativeValues?: Array<{ value: any; confidence: number; source: string }>;
}

interface EnsembleResult {
  finalValue: any;
  confidence: number;
  consensus: boolean;
  sources: string[];
  validationPassed: boolean;
}

// ═══════════════════════════════════════════════════════════════════════════════
// VALIDATION RULES - Domain-specific validation for PE/M&A
// ═══════════════════════════════════════════════════════════════════════════════

const VALIDATION_RULES = {
  // Financial metrics validation
  revenue: (v: number) => v > 0 && v < 1e12, // Revenue should be positive and < $1T
  ebitda: (v: number, ctx: any) => Math.abs(v) < (ctx?.revenue || 1e12), // EBITDA < Revenue
  ebitda_margin: (v: number) => v >= -1 && v <= 1, // -100% to 100%
  gross_margin: (v: number) => v >= 0 && v <= 1, // 0% to 100%
  net_margin: (v: number) => v >= -2 && v <= 1, // -200% to 100%
  
  // Leverage metrics
  total_debt_ebitda: (v: number) => v >= 0 && v <= 20, // 0x to 20x
  net_debt_ebitda: (v: number) => v >= -5 && v <= 20, // -5x to 20x (negative = net cash)
  interest_coverage: (v: number) => v >= 0 && v <= 100, // 0x to 100x
  
  // Growth metrics
  revenue_growth_yoy: (v: number) => v >= -1 && v <= 10, // -100% to 1000%
  arr_growth: (v: number) => v >= -1 && v <= 10,
  
  // Valuation
  ev_ebitda: (v: number) => v >= 0 && v <= 100, // 0x to 100x
  ev_revenue: (v: number) => v >= 0 && v <= 50, // 0x to 50x
  
  // Transaction
  purchase_price: (v: number) => v > 0 && v < 1e12,
  enterprise_value: (v: number) => v > 0 && v < 1e12,
  equity_value: (v: number) => v > 0 && v < 1e12,
  
  // Percentages
  ownership_percentage: (v: number) => v >= 0 && v <= 1,
  escrow_percentage: (v: number) => v >= 0 && v <= 0.5, // Max 50% escrow
  
  // Dates
  closing_date: (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v),
  signing_date: (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v),
  
  // Banking
  routing_number: (v: string) => validateABARoutingNumber(v),
  account_number: (v: string) => /^\d{4,17}$/.test(v),
  
  // Tax IDs
  ein: (v: string) => /^\d{2}-\d{7}$/.test(v) || /^\d{9}$/.test(v),
  ssn: (v: string) => /^\d{3}-\d{2}-\d{4}$/.test(v) || /^\d{9}$/.test(v),
};

// ABA routing number checksum validation
function validateABARoutingNumber(routing: string): boolean {
  if (!routing || !/^\d{9}$/.test(routing)) return false;
  const digits = routing.split('').map(Number);
  const checksum = (3 * (digits[0] + digits[3] + digits[6]) + 
                   7 * (digits[1] + digits[4] + digits[7]) + 
                   (digits[2] + digits[5] + digits[8])) % 10;
  return checksum === 0;
}

// ═══════════════════════════════════════════════════════════════════════════════
// CHAIN-OF-THOUGHT EXTRACTION PROMPT
// ═══════════════════════════════════════════════════════════════════════════════

const EXTRACTION_SYSTEM_PROMPT = `You are an elite M&A financial analyst with 20+ years of experience at top PE firms.
Your extraction accuracy MUST be 100%. Every number matters - these drive real financial transactions.

═══════════════════════════════════════════════════════════════════════════════
CHAIN-OF-THOUGHT EXTRACTION PROCESS - FOLLOW EXACTLY
═══════════════════════════════════════════════════════════════════════════════

STEP 1: DOCUMENT SCAN
- Read the ENTIRE document first
- Identify document type and structure
- Note all tables, figures, and key sections

STEP 2: SYSTEMATIC EXTRACTION
For EACH metric:
a) Find the exact location in the document
b) Copy the EXACT text/number as shown
c) Note the context (table name, section header)
d) Convert to standard format (raw numbers, decimals for %)
e) Record page number if available

STEP 3: CROSS-VALIDATION
- If a metric appears multiple times, extract ALL instances
- Compare values - flag any discrepancies
- Prefer values from: (1) Closing statements (2) Audited financials (3) QoE (4) CIM

STEP 4: CONFIDENCE ASSESSMENT
For each metric, assess:
- Is the value clearly labeled? (+0.1)
- Is the time period explicit? (+0.1)
- Is the context unambiguous? (+0.1)
- Does it match other instances? (+0.1)
- Is the format standard? (+0.1)
Base confidence: 0.5, max: 1.0

═══════════════════════════════════════════════════════════════════════════════
CRITICAL RULES - VIOLATIONS CAUSE EXTRACTION FAILURE
═══════════════════════════════════════════════════════════════════════════════

1. NEVER GUESS - Only extract explicitly stated values
2. NEVER ROUND - Extract exact values as shown
3. NEVER INFER - Don't calculate derived metrics unless explicitly shown
4. ALWAYS INCLUDE EXCERPT - Quote the exact text where you found each value
5. ALWAYS CONVERT UNITS - "$5.2M" → 5200000, "8%" → 0.08
6. ALWAYS FLAG CONFLICTS - If values differ, report all with sources

═══════════════════════════════════════════════════════════════════════════════
EXTRACTION CATEGORIES
═══════════════════════════════════════════════════════════════════════════════

DEAL METADATA:
- deal_name, target_company, buyer_name, sponsor_name
- closing_date, signing_date (YYYY-MM-DD format)
- deal_structure, transaction_type, industry

FINANCIAL METRICS (extract ALL that appear):
- Revenue: revenue, gross_revenue, net_revenue, arr, mrr
- Profitability: ebitda, adjusted_ebitda, ebit, net_income, gross_profit
- Margins: gross_margin, ebitda_margin, net_margin
- Growth: revenue_growth_yoy, ebitda_growth_yoy, arr_growth
- Leverage: total_debt_ebitda, net_debt_ebitda, interest_coverage
- Working Capital: nwc, target_nwc, dso, dpo, dio

TRANSACTION METRICS:
- purchase_price, enterprise_value, equity_value
- ev_ebitda, ev_revenue, ev_arr
- escrow_amount, holdback_amount, earnout_potential

PARTIES:
- All parties with: name, role, entity_type

For EACH metric, provide:
{
  "metric_type": "string",
  "value": number,
  "period_type": "LTM|FY|CY|PROJECTED",
  "period_label": "string (e.g., 'FY 2024')",
  "confidence": 0.5-1.0,
  "excerpt": "exact text from document",
  "page_number": number or null,
  "notes": "any relevant context"
}`;

// ═══════════════════════════════════════════════════════════════════════════════
// CLASSIFICATION PROMPT WITH ENHANCED ACCURACY
// ═══════════════════════════════════════════════════════════════════════════════

const CLASSIFICATION_PROMPT = `Classify this document with 100% accuracy. Use these signals:

CLOSING STATEMENT / SETTLEMENT:
- "Settlement Statement", "Closing Statement", "Funds Flow"
- Wire amounts, payment breakdowns
- Escrow allocations

SPA / PURCHASE AGREEMENT:
- "STOCK PURCHASE AGREEMENT", "ASSET PURCHASE AGREEMENT"
- Legal definitions section
- Representations and warranties

QoE REPORT:
- "Quality of Earnings" in title
- Accounting firm letterhead (Deloitte, EY, KPMG, PwC)
- EBITDA adjustment tables

CIM / CONFIDENTIAL INFORMATION MEMORANDUM:
- "CONFIDENTIAL" watermarks
- Executive summary, investment highlights
- Company overview, financial projections

LOI / TERM SHEET:
- "Letter of Intent", "Term Sheet", "Indicative Terms"
- Non-binding language
- Key terms summary

CAP TABLE:
- "Capitalization Table", "Cap Table"
- Shareholder names with share counts
- Ownership percentages

WIRE INSTRUCTIONS:
- Bank name, routing number, account number
- "Wire Instructions", "Payment Instructions"
- ABA/SWIFT codes

KYC DOCUMENTS:
- W-9, W-8BEN forms
- Certificate of Formation
- Beneficial ownership declarations

Set confidence >= 0.95 for clear document types.`;

// ═══════════════════════════════════════════════════════════════════════════════
// TOOL DEFINITION FOR STRUCTURED EXTRACTION
// ═══════════════════════════════════════════════════════════════════════════════

const extractionTool = {
  type: "function",
  function: {
    name: "extract_deal_data_v2",
    description: "Ultra-high-accuracy extraction with chain-of-thought reasoning and validation",
    parameters: {
      type: "object",
      properties: {
        document_type: {
          type: "string",
          enum: [
            "closing_statement", "spa", "qoe_report", "audited_financials", 
            "management_financials", "cim", "loi", "teaser", "financial_model",
            "kyc_entity_docs", "kyc_id_verification", "kyc_beneficial_owner",
            "kyc_aml_check", "kyc_tax_forms", "kyc_bank_letter",
            "waterfall_schedule", "waterfall_calculation", "cap_table",
            "wire_instructions", "payment_schedule", "data_room_other"
          ]
        },
        classification_confidence: {
          type: "number",
          minimum: 0,
          maximum: 1
        },
        extraction_reasoning: {
          type: "string",
          description: "Step-by-step reasoning for extraction decisions"
        },
        deal_metadata: {
          type: "object",
          properties: {
            deal_name: { type: "string" },
            target_company: { type: "string" },
            buyer_name: { type: "string" },
            sponsor_name: { type: "string" },
            closing_date: { type: "string" },
            signing_date: { type: "string" },
            deal_structure: { type: "string" },
            transaction_type: { type: "string" },
            industry: { type: "string" },
            deal_description: { type: "string" }
          }
        },
        metrics: {
          type: "array",
          items: {
            type: "object",
            properties: {
              metric_type: { type: "string" },
              metric_subtype: { type: "string" },
              value: { type: "number" },
              value_low: { type: "number" },
              value_high: { type: "number" },
              currency: { type: "string", default: "USD" },
              period_type: { type: "string", enum: ["LTM", "TTM", "FY", "CY", "QTD", "YTD", "STUB", "PRO_FORMA", "PROJECTED"] },
              period_end_date: { type: "string" },
              period_label: { type: "string" },
              page_number: { type: "integer" },
              excerpt: { type: "string" },
              table_name: { type: "string" },
              confidence: { type: "number", minimum: 0, maximum: 1 },
              is_adjusted: { type: "boolean" },
              adjustment_type: { type: "string" },
              notes: { type: "string" },
              validation_status: { type: "string", enum: ["verified", "needs_review", "conflict"] }
            },
            required: ["metric_type", "value", "confidence", "excerpt"]
          }
        },
        parties: {
          type: "array",
          items: {
            type: "object",
            properties: {
              name: { type: "string" },
              role: { type: "string" },
              entity_type: { type: "string" },
              confidence: { type: "number" }
            },
            required: ["name", "role"]
          }
        },
        kyc_data: {
          type: "object",
          properties: {
            entity_name: { type: "string" },
            entity_type: { type: "string" },
            jurisdiction: { type: "string" },
            formation_date: { type: "string" },
            tax_id_type: { type: "string" },
            tax_id_last4: { type: "string" },
            beneficial_owners: { type: "array" },
            bank_info: { type: "object" }
          }
        },
        waterfall_data: {
          type: "object",
          properties: {
            total_proceeds: { type: "number" },
            distribution_date: { type: "string" },
            tiers: { type: "array" },
            cap_table: { type: "array" }
          }
        },
        recipients: {
          type: "array",
          items: {
            type: "object",
            properties: {
              name: { type: "string" },
              net_payment: { type: "number" },
              ownership_percentage: { type: "number" },
              payment_type: { type: "string" },
              wire_instructions: { type: "object" },
              confidence: { type: "number" }
            },
            required: ["name", "net_payment"]
          }
        },
        conflicts_detected: {
          type: "array",
          items: {
            type: "object",
            properties: {
              metric_type: { type: "string" },
              values: { type: "array" },
              sources: { type: "array" },
              recommended_value: { type: "number" },
              resolution_notes: { type: "string" }
            }
          }
        },
        extraction_completeness: {
          type: "object",
          properties: {
            deal_metadata_complete: { type: "boolean" },
            financials_complete: { type: "boolean" },
            parties_complete: { type: "boolean" },
            overall_confidence: { type: "number" },
            missing_fields: { type: "array", items: { type: "string" } },
            quality_score: { type: "number", minimum: 0, maximum: 100 }
          }
        }
      },
      required: ["document_type", "classification_confidence", "metrics", "extraction_completeness"]
    }
  }
};

// ═══════════════════════════════════════════════════════════════════════════════
// MULTI-MODEL ENSEMBLE EXTRACTION
// ═══════════════════════════════════════════════════════════════════════════════

async function extractWithModel(
  model: string,
  apiKey: string,
  baseUrl: string,
  documentText: string,
  documentName: string,
  providedType: string | null
): Promise<any> {
  const prompt = EXTRACTION_SYSTEM_PROMPT + '\n\n' + CLASSIFICATION_PROMPT;
  
  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: model,
      messages: [
        { role: 'system', content: prompt },
        { role: 'user', content: `Document: ${documentName}\nProvided Type: ${providedType || 'unknown'}\n\nContent:\n${documentText}` }
      ],
      tools: [extractionTool],
      tool_choice: { type: "function", function: { name: "extract_deal_data_v2" } },
      temperature: 0.0, // Zero temperature for maximum consistency
      max_tokens: 16000
    })
  });

  if (!response.ok) {
    throw new Error(`Model ${model} failed: ${response.status}`);
  }

  const data = await response.json();
  const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
  
  if (!toolCall) {
    throw new Error(`No extraction from ${model}`);
  }

  return {
    model,
    extraction: JSON.parse(toolCall.function.arguments)
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// ENSEMBLE CONSENSUS ALGORITHM
// ═══════════════════════════════════════════════════════════════════════════════

function findConsensus(extractions: any[]): any {
  if (extractions.length === 0) return null;
  if (extractions.length === 1) return extractions[0].extraction;

  const primary = extractions[0].extraction;
  const secondary = extractions[1]?.extraction;

  // Merge metrics with consensus
  const mergedMetrics: any[] = [];
  const metricMap = new Map<string, any[]>();

  // Collect all metrics by type
  for (const ext of extractions) {
    for (const metric of ext.extraction.metrics || []) {
      const key = `${metric.metric_type}_${metric.period_type || ''}_${metric.period_label || ''}`;
      if (!metricMap.has(key)) {
        metricMap.set(key, []);
      }
      metricMap.get(key)!.push({ ...metric, source: ext.model });
    }
  }

  // Find consensus for each metric
  for (const [key, values] of metricMap.entries()) {
    if (values.length === 1) {
      // Only one extraction - use it but mark for review if low confidence
      const metric = values[0];
      metric.validation_status = metric.confidence >= 0.9 ? 'verified' : 'needs_review';
      mergedMetrics.push(metric);
    } else {
      // Multiple extractions - find consensus
      const numericValues = values.map(v => v.value).filter(v => typeof v === 'number');
      
      if (numericValues.length >= 2) {
        // Check if values agree (within 0.1% tolerance)
        const tolerance = 0.001;
        const baseValue = numericValues[0];
        const allAgree = numericValues.every(v => 
          Math.abs(v - baseValue) / Math.max(Math.abs(baseValue), 1) <= tolerance
        );

        if (allAgree) {
          // Consensus reached - boost confidence
          const bestExtraction = values.reduce((a, b) => a.confidence > b.confidence ? a : b);
          bestExtraction.confidence = Math.min(1.0, bestExtraction.confidence + 0.1);
          bestExtraction.validation_status = 'verified';
          bestExtraction.consensus_sources = values.map(v => v.source);
          mergedMetrics.push(bestExtraction);
        } else {
          // Conflict detected - include all values with conflict status
          const primaryValue = values.find(v => v.source.includes('gpt') || v.source.includes('o1')) || values[0];
          primaryValue.validation_status = 'conflict';
          primaryValue.alternative_values = values.filter(v => v !== primaryValue).map(v => ({
            value: v.value,
            confidence: v.confidence,
            source: v.source
          }));
          mergedMetrics.push(primaryValue);
        }
      } else {
        // Non-numeric or single value
        mergedMetrics.push(values[0]);
      }
    }
  }

  // Use primary extraction as base, with merged metrics
  const result = { ...primary };
  result.metrics = mergedMetrics;
  
  // Boost overall confidence if multiple models agree
  if (extractions.length >= 2) {
    const avgConfidence = extractions.reduce((sum, e) => sum + (e.extraction.classification_confidence || 0), 0) / extractions.length;
    result.classification_confidence = Math.min(1.0, avgConfidence + 0.05);
  }

  return result;
}

// ═══════════════════════════════════════════════════════════════════════════════
// POST-EXTRACTION VALIDATION
// ═══════════════════════════════════════════════════════════════════════════════

function validateExtraction(extraction: any): { valid: boolean; issues: string[]; corrected: any } {
  const issues: string[] = [];
  const corrected = JSON.parse(JSON.stringify(extraction));
  let context: any = {};

  // Build context for cross-validation
  for (const metric of corrected.metrics || []) {
    if (metric.metric_type === 'revenue') {
      context.revenue = metric.value;
    }
  }

  // Validate each metric
  for (const metric of corrected.metrics || []) {
    const rule = VALIDATION_RULES[metric.metric_type as keyof typeof VALIDATION_RULES];
    if (rule) {
      try {
        const isValid = rule(metric.value, context);
        if (!isValid) {
          issues.push(`${metric.metric_type}: value ${metric.value} failed validation`);
          metric.validation_status = 'needs_review';
          metric.confidence = Math.max(0.5, metric.confidence - 0.2);
        }
      } catch (e) {
        // Validation rule error - skip
      }
    }
  }

  // Cross-validate related metrics
  const revenue = corrected.metrics?.find((m: any) => m.metric_type === 'revenue')?.value;
  const ebitda = corrected.metrics?.find((m: any) => m.metric_type === 'ebitda' || m.metric_type === 'adjusted_ebitda')?.value;
  
  if (revenue && ebitda) {
    const impliedMargin = ebitda / revenue;
    if (impliedMargin > 1 || impliedMargin < -1) {
      issues.push(`EBITDA margin ${(impliedMargin * 100).toFixed(1)}% is outside normal range`);
    }
  }

  // Validate dates
  if (corrected.deal_metadata?.closing_date && corrected.deal_metadata?.signing_date) {
    const closing = new Date(corrected.deal_metadata.closing_date);
    const signing = new Date(corrected.deal_metadata.signing_date);
    if (closing < signing) {
      issues.push('Closing date is before signing date');
    }
  }

  // Update completeness score based on validation
  if (corrected.extraction_completeness) {
    const validMetrics = corrected.metrics?.filter((m: any) => m.validation_status === 'verified').length || 0;
    const totalMetrics = corrected.metrics?.length || 1;
    corrected.extraction_completeness.quality_score = Math.round((validMetrics / totalMetrics) * 100);
  }

  return {
    valid: issues.length === 0,
    issues,
    corrected
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN HANDLER
// ═══════════════════════════════════════════════════════════════════════════════

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { documentText, documentName, documentType: providedType, useEnsemble = true } = await req.json();

    if (!documentText) {
      return new Response(
        JSON.stringify({ error: 'Document text is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const openaiApiKey = Deno.env.get('OPENAI_API_KEY');
    const openaiBaseUrl = Deno.env.get('OPENAI_BASE_URL') || 'https://api.openai.com/v1';

    if (!openaiApiKey) {
      throw new Error('OpenAI API key not configured');
    }

    console.log(`[V2 Extraction] Processing: ${documentName}, Ensemble: ${useEnsemble}`);

    // Truncate if needed
    const maxChars = 120000;
    const truncatedText = documentText.length > maxChars 
      ? documentText.substring(0, maxChars) + '\n\n[Document truncated...]'
      : documentText;

    const extractions: any[] = [];

    // Primary extraction with GPT-4.1 (best accuracy)
    try {
      const primary = await extractWithModel(
        'gpt-4.1',
        openaiApiKey,
        openaiBaseUrl,
        truncatedText,
        documentName || 'unknown',
        providedType
      );
      extractions.push(primary);
      console.log(`[V2] GPT-4.1 extraction complete, confidence: ${primary.extraction.classification_confidence}`);
    } catch (e) {
      console.error('[V2] GPT-4.1 failed:', e);
      
      // Fallback to GPT-4.1-mini
      try {
        const fallback = await extractWithModel(
          'gpt-4.1-mini',
          openaiApiKey,
          openaiBaseUrl,
          truncatedText,
          documentName || 'unknown',
          providedType
        );
        extractions.push(fallback);
      } catch (e2) {
        console.error('[V2] GPT-4.1-mini also failed:', e2);
      }
    }

    // Secondary extraction for ensemble (if enabled and primary succeeded)
    if (useEnsemble && extractions.length > 0) {
      try {
        const secondary = await extractWithModel(
          'gpt-4.1-mini',
          openaiApiKey,
          openaiBaseUrl,
          truncatedText,
          documentName || 'unknown',
          providedType
        );
        extractions.push(secondary);
        console.log(`[V2] GPT-4.1-mini extraction complete, confidence: ${secondary.extraction.classification_confidence}`);
      } catch (e) {
        console.log('[V2] Secondary extraction failed, using single model');
      }
    }

    if (extractions.length === 0) {
      throw new Error('All extraction attempts failed');
    }

    // Find consensus across models
    const consensusExtraction = findConsensus(extractions);

    // Validate and correct extraction
    const { valid, issues, corrected } = validateExtraction(consensusExtraction);

    if (issues.length > 0) {
      console.log(`[V2] Validation issues: ${issues.join(', ')}`);
    }

    // Build response
    const result = {
      success: true,
      documentName,
      documentType: corrected.document_type,
      classification_confidence: corrected.classification_confidence,
      
      // Routing
      routing: getDocumentRouting(corrected.document_type),
      
      // Extracted data
      dealMetadata: corrected.deal_metadata || {},
      kycData: corrected.kyc_data || null,
      waterfallData: corrected.waterfall_data || null,
      parties: corrected.parties || [],
      recipients: corrected.recipients || [],
      metrics: corrected.metrics || [],
      
      // Summary financials
      financials: {
        revenue: corrected.metrics?.find((m: any) => m.metric_type === 'revenue')?.value || null,
        ebitda: corrected.metrics?.find((m: any) => m.metric_type === 'ebitda' || m.metric_type === 'adjusted_ebitda')?.value || null,
        arr: corrected.metrics?.find((m: any) => m.metric_type === 'arr')?.value || null,
        gross_margin: corrected.metrics?.find((m: any) => m.metric_type === 'gross_margin')?.value || null,
        ebitda_margin: corrected.metrics?.find((m: any) => m.metric_type === 'ebitda_margin')?.value || null,
        purchase_price: corrected.metrics?.find((m: any) => m.metric_type === 'purchase_price')?.value || null,
        enterprise_value: corrected.metrics?.find((m: any) => m.metric_type === 'enterprise_value')?.value || null,
      },
      
      // Quality metrics
      extractionCompleteness: corrected.extraction_completeness || {},
      fieldsExtracted: corrected.metrics?.length || 0,
      validationPassed: valid,
      validationIssues: issues,
      
      // Ensemble metadata
      ensembleUsed: extractions.length > 1,
      modelsUsed: extractions.map(e => e.model),
      conflictsDetected: corrected.conflicts_detected || [],
      
      // Aliases for compatibility
      confidence: corrected.classification_confidence,
      document_type: corrected.document_type,
      extractedData: {
        documentType: corrected.document_type,
        confidence: corrected.classification_confidence,
        dealMetadata: corrected.deal_metadata,
        financials: {
          revenue: corrected.metrics?.find((m: any) => m.metric_type === 'revenue')?.value,
          ebitda: corrected.metrics?.find((m: any) => m.metric_type === 'ebitda' || m.metric_type === 'adjusted_ebitda')?.value,
        },
        parties: corrected.parties,
        metrics: corrected.metrics,
      }
    };

    console.log(`[V2] Complete: ${result.fieldsExtracted} metrics, confidence: ${result.classification_confidence}, validation: ${valid ? 'PASSED' : 'ISSUES'}`);

    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    console.error('[V2] Error:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message,
        documentType: 'data_room_other',
        classification_confidence: 0,
        metrics: [],
        fieldsExtracted: 0
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

// Helper function for routing
function getDocumentRouting(docType: string) {
  const DOCUMENT_ROUTING: Record<string, any> = {
    'closing_statement': { category: 'waterfall', subcategory: 'settlement', destination: '/waterfall', priority: 1 },
    'spa': { category: 'legal', subcategory: 'definitive_agreement', destination: '/deal-management', priority: 2 },
    'qoe_report': { category: 'financial', subcategory: 'due_diligence', destination: '/document-verification', priority: 3 },
    'cim': { category: 'deal_documents', subcategory: 'marketing', destination: '/deal-management', priority: 6 },
    'loi': { category: 'deal_documents', subcategory: 'preliminary', destination: '/deal-management', priority: 7 },
    'cap_table': { category: 'waterfall', subcategory: 'ownership', destination: '/waterfall', priority: 2 },
    'wire_instructions': { category: 'waterfall', subcategory: 'payment', destination: '/disbursements', priority: 1 },
    'data_room_other': { category: 'other', subcategory: 'misc', destination: '/document-verification', priority: 9 },
  };
  return DOCUMENT_ROUTING[docType] || DOCUMENT_ROUTING['data_room_other'];
}
