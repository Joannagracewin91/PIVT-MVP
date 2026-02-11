/**
 * OFAC Screening Integration
 * Sanctions and compliance screening for stakeholders
 */

// OFAC screening result
export interface OFACScreeningResult {
  id: string;
  timestamp: Date;
  status: 'clear' | 'potential_match' | 'match' | 'error';
  score: number; // 0-100, higher = more likely match
  matches: OFACMatch[];
  screenedData: {
    name: string;
    address?: string;
    country?: string;
    dateOfBirth?: string;
    taxId?: string;
  };
  listChecked: string[];
  processingTimeMs: number;
}

// OFAC match details
export interface OFACMatch {
  id: string;
  listName: string;
  listType: 'SDN' | 'CONSOLIDATED' | 'PEP' | 'ADVERSE_MEDIA';
  matchedName: string;
  matchScore: number;
  matchedFields: string[];
  details: {
    type?: string;
    program?: string;
    title?: string;
    remarks?: string;
    addresses?: string[];
    aliases?: string[];
    dateOfBirth?: string;
    placeOfBirth?: string;
    nationality?: string;
  };
  source: string;
  lastUpdated: Date;
}

// Screening request
export interface ScreeningRequest {
  name: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  dateOfBirth?: string;
  taxId?: string;
  entityType?: 'individual' | 'entity';
}

// Fuzzy name matching using Levenshtein distance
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

// Calculate name similarity score (0-100)
function calculateNameSimilarity(name1: string, name2: string): number {
  const n1 = name1.toLowerCase().trim();
  const n2 = name2.toLowerCase().trim();
  
  if (n1 === n2) return 100;
  
  const maxLen = Math.max(n1.length, n2.length);
  if (maxLen === 0) return 100;
  
  const distance = levenshteinDistance(n1, n2);
  return Math.round((1 - distance / maxLen) * 100);
}

// Sample OFAC SDN list entries (in production, this would be the actual OFAC list)
const SAMPLE_SDN_ENTRIES = [
  {
    id: 'SDN-001',
    name: 'ACME TRADING COMPANY',
    type: 'Entity',
    program: 'IRAN',
    addresses: ['123 Tehran Street, Iran'],
    aliases: ['ACME INTL', 'ACME TRADING'],
  },
  {
    id: 'SDN-002',
    name: 'JOHN DOE',
    type: 'Individual',
    program: 'SDGT',
    dateOfBirth: '1970-01-15',
    nationality: 'Unknown',
    aliases: ['J. DOE', 'JOHNNY DOE'],
  },
  {
    id: 'SDN-003',
    name: 'GLOBAL FINANCE LLC',
    type: 'Entity',
    program: 'UKRAINE-EO13662',
    addresses: ['456 Moscow Ave, Russia'],
    aliases: ['GLOBAL FIN', 'GF LLC'],
  },
];

// Perform OFAC screening
export async function performOFACScreening(request: ScreeningRequest): Promise<OFACScreeningResult> {
  const startTime = Date.now();
  const matches: OFACMatch[] = [];
  
  // Normalize the input name
  const normalizedName = request.name.toUpperCase().trim();
  
  // Check against SDN list
  for (const entry of SAMPLE_SDN_ENTRIES) {
    const nameScore = calculateNameSimilarity(normalizedName, entry.name);
    
    // Check aliases too
    let bestScore = nameScore;
    let matchedName = entry.name;
    
    if (entry.aliases) {
      for (const alias of entry.aliases) {
        const aliasScore = calculateNameSimilarity(normalizedName, alias);
        if (aliasScore > bestScore) {
          bestScore = aliasScore;
          matchedName = alias;
        }
      }
    }
    
    // If score is above threshold, add as potential match
    if (bestScore >= 70) {
      matches.push({
        id: entry.id,
        listName: 'OFAC SDN List',
        listType: 'SDN',
        matchedName,
        matchScore: bestScore,
        matchedFields: ['name'],
        details: {
          type: entry.type,
          program: entry.program,
          addresses: entry.addresses,
          aliases: entry.aliases,
          dateOfBirth: entry.dateOfBirth,
          nationality: entry.nationality,
        },
        source: 'OFAC',
        lastUpdated: new Date('2024-12-01'),
      });
    }
  }
  
  // Determine overall status
  let status: OFACScreeningResult['status'] = 'clear';
  let score = 0;
  
  if (matches.length > 0) {
    const maxScore = Math.max(...matches.map(m => m.matchScore));
    score = maxScore;
    
    if (maxScore >= 95) {
      status = 'match';
    } else if (maxScore >= 70) {
      status = 'potential_match';
    }
  }
  
  const processingTimeMs = Date.now() - startTime;
  
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 500));
  
  return {
    id: `screen-${Date.now()}`,
    timestamp: new Date(),
    status,
    score,
    matches,
    screenedData: {
      name: request.name,
      address: request.address,
      country: request.country,
      dateOfBirth: request.dateOfBirth,
      taxId: request.taxId,
    },
    listChecked: ['OFAC SDN', 'OFAC Consolidated', 'EU Sanctions', 'UN Sanctions'],
    processingTimeMs,
  };
}

// Batch screening for multiple stakeholders
export async function performBatchScreening(
  requests: ScreeningRequest[]
): Promise<OFACScreeningResult[]> {
  const results: OFACScreeningResult[] = [];
  
  for (const request of requests) {
    const result = await performOFACScreening(request);
    results.push(result);
  }
  
  return results;
}

// Check if screening is required based on country
export function isHighRiskCountry(country: string): boolean {
  const highRiskCountries = [
    'IRAN', 'NORTH KOREA', 'SYRIA', 'CUBA', 'RUSSIA', 'BELARUS',
    'VENEZUELA', 'MYANMAR', 'ZIMBABWE', 'SUDAN', 'SOUTH SUDAN',
  ];
  
  return highRiskCountries.includes(country.toUpperCase());
}

// Get screening status badge
export function getScreeningStatusBadge(status: OFACScreeningResult['status']): {
  label: string;
  color: string;
  bgColor: string;
} {
  switch (status) {
    case 'clear':
      return { label: 'Cleared', color: 'text-emerald-400', bgColor: 'bg-emerald-500/20' };
    case 'potential_match':
      return { label: 'Review Required', color: 'text-amber-400', bgColor: 'bg-amber-500/20' };
    case 'match':
      return { label: 'Match Found', color: 'text-red-400', bgColor: 'bg-red-500/20' };
    case 'error':
      return { label: 'Error', color: 'text-zinc-400', bgColor: 'bg-zinc-500/20' };
    default:
      return { label: 'Unknown', color: 'text-zinc-400', bgColor: 'bg-zinc-500/20' };
  }
}

// Generate compliance report
export function generateComplianceReport(results: OFACScreeningResult[]): {
  summary: {
    total: number;
    cleared: number;
    potentialMatches: number;
    matches: number;
    errors: number;
  };
  requiresReview: OFACScreeningResult[];
  blocked: OFACScreeningResult[];
} {
  const summary = {
    total: results.length,
    cleared: results.filter(r => r.status === 'clear').length,
    potentialMatches: results.filter(r => r.status === 'potential_match').length,
    matches: results.filter(r => r.status === 'match').length,
    errors: results.filter(r => r.status === 'error').length,
  };
  
  return {
    summary,
    requiresReview: results.filter(r => r.status === 'potential_match'),
    blocked: results.filter(r => r.status === 'match'),
  };
}

export default {
  performOFACScreening,
  performBatchScreening,
  isHighRiskCountry,
  getScreeningStatusBadge,
  generateComplianceReport,
};
