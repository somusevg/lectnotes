import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { HttpError } from '../utils/httpError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const SESSION_COOKIE = 'lectnote_session';
export const sessionCookieOptions = {
  httpOnly: true,
  secure: env.nodeEnv === 'production',
  // The Vercel frontend and Render API have different sites. Cross-site fetches
  // need SameSite=None; Secure, while local development remains same-site.
  sameSite: env.nodeEnv === 'production' ? 'none' : 'lax',
  path: '/',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

export const requireAuth = asyncHandler(async (req, _res, next) => {
  const token = req.cookies?.[SESSION_COOKIE] || (req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.slice(7)
    : null);
  if (!token) throw new HttpError(401, 'Please sign in to continue.', 'AUTH_REQUIRED');
  if (!env.jwtSecret) throw new HttpError(503, 'Authentication is not configured on this server.', 'AUTH_NOT_CONFIGURED');

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new HttpError(401, 'Your session has expired. Please sign in again.', 'INVALID_SESSION');
  }

  const user = await User.findById(payload.sub);
  if (!user) throw new HttpError(401, 'Your account could not be found. Please sign in again.', 'USER_NOT_FOUND');
  if (user.emailVerified !== true) {
    throw new HttpError(403, 'Verify your email with Google before continuing.', 'EMAIL_VERIFICATION_REQUIRED');
  }
  req.user = user;
  next();
});
