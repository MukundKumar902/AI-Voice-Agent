import cors from 'cors';
import express from 'express';
import { capabilities, env } from './config/env.js';
import { authRouter } from './routes/auth.js';
import { billingRouter } from './routes/billing.js';
import { mcpRouter } from './routes/mcp.js';
import { techcareRouter } from './routes/techcare.js';
import { voiceRouter } from './routes/voice.js';
import { workspaceRouter } from './routes/workspace.js';

const app = express();

app.use(
  cors({
    origin: [
      env.frontendUrl,
      'http://localhost:5173',
      'http://127.0.0.1:5173',
      /^http:\/\/(192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+):5173$/,
    ],
    credentials: true,
  })
);

app.use(
  express.json({
    limit: '8mb',
    verify: (req, _res, buf) => {
      (req as express.Request & { rawBody?: Buffer }).rawBody = buf;
    },
  })
);

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'Voice.ai — TechCare Service Desk API',
    mode: capabilities.supabase ? 'supabase-postgres' : 'local-json-store',
    integrations: capabilities,
    mcpEndpoint: '/api/mcp',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRouter);
app.use('/api/voice', voiceRouter);
app.use('/api/billing', billingRouter);
app.use('/api/mcp', mcpRouter);
app.use('/api/techcare', techcareRouter);
app.use('/api', workspaceRouter);

app.listen(env.port, '0.0.0.0', () => {
  console.log(`Voice.ai TechCare API running on http://localhost:${env.port}`);
  console.log(`MCP JSON-RPC Server ready at http://localhost:${env.port}/api/mcp`);
});
