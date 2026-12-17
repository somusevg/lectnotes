import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(here, '../../.env') });
dotenv.config({ path: path.resolve(here, '../../../.env') });

function originOf(value) {
  try {
    return new URL(value).origin;
  } catch {
    return '';
  }
}

const configuredClientUrl = process.env.CLIENT_URL?.trim() || 'http://localhost:5173';

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  clientUrl: originOf(configuredClientUrl),
  corsOrigins: (process.env.CORS_ORIGINS || '').split(',').map((value) => originOf(value.trim())).filter(Boolean),
  mongoUri: process.env.MONGODB_URI || '',
  jwtSecret: process.env.JWT_SECRET || '',
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
  maxAudioMb: Math.min(Math.max(Number(process.env.MAX_AUDIO_MB) || 200, 1), 500),
  dailyQuota: Number(process.env.DAILY_QUOTA) || 10,
};

export function assertProductionConfig() {
  if (env.nodeEnv === 'production') {
    if (!env.mongoUri) throw new Error('MONGODB_URI is required in production.');
    if (!env.jwtSecret || env.jwtSecret.length < 32) {
      throw new Error('JWT_SECRET must be at least 32 characters in production.');
    }
    if (!env.geminiApiKey) throw new Error('GEMINI_API_KEY is required in production.');
    if (!env.googleClientId) throw new Error('GOOGLE_CLIENT_ID is required in production.');
    if (!env.clientUrl || !env.clientUrl.startsWith('https://')) {
      throw new Error('CLIENT_URL must be the HTTPS origin of the production frontend.');
    }
    if (env.corsOrigins.some((origin) => !origin.startsWith('https://'))) {
      throw new Error('CORS_ORIGINS may contain only HTTPS origins in production.');
    }
  }
}
