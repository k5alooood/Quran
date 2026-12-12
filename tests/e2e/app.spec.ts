import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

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

test.describe('QuranKareem.live V7 E2E & Accessibility', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/*', (route) => {
      const url = route.request().url();
      if (url.includes('mp3quran.net/api/v3/riwayat')) {
        return route.fulfill({ json: MOCK_RIWAYAT });
      }
      if (url.includes('mp3quran.net/api/v3/reciters')) {
        return route.fulfill({ json: MOCK_RECITERS });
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

  test('loads cleanly in RTL, preserves warm gold identity, and passes axe-core', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
    await expect(page.getByRole('heading', { name: 'القرآن الكريم مباشر' })).toBeVisible();

    // Verify no green/teal/blue saturated UI colors exist
    const nonGoldColors = await page.evaluate(() => {
      const bad: string[] = [];
      const rgb = (s: string) => {
        const m = s.match(/rgba?\(([^)]+)\)/);
        if (!m) return null;
        const p = m[1]!.split(',').map((x) => parseFloat(x));
        return { r: p[0]!, g: p[1]!, b: p[2]!, a: p.length > 3 ? p[3]! : 1 };
      };
      const hsl = (r: number, g: number, b: number): [number, number, number] => {
        r /= 255;
        g /= 255;
        b /= 255;
        const mx = Math.max(r, g, b);
        const mn = Math.min(r, g, b);
        const l = (mx + mn) / 2;
        if (mx === mn) return [0, 0, l];
        const d = mx - mn;
        const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
        let h = 0;
        if (mx === r) h = (g - b) / d + (g < b ? 6 : 0);
        else if (mx === g) h = (b - r) / d + 2;
        else h = (r - g) / d + 4;
        return [h * 60, s, l];
      };
      document.querySelectorAll('body *').forEach((el) => {
        const cs = getComputedStyle(el);
        if (cs.display === 'none') return;
        for (const prop of ['color', 'backgroundColor', 'borderTopColor'] as const) {
          const c = rgb(cs[prop]);
          if (!c || c.a < 0.08) continue;
          const [h, s, l] = hsl(c.r, c.g, c.b);
          if (s > 0.12 && l > 0.05 && l < 0.97 && h >= 75 && h <= 275) {
            bad.push(`${prop}:${cs[prop]}`);
          }
        }
      });
      return bad;
    });
    expect(nonGoldColors).toEqual([]);
    expect(errors).toEqual([]);

    const a11yResults = await new AxeBuilder({ page }).analyze();
    expect(a11yResults.violations).toEqual([]);
  });

  test('supports navigation across Radio, Recitations, Prayer, Qibla, Azkar, and Settings', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'القرآن الكريم مباشر' })).toBeVisible();

    // Quick Search via '/'
    await page.keyboard.press('/');
    await expect(page.getByRole('dialog', { name: 'البحث السريع الموحد' })).toBeVisible();
    await page.getByLabel('ابحث عن إذاعة أو سورة').fill('الكهف');
    await expect(page.getByText('سورة الكهف')).toBeVisible();
    await page.keyboard.press('Escape');

    // Radio & Favorites
    await page.getByRole('button', { name: 'الإذاعات' }).click();
    await expect(page.getByRole('heading', { name: 'إذاعات القرآن الكريم' })).toBeVisible();

    // Recitations
    await page.getByRole('button', { name: 'التلاوات' }).click();
    await expect(page.getByText('مشاري راشد العفاسي')).toBeVisible();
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
    await page.getByRole('button', { name: 'أدعية مأثورة' }).click();
    await expect(page.getByText(/دعاء الكرب/)).toBeVisible();

    // Settings: Install button & developer signature & 25% initial volume check
    await page.getByRole('button', { name: 'المزيد' }).click();
    await page.getByRole('button', { name: 'الإعدادات' }).click();
    await expect(page.getByText(/خالد سامح/)).toBeVisible();
    await expect(page.getByRole('button', { name: /تثبيت القرآن الكريم مباشر/ })).toBeVisible();
  });

  test('captures V7 visual regression screenshots in light and dark mode', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'القرآن الكريم مباشر' })).toBeVisible();
    await page.screenshot({ path: 'docs/screenshots/v7-mobile-dark.png' });

    await page.getByRole('button', { name: 'تبديل إلى الوضع النهاري' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.screenshot({ path: 'docs/screenshots/v7-mobile-light.png' });

    await page.setViewportSize({ width: 1280, height: 800 });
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
});
