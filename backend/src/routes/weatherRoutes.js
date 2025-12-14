import express from 'express';
import { getWeather } from '../controllers/weatherController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

router.get('/', getWeather);

export default router;
