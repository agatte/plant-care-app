import prisma from '../config/database.js';
import cloudinary from '../config/cloudinary.js';
import { analyzePlantHealth, calculateWateringSchedule } from '../services/aiService.js';
import { getCurrentWeather } from '../services/weatherService.js';
import { logger } from '../utils/logger.js';

const MAX_HEALTH_CHECKS_PER_DAY = 5;
const MAX_GROWTH_PHOTOS_PER_PLANT = 50;
// Anthropic's vision API rejects base64 images > 5 MB. Base64 inflates raw bytes by 4/3,
// so the raw upload cap must be 3.75 MB to ensure the encoded payload fits.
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
      wateringLogs: {
        orderBy: { wateredAt: 'desc' },
        take: 1,
      },
      healthChecks: {
        orderBy: { analyzedAt: 'desc' },
        take: 1,
      },
    };

    if (!isPaginated) {
      const plants = await prisma.plant.findMany({ where, include, orderBy });
      return res.json(plants);
    }

    const parsedPage = Math.max(1, parseInt(page) || 1);
    const parsedLimit = Math.max(1, Math.min(100, parseInt(limit) || 20));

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
      data: plants,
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
        wateringLogs: {
          orderBy: { wateredAt: 'desc' },
        },
        healthChecks: {
          orderBy: { analyzedAt: 'desc' },
          take: 5,
        },
        growthPhotos: {
          orderBy: { takenAt: 'desc' },
        },
      },
    });

    if (!plant) {
      return res.status(404).json({ error: 'Plant not found' });
    }

    // Calculate weather adjustment info for display
    let weatherAdjustment = null;
    try {
      const weather = await getCurrentWeather(req.user.location);
      if (weather) {
        const schedule = calculateWateringSchedule(
          plant.type,
          plant.potSize,
          plant.location,
          plant.lightLevel,
          weather.temperature,
          weather.humidity
        );
        if (schedule.multiplier !== 1.0) {
          weatherAdjustment = {
            baseFrequency: schedule.baseFrequency,
            adjustedFrequency: schedule.frequency,
            temperature: weather.temperature,
            humidity: weather.humidity,
            multiplier: schedule.multiplier,
          };
        }
      }
    } catch (weatherError) {
      // Non-fatal — just skip weather adjustment info
    }

    res.json({ ...plant, weatherAdjustment });
  } catch (error) {
    logger.error('Get plant error', { error: error.message });
    res.status(500).json({ error: 'Failed to fetch plant' });
  }
};

export const createPlant = async (req, res) => {
  try {
    const { name, type, potSize, location, lightLevel, notes } = req.body;

    // Validate required fields
    if (!name || !type || !potSize || !location || !lightLevel) {
      return res.status(400).json({
        error: 'Name, type, pot size, location, and light level are required',
      });
    }

    // Fetch current weather for user's location
    let weather = null;
    try {
      weather = await getCurrentWeather(req.user.location);
    } catch (weatherError) {
      logger.error('Weather fetch error (non-fatal)', { error: weatherError.message });
    }

    // Calculate initial watering schedule with weather
    const schedule = calculateWateringSchedule(
      type,
      potSize,
      location,
      lightLevel,
      weather?.temperature || null,
      weather?.humidity || null
    );
    const wateringFrequency = schedule.frequency;
    const nextWateringDate = new Date();
    nextWateringDate.setDate(nextWateringDate.getDate() + wateringFrequency);

    // Handle image upload if present
    let imageUrl = null;
    if (req.files && req.files.image) {
      const image = req.files.image;
      
      // Upload to Cloudinary
      const result = await new Promise((resolve, reject) => {
        cloudinary.uploader.upload_stream(
          {
            folder: 'plant-care',
            resource_type: 'image',
            transformation: [
              { width: 800, height: 800, crop: 'limit' },
              { quality: 'auto' },
            ],
          },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        ).end(image.data);
      });

      imageUrl = result.secure_url;
    }

    // Create plant
    const plant = await prisma.plant.create({
      data: {
        name,
        type,
        potSize,
        location,
        lightLevel,
        notes: notes || null,
        imageUrl,
        wateringFrequency,
        baseWateringFrequency: schedule.baseFrequency,
        nextWateringDate,
        userId: req.user.id,
      },
    });

    res.status(201).json({
      message: 'Plant added successfully',
      plant,
      weatherAdjustment: weather ? {
        baseFrequency: schedule.baseFrequency,
        adjustedFrequency: schedule.frequency,
        temperature: weather.temperature,
        humidity: weather.humidity,
        multiplier: schedule.multiplier,
      } : null,
    });
  } catch (error) {
    logger.error('Create plant error', {
      error: error.message,
      stack: error.stack,
      code: error.code,
    });
    res.status(500).json({ error: 'Failed to create plant' });
  }
};

export const updatePlant = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, type, potSize, location, lightLevel, notes, measuredLightData } = req.body;

    // Verify ownership
    const existingPlant = await prisma.plant.findFirst({
      where: { id, userId: req.user.id },
    });

    if (!existingPlant) {
      return res.status(404).json({ error: 'Plant not found' });
    }

    // Handle image upload if present
    let imageUrl = existingPlant.imageUrl;
    if (req.files && req.files.image) {
      const image = req.files.image;
      
      // Delete old image from Cloudinary if exists
      if (existingPlant.imageUrl) {
        try {
          const publicId = existingPlant.imageUrl.split('/').pop().split('.')[0];
          await cloudinary.uploader.destroy(`plant-care/${publicId}`);
        } catch (cloudinaryError) {
          logger.warn('Failed to delete image from Cloudinary', { error: cloudinaryError.message });
        }
      }

      // Upload new image
      const result = await new Promise((resolve, reject) => {
        cloudinary.uploader.upload_stream(
          {
            folder: 'plant-care',
            resource_type: 'image',
            transformation: [
              { width: 800, height: 800, crop: 'limit' },
              { quality: 'auto' },
            ],
          },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        ).end(image.data);
      });

      imageUrl = result.secure_url;
    }

    // Recalculate watering schedule if relevant fields changed
    let updateData = {
      ...(name && { name }),
      ...(type && { type }),
      ...(potSize && { potSize }),
      ...(location && { location }),
      ...(lightLevel && { lightLevel }),
      ...(notes !== undefined && { notes }),
      ...(measuredLightData !== undefined && { measuredLightData }),
      ...(imageUrl && { imageUrl }),
    };

    let weatherAdjustment = null;
    if (type || potSize || location || lightLevel) {
      // Fetch weather for schedule calculation
      let weather = null;
      try {
        weather = await getCurrentWeather(req.user.location);
      } catch (weatherError) {
        logger.error('Weather fetch error (non-fatal)', { error: weatherError.message });
      }

      const schedule = calculateWateringSchedule(
        type || existingPlant.type,
        potSize || existingPlant.potSize,
        location || existingPlant.location,
        lightLevel || existingPlant.lightLevel,
        weather?.temperature || null,
        weather?.humidity || null
      );
      updateData.wateringFrequency = schedule.frequency;
      updateData.baseWateringFrequency = schedule.baseFrequency;

      // Update next watering date from last watering (not today)
      const lastLog = await prisma.wateringLog.findFirst({
        where: { plantId: id },
        orderBy: { wateredAt: 'desc' },
      });
      const baseDate = lastLog ? new Date(lastLog.wateredAt) : new Date();
      const nextWateringDate = new Date(baseDate);
      nextWateringDate.setDate(nextWateringDate.getDate() + schedule.frequency);
      updateData.nextWateringDate = nextWateringDate;

      if (weather) {
        weatherAdjustment = {
          baseFrequency: schedule.baseFrequency,
          adjustedFrequency: schedule.frequency,
          temperature: weather.temperature,
          humidity: weather.humidity,
          multiplier: schedule.multiplier,
        };
      }
    }

    const plant = await prisma.plant.update({
      where: { id },
      data: updateData,
    });

    res.json({
      message: 'Plant updated successfully',
      plant,
      weatherAdjustment,
    });
  } catch (error) {
    logger.error('Update plant error', { error: error.message });
    res.status(500).json({ error: 'Failed to update plant' });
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
    const { id } = req.params;
    const { notes, wateredAt, customDate } = req.body;

    // Verify ownership
    const plant = await prisma.plant.findFirst({
      where: { id, userId: req.user.id },
    });

    if (!plant) {
      return res.status(404).json({ error: 'Plant not found' });
    }

    // Determine watering date (custom or now)
    // Accept both wateredAt (new) and customDate (old) for backwards compatibility
    let wateringDate;
    const dateInput = wateredAt || customDate;
    if (dateInput) {
      // Set to noon UTC to prevent date-shifting across timezones (±12hr buffer)
      wateringDate = new Date(dateInput + 'T12:00:00Z');
    } else {
      wateringDate = new Date();
    }

    // Check if plant was already watered on this date
    const startOfDay = new Date(wateringDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(wateringDate);
    endOfDay.setHours(23, 59, 59, 999);

    // Fetch current weather for schedule calculation and logging
    let weather = null;
    try {
      weather = await getCurrentWeather(req.user.location);
    } catch (weatherError) {
      logger.error('Weather fetch error (non-fatal)', { error: weatherError.message });
    }
    const temperature = weather?.temperature || null;

    // Use transaction to prevent race condition on duplicate check
    await prisma.$transaction(async (tx) => {
      const existingLog = await tx.wateringLog.findFirst({
        where: {
          plantId: id,
          wateredAt: {
            gte: startOfDay,
            lte: endOfDay,
          },
        },
      });

      if (existingLog) {
        await tx.wateringLog.update({
          where: { id: existingLog.id },
          data: {
            wateredAt: wateringDate,
            notes: notes || existingLog.notes,
            temperature: temperature,
          },
        });
      } else {
        await tx.wateringLog.create({
          data: {
            plantId: id,
            wateredAt: wateringDate,
            notes: notes || null,
            temperature: temperature,
          },
        });
      }
    });

    // Recalculate watering frequency with current weather
    const schedule = calculateWateringSchedule(
      plant.type,
      plant.potSize,
      plant.location,
      plant.lightLevel,
      temperature,
      weather?.humidity || null
    );

    // Update next watering date from the custom/actual watering date
    const nextWateringDate = new Date(wateringDate);
    nextWateringDate.setDate(nextWateringDate.getDate() + schedule.frequency);

    const updatedPlant = await prisma.plant.update({
      where: { id },
      data: {
        nextWateringDate,
        wateringFrequency: schedule.frequency,
      },
      include: {
        wateringLogs: {
          orderBy: { wateredAt: 'desc' },
          take: 1,
        },
      },
    });

    res.json({
      message: 'Plant watered successfully',
      plant: updatedPlant,
      weatherAdjustment: weather ? {
        baseFrequency: schedule.baseFrequency,
        adjustedFrequency: schedule.frequency,
        temperature: weather.temperature,
        humidity: weather.humidity,
        multiplier: schedule.multiplier,
      } : null,
    });
  } catch (error) {
    logger.error('Water plant error', { error: error.message });
    res.status(500).json({ error: 'Failed to water plant' });
  }
};

export const analyzeHealth = async (req, res) => {
  try {
    const { id } = req.params;

    // Verify ownership
    const plant = await prisma.plant.findFirst({
      where: { id, userId: req.user.id },
    });

    if (!plant) {
      return res.status(404).json({ error: 'Plant not found' });
    }

    // Validate image upload
    if (!req.files || !req.files.image) {
      return res.status(400).json({ error: 'Image is required for health analysis' });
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

    // Convert image to base64 for Claude API
    const imageBase64 = image.data.toString('base64');

    // Fetch recent health checks for context
    const recentHealthChecks = await prisma.healthCheck.findMany({
      where: { plantId: id },
      orderBy: { analyzedAt: 'desc' },
      take: 3,
      select: { status: true, issues: true, analyzedAt: true },
    });

    // Analyze with Claude — pass plant context for tailored recommendations
    const analysis = await analyzePlantHealth(imageBase64, {
      name: plant.name,
      type: plant.type,
      lightLevel: plant.lightLevel,
      wateringFrequency: plant.wateringFrequency,
      mediaType: image.mimetype,
      healthHistory: recentHealthChecks.map(hc => ({
        status: hc.status,
        issues: hc.issues,
        date: hc.analyzedAt.toISOString().split('T')[0],
      })),
    });

    // Optionally upload image to Cloudinary (for temporary storage)
    let imageUrl = null;
    const result = await new Promise((resolve, reject) => {
      cloudinary.uploader.upload_stream(
        {
          folder: 'plant-care/health-checks',
          resource_type: 'image',
        },
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      ).end(image.data);
    });
    imageUrl = result.secure_url;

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
    logger.error('Analyze health error', { error: error.message });
    res.status(500).json({ error: 'Failed to analyze plant health' });
  }
};

// Apply an AI-suggested watering frequency: sets baseWateringFrequency to the suggestion
// and recomputes wateringFrequency with current weather still adjusting on top.
export const applyWateringSuggestion = async (req, res) => {
  try {
    const { id } = req.params;
    const { suggestedFrequency } = req.body;

    if (!Number.isInteger(suggestedFrequency) || suggestedFrequency < 1 || suggestedFrequency > 90) {
      return res.status(400).json({ error: 'suggestedFrequency must be an integer between 1 and 90' });
    }

    // Verify ownership
    const plant = await prisma.plant.findFirst({
      where: { id, userId: req.user.id },
    });

    if (!plant) {
      return res.status(404).json({ error: 'Plant not found' });
    }

    // No-op if already applied
    if (plant.baseWateringFrequency === suggestedFrequency) {
      return res.json({ unchanged: true, plant });
    }

    // Fetch weather (non-fatal)
    let weather = null;
    try {
      weather = await getCurrentWeather(req.user.location);
    } catch (weatherError) {
      logger.error('Weather fetch error (non-fatal)', { error: weatherError.message });
    }

    const schedule = calculateWateringSchedule(
      plant.type,
      plant.potSize,
      plant.location,
      plant.lightLevel,
      weather?.temperature || null,
      weather?.humidity || null,
      suggestedFrequency,
    );

    // Recompute next watering date from last log (or today if none)
    const lastLog = await prisma.wateringLog.findFirst({
      where: { plantId: id },
      orderBy: { wateredAt: 'desc' },
    });
    const baseDate = lastLog ? new Date(lastLog.wateredAt) : new Date();
    const nextWateringDate = new Date(baseDate);
    nextWateringDate.setDate(nextWateringDate.getDate() + schedule.frequency);

    const updatedPlant = await prisma.plant.update({
      where: { id },
      data: {
        baseWateringFrequency: schedule.baseFrequency,
        wateringFrequency: schedule.frequency,
        nextWateringDate,
      },
    });

    res.json({
      message: 'Watering schedule updated',
      plant: updatedPlant,
      weatherAdjustment: weather ? {
        baseFrequency: schedule.baseFrequency,
        adjustedFrequency: schedule.frequency,
        temperature: weather.temperature,
        humidity: weather.humidity,
        multiplier: schedule.multiplier,
      } : null,
    });
  } catch (error) {
    logger.error('Apply watering suggestion error', { error: error.message });
    res.status(500).json({ error: 'Failed to apply watering suggestion' });
  }
};

// Delete watering log
export const deleteWateringLog = async (req, res) => {
  try {
    const { id, logId } = req.params;

    // Verify plant ownership
    const plant = await prisma.plant.findFirst({
      where: { id, userId: req.user.id },
    });

    if (!plant) {
      return res.status(404).json({ error: 'Plant not found' });
    }

    // Verify watering log belongs to this plant
    const wateringLog = await prisma.wateringLog.findFirst({
      where: { id: logId, plantId: id },
    });

    if (!wateringLog) {
      return res.status(404).json({ error: 'Watering log not found' });
    }

    // Delete the watering log
    await prisma.wateringLog.delete({
      where: { id: logId },
    });

    // Recalculate next watering date based on remaining logs
    try {
      const remainingLogs = await prisma.wateringLog.findMany({
        where: { plantId: id },
        orderBy: { wateredAt: 'desc' },
        take: 1,
      });

      let nextWateringDate;

      if (remainingLogs.length > 0) {
        // Get weather for updated calculation (but don't fail if weather unavailable)
        let weather = null;
        try {
          weather = await getCurrentWeather(req.user.location);
        } catch (weatherError) {
          logger.warn('Weather fetch failed during delete', { error: weatherError.message });
        }

        // Recalculate frequency with current weather
        const schedule = calculateWateringSchedule(
          plant.type,
          plant.potSize,
          plant.location,
          plant.lightLevel,
          weather?.temperature || null,
          weather?.humidity || null
        );
        nextWateringDate = new Date(remainingLogs[0].wateredAt);
        nextWateringDate.setDate(nextWateringDate.getDate() + schedule.frequency);
      } else {
        // No watering logs left, set next watering to original frequency from today
        nextWateringDate = new Date();
        nextWateringDate.setDate(nextWateringDate.getDate() + plant.wateringFrequency);
      }

      await prisma.plant.update({
        where: { id },
        data: { nextWateringDate },
      });
    } catch (recalcError) {
      logger.error('Error recalculating watering date after delete', { error: recalcError.message });
      // Don't fail the whole operation - log was still deleted
    }

    res.json({ message: 'Watering log deleted successfully' });
  } catch (error) {
    logger.error('Delete watering log error', { error: error.message });
    res.status(500).json({ error: 'Failed to delete watering log' });
  }
};

// Update plant photo
export const updatePlantPhoto = async (req, res) => {
  try {
    const { id } = req.params;

    // Verify ownership
    const plant = await prisma.plant.findFirst({
      where: { id, userId: req.user.id },
    });

    if (!plant) {
      return res.status(404).json({ error: 'Plant not found' });
    }

    // Check if image was uploaded
    if (!req.files || !req.files.image) {
      return res.status(400).json({ error: 'No image provided' });
    }

    const image = req.files.image;

    // Validate file type
    if (!image.mimetype.startsWith('image/')) {
      return res.status(400).json({ error: 'File must be an image' });
    }

    // Validate file size (10MB max)
    if (image.size > 10 * 1024 * 1024) {
      return res.status(400).json({ error: 'Image must be less than 10MB' });
    }

    // Upload to Cloudinary
    const result = await cloudinary.uploader.upload(image.tempFilePath, {
      folder: 'plant-care',
      transformation: [
        { width: 800, height: 800, crop: 'limit' },
        { quality: 'auto' },
      ],
    });

    // Update plant with new image URL
    const updatedPlant = await prisma.plant.update({
      where: { id },
      data: { imageUrl: result.secure_url },
      include: {
        wateringLogs: {
          orderBy: { wateredAt: 'desc' },
          take: 5,
        },
        healthChecks: {
          orderBy: { analyzedAt: 'desc' },
          take: 3,
        },
      },
    });

    res.json({
      message: 'Photo updated successfully',
      plant: updatedPlant,
    });
  } catch (error) {
    logger.error('Update photo error', { error: error.message });
    res.status(500).json({ error: 'Failed to update photo' });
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

    if (!image.mimetype.startsWith('image/')) {
      return res.status(400).json({ error: 'File must be an image' });
    }

    if (image.size > 10 * 1024 * 1024) {
      return res.status(400).json({ error: 'Image must be less than 10MB' });
    }

    // Enforce 50-photo limit per plant
    const photoCount = await prisma.growthPhoto.count({ where: { plantId: id } });
    if (photoCount >= MAX_GROWTH_PHOTOS_PER_PLANT) {
      return res.status(400).json({ error: `Maximum of ${MAX_GROWTH_PHOTOS_PER_PLANT} growth photos per plant reached` });
    }

    // Upload to Cloudinary
    const result = await new Promise((resolve, reject) => {
      cloudinary.uploader.upload_stream(
        {
          folder: 'plant-care/growth-photos',
          resource_type: 'image',
          transformation: [
            { width: 800, height: 800, crop: 'limit' },
            { quality: 'auto' },
          ],
        },
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      ).end(image.data);
    });

    // Parse takenAt date or default to now
    let photoDate = new Date();
    if (takenAt) {
      // Set to noon UTC to prevent date-shifting across timezones
      photoDate = new Date(takenAt + 'T12:00:00Z');
    }

    const growthPhoto = await prisma.growthPhoto.create({
      data: {
        plantId: id,
        imageUrl: result.secure_url,
        note: note && note.trim() ? note.trim().substring(0, MAX_GROWTH_NOTE_LENGTH) : null,
        takenAt: photoDate,
      },
    });

    res.status(201).json({
      message: 'Growth photo added',
      growthPhoto,
    });
  } catch (error) {
    logger.error('Add growth photo error', { error: error.message });
    res.status(500).json({ error: 'Failed to add growth photo' });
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
