import https from 'https';
import dotenv from 'dotenv';
import { logger } from '../utils/logger.js';

dotenv.config();

/**
 * Minimal HTTPS GET helper that avoids Node 18's experimental fetch
 */
const httpsGet = (url, timeoutMs = 10000) => {
  return new Promise((resolve, reject) => {
    const req = https.get(url, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        resolve({ ok: res.statusCode >= 200 && res.statusCode < 300, status: res.statusCode, data });
      });
    });
    req.on('error', reject);
    req.setTimeout(timeoutMs, () => {
      req.destroy();
      reject(new Error(`Request timed out after ${timeoutMs}ms`));
    });
  });
};

/**
 * Fetch current weather data for a location
 * @param {string} location - City name, e.g., "Indianapolis" or "Indianapolis,IN,US"
 * @returns {Object} Weather data including temperature and conditions
 */
export const getCurrentWeather = async (location) => {
  try {
    if (!location) {
      return null;
    }

    const apiKey = process.env.OPENWEATHER_API_KEY;
    if (!apiKey) {
      logger.error('OpenWeather API key not configured');
      return null;
    }

    // Clean up location string - extract city name
    const city = location.split(',')[0].trim();

    const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${apiKey}&units=imperial`;

    const response = await httpsGet(url);

    if (!response.ok) {
      logger.error('Weather API error', { status: response.status, data: response.data });
      return null;
    }

    const data = JSON.parse(response.data);

    return {
      temperature: Math.round(data.main.temp), // Fahrenheit
      feelsLike: Math.round(data.main.feels_like),
      humidity: data.main.humidity,
      description: data.weather[0].description,
      icon: data.weather[0].icon,
      city: data.name,
    };
  } catch (error) {
    logger.error('Failed to fetch weather', { error: error.message });
    return null;
  }
};

/**
 * Calculate temperature-based watering adjustment multiplier
 * @param {number} temperature - Current temperature in Fahrenheit
 * @returns {number} Multiplier for watering frequency (0.7 - 1.3)
 */
export const getTemperatureMultiplier = (temperature) => {
  if (!temperature) return 1.0;

  // Very cold (below 50°F): water less frequently (1.3x days between watering)
  if (temperature < 50) return 1.3;
  
  // Cold (50-60°F): water slightly less (1.15x)
  if (temperature < 60) return 1.15;
  
  // Moderate (60-75°F): normal watering (1.0x)
  if (temperature < 75) return 1.0;
  
  // Warm (75-85°F): water slightly more often (0.9x)
  if (temperature < 85) return 0.9;
  
  // Hot (85-95°F): water more often (0.8x)
  if (temperature < 95) return 0.8;
  
  // Very hot (95°F+): water much more often (0.7x)
  return 0.7;
};

/**
 * Calculate humidity-based watering adjustment multiplier
 * High humidity slows soil drying; low humidity speeds it up
 * @param {number} humidity - Relative humidity percentage (0-100)
 * @returns {number} Multiplier for watering frequency (0.85 - 1.2)
 */
export const getHumidityMultiplier = (humidity) => {
  if (humidity == null) return 1.0;

  if (humidity < 20) return 0.85;  // Very dry — soil dries much faster
  if (humidity < 40) return 0.95;  // Dry — slightly faster
  if (humidity < 60) return 1.0;   // Moderate — baseline
  if (humidity < 80) return 1.1;   // Humid — slower evaporation
  return 1.2;                      // Very humid — much slower drying
};
