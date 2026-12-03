import { Queue, Worker } from 'bullmq';
import { getRedisClient } from '../config/redis.js';
import { logger } from '../config/logger.js';
import { alertEvaluatorService } from '../services/alertEvaluatorService.js';

let alertQueue = null;
let alertWorker = null;

export function initBullAlertQueue(intervalMinutes = 15) {
  const redis = getRedisClient();
  if (!redis) return null;

  try {
    const connection = redis;
    alertQueue = new Queue('citypulse-alerts', { connection });

    alertWorker = new Worker(
      'citypulse-alerts',
      async () => {
        await alertEvaluatorService.evaluateAlertsForQuery({ enabled: true });
      },
      { connection }
    );

    alertWorker.on('failed', (_job, err) => {
      logger.warn('BullMQ alert job failed', { error: err.message });
    });

    alertQueue
      .add(
        'evaluate-alerts',
        {},
        {
          repeat: { every: intervalMinutes * 60 * 1000 },
          removeOnComplete: true,
          removeOnFail: 10,
        }
      )
      .catch((err) => {
        logger.warn('Failed to schedule BullMQ repeatable alert job', { error: err.message });
      });

    logger.info(`BullMQ alert scheduler active (every ${intervalMinutes}m)`);
    return { alertQueue, alertWorker };
  } catch (err) {
    logger.warn('BullMQ initialization skipped', { error: err.message });
    return null;
  }
}

export async function closeBullQueue() {
  await alertWorker?.close().catch(() => {});
  await alertQueue?.close().catch(() => {});
}
