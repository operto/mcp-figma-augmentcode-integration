import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import * as Figma from 'figma-js';
import { z } from 'zod';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
dotenv.config({ path: join(__dirname, '.env') });

const FIGMA_TOKEN   = process.env.FIGMA_TOKEN;
const FIGMA_FILE_ID = process.env.FIGMA_FILE_ID;

const figmaClient = Figma.Client({ personalAccessToken: FIGMA_TOKEN });
const server      = new McpServer({ name: 'figma-designs', version: '1.0.0' });

server.tool(
  'figma',
  {
    nodeId: z.string().optional().describe('Specific node ID to fetch (e.g., "1466-454176")'),
    depth: z.number().optional().describe('Depth of nodes to fetch (default: 2)')
  },
  async ({ nodeId, depth = 2 }) => {
    try {
      let result;
      if (nodeId) {
        // Fetch specific nodes
        const response = await figmaClient.fileNodes(FIGMA_FILE_ID, { ids: [nodeId] });
        result = response.data;
      } else {
        // Fetch file with limited depth to avoid "Request too large" error
        const response = await figmaClient.file(FIGMA_FILE_ID, { depth });
        result = response.data;
      }
      return {
        content: [{ type: 'text', text: JSON.stringify(result) }]
      };
    } catch (error) {
      return {
        content: [{ type: 'text', text: `Error: ${error.message}` }]
      };
    }
  }
);

const transport = new StdioServerTransport();
await server.connect(transport);
