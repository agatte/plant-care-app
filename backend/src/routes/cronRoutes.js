import express from 'express';
import prisma from '../config/database.js';
import { sendEmail } from '../services/emailService.js';
import { generateWateringReminderEmail, generateWeeklySummaryEmail } from '../utils/emailTemplates.js';
import { adjustWateringSchedules } from '../jobs/scheduleAdjuster.js';
import { logger } from '../utils/logger.js';

const router = express.Router();

// Verify cron secret (Railway will send this in header)
const verifyCronSecret = (req, res, next) => {
  if (!process.env.CRON_SECRET) {
    logger.error('CRON_SECRET environment variable is not configured');
    return res.status(500).json({ error: 'Cron endpoint not configured' });
  }

  const cronSecret = req.headers['x-cron-secret'];

  if (!process.env.CRON_SECRET) {
    logger.error('CRON_SECRET environment variable is not set');
    return res.status(500).json({ error: 'Server misconfiguration' });
  }

  if (cronSecret !== process.env.CRON_SECRET) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  
  next();
};

/**
 * @openapi
 * /api/cron/send-watering-reminders:
 *   post:
 *     summary: Send daily watering reminders
 *     description: Sends watering reminder emails to users with plants due or overdue for watering.
 *     tags:
 *       - Cron
 *     parameters:
 *       - in: header
 *         name: x-cron-secret
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Reminders processed
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 emailsSent:
 *                   type: integer
 *                 errors:
 *                   type: integer
 *                 totalUsers:
 *                   type: integer
 *       401:
 *         description: Unauthorized - invalid cron secret
 *       500:
 *         description: Failed to send watering reminders
 */
// Send daily watering reminders
router.post('/send-watering-reminders', verifyCronSecret, async (req, res) => {
  try {
    logger.info('Starting daily watering reminder cron job');
    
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

    logger.info('Found users with email notifications enabled', { count: users.length });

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
          logger.info('No plants to water for user', { email: user.email });
          continue;
        }

        // Separate overdue plants
        const overduePlants = plantsToWater.filter(plant => {
          const nextWatering = new Date(plant.nextWateringDate);
          nextWatering.setHours(0, 0, 0, 0);
          return nextWatering < today;
        });

        logger.info('User plants need watering', { email: user.email, plantsToWater: plantsToWater.length, overdue: overduePlants.length });

        // Generate email
        const emailContent = generateWateringReminderEmail(user, plantsToWater, overduePlants);

        // Send email
        await sendEmail({
          to: user.email,
          subject: emailContent.subject,
          html: emailContent.html,
        });

        emailsSent++;
        logger.info('Email sent', { email: user.email });

      } catch (error) {
        logger.error('Error sending email', { email: user.email, error: error.message });
        errors++;
      }
    }

    logger.info('Cron job completed', { emailsSent, errors });

    res.json({
      success: true,
      emailsSent,
      errors,
      totalUsers: users.length,
    });

  } catch (error) {
    logger.error('Cron job error', { error: error.message });
    res.status(500).json({ error: 'Failed to send watering reminders' });
  }
});

/**
 * @openapi
 * /api/cron/send-weekly-summaries:
 *   post:
 *     summary: Send weekly summary emails
 *     description: Sends weekly plant care summary emails to users with weekly notification preference.
 *     tags:
 *       - Cron
 *     parameters:
 *       - in: header
 *         name: x-cron-secret
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Summaries processed
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 emailsSent:
 *                   type: integer
 *                 errors:
 *                   type: integer
 *                 totalUsers:
 *                   type: integer
 *       401:
 *         description: Unauthorized - invalid cron secret
 *       500:
 *         description: Failed to send weekly summaries
 */
// Send weekly summaries
router.post('/send-weekly-summaries', verifyCronSecret, async (req, res) => {
  try {
    logger.info('Starting weekly summary cron job');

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

    logger.info('Found users with weekly summaries enabled', { count: users.length });

    let emailsSent = 0;
    let errors = 0;

    for (const user of users) {
      try {
        if (user.plants.length === 0) {
          continue;
        }

        const emailContent = generateWeeklySummaryEmail(user, user.plants);

        await sendEmail({
          to: user.email,
          subject: emailContent.subject,
          html: emailContent.html,
        });

        emailsSent++;
        logger.info('Weekly summary sent', { email: user.email });

      } catch (error) {
        logger.error('Error sending weekly summary', { email: user.email, error: error.message });
        errors++;
      }
    }

    logger.info('Weekly summary job completed', { emailsSent, errors });

    res.json({
      success: true,
      emailsSent,
      errors,
      totalUsers: users.length,
    });

  } catch (error) {
    logger.error('Weekly summary error', { error: error.message });
    res.status(500).json({ error: 'Failed to send weekly summaries' });
  }
});

/**
 * @openapi
 * /api/cron/test-email:
 *   post:
 *     summary: Send a test watering reminder email
 *     description: Sends a test watering reminder email for a specific user. Used for manual testing.
 *     tags:
 *       - Cron
 *     parameters:
 *       - in: header
 *         name: x-cron-secret
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - userId
 *             properties:
 *               userId:
 *                 type: string
 *     responses:
 *       200:
 *         description: Test email sent
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 plantsToWater:
 *                   type: integer
 *                 overduePlants:
 *                   type: integer
 *       401:
 *         description: Unauthorized - invalid cron secret
 *       404:
 *         description: User not found
 *       500:
 *         description: Failed to send test email
 */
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

    await sendEmail({
      to: user.email,
      subject: `[TEST] ${emailContent.subject}`,
      html: emailContent.html,
    });

    res.json({
      success: true,
      message: 'Test email sent',
      plantsToWater: plantsToWater.length,
      overduePlants: overduePlants.length,
    });

  } catch (error) {
    logger.error('Test email error', { error: error.message });
    res.status(500).json({ error: 'Failed to send test email' });
  }
});

/**
 * @openapi
 * /api/cron/adjust-watering-schedules:
 *   post:
 *     summary: Adjust watering schedules based on weather
 *     description: Adjusts plant watering schedules based on current weather conditions.
 *     tags:
 *       - Cron
 *     parameters:
 *       - in: header
 *         name: x-cron-secret
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Adjustment results
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *       401:
 *         description: Unauthorized - invalid cron secret
 *       500:
 *         description: Failed to adjust watering schedules
 */
// Adjust watering schedules based on current weather (also runs via internal cron)
router.post('/adjust-watering-schedules', verifyCronSecret, async (req, res) => {
  try {
    const result = await adjustWateringSchedules();
    res.json({ success: true, ...result });
  } catch (error) {
    logger.error('Schedule adjustment cron error', { error: error.message });
    res.status(500).json({ error: 'Failed to adjust watering schedules' });
  }
});

export default router;
