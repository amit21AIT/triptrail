import dns from 'dns';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';

// Ensure IPv4 is preferred globally to prevent ENETUNREACH errors on cloud/local networks
try {
  if (typeof (dns as any).setDefaultResultOrder === 'function') {
    (dns as any).setDefaultResultOrder('ipv4first');
  }
} catch {
  // Ignore on older runtimes
}
import { env } from './config/env.js';
import { apiLimiter } from './middleware/rateLimiters.js';
import { errorHandler } from './middleware/errorHandler.js';
import { authRouter } from './routes/authRoutes.js';
import { tripRouter } from './routes/tripRoutes.js';
import { aiRouter } from './routes/aiRoutes.js';
import { trackerRouter } from './routes/trackerRoutes.js';
import { analyticsRouter } from './routes/analyticsRoutes.js';
import { feedbackRouter } from './routes/feedbackRoutes.js';

const app = express();
if (env.NODE_ENV === 'production') app.set('trust proxy', 1);

// Security Headers
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }
}));

// CORS Configuration - Supports local, preview, and production domains
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (e.g. mobile apps, curl, server-to-server)
    if (!origin) return callback(null, true);
    
    let hostname = '';
    try { hostname = new URL(origin).hostname; } catch { return callback(new Error('Invalid origin')); }
    const isLocal = env.NODE_ENV === 'development' && (hostname === 'localhost' || hostname === '127.0.0.1');
    const isTripTrail = origin === 'https://triptrail.site' || origin === 'https://www.triptrail.site';
    const isAllowed = isLocal || isTripTrail || env.CORS_ORIGIN.some(allowed => allowed === origin);

    if (isAllowed) {
      return callback(null, true);
    }
    return callback(new Error('Origin not allowed by CORS'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-device-fingerprint']
}));

// Personal data and sign-in responses should never enter intermediary caches.
app.use('/api', (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});

// Body Parsing & Cookie Parsing
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(cookieParser());

// Global Rate Limiting
app.use('/api', apiLimiter);

// Health Check Endpoint
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString()
    // Note: env/version info intentionally omitted to reduce attack surface
  });
});

// Mount Routes
app.use('/api/auth', authRouter);
app.use('/api/trips', tripRouter);
app.use('/api/ai', aiRouter);
app.use('/api/tracker', trackerRouter);
app.use('/api/feedback', feedbackRouter);
app.use('/api/analytics', analyticsRouter);

// Centralized Error Handling
app.use(errorHandler);

const PORT = env.PORT;
app.listen(PORT, () => {
  console.log(`✨ Tripshala API Server running on port ${PORT} [${env.NODE_ENV}]`);
  console.log(`🔗 Health check available at http://localhost:${PORT}/api/health`);
});
