/**
 * PIVT MCP Prompts Manager
 * Pre-built prompts for common M&A deal workflows
 */

import { handleToolCall } from '../tools/index.js';

export const PROMPTS = [
  {
    name: 'analyze_deal',
    description: 'Comprehensive deal analysis with status, blockers, and recommendations',
    arguments: [{ name: 'dealId', description: 'The deal ID to analyze', required: true }]
  },
  {
    name: 'calculate_payout',
    description: 'Calculate and explain payout for a stakeholder at a given exit value',
    arguments: [
      { name: 'dealId', description: 'The deal ID', required: true },
      { name: 'stakeholderId', description: 'The stakeholder ID', required: true },
      { name: 'exitValue', description: 'The exit value to calculate', required: true }
    ]
  },
  {
    name: 'review_cap_table',
    description: 'Review cap table for issues and discrepancies',
    arguments: [{ name: 'dealId', description: 'The deal ID', required: true }]
  },
  {
    name: 'prepare_closing',
    description: 'Generate closing checklist and identify remaining items',
    arguments: [{ name: 'dealId', description: 'The deal ID', required: true }]
  },
  {
    name: 'explain_waterfall',
    description: 'Plain language waterfall explanation',
    arguments: [
      { name: 'dealId', description: 'The deal ID', required: true },
      { name: 'exitValue', description: 'The exit value', required: true }
    ]
  },
  {
    name: 'resolve_blockers',
    description: 'Get recommendations for resolving all active blockers',
    arguments: [{ name: 'dealId', description: 'The deal ID', required: true }]
  },
  {
    name: 'sensitivity_report',
    description: 'Generate sensitivity analysis report across exit values',
    arguments: [
      { name: 'dealId', description: 'The deal ID', required: true },
      { name: 'minExitValue', description: 'Minimum exit value', required: true },
      { name: 'maxExitValue', description: 'Maximum exit value', required: true }
    ]
  }
];

export async function handlePromptGet(name: string, args: Record<string, string>): Promise<any> {
  switch (name) {
    case 'analyze_deal': {
      const deal = await handleToolCall('pivt_get_deal', { dealId: args.dealId, includeMetrics: true, includeBlockers: true });
      const blockers = await handleToolCall('pivt_get_blockers', { dealId: args.dealId });
      const greenLight = await handleToolCall('pivt_get_green_light_status', { dealId: args.dealId });
      
      return {
        description: `Analyze ${deal.name} and provide insights`,
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: `Please analyze this M&A deal and provide insights:

**Deal:** ${deal.name}
**Status:** ${deal.status}
**Value:** $${(deal.dealValue / 1000000).toFixed(0)}M
**Target:** ${deal.targetCompany}
**Acquirer:** ${deal.acquirer}
**Expected Close:** ${deal.expectedCloseDate}

**Metrics:**
- Stakeholders Verified: ${deal.metrics.stakeholdersVerified}/${deal.metrics.stakeholdersTotal}
- Documents Processed: ${deal.metrics.documentsProcessed}
- Active Blockers: ${blockers.total}
- Total Amount Blocked: $${(blockers.totalAmountBlocked / 1000000).toFixed(2)}M

**Green Light Status:** ${greenLight.status.toUpperCase()}

**Active Blockers:**
${blockers.blockers.map((b: any) => `- ${b.stakeholderName}: ${b.type} ($${(b.amountBlocked / 1000000).toFixed(2)}M blocked)`).join('\n')}

Please provide:
1. Overall deal health assessment
2. Key risks and concerns
3. Recommended actions to move toward closing
4. Timeline assessment`
            }
          }
        ]
      };
    }

    case 'calculate_payout': {
      const stakeholder = await handleToolCall('pivt_get_stakeholder', { stakeholderId: args.stakeholderId });
      // Fetch payout data for context
      await handleToolCall('pivt_get_stakeholder_payout', { 
        dealId: args.dealId, 
        stakeholderId: args.stakeholderId, 
        exitValue: parseFloat(args.exitValue) 
      });
      
      return {
        description: `Calculate payout for ${stakeholder.legalName}`,
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: `Calculate and explain the payout for this stakeholder:

**Stakeholder:** ${stakeholder.legalName}
**Type:** ${stakeholder.type}
**Total Shares:** ${stakeholder.totalShares.toLocaleString()}
**Ownership:** ${stakeholder.ownershipPercent}%
**Exit Value:** $${(parseFloat(args.exitValue) / 1000000).toFixed(0)}M

Please calculate:
1. Total expected payout
2. Per-share amount
3. Breakdown by share class (if applicable)
4. How the waterfall affects their payout
5. Comparison to pro-rata ownership`
            }
          }
        ]
      };
    }

    case 'review_cap_table': {
      const capTable = await handleToolCall('pivt_get_cap_table', { dealId: args.dealId, fullyDiluted: true });
      
      return {
        description: 'Review cap table for issues',
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: `Please review this cap table for issues and discrepancies:

**Total Shares:** ${capTable.totalShares.toLocaleString()}
**Share Classes:** ${capTable.shareClasses.length}
**Stakeholders:** ${capTable.stakeholders.length}

**Share Classes:**
${capTable.shareClasses.map((sc: any) => `- ${sc.name}: ${sc.totalShares.toLocaleString()} shares (${sc.percentOfTotal})`).join('\n')}

**Top Stakeholders:**
${capTable.stakeholders.slice(0, 10).map((sh: any) => `- ${sh.name} (${sh.type}): ${sh.shares.toLocaleString()} shares (${sh.ownership})`).join('\n')}

**Summary:**
- Total Liquidation Preference: $${(capTable.summary.totalLiquidationPreference / 1000000).toFixed(2)}M
- Common Shares: ${capTable.summary.commonShares.toLocaleString()}
- Preferred Shares: ${capTable.summary.preferredShares.toLocaleString()}

Please identify:
1. Any potential issues or discrepancies
2. Unusual ownership structures
3. Verification status concerns
4. Recommendations for cleanup`
            }
          }
        ]
      };
    }

    case 'prepare_closing': {
      const deal = await handleToolCall('pivt_get_deal', { dealId: args.dealId, includeMetrics: true, includeBlockers: true });
      const blockers = await handleToolCall('pivt_get_blockers', { dealId: args.dealId });
      const greenLight = await handleToolCall('pivt_get_green_light_status', { dealId: args.dealId });
      
      return {
        description: 'Prepare closing checklist',
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: `Generate a closing checklist for this deal:

**Deal:** ${deal.name}
**Current Phase:** ${deal.status}
**Expected Close:** ${deal.expectedCloseDate}
**Green Light:** ${greenLight.status.toUpperCase()}

**Verification Status:**
${greenLight.checks.map((c: any) => `- ${c.name}: ${c.status.toUpperCase()} - ${c.message}`).join('\n')}

**Active Blockers (${blockers.total}):**
${blockers.blockers.map((b: any) => `- ${b.stakeholderName}: ${b.type} (${b.severity})`).join('\n')}

Please provide:
1. Complete closing checklist with status
2. Items that must be resolved before closing
3. Recommended timeline to close
4. Risk assessment for the close date
5. Contingency recommendations`
            }
          }
        ]
      };
    }

    case 'explain_waterfall': {
      const explanation = await handleToolCall('pivt_explain_waterfall', { 
        dealId: args.dealId, 
        exitValue: parseFloat(args.exitValue) 
      });
      
      return {
        description: 'Explain waterfall in plain language',
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: `Please explain this waterfall calculation in plain language that a non-finance person can understand:

${explanation.explanation}

**Stakeholder Payouts:**
${explanation.stakeholderPayouts.map((p: any) => `- ${p.name}: $${(p.totalPayout / 1000000).toFixed(2)}M`).join('\n')}

Please explain:
1. Why each stakeholder receives their specific amount
2. What "liquidation preference" means in simple terms
3. How the waterfall protects investors
4. What would change at different exit values`
            }
          }
        ]
      };
    }

    case 'resolve_blockers': {
      const blockers = await handleToolCall('pivt_get_blockers', { dealId: args.dealId });
      
      const suggestions = await Promise.all(
        blockers.blockers.slice(0, 5).map((b: any) => 
          handleToolCall('pivt_suggest_resolution', { blockerId: b.id })
        )
      );
      
      return {
        description: 'Get blocker resolution recommendations',
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: `Help me resolve these blockers:

**Active Blockers:**
${blockers.blockers.map((b: any, i: number) => `
${i + 1}. **${b.stakeholderName}** - ${b.type}
   Severity: ${b.severity}
   Amount Blocked: $${(b.amountBlocked / 1000000).toFixed(2)}M
   Suggestions: ${suggestions[i]?.suggestions?.map((s: any) => s.action).join('; ') || 'N/A'}
`).join('\n')}

Please provide:
1. Priority order for resolution
2. Step-by-step resolution plan for each blocker
3. Estimated time to resolve
4. Who should be contacted
5. Any automated actions available`
            }
          }
        ]
      };
    }

    case 'sensitivity_report': {
      const analysis = await handleToolCall('pivt_sensitivity_analysis', {
        dealId: args.dealId,
        minExitValue: parseFloat(args.minExitValue),
        maxExitValue: parseFloat(args.maxExitValue),
        steps: 5
      });
      
      return {
        description: 'Generate sensitivity analysis report',
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: `Generate a sensitivity analysis report for this deal:

**Exit Value Range:** $${(parseFloat(args.minExitValue) / 1000000).toFixed(0)}M - $${(parseFloat(args.maxExitValue) / 1000000).toFixed(0)}M

**Analysis Results:**
${analysis.results.map((r: any) => `
Exit Value: $${(r.exitValue / 1000000).toFixed(0)}M
${r.stakeholderPayouts.map((p: any) => `  - ${p.name}: $${(p.totalPayout / 1000000).toFixed(2)}M`).join('\n')}
`).join('\n')}

Please provide:
1. Key insights from the sensitivity analysis
2. Breakeven points for each stakeholder class
3. Exit value where common shareholders start receiving meaningful proceeds
4. Risk assessment at different exit values
5. Recommendations for stakeholder communications`
            }
          }
        ]
      };
    }

    default:
      throw new Error(`Unknown prompt: ${name}`);
  }
}
