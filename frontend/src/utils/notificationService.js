// Enhanced Notification Service with Service Worker Support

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

      // Request permission if not already granted
      if (this.permission !== 'granted') {
        await this.requestPermission();
      }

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
      icon: '/plant-icon.png',
      badge: '/plant-badge.png',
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
      return new Notification(title, defaultOptions);
    } catch (error) {
      console.error('Error showing notification:', error);
      return null;
    }
  }

  // Show watering reminder notification
  async showWateringReminder(plant) {
    const title = `💧 Time to water ${plant.name}!`;
    const options = {
      body: `Your ${plant.type} needs watering today.`,
      icon: plant.imageUrl || '/plant-icon.png',
      tag: `watering-${plant.id}`,
      data: {
        plantId: plant.id,
        url: `/plant/${plant.id}`,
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

  // Subscribe to push notifications (for server-sent notifications)
  async subscribeToPush() {
    if (!this.pushSupported || !this.registration) {
      console.warn('Push notifications not supported or Service Worker not registered');
      return null;
    }

    try {
      // Check for existing subscription
      let subscription = await this.registration.pushManager.getSubscription();

      if (!subscription) {
        // Create new subscription
        // Note: You'll need to replace this with your actual VAPID public key
        const vapidPublicKey = 'BNFtXELy_l0OETWJFjWJo1LYZreptdt23AMjppQ9d_Yl7fheraE4jdx9FV8Jk0Azgy4CXsIuKbnAKuH4HSmtkV0';
        const convertedVapidKey = this.urlBase64ToUint8Array(vapidPublicKey);

        subscription = await this.registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: convertedVapidKey,
        });

        console.log('Push subscription created:', subscription);

        // Send subscription to backend
        await this.sendSubscriptionToBackend(subscription);
      }

      return subscription;
    } catch (error) {
      console.error('Failed to subscribe to push notifications:', error);
      return null;
    }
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

  // Send subscription to backend
  async sendSubscriptionToBackend(subscription) {
    try {
      const response = await fetch('/api/notifications/subscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify(subscription),
      });

      if (!response.ok) {
        throw new Error('Failed to send subscription to backend');
      }

      console.log('Subscription sent to backend');
    } catch (error) {
      console.error('Error sending subscription to backend:', error);
    }
  }

  // Remove subscription from backend
  async removeSubscriptionFromBackend(subscription) {
    try {
      const response = await fetch('/api/notifications/unsubscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify(subscription),
      });

      if (!response.ok) {
        throw new Error('Failed to remove subscription from backend');
      }

      console.log('Subscription removed from backend');
    } catch (error) {
      console.error('Error removing subscription from backend:', error);
    }
  }

  // Register periodic background sync (for checking plants)
  async registerPeriodicSync() {
    if (!this.registration || !('periodicSync' in this.registration)) {
      console.warn('Periodic Background Sync not supported');
      return false;
    }

    try {
      // Request periodic sync (check plants every 24 hours)
      const status = await navigator.permissions.query({
        name: 'periodic-background-sync',
      });

      if (status.state === 'granted') {
        await this.registration.periodicSync.register('check-plants', {
          minInterval: 24 * 60 * 60 * 1000, // 24 hours in milliseconds
        });

        console.log('Periodic sync registered');
        return true;
      }

      return false;
    } catch (error) {
      console.error('Failed to register periodic sync:', error);
      return false;
    }
  }

  // Check plants that need watering today and show notifications
  async checkPlantsForNotifications(plants) {
    if (this.permission !== 'granted') {
      return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (const plant of plants) {
      const nextWatering = new Date(plant.nextWateringDate);
      nextWatering.setHours(0, 0, 0, 0);

      // If watering is due today or overdue
      if (nextWatering <= today) {
        await this.showWateringReminder(plant);
      }
    }
  }

  // Enable notifications with user consent
  async enable() {
    try {
      // Initialize Service Worker first
      await this.initializeServiceWorker();

      // Request permission
      const permission = await this.requestPermission();

      if (permission === 'granted') {
        // Subscribe to push notifications
        await this.subscribeToPush();

        // Register periodic sync
        await this.registerPeriodicSync();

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

  // Helper: Convert VAPID key to Uint8Array
  urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding)
      .replace(/\-/g, '+')
      .replace(/_/g, '/');

    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }

    return outputArray;
  }
}

// Create singleton instance
const notificationService = new NotificationService();

// Initialize Service Worker when module loads
if ('serviceWorker' in navigator) {
  notificationService.initializeServiceWorker().catch(console.error);
}

export default notificationService;
