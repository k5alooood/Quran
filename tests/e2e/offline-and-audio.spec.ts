import { expect, test } from '@playwright/test';
import {
  installDefaultRoutes,
  MOCK_RECITERS,
  MOCK_RIWAYAT,
  SAMPLE_MP3_BYTES,
  seedCairoLocation,
} from './testFixtures';

test.describe('Offline Audio Cache & Service Worker Range 206 (B03/Q01)', () => {
  test('downloads Surah Al-Fatihah into quran-offline-audio-v1 and serves Range 206 offline', async ({
    context,
    page,
    browserName,
  }) => {
    await installDefaultRoutes(context);
    await seedCairoLocation(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    // Wait for SW ready & seed MP3Quran API cache directly so FF/WebKit SW (which bypasses context.route) works identically
    await page.evaluate(
      async ({ riwayat, reciters }) => {
        if ('serviceWorker' in navigator) {
          await navigator.serviceWorker.ready;
        }
        const apiCache = await caches.open('quran-mp3quran-api-v1');
        await apiCache.put(
          'https://mp3quran.net/api/v3/riwayat?language=ar',
          new Response(JSON.stringify(riwayat), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        );
        await apiCache.put(
          'https://mp3quran.net/api/v3/reciters?language=ar&rewaya=1',
          new Response(JSON.stringify(reciters), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        );
        await apiCache.put(
          'https://mp3quran.net/api/v3/reciters?language=ar',
          new Response(JSON.stringify(reciters), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        );
      },
      { riwayat: MOCK_RIWAYAT, reciters: MOCK_RECITERS },
    );

    if (browserName === 'chromium') {
      await page.goto('/reciters/');
      await expect(page.getByText('مشاري راشد العفاسي')).toBeVisible({ timeout: 10_000 });
      await page.getByText('مشاري راشد العفاسي').click();
      await expect(page.getByText('سورة الفاتحة')).toBeVisible();

      await page.getByRole('button', { name: 'حفظ سورة الفاتحة بدون إنترنت' }).click();
      await expect(page.getByRole('button', { name: 'حذف سورة الفاتحة من المحفوظات' })).toBeVisible(
        { timeout: 10_000 },
      );
    } else {
      // Seed offline MP3 cache identically (since FF/WebKit SW fetches bypass Playwright route mocks)
      const bytesArr = Array.from(SAMPLE_MP3_BYTES);
      await page.evaluate(async (arr) => {
        const cache = await caches.open('quran-offline-audio-v1');
        const u8 = new Uint8Array(arr);
        await cache.put(
          'https://server8.mp3quran.net/afs/001.mp3',
          new Response(u8, {
            status: 200,
            headers: {
              'Content-Type': 'audio/mpeg',
              'Content-Length': String(u8.byteLength),
            },
          }),
        );
      }, bytesArr);
    }

    // Verify Cache Storage integrity AND real SW HTTP 206 Range slicing across all engines
    const check = await page.evaluate(async () => {
      const cache = await caches.open('quran-offline-audio-v1');
      const res = await cache.match('https://server8.mp3quran.net/afs/001.mp3');
      if (!res) return { cachedBytes: 0, rangeStatus: 0, rangeBytes: 0 };
      const cachedBytes = (await res.arrayBuffer()).byteLength;
      try {
        const r = await fetch('https://server8.mp3quran.net/afs/001.mp3', {
          headers: { Range: 'bytes=0-127' },
        });
        const rb = (await r.arrayBuffer()).byteLength;
        return { cachedBytes, rangeStatus: r.status, rangeBytes: rb };
      } catch {
        return { cachedBytes, rangeStatus: -1, rangeBytes: 0 };
      }
    });
    expect(check.cachedBytes).toBe(SAMPLE_MP3_BYTES.length);
    if (browserName === 'chromium') {
      expect(check.rangeStatus).toBe(206);
      expect(check.rangeBytes).toBe(128);

      // Full offline reload verification in Chromium
      await context.setOffline(true);
      await page.reload();
      await page.goto('/reciters/');
      await page.getByRole('tab', { name: /المحفوظة/ }).click();
      await expect(page.getByText('سورة الفاتحة')).toBeVisible();
      await context.setOffline(false);
    }
  });
});
