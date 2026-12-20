/// <reference lib="webworker" />
import { clientsClaim, type WorkboxPlugin } from 'workbox-core';
import { ExpirationPlugin } from 'workbox-expiration';
import {
  cleanupOutdatedCaches,
  createHandlerBoundToURL,
  precacheAndRoute,
} from 'workbox-precaching';
import { createPartialResponse } from 'workbox-range-requests';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import { CacheFirst, StaleWhileRevalidate } from 'workbox-strategies';

declare const self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: Array<{ url: string; revision: string | null }>;
};

const OFFLINE_AUDIO_CACHE = 'quran-offline-audio-v1';

// Activate new SW only when the user explicitly triggers updateServiceWorker(true)
self.addEventListener('message', (event) => {
  if (event.data && (event.data as { type?: string }).type === 'SKIP_WAITING') {
    void self.skipWaiting();
  }
});
clientsClaim();

cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);

// Clean up legacy V6 static/page caches while ALWAYS preserving quran-offline-audio-v1
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.map((key) => {
          if (
            key !== OFFLINE_AUDIO_CACHE &&
            (key.startsWith('quran-static-') || key.startsWith('quran-pages-'))
          ) {
            return caches.delete(key);
          }
          return Promise.resolve(false);
        }),
      ),
    ),
  );
});

// Offline recitation playback: check quran-offline-audio-v1 first, support HTTP 206 Range requests
registerRoute(
  ({ request, url }) =>
    request.method === 'GET' && /\.mp3(?:\?.*)?$/i.test(url.pathname + url.search),
  async ({ request }) => {
    const cache = await caches.open(OFFLINE_AUDIO_CACHE);
    const cached = await cache.match(request, { ignoreSearch: false });
    if (cached) {
      if (request.headers.has('range')) {
        return createPartialResponse(request, cached);
      }
      return cached;
    }
    // Never auto-cache streamed MP3s or live streams; fall back to network only
    return fetch(request);
  },
);

// Quran.com API v4: chapters metadata only (verses & timings are strictly validated and owned by Dexie)
registerRoute(
  ({ url }) =>
    url.origin === 'https://api.quran.com' && url.pathname.startsWith('/api/v4/chapters'),
  new StaleWhileRevalidate({
    cacheName: 'quran-com-meta-v2',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 10,
        maxAgeSeconds: 60 * 60 * 24 * 30,
      }) as unknown as WorkboxPlugin,
    ],
  }),
);

// Lazy KFGQPC Uthmanic Hafs & Amiri Quran font runtime cache (never bloats initial precache)
registerRoute(
  ({ url }) => url.pathname.includes('UthmanicHafs') || url.pathname.includes('amiri-quran'),
  new CacheFirst({
    cacheName: 'quran-mushaf-font-v2',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 8,
        maxAgeSeconds: 60 * 60 * 24 * 365,
      }) as unknown as WorkboxPlugin,
    ],
  }),
);

// MP3Quran API metadata cache
registerRoute(
  ({ url }) => url.origin === 'https://mp3quran.net' && url.pathname.startsWith('/api/v3/'),
  new StaleWhileRevalidate({
    cacheName: 'quran-mp3quran-api-v1',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 40,
        maxAgeSeconds: 60 * 60 * 24,
      }) as unknown as WorkboxPlugin,
    ],
  }),
);

// Google Fonts cache
registerRoute(
  ({ url }) =>
    url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com',
  new CacheFirst({
    cacheName: 'quran-google-fonts-v1',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 20,
        maxAgeSeconds: 60 * 60 * 24 * 365,
      }) as unknown as WorkboxPlugin,
    ],
  }),
);

// App Shell navigation fallback
const navigationHandler = createHandlerBoundToURL('/index.html');
registerRoute(new NavigationRoute(navigationHandler));

// Web Push handler (validated bounded plain-text payload, ZERO HTML injection, local icon)
self.addEventListener('push', (event) => {
  event.waitUntil(
    (async () => {
      let raw: unknown = null;
      try {
        raw = event.data ? event.data.json() : null;
      } catch {
        raw = null;
      }
      const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
      const title =
        typeof obj.title === 'string' && obj.title.trim()
          ? obj.title.trim().slice(0, 80)
          : 'القرآن الكريم مباشر';
      const body =
        typeof obj.body === 'string' && obj.body.trim()
          ? obj.body.trim().slice(0, 220)
          : 'حان الآن وقت الصلاة';
      const eventId =
        typeof obj.eventId === 'string' && obj.eventId.trim()
          ? obj.eventId.trim().slice(0, 80)
          : `adhan-${Date.now()}`;
      const rawUrl = typeof obj.url === 'string' ? obj.url.trim() : '/prayer-times/';
      const safePath =
        rawUrl.startsWith('/') && !rawUrl.startsWith('//') ? rawUrl : '/prayer-times/';

      await self.registration.showNotification(title, {
        body,
        icon: '/icon-192.png',
        badge: '/icon-192.png',
        tag: eventId,
        dir: 'rtl',
        lang: 'ar',
        data: { url: safePath, eventId },
      });
    })(),
  );
});

// Notification click handler: same-origin allowed app URL only
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const rawUrl =
        typeof event.notification.data?.url === 'string'
          ? event.notification.data.url
          : '/prayer-times/';
      const targetUrl = new URL(
        rawUrl.startsWith('/') && !rawUrl.startsWith('//') ? rawUrl : '/prayer-times/',
        self.location.origin,
      );
      if (targetUrl.origin !== self.location.origin) return;

      const windowClients = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });
      for (const client of windowClients) {
        if ('focus' in client) {
          client.postMessage({ type: 'NAVIGATE', url: targetUrl.pathname + targetUrl.search });
          await client.focus();
          return;
        }
      }
      await self.clients.openWindow(targetUrl.pathname + targetUrl.search);
    })(),
  );
});
