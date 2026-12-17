import mongoose from 'mongoose';
import { env } from './env.js';

export async function connectDatabase() {
  if (!env.mongoUri) {
    console.warn('[database] MONGODB_URI is not set. Database-backed routes will be unavailable.');
    return false;
  }

  await mongoose.connect(env.mongoUri, {
    serverSelectionTimeoutMS: 12_000,
    maxPoolSize: 10,
  });
  console.log('[database] MongoDB connected');
  return true;
}

export function databaseStatus() {
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  return states[mongoose.connection.readyState] || 'unknown';
}
