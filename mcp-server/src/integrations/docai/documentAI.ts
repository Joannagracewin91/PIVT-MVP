/**
 * Document AI Integration
 * OpenAI GPT-4 and Anthropic Claude for document extraction, analysis, and validation
 */

import { gateway } from '../gateway.js';
// Crypto available for future use

// Types
interface ExtractionResult {
  documentType: string;
  confidence: number;
  extractedFields: Record<string, {
    value: any;
    confidence: number;
    source: { page: number; boundingBox?: number[] };
  }>;
  tables?: {
    name: string;
    headers: string[];
    rows: any[][];
    confidence: number;
  }[];
  entities?: {
    type: string;
    value: string;
    confidence: number;
  }[];
  warnings?: string[];
}

interface CapTableExtractionResult {
  companyName: string;
  asOfDate: string;
  shareClasses: {
    name: string;
    authorizedShares: number;
    issuedShares: number;
    pricePerShare?: number;
    liquidationPreference?: string;
    participationRights?: string;
    conversionRatio?: number;
  }[];
  shareholders: {
    name: string;
    type: 'founder' | 'investor' | 'employee' | 'entity' | 'trust';
    holdings: {
      shareClass: string;
      shares: number;
      vestingSchedule?: string;
      grantDate?: string;
    }[];
    ownershipPercent: number;
    fullyDilutedPercent: number;
  }[];
  optionPool?: {
    authorizedShares: number;
    issuedShares: number;
    availableShares: number;
  };
  totalShares: number;
  fullyDilutedShares: number;
  confidence: number;
  warnings: string[];
}

interface SPAExtractionResult {
  dealName: string;
  purchasePrice: number;
  currency: string;
  closingDate: string;
  parties: {
    role: 'buyer' | 'seller' | 'target';
    name: string;
    type: 'individual' | 'entity';
  }[];
  representations: {
    party: string;
    category: string;
    summary: string;
  }[];
  conditions: {
    type: 'closing' | 'termination';
    description: string;
    responsible: string;
  }[];
  indemnification: {
    cap?: number;
    basket?: number;
    survivalPeriod?: string;
    escrow?: {
      amount: number;
      releaseTriggers: string[];
    };
  };
  adjustments?: {
    type: string;
    mechanism: string;
  }[];
  confidence: number;
  warnings: string[];
}

// Document AI Client
export class DocumentAIClient {
  private useAnthropic: boolean;

  constructor() {
    // Prefer Anthropic Claude for complex document analysis
    this.useAnthropic = !!process.env.ANTHROPIC_API_KEY;
  }

  /**
   * Extract data from any document using AI
   */
  async extractDocument(params: {
    content: string;
    contentType: 'text' | 'base64';
    documentType?: string;
    extractionSchema?: Record<string, any>;
  }): Promise<ExtractionResult> {
    const systemPrompt = `You are an expert document analyst specializing in M&A transactions. 
Extract structured data from the provided document with high accuracy.
Return JSON with extracted fields, confidence scores (0-1), and source locations.
Flag any ambiguities or potential issues as warnings.`;

    const userPrompt = `Analyze this ${params.documentType || 'document'} and extract all relevant data.
${params.extractionSchema ? `Expected fields: ${JSON.stringify(params.extractionSchema)}` : ''}

Document content:
${params.content}

Return a JSON object with:
- documentType: detected document type
- confidence: overall confidence score (0-1)
- extractedFields: object with field names as keys, each containing {value, confidence, source}
- tables: array of extracted tables if present
- entities: array of named entities found
- warnings: array of potential issues or ambiguities`;

    if (!process.env.OPENAI_API_KEY && !process.env.ANTHROPIC_API_KEY) {
      // Demo mode - return mock extraction
      return this.getMockExtraction(params.documentType);
    }

    let response: string;

    if (this.useAnthropic) {
      const result = await gateway.request<{ content: { text: string }[] }>(
        'anthropic',
        'POST',
        '/messages',
        {
          body: {
            model: 'claude-3-opus-20240229',
            max_tokens: 4096,
            system: systemPrompt,
            messages: [{ role: 'user', content: userPrompt }]
          }
        }
      );
      response = result.content[0].text;
    } else {
      const result = await gateway.request<{ choices: { message: { content: string } }[] }>(
        'openai',
        'POST',
        '/chat/completions',
        {
          body: {
            model: 'gpt-4-turbo-preview',
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt }
            ],
            response_format: { type: 'json_object' }
          }
        }
      );
      response = result.choices[0].message.content;
    }

    return JSON.parse(response);
  }

  /**
   * Extract cap table from document
   */
  async extractCapTable(params: {
    content: string;
    contentType: 'text' | 'base64';
    companyName?: string;
  }): Promise<CapTableExtractionResult> {
    const systemPrompt = `You are an expert cap table analyst. Extract complete capitalization table data from the provided document.
Be precise with share counts, ownership percentages, and share class terms.
Calculate fully-diluted ownership including all options and convertibles.`;

    const userPrompt = `Extract the complete cap table from this document${params.companyName ? ` for ${params.companyName}` : ''}.

Document content:
${params.content}

Return a JSON object with:
- companyName: company name
- asOfDate: date of the cap table
- shareClasses: array of share classes with terms (authorized, issued, price, liq pref, participation, conversion)
- shareholders: array with name, type, holdings by class, ownership %, fully diluted %
- optionPool: if present, authorized/issued/available
- totalShares: total issued shares
- fullyDilutedShares: total including all options/convertibles
- confidence: overall confidence (0-1)
- warnings: any issues found (missing data, calculation discrepancies, etc.)`;

    if (!process.env.OPENAI_API_KEY && !process.env.ANTHROPIC_API_KEY) {
      return this.getMockCapTableExtraction();
    }

    let response: string;

    if (this.useAnthropic) {
      const result = await gateway.request<{ content: { text: string }[] }>(
        'anthropic',
        'POST',
        '/messages',
        {
          body: {
            model: 'claude-3-opus-20240229',
            max_tokens: 8192,
            system: systemPrompt,
            messages: [{ role: 'user', content: userPrompt }]
          }
        }
      );
      response = result.content[0].text;
    } else {
      const result = await gateway.request<{ choices: { message: { content: string } }[] }>(
        'openai',
        'POST',
        '/chat/completions',
        {
          body: {
            model: 'gpt-4-turbo-preview',
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt }
            ],
            response_format: { type: 'json_object' }
          }
        }
      );
      response = result.choices[0].message.content;
    }

    return JSON.parse(response);
  }

  /**
   * Extract SPA terms
   */
  async extractSPATerms(params: {
    content: string;
    contentType: 'text' | 'base64';
  }): Promise<SPAExtractionResult> {
    const systemPrompt = `You are an expert M&A attorney analyzing Stock Purchase Agreements.
Extract all key deal terms, conditions, representations, and indemnification provisions.
Be precise with dollar amounts, dates, and legal obligations.`;

    const userPrompt = `Extract all key terms from this Stock Purchase Agreement.

Document content:
${params.content}

Return a JSON object with:
- dealName: name/title of the transaction
- purchasePrice: total purchase price
- currency: currency code
- closingDate: expected/actual closing date
- parties: array of {role, name, type}
- representations: key reps and warranties
- conditions: closing and termination conditions
- indemnification: cap, basket, survival, escrow details
- adjustments: any purchase price adjustment mechanisms
- confidence: overall confidence (0-1)
- warnings: any ambiguities or missing standard terms`;

    if (!process.env.OPENAI_API_KEY && !process.env.ANTHROPIC_API_KEY) {
      return this.getMockSPAExtraction();
    }

    let response: string;

    if (this.useAnthropic) {
      const result = await gateway.request<{ content: { text: string }[] }>(
        'anthropic',
        'POST',
        '/messages',
        {
          body: {
            model: 'claude-3-opus-20240229',
            max_tokens: 8192,
            system: systemPrompt,
            messages: [{ role: 'user', content: userPrompt }]
          }
        }
      );
      response = result.content[0].text;
    } else {
      const result = await gateway.request<{ choices: { message: { content: string } }[] }>(
        'openai',
        'POST',
        '/chat/completions',
        {
          body: {
            model: 'gpt-4-turbo-preview',
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt }
            ],
            response_format: { type: 'json_object' }
          }
        }
      );
      response = result.choices[0].message.content;
    }

    return JSON.parse(response);
  }

  /**
   * Validate document against schema or another document
   */
  async validateDocument(params: {
    document: string;
    validationTarget: 'schema' | 'comparison';
    schema?: Record<string, any>;
    comparisonDocument?: string;
  }): Promise<{
    isValid: boolean;
    score: number;
    issues: {
      severity: 'error' | 'warning' | 'info';
      field: string;
      message: string;
      expected?: any;
      actual?: any;
    }[];
    suggestions: string[];
  }> {
    const systemPrompt = `You are a document validation expert. 
${params.validationTarget === 'schema' 
  ? 'Validate the document against the provided schema requirements.'
  : 'Compare the two documents and identify any discrepancies.'}
Be thorough and flag all issues with appropriate severity levels.`;

    const userPrompt = params.validationTarget === 'schema'
      ? `Validate this document against the schema:

Schema: ${JSON.stringify(params.schema)}

Document:
${params.document}

Return JSON with: isValid, score (0-100), issues array, suggestions array`
      : `Compare these two documents and identify discrepancies:

Document 1:
${params.document}

Document 2:
${params.comparisonDocument}

Return JSON with: isValid, score (0-100), issues array, suggestions array`;

    if (!process.env.OPENAI_API_KEY && !process.env.ANTHROPIC_API_KEY) {
      return {
        isValid: true,
        score: 95,
        issues: [
          { severity: 'warning', field: 'shareholderCount', message: 'Count differs by 1 from cap table', expected: 25, actual: 24 }
        ],
        suggestions: ['Verify shareholder count matches latest cap table']
      };
    }

    let response: string;

    if (this.useAnthropic) {
      const result = await gateway.request<{ content: { text: string }[] }>(
        'anthropic',
        'POST',
        '/messages',
        {
          body: {
            model: 'claude-3-opus-20240229',
            max_tokens: 4096,
            system: systemPrompt,
            messages: [{ role: 'user', content: userPrompt }]
          }
        }
      );
      response = result.content[0].text;
    } else {
      const result = await gateway.request<{ choices: { message: { content: string } }[] }>(
        'openai',
        'POST',
        '/chat/completions',
        {
          body: {
            model: 'gpt-4-turbo-preview',
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt }
            ],
            response_format: { type: 'json_object' }
          }
        }
      );
      response = result.choices[0].message.content;
    }

    return JSON.parse(response);
  }

  /**
   * Generate plain language explanation
   */
  async explainDocument(params: {
    content: string;
    audience: 'legal' | 'finance' | 'executive' | 'stakeholder';
    focusAreas?: string[];
  }): Promise<{
    summary: string;
    keyPoints: string[];
    implications: string[];
    nextSteps?: string[];
  }> {
    const audienceContext = {
      legal: 'a legal professional familiar with M&A transactions',
      finance: 'a finance professional focused on deal economics',
      executive: 'a C-level executive making strategic decisions',
      stakeholder: 'a shareholder receiving proceeds from a transaction'
    };

    const systemPrompt = `You are explaining M&A documents to ${audienceContext[params.audience]}.
Provide clear, accurate explanations appropriate for this audience.
Focus on what matters most to them.`;

    const userPrompt = `Explain this document in plain language:

${params.content}

${params.focusAreas ? `Focus particularly on: ${params.focusAreas.join(', ')}` : ''}

Return JSON with:
- summary: 2-3 sentence overview
- keyPoints: array of important points
- implications: what this means for the reader
- nextSteps: recommended actions if applicable`;

    if (!process.env.OPENAI_API_KEY && !process.env.ANTHROPIC_API_KEY) {
      return {
        summary: 'This document outlines the terms of the acquisition of TechCorp Inc. for $120 million.',
        keyPoints: [
          'Total purchase price is $120 million in cash',
          'Closing is expected on January 31, 2025',
          'Shareholders will receive proceeds based on their ownership percentage',
          'An escrow of $5 million will be held for 18 months'
        ],
        implications: [
          'Common shareholders will receive approximately $11.60 per share',
          'Preferred shareholders receive their liquidation preference first',
          '5% of proceeds held in escrow for potential claims'
        ],
        nextSteps: [
          'Submit tax forms (W-9 or W-8) by January 15',
          'Verify wire instructions for payment',
          'Review and sign closing documents when distributed'
        ]
      };
    }

    let response: string;

    if (this.useAnthropic) {
      const result = await gateway.request<{ content: { text: string }[] }>(
        'anthropic',
        'POST',
        '/messages',
        {
          body: {
            model: 'claude-3-opus-20240229',
            max_tokens: 4096,
            system: systemPrompt,
            messages: [{ role: 'user', content: userPrompt }]
          }
        }
      );
      response = result.content[0].text;
    } else {
      const result = await gateway.request<{ choices: { message: { content: string } }[] }>(
        'openai',
        'POST',
        '/chat/completions',
        {
          body: {
            model: 'gpt-4-turbo-preview',
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt }
            ],
            response_format: { type: 'json_object' }
          }
        }
      );
      response = result.choices[0].message.content;
    }

    return JSON.parse(response);
  }

  // Mock data generators for demo mode
  private getMockExtraction(documentType?: string): ExtractionResult {
    return {
      documentType: documentType || 'cap_table',
      confidence: 0.95,
      extractedFields: {
        companyName: { value: 'TechCorp Inc.', confidence: 0.99, source: { page: 1 } },
        totalShares: { value: 10000000, confidence: 0.98, source: { page: 1 } },
        asOfDate: { value: '2024-12-31', confidence: 0.97, source: { page: 1 } }
      },
      tables: [{
        name: 'Shareholders',
        headers: ['Name', 'Shares', 'Ownership %'],
        rows: [
          ['Sarah Chen', 2500000, '25.00%'],
          ['Michael Rodriguez', 2000000, '20.00%']
        ],
        confidence: 0.96
      }],
      entities: [
        { type: 'PERSON', value: 'Sarah Chen', confidence: 0.99 },
        { type: 'PERSON', value: 'Michael Rodriguez', confidence: 0.99 },
        { type: 'ORG', value: 'TechCorp Inc.', confidence: 0.99 }
      ],
      warnings: []
    };
  }

  private getMockCapTableExtraction(): CapTableExtractionResult {
    return {
      companyName: 'TechCorp Inc.',
      asOfDate: '2024-12-31',
      shareClasses: [
        { name: 'Common Stock', authorizedShares: 15000000, issuedShares: 4500000, pricePerShare: 12.00 },
        { name: 'Series A Preferred', authorizedShares: 3000000, issuedShares: 2200000, pricePerShare: 8.00, liquidationPreference: '1x', participationRights: 'Participating with 3x cap' },
        { name: 'Series B Preferred', authorizedShares: 2000000, issuedShares: 1800000, pricePerShare: 15.00, liquidationPreference: '1x', participationRights: 'Non-participating' }
      ],
      shareholders: [
        { name: 'Sarah Chen', type: 'founder', holdings: [{ shareClass: 'Common Stock', shares: 2500000 }], ownershipPercent: 25.0, fullyDilutedPercent: 22.7 },
        { name: 'Michael Rodriguez', type: 'founder', holdings: [{ shareClass: 'Common Stock', shares: 2000000 }], ownershipPercent: 20.0, fullyDilutedPercent: 18.2 },
        { name: 'Sequoia Capital Fund XV', type: 'investor', holdings: [{ shareClass: 'Series B Preferred', shares: 1200000 }], ownershipPercent: 12.0, fullyDilutedPercent: 10.9 },
        { name: 'Andreessen Horowitz', type: 'investor', holdings: [{ shareClass: 'Series A Preferred', shares: 1000000 }], ownershipPercent: 10.0, fullyDilutedPercent: 9.1 }
      ],
      optionPool: { authorizedShares: 1500000, issuedShares: 1200000, availableShares: 300000 },
      totalShares: 9000000,
      fullyDilutedShares: 11000000,
      confidence: 0.96,
      warnings: ['Option pool utilization at 80% - may need expansion']
    };
  }

  private getMockSPAExtraction(): SPAExtractionResult {
    return {
      dealName: 'TechCorp Acquisition',
      purchasePrice: 120000000,
      currency: 'USD',
      closingDate: '2025-01-31',
      parties: [
        { role: 'buyer', name: 'Apex Capital Partners', type: 'entity' },
        { role: 'seller', name: 'TechCorp Shareholders', type: 'entity' },
        { role: 'target', name: 'TechCorp Inc.', type: 'entity' }
      ],
      representations: [
        { party: 'Seller', category: 'Organization', summary: 'Company is duly organized and in good standing' },
        { party: 'Seller', category: 'Capitalization', summary: 'Cap table is accurate and complete' },
        { party: 'Seller', category: 'Financial Statements', summary: 'Financials prepared in accordance with GAAP' },
        { party: 'Buyer', category: 'Financing', summary: 'Buyer has sufficient funds to close' }
      ],
      conditions: [
        { type: 'closing', description: 'HSR waiting period expired or terminated', responsible: 'Both' },
        { type: 'closing', description: 'No material adverse change', responsible: 'Seller' },
        { type: 'closing', description: 'Key employee retention agreements signed', responsible: 'Seller' },
        { type: 'termination', description: 'Failure to close by Outside Date', responsible: 'Both' }
      ],
      indemnification: {
        cap: 12000000,
        basket: 500000,
        survivalPeriod: '18 months',
        escrow: {
          amount: 5000000,
          releaseTriggers: ['12 months post-closing', '18 months for fundamental reps']
        }
      },
      adjustments: [
        { type: 'Working Capital', mechanism: 'Dollar-for-dollar adjustment to target of $5M' }
      ],
      confidence: 0.94,
      warnings: ['Indemnification cap at 10% of purchase price - standard range']
    };
  }
}

// Export singleton
export const documentAI = new DocumentAIClient();

// Export MCP tool handlers
export const documentAITools = {
  async extractDocument(params: {
    content: string;
    contentType: 'text' | 'base64';
    documentType?: string;
  }) {
    return documentAI.extractDocument(params);
  },

  async extractCapTable(params: {
    content: string;
    contentType: 'text' | 'base64';
    companyName?: string;
  }) {
    return documentAI.extractCapTable(params);
  },

  async extractSPATerms(params: {
    content: string;
    contentType: 'text' | 'base64';
  }) {
    return documentAI.extractSPATerms(params);
  },

  async validateDocument(params: {
    document: string;
    validationTarget: 'schema' | 'comparison';
    schema?: Record<string, any>;
    comparisonDocument?: string;
  }) {
    return documentAI.validateDocument(params);
  },

  async explainDocument(params: {
    content: string;
    audience: 'legal' | 'finance' | 'executive' | 'stakeholder';
    focusAreas?: string[];
  }) {
    return documentAI.explainDocument(params);
  }
};
