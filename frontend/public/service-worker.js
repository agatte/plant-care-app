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

  // Skip API calls and hashed assets — let them go straight to network.
  // Vite already fingerprints assets (e.g. index-rRE6AAJD.js) so browser
  // caching is sufficient; SW caching on top causes stale bundles on iOS.
  if (event.request.url.includes('/api/') || event.request.url.includes('/assets/')) {
    return;
  }

  // For navigation requests only: network-first with offline fallback
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request).catch(() => new Response('Plant Care is offline. Reconnect and reload to see your garden.', {
        status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      }))
    );
    return;
  }
});

// Push event - handle push notifications from server
self.addEventListener('push', (event) => {
  console.log('[Service Worker] Push received');

  const defaultOptions = {
    icon: '/plant-icon.svg',
    badge: '/plant-icon.svg',
    vibrate: [200, 100, 200],
    requireInteraction: false,
  };

  let notificationData = defaultOptions;
  let title = 'Plant Care Reminder';

  if (event.data) {
    try {
      const data = event.data.json();
      title = data.title || title;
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

// Authenticated plant checks run in the open dashboard. The worker has no
// session token or offline watering queue and must not claim to sync them.
