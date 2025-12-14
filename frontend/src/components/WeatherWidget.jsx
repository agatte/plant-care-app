import { useState, useEffect } from 'react';
import { Cloud, Droplets, ThermometerSun } from 'lucide-react';
import api from '../utils/api';

const WeatherWidget = () => {
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchWeather();
  }, []);

  const fetchWeather = async () => {
    try {
      const response = await api.get('/weather');
      setWeather(response.data);
    } catch (err) {
      console.error('Failed to fetch weather:', err);
      setError(err.response?.data?.error || 'Failed to load weather');
    } finally {
      setLoading(false);
    }
  };

  const getWateringAdvice = (temp) => {
    if (temp < 50) return 'Very cold - water less frequently';
    if (temp < 60) return 'Cool - reduce watering slightly';
    if (temp < 75) return 'Moderate temps - normal watering';
    if (temp < 85) return 'Warm - water a bit more often';
    if (temp < 95) return 'Hot - increase watering frequency';
    return 'Very hot - water more frequently';
  };

  if (loading) {
    return (
      <div className="card">
        <div className="flex items-center space-x-3">
          <Cloud className="w-10 h-10 text-gray-400 animate-pulse" />
          <div>
            <p className="text-sm text-gray-600">Loading weather...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card">
        <div className="flex items-center space-x-3">
          <Cloud className="w-10 h-10 text-gray-400" />
          <div>
            <p className="text-sm text-gray-600">Weather unavailable</p>
            <p className="text-xs text-gray-500">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!weather) return null;

  return (
    <div className="card bg-gradient-to-br from-blue-50 to-cyan-50 border-blue-200 dark:from-blue-900/20 dark:to-cyan-900/20 dark:border-blue-800">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-1">
            Current Weather
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">{weather.city}</p>
        </div>
        <div className="text-right">
          <img
            src={`https://openweathermap.org/img/wn/${weather.icon}@2x.png`}
            alt={weather.description}
            className="w-16 h-16"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="flex items-center space-x-2">
          <ThermometerSun className="w-5 h-5 text-orange-500" />
          <div>
            <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{weather.temperature}°F</p>
            <p className="text-xs text-gray-600 dark:text-gray-400">Feels like {weather.feelsLike}°F</p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <Droplets className="w-5 h-5 text-blue-500" />
          <div>
            <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{weather.humidity}%</p>
            <p className="text-xs text-gray-600 dark:text-gray-400">Humidity</p>
          </div>
        </div>
      </div>

      <div className="pt-4 border-t border-blue-200 dark:border-blue-800">
        <p className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-1">
          💧 Watering Impact:
        </p>
        <p className="text-sm text-gray-700 dark:text-gray-300">
          {getWateringAdvice(weather.temperature)}
        </p>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 capitalize">
          {weather.description}
        </p>
      </div>
    </div>
  );
};

export default WeatherWidget;
