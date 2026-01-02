import express from 'express';
import prisma from '../config/database.js';
import { authenticate } from '../middleware/auth.js';
import webpush from 'web-push';

const router = express.Router();

// Configure web-push with VAPID keys
// Generate keys with: npx web-push generate-vapid-keys
const vapidKeys = {
  publicKey: process.env.VAPID_PUBLIC_KEY || '',
  privateKey: process.env.VAPID_PRIVATE_KEY || '',
};

if (vapidKeys.publicKey && vapidKeys.privateKey) {
  webpush.setVapidDetails(
    'mailto:' + (process.env.ADMIN_EMAIL || 'admin@example.com'),
    vapidKeys.publicKey,
    vapidKeys.privateKey
  );
}

// All routes require authentication
router.use(authenticate);

// Subscribe to push notifications
router.post('/subscribe', async (req, res) => {
  try {
    const { endpoint, keys } = req.body;
    const userId = req.user.id;

    if (!endpoint || !keys) {
      return res.status(400).json({ error: 'Invalid subscription data' });
    }

    // Store subscription in database
    // Note: You'll need to add a PushSubscription model to your Prisma schema
    const subscription = await prisma.pushSubscription.upsert({
      where: {
        userId_endpoint: {
          userId,
          endpoint,
        },
      },
      update: {
        auth: keys.auth,
        p256dh: keys.p256dh,
      },
      create: {
        userId,
        endpoint,
        auth: keys.auth,
        p256dh: keys.p256dh,
      },
    });

    res.json({
      message: 'Subscription saved',
      subscription,
    });
  } catch (error) {
    console.error('Subscribe error:', error);
    res.status(500).json({ error: 'Failed to save subscription' });
  }
});

// Unsubscribe from push notifications
router.post('/unsubscribe', async (req, res) => {
  try {
    const { endpoint } = req.body;
    const userId = req.user.id;

    if (!endpoint) {
      return res.status(400).json({ error: 'Invalid subscription data' });
    }

    // Remove subscription from database
    await prisma.pushSubscription.deleteMany({
      where: {
        userId,
        endpoint,
      },
    });

    res.json({ message: 'Subscription removed' });
  } catch (error) {
    console.error('Unsubscribe error:', error);
    res.status(500).json({ error: 'Failed to remove subscription' });
  }
});

// Send test notification
router.post('/test', async (req, res) => {
  try {
    const userId = req.user.id;

    // Get user's subscriptions
    const subscriptions = await prisma.pushSubscription.findMany({
      where: { userId },
    });

    if (subscriptions.length === 0) {
      return res.status(404).json({ error: 'No subscriptions found' });
    }

    // Send test notification to all subscriptions
    const payload = JSON.stringify({
      title: '🎉 Test Notification',
      body: 'Push notifications are working!',
      icon: '/plant-icon.png',
      badge: '/plant-badge.png',
      data: {
        url: '/dashboard',
      },
    });

    const results = await Promise.allSettled(
      subscriptions.map((sub) =>
        webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: {
              auth: sub.auth,
              p256dh: sub.p256dh,
            },
          },
          payload
        )
      )
    );

    // Remove failed subscriptions
    const failedIndices = results
      .map((result, index) => (result.status === 'rejected' ? index : -1))
      .filter((index) => index !== -1);

    for (const index of failedIndices) {
      await prisma.pushSubscription.delete({
        where: { id: subscriptions[index].id },
      });
    }

    res.json({
      message: 'Test notification sent',
      sent: results.filter((r) => r.status === 'fulfilled').length,
      failed: failedIndices.length,
    });
  } catch (error) {
    console.error('Test notification error:', error);
    res.status(500).json({ error: 'Failed to send test notification' });
  }
});

// Get user's subscriptions
router.get('/subscriptions', async (req, res) => {
  try {
    const userId = req.user.id;

    const subscriptions = await prisma.pushSubscription.findMany({
      where: { userId },
      select: {
        id: true,
        endpoint: true,
        createdAt: true,
      },
    });

    res.json(subscriptions);
  } catch (error) {
    console.error('Get subscriptions error:', error);
    res.status(500).json({ error: 'Failed to get subscriptions' });
  }
});

export default router;
