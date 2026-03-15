import prisma from '../config/database.js';
import { calculateWateringSchedule } from '../services/aiService.js';
import { getCurrentWeather, getTemperatureMultiplier, getHumidityMultiplier } from '../services/weatherService.js';

/**
 * Recalculate watering schedules for all plants based on current weather.
 * Called by internal cron scheduler and the /api/cron endpoint.
 */
export const adjustWateringSchedules = async () => {
  // Get all users with plants and a location set
  const users = await prisma.user.findMany({
    where: {
      location: { not: null },
      plants: { some: {} },
    },
    include: {
      plants: {
        include: {
          wateringLogs: {
            orderBy: { wateredAt: 'desc' },
            take: 1,
          },
        },
      },
    },
  });

  console.log(`[ScheduleAdjuster] Found ${users.length} users with plants to adjust`);

  let adjustedCount = 0;
  let skippedCount = 0;
  let errorCount = 0;

  for (const user of users) {
    // Fetch weather once per user
    let weather = null;
    try {
      weather = await getCurrentWeather(user.location);
    } catch (weatherError) {
      console.warn(`[ScheduleAdjuster] Weather fetch failed for user ${user.id}:`, weatherError.message);
      skippedCount += user.plants.length;
      continue;
    }

    if (!weather) {
      skippedCount += user.plants.length;
      continue;
    }

    const tempMultiplier = getTemperatureMultiplier(weather.temperature);
    const humidMultiplier = getHumidityMultiplier(weather.humidity);
    const weatherMultiplier = tempMultiplier * humidMultiplier;

    console.log(
      `[ScheduleAdjuster] Weather for "${user.location}": ` +
      `${weather.temperature}°F, ${weather.humidity}% humidity → ` +
      `temp ×${tempMultiplier}, humid ×${humidMultiplier}, combined ×${weatherMultiplier.toFixed(2)}`
    );

    for (const plant of user.plants) {
      try {
        // Get base frequency — use stored value or calculate it
        let baseFreq = plant.baseWateringFrequency;
        let backfilled = false;
        if (!baseFreq) {
          const baseSchedule = calculateWateringSchedule(
            plant.type,
            plant.potSize,
            plant.location,
            plant.lightLevel,
            null,
            null
          );
          baseFreq = baseSchedule.baseFrequency;
          backfilled = true;
          // Backfill the stored base frequency
          await prisma.plant.update({
            where: { id: plant.id },
            data: { baseWateringFrequency: baseFreq },
          });
        }

        // Calculate new weather-adjusted frequency
        const newFrequency = Math.max(1, Math.round(baseFreq * weatherMultiplier));

        // Skip if frequency didn't change meaningfully
        if (Math.abs(newFrequency - plant.wateringFrequency) < 1) {
          console.log(
            `[ScheduleAdjuster] "${plant.name}": no change needed ` +
            `(base ${baseFreq}d × ${weatherMultiplier.toFixed(2)} = ${newFrequency}d, ` +
            `currently ${plant.wateringFrequency}d)${backfilled ? ' [backfilled base]' : ''}`
          );
          skippedCount++;
          continue;
        }

        // Calculate new nextWateringDate from last watering
        const lastWateredAt = plant.wateringLogs[0]?.wateredAt || plant.createdAt;
        let newNextWatering = new Date(lastWateredAt);
        newNextWatering.setDate(newNextWatering.getDate() + newFrequency);

        // Clamp to today if the new date is in the past
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (newNextWatering < today) {
          newNextWatering = today;
        }

        // Skip if nextWateringDate didn't shift by at least 1 day
        const existingNext = new Date(plant.nextWateringDate);
        existingNext.setHours(0, 0, 0, 0);
        const newNext = new Date(newNextWatering);
        newNext.setHours(0, 0, 0, 0);
        const dayDiff = Math.abs((newNext - existingNext) / (1000 * 60 * 60 * 24));
        if (dayDiff < 1) {
          console.log(
            `[ScheduleAdjuster] "${plant.name}": frequency changed ` +
            `(${plant.wateringFrequency}d → ${newFrequency}d) but next date didn't shift ` +
            `(still ${existingNext.toISOString().split('T')[0]})`
          );
          skippedCount++;
          continue;
        }

        await prisma.plant.update({
          where: { id: plant.id },
          data: {
            wateringFrequency: newFrequency,
            nextWateringDate: newNextWatering,
          },
        });

        console.log(
          `[ScheduleAdjuster] Adjusted "${plant.name}": ` +
          `${plant.wateringFrequency}d → ${newFrequency}d, ` +
          `next watering ${existingNext.toISOString().split('T')[0]} → ${newNext.toISOString().split('T')[0]} ` +
          `(base ${baseFreq}d × ${weatherMultiplier.toFixed(2)})`
        );
        adjustedCount++;
      } catch (plantError) {
        console.error(`[ScheduleAdjuster] Error adjusting plant ${plant.id}:`, plantError.message);
        errorCount++;
      }
    }
  }

  const summary = {
    adjustedCount,
    skippedCount,
    errorCount,
    usersProcessed: users.length,
  };

  console.log(
    `[ScheduleAdjuster] Complete: ${adjustedCount} adjusted, ` +
    `${skippedCount} skipped, ${errorCount} errors, ${users.length} users`
  );

  return summary;
};
