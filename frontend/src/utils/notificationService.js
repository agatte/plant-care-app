// Notification Service for Plant Care App

class NotificationService {
  constructor() {
    this.permission = Notification.permission;
    this.isSupported = 'Notification' in window;
  }

  // Check if notifications are supported
  isNotificationSupported() {
    return this.isSupported;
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

  // Show a notification
  showNotification(title, options = {}) {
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
      return new Notification(title, defaultOptions);
    } catch (error) {
      console.error('Error showing notification:', error);
      return null;
    }
  }

  // Show watering reminder notification
  showWateringReminder(plant) {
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

    return this.showNotification(title, options);
  }

  // Schedule a notification (browser-based, not persistent)
  scheduleNotification(plant, dateTime) {
    const now = new Date();
    const scheduledTime = new Date(dateTime);
    const delay = scheduledTime - now;

    if (delay <= 0) {
      // If time is in the past or now, show immediately
      return this.showWateringReminder(plant);
    }

    // Schedule for future
    const timeoutId = setTimeout(() => {
      this.showWateringReminder(plant);
    }, delay);

    return timeoutId;
  }

  // Check plants that need watering today and show notifications
  async checkPlantsForNotifications(plants) {
    if (this.permission !== 'granted') {
      return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    plants.forEach(plant => {
      const nextWatering = new Date(plant.nextWateringDate);
      nextWatering.setHours(0, 0, 0, 0);

      // If watering is due today or overdue
      if (nextWatering <= today) {
        this.showWateringReminder(plant);
      }
    });
  }

  // Set up daily check (runs when app is open)
  setupDailyCheck(plants, hour = 9) {
    // Calculate time until next check (default 9 AM)
    const now = new Date();
    const nextCheck = new Date();
    nextCheck.setHours(hour, 0, 0, 0);

    if (now > nextCheck) {
      // If it's past the check time today, schedule for tomorrow
      nextCheck.setDate(nextCheck.getDate() + 1);
    }

    const delay = nextCheck - now;

    setTimeout(() => {
      this.checkPlantsForNotifications(plants);
      // Set up next day's check
      this.setupDailyCheck(plants, hour);
    }, delay);
  }

  // Enable notifications with user consent
  async enable() {
    try {
      const permission = await this.requestPermission();
      
      if (permission === 'granted') {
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
  disable() {
    localStorage.setItem('notificationsEnabled', 'false');
  }

  // Check if user has enabled notifications
  isEnabled() {
    return localStorage.getItem('notificationsEnabled') === 'true' && this.permission === 'granted';
  }
}

// Create singleton instance
const notificationService = new NotificationService();

export default notificationService;
