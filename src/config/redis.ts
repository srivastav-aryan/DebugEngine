import { createClient, RedisClientType } from 'redis';
import logger from '../utils/logger';


let redisClient: RedisClientType;

export const initRedis = async (): Promise<void> => {
  try {
    redisClient = createClient({
      url: process.env.REDIS_URI || process.env.REDIS_URL || 'redis://localhost:6379',
    });

    redisClient.on('connect', () => logger.info('redis client connected'));
    redisClient.on('ready', () =>
      logger.info('Redis client ready to listen to commands')
    );
    redisClient.on('error', (err: Error) =>
      logger.error({ err: err }, 'Redis: Connection Error')
    );
    redisClient.on('reconnecting', () => logger.warn('Redis: Reconnecting...'));

    await redisClient.connect();
  } catch (error: unknown) {
    logger.error({ err: error }, 'REDIS CLIENT DID NOT CONNECT');
  }
};

export const getRedisClient = (): RedisClientType => {
  if (!redisClient) {
    throw new Error('Redis client is not initialized. Call initRedis() first.');
  }

  return redisClient;
};
