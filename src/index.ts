#!/usr/bin/env node
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { GoogleFlowClient } from './google/client.js';
import { TOOLS } from './tools/definitions.js';
import { handleToolCall } from './tools/handlers.js';

dotenv.config();

const client = new GoogleFlowClient();

const server = new Server(
  {
    name: 'mcp-flow-google',
    version: '1.1.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Register list tools handler
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: TOOLS,
  };
});

// Register call tool handler
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  try {
    return await handleToolCall(name, args || {}, client);
  } catch (error: any) {
    return {
      content: [
        {
          type: 'text',
          text: `Error executing tool ${name}: ${error.message}`,
        },
      ],
      isError: true,
    };
  }
});

async function runStdio() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Google Flow MCP Server running on stdio');
}

import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runHttp(port: number) {
  const app = express();
  app.use(cors());
  app.use(express.json());

  // Serve static Dashboard web UI
  const dashboardPath = path.join(__dirname, 'dashboard');
  app.use(express.static(dashboardPath));

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', server: 'mcp-flow-google', version: '1.1.0' });
  });

  app.get('/mcp/tools', async (_req, res) => {
    res.json({ tools: TOOLS });
  });

  app.post('/mcp/call', async (req, res) => {
    const { name, arguments: args } = req.body;
    try {
      const result = await handleToolCall(name, args || {}, client);
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.listen(port, () => {
    console.error(`Google Flow MCP Server & Dashboard running at http://localhost:${port}`);
  });
}

const transportMode = (process.env.TRANSPORT || 'stdio').toLowerCase();
const port = parseInt(process.env.PORT || '3000', 10);

if (transportMode === 'http') {
  runHttp(port);
} else {
  runStdio();
}
