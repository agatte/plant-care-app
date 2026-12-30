import { Leaf, Droplet, CheckCircle, AlertCircle, HelpCircle } from 'lucide-react';
import WeatherWidget from './WeatherWidget';

const GardenStats = ({ stats, onRefresh }) => {
  const health = [
    { value: stats.healthy, label: 'Healthy', Icon: CheckCircle, tone: 'text-emerald-600 dark:text-emerald-400' },
    { value: stats.needsAttention, label: 'Attention', Icon: AlertCircle, tone: 'text-amber-600 dark:text-amber-400' },
    { value: stats.unchecked, label: 'Unchecked', Icon: HelpCircle, tone: 'text-stone-500 dark:text-gray-400' },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 mb-8">
      <section className="lg:col-span-2 card min-w-0 bg-gradient-to-br from-earth-50 to-white dark:from-primary-900/20 dark:to-surface-darkCard">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-stone-600 dark:text-gray-400 mb-4">Garden overview</h2>
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <p className="text-3xl font-serif font-bold text-stone-900 dark:text-gray-100">{stats.total}</p>
            <p className="text-sm text-stone-700 dark:text-gray-300 flex items-center gap-1.5 mt-1">
              <Leaf className="w-4 h-4 text-primary-500" /> Plants
            </p>
          </div>
          <div>
            <p className="text-3xl font-serif font-bold text-water-600 dark:text-water-400">{stats.needsWatering}</p>
            <p className="text-sm text-stone-700 dark:text-gray-300 flex items-center gap-1.5 mt-1">
              <Droplet className="w-4 h-4 text-water-500 shrink-0" /> Checks due
            </p>
          </div>
        </div>
        <div className="border-t border-border-light dark:border-border-dark pt-3 text-xs text-stone-600 dark:text-gray-300">
          <p className="mb-2 font-medium">Latest health assessments</p>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {health.map(({ label, value, tone, Icon }) => (
              <div key={label} className="flex items-center gap-1.5">
                <Icon className={`w-4 h-4 ${tone}`} /><strong>{value}</strong> {label}
              </div>
            ))}
          </div>
        </div>
      </section>
      <WeatherWidget onRefresh={onRefresh} />
    </div>
  );
};

export default GardenStats;
