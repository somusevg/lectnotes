import mongoose from 'mongoose';
import { Lecture } from './models/Lecture.js';
import app from './app.js';
import { connectDatabase } from './config/database.js';
import { assertProductionConfig, env } from './config/env.js';

async function start() {
  assertProductionConfig();
  try {
    if (await connectDatabase()) await Lecture.updateMany({ status: 'processing' }, { status: 'failed', error: 'Server restarted. Please retry or upload again.' });
  } catch (error) {
    console.error('[database] Connection failed:', error.message);
    if (env.nodeEnv === 'production') process.exit(1);
  }

  const server = app.listen(env.port, '0.0.0.0', () => {
    console.log(`[server] LectNotes listening on 0.0.0.0:${env.port} (${env.nodeEnv})`);
  });

  const shutdown = (signal) => {
    console.log(`[server] ${signal} received; shutting down`);
    server.close(async () => { await mongoose.disconnect(); process.exit(0); });
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

process.on('unhandledRejection', (error) => console.error('[unhandled]', error));

start().catch((error) => {
  console.error('[server] Startup failed:', error);
  process.exit(1);
});
