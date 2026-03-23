import { useState, useEffect } from 'react';
import { Cloud, Droplets, ThermometerSun } from 'lucide-react';
import api from '../utils/api';

const WeatherWidget = () => {
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchWeatherWithRetry();
  }, []);

  const fetchWeatherWithRetry = async (retries = 2) => {
    setLoading(true);
    setError(null);

    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        const response = await api.get('/weather', { timeout: 10000 });
        setWeather(response.data);
        setLoading(false);
        return;
      } catch (err) {
        console.error(`Weather fetch attempt ${attempt + 1} failed:`, err.message);
        if (attempt < retries) {
          await new Promise(r => setTimeout(r, 3000));
        } else {
          setError(err.response?.data?.error || 'Failed to load weather');
          setLoading(false);
        }
      }
    }
  };

  const getWateringAdvice = (temp, humidity) => {
    let advice = '';
    if (temp < 50) advice = 'Very cold — schedules extended';
    else if (temp < 60) advice = 'Cool — schedules extended slightly';
    else if (temp < 75) advice = 'Moderate temps — normal schedules';
    else if (temp < 85) advice = 'Warm — schedules shortened';
    else if (temp < 95) advice = 'Hot — schedules shortened';
    else advice = 'Very hot — schedules shortened significantly';

    if (humidity != null) {
      if (humidity >= 80) advice += ', high humidity slows drying';
      else if (humidity < 20) advice += ', dry air speeds drying';
    }
    return advice;
  };

  if (loading) {
    return (
      <div className="card h-full">
        <div className="flex items-center gap-3">
          <Cloud className="w-8 h-8 text-stone-300 dark:text-gray-600 animate-pulse" />
          <p className="text-sm text-stone-500 dark:text-gray-500">Loading weather...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card h-full">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Cloud className="w-8 h-8 text-stone-300 dark:text-gray-600" />
            <div>
              <p className="text-sm text-stone-600 dark:text-gray-400">Weather unavailable</p>
              <p className="text-xs text-stone-500 dark:text-gray-500">{error}</p>
            </div>
          </div>
          <button
            onClick={() => fetchWeatherWithRetry(1)}
            className="text-xs font-medium text-primary-600 dark:text-primary-400 hover:text-primary-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!weather) return null;

  return (
    <div className="card h-full bg-gradient-to-br from-water-50 to-primary-50 border-water-200/50 dark:from-water-600/10 dark:to-primary-900/20 dark:border-water-600/20">
      <p className="text-xs font-semibold uppercase tracking-wider text-water-600 dark:text-water-400 mb-1">
        Current Weather
      </p>
      <p className="text-sm font-medium text-stone-600 dark:text-gray-400 mb-3">{weather.city}</p>

      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="text-4xl font-serif font-bold text-stone-900 dark:text-gray-100 leading-none">
            {weather.temperature}°
          </p>
          <p className="text-xs text-stone-500 dark:text-gray-500 mt-1">Feels like {weather.feelsLike}°F</p>
        </div>
        <div className="flex flex-col items-center">
          <img
            src={`https://openweathermap.org/img/wn/${weather.icon}@2x.png`}
            alt={weather.description}
            className="w-16 h-16"
          />
          <p className="text-xs text-stone-500 dark:text-gray-500 capitalize -mt-1">{weather.description}</p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 mb-3">
        <Droplets className="w-3.5 h-3.5 text-water-500" />
        <span className="text-sm font-semibold text-stone-700 dark:text-gray-300">{weather.humidity}%</span>
        <span className="text-xs text-stone-500 dark:text-gray-500">humidity</span>
      </div>

      <div className="pt-3 border-t border-water-200/50 dark:border-water-600/20">
        <p className="text-xs text-stone-600 dark:text-gray-400 leading-relaxed">
          <Droplets className="w-3 h-3 inline-block text-water-500 mr-1 -mt-0.5" />
          {getWateringAdvice(weather.temperature, weather.humidity)}
        </p>
      </div>
    </div>
  );
};

export default WeatherWidget;
