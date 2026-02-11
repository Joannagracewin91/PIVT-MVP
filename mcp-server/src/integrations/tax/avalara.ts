/**
 * Tax & Compliance Integration
 * Avalara for tax calculations, IRS TIN validation, withholding management
 */

import { gateway } from '../gateway.js';
import crypto from 'crypto';

// Types
interface TaxCalculation {
  transactionId: string;
  totalAmount: number;
  taxableAmount: number;
  taxAmount: number;
  effectiveRate: number;
  jurisdiction: string;
  breakdown: {
    taxType: string;
    rate: number;
    amount: number;
    jurisdiction: string;
  }[];
}

interface WithholdingCalculation {
  stakeholderId: string;
  grossAmount: number;
  withholdingAmount: number;
  netAmount: number;
  withholdingRate: number;
  withholdingType: 'federal' | 'state' | 'backup' | 'fatca';
  reason: string;
  form: 'W-9' | 'W-8BEN' | 'W-8BEN-E' | 'W-8IMY';
}

interface TINValidation {
  tin: string;
  tinType: 'SSN' | 'EIN' | 'ITIN';
  name: string;
  isValid: boolean;
  nameMatch: 'exact' | 'partial' | 'none';
  status: 'valid' | 'invalid' | 'not_found' | 'name_mismatch';
  lastValidated: string;
}

interface Form1099 {
  formType: '1099-B' | '1099-DIV' | '1099-MISC';
  taxYear: number;
  payerInfo: {
    name: string;
    tin: string;
    address: string;
  };
  recipientInfo: {
    name: string;
    tin: string;
    address: string;
  };
  amounts: Record<string, number>;
  status: 'draft' | 'filed' | 'corrected';
}

// Avalara Tax Client
export class AvalaraTaxClient {
  private companyCode: string;

  constructor() {
    this.companyCode = process.env.AVALARA_COMPANY_CODE || 'PIVT';
  }

  /**
   * Calculate tax on transaction
   */
  async calculateTax(params: {
    amount: number;
    transactionType: 'sale' | 'distribution' | 'fee';
    fromAddress: { line1: string; city: string; state: string; postalCode: string; country: string };
    toAddress: { line1: string; city: string; state: string; postalCode: string; country: string };
    customerCode?: string;
    exemptionCode?: string;
  }): Promise<TaxCalculation> {
    if (!process.env.AVALARA_API_KEY) {
      // Demo mode - most M&A distributions are not subject to sales tax
      return {
        transactionId: `txn_${crypto.randomUUID().slice(0, 12)}`,
        totalAmount: params.amount,
        taxableAmount: 0,
        taxAmount: 0,
        effectiveRate: 0,
        jurisdiction: `${params.toAddress.state}, ${params.toAddress.country}`,
        breakdown: []
      };
    }

    const response = await gateway.request<any>(
      'avalara',
      'POST',
      '/transactions/create',
      {
        body: {
          type: 'SalesInvoice',
          companyCode: this.companyCode,
          date: new Date().toISOString().split('T')[0],
          customerCode: params.customerCode || 'DEFAULT',
          exemptionNo: params.exemptionCode,
          addresses: {
            shipFrom: {
              line1: params.fromAddress.line1,
              city: params.fromAddress.city,
              region: params.fromAddress.state,
              postalCode: params.fromAddress.postalCode,
              country: params.fromAddress.country
            },
            shipTo: {
              line1: params.toAddress.line1,
              city: params.toAddress.city,
              region: params.toAddress.state,
              postalCode: params.toAddress.postalCode,
              country: params.toAddress.country
            }
          },
          lines: [{
            number: '1',
            amount: params.amount,
            taxCode: params.transactionType === 'distribution' ? 'NT' : 'P0000000'
          }]
        }
      }
    );

    return {
      transactionId: response.id,
      totalAmount: response.totalAmount,
      taxableAmount: response.totalTaxable,
      taxAmount: response.totalTax,
      effectiveRate: response.totalTax / response.totalAmount,
      jurisdiction: response.summary?.[0]?.jurisName || 'Unknown',
      breakdown: (response.summary || []).map((s: any) => ({
        taxType: s.taxName,
        rate: s.rate,
        amount: s.tax,
        jurisdiction: s.jurisName
      }))
    };
  }

  /**
   * Calculate withholding for M&A distribution
   */
  async calculateWithholding(params: {
    stakeholderId: string;
    grossAmount: number;
    taxForm: 'W-9' | 'W-8BEN' | 'W-8BEN-E' | 'W-8IMY';
    country: string;
    treatyCountry?: string;
    hasValidTIN: boolean;
    isUSPerson: boolean;
  }): Promise<WithholdingCalculation> {
    let withholdingRate = 0;
    let withholdingType: WithholdingCalculation['withholdingType'] = 'federal';
    let reason = 'No withholding required';

    if (!params.isUSPerson) {
      // Non-US person - FATCA/NRA withholding
      withholdingType = 'fatca';
      
      if (params.taxForm === 'W-8BEN' || params.taxForm === 'W-8BEN-E') {
        // Check treaty rate
        const treatyRates: Record<string, number> = {
          'UK': 0.15, 'CA': 0.15, 'DE': 0.15, 'FR': 0.15, 'JP': 0.10,
          'AU': 0.15, 'NL': 0.15, 'CH': 0.15, 'SG': 0.15, 'HK': 0.10
        };
        
        withholdingRate = treatyRates[params.treatyCountry || ''] || 0.30;
        reason = params.treatyCountry 
          ? `Treaty rate with ${params.treatyCountry}`
          : 'Standard NRA withholding rate (30%)';
      } else {
        withholdingRate = 0.30;
        reason = 'Standard NRA withholding rate (30%)';
      }
    } else if (!params.hasValidTIN) {
      // US person without valid TIN - backup withholding
      withholdingType = 'backup';
      withholdingRate = 0.24;
      reason = 'Backup withholding - missing or invalid TIN';
    }

    const withholdingAmount = Math.round(params.grossAmount * withholdingRate * 100) / 100;
    const netAmount = params.grossAmount - withholdingAmount;

    return {
      stakeholderId: params.stakeholderId,
      grossAmount: params.grossAmount,
      withholdingAmount,
      netAmount,
      withholdingRate,
      withholdingType,
      reason,
      form: params.taxForm
    };
  }

  /**
   * Validate TIN (SSN/EIN) against IRS database
   */
  async validateTIN(params: {
    tin: string;
    name: string;
    tinType: 'SSN' | 'EIN' | 'ITIN';
  }): Promise<TINValidation> {
    // Clean TIN
    const cleanTIN = params.tin.replace(/[^0-9]/g, '');

    // Basic format validation
    if (params.tinType === 'SSN' && cleanTIN.length !== 9) {
      return {
        tin: this.maskTIN(cleanTIN),
        tinType: params.tinType,
        name: params.name,
        isValid: false,
        nameMatch: 'none',
        status: 'invalid',
        lastValidated: new Date().toISOString()
      };
    }

    if (params.tinType === 'EIN' && cleanTIN.length !== 9) {
      return {
        tin: this.maskTIN(cleanTIN),
        tinType: params.tinType,
        name: params.name,
        isValid: false,
        nameMatch: 'none',
        status: 'invalid',
        lastValidated: new Date().toISOString()
      };
    }

    // In production, call IRS TIN Matching API
    // For demo, simulate validation
    const isValid = cleanTIN.length === 9 && !cleanTIN.startsWith('000');
    
    return {
      tin: this.maskTIN(cleanTIN),
      tinType: params.tinType,
      name: params.name,
      isValid,
      nameMatch: isValid ? 'exact' : 'none',
      status: isValid ? 'valid' : 'invalid',
      lastValidated: new Date().toISOString()
    };
  }

  /**
   * Generate 1099-B for stock sale
   */
  async generate1099B(params: {
    taxYear: number;
    payerName: string;
    payerTIN: string;
    payerAddress: string;
    recipientName: string;
    recipientTIN: string;
    recipientAddress: string;
    proceeds: number;
    costBasis?: number;
    dateAcquired?: string;
    dateSold: string;
    shortTermGain?: number;
    longTermGain?: number;
  }): Promise<Form1099> {
    const gain = params.proceeds - (params.costBasis || 0);
    
    return {
      formType: '1099-B',
      taxYear: params.taxYear,
      payerInfo: {
        name: params.payerName,
        tin: this.maskTIN(params.payerTIN),
        address: params.payerAddress
      },
      recipientInfo: {
        name: params.recipientName,
        tin: this.maskTIN(params.recipientTIN),
        address: params.recipientAddress
      },
      amounts: {
        '1d_proceeds': params.proceeds,
        '1e_cost_basis': params.costBasis || 0,
        '1f_accrued_market_discount': 0,
        '1g_wash_sale_loss': 0,
        '2_short_term_gain': params.shortTermGain || (gain > 0 ? gain : 0),
        '3_long_term_gain': params.longTermGain || 0,
        '4_federal_tax_withheld': 0
      },
      status: 'draft'
    };
  }

  /**
   * Calculate state tax obligations
   */
  async calculateStateTax(params: {
    amount: number;
    state: string;
    incomeType: 'capital_gain' | 'ordinary_income' | 'dividend';
    isResident: boolean;
  }): Promise<{
    state: string;
    taxableAmount: number;
    estimatedTax: number;
    rate: number;
    notes: string[];
  }> {
    // State capital gains tax rates (simplified)
    const stateRates: Record<string, number> = {
      'CA': 0.133, 'NY': 0.109, 'NJ': 0.1075, 'OR': 0.099, 'MN': 0.0985,
      'VT': 0.0875, 'HI': 0.11, 'ME': 0.0715, 'CT': 0.0699, 'MA': 0.05,
      'TX': 0, 'FL': 0, 'WA': 0, 'NV': 0, 'WY': 0, 'SD': 0, 'TN': 0, 'NH': 0
    };

    const rate = stateRates[params.state] || 0.05;
    const estimatedTax = Math.round(params.amount * rate * 100) / 100;

    const notes: string[] = [];
    if (rate === 0) {
      notes.push(`${params.state} has no state income tax on capital gains`);
    }
    if (!params.isResident) {
      notes.push('Non-resident withholding may apply');
    }

    return {
      state: params.state,
      taxableAmount: params.amount,
      estimatedTax,
      rate,
      notes
    };
  }

  private maskTIN(tin: string): string {
    if (tin.length < 4) return '***';
    return `***-**-${tin.slice(-4)}`;
  }
}

// Export singleton
export const avalara = new AvalaraTaxClient();

// Export MCP tool handlers
export const taxTools = {
  async calculateTransactionTax(params: {
    amount: number;
    transactionType: 'sale' | 'distribution' | 'fee';
    fromAddress: { line1: string; city: string; state: string; postalCode: string; country: string };
    toAddress: { line1: string; city: string; state: string; postalCode: string; country: string };
  }) {
    return avalara.calculateTax(params);
  },

  async calculateWithholding(params: {
    stakeholderId: string;
    grossAmount: number;
    taxForm: 'W-9' | 'W-8BEN' | 'W-8BEN-E' | 'W-8IMY';
    country: string;
    treatyCountry?: string;
    hasValidTIN: boolean;
    isUSPerson: boolean;
  }) {
    return avalara.calculateWithholding(params);
  },

  async validateTIN(params: {
    tin: string;
    name: string;
    tinType: 'SSN' | 'EIN' | 'ITIN';
  }) {
    return avalara.validateTIN(params);
  },

  async generate1099(params: {
    taxYear: number;
    payerName: string;
    payerTIN: string;
    payerAddress: string;
    recipientName: string;
    recipientTIN: string;
    recipientAddress: string;
    proceeds: number;
    costBasis?: number;
    dateSold: string;
  }) {
    return avalara.generate1099B(params);
  },

  async calculateStateTax(params: {
    amount: number;
    state: string;
    incomeType: 'capital_gain' | 'ordinary_income' | 'dividend';
    isResident: boolean;
  }) {
    return avalara.calculateStateTax(params);
  },

  async calculateAllWithholdings(params: {
    dealId: string;
    stakeholders: {
      stakeholderId: string;
      name: string;
      grossAmount: number;
      taxForm: 'W-9' | 'W-8BEN' | 'W-8BEN-E' | 'W-8IMY';
      country: string;
      treatyCountry?: string;
      tin?: string;
      state?: string;
    }[];
  }) {
    const results = await Promise.all(
      params.stakeholders.map(async (sh) => {
        const isUSPerson = sh.taxForm === 'W-9';
        const hasValidTIN = !!sh.tin && sh.tin.replace(/[^0-9]/g, '').length === 9;

        const federal = await avalara.calculateWithholding({
          stakeholderId: sh.stakeholderId,
          grossAmount: sh.grossAmount,
          taxForm: sh.taxForm,
          country: sh.country,
          treatyCountry: sh.treatyCountry,
          hasValidTIN,
          isUSPerson
        });

        let state = null;
        if (isUSPerson && sh.state) {
          state = await avalara.calculateStateTax({
            amount: sh.grossAmount,
            state: sh.state,
            incomeType: 'capital_gain',
            isResident: true
          });
        }

        return {
          stakeholderId: sh.stakeholderId,
          name: sh.name,
          grossAmount: sh.grossAmount,
          federalWithholding: federal.withholdingAmount,
          stateWithholding: state?.estimatedTax || 0,
          totalWithholding: federal.withholdingAmount + (state?.estimatedTax || 0),
          netAmount: sh.grossAmount - federal.withholdingAmount - (state?.estimatedTax || 0),
          details: { federal, state }
        };
      })
    );

    const totalGross = results.reduce((sum, r) => sum + r.grossAmount, 0);
    const totalWithholding = results.reduce((sum, r) => sum + r.totalWithholding, 0);
    const totalNet = results.reduce((sum, r) => sum + r.netAmount, 0);

    return {
      dealId: params.dealId,
      summary: {
        totalGross,
        totalWithholding,
        totalNet,
        stakeholderCount: results.length
      },
      stakeholders: results
    };
  }
};
