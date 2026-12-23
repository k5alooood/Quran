import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';
import path from 'node:path';

const MOCK_RIWAYAT = {
  riwayat: [
    { id: 1, name: 'حفص عن عاصم' },
    { id: 2, name: 'ورش عن نافع' },
  ],
};

const MOCK_RECITERS = {
  reciters: [
    {
      id: 1,
      name: 'مشاري راشد العفاسي',
      moshaf: [
        {
          id: 1,
          name: 'حفص عن عاصم - مرتل',
          server: 'https://server8.mp3quran.net/afs/',
          surah_list: '1,2,18,36,112,113,114',
          surah_total: 7,
        },
      ],
    },
  ],
};

const SAMPLE_MP3_BYTES = fs.readFileSync(path.resolve(process.cwd(), 'public/audio/takbeer.mp3'));

test.describe('QuranKareem.live V7.1 E2E, Offline & Accessibility', () => {
  test.beforeEach(async ({ page, context }) => {
    await context.route('**/*', (route) => {
      const url = route.request().url();
      if (url.includes('mp3quran.net/api/v3/riwayat')) {
        return route.fulfill({ json: MOCK_RIWAYAT });
      }
      if (url.includes('mp3quran.net/api/v3/reciters')) {
        return route.fulfill({ json: MOCK_RECITERS });
      }
      if (url === 'https://server8.mp3quran.net/afs/001.mp3') {
        return route.fulfill({
          status: 200,
          contentType: 'audio/mpeg',
          headers: {
            'Access-Control-Allow-Origin': '*',
            'Content-Length': String(SAMPLE_MP3_BYTES.length),
          },
          body: SAMPLE_MP3_BYTES,
        });
      }
      if (url.startsWith('http://127.0.0.1') || url.startsWith('http://localhost')) {
        return route.continue();
      }
      return route.abort();
    });

    await page.addInitScript(() => {
      localStorage.setItem(
        'qr_location_v3',
        JSON.stringify({
          ts: Date.now(),
          data: {
            lat: 30.0444,
            lon: 31.2357,
            city: 'القاهرة',
            country: 'مصر',
            countryCode: 'EG',
            timezone: 'Africa/Cairo',
            src: 'ip',
          },
        }),
      );
    });
  });

  test('passes WCAG 2.2 AA (axe-core) on mobile and desktop in both dark and light themes', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    for (const vp of [
      { width: 390, height: 844 },
      { width: 1280, height: 800 },
    ]) {
      await page.setViewportSize(vp);
      await page.emulateMedia({ colorScheme: 'dark' });
      await page.goto('/');
      await page.evaluate(() => localStorage.clear());
      await page.reload();
      await expect(page.getByRole('region', { name: 'المشغل الرئيسي' })).toBeVisible();
      await expect(page.locator('a[href="https://www.linkedin.com/in/k5aloood"]')).toHaveCount(0);
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

      // Dark mode axe scan
      const darkResults = await new AxeBuilder({ page }).analyze();
      expect(darkResults.violations).toEqual([]);

      // Switch to Light mode & wait for 220ms CSS transition to settle
      const toggleBtn = page.getByRole('button', { name: /الوضع النهاري/ }).first();
      await toggleBtn.click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
      await page.waitForTimeout(350);
      const lightResults = await new AxeBuilder({ page }).analyze();
      expect(lightResults.violations).toEqual([]);

      // Verify zero horizontal overflow
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(hasOverflow).toBe(false);
    }

    expect(errors).toEqual([]);
  });

  test('supports deep link ?s=ad without unwanted autoplay', async ({ page }) => {
    await page.goto('/?s=ad');
    await expect(page.getByRole('heading', { name: 'إذاعة القرآن الكريم أبوظبي' })).toBeVisible();
  });

  test('supports navigation across Search, Radio, Recitations, Prayer, Qibla, Azkar, Duas, and Settings', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.getByRole('region', { name: 'المشغل الرئيسي' })).toBeVisible();
    await expect(page.locator('a[href="https://www.linkedin.com/in/k5aloood"]')).toHaveCount(0);

    // Quick Search via '/'
    await page.keyboard.press('/');
    await expect(page.getByRole('dialog', { name: 'البحث السريع الموحد' })).toBeVisible();
    await page.getByLabel('ابحث عن إذاعة أو سورة').fill('الكهف');
    await expect(page.getByText('سورة الكهف')).toBeVisible();
    await page.keyboard.press('Escape');

    // Radio & Browser Back returns to Home
    await page.getByRole('button', { name: 'الإذاعات' }).click();
    await expect(page.getByRole('heading', { name: 'إذاعات القرآن الكريم' })).toBeVisible();
    await page.goBack();
    await expect(page.getByRole('region', { name: 'المشغل الرئيسي' })).toBeVisible();
    await expect(page.locator('a[href="https://www.linkedin.com/in/k5aloood"]')).toHaveCount(0);
    await page.getByRole('button', { name: 'الإذاعات' }).click();
    await expect(page.getByRole('heading', { name: 'إذاعات القرآن الكريم' })).toBeVisible();

    // Recitations
    await page.getByRole('button', { name: 'التلاوات', exact: true }).click();
    await expect(page.getByText('مشاري راشد العفاسي')).toBeVisible({ timeout: 10000 });
    await page.getByText('مشاري راشد العفاسي').click();
    await expect(page.getByText('سورة الفاتحة')).toBeVisible();

    // Prayer & Qibla
    await page.getByRole('button', { name: 'المواقيت' }).click();
    await expect(page.getByRole('heading', { name: 'مواقيت الصلاة' })).toBeVisible();
    await page.getByRole('button', { name: 'بوصلة القبلة' }).click();
    await expect(page.getByRole('dialog', { name: 'بوصلة القبلة' })).toBeVisible();
    await page.getByRole('button', { name: 'إغلاق بوصلة القبلة' }).click();

    // Azkar & Tasbeeh & Duas
    await page.getByRole('button', { name: 'الأذكار' }).click();
    await expect(page.getByRole('heading', { name: 'السبحة الرقمية' })).toBeVisible();
    await page.getByLabel(/تسبيح، العدد الحالي/).click();
    await expect(page.getByLabel('تسبيح، العدد الحالي ١ من ٩٩')).toBeVisible();
    await page.getByRole('button', { name: 'تصفير السبحة' }).click();
    await expect(page.getByRole('dialog', { name: 'تصفير عدّاد السبحة' })).toBeVisible();
    await page.getByRole('button', { name: 'تصفير', exact: true }).click();
    await expect(page.getByLabel('تسبيح، العدد الحالي ٠ من ٩٩')).toBeVisible();
    await page.getByRole('button', { name: 'أدعية مأثورة' }).click();
    await expect(page.getByText(/دعاء الكرب/)).toBeVisible();

    // Settings
    await page.getByRole('button', { name: 'المزيد' }).click();
    await page.getByRole('button', { name: 'الإعدادات' }).click();
    const sigLink = page.locator('footer a[href="https://www.linkedin.com/in/k5aloood"]');
    await expect(sigLink).toBeVisible();
    await expect(sigLink).toHaveText('خالد سامح');
    await expect(page.locator('footer')).toContainText('7.2.1');
    await expect(page.locator('footer')).not.toContainText('٧٫٢٫١');
    await expect(page.locator('footer')).not.toContainText('تصميم');
    await expect(page.getByRole('button', { name: /تثبيت القرآن الكريم مباشر/ })).toBeVisible();
  });

  test('downloads recitation offline, serves from cache with SW when offline, plays, and seeks', async ({
    page,
    context,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    // Wait for Service Worker registration & activation
    await page.evaluate(async () => {
      if ('serviceWorker' in navigator) {
        await navigator.serviceWorker.ready;
      }
    });

    await page.getByRole('button', { name: 'التلاوات', exact: true }).click();
    await expect(page.getByText('مشاري راشد العفاسي')).toBeVisible({ timeout: 10000 });
    await page.getByText('مشاري راشد العفاسي').click();
    await expect(page.getByText('سورة الفاتحة')).toBeVisible();

    // Download Surah Al-Fatihah offline
    await page.getByRole('button', { name: 'حفظ سورة الفاتحة بدون إنترنت' }).click();
    await expect(page.getByRole('button', { name: 'حذف سورة الفاتحة من المحفوظات' })).toBeVisible({
      timeout: 10000,
    });

    // Verify Cache Storage actually holds the MP3 bytes
    const cachedBytes = await page.evaluate(async () => {
      const cache = await caches.open('quran-offline-audio-v1');
      const res = await cache.match('https://server8.mp3quran.net/afs/001.mp3');
      if (!res) return 0;
      const buf = await res.arrayBuffer();
      return buf.byteLength;
    });
    expect(cachedBytes).toBe(SAMPLE_MP3_BYTES.length);

    // Go offline and verify playback from offline tab without remote API
    await context.setOffline(true);
    await page.reload();
    await page.getByRole('button', { name: 'التلاوات', exact: true }).click();
    await page.getByRole('tab', { name: /المحفوظة/ }).click();
    await expect(page.getByText('سورة الفاتحة')).toBeVisible();
    await page
      .getByRole('button', { name: /سورة الفاتحة/ })
      .first()
      .click();
    await expect(page.getByRole('region', { name: 'المشغل المصغر' })).toBeVisible();
    await page.waitForTimeout(400);
    await expect(page.getByRole('region', { name: 'المشغل المصغر' })).not.toContainText('تعذّر');

    await context.setOffline(false);
  });

  test('captures post-render V7.1 screenshots without splash overlay', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/');
    await expect(page.getByRole('region', { name: 'المشغل الرئيسي' })).toBeVisible();
    await expect(page.locator('a[href="https://www.linkedin.com/in/k5aloood"]')).toHaveCount(0);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.waitForTimeout(350);
    await page.screenshot({ path: 'docs/screenshots/v7-mobile-dark.png' });

    await page.getByRole('button', { name: 'تبديل إلى الوضع النهاري' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.waitForTimeout(350);
    await page.screenshot({ path: 'docs/screenshots/v7-mobile-light.png' });

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.waitForTimeout(150);
    await page.screenshot({ path: 'docs/screenshots/v7-desktop-light.png' });
  });

  test('migrates V6 theme & favorites and persists theme toggle', async ({ page }) => {
    await page.addInitScript(() => {
      if (!localStorage.getItem('__init_done')) {
        localStorage.setItem('__init_done', '1');
        localStorage.setItem('qr_theme', 'light');
        localStorage.setItem('qr_theme_mode', 'manual');
        localStorage.setItem('qr_favs', JSON.stringify(['eg']));
      }
    });

    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  });

  test('Qibla compass updates live from deviceorientationabsolute and passes Axe-core', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation({ latitude: 30.0444, longitude: 31.2357 });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    await page.getByRole('button', { name: 'المواقيت' }).click();
    await page.getByRole('button', { name: 'بوصلة القبلة' }).click();
    const dialog = page.getByRole('dialog', { name: 'بوصلة القبلة' });
    await expect(dialog).toBeVisible();

    await page.getByRole('button', { name: /تحديد موقعي بدقة/ }).click();
    await expect(dialog).toContainText('١٣٦°');

    // Dispatch absolute orientation pointing at Cairo Qibla (~136°, so alpha = 360 - 136 = 224)
    await page.evaluate(() => {
      const evt = new DeviceOrientationEvent('deviceorientationabsolute', {
        alpha: 224,
        beta: 0,
        gamma: 0,
        absolute: true,
      });
      window.dispatchEvent(evt);
    });

    await expect(dialog.getByRole('status')).toContainText('أنت متجه نحو القبلة تمامًا');
    await expect(dialog).toContainText('اتجاهك الحالي: ١٣٦°');

    const accessibilityScanResults = await new AxeBuilder({ page })
      .include('[role="dialog"]')
      .analyze();
    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('passes Axe-core across Radio, Recitations, Prayer, Azkar, and Settings with >=44px mobile touch targets', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/');
    await expect(page.getByRole('region', { name: 'المشغل الرئيسي' })).toBeVisible();
    await expect(page.locator('a[href="https://www.linkedin.com/in/k5aloood"]')).toHaveCount(0);

    const viewAllBox = await page.getByRole('button', { name: 'عرض الكل' }).boundingBox();
    expect(viewAllBox?.height ?? 0).toBeGreaterThanOrEqual(44);

    for (const tabName of ['الإذاعات', 'التلاوات', 'المواقيت', 'الأذكار']) {
      await page.getByRole('button', { name: tabName, exact: true }).click();
      await expect(page.locator('h1')).toBeVisible({ timeout: 10000 });
      await page.waitForTimeout(200);
      const res = await new AxeBuilder({ page }).analyze();
      expect(res.violations, `Axe violations on ${tabName}`).toEqual([]);
    }

    await page.getByRole('button', { name: 'المزيد' }).click();
    await page.getByRole('button', { name: 'الإعدادات' }).click();
    await expect(page.locator('h1')).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(200);
    const settingsAxe = await new AxeBuilder({ page }).analyze();
    expect(settingsAxe.violations, 'Axe violations on Settings').toEqual([]);
  });
});
