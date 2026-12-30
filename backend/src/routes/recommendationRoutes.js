import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { getRecommendations } from '../controllers/recommendationController.js';

const router = express.Router();

// The catalog stays public. Only signed-in requests may use a paid provider.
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
 *               - petsKids
 *               - maintenance
 *               - light
 *               - space
 *               - goals
 *             properties:
 *               experience:
 *                 type: string
 *                 description: User's plant care experience level
 *               petsKids:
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
 *                 minItems: 1
 *                 maxItems: 2
 *                 uniqueItems: true
 *     responses:
 *       200:
 *         description: Ranked catalog matches with optional OpenAI explanations for signed-in users
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 recommendations:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       name: { type: string }
 *                       aiBlurb: { type: string, nullable: true }
 *                       catalogTip: { type: string, nullable: true }
 *       400:
 *         description: Invalid quiz answer
 *       401:
 *         description: Invalid or expired supplied token
 *       500:
 *         description: Failed to generate recommendations
 */
router.post('/recommend', (req, res, next) =>
  req.headers.authorization ? authenticate(req, res, next) : next(), getRecommendations);

export default router;
