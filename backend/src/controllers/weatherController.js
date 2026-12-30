import { getCurrentWeather } from '../services/weatherService.js';
import { logger } from '../utils/logger.js';

export const getWeather = async (req, res) => {
  try {
    const location = req.user.location;

    if (!location) {
      return res.status(400).json({
        error: 'Set your garden city to see current outdoor conditions.'
      });
    }

    if (!process.env.OPENWEATHER_API_KEY) {
      return res.status(503).json({ error: 'Outdoor weather is not configured. Checks still work without it.' });
    }
    const weather = await getCurrentWeather(location);

    if (!weather) {
      return res.status(503).json({
        error: 'No recent weather for this location. Outdoor checks use their base interval.'
      });
    }

    res.json(weather);
  } catch (error) {
    logger.error('Get weather error', { error: error.message });
    res.status(500).json({ error: 'Failed to fetch weather data' });
  }
};
