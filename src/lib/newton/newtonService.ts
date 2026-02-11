/**
 * Newton AI Service
 * Handles chat interactions with Claude using MCP tools
 */

import Anthropic from '@anthropic-ai/sdk';
import { getMcpTools, executeMcpTool, getDealContext, logNewtonInteraction } from '../mcp';

// Rate limiting store (in production, use Redis)
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

export interface NewtonMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface NewtonResponse {
  message: string;
  toolsUsed: boolean;
  toolCount: number;
}

// Rate limit check: 20 requests per minute per user
export function checkRateLimit(userId: string): { success: boolean; remaining: number } {
  const now = Date.now();
  const windowMs = 60 * 1000; // 1 minute
  const maxRequests = 20;

  const userLimit = rateLimitStore.get(userId);
  
  if (!userLimit || now > userLimit.resetAt) {
    rateLimitStore.set(userId, { count: 1, resetAt: now + windowMs });
    return { success: true, remaining: maxRequests - 1 };
  }

  if (userLimit.count >= maxRequests) {
    return { success: false, remaining: 0 };
  }

  userLimit.count++;
  return { success: true, remaining: maxRequests - userLimit.count };
}

// Main Newton chat function
export async function newtonChat(
  messages: NewtonMessage[],
  dealId: string,
  userId: string
): Promise<NewtonResponse> {
  // Check rate limit
  const rateLimitResult = checkRateLimit(userId);
  if (!rateLimitResult.success) {
    throw new Error('Rate limit exceeded. Please wait a minute before trying again.');
  }

  // Get API key from environment (browser uses import.meta.env)
  const apiKey = import.meta.env?.VITE_ANTHROPIC_API_KEY || (typeof process !== 'undefined' ? process.env?.ANTHROPIC_API_KEY : undefined);
  
  if (!apiKey) {
    // Demo mode - return simulated responses
    return handleDemoMode(messages, dealId, userId);
  }

  // Initialize Anthropic client
  const anthropic = new Anthropic({ apiKey });

  // Get deal context for system prompt
  const dealContext = await getDealContext(dealId);

  const systemPrompt = `You are Newton, PIVT's AI closing coordinator.

CURRENT DEAL CONTEXT:
- Deal: ${dealContext.name} (${dealContext.codeName})
- Status: ${dealContext.status}
- Transaction Value: $${(dealContext.transactionValue / 100).toLocaleString()}
- Stakeholders: ${dealContext.stakeholderCount} (${dealContext.verifiedCount} verified)
- Blockers: ${dealContext.blockerCount} active
- Expected Close: ${dealContext.expectedCloseDate}

YOUR CAPABILITIES:
- Query deal status, stakeholders, blockers, funds flow, waterfall
- Send portal invites to stakeholders
- Verify/reject tax forms and wire instructions
- Calculate waterfall at different exit values
- Create and manage payment batches
- Generate audit packs
- Analyze deal readiness

RULES:
1. Always use tools to get current data - never guess
2. Confirm before destructive actions (sending invites, approving batches)
3. Be concise and action-oriented
4. When showing financial data, format as currency with commas
5. If a tool fails, explain what went wrong and suggest alternatives
6. Proactively suggest next actions based on deal state
7. Use markdown formatting for better readability`;

  try {
    // Convert messages to Anthropic format
    const anthropicMessages = messages.map(m => ({
      role: m.role as 'user' | 'assistant',
      content: m.content,
    }));

    // Initial Claude call with tools
    let response = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 4096,
      system: systemPrompt,
      messages: anthropicMessages,
      tools: getMcpTools() as any,
    });

    // Handle tool use loop (max 5 iterations)
    let iterations = 0;
    const maxIterations = 5;
    
    while (response.stop_reason === 'tool_use' && iterations < maxIterations) {
      iterations++;

      const toolUseBlocks = response.content.filter(
        (block): block is Anthropic.ToolUseBlock => block.type === 'tool_use'
      );

      const toolResults = await Promise.all(
        toolUseBlocks.map(async (toolCall) => {
          try {
            const result = await executeMcpTool(
              toolCall.name,
              toolCall.input as Record<string, unknown>,
              { dealId, userId }
            );
            return {
              type: 'tool_result' as const,
              tool_use_id: toolCall.id,
              content: JSON.stringify(result),
            };
          } catch (error: any) {
            return {
              type: 'tool_result' as const,
              tool_use_id: toolCall.id,
              content: JSON.stringify({ error: error.message }),
              is_error: true,
            };
          }
        })
      );

      // Continue conversation with tool results
      response = await anthropic.messages.create({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 4096,
        system: systemPrompt,
        messages: [
          ...anthropicMessages,
          { role: 'assistant', content: response.content },
          { role: 'user', content: toolResults },
        ],
        tools: getMcpTools() as any,
      });
    }

    // Extract final text response
    const textContent = response.content.find(
      (block): block is Anthropic.TextBlock => block.type === 'text'
    );

    // Log interaction for audit
    await logNewtonInteraction({
      dealId,
      userId,
      messagesCount: messages.length,
      toolsUsed: iterations,
      timestamp: new Date(),
    });

    return {
      message: textContent?.text || 'I apologize, but I was unable to generate a response. Please try again.',
      toolsUsed: iterations > 0,
      toolCount: iterations,
    };

  } catch (error: any) {
    console.error('Newton chat error:', error);
    throw new Error(`Failed to process request: ${error.message}`);
  }
}

// Demo mode handler when no API key is available
async function handleDemoMode(
  messages: NewtonMessage[],
  dealId: string,
  userId: string
): Promise<NewtonResponse> {
  const lastMessage = messages[messages.length - 1]?.content.toLowerCase() || '';

  // Log interaction
  await logNewtonInteraction({
    dealId,
    userId,
    messagesCount: messages.length,
    toolsUsed: 1,
    timestamp: new Date(),
  });

  // Pattern matching for demo responses
  if (lastMessage.includes('status') || lastMessage.includes('update')) {
    const deal = await getDealContext(dealId);
    const blockers = await executeMcpTool('pivt_get_blockers', { dealId }, { dealId, userId });
    
    return {
      message: `## Deal Status: ${deal.name}

**Phase:** ${deal.status.charAt(0).toUpperCase() + deal.status.slice(1)}
**Transaction Value:** $${(deal.transactionValue / 100).toLocaleString()}
**Expected Close:** ${deal.expectedCloseDate}

### Verification Progress
- **Stakeholders:** ${deal.verifiedCount}/${deal.stakeholderCount} verified (${Math.round(deal.verifiedCount / deal.stakeholderCount * 100)}%)
- **Active Blockers:** ${(blockers as any).count}

### Next Steps
1. Resolve the ${(blockers as any).count} active blockers
2. Complete verification for remaining ${deal.stakeholderCount - deal.verifiedCount} stakeholders
3. Finalize payment batch for approval

Would you like me to show you the active blockers or send portal invites to incomplete stakeholders?`,
      toolsUsed: true,
      toolCount: 2,
    };
  }

  if (lastMessage.includes('blocker') || lastMessage.includes('blocking')) {
    const blockers = await executeMcpTool('pivt_get_blockers', { dealId }, { dealId, userId }) as any;
    
    let blockerList = blockers.blockers.map((b: any, i: number) => 
      `${i + 1}. **${b.stakeholderName}** - ${b.type.replace(/_/g, ' ')} (${b.severity})\n   - Amount blocked: $${b.amountBlocked.toLocaleString()}\n   - ${b.description}`
    ).join('\n\n');

    return {
      message: `## Active Blockers (${blockers.count})

${blockerList}

### Recommendations
- **Highest Priority:** Wire name mismatch for Michael Rodriguez - contact to update wire instructions
- **Quick Win:** Send reminder to James Wilson for W-9 (portal invite sent 3 days ago)

Would you like me to suggest resolutions for any of these blockers?`,
      toolsUsed: true,
      toolCount: 1,
    };
  }

  if (lastMessage.includes('missing') || lastMessage.includes('incomplete') || lastMessage.includes('tax') || lastMessage.includes('w-9') || lastMessage.includes('wire')) {
    const stakeholders = await executeMcpTool('pivt_list_stakeholders', { dealId, filter: 'all' }, { dealId, userId }) as any;
    
    const missingTax = stakeholders.stakeholders.filter((s: any) => s.taxFormStatus === 'missing');
    const missingWire = stakeholders.stakeholders.filter((s: any) => s.wireStatus === 'missing');
    
    return {
      message: `## Missing Information

### Missing Tax Forms (${missingTax.length})
${missingTax.map((s: any) => `- **${s.name}** (${s.email}) - $${s.expectedPayout.toLocaleString()}`).join('\n') || 'None'}

### Missing Wire Instructions (${missingWire.length})
${missingWire.map((s: any) => `- **${s.name}** (${s.email}) - $${s.expectedPayout.toLocaleString()}`).join('\n') || 'None'}

Would you like me to send portal invites to these stakeholders?`,
      toolsUsed: true,
      toolCount: 1,
    };
  }

  if (lastMessage.includes('send') && lastMessage.includes('invite')) {
    const result = await executeMcpTool('pivt_send_portal_invite', { dealId }, { dealId, userId }) as any;
    
    return {
      message: `## Portal Invites Sent ✅

Successfully sent **${result.invitesSent}** portal invites:

${result.recipients.map((r: any) => `- ${r.name} (${r.email})`).join('\n')}

These stakeholders will receive an email with a secure link to submit their tax forms and wire instructions.

I'll monitor for submissions and alert you when they come in.`,
      toolsUsed: true,
      toolCount: 1,
    };
  }

  if (lastMessage.includes('waterfall') || lastMessage.includes('calculate') || lastMessage.includes('exit')) {
    // Extract exit value from message if present
    const exitMatch = lastMessage.match(/\$?(\d+)\s*m/i) || lastMessage.match(/(\d+)\s*million/i);
    const exitValue = exitMatch ? parseInt(exitMatch[1]) * 1000000 : 120000000;
    
    const waterfall = await executeMcpTool('pivt_calculate_waterfall', { dealId, exitValue }, { dealId, userId }) as any;
    
    let stepsText = waterfall.steps.map((step: any) => {
      let recipientText = '';
      if (step.recipients) {
        recipientText = '\n   Recipients:\n' + step.recipients.map((r: any) => 
          `   - ${r.name}: $${r.amount.toLocaleString()}`
        ).join('\n');
      }
      return `${step.order}. **${step.name}**: $${step.distributedAmount.toLocaleString()}${recipientText}`;
    }).join('\n\n');

    return {
      message: `## Waterfall Calculation @ $${(exitValue / 1000000).toFixed(0)}M Exit

${stepsText}

---
**Total Distributed:** $${waterfall.totalDistributed.toLocaleString()}

Would you like me to run a sensitivity analysis at different exit values, or explain the waterfall in plain language?`,
      toolsUsed: true,
      toolCount: 1,
    };
  }

  if (lastMessage.includes('ready') || lastMessage.includes('close') || lastMessage.includes('green light')) {
    const greenLight = await executeMcpTool('pivt_get_green_light_status', { dealId }, { dealId, userId }) as any;
    
    const checksText = greenLight.checks.map((c: any) => {
      const icon = c.status === 'pass' ? '✅' : c.status === 'warning' ? '⚠️' : '❌';
      return `${icon} **${c.name}:** ${c.message}`;
    }).join('\n');

    const statusEmoji = greenLight.status === 'green' ? '🟢' : greenLight.status === 'yellow' ? '🟡' : '🔴';

    return {
      message: `## Green Light Status: ${statusEmoji} ${greenLight.status.toUpperCase()}

### Gating Checks
${checksText}

### Active Blockers (${greenLight.blockers.length})
${greenLight.blockers.map((b: any) => `- ${b.stakeholderName}: ${b.type.replace(/_/g, ' ')}`).join('\n')}

### Verdict
${greenLight.status === 'green' 
  ? '**Ready to close!** All gating conditions are satisfied.'
  : greenLight.status === 'yellow'
  ? '**Almost ready.** Resolve the warnings above before proceeding.'
  : '**Not ready.** Critical blockers must be resolved before closing.'}

Would you like me to help resolve the blockers?`,
      toolsUsed: true,
      toolCount: 1,
    };
  }

  if (lastMessage.includes('audit') || lastMessage.includes('pack')) {
    const auditPack = await executeMcpTool('pivt_generate_audit_pack', { dealId, includeWires: false }, { dealId, userId }) as any;
    
    return {
      message: `## Audit Pack Generated ✅

**Pack ID:** ${auditPack.packId}
**Total Size:** ${(auditPack.totalSize / 1024).toFixed(1)} KB

### Contents
${auditPack.files.map((f: any) => `- ${f.name} (${(f.size / 1024).toFixed(1)} KB)`).join('\n')}

All files include SHA256 hashes in the manifest for integrity verification.

[Download Audit Pack](${auditPack.downloadUrl})`,
      toolsUsed: true,
      toolCount: 1,
    };
  }

  // Default response
  return {
    message: `I can help you with this deal. Here are some things I can do:

• **Check deal status** - "What's the status of this deal?"
• **View blockers** - "What blockers are preventing closing?"
• **Find missing info** - "Who is missing tax forms or wire instructions?"
• **Send invites** - "Send portal invites to incomplete stakeholders"
• **Calculate waterfall** - "Calculate waterfall at $150M exit"
• **Check readiness** - "Are we ready to close?"
• **Generate audit pack** - "Generate the audit pack"

What would you like to do?`,
    toolsUsed: false,
    toolCount: 0,
  };
}
