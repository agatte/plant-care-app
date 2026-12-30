import { createHash } from 'node:crypto';
import prisma from '../config/database.js';
import cloudinary from '../config/cloudinary.js';
import { analysisConfigured, analyzePlantHealth } from '../services/aiService.js';
import { careInputs, careSchedule, dayDistance, dayStamp, gardenDay, isAirPlant, hasGrowLight, isOutdoors, latestReading, scheduleFields } from '../services/careSchedule.js';
import { presentList, saveCare, weatherFor } from '../services/plantCare.js';
import { photoError, photoStorageReady, uploadPhoto } from '../services/photoService.js';
import { logger } from '../utils/logger.js';

const owned = req => ({ id: req.params.id, userId: req.user.id });
const missing = res => res.status(404).json({ error: 'Plant not found' });

function careError(res, error, message) {
  if (error.uploadStatus) return res.status(error.uploadStatus).json({ error: error.message });
  logger.error(message, { code: error.code });
  return res.status(500).json({ error: message });
}

function eventDate(value, now) {
  if (!value) return now;
  if (value.length === 10) {
    const today = gardenDay(now);
    if (value > today) return null;
    return value === today ? now : dayStamp(value);
  }
  const date = new Date(value);
  return date <= now ? date : null;
}

const MAX_HEALTH_CHECKS_PER_DAY = 5;
const MAX_GROWTH_PHOTOS_PER_PLANT = 50;
// Keep the existing health photo limit to bound the base64 request size.
const MAX_IMAGE_SIZE_BYTES = 3.75 * 1024 * 1024;
const MAX_GROWTH_NOTE_LENGTH = 500;

export const getAllPlants = async (req, res) => {
  try {
    const { page, limit, sort } = req.query;
    const isPaginated = page !== undefined || limit !== undefined;

    const orderByMap = {
      name: { name: 'asc' },
      dateAdded: { createdAt: 'desc' },
      nextWatering: { nextWateringDate: 'asc' },
    };
    const orderBy = orderByMap[sort] || { createdAt: 'desc' };

    const where = { userId: req.user.id };
    const include = {
      ...careInputs(),
      healthChecks: {
        orderBy: { analyzedAt: 'desc' },
        take: 1,
      },
    };

    const parsedPage = Math.max(1, parseInt(page) || 1);
    const parsedLimit = Math.max(1, Math.min(100, parseInt(limit) || 20));

    // Live conditions may change check order since the last persisted daily run.
    // Sort projected dates before selecting a page so a due pot cannot be left off page one.
    if (!isPaginated || sort === 'nextWatering') {
      const plants = await prisma.plant.findMany({ where, include, orderBy });
      const visible = await presentList(plants, req.user.location);
      if (sort === 'nextWatering') visible.sort((a, b) => a.nextWateringDate - b.nextWateringDate);
      if (!isPaginated) return res.json(visible);
      const start = (parsedPage - 1) * parsedLimit;
      return res.json({
        data: visible.slice(start, start + parsedLimit), total: visible.length,
        page: parsedPage, totalPages: Math.ceil(visible.length / parsedLimit),
      });
    }

    const [plants, total] = await Promise.all([
      prisma.plant.findMany({
        where,
        include,
        orderBy,
        skip: (parsedPage - 1) * parsedLimit,
        take: parsedLimit,
      }),
      prisma.plant.count({ where }),
    ]);

    res.json({
      data: await presentList(plants, req.user.location),
      total,
      page: parsedPage,
      totalPages: Math.ceil(total / parsedLimit),
    });
  } catch (error) {
    logger.error('Get plants error', { error: error.message });
    res.status(500).json({ error: 'Failed to fetch plants' });
  }
};

export const getPlantById = async (req, res) => {
  try {
    const { id } = req.params;

    const plant = await prisma.plant.findFirst({
      where: {
        id,
        userId: req.user.id,
      },
      include: {
        wateringLogs: { orderBy: { wateredAt: 'desc' } },
        moistureReadings: latestReading,
        journalEntries: {
          orderBy: [{ day: 'desc' }, { createdAt: 'desc' }],
          select: { id: true, day: true, kind: true, text: true },
        },
        healthChecks: {
          orderBy: { analyzedAt: 'desc' },
        },
        growthPhotos: {
          orderBy: { takenAt: 'desc' },
        },
      },
    });

    if (!plant) {
      return res.status(404).json({ error: 'Plant not found' });
    }

    const weather = await weatherFor(plant, req.user.location);
    res.json({
      ...plant, ...careSchedule(plant, weather),
      healthAnalysisAvailable: analysisConfigured() && photoStorageReady(),
    });
  } catch (error) {
    logger.error('Get plant error', { error: error.message });
    res.status(500).json({ error: 'Failed to fetch plant' });
  }
};

// Validate partial edits against the saved source. Moving outside or removing a lamp
// clears its timer, so a later move cannot silently reactivate the old schedule.
function applyLightSettings(patch, existing = {}) {
  const plant = { ...existing, ...patch };
  if (isAirPlant(plant.type)) patch.soilMix = null;
  if (isOutdoors(plant.location)) {
    if (patch.lightSource != null || patch.growLightHours != null) return 'Choose an indoor location for a light source.';
    if (existing.lightSource != null) patch.lightSource = null;
    if (existing.growLightHours != null) patch.growLightHours = null;
  } else if (!hasGrowLight(plant.lightSource)) {
    if (patch.growLightHours != null) return 'Choose a grow light before setting its hours.';
    if (existing.growLightHours != null) patch.growLightHours = null;
  }
  return null;
}

export const createPlant = async (req, res) => {
  try {
    const { name, type, potSize, location, lightLevel, notes } = req.body;

    // Validate required fields
    if (!name || !type || !potSize || !location || !lightLevel) {
      return res.status(400).json({
        error: 'Name, type, pot size, location, and light level are required',
      });
    }

    const fields = { name, type, potSize, location, lightLevel, notes: notes || null,
      lightSource: req.body.lightSource, growLightHours: req.body.growLightHours, soilMix: req.body.soilMix };
    const error = applyLightSettings(fields);
    if (error) return res.status(400).json({ error });
    const imageUrl = req.files?.image ? await uploadPhoto(req.files.image) : null;
    const plan = careSchedule(fields, await weatherFor(fields, req.user.location));
    const plant = await prisma.plant.create({
      data: { ...fields, imageUrl, userId: req.user.id, ...scheduleFields(plan) },
    });
    res.status(201).json({ message: 'Plant added successfully', plant, weatherAdjustment: plan.weatherAdjustment });
  } catch (error) {
    return careError(res, error, 'Failed to create plant');
  }
};

export const updatePlant = async (req, res) => {
  try {
    const existing = await prisma.plant.findFirst({ where: owned(req) });
    if (!existing) return missing(res);
    // Only validated keys reach this route. A full edit payload often repeats unchanged care fields.
    const patch = { ...req.body };
    const error = applyLightSettings(patch, existing);
    if (error) return res.status(400).json({ error });
    if (req.files?.image) patch.imageUrl = await uploadPhoto(req.files.image);
    for (const key of Object.keys(patch)) if (patch[key] === existing[key]) delete patch[key];
    const weather = await weatherFor({ ...existing, ...patch }, req.user.location);
    const result = await saveCare(existing.id, req.user.id, weather, () => patch);
    if (!result) return missing(res);
    res.json({ message: 'Plant updated successfully', ...result });
  } catch (error) {
    return careError(res, error, 'Failed to update plant');
  }
};

export const deletePlant = async (req, res) => {
  try {
    const { id } = req.params;

    // Verify ownership
    const plant = await prisma.plant.findFirst({
      where: { id, userId: req.user.id },
      include: { growthPhotos: true },
    });

    if (!plant) {
      return res.status(404).json({ error: 'Plant not found' });
    }

    // Delete main image from Cloudinary if exists
    if (plant.imageUrl) {
      try {
        const publicId = plant.imageUrl.split('/').pop().split('.')[0];
        await cloudinary.uploader.destroy(`plant-care/${publicId}`);
      } catch (cloudinaryError) {
        logger.warn('Failed to delete image from Cloudinary', { error: cloudinaryError.message });
      }
    }

    // Delete growth photo images from Cloudinary
    for (const photo of plant.growthPhotos) {
      try {
        const publicId = photo.imageUrl.split('/').pop().split('.')[0];
        await cloudinary.uploader.destroy(`plant-care/growth-photos/${publicId}`);
      } catch (err) {
        logger.error('Failed to delete growth photo from Cloudinary', { photoId: photo.id, error: err.message });
      }
    }

    // Delete plant (cascades to wateringLogs, healthChecks, and growthPhotos)
    await prisma.plant.delete({ where: { id } });

    res.json({ message: 'Plant deleted successfully' });
  } catch (error) {
    logger.error('Delete plant error', { error: error.message });
    res.status(500).json({ error: 'Failed to delete plant' });
  }
};

export const waterPlant = async (req, res) => {
  try {
    const plant = await prisma.plant.findFirst({ where: owned(req) });
    if (!plant) return missing(res);
    const { wateredAt, customDate, notes } = req.body;
    const now = new Date();
    let alreadyLogged = false;
    const input = wateredAt || customDate;
    const when = eventDate(input, now);
    if (!when) return res.status(400).json({ error: 'Choose a watering date that has already happened.' });
    const weather = await weatherFor(plant, req.user.location);
    const result = await saveCare(plant.id, req.user.id, weather, async tx => {
      // Check the actual garden day, including 23/25 hour days. Keep a known timestamp on repeat taps.
      const nearby = await tx.wateringLog.findMany({
        where: { plantId: plant.id, wateredAt: {
          gte: new Date(+when - 26 * 3600000), lte: new Date(+when + 26 * 3600000),
        } },
      });
      const previous = nearby.find(log => gardenDay(log.wateredAt) === gardenDay(when));
      alreadyLogged = Boolean(previous);
      if (!previous) {
        await tx.wateringLog.create({ data: {
          plantId: plant.id, wateredAt: when, notes: notes || null,
          temperature: input ? null : weather?.temperature ?? null,
        } });
      } else if (notes && !previous.notes) {
        await tx.wateringLog.update({ where: { id: previous.id }, data: { notes } });
      }
      return {};
    });
    if (!result) return missing(res);
    res.json({ message: alreadyLogged ? 'Already watered on this date' : 'Plant watered successfully', alreadyLogged, ...result });
  } catch (error) {
    return careError(res, error, 'Failed to record watering');
  }
};

function journalData({ day, kind, text }) {
  const digest = createHash('sha256').update(JSON.stringify([day, kind, text.normalize().replace(/\s+/g, ' ')])).digest('hex');
  return { day, kind, text, digest };
}

export const addJournal = async (req, res) => {
  try {
    const plant = await prisma.plant.findFirst({ where: owned(req), select: { id: true } });
    if (!plant) return missing(res);
    const { count } = await prisma.journalEntry.createMany({
      data: req.body.entries.map(entry => ({ plantId: plant.id, ...journalData(entry) })),
      skipDuplicates: true,
    });
    res.status(201).json({ added: count, skipped: req.body.entries.length - count });
  } catch (error) {
    return careError(res, error, 'Could not save journal entries');
  }
};

export const editJournal = async (req, res) => {
  try {
    const { count } = await prisma.journalEntry.updateMany({
      where: { id: req.params.entryId, plantId: req.params.id, plant: owned(req) },
      data: journalData(req.body),
    });
    if (!count) return missing(res);
    res.json({ updated: count });
  } catch (error) {
    if (error.code === 'P2002') return res.status(409).json({ error: 'This note already exists.' });
    return careError(res, error, 'Could not update journal entry');
  }
};

export const addMoistureReading = async (req, res) => {
  try {
    const plant = await prisma.plant.findFirst({ where: owned(req) });
    if (!plant) return missing(res);
    if (isAirPlant(plant.type)) return res.status(400).json({ error: 'Air plants have no soil to check.' });
    const observedAt = eventDate(req.body.observedAt, new Date());
    if (!observedAt) return res.status(400).json({ error: 'Choose a past or current observation time.' });
    const unit = { touch: null, meter: '1-10', sensor: '%' }[req.body.method];
    let reading;
    const weather = await weatherFor(plant, req.user.location);
    const result = await saveCare(plant.id, req.user.id, weather, async tx => {
      reading = await tx.moistureReading.create({
        data: { ...req.body, plantId: plant.id, unit, observedAt },
      });
      return {};
    });
    if (!result) return missing(res);
    res.status(201).json({ reading, ...result });
  } catch (error) {
    return careError(res, error, 'Failed to record soil moisture');
  }
};

export const analyzeHealth = async (req, res) => {
  try {
    const { id } = req.params;

    const share = req.body?.includeJournal === 'true';
    const plant = await prisma.plant.findFirst({
      where: owned(req),
      include: {
        wateringLogs: { orderBy: { wateredAt: 'desc' }, take: 5 },
        moistureReadings: latestReading,
        ...(share && { journalEntries: {
          orderBy: [{ day: 'desc' }, { createdAt: 'desc' }], take: 8,
          select: { kind: true, day: true, text: true },
        } }),
      },
    });
    if (!plant) return missing(res);
    const issue = photoError(req.files?.image);
    if (issue) return res.status(400).json({ error: issue });
    if (!analysisConfigured() || !photoStorageReady()) {
      return res.status(503).json({ error: 'Health checks need both photo storage and OpenAI. No analysis was run.' });
    }

    // Rate limit: max 5 health checks per plant per day
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const recentChecks = await prisma.healthCheck.count({
      where: { plantId: plant.id, createdAt: { gte: oneDayAgo } },
    });
    if (recentChecks >= MAX_HEALTH_CHECKS_PER_DAY) {
      return res.status(429).json({
        error: `Analysis limit reached. You can analyze this plant up to ${MAX_HEALTH_CHECKS_PER_DAY} times per day.`,
      });
    }

    const image = req.files.image;

    // Validate image type and size
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(image.mimetype)) {
      return res.status(400).json({ error: 'Invalid image type. Supported formats: JPEG, PNG, WebP' });
    }
    if (image.size > MAX_IMAGE_SIZE_BYTES) {
      return res.status(400).json({ error: 'Image too large. Maximum size is 3.75MB' });
    }

    // Send the validated image directly, without a public image URL.
    const imageBase64 = image.data.toString('base64');

    // Fetch recent health checks for context
    const recentHealthChecks = await prisma.healthCheck.findMany({
      where: { plantId: id },
      orderBy: { analyzedAt: 'desc' },
      take: 3,
      select: { status: true, issues: true, analyzedAt: true },
    });

    const { carePlan, baseWateringFrequency } = careSchedule(plant);
    const lastWater = plant.wateringLogs[0]?.wateredAt;
    const analysis = await analyzePlantHealth(imageBase64, {
      type: plant.type, lightLevel: plant.lightLevel, potSize: plant.potSize,
      lightSource: plant.lightSource, scheduledLightHours: plant.growLightHours, soilMix: carePlan.soilApplicable ? plant.soilMix : null,
      today: gardenDay(), soilApplicable: carePlan.soilApplicable,
      loggedWaterings: plant.wateringLogs.map(log => log.wateredAt),
      readings: carePlan.soilApplicable ? (plant.moistureReadings || []).slice(0, 8).map(
        ({ observedAt, method, condition, depthInches, value, unit, temperatureF, humidityPercent }) =>
          ({ observedAt, method, condition, depthInches, value, unit, temperatureF, humidityPercent })
      ) : [],
      ...(share && {
        plantNotes: plant.notes?.slice(0, 1000),
        journal: plant.journalEntries.map(({ day, kind, text }) => ({ day, kind, text: text.slice(0, 600) })),
      }),
      outdoor: carePlan.outdoor, baseCheckDays: baseWateringFrequency,
      daysSinceLastLoggedWater: lastWater ? dayDistance(gardenDay(lastWater), gardenDay()) : null,
      soil: carePlan.signal,
      depthInches: carePlan.signalDepth,
      mediaType: image.mimetype,
      healthHistory: recentHealthChecks.map(hc => ({
        status: hc.status, issues: hc.issues, date: gardenDay(hc.analyzedAt),
      })),
    });
    const imageUrl = await uploadPhoto(image, 'plant-care/health-checks');

    // Save health check
    const healthCheck = await prisma.healthCheck.create({
      data: {
        plantId: id,
        imageUrl,
        status: analysis.status,
        issues: analysis.issues,
        recommendations: analysis.recommendations,
        suggestedWateringFrequencyDays: analysis.suggestedWateringFrequencyDays,
      },
    });

    res.json({
      message: 'Health analysis completed',
      healthCheck,
    });
  } catch (error) {
    logger.warn('Health check was not saved');
    return res.status(error.uploadStatus || 502).json({
      error: error.uploadStatus ? error.message : 'No health check was saved. Analysis failed or returned an incomplete result. Try again later.',
    });
  }
};

export const applyWateringSuggestion = async (req, res) => {
  try {
    const { suggestedFrequency } = req.body;
    if (!Number.isInteger(suggestedFrequency) || suggestedFrequency < 1 || suggestedFrequency > 90) {
      return res.status(400).json({ error: 'Choose a base interval of 1 to 90 days.' });
    }
    const plant = await prisma.plant.findFirst({ where: owned(req) });
    if (!plant) return missing(res);
    const weather = await weatherFor(plant, req.user.location);
    const result = await saveCare(plant.id, req.user.id, weather, () => ({ wateringOverrideDays: suggestedFrequency }));
    if (!result) return missing(res);
    res.json({ message: 'Check interval saved', unchanged: plant.wateringOverrideDays === suggestedFrequency, ...result });
  } catch (error) {
    return careError(res, error, 'Failed to update watering schedule');
  }
};

export const deleteWateringLog = async (req, res) => {
  try {
    const plant = await prisma.plant.findFirst({ where: owned(req) });
    if (!plant) return missing(res);
    const weather = await weatherFor(plant, req.user.location);
    const result = await saveCare(plant.id, req.user.id, weather, async tx => {
      const removed = await tx.wateringLog.deleteMany({ where: { id: req.params.logId, plantId: plant.id } });
      return removed.count ? {} : null;
    });
    if (!result) return res.status(404).json({ error: 'Watering log not found' });
    res.json({ message: 'Watering log deleted successfully', ...result });
  } catch (error) {
    return careError(res, error, 'Failed to delete watering log');
  }
};

export const updatePlantPhoto = async (req, res) => {
  try {
    const existing = await prisma.plant.findFirst({ where: owned(req) });
    if (!existing) return missing(res);
    const imageUrl = await uploadPhoto(req.files?.image);
    const plant = await prisma.plant.update({
      where: owned(req), data: { imageUrl },
      include: {
        wateringLogs: { orderBy: { wateredAt: 'desc' }, take: 5 },
        healthChecks: { orderBy: { analyzedAt: 'desc' }, take: 3 },
      },
    });
    res.json({ message: 'Photo updated successfully', plant });
  } catch (error) {
    return careError(res, error, 'Failed to update photo');
  }
};

// Growth photo endpoints
export const addGrowthPhoto = async (req, res) => {
  try {
    const { id } = req.params;
    const { note, takenAt } = req.body;

    // Verify ownership
    const plant = await prisma.plant.findFirst({
      where: { id, userId: req.user.id },
    });

    if (!plant) {
      return res.status(404).json({ error: 'Plant not found' });
    }

    // Validate image upload
    if (!req.files || !req.files.image) {
      return res.status(400).json({ error: 'Image is required' });
    }

    const image = req.files.image;

    const issue = photoError(image);
    if (issue) return res.status(400).json({ error: issue });

    // Enforce 50-photo limit per plant
    const photoCount = await prisma.growthPhoto.count({ where: { plantId: id } });
    if (photoCount >= MAX_GROWTH_PHOTOS_PER_PLANT) {
      return res.status(400).json({ error: `Maximum of ${MAX_GROWTH_PHOTOS_PER_PLANT} growth photos per plant reached` });
    }

    const photoDate = eventDate(takenAt, new Date());
    if (!photoDate) return res.status(400).json({ error: 'Choose a photo date that has already happened.' });
    const imageUrl = await uploadPhoto(image, 'plant-care/growth-photos');

    const growthPhoto = await prisma.growthPhoto.create({
      data: {
        plantId: id,
        imageUrl,
        note: note && note.trim() ? note.trim().substring(0, MAX_GROWTH_NOTE_LENGTH) : null,
        takenAt: photoDate,
      },
    });

    res.status(201).json({
      message: 'Growth photo added',
      growthPhoto,
    });
  } catch (error) {
    return careError(res, error, 'Failed to add growth photo');
  }
};

export const getGrowthPhotos = async (req, res) => {
  try {
    const { id } = req.params;

    // Verify ownership
    const plant = await prisma.plant.findFirst({
      where: { id, userId: req.user.id },
    });

    if (!plant) {
      return res.status(404).json({ error: 'Plant not found' });
    }

    const growthPhotos = await prisma.growthPhoto.findMany({
      where: { plantId: id },
      orderBy: { takenAt: 'desc' },
    });

    res.json(growthPhotos);
  } catch (error) {
    logger.error('Get growth photos error', { error: error.message });
    res.status(500).json({ error: 'Failed to fetch growth photos' });
  }
};

export const deleteGrowthPhoto = async (req, res) => {
  try {
    const { id, photoId } = req.params;

    // Verify plant ownership
    const plant = await prisma.plant.findFirst({
      where: { id, userId: req.user.id },
    });

    if (!plant) {
      return res.status(404).json({ error: 'Plant not found' });
    }

    // Verify growth photo belongs to this plant
    const growthPhoto = await prisma.growthPhoto.findFirst({
      where: { id: photoId, plantId: id },
    });

    if (!growthPhoto) {
      return res.status(404).json({ error: 'Growth photo not found' });
    }

    // Delete from Cloudinary
    try {
      const publicId = growthPhoto.imageUrl.split('/').pop().split('.')[0];
      await cloudinary.uploader.destroy(`plant-care/growth-photos/${publicId}`);
    } catch (err) {
      logger.error('Failed to delete growth photo from Cloudinary', { error: err.message });
    }

    // Delete from database
    await prisma.growthPhoto.delete({ where: { id: photoId } });

    res.json({ message: 'Growth photo deleted' });
  } catch (error) {
    logger.error('Delete growth photo error', { error: error.message });
    res.status(500).json({ error: 'Failed to delete growth photo' });
  }
};
