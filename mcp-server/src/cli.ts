#!/usr/bin/env node
/**
 * PIVT MCP CLI
 * Command-line interface for the PIVT MCP server
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { TOOLS, handleToolCall } from './tools/index.js';
import { RESOURCES, handleResourceRead } from './resources/manager.js';
import { PROMPTS, handlePromptGet } from './prompts/manager.js';
// import AuthMiddleware from './middleware/auth.js';
import RateLimiter from './middleware/rateLimiter.js';
import AuditLogger from './middleware/auditLogger.js';

const VERSION = '1.0.0';

// Initialize middleware
// Auth middleware available: new AuthMiddleware()
const rateLimiter = new RateLimiter({ defaultLimit: 1000, windowMs: 60000 });
const auditLogger = new AuditLogger();

// Create server
const server = new Server(
  {
    name: 'pivt-mcp-server',
    version: VERSION
  },
  {
    capabilities: {
      tools: {},
      resources: {},
      prompts: {}
    }
  }
);

// Handle tools/list
server.setRequestHandler({ method: 'tools/list' } as any, async () => {
  return { tools: TOOLS };
});

// Handle tools/call
server.setRequestHandler({ method: 'tools/call' } as any, async (request: any) => {
  const { name, arguments: args } = request.params;
  const startTime = Date.now();
  
  try {
    // Rate limiting
    const rateCheck = rateLimiter.isAllowed('default');
    if (!rateCheck.allowed) {
      throw new Error(`Rate limit exceeded. Try again in ${Math.ceil((rateCheck.resetAt - Date.now()) / 1000)} seconds.`);
    }

    // Execute tool
    const result = await handleToolCall(name, args || {});
    
    // Audit log
    auditLogger.logToolCall(name, args || {}, 'system', 'default', 'success', Date.now() - startTime);
    
    return {
      content: [{ type: 'text', text: JSON.stringify(result, null, 2) }]
    };
  } catch (error: any) {
    auditLogger.logToolCall(name, args || {}, 'system', 'default', 'failure', Date.now() - startTime, error.message);
    
    return {
      content: [{ type: 'text', text: JSON.stringify({ error: error.message }) }],
      isError: true
    };
  }
});

// Handle resources/list
server.setRequestHandler({ method: 'resources/list' } as any, async () => {
  return { resources: RESOURCES };
});

// Handle resources/read
server.setRequestHandler({ method: 'resources/read' } as any, async (request: any) => {
  const { uri } = request.params;
  
  try {
    const result = await handleResourceRead(uri);
    auditLogger.logResourceAccess(uri, 'system', 'default', 'success');
    
    return {
      contents: [{ uri, mimeType: 'application/json', text: JSON.stringify(result, null, 2) }]
    };
  } catch (error: any) {
    auditLogger.logResourceAccess(uri, 'system', 'default', 'failure');
    throw error;
  }
});

// Handle prompts/list
server.setRequestHandler({ method: 'prompts/list' } as any, async () => {
  return { prompts: PROMPTS };
});

// Handle prompts/get
server.setRequestHandler({ method: 'prompts/get' } as any, async (request: any) => {
  const { name, arguments: args } = request.params;
  return await handlePromptGet(name, args || {});
});

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error(`PIVT MCP Server v${VERSION} started`);
}

main().catch(console.error);
