import cors from 'cors';
import express from 'express';
import { capabilities, env } from './config/env.js';
import { authRouter } from './routes/auth.js';
import { billingRouter } from './routes/billing.js';
import { voiceRouter } from './routes/voice.js';
import { workspaceRouter } from './routes/workspace.js';

const app = express();

app.use(
  cors({
    origin: [env.frontendUrl, 'http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true,
  })
);

// Preserve raw body for Razorpay webhook signature verification
app.use(
  express.json({
    limit: '2mb',
    verify: (req, _res, buf) => {
      (req as express.Request & { rawBody?: Buffer }).rawBody = buf;
    },
  })
);

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'Voice.ai Backend API',
    mode: capabilities.supabase ? 'supabase-postgres' : 'local-json-store',
    integrations: capabilities,
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRouter);
app.use('/api/voice', voiceRouter);
app.use('/api/billing', billingRouter);
app.use('/api', workspaceRouter);

app.listen(env.port, () => {
  console.log(`Voice.ai API running on http://localhost:${env.port}`);
  console.log(`Storage: ${capabilities.supabase ? 'Supabase Postgres' : 'Local JSON Fallback (server/data/db.json)'}`);
  console.log(`AI Brain: ${capabilities.gemini ? 'Google Gemini Live' : 'Demo Mode (set GEMINI_API_KEY in .env)'}`);
  console.log(`Billing: ${capabilities.razorpay ? 'Razorpay Live/Test Keys' : 'Demo Checkout Mode'}`);
});
