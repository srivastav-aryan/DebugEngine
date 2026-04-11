import dotenv from 'dotenv';
dotenv.config();

import app from './app';
import { connectDB } from './config/db';

const PORT = parseInt(process.env.PORT || '3000', 10);

async function start(): Promise<void> {
  await connectDB();

  app.listen(PORT, () => {
    console.log(`[server] EngineRoom running on http://localhost:${PORT}`);
    console.log(`[server] Health check: http://localhost:${PORT}/health`);
  });
}

start().catch((error) => {
  console.error('[server] Failed to start:', error);
  process.exit(1);
});
