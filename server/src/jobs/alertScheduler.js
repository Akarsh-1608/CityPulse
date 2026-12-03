import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { alertEvaluatorService } from '../services/alertEvaluatorService.js';
import { initBullAlertQueue, closeBullQueue } from './bullQueue.js';

let intervalHandle = null;

export function startAlertScheduler() {
  const minutes = Math.max(1, env.alertCheckIntervalMinutes);

  // Use BullMQ when Redis is configured and ready; otherwise use in-process interval scheduler
  const bull = initBullAlertQueue(minutes);
  if (bull) return;

  intervalHandle = setInterval(() => {
    alertEvaluatorService.evaluateAlertsForQuery({ enabled: true }).catch((err) => {
      logger.warn('Scheduled alert evaluation failed', { error: err.message });
    });
  }, minutes * 60 * 1000);

  intervalHandle.unref?.();
  logger.info(`In-process alert scheduler active (every ${minutes}m)`);
}

export async function stopAlertScheduler() {
  if (intervalHandle) {
    clearInterval(intervalHandle);
    intervalHandle = null;
  }
  await closeBullQueue();
}
