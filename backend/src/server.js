import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import fileUpload from 'express-fileupload';
import rateLimit from 'express-rate-limit';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import cron from 'node-cron';
import path from 'path';
import { fileURLToPath } from 'url';
import * as Sentry from '@sentry/node';
import authRoutes from './routes/authRoutes.js';
import plantRoutes from './routes/plantRoutes.js';
import weatherRoutes from './routes/weatherRoutes.js';
import cronRoutes from './routes/cronRoutes.js';
import recommendationRoutes from './routes/recommendationRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import { adjustWateringSchedules } from './jobs/scheduleAdjuster.js';
import swaggerUi from 'swagger-ui-express';
import { swaggerSpec } from './config/swagger.js';
import prisma from './config/database.js';
import { logger } from './utils/logger.js';

dotenv.config();

// Initialize Sentry (only if DSN is configured)
if (process.env.SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.NODE_ENV || 'development',
    tracesSampleRate: 0.1,
  });
}

const app = express();
const PORT = process.env.PORT || 5000;

// Trust proxy (Railway, Vercel, etc. run behind a reverse proxy)
app.set('trust proxy', 1);

// Security headers
app.use(helmet());

// Middleware
const allowedOrigins = [
  process.env.FRONTEND_URL || 'http://localhost:3000',
  process.env.STAGING_FRONTEND_URL,
  'http://localhost:5000',
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    // Allow same-origin requests (no origin header) and configured origins
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(cookieParser());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(morgan('short', {
  stream: { write: (msg) => logger.info(msg.trim(), { type: 'http' }) },
}));
app.use(fileUpload({
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
  abortOnLimit: true,
  useTempFiles: false,
}));

// Rate limiting for auth endpoints (disabled in test environment)
if (process.env.NODE_ENV !== 'test') {
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 10,
    message: { error: 'Too many attempts, please try again later' },
    standardHeaders: true,
    legacyHeaders: false,
  });

  const registerLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    message: { error: 'Too many registration attempts, please try again later' },
    standardHeaders: true,
    legacyHeaders: false,
  });

  app.use('/api/auth/login', authLimiter);
  app.use('/api/auth/register', registerLimiter);
  app.use('/api/auth/resend-verification', rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 3,
    message: { error: 'Too many verification requests, please try again later' },
    standardHeaders: true,
    legacyHeaders: false,
  }));
}

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/plants', plantRoutes);
app.use('/api/weather', weatherRoutes);
app.use('/api/cron', cronRoutes);
app.use('/api/recommendations', recommendationRoutes);
app.use('/api/notifications', notificationRoutes);

// API documentation (served unless explicitly disabled)
if (process.env.DISABLE_API_DOCS !== 'true') {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
    customSiteTitle: 'Plant Care API Docs',
  }));
}

// Health check
app.get('/health', async (req, res) => {
  const dbHealthy = await prisma.$queryRaw`SELECT 1`.then(() => true).catch(() => false);
  const status = dbHealthy ? 'OK' : 'DEGRADED';
  res.status(dbHealthy ? 200 : 503).json({
    status,
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    database: dbHealthy ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
  });
});

// Serve frontend static files in production
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendDist = path.join(__dirname, '..', '..', 'frontend', 'dist');

if (process.env.NODE_ENV === 'production') {
  // Hashed assets (JS/CSS) — cache forever (Vite adds content hashes)
  app.use('/assets', express.static(path.join(frontendDist, 'assets'), {
    maxAge: '1y',
    immutable: true,
  }));

  // Everything else (non-hashed static files) — short cache
  app.use(express.static(frontendDist, {
    maxAge: '1h',
    setHeaders: (res, filePath) => {
      // index.html and service-worker.js should never be cached
      if (filePath.endsWith('.html') || filePath.endsWith('service-worker.js')) {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      }
    },
  }));

  // SPA fallback — serve index.html for all non-API routes (no-cache)
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) {
      return next();
    }
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
}

// Sentry error handler (must be before custom error handler)
if (process.env.SENTRY_DSN) {
  Sentry.setupExpressErrorHandler(app);
}

// Error handling
app.use((err, req, res, _next) => {
  logger.error(err.message, { stack: err.stack });
  res.status(500).json({ error: 'Something went wrong!' });
});

// 404 handler for API routes
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Export app for testing
export { app };

// Only start server when run directly (not imported for tests)
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    logger.info(`Server running on port ${PORT}`);
    logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);

    // Schedule daily weather-based watering adjustment at 6:00 AM UTC
    cron.schedule('0 6 * * *', async () => {
      logger.info('[Cron] Running daily watering schedule adjustment...');
      try {
        const result = await adjustWateringSchedules();
        logger.info('[Cron] Schedule adjustment complete', { result });
      } catch (error) {
        logger.error('[Cron] Schedule adjustment failed', { error: error.message });
      }
    }, { timezone: 'UTC' });

    logger.info('[Cron] Scheduled daily watering adjustment at 06:00 UTC');

    // Run once on startup (delay 10s to let server fully boot)
    setTimeout(async () => {
      logger.info('[Cron] Running initial schedule adjustment on startup...');
      try {
        const result = await adjustWateringSchedules();
        logger.info('[Cron] Initial adjustment complete', { result });
      } catch (error) {
        logger.error('[Cron] Initial adjustment failed', { error: error.message });
      }
    }, 10000);
  });
}
