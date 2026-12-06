import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';

import { connectDatabase, isDatabaseConfigured } from './config/db.js';
import { isCloudinaryConfigured } from './config/cloudinary.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';

import authRoutes from './routes/authRoutes.js';
import serviceRoutes from './routes/serviceRoutes.js';
import providerRoutes from './routes/providerRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import reviewRoutes from './routes/reviewRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

const app = express();
app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

function extractOrigin(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  try {
    return new URL(rawUrl.trim()).origin;
  } catch {
    return '';
  }
}

const rawAllowedOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

const envAppOrigins = [
  extractOrigin(process.env.APP_URL),
  extractOrigin(process.env.SHARED_APP_URL),
].filter(Boolean);

const defaultDevOrigins = [
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
];

const allowedOrigins = new Set([...defaultDevOrigins, ...envAppOrigins, ...rawAllowedOrigins]);

function isOriginPermitted(req, origin) {
  if (!origin) return true;
  if (allowedOrigins.has(origin)) return true;

  if (
    process.env.ALLOW_VERCEL_PREVIEWS === 'true' &&
    /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin)
  ) {
    return true;
  }

  if (
    (process.env.ALLOW_AISTUDIO_PREVIEWS === 'true' || process.env.NODE_ENV !== 'production') &&
    /^https:\/\/ais-(dev|pre)-[a-z0-9-]+\.[a-z0-9-]+\.run\.app$/i.test(origin)
  ) {
    return true;
  }

  // Permit same-origin browser requests forwarded through Vite or reverse proxy
  try {
    const originHost = new URL(origin).host.toLowerCase();
    const forwardedHost = String(req.headers['x-forwarded-host'] || '')
      .split(',')[0]
      .trim()
      .toLowerCase();
    const reqHost = String(req.headers.host || '').trim().toLowerCase();
    if ((forwardedHost && forwardedHost === originHost) || (reqHost && reqHost === originHost)) {
      return true;
    }
  } catch {
    return false;
  }

  return false;
}

app.use(
  cors((req, callback) => {
    const origin = req.headers.origin;
    if (isOriginPermitted(req, origin)) {
      return callback(null, {
        origin: true,
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key'],
        credentials: false,
      });
    }
    const corsError = new Error('Origin not allowed by CORS policy.');
    corsError.statusCode = 403;
    return callback(corsError);
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again shortly.',
  },
});

app.get('/api/health', async (req, res) => {
  const dbConfigured = isDatabaseConfigured();
  let dbConnected = mongoose.connection.readyState === 1;

  if (dbConfigured && !dbConnected) {
    try {
      await connectDatabase();
      dbConnected = mongoose.connection.readyState === 1;
    } catch {
      dbConnected = false;
    }
  }

  res.json({
    ok: true,
    service: 'sahulat-api',
    dbConfigured,
    dbConnected,
    cloudinaryConfigured: isCloudinaryConfigured(),
    timestamp: new Date().toISOString(),
  });
});

app.get('/', (req, res) => {
  res.json({
    service: 'Sahulat Services Platform API',
    health: '/api/health',
  });
});

app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/providers', providerRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

const isDirectExecution =
  process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];

if (isDirectExecution && !process.env.VERCEL) {
  const port = Number(process.env.PORT) || 5000;
  app.listen(port, () => {
    console.log(`Sahulat API server listening on http://localhost:${port}`);
  });
}

export default app;
