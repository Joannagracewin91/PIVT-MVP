/**
 * Smart Entity Resolution and Deduplication
 * Advanced matching algorithms for high-accuracy entity merging
 */

import { ExtractedEntity, ExtractedField } from './advancedExtractor';

// ============================================================================
// TYPES
// ============================================================================

export interface EntityMatch {
  entityA: ExtractedEntity;
  entityB: ExtractedEntity;
  overallScore: number;
  fieldScores: Record<string, number>;
  matchType: 'exact' | 'fuzzy' | 'partial' | 'potential';
  confidence: 'high' | 'medium' | 'low';
  matchReasons: string[];
  conflictingFields: string[];
}

export interface ResolvedEntity {
  id: string;
  canonicalEntity: ExtractedEntity;
  sourceEntities: ExtractedEntity[];
  mergeConfidence: number;
  fieldSources: Record<string, { source: string; confidence: number }>;
  conflicts: Array<{
    field: string;
    values: Array<{ value: unknown; source: string; confidence: number }>;
    resolution: 'highest_confidence' | 'most_recent' | 'manual_required';
  }>;
}

export interface EntityCluster {
  id: string;
  entities: ExtractedEntity[];
  centroid: ExtractedEntity;
  cohesion: number;
  type: ExtractedEntity['type'];
}

export interface ResolutionConfig {
  nameMatchThreshold: number;
  emailMatchThreshold: number;
  taxIdMatchThreshold: number;
  bankAccountMatchThreshold: number;
  overallMatchThreshold: number;
  enablePhoneticMatching: boolean;
  enableAliasDetection: boolean;
  fieldWeights: Record<string, number>;
}

// ============================================================================
// DEFAULT CONFIG
// ============================================================================

const DEFAULT_RESOLUTION_CONFIG: ResolutionConfig = {
  nameMatchThreshold: 0.85,
  emailMatchThreshold: 0.95,
  taxIdMatchThreshold: 1.0,
  bankAccountMatchThreshold: 1.0,
  overallMatchThreshold: 0.75,
  enablePhoneticMatching: true,
  enableAliasDetection: true,
  fieldWeights: {
    name: 0.25,
    email: 0.20,
    tax_id: 0.25,
    routing_number: 0.15,
    account_number: 0.15,
  },
};

// ============================================================================
// STRING SIMILARITY ALGORITHMS
// ============================================================================

/**
 * Levenshtein distance
 */
function levenshteinDistance(a: string, b: string): number {
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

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

/**
 * Jaro-Winkler similarity (better for names)
 */
function jaroWinklerSimilarity(s1: string, s2: string): number {
  if (s1 === s2) return 1;
  if (s1.length === 0 || s2.length === 0) return 0;

  const matchWindow = Math.floor(Math.max(s1.length, s2.length) / 2) - 1;
  const s1Matches = new Array(s1.length).fill(false);
  const s2Matches = new Array(s2.length).fill(false);

  let matches = 0;
  let transpositions = 0;

  // Find matches
  for (let i = 0; i < s1.length; i++) {
    const start = Math.max(0, i - matchWindow);
    const end = Math.min(i + matchWindow + 1, s2.length);

    for (let j = start; j < end; j++) {
      if (s2Matches[j] || s1[i] !== s2[j]) continue;
      s1Matches[i] = true;
      s2Matches[j] = true;
      matches++;
      break;
    }
  }

  if (matches === 0) return 0;

  // Count transpositions
  let k = 0;
  for (let i = 0; i < s1.length; i++) {
    if (!s1Matches[i]) continue;
    while (!s2Matches[k]) k++;
    if (s1[i] !== s2[k]) transpositions++;
    k++;
  }

  const jaro = (matches / s1.length + matches / s2.length + 
                (matches - transpositions / 2) / matches) / 3;

  // Winkler modification (boost for common prefix)
  let prefix = 0;
  for (let i = 0; i < Math.min(4, s1.length, s2.length); i++) {
    if (s1[i] === s2[i]) prefix++;
    else break;
  }

  return jaro + prefix * 0.1 * (1 - jaro);
}

/**
 * Soundex phonetic encoding
 */
function soundex(s: string): string {
  const a = s.toLowerCase().split('');
  const firstLetter = a.shift() || '';
  
  const codes: Record<string, string> = {
    a: '', e: '', i: '', o: '', u: '', y: '', h: '', w: '',
    b: '1', f: '1', p: '1', v: '1',
    c: '2', g: '2', j: '2', k: '2', q: '2', s: '2', x: '2', z: '2',
    d: '3', t: '3',
    l: '4',
    m: '5', n: '5',
    r: '6',
  };

  const encoded = a
    .map(char => codes[char] || '')
    .filter((code, i, arr) => code !== '' && code !== arr[i - 1])
    .join('');

  return (firstLetter + encoded + '000').slice(0, 4).toUpperCase();
}

/**
 * Double Metaphone (more accurate than Soundex)
 */
function metaphone(s: string): string {
  // Simplified metaphone implementation
  const vowels = 'aeiou';
  const result: string[] = [];
  const str = s.toLowerCase().replace(/[^a-z]/g, '');

  for (let i = 0; i < str.length && result.length < 4; i++) {
    const char = str[i];
    const prev = str[i - 1] || '';
    const next = str[i + 1] || '';

    if (vowels.includes(char)) {
      if (i === 0) result.push('A');
      continue;
    }

    switch (char) {
      case 'b':
        if (!(i === str.length - 1 && prev === 'm')) result.push('P');
        break;
      case 'c':
        if (next === 'h') result.push('X');
        else if ('eiy'.includes(next)) result.push('S');
        else result.push('K');
        break;
      case 'd':
        if (next === 'g' && 'eiy'.includes(str[i + 2] || '')) result.push('J');
        else result.push('T');
        break;
      case 'f': result.push('F'); break;
      case 'g':
        if ('eiy'.includes(next)) result.push('J');
        else result.push('K');
        break;
      case 'h':
        if (!vowels.includes(prev) && !vowels.includes(next)) continue;
        result.push('H');
        break;
      case 'j': result.push('J'); break;
      case 'k':
        if (prev !== 'c') result.push('K');
        break;
      case 'l': result.push('L'); break;
      case 'm': result.push('M'); break;
      case 'n': result.push('N'); break;
      case 'p':
        if (next === 'h') result.push('F');
        else result.push('P');
        break;
      case 'q': result.push('K'); break;
      case 'r': result.push('R'); break;
      case 's':
        if (next === 'h') result.push('X');
        else result.push('S');
        break;
      case 't':
        if (next === 'h') result.push('0');
        else result.push('T');
        break;
      case 'v': result.push('F'); break;
      case 'w':
        if (vowels.includes(next)) result.push('W');
        break;
      case 'x': result.push('KS'); break;
      case 'y':
        if (vowels.includes(next)) result.push('Y');
        break;
      case 'z': result.push('S'); break;
    }
  }

  return result.join('');
}

// ============================================================================
// NAME MATCHING
// ============================================================================

interface NameParts {
  first: string;
  middle: string;
  last: string;
  suffix: string;
  prefix: string;
  full: string;
}

function parseNameParts(name: string): NameParts {
  const normalized = name.trim().replace(/\s+/g, ' ');
  const parts = normalized.split(' ');
  
  const prefixes = ['mr', 'mrs', 'ms', 'dr', 'prof', 'sir', 'lady'];
  const suffixes = ['jr', 'sr', 'ii', 'iii', 'iv', 'phd', 'md', 'esq', 'cpa'];

  let prefix = '';
  let suffix = '';
  let first = '';
  let middle = '';
  let last = '';

  // Extract prefix
  if (parts.length > 0 && prefixes.includes(parts[0].toLowerCase().replace(/\./g, ''))) {
    prefix = parts.shift() || '';
  }

  // Extract suffix
  if (parts.length > 0 && suffixes.includes(parts[parts.length - 1].toLowerCase().replace(/\./g, ''))) {
    suffix = parts.pop() || '';
  }

  // Assign remaining parts
  if (parts.length === 1) {
    last = parts[0];
  } else if (parts.length === 2) {
    first = parts[0];
    last = parts[1];
  } else if (parts.length >= 3) {
    first = parts[0];
    last = parts[parts.length - 1];
    middle = parts.slice(1, -1).join(' ');
  }

  return { first, middle, last, suffix, prefix, full: normalized };
}

function matchNames(name1: string, name2: string, config: ResolutionConfig): { score: number; reasons: string[] } {
  const parts1 = parseNameParts(name1);
  const parts2 = parseNameParts(name2);
  const reasons: string[] = [];

  // Exact match
  if (parts1.full.toLowerCase() === parts2.full.toLowerCase()) {
    return { score: 1.0, reasons: ['Exact name match'] };
  }

  let score = 0;
  let components = 0;

  // Last name match (most important)
  if (parts1.last && parts2.last) {
    const lastScore = jaroWinklerSimilarity(parts1.last.toLowerCase(), parts2.last.toLowerCase());
    score += lastScore * 0.5;
    components++;
    if (lastScore > 0.9) reasons.push(`Last name match: ${(lastScore * 100).toFixed(0)}%`);
  }

  // First name match
  if (parts1.first && parts2.first) {
    const firstScore = jaroWinklerSimilarity(parts1.first.toLowerCase(), parts2.first.toLowerCase());
    score += firstScore * 0.35;
    components++;
    if (firstScore > 0.9) reasons.push(`First name match: ${(firstScore * 100).toFixed(0)}%`);

    // Check for initial match (J. vs John)
    if (parts1.first.length === 1 || parts2.first.length === 1) {
      const initial1 = parts1.first[0].toLowerCase();
      const initial2 = parts2.first[0].toLowerCase();
      if (initial1 === initial2) {
        score += 0.1;
        reasons.push('First initial match');
      }
    }
  }

  // Middle name/initial
  if (parts1.middle && parts2.middle) {
    const middleScore = jaroWinklerSimilarity(parts1.middle.toLowerCase(), parts2.middle.toLowerCase());
    score += middleScore * 0.15;
    components++;
  } else if (parts1.middle || parts2.middle) {
    // One has middle, one doesn't - slight penalty
    score -= 0.05;
  }

  // Phonetic matching
  if (config.enablePhoneticMatching) {
    const soundex1 = soundex(parts1.last || parts1.full);
    const soundex2 = soundex(parts2.last || parts2.full);
    if (soundex1 === soundex2) {
      score += 0.1;
      reasons.push('Phonetic match (Soundex)');
    }

    const meta1 = metaphone(parts1.last || parts1.full);
    const meta2 = metaphone(parts2.last || parts2.full);
    if (meta1 === meta2) {
      score += 0.1;
      reasons.push('Phonetic match (Metaphone)');
    }
  }

  // Normalize score
  const normalizedScore = Math.min(1, Math.max(0, score));

  return { score: normalizedScore, reasons };
}

// ============================================================================
// ALIAS DETECTION
// ============================================================================

const COMMON_ALIASES: Record<string, string[]> = {
  'william': ['will', 'bill', 'billy', 'willy'],
  'robert': ['rob', 'bob', 'bobby', 'robbie'],
  'richard': ['rick', 'dick', 'rich', 'ricky'],
  'james': ['jim', 'jimmy', 'jamie'],
  'john': ['jack', 'johnny', 'jon'],
  'michael': ['mike', 'mikey', 'mick'],
  'david': ['dave', 'davey'],
  'thomas': ['tom', 'tommy', 'thom'],
  'charles': ['charlie', 'chuck', 'chas'],
  'joseph': ['joe', 'joey'],
  'christopher': ['chris', 'kit'],
  'daniel': ['dan', 'danny'],
  'matthew': ['matt', 'matty'],
  'anthony': ['tony', 'ant'],
  'steven': ['steve', 'stevie'],
  'andrew': ['andy', 'drew'],
  'edward': ['ed', 'eddie', 'ted', 'teddy'],
  'elizabeth': ['liz', 'lizzy', 'beth', 'betty', 'eliza'],
  'margaret': ['maggie', 'meg', 'peggy', 'marge'],
  'jennifer': ['jen', 'jenny'],
  'katherine': ['kate', 'kathy', 'katie', 'kat'],
  'patricia': ['pat', 'patty', 'tricia'],
  'susan': ['sue', 'susie', 'suzy'],
  'jessica': ['jess', 'jessie'],
  'sarah': ['sara'],
  'rebecca': ['becky', 'becca'],
  'company': ['co', 'corp', 'corporation', 'inc', 'incorporated', 'llc', 'ltd', 'limited'],
};

function isAlias(name1: string, name2: string): boolean {
  const n1 = name1.toLowerCase();
  const n2 = name2.toLowerCase();

  for (const [canonical, aliases] of Object.entries(COMMON_ALIASES)) {
    const allForms = [canonical, ...aliases];
    if (allForms.includes(n1) && allForms.includes(n2)) {
      return true;
    }
  }

  return false;
}

// ============================================================================
// ENTITY RESOLVER CLASS
// ============================================================================

export class EntityResolver {
  private config: ResolutionConfig;

  constructor(config: Partial<ResolutionConfig> = {}) {
    this.config = { ...DEFAULT_RESOLUTION_CONFIG, ...config };
  }

  /**
   * Compare two entities and return match details
   */
  compareEntities(entityA: ExtractedEntity, entityB: ExtractedEntity): EntityMatch {
    const fieldScores: Record<string, number> = {};
    const matchReasons: string[] = [];
    const conflictingFields: string[] = [];

    // Skip if different types (unless one is generic)
    if (entityA.type !== entityB.type && 
        entityA.type !== 'stakeholder' && entityB.type !== 'stakeholder') {
      return {
        entityA,
        entityB,
        overallScore: 0,
        fieldScores: {},
        matchType: 'potential',
        confidence: 'low',
        matchReasons: ['Different entity types'],
        conflictingFields: [],
      };
    }

    // Compare names
    if (entityA.fields.name && entityB.fields.name) {
      const nameA = String(entityA.fields.name.value);
      const nameB = String(entityB.fields.name.value);
      const nameMatch = matchNames(nameA, nameB, this.config);
      fieldScores.name = nameMatch.score;
      matchReasons.push(...nameMatch.reasons);

      // Check for alias
      if (this.config.enableAliasDetection) {
        const partsA = parseNameParts(nameA);
        const partsB = parseNameParts(nameB);
        if (isAlias(partsA.first, partsB.first)) {
          fieldScores.name = Math.max(fieldScores.name, 0.9);
          matchReasons.push('Name alias detected');
        }
      }
    }

    // Compare emails
    if (entityA.fields.email && entityB.fields.email) {
      const emailA = String(entityA.fields.email.value).toLowerCase();
      const emailB = String(entityB.fields.email.value).toLowerCase();
      fieldScores.email = emailA === emailB ? 1.0 : 
        jaroWinklerSimilarity(emailA, emailB);
      if (fieldScores.email === 1) matchReasons.push('Exact email match');
    }

    // Compare tax IDs (exact match only)
    if (entityA.fields.tax_id && entityB.fields.tax_id) {
      const taxA = String(entityA.fields.tax_id.value).replace(/[\s\-]/g, '');
      const taxB = String(entityB.fields.tax_id.value).replace(/[\s\-]/g, '');
      fieldScores.tax_id = taxA === taxB ? 1.0 : 0;
      if (fieldScores.tax_id === 1) matchReasons.push('Exact tax ID match');
      else if (taxA !== taxB && taxA && taxB) conflictingFields.push('tax_id');
    }

    // Compare routing numbers
    if (entityA.fields.routing_number && entityB.fields.routing_number) {
      const routingA = String(entityA.fields.routing_number.value);
      const routingB = String(entityB.fields.routing_number.value);
      fieldScores.routing_number = routingA === routingB ? 1.0 : 0;
      if (fieldScores.routing_number === 1) matchReasons.push('Exact routing number match');
      else if (routingA !== routingB) conflictingFields.push('routing_number');
    }

    // Compare account numbers
    if (entityA.fields.account_number && entityB.fields.account_number) {
      const accountA = String(entityA.fields.account_number.value);
      const accountB = String(entityB.fields.account_number.value);
      fieldScores.account_number = accountA === accountB ? 1.0 : 0;
      if (fieldScores.account_number === 1) matchReasons.push('Exact account number match');
      else if (accountA !== accountB) conflictingFields.push('account_number');
    }

    // Calculate weighted overall score
    let totalWeight = 0;
    let weightedScore = 0;

    for (const [field, score] of Object.entries(fieldScores)) {
      const weight = this.config.fieldWeights[field] || 0.1;
      weightedScore += score * weight;
      totalWeight += weight;
    }

    const overallScore = totalWeight > 0 ? weightedScore / totalWeight : 0;

    // Determine match type and confidence
    let matchType: EntityMatch['matchType'] = 'potential';
    let confidence: EntityMatch['confidence'] = 'low';

    if (overallScore >= 0.95) {
      matchType = 'exact';
      confidence = 'high';
    } else if (overallScore >= 0.85) {
      matchType = 'fuzzy';
      confidence = 'high';
    } else if (overallScore >= 0.75) {
      matchType = 'partial';
      confidence = 'medium';
    } else if (overallScore >= 0.6) {
      matchType = 'potential';
      confidence = 'low';
    }

    // Downgrade confidence if there are conflicts
    if (conflictingFields.length > 0) {
      confidence = 'low';
      matchReasons.push(`Conflicting fields: ${conflictingFields.join(', ')}`);
    }

    return {
      entityA,
      entityB,
      overallScore,
      fieldScores,
      matchType,
      confidence,
      matchReasons,
      conflictingFields,
    };
  }

  /**
   * Find all matches for a set of entities
   */
  findAllMatches(entities: ExtractedEntity[]): EntityMatch[] {
    const matches: EntityMatch[] = [];
    const processed = new Set<string>();

    for (let i = 0; i < entities.length; i++) {
      for (let j = i + 1; j < entities.length; j++) {
        const pairKey = `${entities[i].id}-${entities[j].id}`;
        if (processed.has(pairKey)) continue;
        processed.add(pairKey);

        const match = this.compareEntities(entities[i], entities[j]);
        if (match.overallScore >= this.config.overallMatchThreshold) {
          matches.push(match);
        }
      }
    }

    return matches.sort((a, b) => b.overallScore - a.overallScore);
  }

  /**
   * Cluster entities into groups of likely duplicates
   */
  clusterEntities(entities: ExtractedEntity[]): EntityCluster[] {
    const matches = this.findAllMatches(entities);
    const clusters: Map<string, Set<string>> = new Map();
    const entityToCluster: Map<string, string> = new Map();

    // Build clusters using union-find approach
    for (const match of matches) {
      if (match.confidence === 'low') continue;

      const clusterA = entityToCluster.get(match.entityA.id);
      const clusterB = entityToCluster.get(match.entityB.id);

      if (!clusterA && !clusterB) {
        // Create new cluster
        const clusterId = `cluster-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
        clusters.set(clusterId, new Set([match.entityA.id, match.entityB.id]));
        entityToCluster.set(match.entityA.id, clusterId);
        entityToCluster.set(match.entityB.id, clusterId);
      } else if (clusterA && !clusterB) {
        // Add B to A's cluster
        clusters.get(clusterA)!.add(match.entityB.id);
        entityToCluster.set(match.entityB.id, clusterA);
      } else if (!clusterA && clusterB) {
        // Add A to B's cluster
        clusters.get(clusterB)!.add(match.entityA.id);
        entityToCluster.set(match.entityA.id, clusterB);
      } else if (clusterA !== clusterB) {
        // Merge clusters
        const mergedSet = new Set([
          ...clusters.get(clusterA)!,
          ...clusters.get(clusterB)!,
        ]);
        clusters.delete(clusterB);
        clusters.set(clusterA, mergedSet);
        mergedSet.forEach(id => entityToCluster.set(id, clusterA));
      }
    }

    // Convert to EntityCluster objects
    const entityMap = new Map(entities.map(e => [e.id, e]));
    const result: EntityCluster[] = [];

    for (const [clusterId, entityIds] of clusters) {
      const clusterEntities = [...entityIds]
        .map(id => entityMap.get(id))
        .filter((e): e is ExtractedEntity => e !== undefined);

      if (clusterEntities.length === 0) continue;

      // Find centroid (entity with highest confidence)
      const centroid = clusterEntities.reduce((best, current) =>
        current.confidence > best.confidence ? current : best
      );

      // Calculate cohesion (average pairwise similarity)
      let pairwiseSum = 0;
      let pairCount = 0;
      for (let i = 0; i < clusterEntities.length; i++) {
        for (let j = i + 1; j < clusterEntities.length; j++) {
          const match = this.compareEntities(clusterEntities[i], clusterEntities[j]);
          pairwiseSum += match.overallScore;
          pairCount++;
        }
      }
      const cohesion = pairCount > 0 ? pairwiseSum / pairCount : 1;

      result.push({
        id: clusterId,
        entities: clusterEntities,
        centroid,
        cohesion,
        type: centroid.type,
      });
    }

    return result;
  }

  /**
   * Resolve entities by merging duplicates
   */
  resolveEntities(entities: ExtractedEntity[]): ResolvedEntity[] {
    const clusters = this.clusterEntities(entities);
    const resolved: ResolvedEntity[] = [];
    const clusteredIds = new Set(clusters.flatMap(c => c.entities.map(e => e.id)));

    // Process clusters
    for (const cluster of clusters) {
      const canonical = this.mergeEntities(cluster.entities);
      resolved.push(canonical);
    }

    // Add unclustered entities as-is
    for (const entity of entities) {
      if (!clusteredIds.has(entity.id)) {
        resolved.push({
          id: entity.id,
          canonicalEntity: entity,
          sourceEntities: [entity],
          mergeConfidence: 1,
          fieldSources: {},
          conflicts: [],
        });
      }
    }

    return resolved;
  }

  /**
   * Merge multiple entities into one canonical entity
   */
  private mergeEntities(entities: ExtractedEntity[]): ResolvedEntity {
    if (entities.length === 0) {
      throw new Error('Cannot merge empty entity list');
    }

    if (entities.length === 1) {
      return {
        id: entities[0].id,
        canonicalEntity: entities[0],
        sourceEntities: entities,
        mergeConfidence: 1,
        fieldSources: {},
        conflicts: [],
      };
    }

    // Collect all fields across entities
    const allFields = new Map<string, Array<{ field: ExtractedField; source: string }>>();

    for (const entity of entities) {
      for (const [fieldName, field] of Object.entries(entity.fields)) {
        if (!allFields.has(fieldName)) {
          allFields.set(fieldName, []);
        }
        allFields.get(fieldName)!.push({ field, source: entity.id });
      }
    }

    // Resolve each field
    const mergedFields: Record<string, ExtractedField> = {};
    const fieldSources: Record<string, { source: string; confidence: number }> = {};
    const conflicts: ResolvedEntity['conflicts'] = [];

    for (const [fieldName, fieldValues] of allFields) {
      // Group by value
      const valueGroups = new Map<string, typeof fieldValues>();
      for (const fv of fieldValues) {
        const valueKey = String(fv.field.value);
        if (!valueGroups.has(valueKey)) {
          valueGroups.set(valueKey, []);
        }
        valueGroups.get(valueKey)!.push(fv);
      }

      if (valueGroups.size === 1) {
        // All same value - use highest confidence
        const best = fieldValues.reduce((a, b) => 
          a.field.confidence > b.field.confidence ? a : b
        );
        mergedFields[fieldName] = best.field;
        fieldSources[fieldName] = { source: best.source, confidence: best.field.confidence };
      } else {
        // Conflict - record it and use highest confidence
        const best = fieldValues.reduce((a, b) => 
          a.field.confidence > b.field.confidence ? a : b
        );
        mergedFields[fieldName] = best.field;
        fieldSources[fieldName] = { source: best.source, confidence: best.field.confidence };

        conflicts.push({
          field: fieldName,
          values: fieldValues.map(fv => ({
            value: fv.field.value,
            source: fv.source,
            confidence: fv.field.confidence,
          })),
          resolution: 'highest_confidence',
        });
      }
    }

    // Create canonical entity
    const canonicalEntity: ExtractedEntity = {
      id: `merged-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      type: entities[0].type,
      fields: mergedFields,
      confidence: Object.values(mergedFields).reduce((sum, f) => sum + f.confidence, 0) / 
                  Object.keys(mergedFields).length,
      sources: entities.flatMap(e => e.sources),
      relationships: entities.flatMap(e => e.relationships),
      extractionPasses: Math.max(...entities.map(e => e.extractionPasses)),
      needsReview: conflicts.length > 0,
      reviewReasons: conflicts.length > 0 
        ? [`${conflicts.length} field conflicts require review`]
        : [],
    };

    return {
      id: canonicalEntity.id,
      canonicalEntity,
      sourceEntities: entities,
      mergeConfidence: 1 - (conflicts.length * 0.1),
      fieldSources,
      conflicts,
    };
  }
}

// Export singleton instance
export const entityResolver = new EntityResolver();
