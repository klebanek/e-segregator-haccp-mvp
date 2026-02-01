/**
 * e-Segregator HACCP MVP - Service Worker
 * @description Offline support and caching
 */

const CACHE_NAME = 'haccp-mvp-v1';

const urlsToCache = [
    './',
    './index.html',
    './offline.html',
    './manifest.json',
    './css/styles.css',
    './js/config.js',
    './js/utils.js',
    './js/storage.js',
    './js/validators.js',
    './js/notifications.js',
    './js/modal.js',
    './js/navigation.js',
    './js/templates.js',
    './js/crud.js',
    './js/dashboard-kpi.js',
    './js/reminders.js',
    './js/pdf-export.js',
    './js/csv-export.js',
    './js/dark-mode.js',
    './js/app.js',
    './icons/icon-72x72.svg',
    './icons/icon-96x96.svg',
    './icons/icon-128x128.svg',
    './icons/icon-144x144.svg',
    './icons/icon-152x152.svg',
    './icons/icon-192x192.svg',
    './icons/icon-384x384.svg',
    './icons/icon-512x512.svg'
];

self.addEventListener('install', (event) => {
    console.log('[SW] Installing...');
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => {
                console.log('[SW] Caching app shell');
                return cache.addAll(urlsToCache);
            })
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    console.log('[SW] Activating...');
    event.waitUntil(
        caches.keys()
            .then((cacheNames) => {
                return Promise.all(
                    cacheNames.map((cacheName) => {
                        if (cacheName !== CACHE_NAME) {
                            console.log('[SW] Removing old cache:', cacheName);
                            return caches.delete(cacheName);
                        }
                    })
                );
            })
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return;

    event.respondWith(
        caches.match(event.request)
            .then((cachedResponse) => {
                if (cachedResponse) {
                    return cachedResponse;
                }

                return fetch(event.request)
                    .then((response) => {
                        if (!response || response.status !== 200 || response.type !== 'basic') {
                            return response;
                        }

                        const responseToCache = response.clone();
                        caches.open(CACHE_NAME)
                            .then((cache) => {
                                cache.put(event.request, responseToCache);
                            });

                        return response;
                    })
                    .catch(() => {
                        if (event.request.mode === 'navigate') {
                            return caches.match('./offline.html');
                        }
                    });
            })
    );
});
