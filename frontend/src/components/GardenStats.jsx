import { Leaf, Droplet, CheckCircle } from 'lucide-react';
import WeatherWidget from './WeatherWidget';

const GardenStats = ({ stats }) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
      <div className="lg:col-span-2 card bg-gradient-to-br from-earth-50 to-white dark:from-primary-900/20 dark:to-surface-darkCard">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-stone-600 dark:text-gray-400 mb-4">
          Garden Overview
        </h2>
        <div className="grid grid-cols-3 gap-6">
          <div>
            <p className="text-3xl font-serif font-bold text-stone-900 dark:text-gray-100">{stats.total}</p>
            <p className="text-sm text-stone-600 dark:text-gray-400 flex items-center gap-1.5 mt-1">
              <Leaf className="w-3.5 h-3.5 text-primary-500" />
              Total Plants
            </p>
          </div>
          <div>
            <p className="text-3xl font-serif font-bold text-water-600 dark:text-water-400">{stats.needsWatering}</p>
            <p className="text-sm text-stone-600 dark:text-gray-400 flex items-center gap-1.5 mt-1">
              <Droplet className="w-3.5 h-3.5 text-water-500" />
              Needs Water
            </p>
          </div>
          <div>
            <p className="text-3xl font-serif font-bold text-emerald-600 dark:text-emerald-400">{stats.healthy}</p>
            <p className="text-sm text-stone-600 dark:text-gray-400 flex items-center gap-1.5 mt-1">
              <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
              Healthy
            </p>
          </div>
        </div>
      </div>

      <div className="lg:col-span-1">
        <WeatherWidget />
      </div>
    </div>
  );
};

export default GardenStats;
