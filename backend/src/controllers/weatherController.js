import { getCurrentWeather } from '../services/weatherService.js';

export const getWeather = async (req, res) => {
  try {
    const location = req.user.location;
    
    if (!location) {
      return res.status(400).json({ 
        error: 'No location set. Please update your profile with your location.' 
      });
    }

    const weather = await getCurrentWeather(location);
    
    if (!weather) {
      return res.status(404).json({ 
        error: 'Unable to fetch weather data. Please check your location.' 
      });
    }

    res.json(weather);
  } catch (error) {
    console.error('Get weather error:', error);
    res.status(500).json({ error: 'Failed to fetch weather data' });
  }
};