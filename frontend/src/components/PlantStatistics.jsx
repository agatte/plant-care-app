import { useState, useMemo } from 'react';
import { BarChart, Calendar, Droplets } from 'lucide-react';
import { daysUntil, gardenDay, shortDate } from '../utils/plantHelpers';

const PlantStatistics = ({ plant }) => {
  const [timeRange, setTimeRange] = useState(30); // 30, 60, or 90 days

  // Calculate statistics from watering logs
  const stats = useMemo(() => {
    if (!plant.wateringLogs || plant.wateringLogs.length === 0) {
      return null;
    }

    const logs = [...plant.wateringLogs].sort(
      (a, b) => new Date(a.wateredAt) - new Date(b.wateredAt)
    );

    const recentLogs = logs.filter(log => -daysUntil(log.wateredAt) < timeRange);
    const totalWaterings = logs.length;
    const averageInterval = totalWaterings > 1
      ? Math.round(daysUntil(logs.at(-1).wateredAt, logs[0].wateredAt) / (totalWaterings - 1))
      : null;

    // Group waterings by week for chart
    const weeklyData = {};
    recentLogs.forEach(log => {
      const day = new Date(gardenDay(log.wateredAt) + 'T12:00:00Z');
      day.setUTCDate(day.getUTCDate() - day.getUTCDay());
      const weekKey = shortDate(day);
      weeklyData[weekKey] = (weeklyData[weekKey] || 0) + 1;
    });

    const chartData = Object.entries(weeklyData).map(([week, count]) => ({
      week,
      waterings: count,
    }));

    return {
      totalWaterings,
      averageInterval,
      chartData,
      recentLogs,
    };
  }, [plant, timeRange]);

  if (!stats) {
    return (
      <div className="card">
        <div className="flex items-center mb-4">
          <BarChart className="w-5 h-5 text-primary-600 dark:text-primary-400 mr-2" />
          <h2 className="text-lg font-semibold text-stone-900 dark:text-gray-100">
            Statistics
          </h2>
        </div>
        <p className="text-stone-600 dark:text-gray-400 text-center py-8">
          No confirmed watering dates yet. Log past waterings when you know the dates.
        </p>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="flex flex-wrap gap-3 items-center justify-between mb-4">
        <div className="flex items-center">
          <BarChart className="w-5 h-5 text-primary-600 dark:text-primary-400 mr-2" />
          <h2 className="text-lg font-semibold text-stone-900 dark:text-gray-100">
            Statistics
          </h2>
        </div>
        
        {/* Time Range Selector */}
        <div className="flex space-x-2">
          {[30, 60, 90].map((days) => (
            <button
              key={days}
              onClick={() => setTimeRange(days)}
              className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
                timeRange === days
                  ? 'bg-primary-600 text-white'
                  : 'bg-stone-200 dark:bg-gray-700 text-stone-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
              }`}
            >
              {days}d
            </button>
          ))}
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
          <div className="flex items-center justify-between mb-2">
            <Droplets className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          </div>
          <p className="text-2xl font-bold text-stone-900 dark:text-gray-100">{stats.totalWaterings}</p>
          <p className="text-xs text-stone-600 dark:text-gray-400">Total Waterings</p>
        </div>

        <div className="p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg border border-purple-200 dark:border-purple-800">
          <div className="flex items-center justify-between mb-2">
            <Calendar className="w-5 h-5 text-purple-600 dark:text-purple-400" />
          </div>
          <p className="text-2xl font-bold text-stone-900 dark:text-gray-100">{stats.averageInterval ?? '—'}</p>
          <p className="text-xs text-stone-600 dark:text-gray-400">Avg Days Between</p>
        </div>

      </div>

      {/* Simple Bar Chart (no library needed) */}
      <div>
        <h3 className="text-sm font-semibold text-stone-900 dark:text-gray-100 mb-3">
          Watering Frequency (Last {timeRange} days)
        </h3>
        
        {stats.chartData.length > 0 ? (
          <div className="space-y-2">
            {stats.chartData.map((item, index) => {
              const maxWaterings = Math.max(...stats.chartData.map(d => d.waterings));
              const widthPercent = (item.waterings / maxWaterings) * 100;
              
              return (
                <div key={index} className="flex items-center space-x-3">
                  <span className="text-xs text-stone-600 dark:text-gray-400 w-16">
                    {item.week}
                  </span>
                  <div className="flex-1 bg-stone-200 dark:bg-gray-700 rounded-full h-6 relative">
                    <div
                      className="bg-gradient-to-r from-blue-500 to-blue-600 h-6 rounded-full flex items-center justify-end pr-2 transition-all duration-300"
                      style={{ width: `${widthPercent}%` }}
                    >
                      <span className="text-xs font-semibold text-white">
                        {item.waterings}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-stone-600 dark:text-gray-400 text-center py-4 text-sm">
            No waterings in the last {timeRange} days
          </p>
        )}
      </div>

      <p className="mt-4 text-sm text-stone-600 dark:text-gray-300">
        {stats.averageInterval == null
          ? 'An average needs two logged waterings.'
          : 'The average uses all logged dates. A longer gap can be appropriate when the pot is still damp.'}
      </p>
    </div>
  );
};

export default PlantStatistics;
