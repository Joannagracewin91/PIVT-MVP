/**
 * Data Provider Integrations
 * Carta for cap table data, PitchBook for deal comps, Clearbit for entity enrichment
 */

import { gateway } from '../gateway.js';
import crypto from 'crypto';

// Types
interface CartaCompany {
  id: string;
  name: string;
  legalName: string;
  incorporationState: string;
  incorporationDate: string;
  totalAuthorizedShares: number;
  totalIssuedShares: number;
  fullyDilutedShares: number;
  shareClasses: {
    id: string;
    name: string;
    authorizedShares: number;
    issuedShares: number;
    pricePerShare: number;
    liquidationPreference?: number;
    participationCap?: number;
    conversionRatio: number;
    votingRights: number;
  }[];
  stakeholders: {
    id: string;
    name: string;
    email: string;
    type: 'individual' | 'entity';
    relationship: 'founder' | 'investor' | 'employee' | 'advisor' | 'other';
    holdings: {
      shareClassId: string;
      shares: number;
      grantDate?: string;
      vestingSchedule?: string;
      exercisePrice?: number;
    }[];
    ownershipPercent: number;
    fullyDilutedPercent: number;
  }[];
  optionPool: {
    authorizedShares: number;
    issuedShares: number;
    availableShares: number;
    reservedShares: number;
  };
  valuations: {
    date: string;
    pricePerShare: number;
    postMoneyValuation: number;
    type: '409A' | 'Financing' | 'Secondary';
  }[];
}

interface PitchBookDeal {
  id: string;
  dealType: 'M&A' | 'PE' | 'VC' | 'IPO';
  targetCompany: {
    name: string;
    sector: string;
    subSector: string;
    location: string;
    foundedYear: number;
    employeeCount: number;
  };
  acquirer?: {
    name: string;
    type: 'Strategic' | 'Financial';
  };
  dealValue: number;
  enterpriseValue?: number;
  revenueMultiple?: number;
  ebitdaMultiple?: number;
  announcedDate: string;
  closedDate?: string;
  status: 'announced' | 'pending' | 'closed' | 'terminated';
  paymentType: 'cash' | 'stock' | 'mixed';
}

interface ClearbitCompany {
  id: string;
  name: string;
  legalName: string;
  domain: string;
  description: string;
  foundedYear: number;
  location: {
    city: string;
    state: string;
    country: string;
  };
  metrics: {
    employees: number;
    employeesRange: string;
    annualRevenue?: number;
    estimatedAnnualRevenue?: string;
    raised?: number;
  };
  category: {
    sector: string;
    industryGroup: string;
    industry: string;
    subIndustry: string;
  };
  identifiers: {
    usEIN?: string;
    lei?: string;
  };
  linkedin?: string;
  twitter?: string;
  crunchbase?: string;
}

// Carta Client
export class CartaClient {
  /**
   * Get company cap table from Carta
   */
  async getCompanyCapTable(companyId: string): Promise<CartaCompany> {
    if (!process.env.CARTA_API_KEY) {
      // Demo data
      return {
        id: companyId,
        name: 'TechCorp',
        legalName: 'TechCorp Inc.',
        incorporationState: 'Delaware',
        incorporationDate: '2018-03-15',
        totalAuthorizedShares: 20000000,
        totalIssuedShares: 9000000,
        fullyDilutedShares: 11000000,
        shareClasses: [
          { id: 'sc_common', name: 'Common Stock', authorizedShares: 15000000, issuedShares: 4500000, pricePerShare: 12.00, conversionRatio: 1, votingRights: 1 },
          { id: 'sc_series_a', name: 'Series A Preferred', authorizedShares: 3000000, issuedShares: 2200000, pricePerShare: 8.00, liquidationPreference: 1, participationCap: 3, conversionRatio: 1, votingRights: 1 },
          { id: 'sc_series_b', name: 'Series B Preferred', authorizedShares: 2000000, issuedShares: 1800000, pricePerShare: 15.00, liquidationPreference: 1, conversionRatio: 1, votingRights: 1 }
        ],
        stakeholders: [
          { id: 'sh_001', name: 'Sarah Chen', email: 'sarah@techcorp.com', type: 'individual', relationship: 'founder', holdings: [{ shareClassId: 'sc_common', shares: 2500000 }], ownershipPercent: 25.0, fullyDilutedPercent: 22.7 },
          { id: 'sh_002', name: 'Michael Rodriguez', email: 'michael@techcorp.com', type: 'individual', relationship: 'founder', holdings: [{ shareClassId: 'sc_common', shares: 2000000 }], ownershipPercent: 20.0, fullyDilutedPercent: 18.2 },
          { id: 'sh_003', name: 'Sequoia Capital Fund XV', email: 'investments@sequoiacap.com', type: 'entity', relationship: 'investor', holdings: [{ shareClassId: 'sc_series_b', shares: 1200000 }], ownershipPercent: 12.0, fullyDilutedPercent: 10.9 },
          { id: 'sh_004', name: 'Andreessen Horowitz', email: 'legal@a16z.com', type: 'entity', relationship: 'investor', holdings: [{ shareClassId: 'sc_series_a', shares: 1000000 }], ownershipPercent: 10.0, fullyDilutedPercent: 9.1 }
        ],
        optionPool: { authorizedShares: 1500000, issuedShares: 1200000, availableShares: 300000, reservedShares: 500000 },
        valuations: [
          { date: '2024-09-01', pricePerShare: 12.00, postMoneyValuation: 120000000, type: '409A' },
          { date: '2023-06-15', pricePerShare: 15.00, postMoneyValuation: 150000000, type: 'Financing' }
        ]
      };
    }

    return gateway.request<CartaCompany>(
      'carta',
      'GET',
      `/companies/${companyId}/cap-table`,
      { cacheKey: `carta:company:${companyId}` }
    );
  }

  /**
   * Get stakeholder details from Carta
   */
  async getStakeholder(companyId: string, stakeholderId: string): Promise<CartaCompany['stakeholders'][0] & {
    taxInfo?: { form: string; tin: string; address: string };
    bankInfo?: { bankName: string; accountLast4: string };
  }> {
    if (!process.env.CARTA_API_KEY) {
      return {
        id: stakeholderId,
        name: 'Sarah Chen',
        email: 'sarah@techcorp.com',
        type: 'individual',
        relationship: 'founder',
        holdings: [{ shareClassId: 'sc_common', shares: 2500000 }],
        ownershipPercent: 25.0,
        fullyDilutedPercent: 22.7,
        taxInfo: { form: 'W-9', tin: '***-**-1234', address: '123 Main St, San Francisco, CA 94102' },
        bankInfo: { bankName: 'JPMorgan Chase', accountLast4: '4521' }
      };
    }

    return gateway.request(
      'carta',
      'GET',
      `/companies/${companyId}/stakeholders/${stakeholderId}`,
      { cacheKey: `carta:stakeholder:${stakeholderId}` }
    );
  }

  /**
   * Export cap table to PIVT format
   */
  async exportCapTableToPIVT(companyId: string): Promise<{
    company: { name: string; incorporationState: string };
    shareClasses: any[];
    stakeholders: any[];
    optionPool: any;
    asOfDate: string;
  }> {
    const capTable = await this.getCompanyCapTable(companyId);

    return {
      company: {
        name: capTable.legalName,
        incorporationState: capTable.incorporationState
      },
      shareClasses: capTable.shareClasses.map(sc => ({
        name: sc.name,
        authorizedShares: sc.authorizedShares,
        issuedShares: sc.issuedShares,
        pricePerShare: sc.pricePerShare,
        liquidationPreference: sc.liquidationPreference ? `${sc.liquidationPreference}x` : null,
        participationCap: sc.participationCap ? `${sc.participationCap}x` : null,
        isParticipating: !!sc.participationCap
      })),
      stakeholders: capTable.stakeholders.map(sh => ({
        id: sh.id,
        name: sh.name,
        email: sh.email,
        type: sh.type,
        relationship: sh.relationship,
        holdings: sh.holdings.map(h => ({
          shareClass: capTable.shareClasses.find(sc => sc.id === h.shareClassId)?.name,
          shares: h.shares,
          vestingSchedule: h.vestingSchedule,
          exercisePrice: h.exercisePrice
        })),
        totalShares: sh.holdings.reduce((sum, h) => sum + h.shares, 0),
        ownershipPercent: sh.ownershipPercent,
        fullyDilutedPercent: sh.fullyDilutedPercent
      })),
      optionPool: capTable.optionPool,
      asOfDate: new Date().toISOString().split('T')[0]
    };
  }
}

// PitchBook Client
export class PitchBookClient {
  /**
   * Search for comparable deals
   */
  async searchComparableDeals(params: {
    sector: string;
    subSector?: string;
    dealType?: 'M&A' | 'PE' | 'VC';
    minDealValue?: number;
    maxDealValue?: number;
    dateFrom?: string;
    dateTo?: string;
    limit?: number;
  }): Promise<{ deals: PitchBookDeal[]; totalCount: number }> {
    if (!process.env.PITCHBOOK_API_KEY) {
      // Demo data
      return {
        deals: [
          {
            id: 'deal_001',
            dealType: 'M&A',
            targetCompany: { name: 'SimilarTech Inc', sector: 'Technology', subSector: 'Enterprise Software', location: 'San Francisco, CA', foundedYear: 2016, employeeCount: 150 },
            acquirer: { name: 'Acme Corp', type: 'Strategic' },
            dealValue: 180000000,
            enterpriseValue: 175000000,
            revenueMultiple: 8.5,
            ebitdaMultiple: 25,
            announcedDate: '2024-06-15',
            closedDate: '2024-08-30',
            status: 'closed',
            paymentType: 'cash'
          },
          {
            id: 'deal_002',
            dealType: 'M&A',
            targetCompany: { name: 'DataFlow Systems', sector: 'Technology', subSector: 'Enterprise Software', location: 'Austin, TX', foundedYear: 2017, employeeCount: 120 },
            acquirer: { name: 'Vista Equity Partners', type: 'Financial' },
            dealValue: 145000000,
            enterpriseValue: 140000000,
            revenueMultiple: 7.2,
            ebitdaMultiple: 22,
            announcedDate: '2024-04-20',
            closedDate: '2024-07-15',
            status: 'closed',
            paymentType: 'cash'
          },
          {
            id: 'deal_003',
            dealType: 'M&A',
            targetCompany: { name: 'CloudOps Pro', sector: 'Technology', subSector: 'Enterprise Software', location: 'Seattle, WA', foundedYear: 2015, employeeCount: 200 },
            acquirer: { name: 'ServiceNow', type: 'Strategic' },
            dealValue: 220000000,
            enterpriseValue: 210000000,
            revenueMultiple: 9.1,
            ebitdaMultiple: 28,
            announcedDate: '2024-02-10',
            closedDate: '2024-05-01',
            status: 'closed',
            paymentType: 'mixed'
          }
        ],
        totalCount: 3
      };
    }

    const queryParams = new URLSearchParams();
    queryParams.set('sector', params.sector);
    if (params.subSector) queryParams.set('subSector', params.subSector);
    if (params.dealType) queryParams.set('dealType', params.dealType);
    if (params.minDealValue) queryParams.set('minDealValue', String(params.minDealValue));
    if (params.maxDealValue) queryParams.set('maxDealValue', String(params.maxDealValue));
    if (params.dateFrom) queryParams.set('dateFrom', params.dateFrom);
    if (params.dateTo) queryParams.set('dateTo', params.dateTo);
    queryParams.set('limit', String(params.limit || 10));

    return gateway.request(
      'pitchbook',
      'GET',
      `/deals/search?${queryParams.toString()}`,
      { cacheKey: `pitchbook:deals:${queryParams.toString()}` }
    );
  }

  /**
   * Get valuation multiples for sector
   */
  async getSectorMultiples(params: {
    sector: string;
    subSector?: string;
    dealType?: 'M&A' | 'PE';
  }): Promise<{
    sector: string;
    medianRevenueMultiple: number;
    medianEbitdaMultiple: number;
    percentiles: {
      p25: { revenue: number; ebitda: number };
      p50: { revenue: number; ebitda: number };
      p75: { revenue: number; ebitda: number };
    };
    dealCount: number;
    dateRange: { from: string; to: string };
  }> {
    if (!process.env.PITCHBOOK_API_KEY) {
      return {
        sector: params.sector,
        medianRevenueMultiple: 8.2,
        medianEbitdaMultiple: 24,
        percentiles: {
          p25: { revenue: 5.5, ebitda: 16 },
          p50: { revenue: 8.2, ebitda: 24 },
          p75: { revenue: 12.0, ebitda: 35 }
        },
        dealCount: 127,
        dateRange: { from: '2023-01-01', to: '2024-12-31' }
      };
    }

    return gateway.request(
      'pitchbook',
      'GET',
      `/analytics/multiples?sector=${params.sector}&subSector=${params.subSector || ''}&dealType=${params.dealType || 'M&A'}`,
      { cacheKey: `pitchbook:multiples:${params.sector}` }
    );
  }
}

// Clearbit Client
export class ClearbitClient {
  /**
   * Enrich company data
   */
  async enrichCompany(domain: string): Promise<ClearbitCompany> {
    if (!process.env.CLEARBIT_API_KEY) {
      return {
        id: `cb_${crypto.randomUUID().slice(0, 12)}`,
        name: 'TechCorp',
        legalName: 'TechCorp Inc.',
        domain,
        description: 'Enterprise software company specializing in workflow automation',
        foundedYear: 2018,
        location: { city: 'San Francisco', state: 'California', country: 'United States' },
        metrics: {
          employees: 150,
          employeesRange: '101-250',
          estimatedAnnualRevenue: '$10M-$50M',
          raised: 45000000
        },
        category: {
          sector: 'Technology',
          industryGroup: 'Software & Services',
          industry: 'Software',
          subIndustry: 'Application Software'
        },
        identifiers: { usEIN: '**-***1234' },
        linkedin: 'https://linkedin.com/company/techcorp',
        twitter: 'https://twitter.com/techcorp',
        crunchbase: 'https://crunchbase.com/organization/techcorp'
      };
    }

    return gateway.request<ClearbitCompany>(
      'clearbit',
      'GET',
      `/companies/find?domain=${domain}`,
      { cacheKey: `clearbit:company:${domain}` }
    );
  }

  /**
   * Enrich person data
   */
  async enrichPerson(email: string): Promise<{
    id: string;
    name: { givenName: string; familyName: string; fullName: string };
    email: string;
    employment?: { name: string; title: string; domain: string };
    location?: { city: string; state: string; country: string };
    linkedin?: string;
  }> {
    if (!process.env.CLEARBIT_API_KEY) {
      const nameParts = email.split('@')[0].split('.');
      return {
        id: `cb_person_${crypto.randomUUID().slice(0, 12)}`,
        name: {
          givenName: nameParts[0]?.charAt(0).toUpperCase() + nameParts[0]?.slice(1) || 'Unknown',
          familyName: nameParts[1]?.charAt(0).toUpperCase() + nameParts[1]?.slice(1) || 'User',
          fullName: nameParts.map(p => p.charAt(0).toUpperCase() + p.slice(1)).join(' ')
        },
        email,
        employment: { name: 'TechCorp Inc.', title: 'Founder & CEO', domain: email.split('@')[1] },
        location: { city: 'San Francisco', state: 'California', country: 'United States' },
        linkedin: `https://linkedin.com/in/${nameParts.join('')}`
      };
    }

    return gateway.request(
      'clearbit',
      'GET',
      `/people/find?email=${email}`,
      { cacheKey: `clearbit:person:${email}` }
    );
  }
}

// Export singletons
export const carta = new CartaClient();
export const pitchbook = new PitchBookClient();
export const clearbit = new ClearbitClient();

// Export MCP tool handlers
export const dataProviderTools = {
  // Carta
  async importCapTableFromCarta(params: { companyId: string }) {
    return carta.exportCapTableToPIVT(params.companyId);
  },

  async getCartaStakeholder(params: { companyId: string; stakeholderId: string }) {
    return carta.getStakeholder(params.companyId, params.stakeholderId);
  },

  // PitchBook
  async findComparableDeals(params: {
    sector: string;
    subSector?: string;
    dealType?: 'M&A' | 'PE' | 'VC';
    minDealValue?: number;
    maxDealValue?: number;
    limit?: number;
  }) {
    return pitchbook.searchComparableDeals(params);
  },

  async getSectorValuationMultiples(params: {
    sector: string;
    subSector?: string;
  }) {
    return pitchbook.getSectorMultiples(params);
  },

  // Clearbit
  async enrichCompanyData(params: { domain: string }) {
    return clearbit.enrichCompany(params.domain);
  },

  async enrichPersonData(params: { email: string }) {
    return clearbit.enrichPerson(params.email);
  },

  // Combined
  async enrichAllStakeholders(params: {
    stakeholders: { name: string; email: string; type: 'individual' | 'entity' }[];
  }) {
    const results = await Promise.all(
      params.stakeholders.map(async (sh) => {
        if (sh.type === 'individual') {
          const enriched = await clearbit.enrichPerson(sh.email);
          return {
            ...sh,
            enriched: {
              fullName: enriched.name.fullName,
              title: enriched.employment?.title,
              company: enriched.employment?.name,
              location: enriched.location,
              linkedin: enriched.linkedin
            }
          };
        } else {
          const domain = sh.email.split('@')[1];
          const enriched = await clearbit.enrichCompany(domain);
          return {
            ...sh,
            enriched: {
              legalName: enriched.legalName,
              description: enriched.description,
              employees: enriched.metrics.employees,
              sector: enriched.category.sector,
              location: enriched.location
            }
          };
        }
      })
    );

    return { stakeholders: results };
  }
};
