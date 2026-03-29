// Service Worker for Plant Care App
// Handles background notifications, caching, and offline functionality

const CACHE_NAME = 'plant-care-v3';
const urlsToCache = [
  // index.html is NOT cached here — Vercel serves it fresh with no-cache headers.
  // The SW only handles push notifications and offline navigation fallback.
];

// Install event - cache essential files
self.addEventListener('install', (event) => {
  console.log('[Service Worker] Installing...');
  
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('[Service Worker] Caching app shell');
        return cache.addAll(urlsToCache);
      })
      .then(() => {
        console.log('[Service Worker] Installed successfully');
        return self.skipWaiting(); // Activate immediately
      })
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  console.log('[Service Worker] Activating...');
  
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (cacheName !== CACHE_NAME) {
              console.log('[Service Worker] Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => {
        console.log('[Service Worker] Activated successfully');
        return self.clients.claim(); // Take control of all pages
      })
  );
});

// Fetch event - network first, fallback to cache
self.addEventListener('fetch', (event) => {
  // Skip non-GET requests
  if (event.request.method !== 'GET') {
    return;
  }

  // Skip API calls entirely — let them go straight to network
  if (event.request.url.includes('/api/')) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((fetchResponse) => {
        // Cache successful responses for offline use
        if (fetchResponse && fetchResponse.status === 200 && fetchResponse.type === 'basic') {
          const responseToCache = fetchResponse.clone();
          caches.open(CACHE_NAME)
            .then((cache) => {
              cache.put(event.request, responseToCache);
            });
        }
        return fetchResponse;
      })
      .catch(() => {
        // Network failed — for navigation requests (HTML pages), serve cached index
        // so the SPA router can handle the route client-side
        if (event.request.mode === 'navigate') {
          return caches.match('/');
        }
        // For other assets, try cache as fallback
        return caches.match(event.request);
      })
  );
});

// Push event - handle push notifications from server
self.addEventListener('push', (event) => {
  console.log('[Service Worker] Push received');

  const defaultOptions = {
    icon: '/plant-icon.png',
    badge: '/plant-badge.png',
    vibrate: [200, 100, 200],
    requireInteraction: false,
  };

  let notificationData = defaultOptions;

  if (event.data) {
    try {
      const data = event.data.json();
      notificationData = {
        ...defaultOptions,
        body: data.body || 'Your plant needs attention!',
        icon: data.icon || defaultOptions.icon,
        badge: data.badge || defaultOptions.badge,
        tag: data.tag || 'plant-notification',
        data: data.data || {},
        actions: data.actions || [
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
    } catch (error) {
      console.error('[Service Worker] Error parsing push data:', error);
    }
  }

  const title = event.data?.json()?.title || '💧 Plant Care Reminder';

  event.waitUntil(
    self.registration.showNotification(title, notificationData)
  );
});

// Notification click event - handle user interaction
self.addEventListener('notificationclick', (event) => {
  console.log('[Service Worker] Notification clicked:', event.action);

  event.notification.close();

  if (event.action === 'dismiss') {
    // Just close the notification
    return;
  }

  // Default action or 'view' action
  const urlToOpen = event.notification.data?.url || '/dashboard';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        // Check if there's already a window open
        for (let i = 0; i < clientList.length; i++) {
          const client = clientList[i];
          if (client.url.includes(urlToOpen) && 'focus' in client) {
            return client.focus();
          }
        }

        // No existing window, open a new one
        if (clients.openWindow) {
          return clients.openWindow(urlToOpen);
        }
      })
  );
});

// Background sync event - sync data when connection is restored
self.addEventListener('sync', (event) => {
  console.log('[Service Worker] Background sync:', event.tag);

  if (event.tag === 'sync-watering-logs') {
    event.waitUntil(
      // Sync any pending watering logs
      syncWateringLogs()
    );
  }
});

// Periodic sync event - check for plants needing water
self.addEventListener('periodicsync', (event) => {
  console.log('[Service Worker] Periodic sync:', event.tag);

  if (event.tag === 'check-plants') {
    event.waitUntil(
      checkPlantsForWatering()
    );
  }
});

// Helper function to sync watering logs
async function syncWateringLogs() {
  try {
    // Get any pending logs from IndexedDB
    // Send to server
    // Clear pending logs
    console.log('[Service Worker] Syncing watering logs...');
    return Promise.resolve();
  } catch (error) {
    console.error('[Service Worker] Error syncing logs:', error);
    return Promise.reject(error);
  }
}

// Helper function to check plants and show notifications
async function checkPlantsForWatering() {
  try {
    console.log('[Service Worker] Checking plants for watering...');

    // Fetch plants from API
    const response = await fetch('/api/plants', {
      headers: {
        'Authorization': `Bearer ${await getAuthToken()}`,
      },
    });

    if (!response.ok) {
      throw new Error('Failed to fetch plants');
    }

    const plants = await response.json();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Check each plant
    for (const plant of plants) {
      const nextWatering = new Date(plant.nextWateringDate);
      nextWatering.setHours(0, 0, 0, 0);

      // If watering is due today or overdue
      if (nextWatering <= today) {
        await self.registration.showNotification(
          `💧 Time to water ${plant.name}!`,
          {
            body: `Your ${plant.type} needs watering today.`,
            icon: plant.imageUrl || '/plant-icon.png',
            badge: '/plant-badge.png',
            tag: `watering-${plant.id}`,
            requireInteraction: false,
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
          }
        );
      }
    }

    return Promise.resolve();
  } catch (error) {
    console.error('[Service Worker] Error checking plants:', error);
    return Promise.reject(error);
  }
}

// Helper function to get auth token
async function getAuthToken() {
  // Get token from IndexedDB or cache
  // For now, return empty string
  // This should be implemented with proper token storage
  return '';
}

console.log('[Service Worker] Loaded');
