import express from 'express';
import prisma from '../config/database.js';
import { Resend } from 'resend';
import { generateWateringReminderEmail, generateWeeklySummaryEmail } from '../utils/emailTemplates.js';
import { adjustWateringSchedules } from '../jobs/scheduleAdjuster.js';

const router = express.Router();
const resend = new Resend(process.env.RESEND_API_KEY);

// Verify cron secret (Railway will send this in header)
const verifyCronSecret = (req, res, next) => {
  if (!process.env.CRON_SECRET) {
    console.error('[Cron] CRON_SECRET environment variable is not configured');
    return res.status(500).json({ error: 'Cron endpoint not configured' });
  }

  const cronSecret = req.headers['x-cron-secret'];

  if (!process.env.CRON_SECRET) {
    console.error('[Cron] CRON_SECRET environment variable is not set');
    return res.status(500).json({ error: 'Server misconfiguration' });
  }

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

// Adjust watering schedules based on current weather (also runs via internal cron)
router.post('/adjust-watering-schedules', verifyCronSecret, async (req, res) => {
  try {
    const result = await adjustWateringSchedules();
    res.json({ success: true, ...result });
  } catch (error) {
    console.error('Schedule adjustment cron error:', error);
    res.status(500).json({ error: 'Failed to adjust watering schedules' });
  }
});

export default router;
