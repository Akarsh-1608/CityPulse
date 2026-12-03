import { env } from './env.js';

function format(level, message, meta) {
  const ts = new Date().toISOString();
  const base = `[${ts}] [${level.toUpperCase()}] ${message}`;
  if (meta && Object.keys(meta).length > 0) {
    return `${base} ${JSON.stringify(meta)}`;
  }
  return base;
}

export const logger = {
  info(message, meta) {
    if (env.nodeEnv !== 'test') {
      console.log(format('info', message, meta));
    }
  },
  warn(message, meta) {
    if (env.nodeEnv !== 'test') {
      console.warn(format('warn', message, meta));
    }
  },
  error(message, meta) {
    console.error(format('error', message, meta));
  },
};
