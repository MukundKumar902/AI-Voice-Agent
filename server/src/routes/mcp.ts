import { Router } from 'express';
import { executeTechCareTool, TECHCARE_MCP_TOOLS } from '../lib/techcareTools.js';

export const mcpRouter = Router();

mcpRouter.get('/tools', (_req, res) => {
  res.json({
    protocol: 'MCP/2025-03-26',
    serverName: 'techcare-service-desk-mcp',
    tools: TECHCARE_MCP_TOOLS,
  });
});

// JSON-RPC 2.0 MCP endpoint (initialize, tools/list, tools/call)
mcpRouter.post('/', async (req, res) => {
  const { jsonrpc, id, method, params } = req.body ?? {};
  if (jsonrpc !== '2.0' || !method) {
    res.status(400).json({
      jsonrpc: '2.0',
      id: id ?? null,
      error: { code: -32600, message: 'Invalid JSON-RPC 2.0 MCP request' },
    });
    return;
  }

  if (method === 'initialize') {
    res.json({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2025-03-26',
        serverInfo: { name: 'techcare-service-desk-mcp', version: '1.0.0' },
        capabilities: { tools: {} },
      },
    });
    return;
  }

  if (method === 'tools/list') {
    res.json({
      jsonrpc: '2.0',
      id,
      result: { tools: TECHCARE_MCP_TOOLS },
    });
    return;
  }

  if (method === 'tools/call') {
    const toolName = String(params?.name || '');
    const args = (params?.arguments ?? {}) as Record<string, unknown>;
    const chaos = (params?.chaos ?? {}) as Record<string, unknown>;
    const { result, trace } = await executeTechCareTool(toolName, args, chaos);
    res.json({
      jsonrpc: '2.0',
      id,
      result: {
        content: [{ type: 'text', text: JSON.stringify(result) }],
        isError: !trace.ok,
        structuredContent: result,
        trace,
      },
    });
    return;
  }

  res.status(404).json({
    jsonrpc: '2.0',
    id,
    error: { code: -32601, message: `Method not found: ${method}` },
  });
});
