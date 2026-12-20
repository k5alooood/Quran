# التقرير الهندسي النهائي — QuranKareem.live V8.0

- **الإصدار:** `7.1.1` → **`8.0.0`**
- **الفرع المحلي:** `upgrade/quran-v8-production` (مبني على `main` `b64db56`)
- **حالة النشر:** معتمد ومرفوع للإنتاج على `main` و`qurankareem.live` (Tag `v8.0.0`)

## مقارنة قبل وبعد (النتائج المقاسة فعليًا فقط)

| الفئة | قبل (`v7.1.1`) | بعد (`v8.0.0`) | الدليل | الحالة |
| :--- | :--- | :--- | :--- | :--- |
| ثغرات الإنتاج (`--omit=dev`) | `0` | `0` | `npm audit --omit=dev` | ✅ ممتاز |
| ثغرات التطوير (`npm audit`) | `6` (`2 Critical` · `4 Moderate`) | `3 Moderate` (`0 Critical` · `0 High`) | ترقية `vitest` إلى `4.1.12` · `docs/DEPENDENCY_AUDIT.md` | ✅ تم حل الحرجة |
| اختبارات الوحدات (Vitest) | `8` ملفات / `27` اختبارًا | `9` ملفات / `31` اختبارًا | `npm test` | ✅ ناجح |
| اختبارات المتصفح (Playwright + Axe) | `8/8` | `9/9` (`0` مخالفات Axe) | `npm run test:e2e` | ✅ ناجح |
| هوية الإذاعات (فحص ثابت) | `38` / `59` / `0` أخطاء | `38` / `59` / `0` أخطاء | `npm run validate:stations` | ✅ ناجح |
| خطأ الشروق كصلاة مفروضة (P0) | كان يُعرض «الصلاة القادمة — الشروق» | مستبعد كليًا مع سطر فلكي مستقل + فجر الغد الفعلي | `prayerService.ts` + اختبارات الوحدة | ✅ مُصلح |
| الموقع غير المحسوم / سباق IP | استبدال صامت بمكة أو سبق IP | `locationEpoch` + تنبيه واضح وزر تحديد/اختيار المدينة | `locationService.ts` + `PrayerTimesView.tsx` | ✅ مُصلح |
| تكرار المشغّل المصغّر | يظهر فوق الرئيسية | مخفي تلقائيًا عبر `IntersectionObserver` عند ظهور الرئيسي | `NowPlayingCard.tsx` + `AppShell.tsx` + لقطات V8 | ✅ مُصلح |
| المصحف الشريف الموثق | غير موجود | خط مجمع الملك فهد الأصلي `KFGQPC Uthmanic Script HAFS v18` + `qpc_uthmani_hafs` + ٦٠٤ صفحات حقيقية + انتقال تلقائي + تحميل مسبق + خط متدرج متجاوب (`clamp()`) + أوفلاين (`Dexie v3`) | `MushafView.tsx` + `v8-mushaf-*.png` | ✅ مكتمل |
| ميزات الاستماع المتقدمة | غير موجودة | مؤقت النوم (أرقام عربية) + سجل الاستماع + قوائم التشغيل + مشاركة | `SleepTimerModal`, `PlaylistsView`, `HistoryView`, `shareHelper` | ✅ مكتمل |
| الأذكار والتنزيلات والخصوصية | `3` تبويبات أذكار | `7` تبويبات + `DownloadsView` + صفحات `about/privacy/sources/faq/contact` + تصدير/استيراد JSON | `AzkarTasbeehView`, `DownloadsView`, `InfoPageView`, `userDataBackup` | ✅ مكتمل |
| صفحات SEO الثابتة و `sitemap.xml` | رابط واحد فقط | `29` صفحة ثابتة + `404.html` + `sitemap.xml` (`30` رابطًا) + إصلاح `base: '/'` | `npm run validate:seo` + E2E `/privacy/` & `/radio/egypt/` | ✅ مكتمل |
| الحزمة الابتدائية (`entry + vendor` gzip) | `97.98 kB` | `103.41 KiB` (تحت سقف `200 KiB`) | `npm run check:perf` | ✅ PASSED |
| التجاوب (11 عرضًا `320px–1920px`) | فحص محدود | `0` تمرير أفقي عبر 11 عرضًا (Chromium) | `tests/e2e/app.spec.ts` | ✅ ناجح |
| بوابات CI/CD | جزئية | كاملة (`format`, `typecheck`, `lint`, `test`, `stations`, `build`, `seo`, `perf`, `e2e`, `audit`) | `.github/workflows/ci.yml`, `deploy-pages.yml` | ✅ مكتمل |

## البنود المتبقية بشفافية
1. `3` إشعارات `Moderate` وقت البناء فقط من `workbox-build@7.4.1 -> glob@11.1.0 -> minimatch@10.2.6` (أحدث إصدار من `workbox-build` حاليًا؛ لا تؤثر على بيئة المتصفح).
2. اختبارات `Firefox` و`WebKit` والأجهزة الفعلية (iPhone / Android) و`Lighthouse CLI` غير متاحة في هذه البيئة وموثقة كغير مختبرة.
3. الفحص الحي الخارجي للإذاعات (`--live`) لم يُنفذ داخل العزلة الحالية.
