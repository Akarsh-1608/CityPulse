import mongoose from 'mongoose';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { initRedis } from './config/redis.js';
import { logger } from './config/logger.js';
import { startAlertScheduler, stopAlertScheduler } from './jobs/alertScheduler.js';
import { createApp } from './app.js';

async function bootstrap() {
  try {
    await connectDB();
  } catch (err) {
    logger.warn(
      'Starting server without active MongoDB connection. Public weather/AQI/map endpoints remain available; auth & persistence routes require MongoDB.',
      { reason: err.message }
    );
  }

  initRedis();
  startAlertScheduler();

  const app = createApp();
  const server = app.listen(env.port, () => {
    logger.info(`CityPulse API listening on http://localhost:${env.port}`);
  });

  const shutdown = async (signal) => {
    logger.info(`Received ${signal}, shutting down gracefully...`);
    await stopAlertScheduler();
    server.close(async () => {
      await mongoose.disconnect().catch(() => {});
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap();
