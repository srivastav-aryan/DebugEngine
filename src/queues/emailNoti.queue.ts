import { Queue } from 'bullmq';
import logger from '../utils/logger';

export const EMAIL_QUEUE_NAME = 'emailQueue';

export interface emailJobQueueData {
  orderId: string;
  userId: string;
  correlationId: string;
  traceHeaders?: Record<string, string>;
}

const redisUrl = new URL(
  process.env.REDIS_URL || process.env.REDIS_URI || 'redis://localhost:6379'
);

export const emailQueue = new Queue<emailJobQueueData>(EMAIL_QUEUE_NAME, {
  connection: {
    host: redisUrl.hostname || 'localhost',
    port: parseInt(redisUrl.port || '6379', 10),
    username: redisUrl.username || undefined,
    password: redisUrl.password || undefined,
  },
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 1000,
    },
    removeOnComplete: 100,
    removeOnFail: 200,
  },
});

emailQueue.on('error', (err: Error) => {
  logger.error({ err }, 'Notification queue internal error');
});

logger.info(`Notification queue initialized: ${EMAIL_QUEUE_NAME}`);
