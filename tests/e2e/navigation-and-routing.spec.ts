import { expect, test } from '@playwright/test';
import { installDefaultRoutes, seedCairoLocation } from './testFixtures';

test.describe('Unified Routing, Deep Links, Privacy & Static 404 (A01/A03/A04/B01/D01)', () => {
  test('sends ZERO requests to api.qurankareem.live or IP lookup services in default static build', async ({
    context,
    page,
  }) => {
    const externalRequests: string[] = [];
    await installDefaultRoutes(context, { trackExternal: externalRequests });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'القرآن الكريم مباشر' })).toBeVisible();
    await page.goto('/prayer-times/');
    await expect(page.getByRole('heading', { name: 'مواقيت الصلاة' })).toBeVisible();

    const forbidden = externalRequests.filter(
      (u) =>
        u.includes('api.qurankareem.live') ||
        u.includes('ipapi.co') ||
        u.includes('ipinfo.io') ||
        u.includes('ipwho.is') ||
        u.includes('nominatim.openstreetmap.org') ||
        u.includes('telegram.org/js/telegram-web-app.js'),
    );
    expect(forbidden).toEqual([]);
  });

  test('resolves exact Mushaf deep links (/?surah=2&ayah=255#mushaf & /mushaf/?s=2&ayah=255) and rejects 1:8', async ({
    context,
    page,
  }) => {
    await installDefaultRoutes(context);
    await seedCairoLocation(page);

    await page.goto('/?surah=2&ayah=255#mushaf');
    await expect(page.getByRole('heading', { name: 'المصحف الشريف' })).toBeVisible();
    await expect(page.locator('[data-verse-key="2:255"]')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByLabel('رقم الصفحة في المصحف')).toHaveValue('42');

    await page.goto('/mushaf/?s=2&ayah=255');
    await expect(page.locator('[data-verse-key="2:255"]')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByLabel('رقم الصفحة في المصحف')).toHaveValue('42');

    // Invalid verse 1:8 must alert cleanly without breaking page
    await page.goto('/mushaf/?s=1&ayah=8');
    await expect(page.getByRole('alert')).toContainText('غير موجودة');
  });

  test('handles /prayer-times/cairo/ preview-only, /recitations/ alias, /tasbih/, /qibla/, and station ?s=ad', async ({
    context,
    page,
  }) => {
    await installDefaultRoutes(context);
    await seedCairoLocation(page);

    await page.goto('/?s=ad');
    await expect(page.getByRole('heading', { name: 'إذاعة القرآن الكريم أبوظبي' })).toBeVisible();

    await page.goto('/prayer-times/cairo/');
    await expect(page.getByRole('heading', { name: 'مواقيت الصلاة' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'اعتماد مدينتي' })).toBeVisible();

    await page.goto('/recitations/');
    await expect(page).toHaveURL(/\/reciters\/$/);

    await page.goto('/tasbih/');
    await expect(page.getByRole('heading', { name: 'السبحة الرقمية' })).toBeVisible();

    await page.goto('/qibla/');
    await expect(page.getByRole('dialog', { name: 'بوصلة القبلة' })).toBeVisible();
  });

  test('serves real HTTP 404 with noindex on unknown route mimicking GitHub Pages and supports popstate', async ({
    context,
    page,
  }) => {
    await installDefaultRoutes(context);
    await seedCairoLocation(page);

    const res = await page.goto('/nonexistent-route-v9/');
    expect(res?.status()).toBe(404);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    await page.goto('/');
    await page.getByRole('link', { name: 'الإذاعات' }).first().click();
    await expect(page).toHaveURL(/\/radio\/$/);
    await expect(page.getByRole('heading', { name: 'إذاعات القرآن الكريم' })).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { name: 'القرآن الكريم مباشر' })).toBeVisible();
  });
});
