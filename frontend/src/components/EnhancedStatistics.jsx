import { useState, useEffect, useMemo } from 'react';
import { TrendingUp, Award, Droplet, Calendar, Target, Flame, Star, Trophy } from 'lucide-react';

const EnhancedStatistics = ({ plants = [] }) => {
  const [selectedPeriod, setSelectedPeriod] = useState('week'); // week, month, all

  // Calculate comprehensive statistics
  const stats = useMemo(() => {
    // Safety check
    if (!Array.isArray(plants) || plants.length === 0) {
      return {
        totalPlants: 0,
        totalWaterings: 0,
        needsWatering: 0,
        overduePlants: 0,
        currentStreak: 0,
        longestStreak: 0,
        last7Days: [],
        weekSuccessRate: 0,
        topWateredPlants: [],
        avgWateringFrequency: 0,
        avgDaysCaring: 0,
        achievements: [],
      };
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Basic counts
    const totalPlants = plants.length;
    
    // Calculate total waterings from all plants
    const totalWaterings = plants.reduce((sum, plant) => {
      return sum + (plant.wateringLogs?.length || 0);
    }, 0);

    // Calculate plants needing water
    const needsWatering = plants.filter(plant => {
      const nextWatering = new Date(plant.nextWateringDate);
      nextWatering.setHours(0, 0, 0, 0);
      return nextWatering <= today;
    }).length;

    const overduePlants = plants.filter(plant => {
      const nextWatering = new Date(plant.nextWateringDate);
      nextWatering.setHours(0, 0, 0, 0);
      return nextWatering < today;
    }).length;

    // Calculate watering streak (consecutive days where all due plants were watered)
    let currentStreak = 0;
    let longestStreak = 0;
    let streakBroken = false;

    for (let i = 0; i < 30 && !streakBroken; i++) {
      const checkDate = new Date(today);
      checkDate.setDate(checkDate.getDate() - i);
      checkDate.setHours(0, 0, 0, 0);

      // Find plants that were due on this day based on their watering frequency
      const duePlants = plants.filter(plant => {
        const freq = plant.wateringFrequencyDays || plant.wateringFrequency || 7;
        // A plant was due on checkDate if any watering log is within ±1 day,
        // or if checkDate falls on a frequency interval from the plant's creation
        const hasLogNearDate = plant.wateringLogs?.some(log => {
          const logDate = new Date(log.wateredAt);
          logDate.setHours(0, 0, 0, 0);
          return logDate.getTime() === checkDate.getTime();
        });

        // Also check if the plant's nextWateringDate was on or before this date
        const nextWatering = new Date(plant.nextWateringDate);
        nextWatering.setHours(0, 0, 0, 0);

        // Plant was due if: next watering is today/before, or it was watered on this day
        const createdDate = new Date(plant.createdAt);
        createdDate.setHours(0, 0, 0, 0);
        const daysSinceCreation = Math.floor((checkDate - createdDate) / (1000 * 60 * 60 * 24));

        return daysSinceCreation >= 0 && (daysSinceCreation % freq === 0 || hasLogNearDate);
      });

      if (duePlants.length === 0) {
        // No plants due this day — streak continues (doesn't count as a miss)
        if (i === 0) continue;
        continue;
      }

      // Check if all due plants were actually watered (within 1-day tolerance)
      const allWatered = duePlants.every(plant => {
        return plant.wateringLogs?.some(log => {
          const logDate = new Date(log.wateredAt);
          logDate.setHours(0, 0, 0, 0);
          const diff = Math.abs(logDate.getTime() - checkDate.getTime());
          return diff <= (1000 * 60 * 60 * 24); // Within 1 day
        });
      });

      if (allWatered) {
        currentStreak++;
        if (currentStreak > longestStreak) longestStreak = currentStreak;
      } else if (i > 0) {
        streakBroken = true;
      }
    }

    // Calculate 7-day watering data for calendar view
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);

      const wateredToday = plants.filter(plant => {
        return plant.wateringLogs?.some(log => {
          const wateredDate = new Date(log.wateredAt);
          wateredDate.setHours(0, 0, 0, 0);
          return wateredDate.getTime() === date.getTime();
        });
      }).length;

      const neededWatering = plants.filter(plant => {
        const nextWatering = new Date(plant.nextWateringDate);
        nextWatering.setHours(0, 0, 0, 0);
        return nextWatering.getTime() === date.getTime();
      }).length;

      last7Days.push({
        date: date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
        watered: wateredToday,
        needed: neededWatering,
        success: neededWatering > 0 ? wateredToday >= neededWatering : true,
      });
    }

    // Calculate this week's success rate
    const thisWeekNeeded = last7Days.reduce((sum, day) => sum + day.needed, 0);
    const thisWeekWatered = last7Days.reduce((sum, day) => sum + day.watered, 0);
    const weekSuccessRate = thisWeekNeeded > 0 ? Math.round((thisWeekWatered / thisWeekNeeded) * 100) : 100;

    // Top 5 most watered plants
    const topWateredPlants = [...plants]
      .sort((a, b) => (b.wateringLogs?.length || 0) - (a.wateringLogs?.length || 0))
      .slice(0, 5)
      .map(plant => ({
        name: plant.name,
        type: plant.type,
        count: plant.wateringLogs?.length || 0,
      }));

    // Calculate average days between waterings
    const avgWateringFrequency = plants.length > 0
      ? Math.round(plants.reduce((sum, p) => sum + p.wateringFrequency, 0) / plants.length)
      : 0;

    // Calculate total days of plant care (average)
    const avgDaysCaring = plants.length > 0
      ? Math.round(plants.reduce((sum, p) => {
          const createdDate = new Date(p.createdAt);
          const daysSince = Math.floor((today - createdDate) / (1000 * 60 * 60 * 24));
          return sum + daysSince;
        }, 0) / plants.length)
      : 0;

    // Achievements
    const achievements = [];
    if (currentStreak >= 7) achievements.push({ icon: '🔥', label: '7-Day Streak!', color: 'orange' });
    if (currentStreak >= 30) achievements.push({ icon: '⭐', label: 'Plant Parent Pro!', color: 'yellow' });
    if (weekSuccessRate === 100) achievements.push({ icon: '💯', label: '100% This Week!', color: 'green' });
    if (totalPlants >= 10) achievements.push({ icon: '🌿', label: 'Green Thumb!', color: 'green' });
    if (totalWaterings >= 100) achievements.push({ icon: '🏆', label: '100+ Waterings!', color: 'blue' });

    return {
      totalPlants,
      totalWaterings,
      needsWatering,
      overduePlants,
      currentStreak,
      longestStreak,
      last7Days,
      weekSuccessRate,
      topWateredPlants,
      avgWateringFrequency,
      avgDaysCaring,
      achievements,
    };
  }, [plants]);

  if (plants.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-stone-200 dark:border-gray-700 p-8 text-center">
        <TrendingUp className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
        <p className="text-stone-600 dark:text-gray-400">
          Add plants to see your statistics!
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Achievements Section */}
      {stats.achievements.length > 0 && (
        <div className="bg-gradient-to-r from-earth-50 to-earth-100 dark:from-primary-900/20 dark:to-green-900/20 rounded-lg p-4 border border-primary-200 dark:border-primary-800">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-semibold text-stone-900 dark:text-gray-100 flex items-center">
              <Trophy className="w-5 h-5 mr-2 text-yellow-600 dark:text-yellow-400" />
              Achievements
            </h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {stats.achievements.map((achievement, index) => (
              <div
                key={index}
                className={`px-3 py-2 rounded-lg border-2 ${
                  achievement.color === 'orange'
                    ? 'bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800 text-orange-900 dark:text-orange-300'
                    : achievement.color === 'yellow'
                    ? 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800 text-yellow-900 dark:text-yellow-300'
                    : achievement.color === 'green'
                    ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800 text-green-900 dark:text-green-300'
                    : 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800 text-blue-900 dark:text-blue-300'
                }`}
              >
                <span className="text-lg mr-2">{achievement.icon}</span>
                <span className="font-semibold text-sm">{achievement.label}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Watering Streak */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border-2 border-orange-200 dark:border-orange-800">
          <div className="flex items-center justify-between mb-2">
            <Flame className="w-8 h-8 text-orange-500" />
            <span className="text-3xl font-bold text-orange-600 dark:text-orange-400">
              {stats.currentStreak}
            </span>
          </div>
          <p className="text-sm font-medium text-stone-900 dark:text-gray-100">Current Streak</p>
          <p className="text-xs text-stone-600 dark:text-gray-400 mt-1">
            Longest: {stats.longestStreak} days
          </p>
        </div>

        {/* Success Rate */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border-2 border-green-200 dark:border-green-800">
          <div className="flex items-center justify-between mb-2">
            <Target className="w-8 h-8 text-green-500" />
            <span className="text-3xl font-bold text-green-600 dark:text-green-400">
              {stats.weekSuccessRate}%
            </span>
          </div>
          <p className="text-sm font-medium text-stone-900 dark:text-gray-100">This Week</p>
          <p className="text-xs text-stone-600 dark:text-gray-400 mt-1">
            Watering success rate
          </p>
        </div>

        {/* Total Waterings */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border-2 border-blue-200 dark:border-blue-800">
          <div className="flex items-center justify-between mb-2">
            <Droplet className="w-8 h-8 text-blue-500" />
            <span className="text-3xl font-bold text-blue-600 dark:text-blue-400">
              {stats.totalWaterings}
            </span>
          </div>
          <p className="text-sm font-medium text-stone-900 dark:text-gray-100">Total Waterings</p>
          <p className="text-xs text-stone-600 dark:text-gray-400 mt-1">
            All time
          </p>
        </div>

        {/* Care Duration */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border-2 border-purple-200 dark:border-purple-800">
          <div className="flex items-center justify-between mb-2">
            <Calendar className="w-8 h-8 text-purple-500" />
            <span className="text-3xl font-bold text-purple-600 dark:text-purple-400">
              {stats.avgDaysCaring}
            </span>
          </div>
          <p className="text-sm font-medium text-stone-900 dark:text-gray-100">Avg Days Caring</p>
          <p className="text-xs text-stone-600 dark:text-gray-400 mt-1">
            Per plant
          </p>
        </div>
      </div>

      {/* 7-Day Calendar View */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-stone-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-stone-900 dark:text-gray-100 mb-4">
          7-Day Watering Calendar
        </h3>
        <div className="grid grid-cols-7 gap-2">
          {stats.last7Days.map((day, index) => (
            <div key={index} className="text-center">
              <p className="text-xs font-medium text-stone-600 dark:text-gray-400 mb-2">
                {day.date.split(',')[0]}
              </p>
              <div
                className={`aspect-square rounded-lg border-2 flex items-center justify-center ${
                  day.success && day.needed > 0
                    ? 'bg-green-50 dark:bg-green-900/20 border-green-500 dark:border-green-600'
                    : day.needed > 0
                    ? 'bg-orange-50 dark:bg-orange-900/20 border-orange-500 dark:border-orange-600'
                    : 'bg-stone-50 dark:bg-gray-700 border-stone-300 dark:border-gray-600'
                }`}
              >
                <div>
                  <p className="text-lg font-bold text-stone-900 dark:text-gray-100">
                    {day.watered}
                  </p>
                  {day.needed > 0 && (
                    <p className="text-xs text-stone-600 dark:text-gray-400">
                      / {day.needed}
                    </p>
                  )}
                </div>
              </div>
              <p className="text-xs text-stone-500 dark:text-gray-400 mt-1">
                {day.success && day.needed > 0 ? '✓' : day.needed > 0 ? '○' : '-'}
              </p>
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-center gap-4 text-xs">
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded bg-green-500"></div>
            <span className="text-stone-600 dark:text-gray-400">Perfect</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded bg-orange-500"></div>
            <span className="text-stone-600 dark:text-gray-400">Partial</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded bg-gray-300 dark:bg-gray-600"></div>
            <span className="text-stone-600 dark:text-gray-400">No plants due</span>
          </div>
        </div>
      </div>

      {/* Top 5 Most Watered Plants */}
      {stats.topWateredPlants.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-stone-200 dark:border-gray-700 p-6">
          <h3 className="text-lg font-semibold text-stone-900 dark:text-gray-100 mb-4 flex items-center">
            <Award className="w-5 h-5 mr-2 text-yellow-600 dark:text-yellow-400" />
            Top 5 Most Watered Plants
          </h3>
          <div className="space-y-3">
            {stats.topWateredPlants.map((plant, index) => (
              <div
                key={index}
                className="flex items-center justify-between p-3 bg-stone-50 dark:bg-gray-700 rounded-lg"
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl font-bold text-stone-500 dark:text-gray-500">
                    #{index + 1}
                  </span>
                  <div>
                    <p className="font-medium text-stone-900 dark:text-gray-100">
                      {plant.name}
                    </p>
                    <p className="text-sm text-stone-600 dark:text-gray-400">
                      {plant.type}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-primary-600 dark:text-primary-400">
                    {plant.count}
                  </p>
                  <p className="text-xs text-stone-600 dark:text-gray-400">
                    waterings
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick Insights */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
          <p className="text-sm font-medium text-blue-900 dark:text-blue-300 mb-1">
            Average Watering Frequency
          </p>
          <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
            Every {stats.avgWateringFrequency} days
          </p>
        </div>

        <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-lg border border-red-200 dark:border-red-800">
          <p className="text-sm font-medium text-red-900 dark:text-red-300 mb-1">
            Plants Overdue
          </p>
          <p className="text-2xl font-bold text-red-600 dark:text-red-400">
            {stats.overduePlants}
          </p>
        </div>

        <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg border border-green-200 dark:border-green-800">
          <p className="text-sm font-medium text-green-900 dark:text-green-300 mb-1">
            Needs Attention
          </p>
          <p className="text-2xl font-bold text-green-600 dark:text-green-400">
            {stats.needsWatering} plants
          </p>
        </div>
      </div>
    </div>
  );
};

export default EnhancedStatistics;
