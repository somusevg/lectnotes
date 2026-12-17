import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { googleLogin, login, logout, me, register, uploadToken } from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { requireDatabase } from '../middleware/requireDatabase.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 12,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: { code: 'AUTH_RATE_LIMITED', message: 'Too many sign-in attempts. Please wait 15 minutes.' } },
});

router.use(requireDatabase);
router.post('/google', authLimiter, asyncHandler(googleLogin));
router.post('/register', authLimiter, asyncHandler(register));
router.post('/login', authLimiter, asyncHandler(login));
router.post('/logout', asyncHandler(logout));
router.get('/upload-token', requireAuth, uploadToken);
router.get('/me', requireAuth, asyncHandler(me));

export default router;
