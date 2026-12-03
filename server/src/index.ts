import { app } from './app.js';
import { env } from './config/env.js';

app.listen(env.port, '0.0.0.0', () => {
  console.log(`Voice.ai TechCare API running on http://localhost:${env.port}`);
  console.log(`MCP JSON-RPC Server ready at http://localhost:${env.port}/api/mcp`);
});
