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
 *                 cloudPercent: { type: number, minimum: 0, maximum: 100, nullable: true }
 *                 sunriseAt: { type: string, format: date-time, nullable: true }
 *                 sunsetAt: { type: string, format: date-time, nullable: true }
 *                 daylightMinutes: { type: integer, nullable: true, description: 'Minutes from local sunrise to sunset' }
 *                 daylightCloudPercent: { type: number, minimum: 0, maximum: 100, nullable: true, description: 'Mean forecast cloud cover for daylight periods in the next 48 hours' }
 *                 description:
 *                   type: string
 *                 icon:
 *                   type: string
 *                 city:
 *                   type: string
 *                 observedAt:
 *                   type: string
 *                   format: date-time
 *       400:
 *         description: No garden city is set
 *       503:
 *         description: No recent observation or missing provider configuration
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Failed to fetch weather data
 */
router.get('/', getWeather);

export default router;
