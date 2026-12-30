import prisma from '../config/database.js';
import { careInputs, careSchedule, usesWeather, scheduleFields } from '../services/careSchedule.js';
import { getCurrentWeather } from '../services/weatherService.js';
import { logger } from '../utils/logger.js';

// Locations are optional. Seasonal changes and expired observations still matter without weather.
export const adjustWateringSchedules = async () => {
  const users = await prisma.user.findMany({
    where: { plants: { some: {} } },
    select: { location: true, plants: { include: careInputs() } },
  });
  const counts = { adjustedCount: 0, skippedCount: 0, errorCount: 0, usersProcessed: users.length };
  for (const { location, plants } of users) {
    const weather = plants.some(usesWeather) ? await getCurrentWeather(location) : null;
    for (const plant of plants) {
      try {
        const data = scheduleFields(careSchedule(plant, weather));
        if (data.baseWateringFrequency === plant.baseWateringFrequency &&
            data.wateringFrequency === plant.wateringFrequency &&
            +data.nextWateringDate === +plant.nextWateringDate) {
          counts.skippedCount++;
          continue;
        }
        // Do not overwrite a newer observation or watering committed while fetching weather.
        const result = await prisma.plant.updateMany({
          where: { id: plant.id, updatedAt: plant.updatedAt }, data,
        });
        if (result.count) counts.adjustedCount++;
        else counts.skippedCount++;
      } catch {
        counts.errorCount++;
        logger.warn('Unable to refresh a plant check date');
      }
    }
  }
  logger.info('Schedule adjustment complete', counts);
  return counts;
};
