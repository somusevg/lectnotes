import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { rateLimit } from 'express-rate-limit';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from './config/env.js';
import { databaseStatus } from './config/database.js';
import authRoutes from './routes/authRoutes.js';
import lectureRoutes from './routes/lectureRoutes.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';

const app = express();
const here = path.dirname(fileURLToPath(import.meta.url));
const frontendDist = path.resolve(here, '../../client/dist');
const allowedOrigins = new Set([env.clientUrl, ...env.corsOrigins]);

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(helmet({
  crossOriginEmbedderPolicy: false,
  crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      baseUri: ["'self'"],
      fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
      formAction: ["'self'"],
      frameAncestors: ["'none'"],
      imgSrc: ["'self'", 'data:', 'blob:'],
      objectSrc: ["'none'"],
      scriptSrc: ["'self'", "'sha256-lciMu43AjHvnY7M9BPYVP3CUh+odm2kStd2zP1SC4as='", 'https://accounts.google.com/gsi/client'],
      frameSrc: ["'self'", 'https://accounts.google.com/gsi/'],
      connectSrc: ["'self'", 'https://accounts.google.com/gsi/', 'https://oauth2.googleapis.com'],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      upgradeInsecureRequests: env.nodeEnv === 'production' ? [] : null,
    },
  },
}));
app.use((req, res, next) => {
  const origin = req.headers.origin;
  const sameOrigin = origin && origin === `${req.protocol}://${req.get('host')}`;
  if (sameOrigin || !origin || allowedOrigins.has(origin)) {
    return cors({ origin: true, credentials: true })(req, res, next);
  }
  return res.status(403).json({ error: { code: 'CORS_BLOCKED', message: 'This browser origin is not allowed.' } });
});
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));
app.use(cookieParser());

app.get('/api/health', (_req, res) => {
  const database = databaseStatus();
  res.status(database === 'connected' ? 200 : 503).json({
    status: database === 'connected' ? 'ok' : 'degraded',
    service: 'lectnotes-api',
    database,
    timestamp: new Date().toISOString(),
  });
});
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 3000,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
});
app.use('/api', apiLimiter);

app.use('/api/auth', authRoutes);
app.use('/api/lectures', lectureRoutes);

if (env.nodeEnv === 'production') {
  app.get('/robots.txt', (req, res) => {
    const origin = `${req.protocol}://${req.get('host')}`;
    res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /app\nDisallow: /lectures/\nDisallow: /login\nDisallow: /register\nSitemap: ${origin}/sitemap.xml\n`);
  });
  app.get('/sitemap.xml', (req, res) => {
    const origin = `${req.protocol}://${req.get('host')}`;
    res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${origin}/</loc><changefreq>monthly</changefreq><priority>1.0</priority></url></urlset>`);
  });
  app.use('/assets', express.static(path.join(frontendDist, 'assets'), { maxAge: '1y', immutable: true }), notFound);
  app.use(express.static(frontendDist, { index: false, maxAge: '1h' }));
  app.get(/^(?!\/api\/).*/, (req, res, next) => {
    if (req.method !== 'GET') return next();
    res.sendFile(path.join(frontendDist, 'index.html'), (error) => error && next(error));
  });
}

app.use('/api', notFound);
app.use(notFound);
app.use(errorHandler);

export default app;
