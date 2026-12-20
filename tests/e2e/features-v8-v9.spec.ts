import { expect, test } from '@playwright/test';
import { installDefaultRoutes, seedCairoLocation } from './testFixtures';

test.describe('V8.2 & V9.0 Feature Flows (C01-C04, D03-D07)', () => {
  test.beforeEach(async ({ context, page }) => {
    await installDefaultRoutes(context);
    await seedCairoLocation(page);
  });

  test('Mushaf loads KFGQPC Uthmanic font, navigates page 1 -> page 2, and opens card modal', async ({
    page,
    browserName,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/mushaf/');
    await expect(page.getByRole('heading', { name: 'المصحف الشريف' })).toBeVisible();
    await expect(page.locator('[data-verse-key="1:1"]')).toBeVisible({ timeout: 10_000 });

    const fontLoaded = await page.evaluate(async () => {
      await document.fonts.ready;
      return [...document.fonts].some(
        (f) =>
          f.family.replace(/['"]/g, '') === 'KFGQPC Uthmanic Script HAFS' && f.status === 'loaded',
      );
    });
    expect(fontLoaded).toBe(true);

    if (browserName === 'chromium') {
      await page.screenshot({ path: 'docs/v9/screenshots/after/v9-mushaf-dark.png' });
    }

    await page.getByRole('button', { name: 'الصفحة التالية' }).first().click();
    await expect(page.locator('[data-verse-key="2:1"]')).toBeVisible({ timeout: 10_000 });

    await page.getByRole('button', { name: 'بطاقة صورة' }).click();
    await expect(page.getByRole('dialog', { name: 'بطاقة مشاركة الآية' })).toBeVisible();
    await page.getByRole('button', { name: 'إغلاق' }).click();
  });

  test('Khatma creates 30-day plan, Downloads exposes both tabs, QuickSearch resolves 2:255', async ({
    page,
  }) => {
    await page.goto('/khatma/');
    await expect(page.getByRole('heading', { name: 'الختمة والورد اليومي' })).toBeVisible();
    await page.getByRole('button', { name: 'بدء الختمة الآن' }).click();
    await expect(page.getByRole('heading', { name: /ختمة ٣٠ يومًا/ })).toBeVisible();
    await expect(page.getByText(/من صفحة ١ إلى ٢١/)).toBeVisible();

    await page.goto('/downloads/');
    await expect(page.getByRole('tab', { name: 'التلاوات الصوتية' })).toBeVisible();
    await page.getByRole('tab', { name: 'صفحات المصحف الشريف' }).click();
    await expect(page.getByText(/المحفوظ حاليًا/)).toBeVisible();

    await page.getByRole('button', { name: 'بحث سريع' }).first().click();
    const searchDialog = page.getByRole('dialog', { name: 'البحث السريع الموحد' });
    await expect(searchDialog).toBeVisible();
    await searchDialog.getByRole('searchbox').fill('2:255');
    await expect(searchDialog.getByText(/صفحة ٤٢/)).toBeVisible();
  });

  test('Car Mode uses >=64px buttons and Settings displays v9.0.0 with honest disabled server features', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/car-mode/');
    await expect(page.getByRole('heading', { name: 'وضع السيارة' })).toBeVisible();
    const playBox = await page.getByRole('button', { name: 'تشغيل', exact: true }).boundingBox();
    expect(playBox?.height ?? 0).toBeGreaterThanOrEqual(64);
    const stopBox = await page
      .getByRole('button', { name: 'إيقاف كامل', exact: true })
      .boundingBox();
    expect(stopBox?.height ?? 0).toBeGreaterThanOrEqual(64);

    await page.goto('/settings/');
    await expect(page.getByRole('heading', { name: 'الإعدادات' })).toBeVisible();
    await expect(page.getByText('v9.0.0')).toBeVisible();
    await expect(page.getByText(/غير متاحة حاليًا في هذا البناء الثابت/)).toBeVisible();
    await expect(page.getByText('محلي فقط في هذا البناء')).toBeVisible();
  });
});
