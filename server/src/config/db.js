import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from './logger.js';

let isConnected = false;

export async function connectDB(uri = env.mongodbUri) {
  if (mongoose.connection.readyState === 1) {
    isConnected = true;
    return mongoose.connection;
  }

  try {
    mongoose.set('strictQuery', true);
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    isConnected = true;
    logger.info('Connected to MongoDB');
    return mongoose.connection;
  } catch (err) {
    isConnected = false;
    logger.error('MongoDB connection failed', { error: err.message });
    throw err;
  }
}

export function getDbStatus() {
  const state = mongoose.connection.readyState;
  return {
    connected: state === 1,
    readyState: state,
  };
}

export function isDbConnected() {
  return mongoose.connection.readyState === 1 || isConnected;
}
