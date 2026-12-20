# سجل التغييرات (CHANGELOG)

## [7.1.0] — 2026-12-13
### التحصين الإنتاجي وإصلاح التراجعات (Production Hardening)
- **P0 — التشغيل دون اتصال (`injectManifest` + HTTP 206 Range)**: استبدال `NetworkOnly` لملفات `.mp3` بـ Service Worker مخصص (`src/sw.ts`) يقرأ `quran-offline-audio-v1` أولًا مع دعم `RangeRequests` للتقديم والتأخير دون اتصال، والتحقق من سلامة التنزيل ومعالجة `QuotaExceededError` وتبويب «المحفوظة» للعمل دون API خارجي.
- **P0 — هوية الإذاعات**: إزالة رابط الشارقة الاحتياطي الخاطئ من إذاعة القرآن الكريم أبوظبي (`ad`)، وإزالة التكرار من `worldwide-quran-radio.json` (٥٩ سجلًا فريدًا)، وإضافة `scripts/validate-stations.mjs` (`npm run validate:stations`).
- **P1 — الروابط العميقة (`?s=` و `#hash`)**: استعادة التوجيه المركزي عبر `src/utils/deepLink.ts` لدعم `?s=eg`, `?s=ad`, `?s=shj`, `?s=sau` وجميع الأسماء البديلة القديمة.
- **P1 — إمكانية الوصول (WCAG 2.2 AA)**: استبدال ألوان النصوص المعتمدة على الشفافية برموز صلبة عالية التباين (`>= 4.5:1`) وإضافة حصر التركيز (`useDialogFocusTrap`) لجميع النوافذ الحوارية — **٠ مخالفات** في `axe-core` على الجوال وسطح المكتب بالوضعين الداكن والفاتح.
- **الأداء وSEO**: حصر شاشة الدخول (`PwaSplashScreen`) على وضع التطبيق المثبّت لتصفير تأخير LCP، تحميل التبويبات مؤجّلًا (`React.lazy`)، إضافة بيانات JSON-LD المنظمة وتحديث `sitemap.xml`، وتعريب أسماء المدن محليًا.

## [7.0.0] — 2026-12-12
- إعادة البناء الجذري باستخدام React 19 وTypeScript Strict Mode وVite 6 وTailwind CSS وZustand وTanStack Query وZod وDexie.js وWorkbox.
