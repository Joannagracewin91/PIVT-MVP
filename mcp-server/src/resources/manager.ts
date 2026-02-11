/**
 * PIVT MCP Resources Manager
 * Provides read-only access to deal data through MCP resources
 */

import { handleToolCall } from '../tools/index.js';

export const RESOURCES = [
  { uri: 'pivt://deals', name: 'All Deals', description: 'List of all accessible deals', mimeType: 'application/json' },
  { uri: 'pivt://deal/{dealId}', name: 'Deal Details', description: 'Full deal details with metrics', mimeType: 'application/json' },
  { uri: 'pivt://deal/{dealId}/cap-table', name: 'Cap Table', description: 'Full cap table for a deal', mimeType: 'application/json' },
  { uri: 'pivt://deal/{dealId}/waterfall', name: 'Waterfall', description: 'Current waterfall calculation', mimeType: 'application/json' },
  { uri: 'pivt://deal/{dealId}/stakeholders', name: 'Stakeholders', description: 'All stakeholders for a deal', mimeType: 'application/json' },
  { uri: 'pivt://deal/{dealId}/documents', name: 'Documents', description: 'All documents for a deal', mimeType: 'application/json' },
  { uri: 'pivt://deal/{dealId}/blockers', name: 'Blockers', description: 'Active blockers for a deal', mimeType: 'application/json' },
  { uri: 'pivt://deal/{dealId}/audit-log', name: 'Audit Log', description: 'Audit log for a deal', mimeType: 'application/json' },
  { uri: 'pivt://deal/{dealId}/green-light', name: 'Green Light Status', description: 'Deal readiness status', mimeType: 'application/json' }
];

export async function handleResourceRead(uri: string): Promise<any> {
  // Parse the URI
  const dealsMatch = uri.match(/^pivt:\/\/deals$/);
  const dealMatch = uri.match(/^pivt:\/\/deal\/([^/]+)$/);
  const dealSubMatch = uri.match(/^pivt:\/\/deal\/([^/]+)\/(.+)$/);

  if (dealsMatch) {
    return await handleToolCall('pivt_list_deals', {});
  }

  if (dealMatch) {
    const dealId = dealMatch[1];
    return await handleToolCall('pivt_get_deal', { dealId, includeMetrics: true, includeBlockers: true });
  }

  if (dealSubMatch) {
    const dealId = dealSubMatch[1];
    const subResource = dealSubMatch[2];

    switch (subResource) {
      case 'cap-table':
        return await handleToolCall('pivt_get_cap_table', { dealId, fullyDiluted: true });
      case 'waterfall':
        return await handleToolCall('pivt_calculate_waterfall', { dealId, exitValue: 120000000 });
      case 'stakeholders':
        return await handleToolCall('pivt_list_stakeholders', { dealId });
      case 'documents':
        return await handleToolCall('pivt_list_documents', { dealId });
      case 'blockers':
        return await handleToolCall('pivt_get_blockers', { dealId });
      case 'audit-log':
        return await handleToolCall('pivt_get_audit_log', { dealId });
      case 'green-light':
        return await handleToolCall('pivt_get_green_light_status', { dealId });
      default:
        throw new Error(`Unknown resource: ${uri}`);
    }
  }

  throw new Error(`Unknown resource URI: ${uri}`);
}
