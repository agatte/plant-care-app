// The home garden keeps Eastern calendar days even when the phone travels or the server runs in UTC.
const calendar = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/New_York' });
export const isAirPlant = type => /^(?:air\s+plant|tillandsia)(?:\s|$)/i.test(type?.trim() || '');
export const gardenDay = (instant = new Date()) => calendar.format(new Date(instant));
export const dayStamp = day => new Date(day + 'T12:00:00Z');
export const dayDistance = (from, to) => (dayStamp(to) - dayStamp(from)) / 86400000;
export const shiftDay = (day, count) => new Date(+dayStamp(day) + count * 86400000).toISOString().slice(0, 10);
export const isOutdoors = location => ['Balcony', 'Patio'].includes(location);
export const hasGrowLight = source => source === 'mixed' || source === 'grow';
export const usesWeather = plant => isOutdoors(plant.location) ||
  plant.lightSource === 'window' || plant.lightSource === 'mixed';
export const latestReading = { orderBy: [{ observedAt: 'desc' }, { createdAt: 'desc' }] };
export const latestWater = { orderBy: { wateredAt: 'desc' }, take: 1 };
const hour = 3600000;
export const careInputs = () => ({
  wateringLogs: latestWater,
  moistureReadings: {
    ...latestReading,
    where: { observedAt: { gte: new Date(Date.now() - 48 * hour) } },
    select: { observedAt: true, condition: true, depthInches: true, temperatureF: true, humidityPercent: true },
  },
});

// Starting estimates for a soil check, in ordinary, winter and summer conditions.
// An explicit choice replaces this estimate. Neither is evidence of actual watering.
const tropical = [7, 10, 5];
const dryMix = [14, 21, 10];
const guides = new Map([
  ['monstera', tropical], ['pothos', tropical], ['spider plant', tropical],
  ['peace lily', tropical], ['rubber plant', tropical], ['philodendron', tropical],
  ['money tree', [7, 9, 5]], ['snake plant', dryMix], ['zz plant', dryMix],
  ['succulent', dryMix], ['aloe vera', dryMix], ['jade plant', dryMix],
  ['cactus', [21, 28, 14]], ['fern', [5, 7, 3]], ['air plant', [4, 7, 3]],
]);
const aliases = new Map([
  ['monstera deliciosa', 'monstera'], ['swiss cheese plant', 'monstera'],
  ['pachira aquatica', 'money tree'], ['braided money tree', 'money tree'],
  ['zz', 'zz plant'], ['zamioculcas zamiifolia', 'zz plant'],
  ['dracaena trifasciata', 'snake plant'], ['sansevieria', 'snake plant'],
  ['boston fern', 'fern'],
]);
const lights = new Map([
  ['Direct sunlight', 0.8], ['Bright light with some direct sun', 0.9],
  ['Bright indirect light', 1], ['Medium light', 1.2], ['Low light', 1.4],
]);
const tips = new Map([
  ['monstera', 'Check 2–3 inches down in more than one spot, especially in a large shared pot. Compare new yellowing with older leaf damage before changing care.'],
  ['money tree', 'Check below the surface and lift the nursery pot. If water runs straight through, check whether the mix absorbed it. Empty any outer pot. Compare new growth with drooping lower leaves.'],
  ['snake plant', 'Let the mix dry through. Check deeper in the pot and empty any water in the saucer.'],
  ['zz plant', 'Let the mix dry through before watering. Check deeper in the pot and make sure the base is firm.'],
  ['air plant', 'Check the leaves and airflow. Air plants have no potting soil to test.'],
]);

function climateFactor(temperature, humidity) {
  const heat = !Number.isFinite(temperature) ? 1 : temperature < 50 ? 1.3 :
    temperature < 60 ? 1.15 : temperature < 75 ? 1 : temperature < 85 ? 0.9 : temperature < 95 ? 0.8 : 0.7;
  const air = !Number.isFinite(humidity) ? 1 : humidity < 20 ? 0.85 :
    humidity < 40 ? 0.95 : humidity < 60 ? 1 : humidity < 80 ? 1.1 : 1.2;
  // A single observation is a weak signal. Limit the change to +/-25%, at most two days.
  return Math.max(0.75, Math.min(1.25, heat * air));
}

export function careSchedule(plant, weather = null, now = new Date()) {
  const today = gardenDay(now);
  const month = Number(today.slice(5, 7));
  const season = month === 12 || month <= 2 ? 'winter' : month >= 6 && month <= 8 ? 'summer' :
    month < 6 ? 'spring' : 'fall';
  const type = plant.type.trim().toLowerCase().replace(/\s+/g, ' ');
  const species = isAirPlant(type) ? 'air plant' : aliases.get(type) ?? type;
  const guide = guides.get(species) ?? tropical;
  const seasonal = guide[season === 'winter' ? 1 : season === 'summer' ? 2 : 0];
  const pot = plant.potSize.startsWith('Small') ? 0.8 : plant.potSize.startsWith('Extra Large') ? 1.3 :
    plant.potSize.startsWith('Large') ? 1.2 : 1;
  const light = lights.get(plant.lightLevel) ?? 1;
  const outdoor = isOutdoors(plant.location);
  // These are small inspection-time heuristics. Hours alone say nothing about light at the leaves.
  const lampSupported = !outdoor && hasGrowLight(plant.lightSource) &&
    plant.growLightHours >= 8 && lights.has(plant.lightLevel) && light <= 1.2;
  const lampDays = lampSupported && season === 'winter' && seasonal > guide[0] ? -1 : 0;
  const mixDays = species === 'air plant' ? 0 :
    plant.soilMix === 'fast' ? -1 : plant.soilMix === 'retentive' ? 1 : 0;
  const automaticDays = Math.max(1, Math.round(seasonal * pot * light) + lampDays + mixDays);
  const base = plant.wateringOverrideDays ?? automaticDays;

  const last = plant.wateringLogs?.[0]?.wateredAt;
  const readings = plant.moistureReadings ?? [];
  const latest = readings[0];
  const within = (r, hours) => {
    const age = now - new Date(r.observedAt);
    return age >= 0 && age < hours * hour;
  };
  const afterWater = r => !last || new Date(r.observedAt) > new Date(last);
  // A raw instrument value must not clear an interpretation or room measurement.
  const recent = species === 'air plant' ? [] : readings.filter(r => r.condition && within(r, 48) && afterWater(r));
  let reading = recent[0];
  // A dry surface or unknown depth cannot undo a recent, deeper damp check.
  // The readings arrive newest first. A dry recheck at depth can clear the hold.
  if (reading?.condition === 'dry') {
    let dryDepth = 0;
    for (const spot of recent) {
      if (spot.condition === 'dry') dryDepth = Math.max(dryDepth, spot.depthInches ?? 0);
      else if (spot.depthInches > dryDepth) {
        reading = spot;
        break;
      }
    }
  }
  // A humidity-only observation must not erase the latest room temperature, or vice versa.
  const roomValue = key => readings.find(r => Number.isFinite(r[key]) && within(r, 24))?.[key] ?? null;
  const temperature = outdoor ? weather?.temperature ?? null : roomValue('temperatureF');
  const humidity = outdoor ? weather?.humidity ?? null : roomValue('humidityPercent');
  const source = temperature === null && humidity === null ? null : outdoor ? 'outdoor' : 'room';
  const factor = climateFactor(temperature, humidity);
  // A single cloudy hour (especially at night) is not a change in a pot's usual light.
  // Mixed light needs a stronger signal. A regular lamp buffers changes in daylight.
  const clouds = usesWeather(plant) ? weather?.daylightCloudPercent : null;
  const daylightCloudPercent = Number.isFinite(clouds) && clouds >= 0 && clouds <= 100 ? clouds : null;
  const threshold = !outdoor && plant.lightSource === 'mixed' ? 90 : 75;
  const sky = daylightCloudPercent === null || lampSupported ? 0 :
    daylightCloudPercent >= threshold ? 1 : daylightCloudPercent <= 100 - threshold ? -1 : 0;
  const bounded = delta => Math.max(1, Math.min(90, base + Math.max(-2, Math.min(2, delta))));
  const climateDays = bounded(Math.round(base * factor) - base) - base;
  const frequency = bounded(climateDays + sky);
  const skyDays = frequency - base - climateDays;
  // Unknown watering history means inspect the pot when added, never assume it was watered.
  const anchor = gardenDay(last ?? plant.createdAt ?? now);
  const baselineDay = last ? shiftDay(anchor, frequency) : anchor;
  let checkDay = baselineDay;
  let signal = null;
  if (reading && species !== 'air plant') {
    const observed = gardenDay(reading.observedAt);
    signal = reading.condition;
    if (signal === 'dry') {
      // Ask for a closer check. Surface dryness alone cannot establish root moisture.
      if (checkDay > observed) checkDay = observed;
    } else {
      const recheck = shiftDay(observed, 2);
      if (checkDay < recheck) checkDay = recheck;
    }
  }

  return {
    baseWateringFrequency: base,
    wateringFrequency: frequency,
    nextWateringDate: dayStamp(checkDay),
    carePlan: {
      season, automaticDays, seasonalDays: seasonal, generic: !guides.has(species),
      guideKey: guides.has(species) ? species : null,
      potFactor: pot, lightFactor: light, climate: source, temperature, humidity,
      sunriseAt: usesWeather(plant) ? weather?.sunriseAt ?? null : null,
      sunsetAt: usesWeather(plant) ? weather?.sunsetAt ?? null : null,
      lampSupported, lampDays, mixDays, daylightCloudPercent, skyDays, climateDays,
      weatherAt: source === 'outdoor' ? weather.observedAt : null,
      outdoor, baselineDay, signal, signalDepth: reading?.depthInches ?? null,
      signalAt: reading?.observedAt ?? null, dryAbove: reading !== recent[0] && recent[0].depthInches != null,
      soilApplicable: species !== 'air plant',
      readingState: !latest ? null : !afterWater(latest) ? 'beforeWater' : !within(latest, 48) ? 'old' : 'recent',
      tip: tips.get(species) ?? (guide === dryMix || species === 'cactus'
        ? 'Check that the mix has dried through before watering. Empty the saucer.'
        : 'Check below the surface and compare the pot’s weight. If it is still damp, wait and check again.'),
    },
    weatherAdjustment: source === 'outdoor' ? {
      baseFrequency: base, adjustedFrequency: frequency, temperature, humidity, multiplier: frequency / base,
    } : null,
  };
}

// Persist only the three schedule fields already consumed by Home Hub and reminders.
export function scheduleFields(plan) {
  const { baseWateringFrequency, wateringFrequency, nextWateringDate } = plan;
  return { baseWateringFrequency, wateringFrequency, nextWateringDate };
}
