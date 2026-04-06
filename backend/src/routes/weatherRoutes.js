import express from 'express';
import { getWeather } from '../controllers/weatherController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

/**
 * @openapi
 * /api/weather:
 *   get:
 *     summary: Get current weather data
 *     description: Returns current weather conditions for the user's location.
 *     tags:
 *       - Weather
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Current weather data
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 temperature:
 *                   type: number
 *                 humidity:
 *                   type: number
 *                 description:
 *                   type: string
 *                 icon:
 *                   type: string
 *                 city:
 *                   type: string
 *                 windSpeed:
 *                   type: number
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Failed to fetch weather data
 */
router.get('/', getWeather);

export default router;
