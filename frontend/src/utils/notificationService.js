import api from './api';
import { daysUntil, gardenDay } from './plantHelpers';

class NotificationService {
  constructor() {
    this.isSupported = typeof Notification !== 'undefined';
    this.permission = this.isSupported ? Notification.permission : 'denied';
    this.serviceWorkerSupported = 'serviceWorker' in navigator;
    this.pushSupported = 'PushManager' in window;
    this.registration = null;
  }

  // Initialize service worker
  async initializeServiceWorker() {
    if (!this.serviceWorkerSupported) {
      console.warn('Service Workers not supported');
      return false;
    }

    try {
      // Register service worker
      this.registration = await navigator.serviceWorker.register('/service-worker.js', {
        scope: '/',
      });

      console.log('Service Worker registered:', this.registration);

      // Wait for service worker to be ready
      await navigator.serviceWorker.ready;

      return true;
    } catch (error) {
      console.error('Service Worker registration failed:', error);
      return false;
    }
  }

  // Check if notifications are supported
  isNotificationSupported() {
    return this.isSupported;
  }

  // Check if Service Worker is supported
  isServiceWorkerSupported() {
    return this.serviceWorkerSupported;
  }

  // Check if Push API is supported
  isPushSupported() {
    return this.pushSupported;
  }

  // Check current permission status
  getPermission() {
    return this.permission;
  }

  // Request notification permission
  async requestPermission() {
    if (!this.isSupported) {
      throw new Error('Notifications are not supported in this browser');
    }

    if (this.permission === 'granted') {
      return 'granted';
    }

    try {
      const permission = await Notification.requestPermission();
      this.permission = permission;
      return permission;
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      throw error;
    }
  }

  // Show a notification (with or without Service Worker)
  async showNotification(title, options = {}) {
    if (!this.isSupported) {
      console.warn('Notifications not supported');
      return null;
    }

    if (this.permission !== 'granted') {
      console.warn('Notification permission not granted');
      return null;
    }

    const defaultOptions = {
      icon: '/plant-icon.svg',
      badge: '/plant-icon.svg',
      vibrate: [200, 100, 200],
      requireInteraction: false,
      ...options,
    };

    try {
      // Use Service Worker if available (better for background notifications)
      if (this.registration) {
        return await this.registration.showNotification(title, defaultOptions);
      }

      // Fallback to regular notification
      delete defaultOptions.actions;
      return new Notification(title, defaultOptions);
    } catch (error) {
      console.error('Error showing notification:', error);
      return null;
    }
  }

  // Show watering reminder notification
  async showWateringReminder(plant) {
    const title = `💧 Time to check ${plant.name}!`;
    const options = {
      body: `Check your ${plant.type} before watering. If the mix is damp, wait.`,
      icon: plant.imageUrl || '/plant-icon.svg',
      tag: `watering-${plant.id}`,
      data: {
        plantId: plant.id,
        url: `/plants/${plant.id}`,
      },
      actions: [
        {
          action: 'view',
          title: 'View Plant',
        },
        {
          action: 'dismiss',
          title: 'Dismiss',
        },
      ],
    };

    return await this.showNotification(title, options);
  }

  // Unsubscribe from push notifications
  async unsubscribeFromPush() {
    if (!this.registration) {
      return false;
    }

    try {
      const subscription = await this.registration.pushManager.getSubscription();

      if (subscription) {
        await subscription.unsubscribe();
        console.log('Push subscription removed');

        // Notify backend
        await this.removeSubscriptionFromBackend(subscription);
        return true;
      }

      return false;
    } catch (error) {
      console.error('Failed to unsubscribe from push:', error);
      return false;
    }
  }

  // Preserve the ability to remove a previous subscription through the configured API.
  async removeSubscriptionFromBackend(subscription) {
    await api.post('/notifications/unsubscribe', { endpoint: subscription.endpoint });
  }

  // Check plants that need watering today and show notifications
  async checkPlantsForNotifications(plants) {
    if (this.permission !== 'granted') {
      return;
    }

    const today = gardenDay();
    for (const plant of plants) {
      const key = `lastCheckReminder:${plant.id}`;
      if (!plant.nextWateringDate || daysUntil(plant.nextWateringDate) > 0 ||
          localStorage.getItem(key) === today) continue;
      const shown = await this.showWateringReminder(plant);
      if (shown !== null) localStorage.setItem(key, today);
    }
  }

  // Enable notifications with user consent
  async enable() {
    try {
      // Permission must be requested from a user gesture. The background
      // worker cannot read an authenticated garden when the app is closed.
      const permission = await this.requestPermission();
      if (permission === 'granted') {
        if (!this.registration) await this.initializeServiceWorker();
        // Save preference
        localStorage.setItem('notificationsEnabled', 'true');
        return true;
      } else {
        localStorage.setItem('notificationsEnabled', 'false');
        return false;
      }
    } catch (error) {
      console.error('Failed to enable notifications:', error);
      return false;
    }
  }

  // Disable notifications
  async disable() {
    try {
      // Unsubscribe from push
      await this.unsubscribeFromPush();

      // Save preference
      localStorage.setItem('notificationsEnabled', 'false');
      return true;
    } catch (error) {
      console.error('Failed to disable notifications:', error);
      return false;
    }
  }

  // Check if user has enabled notifications
  isEnabled() {
    return localStorage.getItem('notificationsEnabled') === 'true' && this.permission === 'granted';
  }

}

// Create singleton instance
const notificationService = new NotificationService();

// Initialize Service Worker when module loads
if ('serviceWorker' in navigator) {
  notificationService.initializeServiceWorker().catch(console.error);
}

export default notificationService;
