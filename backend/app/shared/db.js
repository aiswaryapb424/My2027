import mongoose from 'mongoose';
import { env } from '../config.js';

/**
 * Strip any embedded MongoDB credentials (mongodb://user:pass@ or mongodb+srv://user:pass@)
 * from log messages so secrets are never exposed in logs.
 */
const sanitizeErrorMessage = (message) => {
  if (!message) return 'Unknown database connection error';
  return String(message).replace(/(mongodb(?:\+srv)?:\/\/)([^:@\s]+):([^@\s]+)@/gi, '$1***:***@');
};

export const connectDB = async () => {
  if (!env.MONGODB_URI) {
    throw new Error('MONGODB_URI is not configured in backend/.env');
  }

  mongoose.connection.on('error', (err) => {
    console.error(`[MongoDB] Runtime connection error: ${sanitizeErrorMessage(err.message)}`);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[MongoDB] Connection lost. Waiting to reconnect...');
  });

  mongoose.connection.on('reconnected', () => {
    console.log('[MongoDB] Reconnected successfully.');
  });

  try {
    const conn = await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
    });
    console.log(
      `[MongoDB] Connected successfully to host "${conn.connection.host}" (database: "${conn.connection.name}")`
    );
    return conn;
  } catch (error) {
    console.error(`[MongoDB] Connection failed: ${sanitizeErrorMessage(error.message)}`);
    throw error;
  }
};
