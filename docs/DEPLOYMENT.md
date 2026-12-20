# دليل النشر والإنتاج — QuranKareem.live V8.0

## البنية الثابتة (Static Hosting — GitHub Pages)
- **النطاق الإنتاجي:** `https://qurankareem.live` (محفوظ عبر `public/CNAME`).
- **المسار الأساسي:** `base: '/'` في `vite.config.ts` و`createHandlerBoundToURL('/index.html')` في `src/sw.ts` لضمان عمل المسارات العميقة (`/radio/egypt/`, `/privacy/`, `/mushaf/`, إلخ) سواءً عند الفتح المباشر أو دون اتصال.
- **صفحات SEO الثابتة:** يولّد `scripts/generate-seo-pages.mjs` تلقائيًا أثناء `npm run build`:
  - `29` صفحة HTML ثابتة مع `canonical` و`OpenGraph` و`BreadcrumbList JSON-LD`.
  - `dist/404.html` كمسار احتياطي لـ GitHub Pages.
  - `dist/sitemap.xml` و`public/sitemap.xml` (`30` رابطًا).

## بوابات الجودة في CI/CD
تعمل المسارات `.github/workflows/ci.yml` و`.github/workflows/deploy-pages.yml` على:
1. `npm ci`
2. `npm run format:check`
3. `npm run typecheck`
4. `npm run lint`
5. `npm test`
6. `npm run validate:stations`
7. `npm run build` (يشمل `generate-seo-pages.mjs` + `injectManifest` Service Worker)
8. `npm run validate:seo`
9. `npm run check:perf`
10. `npm run test:e2e`
11. `npm audit --audit-level=high`

## حالة النشر الحالية
- **لم يتم الدفع (`git push`) أو الدمج في `main` أو النشر إلى الإنتاج** التزامًا بتعليمات المشروع الصارمة بعدم النشر دون تفويض صريح.
- جميع تغييرات V8.0 جاهزة للمراجعة على الفرع المحلي: `upgrade/quran-v8-production`.
- للنشر بعد الموافقة الصريحة:
  ```bash
  git checkout main
  git merge --no-ff upgrade/quran-v8-production
  git push origin main
  ```
