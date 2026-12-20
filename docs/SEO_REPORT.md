# تقرير SEO التقني — QuranKareem.live V8.0

## المخرجات المولّدة تلقائيًا (`scripts/generate-seo-pages.mjs`)
- **عدد المسارات الثابتة القابلة للفهرسة داخل `dist/`:** **`29` مسارًا** (`/radio/`, `/radio/egypt/`, `/radio/abu-dhabi/`, `/radio/sharjah/`, `/radio/saudi-arabia/`, `/reciters/`, `/reciters/al-hussary/`, `/reciters/abdul-basit/`, `/reciters/al-minshawi/`, `/mushaf/`, `/surah/`, `/surah/al-fatihah/`, `/surah/al-baqarah/`, `/surah/al-kahf/`, `/surah/yasin/`, `/prayer-times/`, `/prayer-times/dubai/`, `/prayer-times/abu-dhabi/`, `/prayer-times/cairo/`, `/qibla/`, `/azkar/`, `/azkar/morning/`, `/azkar/evening/`, `/tasbih/`, `/about/`, `/privacy/`, `/sources/`, `/faq/`, `/contact/`).
- **خريطة الموقع (`sitemap.xml`):** **`30` رابطًا** (الرئيسية + `29` مسارًا) مع `image:image` و`lastmod` و`priority`.
- **مسار 404 المخصص:** `dist/404.html` متوافق مع GitHub Pages ومربوط بالمسارات المطلقة `/`.
- **البيانات المنظمة:** `BreadcrumbList` JSON-LD لكل مسار فرعي بالإضافة إلى `WebApplication` JSON-LD في `index.html`.
- **الروابط الكنسية (Canonical):** لكل مسار رابط `rel="canonical"` و`og:url` و`og:title` و`og:description` مستقل.

## إصلاح مسارات الجذر (`base: '/'`)
- تم تحويل `base` في `vite.config.ts` و`createHandlerBoundToURL('/index.html')` في `src/sw.ts` وجميع روابط الأصول والبيانات المحلية من `./` إلى `/` حتى تعمل المسارات المتداخلة مثل `/privacy/` و`/radio/egypt/` مباشرةً في GitHub Pages ودون اتصال عبر Service Worker بدون أي أخطاء `404` على ملفات JS/CSS.

## فحص `npm run validate:seo`
- تم التحقق من وجود وصحة `CNAME`, `robots.txt`, `404.html`, `canonical`, و`sitemap.xml` — **PASSED**.
