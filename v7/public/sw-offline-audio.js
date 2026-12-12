/* Preserves V6 offline recitation audio cache (quran-offline-audio-v1)
   and cleans legacy V6 static/page caches without clearing user data. */
const OFFLINE_AUDIO_CACHE = 'quran-offline-audio-v1';

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.map((key) => {
          if (key.startsWith('quran-static-') || key.startsWith('quran-pages-')) {
            return caches.delete(key);
          }
          return Promise.resolve(false);
        }),
      ),
    ),
  );
});

self.addEventListener('fetch', (event) => {
  const url = event.request.url;
  if (event.request.method !== 'GET') return;
  if (!/\.mp3(?:\?.*)?$/i.test(url)) return;

  event.respondWith(
    caches
      .open(OFFLINE_AUDIO_CACHE)
      .then((cache) => cache.match(event.request))
      .then((cached) => cached || fetch(event.request)),
  );
});
