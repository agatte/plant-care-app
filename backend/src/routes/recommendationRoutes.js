import express from 'express';
import { getRecommendations } from '../controllers/recommendationController.js';

const router = express.Router();

// Quiz recommendations are public — no auth required
router.post('/recommend', getRecommendations);

export default router;
