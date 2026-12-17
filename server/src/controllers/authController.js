import { OAuth2Client } from 'google-auth-library';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { SESSION_COOKIE, sessionCookieOptions } from '../middleware/auth.js';
import { HttpError } from '../utils/httpError.js';

const googleClient = new OAuth2Client();

const googleSchema = z.object({
  credential: z.string().min(1, 'Google credential is required.'),
});

function setSession(user, res) {
  if (!env.jwtSecret || env.jwtSecret.length < 32) {
    throw new HttpError(503, 'Authentication is not configured. Set a JWT_SECRET with at least 32 characters.', 'AUTH_NOT_CONFIGURED');
  }
  const token = jwt.sign({ sub: user.id }, env.jwtSecret, { expiresIn: '7d' });
  res.cookie(SESSION_COOKIE, token, sessionCookieOptions);
}

function googleDisplayName(value, email) {
  return String(value || email.split('@')[0]).trim().slice(0, 60).trim() || 'Google user';
}

export async function googleLogin(req, res) {
  if (!env.googleClientId) {
    throw new HttpError(503, 'Google sign-in is not configured.', 'GOOGLE_AUTH_NOT_CONFIGURED');
  }

  const { credential } = googleSchema.parse(req.body);
  let ticket;

  try {
    ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: env.googleClientId,
    });
  } catch {
    throw new HttpError(401, 'Google sign-in verification failed.', 'GOOGLE_AUTH_INVALID');
  }

  const payload = ticket.getPayload();
  if (!payload?.sub || !payload.email || payload.email_verified !== true) {
    throw new HttpError(401, 'Google account could not be verified.', 'GOOGLE_AUTH_INVALID');
  }

  const email = payload.email.toLowerCase().trim();
  let user = await User.findOne({ googleId: payload.sub });

  if (!user) {
    const existing = await User.findOne({ email });
    if (existing) {
      // Retire any legacy password hash after Google proves control of the
      // address, preserving the account's lectures without retaining weak auth.
      if (existing.googleId) {
        throw new HttpError(409, 'This email is already linked to a different Google account.', 'GOOGLE_ACCOUNT_CONFLICT');
      }
      user = await User.findByIdAndUpdate(existing._id, { $set: { googleId: payload.sub, authProvider: 'google', emailVerified: true }, $unset: { passwordHash: 1 } }, { new: true });
    } else {
      try {
        user = await User.create({
          name: googleDisplayName(payload.name, email),
          email,
          googleId: payload.sub,
          authProvider: 'google',
          emailVerified: true,
        });
      } catch (error) {
        if (error.code === 11000) {
          user = await User.findOne({ googleId: payload.sub });
        }
        if (!user) throw error;
      }
    }
  }

  if (!user) throw new HttpError(401, 'Google sign-in could not be completed. Please try again.', 'GOOGLE_AUTH_INVALID');
  if (user.emailVerified !== true) {
    user.emailVerified = true;
    await user.save();
  }
  setSession(user, res);
  res.json({ user: user.toJSON() });
}

export async function register() {
  throw new HttpError(410, 'Password sign-up is disabled. Continue with Google using an account with a verified email address.', 'EMAIL_VERIFICATION_REQUIRED');
}

export async function login() {
  throw new HttpError(410, 'Password sign-in is disabled. Continue with Google using the verified email linked to your account.', 'EMAIL_VERIFICATION_REQUIRED');
}

export function logout(_req, res) {
  res.clearCookie(SESSION_COOKIE, { ...sessionCookieOptions, maxAge: undefined });
  res.json({ message: 'Signed out successfully.' });
}

export function me(req, res) {
  res.json({ user: req.user.toJSON() });
}
