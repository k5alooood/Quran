import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { installDefaultRoutes, seedCairoLocation } from './testFixtures';

test.describe('Accessibility, Responsive Matrix & Screenshots (Q01/Q02)', () => {
  test.beforeEach(async ({ context, page }) => {
    await installDefaultRoutes(context);
    await seedCairoLocation(page);
  });

  test('passes WCAG 2.2 AA (axe-core) on Home dark & light across mobile and desktop', async ({
    page,
    browserName,
  }, testInfo) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    for (const vp of [
      { label: 'mobile', width: 390, height: 844 },
      { label: 'desktop', width: 1280, height: 800 },
    ]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.emulateMedia({ colorScheme: 'dark' });
      await page.goto('/');
      await page.evaluate(() => localStorage.removeItem('qr_theme'));
      await page.reload();
      await expect(page.getByRole('heading', { name: 'القرآن الكريم مباشر' })).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
      await expect
        .poll(() => page.evaluate(() => getComputedStyle(document.body).backgroundColor))
        .toBe('rgb(14, 13, 10)');

      const darkResults = await new AxeBuilder({ page }).analyze();
      expect(darkResults.violations, `${browserName} ${vp.label} dark`).toEqual([]);

      if (browserName === 'chromium' && vp.label === 'mobile') {
        await page.screenshot({ path: 'docs/v9/screenshots/after/v9-mobile-dark.png' });
      }

      const toggleBtn = page.getByRole('button', { name: /الوضع النهاري/ }).first();
      await toggleBtn.click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
      // Wait for light theme CSS transition to settle completely before measuring contrast
      await expect
        .poll(() => page.evaluate(() => getComputedStyle(document.body).backgroundColor))
        .toBe('rgb(240, 241, 238)');
      const lightResults = await new AxeBuilder({ page }).analyze();
      expect(lightResults.violations, `${browserName} ${vp.label} light`).toEqual([]);

      if (browserName === 'chromium') {
        await page.screenshot({ path: `docs/v9/screenshots/after/v9-${vp.label}-light.png` });
      }
    }

    // Collect real PerformanceObserver LCP/CLS & transfer metrics on Chromium
    if (browserName === 'chromium') {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto('/');
      await expect(page.getByRole('heading', { name: 'القرآن الكريم مباشر' })).toBeVisible();
      const metrics = await page.evaluate(async () => {
        const cls = await new Promise<number>((resolve) => {
          let total = 0;
          try {
            const obs = new PerformanceObserver((list) => {
              for (const entry of list.getEntries()) {
                const shift = entry as PerformanceEntry & {
                  hadRecentInput?: boolean;
                  value?: number;
                };
                if (!shift.hadRecentInput) total += shift.value ?? 0;
              }
            });
            obs.observe({ type: 'layout-shift', buffered: true });
            setTimeout(() => {
              obs.disconnect();
              resolve(Number(total.toFixed(4)));
            }, 300);
          } catch {
            resolve(0);
          }
        });
        const lcp = await new Promise<number>((resolve) => {
          let latest = 0;
          try {
            const obs = new PerformanceObserver((list) => {
              const entries = list.getEntries();
              latest = entries[entries.length - 1]?.startTime ?? latest;
            });
            obs.observe({ type: 'largest-contentful-paint', buffered: true });
            setTimeout(() => {
              obs.disconnect();
              resolve(Math.round(latest));
            }, 300);
          } catch {
            resolve(0);
          }
        });
        const transferKB = Number(
          (
            performance
              .getEntriesByType('resource')
              .reduce((sum, r) => sum + ((r as PerformanceResourceTiming).transferSize || 0), 0) /
            1024
          ).toFixed(1),
        );
        return { lcpMs: lcp, cls, transferKB };
      });
      await testInfo.attach('perf-metrics', {
        body: JSON.stringify(metrics),
        contentType: 'application/json',
      });
      console.log('[Q02-METRICS]', JSON.stringify(metrics));
    }

    expect(errors).toEqual([]);
  });

  test('has zero horizontal overflow across 320px-1920px, landscape, and 200% zoom', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'القرآن الكريم مباشر' })).toBeVisible();

    const widths = [320, 360, 390, 412, 430, 768, 1024, 1366, 1440, 1920];
    for (const width of widths) {
      await page.setViewportSize({ width, height: width < 640 ? 740 : 844 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      expect(overflow, `Horizontal overflow at ${width}px`).toBe(false);
    }

    // Mobile landscape
    await page.setViewportSize({ width: 844, height: 390 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1),
      'Landscape overflow',
    ).toBe(false);

    // 200% zoom check simulated on 1280px desktop via root font-size check
    await page.setViewportSize({ width: 640, height: 400 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1),
      '200% zoom equivalent (640px CSS viewport) overflow',
    ).toBe(false);
  });

  test('passes Axe-core across new v8.2/v9 routes and saves after-screenshots', async ({
    page,
    browserName,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ colorScheme: 'dark' });

    const routes: Array<{ path: string; heading: RegExp; shot?: string }> = [
      { path: '/khatma/', heading: /الختمة والورد اليومي/, shot: 'v9-khatma-mobile.png' },
      { path: '/downloads/', heading: /التنزيلات/ },
      { path: '/calendar/', heading: /التقويم الهجري والميلادي/ },
      { path: '/stats/', heading: /إحصاءاتي المحلية/ },
      { path: '/car-mode/', heading: /وضع السيارة/, shot: 'v9-carmode-mobile.png' },
      { path: '/settings/', heading: /الإعدادات/ },
    ];

    for (const r of routes) {
      await page.goto(r.path);
      await expect(page.getByRole('heading', { name: r.heading })).toBeVisible();
      const res = await new AxeBuilder({ page }).analyze();
      expect(res.violations, `${browserName} ${r.path}`).toEqual([]);
      if (browserName === 'chromium' && r.shot) {
        await page.screenshot({ path: `docs/v9/screenshots/after/${r.shot}` });
      }
    }
  });
});
