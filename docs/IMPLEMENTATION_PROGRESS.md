# سجل تقدم تنفيذ الترقية — QuranKareem.live V8.0

- **الفرع:** `upgrade/quran-v8-production` (محلي — غير مرفوع أو منشور)
- **الإصدار النهائي:** `8.0.0`

| المرحلة | الوصف | الحالة | ملاحظات |
| :--- | :--- | :--- | :--- |
| Phase 1 | الفحص الأساسي وإنشاء الفرع وتوثيق `BASELINE_AUDIT.md` | ✅ مكتمل | الفرع `upgrade/quran-v8-production` من `b64db56` |
| Phase 2 | صيانة الحزم والأمان (`npm audit`) | ✅ مكتمل | ترقية `vitest` إلى `4.1.12` (0 Critical, 0 High, 0 prod vulns, 3 Moderate وقت البناء فقط في `workbox-build`) |
| Phase 3 | تحسين المعمارية والأنواع وفصل المسؤوليات | ✅ مكتمل | `librarySlice.ts`, `shareHelper.ts`, `userDataBackup.ts`, `Dexie v2` |
| Phase 4 | تحسين الهوية البصرية ونظام التصميم والزخرفة الإسلامية | ✅ مكتمل | `tokens.css`, `global.css`, زخرفة SVG ثمانية `~3%` |
| Phase 5 | إعادة تصميم الصفحة الرئيسية | ✅ مكتمل | ترويسة مدمجة، المشغل الرئيسي في المقدمة، الصلاة القادمة + الشروق، أدواتك اليومية |
| Phase 6 | إعادة تصميم المشغّل الرئيسي والمصغّر (`IntersectionObserver`) | ✅ مكتمل | إخفاء المصغّر عند ظهور الرئيسي، حالات عربية دقيقة، إصلاح التفاف أزرار سطح المكتب |
| Phase 7 | تعزيز موثوقية محرك الصوت والـ Failover | ✅ مكتمل | `setOnPlaybackStarted`, `setSegmentWatcher`, `clearSegmentWatcher`, `fadeOutAndPause` |
| Phase 8 | تدقيق جودة الإذاعات وإعداد `STATION_HEALTH.md` | ✅ مكتمل (ثابت) | 38 أساسية / 59 عالمية / 0 أخطاء هوية؛ الفحص الحي الاختياري عبر `--live` |
| Phase 9 | مؤقت النوم، سجل الاستماع، المتابعة، قوائم التشغيل، المشاركة | ✅ مكتمل | `SleepTimerModal`, `HistoryView`, `PlaylistsView`, `shareHelper.ts` |
| Phase 10 | تطوير دليل القرّاء والسور الـ 114 | ✅ مكتمل | `public/data/surahs-meta.json` (114 سورة موثقة) + بحث عربي مطبّع |
| Phase 11 | المصحف الشريف الموثق + وضع الحفظ + القراءة أوفلاين | ✅ مكتمل | `MushafView.tsx`, `mushafService.ts`, `Amiri Quran` lazy, صدق التوقيت |
| Phase 12 | إصلاح الشروق كصلاة مفروضة، الموقع، ودقة المواقيت | ✅ مكتمل | `OBLIGATORY_PRAYER_KEYS`, `getSunriseInfo`, فجر الغد الفعلي، `locationEpoch` |
| Phase 13 | تحسين بوصلة القبلة والموثوقية | ✅ مكتمل | اختبار Web Orientation حي + فحص Axe |
| Phase 14 | توسيع الأذكار والسبحة الرقمية | ✅ مكتمل | 7 تبويبات (إضافة النوم، الاستيقاظ، بعد الصلاة، أدعية قرآنية) |
| Phase 15 | تحسين PWA ومدير التنزيلات (`التنزيلات`) | ✅ مكتمل | `DownloadsView.tsx` + مساحة التخزين + حفظ أوفلاين HTTP 206 |
| Phase 16 | اختبار التجاوب الكامل (320px–1920px) | ✅ مكتمل (محاكاة متصفح) | صفر تمرير أفقي عبر 11 عرضًا في Chromium؛ الأجهزة الفعلية موثقة كغير مختبرة |
| Phase 17 | الحركة والتفاعلات الدقيقة (`prefers-reduced-motion`) | ✅ مكتمل | توقف Equalizer عند عدم التشغيل + احترام `reduced-motion` |
| Phase 18 | SEO التقني وتوليد المسارات الثابتة و `sitemap.xml` | ✅ مكتمل | 29 مسارًا ثابتًا + `404.html` + `sitemap.xml` (30 رابطًا) + إصلاح `base: '/'` |
| Phase 19 | تحسين الأداء وميزانيات الحزم | ✅ مكتمل | `initialAppPlusVendorKB = 103.34 KiB`, `check:perf` PASS |
| Phase 20 | الوصولية WCAG 2.2 AA (`axe-core`) | ✅ مكتمل | 0 مخالفات عبر كل الشاشات المختبرة بالوضعين الداكن والفاتح |
| Phase 21 | توسيع اختبارات Playwright وتغطية المتصفحات | ⚠️ جزئي | Chromium 9/9 PASS؛ `Firefox`/`WebKit`/الأجهزة الفعلية غير مثبتة أو غير متاحة |
| Phase 22 | تحسين CI/CD وبوابات الجودة | ✅ مكتمل | `ci.yml` و`deploy-pages.yml` ببوابات كاملة وصلاحيات مقيدة |
| Phase 23 | الخصوصية، تصدير/استيراد البيانات، والصفحات التعريفية | ✅ مكتمل | `InfoPageView.tsx` + `userDataBackup.ts` في الإعدادات |
| Phase 24 | التوثيق الكامل ولقطات الشاشة وتحديث الإصدار `8.0.0` | ✅ مكتمل | `README.md`, `CHANGELOG.md`, `docs/*.md`, لقطات V8.0 حقيقية |
| Phase 25 | التحقق النهائي الشامل والالتزام المحلي | ✅ مكتمل | 31/31 وحدة · 9/9 Playwright+Axe · SEO & Perf PASS |
