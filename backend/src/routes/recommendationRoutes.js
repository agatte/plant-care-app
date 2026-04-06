import express from 'express';
import { getRecommendations } from '../controllers/recommendationController.js';

const router = express.Router();

// Quiz recommendations are public — no auth required
/**
 * @openapi
 * /api/recommendations/recommend:
 *   post:
 *     summary: Get plant recommendations from quiz answers
 *     description: Accepts quiz answers and returns top scored plant recommendations with match reasons.
 *     tags:
 *       - Recommendations
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - experience
 *               - safety
 *               - maintenance
 *               - light
 *               - space
 *               - goals
 *             properties:
 *               experience:
 *                 type: string
 *                 description: User's plant care experience level
 *               safety:
 *                 type: string
 *                 description: Pet/child safety requirement
 *               maintenance:
 *                 type: string
 *                 description: Desired maintenance level
 *               light:
 *                 type: string
 *                 description: Available light conditions
 *               space:
 *                 type: string
 *                 description: Available space size
 *               goals:
 *                 type: array
 *                 items:
 *                   type: string
 *                 description: Plant care goals
 *     responses:
 *       200:
 *         description: Array of plant recommendation objects with scores and match reasons
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   plant:
 *                     type: object
 *                   score:
 *                     type: number
 *                   matchReasons:
 *                     type: array
 *                     items:
 *                       type: string
 *       500:
 *         description: Failed to generate recommendations
 */
router.post('/recommend', getRecommendations);

export default router;
