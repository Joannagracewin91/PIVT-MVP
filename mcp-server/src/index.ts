#!/usr/bin/env node
/**
 * PIVT MCP Server - Enterprise Edition
 * Elite-grade Model Context Protocol server for M&A deal automation
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ListResourcesRequestSchema,
  ReadResourceRequestSchema,
  ListPromptsRequestSchema,
  GetPromptRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { config } from 'dotenv';

// Import handlers
import { TOOLS, handleToolCall } from './tools/index.js';
import { RESOURCES, handleResourceRead } from './resources/manager.js';
import { PROMPTS, handlePromptGet } from './prompts/manager.js';

config();

async function main() {
  console.error('Starting PIVT MCP Server - Enterprise Edition');

  const server = new Server(
    { name: 'pivt-mcp-server', version: '1.0.0' },
    { capabilities: { tools: {}, resources: {}, prompts: {} } }
  );

  server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: TOOLS }));
  
  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    try {
      const result = await handleToolCall(name, args || {});
      return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
    } catch (error) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ error: true, message: String(error) }) }],
        isError: true
      };
    }
  });

  server.setRequestHandler(ListResourcesRequestSchema, async () => ({ resources: RESOURCES }));
  server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
    const content = await handleResourceRead(request.params.uri);
    return { contents: [{ uri: request.params.uri, mimeType: 'application/json', text: JSON.stringify(content, null, 2) }] };
  });

  server.setRequestHandler(ListPromptsRequestSchema, async () => ({ prompts: PROMPTS }));
  server.setRequestHandler(GetPromptRequestSchema, async (request) => {
    return await handlePromptGet(request.params.name, request.params.arguments || {});
  });

  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('PIVT MCP Server started - 50+ tools available');
}

main().catch(console.error);
