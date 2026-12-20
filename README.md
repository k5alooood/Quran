<div align="center" dir="rtl">

![القرآن الكريم مباشر — QuranKareem.live v8.0.0](docs/banner-v8.jpg)

# القرآن الكريم مباشر — QuranKareem.live

**منصة ويب تقدمية (PWA) مجانية بدون إعلانات تجمع بين بث إذاعات القرآن الكريم ٢٤/٧، والمصحف الشريف بصفحاته الـ ٦٠٤ وخط مجمع الملك فهد العثماني الأصلي، والتلاوات دون إنترنت، ومواقيت الصلاة الدقيقة، وبوصلة القبلة، والأذكار اليومية.**

[![Version](https://img.shields.io/badge/الإصدار-v9.0.0-D4AF37?style=for-the-badge&labelColor=0E0D0A)](CHANGELOG.md)
[![Live](https://img.shields.io/badge/الموقع%20المباشر-qurankareem.live-D4AF37?style=for-the-badge&labelColor=0E0D0A)](https://qurankareem.live)
[![Mushaf](https://img.shields.io/badge/المصحف-KFGQPC%20Hafs%20v18-D4AF37?style=for-the-badge&labelColor=0E0D0A)](docs/QURAN_CONTENT_SOURCES.md)
[![WCAG 2.2 AA](https://img.shields.io/badge/WCAG%202.2%20AA-0%20Violations-D4AF37?style=for-the-badge&labelColor=0E0D0A)](docs/ACCESSIBILITY_REPORT.md)
[![Security](https://img.shields.io/badge/Prod%20Audit-0%20Vulnerabilities-D4AF37?style=for-the-badge&labelColor=0E0D0A)](docs/DEPENDENCY_AUDIT.md)

[🌐 فتح التطبيق مباشرًا](https://qurankareem.live) · [📱 تطبيق تيليجرام](https://t.me/Quran_Live24h_bot/app) · [📢 قناة تيليجرام](https://t.me/Quran_Live24h) · [🇬🇧 English README](README.en.md) · [📋 التقرير النهائي V8.0](docs/FINAL_AUDIT.md)

</div>

---

## ركائز الإصدار `v9.0.0`

- أُضيفت وثائق الإصدار الكاملة: [تقرير الجودة الشامل V9](docs/v9/QA-REPORT-AR.md) · [سجل التغييرات](CHANGELOG.md) · [توثيق API (OpenAPI 3.1)](docs/v9/API.md) · [دليل تسليم الخادم](docs/v9/SERVER-HANDOFF.md) · [الترقية والتراجع](docs/v9/UPGRADE-ROLLBACK.md).
- يتضمن الإصدار V9.0.0 جميع إصلاحات المحتوى (`604/6236` فهرس المصحف الموثّق، `IANA timezone`)، `44` مسارًا ثابتًا + `404.html`، الختمة `/khatma/`، تنزيل صفحات المصحف، البحث المحلي، التفسير الميسر والسعدي، بطاقات الآيات PNG، التقويم الهجري، الإحصاءات المحلية، وضع السيارة، وطبقة ربط جاهزة لخادم Node.js المستقبلي (`VITE_API_ENABLED=false` افتراضيًا).

<div align="center">

![استعراض ركائز القرآن الكريم مباشر v8.0](docs/features-showcase-v8.jpg)

</div>

| القسم | التفاصيل |
|---|---|
| **المصحف الشريف (٦٠٤ صفحات)** | خط مجمع الملك فهد الرسمي **`KFGQPC Uthmanic Script HAFS v18`** (`public/fonts/UthmanicHafs.woff2`، محمّل كسولًا ومخزّن دون إنترنت) مع النص المقترن **`qpc_uthmani_hafs`** وعرض حقيقي لصفحات المصحف الـ **٦٠٤** بإطار ذهبي مزدوج، انتقال تلقائي للصفحة التالية أثناء التلاوة المتزامنة مع تحميل مسبق صامت، سحب لمسي وأسهم لوحة المفاتيح، خط متدرّج ذكي (`clamp()`) للفولد والموبايل والتابلت والديسك توب، إشارات مرجعية، ووضع الحفظ. |
| **الإذاعات المباشرة والـ Failover** | **٣٨ إذاعة رئيسية** (رسمية وقراء) + **٥٩ إذاعة دولية** موثقة وخالية من التكرار، مع محرك تبديل تلقائي يحفظ هوية الإذاعة ويستخدم قاطع دائرة وتراجعًا أسيًا عشوائيًا. |
| **التلاوات والعمل دون إنترنت** | تكامل مع **MP3 Quran API v3** لجميع السور الـ **١١٤** مع حفظ اختياري محلي داخل `quran-offline-audio-v1` ودعم **HTTP 206 Range Requests** للتقديم والتأخير دون اتصال، ومدير **`التنزيلات`** بقياس المساحة المتاحة والمستخدمة. |
| **محرك صوتي وميزات استماع متقدمة** | آلة حالات موحدة (`AudioEngine`) تمنع التداخل مع **`مؤقت النوم`** (مدة مخصصة + نهاية السورة + تدرج إيقاف)، **`سجل الاستماع`** (مع خيار الإيقاف أو المسح)، **`قوائم التشغيل`** والطابور، و**مشاركة** الإذاعة أو التلاوة باللحظة الزمنية أو الآية مع المرجع. |
| **مواقيت الصلاة وبوصلة القبلة** | حسابات محلية دقيقة عبر `Adhan JS` مع فصل **`الشروق`** كحدث فلكي مستقل وحساب فجر اليوم التالي الفعلي، حماية اختيار الموقع (`locationEpoch`) دون افتراض مكة بصمت، وبوصلة قبلة متعددة الطبقات مع مرشح دائري. |
| **الأذكار والسبحة الرقمية** | **٧ تبويبات** موثقة (الصباح، المساء، النوم، الاستيقاظ، بعد الصلاة، أدعية قرآنية، أدعية مأثورة) مع حفظ التقدم اليومي، وسبحة رقمية بأهداف مرنة ونوافذ تأكيد بالهوية الذهبية. |
| **الخصوصية والنسخ الاحتياطي وSEO** | تخزين محلي بالكامل بدون إعلانات أو تتبع، **تصدير/استيراد JSON** للبيانات الشخصية، صفحات (`من نحن / الخصوصية / المصادر / الأسئلة / تواصل معنا`)، وتوليد تلقائي لـ **`29` صفحة SEO ثابتة** + `404.html` + `sitemap.xml` (`30` رابطًا). |

---

## لقطات حقيقية من الواجهة (`v8.0.0`)

<div align="center">
  <table>
    <tr>
      <td align="center"><strong>الرئيسية (داكن · جوال)</strong></td>
      <td align="center"><strong>الرئيسية (فاتح · جوال)</strong></td>
      <td align="center"><strong>المصحف (داكن · ص ١)</strong></td>
      <td align="center"><strong>المصحف (فاتح · ص ٢ البقرة)</strong></td>
    </tr>
    <tr>
      <td><img src="docs/screenshots/v7-mobile-dark.png" width="190" alt="الرئيسية بالوضع الداكن على الجوال" /></td>
      <td><img src="docs/screenshots/v7-mobile-light.png" width="190" alt="الرئيسية بالوضع الفاتح على الجوال" /></td>
      <td><img src="docs/screenshots/v8-mushaf-dark.png" width="190" alt="المصحف الشريف بالخط العثماني بالوضع الداكن" /></td>
      <td><img src="docs/screenshots/v8-mushaf-page2-light.png" width="190" alt="صفحة ٢ سورة البقرة بخط مجمع الملك فهد" /></td>
    </tr>
  </table>
  <br />
  <table>
    <tr>
      <td align="center"><strong>شاشة الفولد الداخلية (٦٨٠px)</strong></td>
      <td align="center"><strong>التابلت (٧٦٨px)</strong></td>
      <td align="center"><strong>سطح المكتب (١٤٤٠px)</strong></td>
    </tr>
    <tr>
      <td><img src="docs/screenshots/v8-mushaf-fold-inner.png" width="240" alt="المصحف الشريف على شاشة الفولد الداخلية" /></td>
      <td><img src="docs/screenshots/v8-mushaf-tablet.png" width="240" alt="المصحف الشريف على التابلت" /></td>
      <td><img src="docs/screenshots/v8-mushaf-desktop.png" width="380" alt="المصحف الشريف على سطح المكتب" /></td>
    </tr>
  </table>
</div>

---

## مؤشرات الجودة والتحقق الفعلية

| المؤشر | النتيجة |
|---|---|
| اختبارات الوحدات (`Vitest 4.1.12`) | **`9/9` ملفات — `31/31` اختبارًا** |
| اختبارات المتصفح والوصولية (`Playwright + Axe-core`) | **`9/9` · `0` مخالفات WCAG 2.2 AA** |
| الحزمة الابتدائية (`entry + vendor` gzip) | **`103.41 KiB`** (أقل من سقف `200 KiB`) |
| فحص الاعتماديات للإنتاج (`npm audit --omit=dev`) | **`0` ثغرات** |
| صفحات SEO الثابتة (`validate:seo`) | **`29` مسارًا ثابتًا + `404.html` + `sitemap.xml` (`30` رابطًا)** |
| هوية الإذاعات (`validate:stations`) | **`38` أساسية · `59` عالمية · `0` أخطاء هوية** |

---

## الهوية البصرية والتقنيات

- **لوحة الألوان الدلالية:** داكن `#0E0D0A` / ذهبي `#D4AF37` / عاجي `#F4F0E6` · فاتح `#F0F1EE` / ذهبي داكن `#7A5A16` / ورق مصحف `#FBF6EA`.
- **الخطوط:** `Cairo` للواجهة · `Amiri` للعناوين · `Readex Pro` للأرقام العربية الهندية · **`KFGQPC Uthmanic Script HAFS v18`** للمصحف الشريف.
- **التقنيات:** React 19 · TypeScript Strict Mode · Vite 6 · Tailwind CSS v4 · Zustand · TanStack Query · Zod · Dexie.js v3 · HLS.js · Adhan JS · Workbox (`injectManifest`) · Vitest · Playwright · `@axe-core/playwright`.

---

## أوامر التطوير والتحقق

```bash
npm ci                     # تثبيت الاعتماديات المقفلة
npm run dev                # تشغيل بيئة التطوير المحلية
npm run format:check       # فحص تنسيق Prettier
npm run typecheck          # فحص TypeScript الصارم
npm run lint               # فحص ESLint
npm run test               # اختبارات الوحدات (31/31)
npm run validate:stations  # التحقق من هوية الإذاعات
npm run build              # بناء الإنتاج + 29 صفحة SEO في dist/
npm run validate:seo       # التحقق من CNAME وrobots.txt و404.html وsitemap.xml
npm run check:perf         # التحقق من ميزانية الحزمة الابتدائية
npm run test:e2e           # اختبارات Playwright وAxe-core (9/9)
```

---

## التوثيق والتقارير الهندسية

- [التقرير النهائي V8.0](docs/FINAL_AUDIT.md) · [نتائج الاختبارات](docs/TEST_RESULTS.md) · [الفحص الأساسي](docs/BASELINE_AUDIT.md) · [فحص الحزم والأمان](docs/DEPENDENCY_AUDIT.md)
- [الأداء](docs/PERFORMANCE_REPORT.md) · [إمكانية الوصول](docs/ACCESSIBILITY_REPORT.md) · [SEO](docs/SEO_REPORT.md) · [سجل التغييرات](CHANGELOG.md)
- [مصادر المحتوى الديني](docs/QURAN_CONTENT_SOURCES.md) · [سلامة الإذاعات](docs/STATION_HEALTH.md) · [دقة المواقيت](docs/PRAYER_ACCURACY.md) · [نظام التصميم](docs/DESIGN_SYSTEM.md)
- [دليل النشر](docs/DEPLOYMENT.md) · [دليل التراجع](docs/ROLLBACK.md)

---

<div align="center" dir="rtl">

**تم التطوير والتصميم بواسطة [خالد سامح](https://www.linkedin.com/in/k5aloood)** · `https://qurankareem.live`

</div>
