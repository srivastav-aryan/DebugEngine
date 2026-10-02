import dotenv from 'dotenv';
dotenv.config();

import app from './app';
import { connectDB } from './config/db';
import logger from './utils/logger';
import { initRedis } from './config/redis';

const PORT = parseInt(process.env.PORT || '3000', 10);

async function start(): Promise<void> {
  await connectDB();

  await initRedis()

  app.listen(PORT, () => {
    logger.info(`EngineRoom running on http://localhost:${PORT}`);
    logger.info(`Health check: http://localhost:${PORT}/health`);
  });
}

start().catch((error) => {
  logger.fatal({ err: error }, 'Failed to start server');
  process.exit(1);
});
