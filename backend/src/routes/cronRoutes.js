import express from 'express';
import prisma from '../config/database.js';
import { Resend } from 'resend';
import { generateWateringReminderEmail, generateWeeklySummaryEmail } from '../utils/emailTemplates.js';
import { calculateWateringSchedule } from '../services/aiService.js';
import { getCurrentWeather, getTemperatureMultiplier, getHumidityMultiplier } from '../services/weatherService.js';

const router = express.Router();
const resend = new Resend(process.env.RESEND_API_KEY);

// Verify cron secret (Railway will send this in header)
const verifyCronSecret = (req, res, next) => {
  const cronSecret = req.headers['x-cron-secret'];
  
  if (cronSecret !== process.env.CRON_SECRET) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  
  next();
};

// Send daily watering reminders
router.post('/send-watering-reminders', verifyCronSecret, async (req, res) => {
  try {
    console.log('Starting daily watering reminder cron job...');
    
    // Get all users who have email notifications enabled
    const users = await prisma.user.findMany({
      where: {
        emailNotifications: true,
        emailVerified: true,
        notificationFrequency: 'daily',
      },
      include: {
        plants: {
          include: {
            wateringLogs: {
              orderBy: {
                wateredAt: 'desc',
              },
              take: 1,
            },
          },
        },
      },
    });

    console.log(`Found ${users.length} users with email notifications enabled`);

    let emailsSent = 0;
    let errors = 0;

    // Process each user
    for (const user of users) {
      try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        // Find plants that need watering today or are overdue
        const plantsToWater = user.plants.filter(plant => {
          const nextWatering = new Date(plant.nextWateringDate);
          nextWatering.setHours(0, 0, 0, 0);
          return nextWatering <= today;
        });

        if (plantsToWater.length === 0) {
          console.log(`No plants to water for user ${user.email}`);
          continue;
        }

        // Separate overdue plants
        const overduePlants = plantsToWater.filter(plant => {
          const nextWatering = new Date(plant.nextWateringDate);
          nextWatering.setHours(0, 0, 0, 0);
          return nextWatering < today;
        });

        console.log(`User ${user.email}: ${plantsToWater.length} plants need watering (${overduePlants.length} overdue)`);

        // Generate email
        const emailContent = generateWateringReminderEmail(user, plantsToWater, overduePlants);

        // Send email
        await resend.emails.send({
          from: 'Plant Care App <notifications@plantcare.app>',
          to: user.email,
          subject: emailContent.subject,
          html: emailContent.html,
          text: emailContent.text,
        });

        emailsSent++;
        console.log(`Email sent to ${user.email}`);

      } catch (error) {
        console.error(`Error sending email to ${user.email}:`, error);
        errors++;
      }
    }

    console.log(`Cron job completed: ${emailsSent} emails sent, ${errors} errors`);

    res.json({
      success: true,
      emailsSent,
      errors,
      totalUsers: users.length,
    });

  } catch (error) {
    console.error('Cron job error:', error);
    res.status(500).json({ error: 'Failed to send watering reminders' });
  }
});

// Send weekly summaries
router.post('/send-weekly-summaries', verifyCronSecret, async (req, res) => {
  try {
    console.log('Starting weekly summary cron job...');

    const users = await prisma.user.findMany({
      where: {
        emailNotifications: true,
        emailVerified: true,
        notificationFrequency: 'weekly',
      },
      include: {
        plants: true,
      },
    });

    console.log(`Found ${users.length} users with weekly summaries enabled`);

    let emailsSent = 0;
    let errors = 0;

    for (const user of users) {
      try {
        if (user.plants.length === 0) {
          continue;
        }

        const emailContent = generateWeeklySummaryEmail(user, user.plants);

        await resend.emails.send({
          from: 'Plant Care App <notifications@plantcare.app>',
          to: user.email,
          subject: emailContent.subject,
          html: emailContent.html,
          text: emailContent.text,
        });

        emailsSent++;
        console.log(`Weekly summary sent to ${user.email}`);

      } catch (error) {
        console.error(`Error sending weekly summary to ${user.email}:`, error);
        errors++;
      }
    }

    console.log(`Weekly summary job completed: ${emailsSent} emails sent, ${errors} errors`);

    res.json({
      success: true,
      emailsSent,
      errors,
      totalUsers: users.length,
    });

  } catch (error) {
    console.error('Weekly summary error:', error);
    res.status(500).json({ error: 'Failed to send weekly summaries' });
  }
});

// Test endpoint (can be called manually to test emails)
router.post('/test-email', verifyCronSecret, async (req, res) => {
  try {
    const { userId } = req.body;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        plants: true,
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const plantsToWater = user.plants.filter(plant => {
      const nextWatering = new Date(plant.nextWateringDate);
      nextWatering.setHours(0, 0, 0, 0);
      return nextWatering <= today;
    });

    if (plantsToWater.length === 0) {
      return res.json({ message: 'No plants need watering for this user' });
    }

    const overduePlants = plantsToWater.filter(plant => {
      const nextWatering = new Date(plant.nextWateringDate);
      nextWatering.setHours(0, 0, 0, 0);
      return nextWatering < today;
    });

    const emailContent = generateWateringReminderEmail(user, plantsToWater, overduePlants);

    await resend.emails.send({
      from: 'Plant Care App <notifications@plantcare.app>',
      to: user.email,
      subject: `[TEST] ${emailContent.subject}`,
      html: emailContent.html,
      text: emailContent.text,
    });

    res.json({
      success: true,
      message: 'Test email sent',
      plantsToWater: plantsToWater.length,
      overduePlants: overduePlants.length,
    });

  } catch (error) {
    console.error('Test email error:', error);
    res.status(500).json({ error: 'Failed to send test email' });
  }
});

// Adjust watering schedules based on current weather (run daily before reminders)
router.post('/adjust-watering-schedules', verifyCronSecret, async (req, res) => {
  try {
    console.log('Starting weather-based schedule adjustment cron job...');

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

    console.log(`Found ${users.length} users with plants to adjust`);

    let adjustedCount = 0;
    let skippedCount = 0;
    let errorCount = 0;

    for (const user of users) {
      // Fetch weather once per user
      let weather = null;
      try {
        weather = await getCurrentWeather(user.location);
      } catch (weatherError) {
        console.warn(`Weather fetch failed for user ${user.id}:`, weatherError.message);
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

      for (const plant of user.plants) {
        try {
          // Get base frequency — use stored value or calculate it
          let baseFreq = plant.baseWateringFrequency;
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
            `Adjusted plant "${plant.name}" (${plant.id}): ` +
            `${plant.wateringFrequency}d → ${newFrequency}d ` +
            `(${weather.temperature}°F, ${weather.humidity}% humidity, ×${weatherMultiplier.toFixed(2)})`
          );
          adjustedCount++;
        } catch (plantError) {
          console.error(`Error adjusting plant ${plant.id}:`, plantError.message);
          errorCount++;
        }
      }
    }

    console.log(
      `Schedule adjustment complete: ${adjustedCount} adjusted, ` +
      `${skippedCount} skipped, ${errorCount} errors, ${users.length} users processed`
    );

    res.json({
      success: true,
      adjustedCount,
      skippedCount,
      errorCount,
      usersProcessed: users.length,
    });
  } catch (error) {
    console.error('Schedule adjustment cron error:', error);
    res.status(500).json({ error: 'Failed to adjust watering schedules' });
  }
});

export default router;
