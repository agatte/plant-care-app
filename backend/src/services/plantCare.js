import prisma from '../config/database.js';
import { careInputs, careSchedule, latestWater, usesWeather, scheduleFields } from './careSchedule.js';
import { getCurrentWeather } from './weatherService.js';

export const weatherFor = (plant, city) => usesWeather(plant) ? getCurrentWeather(city) : null;

// All changes to a pot's schedule and its source events commit together.
// Resolve weather before entering this transaction so the row lock never waits for a provider.
export async function saveCare(id, userId, weather, change) {
  return prisma.$transaction(async tx => {
    const locked = await tx.$queryRaw`SELECT id FROM plants WHERE id = ${id} AND "userId" = ${userId} FOR UPDATE`;
    if (!locked.length) return null;
    const patch = await change(tx);
    if (patch === null) return null;
    const current = await tx.plant.findUnique({ where: { id }, include: careInputs() });
    const plan = careSchedule({ ...current, ...patch }, weather);
    const plant = await tx.plant.update({
      where: { id }, data: { ...patch, ...scheduleFields(plan) },
      include: { wateringLogs: latestWater },
    });
    return { plant, weatherAdjustment: plan.weatherAdjustment };
  });
}

// Project the same current estimate on reads without writing to the database.
// The plant list is also Home Hub's feed. Never include raw soil history there.
export async function presentList(plants, city) {
  const weather = plants.some(usesWeather) ? await getCurrentWeather(city) : null;
  const now = new Date();
  return plants.map(plant => {
    const { moistureReadings, lightSource, growLightHours, soilMix, ...visible } = plant;
    return { ...visible, ...scheduleFields(careSchedule(plant, weather, now)) };
  });
}
