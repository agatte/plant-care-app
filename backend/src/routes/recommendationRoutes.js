import express from 'express';
import { getRecommendations } from '../controllers/recommendationController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

router.post('/recommend', getRecommendations);

export default router;
