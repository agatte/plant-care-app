import prisma from '../config/database.js';
import cloudinary from '../config/cloudinary.js';
import { analyzePlantHealth, calculateWateringSchedule } from '../services/aiService.js';
import { getCurrentWeather } from '../services/weatherService.js';

export const getAllPlants = async (req, res) => {
  try {
    const plants = await prisma.plant.findMany({
      where: { userId: req.user.id },
      include: {
        wateringLogs: {
          orderBy: { wateredAt: 'desc' },
          take: 1,
        },
        healthChecks: {
          orderBy: { analyzedAt: 'desc' },
          take: 1,
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(plants);
  } catch (error) {
    console.error('Get plants error:', error);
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

    res.json(plant);
  } catch (error) {
    console.error('Get plant error:', error);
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
    let temperature = null;
    try {
      const weather = await getCurrentWeather(req.user.location);
      temperature = weather?.temperature || null;
    } catch (weatherError) {
      console.error('Weather fetch error (non-fatal):', weatherError.message);
      // Continue without weather data
    }

    // Calculate initial watering schedule with weather
    const wateringFrequency = calculateWateringSchedule(
      type, 
      potSize, 
      location, 
      lightLevel, 
      temperature
    );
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
        nextWateringDate,
        userId: req.user.id,
      },
    });

    res.status(201).json({
      message: 'Plant added successfully',
      plant,
    });
  } catch (error) {
    console.error('Create plant error:', error);
    console.error('Error details:', {
      message: error.message,
      stack: error.stack,
      code: error.code,
    });
    res.status(500).json({ error: 'Failed to create plant', details: error.message });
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
        const publicId = existingPlant.imageUrl.split('/').pop().split('.')[0];
        await cloudinary.uploader.destroy(`plant-care/${publicId}`);
      }

      // Upload new image
      const result = await new Promise((resolve, reject) => {
        cloudinary.uploader.upload_stream(
          {
            folder: 'plant-care',
            resource_type: 'image',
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

    if (type || potSize || location || lightLevel) {
      const wateringFrequency = calculateWateringSchedule(
        type || existingPlant.type,
        potSize || existingPlant.potSize,
        location || existingPlant.location,
        lightLevel || existingPlant.lightLevel
      );
      updateData.wateringFrequency = wateringFrequency;
      
      // Update next watering date based on new frequency
      const nextWateringDate = new Date();
      nextWateringDate.setDate(nextWateringDate.getDate() + wateringFrequency);
      updateData.nextWateringDate = nextWateringDate;
    }

    const plant = await prisma.plant.update({
      where: { id },
      data: updateData,
    });

    res.json({
      message: 'Plant updated successfully',
      plant,
    });
  } catch (error) {
    console.error('Update plant error:', error);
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
      const publicId = plant.imageUrl.split('/').pop().split('.')[0];
      await cloudinary.uploader.destroy(`plant-care/${publicId}`);
    }

    // Delete growth photo images from Cloudinary
    for (const photo of plant.growthPhotos) {
      try {
        const publicId = photo.imageUrl.split('/').pop().split('.')[0];
        await cloudinary.uploader.destroy(`plant-care/growth-photos/${publicId}`);
      } catch (err) {
        console.error(`Failed to delete growth photo ${photo.id} from Cloudinary:`, err.message);
      }
    }

    // Delete plant (cascades to wateringLogs, healthChecks, and growthPhotos)
    await prisma.plant.delete({ where: { id } });

    res.json({ message: 'Plant deleted successfully' });
  } catch (error) {
    console.error('Delete plant error:', error);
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
      // Parse the date string and set to noon local time to avoid timezone issues
      wateringDate = new Date(dateInput + 'T12:00:00');
    } else {
      wateringDate = new Date();
    }

    // Check if plant was already watered on this date
    const startOfDay = new Date(wateringDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(wateringDate);
    endOfDay.setHours(23, 59, 59, 999);

    const existingLog = await prisma.wateringLog.findFirst({
      where: {
        plantId: id,
        wateredAt: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
    });

    // If already watered today, update the existing log instead of creating duplicate
    if (existingLog) {
      await prisma.wateringLog.update({
        where: { id: existingLog.id },
        data: {
          wateredAt: wateringDate,
          notes: notes || existingLog.notes,
        },
      });
    } else {
      // Create new watering log
      await prisma.wateringLog.create({
        data: {
          plantId: id,
          wateredAt: wateringDate,
          notes: notes || null,
        },
      });
    }

    // Fetch current weather for updated calculation
    const weather = await getCurrentWeather(req.user.location);
    const temperature = weather?.temperature || null;

    // Recalculate watering frequency with current weather
    const wateringFrequency = calculateWateringSchedule(
      plant.type,
      plant.potSize,
      plant.location,
      plant.lightLevel,
      temperature
    );

    // Update next watering date from the custom/actual watering date
    const nextWateringDate = new Date(wateringDate);
    nextWateringDate.setDate(nextWateringDate.getDate() + wateringFrequency);

    const updatedPlant = await prisma.plant.update({
      where: { id },
      data: { 
        nextWateringDate,
        wateringFrequency // Update frequency in case weather changed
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
    });
  } catch (error) {
    console.error('Water plant error:', error);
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
    if (recentChecks >= 5) {
      return res.status(429).json({
        error: 'Analysis limit reached. You can analyze this plant up to 5 times per day.',
      });
    }

    const image = req.files.image;

    // Convert image to base64 for Claude API
    const imageBase64 = image.data.toString('base64');

    // Analyze with Claude — pass plant context for tailored recommendations
    const analysis = await analyzePlantHealth(imageBase64, {
      name: plant.name,
      type: plant.type,
      lightLevel: plant.lightLevel,
      wateringFrequency: plant.wateringFrequency,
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
      },
    });

    res.json({
      message: 'Health analysis completed',
      healthCheck,
    });
  } catch (error) {
    console.error('Analyze health error:', error);
    res.status(500).json({ error: 'Failed to analyze plant health' });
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
        let temperature = null;
        try {
          const weather = await getCurrentWeather(req.user.location);
          temperature = weather?.temperature || null;
        } catch (weatherError) {
          console.warn('Weather fetch failed during delete, using null temperature:', weatherError.message);
        }

        nextWateringDate = calculateNextWatering(
          plant.wateringFrequency,
          remainingLogs[0].wateredAt,
          temperature
        );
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
      console.error('Error recalculating watering date after delete:', recalcError);
      // Don't fail the whole operation - log was still deleted
    }

    res.json({ message: 'Watering log deleted successfully' });
  } catch (error) {
    console.error('Delete watering log error:', error);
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
    console.error('Update photo error:', error);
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
    if (photoCount >= 50) {
      return res.status(400).json({ error: 'Maximum of 50 growth photos per plant reached' });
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
      photoDate = new Date(takenAt + 'T12:00:00');
    }

    const growthPhoto = await prisma.growthPhoto.create({
      data: {
        plantId: id,
        imageUrl: result.secure_url,
        note: note && note.trim() ? note.trim().substring(0, 500) : null,
        takenAt: photoDate,
      },
    });

    res.status(201).json({
      message: 'Growth photo added',
      growthPhoto,
    });
  } catch (error) {
    console.error('Add growth photo error:', error);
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
    console.error('Get growth photos error:', error);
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
      console.error('Failed to delete growth photo from Cloudinary:', err.message);
    }

    // Delete from database
    await prisma.growthPhoto.delete({ where: { id: photoId } });

    res.json({ message: 'Growth photo deleted' });
  } catch (error) {
    console.error('Delete growth photo error:', error);
    res.status(500).json({ error: 'Failed to delete growth photo' });
  }
};
