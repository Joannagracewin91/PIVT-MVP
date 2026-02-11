/**
 * NEWTON AI Query Engine
 * Natural language processing for deal intelligence queries
 */

import { useDiscrepancyStore, Discrepancy, DiscrepancyCategory } from '@/stores/discrepancyStore';
import { useDataIngestionStore, MappedEntity } from '@/stores/dataIngestionStore';

// Query intent types
export type QueryIntent = 
  | 'blocking_issues'
  | 'discrepancy_search'
  | 'entity_lookup'
  | 'status_check'
  | 'payment_status'
  | 'kyc_status'
  | 'document_status'
  | 'amount_query'
  | 'timeline_query'
  | 'help'
  | 'unknown';

// Query result types
export interface QueryResult {
  intent: QueryIntent;
  confidence: number;
  response: string;
  data?: {
    discrepancies?: Discrepancy[];
    entities?: MappedEntity[];
    stats?: Record<string, any>;
    suggestions?: string[];
  };
  followUpQuestions?: string[];
}

// Intent patterns for recognition
const intentPatterns: { intent: QueryIntent; patterns: RegExp[]; keywords: string[] }[] = [
  {
    intent: 'blocking_issues',
    patterns: [
      /what('s| is) blocking/i,
      /blockers?/i,
      /can('t| not) close/i,
      /preventing closing/i,
      /why (can't|isn't|won't)/i,
      /what's (stopping|holding)/i,
    ],
    keywords: ['blocking', 'blocker', 'block', 'close', 'closing', 'prevent', 'stop', 'hold'],
  },
  {
    intent: 'discrepancy_search',
    patterns: [
      /show (me )?(all )?discrepanc/i,
      /find (all )?(the )?discrepanc/i,
      /what (are the )?discrepanc/i,
      /bank inconsistenc/i,
      /name mismatch/i,
      /amount (mismatch|difference|error)/i,
      /waterfall (error|issue|problem)/i,
    ],
    keywords: ['discrepancy', 'mismatch', 'inconsistency', 'error', 'issue', 'problem', 'conflict'],
  },
  {
    intent: 'entity_lookup',
    patterns: [
      /who is/i,
      /tell me about/i,
      /what('s| is) (the )?(status|info|information) (of|on|for|about)/i,
      /why is .+ flagged/i,
      /explain .+ (issue|problem|flag)/i,
      /details (on|for|about)/i,
    ],
    keywords: ['who', 'about', 'details', 'info', 'information', 'explain', 'flagged'],
  },
  {
    intent: 'status_check',
    patterns: [
      /deal status/i,
      /how (is|are) (the deal|we|things)/i,
      /progress/i,
      /overview/i,
      /summary/i,
      /where (do we|are we) stand/i,
    ],
    keywords: ['status', 'progress', 'overview', 'summary', 'stand', 'update'],
  },
  {
    intent: 'payment_status',
    patterns: [
      /payment(s)? (status|ready|pending)/i,
      /ready to pay/i,
      /can we (pay|execute|send)/i,
      /wire (status|ready)/i,
      /disbursement/i,
    ],
    keywords: ['payment', 'pay', 'wire', 'disbursement', 'execute', 'send'],
  },
  {
    intent: 'kyc_status',
    patterns: [
      /kyc (status|pending|complete|verified)/i,
      /verification (status|pending)/i,
      /who (hasn't|has not) (verified|completed)/i,
      /missing (kyc|verification)/i,
    ],
    keywords: ['kyc', 'verification', 'verify', 'verified', 'identity'],
  },
  {
    intent: 'document_status',
    patterns: [
      /document(s)? (status|uploaded|missing)/i,
      /what (documents|files) (do we have|are missing)/i,
      /upload(ed)? (status|files)/i,
    ],
    keywords: ['document', 'file', 'upload', 'uploaded', 'missing'],
  },
  {
    intent: 'amount_query',
    patterns: [
      /how much/i,
      /total (amount|value|payment)/i,
      /deal (value|size)/i,
      /sum of/i,
    ],
    keywords: ['amount', 'total', 'value', 'sum', 'much', 'size'],
  },
  {
    intent: 'timeline_query',
    patterns: [
      /when (can we|will)/i,
      /timeline/i,
      /how long/i,
      /estimated (time|date|close)/i,
    ],
    keywords: ['when', 'timeline', 'time', 'date', 'long', 'estimated'],
  },
  {
    intent: 'help',
    patterns: [
      /help/i,
      /what can you do/i,
      /how (do I|can I)/i,
      /commands/i,
    ],
    keywords: ['help', 'commands', 'how', 'what can'],
  },
];

// Extract entity name from query
function extractEntityName(query: string): string | null {
  // Common patterns for entity references
  const patterns = [
    /(?:who is|about|details on|why is|explain)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)/i,
    /([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)\s+(?:flagged|issue|problem|status)/i,
    /"([^"]+)"/,
    /'([^']+)'/,
  ];
  
  for (const pattern of patterns) {
    const match = query.match(pattern);
    if (match && match[1]) {
      return match[1].trim();
    }
  }
  
  return null;
}

// Extract filter criteria from query
function extractFilters(query: string): { category?: DiscrepancyCategory; severity?: string; amount?: number } {
  const filters: { category?: DiscrepancyCategory; severity?: string; amount?: number } = {};
  
  // Category detection
  if (/bank/i.test(query)) filters.category = 'bank_inconsistency';
  else if (/name/i.test(query)) filters.category = 'name_mismatch';
  else if (/amount|payment/i.test(query)) filters.category = 'amount_mismatch';
  else if (/waterfall/i.test(query)) filters.category = 'waterfall_error';
  else if (/missing/i.test(query)) filters.category = 'missing_data';
  else if (/duplicate/i.test(query)) filters.category = 'duplicate_entry';
  else if (/ownership/i.test(query)) filters.category = 'ownership_mismatch';
  
  // Severity detection
  if (/critical/i.test(query)) filters.severity = 'critical';
  else if (/high/i.test(query)) filters.severity = 'high';
  else if (/medium/i.test(query)) filters.severity = 'medium';
  else if (/low/i.test(query)) filters.severity = 'low';
  
  // Amount extraction
  const amountMatch = query.match(/\$?([\d,]+)k?/i);
  if (amountMatch) {
    let amount = parseFloat(amountMatch[1].replace(/,/g, ''));
    if (query.toLowerCase().includes('k')) amount *= 1000;
    filters.amount = amount;
  }
  
  return filters;
}

// Recognize intent from query
export function recognizeIntent(query: string): { intent: QueryIntent; confidence: number } {
  let bestMatch: { intent: QueryIntent; confidence: number } = { intent: 'unknown', confidence: 0 };
  
  const normalizedQuery = query.toLowerCase();
  
  for (const { intent, patterns, keywords } of intentPatterns) {
    let score = 0;
    
    // Check pattern matches (high confidence)
    for (const pattern of patterns) {
      if (pattern.test(query)) {
        score += 0.6;
        break;
      }
    }
    
    // Check keyword matches (medium confidence)
    const keywordMatches = keywords.filter(kw => normalizedQuery.includes(kw)).length;
    score += (keywordMatches / keywords.length) * 0.4;
    
    if (score > bestMatch.confidence) {
      bestMatch = { intent, confidence: Math.min(score, 1) };
    }
  }
  
  return bestMatch;
}

// Process query and generate response
export function processQuery(query: string): QueryResult {
  const { intent, confidence } = recognizeIntent(query);
  const discrepancyStore = useDiscrepancyStore.getState();
  const dataStore = useDataIngestionStore.getState();
  
  const discrepancies = Array.from(discrepancyStore.discrepancies.values());
  const entities = Array.from(dataStore.entityCache.values());
  const stats = discrepancyStore.getStats();
  
  switch (intent) {
    case 'blocking_issues':
      return handleBlockingIssues(discrepancies, entities, stats);
    
    case 'discrepancy_search':
      return handleDiscrepancySearch(query, discrepancies);
    
    case 'entity_lookup':
      return handleEntityLookup(query, entities, discrepancies);
    
    case 'status_check':
      return handleStatusCheck(entities, stats);
    
    case 'payment_status':
      return handlePaymentStatus(entities);
    
    case 'kyc_status':
      return handleKycStatus(entities);
    
    case 'document_status':
      return handleDocumentStatus(dataStore);
    
    case 'amount_query':
      return handleAmountQuery(entities);
    
    case 'timeline_query':
      return handleTimelineQuery(entities, stats);
    
    case 'help':
      return handleHelp();
    
    default:
      return handleUnknown(query);
  }
}

// Handler functions
function handleBlockingIssues(
  discrepancies: Discrepancy[],
  entities: MappedEntity[],
  stats: ReturnType<typeof useDiscrepancyStore.getState>['getStats'] extends () => infer R ? R : never
): QueryResult {
  const criticalDiscrepancies = discrepancies.filter(d => d.severity === 'critical' && !d.resolvedAt);
  const highDiscrepancies = discrepancies.filter(d => d.severity === 'high' && !d.resolvedAt);
  const pendingKyc = entities.filter(e => e.type === 'stakeholder' && e.status === 'pending');
  const missingBankInfo = entities.filter(e => 
    e.type === 'stakeholder' && 
    (!e.data.bank_name || !e.data.account_number)
  );
  
  const blockers: string[] = [];
  
  if (criticalDiscrepancies.length > 0) {
    blockers.push(`**${criticalDiscrepancies.length} critical discrepancies** need immediate attention`);
    criticalDiscrepancies.slice(0, 3).forEach(d => {
      blockers.push(`  • ${d.title}: ${d.description}`);
    });
  }
  
  if (pendingKyc.length > 0) {
    blockers.push(`**${pendingKyc.length} stakeholders** have pending KYC verification`);
    pendingKyc.slice(0, 3).forEach(e => {
      blockers.push(`  • ${e.data.name || e.data.legal_name || 'Unknown'}`);
    });
  }
  
  if (missingBankInfo.length > 0) {
    blockers.push(`**${missingBankInfo.length} stakeholders** are missing bank information`);
  }
  
  if (highDiscrepancies.length > 0) {
    blockers.push(`**${highDiscrepancies.length} high-priority discrepancies** should be reviewed`);
  }
  
  const response = blockers.length > 0
    ? `Here's what's blocking closing:\n\n${blockers.join('\n')}`
    : "✅ **No blockers detected!** The deal appears ready to close. Run a verification scan to confirm.";
  
  return {
    intent: 'blocking_issues',
    confidence: 1,
    response,
    data: {
      discrepancies: [...criticalDiscrepancies, ...highDiscrepancies],
      entities: [...pendingKyc, ...missingBankInfo],
      stats: { critical: criticalDiscrepancies.length, pendingKyc: pendingKyc.length },
    },
    followUpQuestions: [
      "Show me all critical discrepancies",
      "Who hasn't completed KYC?",
      "What's the payment status?",
    ],
  };
}

function handleDiscrepancySearch(query: string, discrepancies: Discrepancy[]): QueryResult {
  const filters = extractFilters(query);
  
  let filtered = discrepancies.filter(d => !d.resolvedAt);
  
  if (filters.category) {
    filtered = filtered.filter(d => d.category === filters.category);
  }
  
  if (filters.severity) {
    filtered = filtered.filter(d => d.severity === filters.severity);
  }
  
  const categoryLabels: Record<DiscrepancyCategory, string> = {
    name_mismatch: 'name mismatches',
    amount_mismatch: 'amount mismatches',
    bank_inconsistency: 'bank inconsistencies',
    waterfall_error: 'waterfall errors',
    missing_data: 'missing data issues',
    duplicate_entry: 'duplicate entries',
    ownership_mismatch: 'ownership mismatches',
    calculation_error: 'calculation errors',
  };
  
  const filterDesc = filters.category 
    ? categoryLabels[filters.category] 
    : 'discrepancies';
  
  let response: string;
  if (filtered.length === 0) {
    response = `✅ No ${filterDesc} found. All clear!`;
  } else {
    response = `Found **${filtered.length} ${filterDesc}**:\n\n`;
    filtered.slice(0, 5).forEach((d, i) => {
      const severityEmoji = d.severity === 'critical' ? '🔴' : d.severity === 'high' ? '🟠' : d.severity === 'medium' ? '🟡' : '🔵';
      response += `${i + 1}. ${severityEmoji} **${d.title}**\n   ${d.description}\n\n`;
    });
    if (filtered.length > 5) {
      response += `...and ${filtered.length - 5} more. View all in the Discrepancy Detector.`;
    }
  }
  
  return {
    intent: 'discrepancy_search',
    confidence: 1,
    response,
    data: { discrepancies: filtered },
    followUpQuestions: [
      "How do I resolve these?",
      "Show me critical issues only",
      "What's the total impact?",
    ],
  };
}

function handleEntityLookup(
  query: string,
  entities: MappedEntity[],
  discrepancies: Discrepancy[]
): QueryResult {
  const entityName = extractEntityName(query);
  
  if (!entityName) {
    return {
      intent: 'entity_lookup',
      confidence: 0.5,
      response: "I couldn't identify which entity you're asking about. Try asking about a specific person or company, like \"Tell me about John Smith\" or \"Why is Apex Capital flagged?\"",
      followUpQuestions: [
        "Show me all stakeholders",
        "Who has issues?",
        "List all entities",
      ],
    };
  }
  
  // Find matching entity
  const normalizedName = entityName.toLowerCase();
  const matchedEntity = entities.find(e => {
    const name = (e.data.name || e.data.legal_name || '').toLowerCase();
    return name.includes(normalizedName) || normalizedName.includes(name);
  });
  
  // Find related discrepancies
  const relatedDiscrepancies = discrepancies.filter(d =>
    d.entities.some(e => 
      e.value?.toString().toLowerCase().includes(normalizedName)
    ) ||
    d.description.toLowerCase().includes(normalizedName) ||
    d.title.toLowerCase().includes(normalizedName)
  );
  
  if (!matchedEntity && relatedDiscrepancies.length === 0) {
    return {
      intent: 'entity_lookup',
      confidence: 0.7,
      response: `I couldn't find any information about "${entityName}". This entity may not be in the current deal data. Try uploading relevant documents first.`,
      followUpQuestions: [
        "Upload documents",
        "Show all stakeholders",
        "What data do we have?",
      ],
    };
  }
  
  let response = `## ${entityName}\n\n`;
  
  if (matchedEntity) {
    response += `**Type:** ${matchedEntity.type}\n`;
    response += `**Status:** ${matchedEntity.status}\n`;
    
    if (matchedEntity.data.email) response += `**Email:** ${matchedEntity.data.email}\n`;
    if (matchedEntity.data.role) response += `**Role:** ${matchedEntity.data.role}\n`;
    if (matchedEntity.data.ownership_percentage) {
      response += `**Ownership:** ${matchedEntity.data.ownership_percentage}%\n`;
    }
    if (matchedEntity.data.bank_name) {
      response += `**Bank:** ${matchedEntity.data.bank_name}\n`;
    }
    response += '\n';
  }
  
  if (relatedDiscrepancies.length > 0) {
    response += `### ⚠️ Issues (${relatedDiscrepancies.length})\n\n`;
    relatedDiscrepancies.forEach(d => {
      const severityEmoji = d.severity === 'critical' ? '🔴' : d.severity === 'high' ? '🟠' : '🟡';
      response += `${severityEmoji} **${d.title}**\n${d.description}\n\n`;
      if (d.suggestedResolution) {
        response += `💡 *Suggested: ${d.suggestedResolution}*\n\n`;
      }
    });
  } else if (matchedEntity) {
    response += `✅ No issues found for this entity.\n`;
  }
  
  return {
    intent: 'entity_lookup',
    confidence: 1,
    response,
    data: {
      entities: matchedEntity ? [matchedEntity] : [],
      discrepancies: relatedDiscrepancies,
    },
    followUpQuestions: [
      "How do I resolve these issues?",
      "Show similar entities",
      "What documents mention this entity?",
    ],
  };
}

function handleStatusCheck(
  entities: MappedEntity[],
  stats: ReturnType<typeof useDiscrepancyStore.getState>['getStats'] extends () => infer R ? R : never
): QueryResult {
  const stakeholders = entities.filter(e => e.type === 'stakeholder');
  const payments = entities.filter(e => e.type === 'payment');
  const verified = stakeholders.filter(e => e.status === 'verified').length;
  const readyPayments = payments.filter(e => e.status === 'verified').length;
  
  const progress = stakeholders.length > 0 
    ? Math.round((verified / stakeholders.length) * 100) 
    : 0;
  
  let statusEmoji = '🟢';
  let statusText = 'On Track';
  
  if (stats.critical > 0) {
    statusEmoji = '🔴';
    statusText = 'Blocked';
  } else if (stats.high > 0 || progress < 50) {
    statusEmoji = '🟡';
    statusText = 'Needs Attention';
  }
  
  const response = `## Deal Status: ${statusEmoji} ${statusText}

**Progress:** ${progress}% complete

### Stakeholders
- ✅ Verified: ${verified}/${stakeholders.length}
- ⏳ Pending: ${stakeholders.length - verified}

### Payments
- 💰 Ready: ${readyPayments}/${payments.length}
- ⏳ Pending: ${payments.length - readyPayments}

### Discrepancies
- 🔴 Critical: ${stats.critical}
- 🟠 High: ${stats.high}
- 🟡 Medium: ${stats.medium}
- ✅ Resolved: ${stats.resolved}`;
  
  return {
    intent: 'status_check',
    confidence: 1,
    response,
    data: { stats: { progress, verified, total: stakeholders.length, ...stats } },
    followUpQuestions: [
      "What's blocking closing?",
      "Show me all discrepancies",
      "Who hasn't verified yet?",
    ],
  };
}

function handlePaymentStatus(entities: MappedEntity[]): QueryResult {
  const payments = entities.filter(e => e.type === 'payment');
  const ready = payments.filter(e => e.status === 'verified');
  const pending = payments.filter(e => e.status === 'pending');
  
  const totalAmount = payments.reduce((sum, p) => 
    sum + (p.data.payment_amount || p.data.amount || 0), 0
  );
  const readyAmount = ready.reduce((sum, p) => 
    sum + (p.data.payment_amount || p.data.amount || 0), 0
  );
  
  let response = `## Payment Status\n\n`;
  response += `**Total Payments:** ${payments.length}\n`;
  response += `**Ready to Execute:** ${ready.length} ($${(readyAmount / 1000000).toFixed(2)}M)\n`;
  response += `**Pending Verification:** ${pending.length}\n`;
  response += `**Total Value:** $${(totalAmount / 1000000).toFixed(2)}M\n\n`;
  
  if (pending.length > 0) {
    response += `### Pending Payments\n`;
    pending.slice(0, 5).forEach(p => {
      const name = p.data.recipient_name || p.data.recipient || 'Unknown';
      const amount = p.data.payment_amount || p.data.amount || 0;
      response += `- ${name}: $${amount.toLocaleString()}\n`;
    });
  }
  
  if (ready.length === payments.length && payments.length > 0) {
    response += `\n✅ **All payments ready to execute!**`;
  }
  
  return {
    intent: 'payment_status',
    confidence: 1,
    response,
    data: { entities: payments, stats: { ready: ready.length, pending: pending.length, totalAmount } },
    followUpQuestions: [
      "Execute all ready payments",
      "Why are some payments pending?",
      "Show payment details",
    ],
  };
}

function handleKycStatus(entities: MappedEntity[]): QueryResult {
  const stakeholders = entities.filter(e => e.type === 'stakeholder');
  const verified = stakeholders.filter(e => e.status === 'verified');
  const pending = stakeholders.filter(e => e.status === 'pending');
  const rejected = stakeholders.filter(e => e.status === 'rejected');
  
  let response = `## KYC Verification Status\n\n`;
  response += `**Total Stakeholders:** ${stakeholders.length}\n`;
  response += `✅ **Verified:** ${verified.length}\n`;
  response += `⏳ **Pending:** ${pending.length}\n`;
  response += `❌ **Rejected:** ${rejected.length}\n\n`;
  
  if (pending.length > 0) {
    response += `### Awaiting Verification\n`;
    pending.forEach(s => {
      const name = s.data.name || s.data.legal_name || 'Unknown';
      response += `- ${name}\n`;
    });
  }
  
  if (verified.length === stakeholders.length && stakeholders.length > 0) {
    response += `\n✅ **All stakeholders verified!**`;
  }
  
  return {
    intent: 'kyc_status',
    confidence: 1,
    response,
    data: { entities: stakeholders, stats: { verified: verified.length, pending: pending.length } },
    followUpQuestions: [
      "Send KYC reminders",
      "Why was someone rejected?",
      "Show verification details",
    ],
  };
}

function handleDocumentStatus(dataStore: ReturnType<typeof useDataIngestionStore.getState>): QueryResult {
  const files = Array.from(dataStore.files.values());
  const stats = dataStore.getProcessingStats();
  
  let response = `## Document Status\n\n`;
  response += `**Total Files:** ${files.length}\n`;
  response += `**Processed:** ${stats.processed}\n`;
  response += `**Pending:** ${stats.pending}\n`;
  response += `**Errors:** ${stats.errors}\n\n`;
  
  if (files.length > 0) {
    response += `### Uploaded Documents\n`;
    files.forEach(f => {
      const statusEmoji = f.status === 'processed' ? '✅' : f.status === 'error' ? '❌' : '⏳';
      response += `${statusEmoji} ${f.name} (${f.category})\n`;
    });
  } else {
    response += `No documents uploaded yet. Upload a cap table, payout schedule, or SPA to get started.`;
  }
  
  return {
    intent: 'document_status',
    confidence: 1,
    response,
    data: { stats },
    followUpQuestions: [
      "Upload new documents",
      "Reprocess failed documents",
      "What documents are missing?",
    ],
  };
}

function handleAmountQuery(entities: MappedEntity[]): QueryResult {
  const payments = entities.filter(e => e.type === 'payment');
  const stakeholders = entities.filter(e => e.type === 'stakeholder');
  
  const totalPayments = payments.reduce((sum, p) => 
    sum + (p.data.payment_amount || p.data.amount || 0), 0
  );
  
  const totalOwnership = stakeholders.reduce((sum, s) => 
    sum + (s.data.ownership_percentage || 0), 0
  );
  
  const response = `## Deal Amounts\n\n` +
    `**Total Payment Value:** $${(totalPayments / 1000000).toFixed(2)}M\n` +
    `**Number of Payments:** ${payments.length}\n` +
    `**Average Payment:** $${payments.length > 0 ? (totalPayments / payments.length).toLocaleString() : 0}\n\n` +
    `**Total Ownership Tracked:** ${totalOwnership.toFixed(2)}%\n` +
    `**Number of Stakeholders:** ${stakeholders.length}`;
  
  return {
    intent: 'amount_query',
    confidence: 1,
    response,
    data: { stats: { totalPayments, totalOwnership } },
    followUpQuestions: [
      "Show payment breakdown",
      "Who gets the largest payment?",
      "Check waterfall calculations",
    ],
  };
}

function handleTimelineQuery(
  entities: MappedEntity[],
  stats: ReturnType<typeof useDiscrepancyStore.getState>['getStats'] extends () => infer R ? R : never
): QueryResult {
  const stakeholders = entities.filter(e => e.type === 'stakeholder');
  const verified = stakeholders.filter(e => e.status === 'verified').length;
  const progress = stakeholders.length > 0 ? verified / stakeholders.length : 0;
  
  let estimate = 'Unable to estimate';
  let confidence = 'Low';
  
  if (stats.critical === 0 && stats.high === 0 && progress > 0.9) {
    estimate = '1-2 business days';
    confidence = 'High';
  } else if (stats.critical === 0 && progress > 0.7) {
    estimate = '3-5 business days';
    confidence = 'Medium';
  } else if (progress > 0.5) {
    estimate = '1-2 weeks';
    confidence = 'Low';
  } else {
    estimate = 'More than 2 weeks';
    confidence = 'Low';
  }
  
  const response = `## Timeline Estimate\n\n` +
    `**Estimated Time to Close:** ${estimate}\n` +
    `**Confidence:** ${confidence}\n\n` +
    `### Factors\n` +
    `- Verification Progress: ${Math.round(progress * 100)}%\n` +
    `- Critical Issues: ${stats.critical}\n` +
    `- High Priority Issues: ${stats.high}\n\n` +
    `*Note: This estimate assumes all blockers are resolved promptly.*`;
  
  return {
    intent: 'timeline_query',
    confidence: 1,
    response,
    data: { stats: { estimate, confidence, progress } },
    followUpQuestions: [
      "What's blocking closing?",
      "How can we speed this up?",
      "Show critical path items",
    ],
  };
}

function handleHelp(): QueryResult {
  const response = `## What I Can Help With\n\n` +
    `I'm NEWTON, your AI deal intelligence assistant. Here's what you can ask me:\n\n` +
    `### 🚫 Blockers & Issues\n` +
    `- "What's blocking closing?"\n` +
    `- "Show me all discrepancies"\n` +
    `- "Why is [name] flagged?"\n\n` +
    `### 📊 Status Checks\n` +
    `- "Deal status" or "How are we doing?"\n` +
    `- "Payment status"\n` +
    `- "KYC status"\n` +
    `- "Document status"\n\n` +
    `### 🔍 Specific Queries\n` +
    `- "Tell me about [entity name]"\n` +
    `- "Show bank inconsistencies"\n` +
    `- "How much is the total deal value?"\n\n` +
    `### ⏱️ Timeline\n` +
    `- "When can we close?"\n` +
    `- "Timeline estimate"\n\n` +
    `Just type naturally—I'll figure out what you need!`;
  
  return {
    intent: 'help',
    confidence: 1,
    response,
    data: { suggestions: [
      "What's blocking closing?",
      "Show me all discrepancies",
      "Deal status",
      "Payment status",
    ]},
    followUpQuestions: [],
  };
}

function handleUnknown(query: string): QueryResult {
  return {
    intent: 'unknown',
    confidence: 0,
    response: `I'm not sure I understood that. Here are some things you can ask me:\n\n` +
      `- "What's blocking closing?"\n` +
      `- "Show me all discrepancies"\n` +
      `- "Deal status"\n` +
      `- "Tell me about [name]"\n\n` +
      `Or type "help" to see all available commands.`,
    followUpQuestions: [
      "Help",
      "What's blocking closing?",
      "Deal status",
    ],
  };
}

export default { processQuery, recognizeIntent };
