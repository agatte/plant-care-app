import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import fileUpload from 'express-fileupload';
import dotenv from 'dotenv';
import cron from 'node-cron';
import authRoutes from './routes/authRoutes.js';
import plantRoutes from './routes/plantRoutes.js';
import weatherRoutes from './routes/weatherRoutes.js';
import cronRoutes from './routes/cronRoutes.js';
import recommendationRoutes from './routes/recommendationRoutes.js';
import { adjustWateringSchedules } from './jobs/scheduleAdjuster.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));
app.use(fileUpload({
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
  abortOnLimit: true,
  useTempFiles: false,
}));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/plants', plantRoutes);
app.use('/api/weather', weatherRoutes);
app.use('/api/cron', cronRoutes);
app.use('/api/recommendations', recommendationRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'Plant Care API is running' });
});

// Error handling
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.listen(PORT, () => {
  console.log(`ðŸŒ± Server running on port ${PORT}`);
  console.log(`ðŸ”¡ Environment: ${process.env.NODE_ENV || 'development'}`);

  // Schedule daily weather-based watering adjustment at 6:00 AM UTC
  cron.schedule('0 6 * * *', async () => {
    console.log('[Cron] Running daily watering schedule adjustment...');
    try {
      const result = await adjustWateringSchedules();
      console.log('[Cron] Schedule adjustment complete:', result);
    } catch (error) {
      console.error('[Cron] Schedule adjustment failed:', error.message);
    }
  }, { timezone: 'UTC' });

  console.log('[Cron] Scheduled daily watering adjustment at 06:00 UTC');

  // Run once on startup (delay 10s to let server fully boot)
  setTimeout(async () => {
    console.log('[Cron] Running initial schedule adjustment on startup...');
    try {
      const result = await adjustWateringSchedules();
      console.log('[Cron] Initial adjustment complete:', result);
    } catch (error) {
      console.error('[Cron] Initial adjustment failed:', error.message);
    }
  }, 10000);
});
