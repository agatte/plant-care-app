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
      <div className="card">
        <div className="flex items-center space-x-3">
          <Cloud className="w-10 h-10 text-stone-400 animate-pulse" />
          <div>
            <p className="text-sm text-stone-600">Loading weather...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Cloud className="w-10 h-10 text-stone-400" />
            <div>
              <p className="text-sm text-stone-600 dark:text-gray-400">Weather unavailable</p>
              <p className="text-xs text-stone-500 dark:text-gray-500">{error}</p>
            </div>
          </div>
          <button
            onClick={() => fetchWeatherWithRetry(1)}
            className="text-xs font-medium text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!weather) return null;

  return (
    <div className="card bg-gradient-to-br from-sky-50 via-blue-50 to-cyan-50 border-blue-200 dark:from-blue-950/50 dark:via-blue-900/30 dark:to-cyan-950/30 dark:border-blue-800/50">
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-500 dark:text-blue-400 mb-1">
            Current Weather
          </p>
          <p className="text-sm font-medium text-stone-600 dark:text-stone-400 mb-4">{weather.city}</p>
          <div className="flex items-end gap-5">
            <div>
              <p className="text-5xl font-bold text-stone-900 dark:text-gray-100 leading-none">
                {weather.temperature}°
              </p>
              <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">Feels like {weather.feelsLike}°F</p>
            </div>
            <div className="flex items-center gap-1.5 pb-1">
              <Droplets className="w-4 h-4 text-blue-500" />
              <span className="text-lg font-semibold text-stone-700 dark:text-gray-300">{weather.humidity}%</span>
              <span className="text-xs text-stone-500 dark:text-stone-400">humidity</span>
            </div>
          </div>
        </div>
        <div className="flex flex-col items-center flex-shrink-0 ml-4">
          <img
            src={`https://openweathermap.org/img/wn/${weather.icon}@2x.png`}
            alt={weather.description}
            className="w-20 h-20"
          />
          <p className="text-xs text-stone-500 dark:text-stone-400 capitalize text-center -mt-1">
            {weather.description}
          </p>
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-blue-200/70 dark:border-blue-800/50 flex items-center gap-2">
        <span className="text-sm">💧</span>
        <p className="text-sm text-stone-600 dark:text-gray-300">
          {getWateringAdvice(weather.temperature, weather.humidity)}
        </p>
      </div>
    </div>
  );
};

export default WeatherWidget;
