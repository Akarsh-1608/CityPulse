import Redis from 'ioredis';
import { env } from './env.js';
import { logger } from './logger.js';

let redisClient = null;
let redisReady = false;

export function initRedis() {
  if (!env.redisUrl) {
    logger.info('REDIS_URL not set — using in-memory TTL cache fallback');
    return null;
  }

  try {
    redisClient = new Redis(env.redisUrl, {
      maxRetriesPerRequest: 2,
      lazyConnect: true,
      enableOfflineQueue: false,
      retryStrategy: (times) => (times > 3 ? null : Math.min(times * 200, 1000)),
    });

    redisClient.on('ready', () => {
      redisReady = true;
      logger.info('Redis cache connected');
    });

    redisClient.on('error', (err) => {
      redisReady = false;
      logger.warn('Redis error — falling back to in-memory cache', { error: err.message });
    });

    redisClient.connect().catch(() => {
      redisReady = false;
    });

    return redisClient;
  } catch (err) {
    logger.warn('Redis initialization failed — using in-memory fallback', { error: err.message });
    return null;
  }
}

export function getRedisClient() {
  return redisReady ? redisClient : null;
}
