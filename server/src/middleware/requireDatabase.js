import mongoose from 'mongoose';
import { HttpError } from '../utils/httpError.js';

export function requireDatabase(_req, _res, next) {
  if (mongoose.connection.readyState !== 1) {
    return next(new HttpError(503, 'The database is unavailable. Check MONGODB_URI and the database network access settings.', 'DATABASE_UNAVAILABLE'));
  }
  next();
}
