import { useState, useMemo } from 'react';
import { BarChart, Calendar, TrendingUp, Droplets, Award } from 'lucide-react';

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

    // Filter logs by time range
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - timeRange);
    const recentLogs = logs.filter(log => new Date(log.wateredAt) >= cutoffDate);

    // Total waterings
    const totalWaterings = plant.wateringLogs.length;

    // Calculate average interval between waterings
    let totalInterval = 0;
    for (let i = 1; i < logs.length; i++) {
      const interval = (new Date(logs[i].wateredAt) - new Date(logs[i - 1].wateredAt)) / (1000 * 60 * 60 * 24);
      totalInterval += interval;
    }
    const averageInterval = logs.length > 1 ? Math.round(totalInterval / (logs.length - 1)) : 0;

    // Calculate longest streak (days watered on schedule)
    let currentStreak = 0;
    let longestStreak = 0;
    const tolerance = 2; // days tolerance

    for (let i = 1; i < logs.length; i++) {
      const interval = (new Date(logs[i].wateredAt) - new Date(logs[i - 1].wateredAt)) / (1000 * 60 * 60 * 24);
      const expectedInterval = plant.wateringFrequency;
      
      if (Math.abs(interval - expectedInterval) <= tolerance) {
        currentStreak++;
        longestStreak = Math.max(longestStreak, currentStreak);
      } else {
        currentStreak = 0;
      }
    }

    // Calculate consistency score (0-100)
    let onScheduleCount = 0;
    for (let i = 1; i < logs.length; i++) {
      const interval = (new Date(logs[i].wateredAt) - new Date(logs[i - 1].wateredAt)) / (1000 * 60 * 60 * 24);
      const expectedInterval = plant.wateringFrequency;
      
      if (Math.abs(interval - expectedInterval) <= tolerance) {
        onScheduleCount++;
      }
    }
    const consistencyScore = logs.length > 1 ? Math.round((onScheduleCount / (logs.length - 1)) * 100) : 0;

    // Group waterings by week for chart
    const weeklyData = {};
    recentLogs.forEach(log => {
      const date = new Date(log.wateredAt);
      const weekStart = new Date(date);
      weekStart.setDate(date.getDate() - date.getDay()); // Start of week (Sunday)
      const weekKey = weekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      
      weeklyData[weekKey] = (weeklyData[weekKey] || 0) + 1;
    });

    const chartData = Object.entries(weeklyData).map(([week, count]) => ({
      week,
      waterings: count,
    }));

    return {
      totalWaterings,
      averageInterval,
      longestStreak,
      consistencyScore,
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
          No watering history yet. Water your plant to start tracking statistics!
        </p>
      </div>
    );
  }

  const getConsistencyColor = (score) => {
    if (score >= 80) return 'text-green-600 dark:text-green-400';
    if (score >= 60) return 'text-yellow-600 dark:text-yellow-400';
    return 'text-orange-600 dark:text-orange-400';
  };

  const getConsistencyLabel = (score) => {
    if (score >= 80) return 'Excellent';
    if (score >= 60) return 'Good';
    if (score >= 40) return 'Fair';
    return 'Needs Improvement';
  };

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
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
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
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
          <p className="text-2xl font-bold text-stone-900 dark:text-gray-100">{stats.averageInterval}</p>
          <p className="text-xs text-stone-600 dark:text-gray-400">Avg Days Between</p>
        </div>

        <div className="p-4 bg-orange-50 dark:bg-orange-900/20 rounded-lg border border-orange-200 dark:border-orange-800">
          <div className="flex items-center justify-between mb-2">
            <Award className="w-5 h-5 text-orange-600 dark:text-orange-400" />
          </div>
          <p className="text-2xl font-bold text-stone-900 dark:text-gray-100">{stats.longestStreak}</p>
          <p className="text-xs text-stone-600 dark:text-gray-400">Longest Streak</p>
        </div>

        <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
          <div className="flex items-center justify-between mb-2">
            <TrendingUp className="w-5 h-5 text-green-600 dark:text-green-400" />
          </div>
          <p className={`text-2xl font-bold ${getConsistencyColor(stats.consistencyScore)}`}>
            {stats.consistencyScore}%
          </p>
          <p className="text-xs text-stone-600 dark:text-gray-400">
            {getConsistencyLabel(stats.consistencyScore)}
          </p>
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

      {/* Watering Schedule Insights */}
      <div className="mt-6 p-4 bg-stone-50 dark:bg-gray-800 rounded-lg border border-stone-200 dark:border-gray-700">
        <h3 className="text-sm font-semibold text-stone-900 dark:text-gray-100 mb-2">
          💡 Insights
        </h3>
        <ul className="text-sm text-stone-600 dark:text-gray-400 space-y-1">
          <li>
            • Target watering schedule: Every {plant.wateringFrequency} days
          </li>
          <li>
            • Actual average: Every {stats.averageInterval} days
            {Math.abs(stats.averageInterval - plant.wateringFrequency) > 2 && (
              <span className="text-orange-600 dark:text-orange-400 ml-1">
                (adjust schedule?)
              </span>
            )}
          </li>
          <li>
            • Consistency: {getConsistencyLabel(stats.consistencyScore)}
            {stats.consistencyScore < 60 && (
              <span className="text-stone-500 dark:text-gray-400 ml-1">
                - Try setting reminders!
              </span>
            )}
          </li>
        </ul>
      </div>
    </div>
  );
};

export default PlantStatistics;
