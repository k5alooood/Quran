<div align="center" dir="rtl">

![القرآن الكريم مباشر — QuranKareem.live v9.0.0](docs/banner-v9.jpg)

# القرآن الكريم مباشر — QuranKareem.live

**منصة ويب تقدمية (PWA) مجانية بدون إعلانات أو تتبع تجمع بين بث إذاعات القرآن الكريم ٢٤/٧، والمصحف الشريف بصفحاته الـ ٦٠٤ وفهرس موثّق للآيات الـ ٦٢٣٦، والتلاوات دون إنترنت، والختمة اليومية، ومواقيت الصلاة بـ IANA Timezone، والتقويم الهجري، وبوصلة القبلة، والأذكار، ووضع السيارة.**

[![Version](https://img.shields.io/badge/الإصدار-v9.0.0-D4AF37?style=for-the-badge&labelColor=0E0D0A)](https://github.com/k5alooood/Quran/releases/tag/v9.0.0)
[![Live](https://img.shields.io/badge/الموقع%20المباشر-qurankareem.live-D4AF37?style=for-the-badge&labelColor=0E0D0A)](https://qurankareem.live)
[![Mushaf](https://img.shields.io/badge/المصحف-604%20صفحة%20·%206236%20آية-D4AF37?style=for-the-badge&labelColor=0E0D0A)](docs/QURAN_CONTENT_SOURCES.md)
[![WCAG 2.2 AA](https://img.shields.io/badge/WCAG%202.2%20AA-0%20Violations-D4AF37?style=for-the-badge&labelColor=0E0D0A)](docs/v9/TEST-MATRIX.md)
[![Tests](https://img.shields.io/badge/Tests-79%20Unit%20·%2033%20E2E-D4AF37?style=for-the-badge&labelColor=0E0D0A)](docs/v9/QA-REPORT-AR.md)
[![Security](https://img.shields.io/badge/Prod%20Audit-0%20Vulnerabilities-D4AF37?style=for-the-badge&labelColor=0E0D0A)](docs/v9/QA-REPORT-AR.md)

[🌐 فتح التطبيق مباشرًا](https://qurankareem.live) · [📱 تطبيق تيليجرام](https://t.me/Quran_Live24h_bot/app) · [📢 قناة تيليجرام](https://t.me/Quran_Live24h) · [🇬🇧 English README](README.en.md) · [📋 تقرير الجودة V9.0](docs/v9/QA-REPORT-AR.md)

</div>

---

## ركائز الإصدار `v9.0.0`

<div align="center">

![استعراض ركائز القرآن الكريم مباشر v9.0](docs/features-showcase-v9.jpg)

</div>

| القسم | التفاصيل الرئيسية |
|---|---|
| **المصحف الشريف (٦٠٤ صفحات / ٦٢٣٦ آية)** | فهرس محلي موثّق (`mushaf-pages-index.json`)، انتقال دقيق للآية عبر الروابط العميقة (`?s=2&ayah=255`) مع رفض الآيات غير الموجودة مثل `1:8`، خط مجمع الملك فهد **`KFGQPC Uthmanic Script HAFS v18`**، تحقق Zod صارم ومجمع pagination وملكية Dexie، انتقال تلقائي مع التلاوة المتزامنة، **موصّل التفسير الميسر (16) والسعدي (91)** بتنقية نصية آمنة، **مولّد بطاقات آية PNG محليًا** يقسّم الآيات الطويلة على حدود الكلمات دون إسقاط كلمة، وطابور **تنزيل صفحات المصحف** (`/downloads/`). |
| **الإذاعات المباشرة والتلاوات دون إنترنت** | **٣٨ إذاعة أساسية** + **٥٩ إذاعة دولية** موثّقة (فحص حي: `126/130` رابطًا سليمًا، `38/38` أساسية تعمل، تحديث أساسي الشارقة `shj` إلى HLS موثّق)، تبديل تلقائي يحفظ الهوية، تلاوات **MP3 Quran API v3** مع كاش `quran-offline-audio-v1` ودعم **HTTP 206 Range**، **مؤقت النوم**، **قوائم التشغيل**، **سجل الاستماع**، وربط معرّفات القرّاء الثابتة خارج أول `60`. |
| **الختمة والتقويم والمواقيت والقبلة** | **الختمة والورد اليومي (`/khatma/`)** بحدود تراكمية بلا فقد أو تكرار (`30` يومًا = `4×21 + 26×20`) وتوزيع اختياري بعد الصلوات الخمس وحماية الإتمام خارج الترتيب. **مواقيت الصلاة** بـ **`IANA timezone`** مع معاينة `/prayer-times/<city>/` دون تغيير مدينتك بصمت ومنسق تنبيهات على مستوى التطبيق. **التقويم الهجري والميلادي (`/calendar/`)** وفق أم القرى مع تنويه رؤية الهلال، و**بوصلة القبلة**. |
| **الأذكار والإحصاءات ووضع السيارة والبحث** | **٧ تبويبات أذكار وأدعية** مع السبحة الرقمية (`/tasbih/`)، **إحصاءات محلية (`/stats/`)** بحارس تبويبين وعدم احتساب التوقف، **وضع السيارة (`/car-mode/`)** بأزرار كبيرة `>=64px` دون GPS، و**بحث قرآني محلي موحّد** مع تطبيع الألف الخنجرية/التشكيل للمطابقة فقط وإظهار نطاق التغطية (`X/604`). |
| **الخصوصية والتوجيه الثابت وSEO** | موافقة منفصلة للموقع عن Nominatim، فصل «إعادة ضبط التفضيلات» عن «حذف جميع بياناتي»، نسخ احتياطي Zod ذرّي مع rollback، تحميل كسول لـ Telegram SDK، وضع **AMOLED** وتوفير البيانات، وسجل مسارات موحّد يولّد **`44` مسارًا ثابتًا** (`37` مفهرسًا + `7` `noindex`) و**`404.html`** + `sitemap.xml`. |
| **طبقة الربط الجاهزة للخادم المستقبلي** | عميل API موحد (`src/lib/api.ts`) مع عقد **`OpenAPI 3.1`** ومحاكي HTTP محلي معزول خارج `dist/`، وواجهة **Web Push** (`src/sw.ts`)، و**الإحصاءات الاختيارية** (`DNT`/`GPC`)، و**دمج المحطات البعيدة SWR** (`Dexie v4` + `ETag/304`)، و**`SyncProvider`** بتشفير طرفي **WebCrypto (`PBKDF2-SHA256` + `AES-256-GCM`)**، و**`PlatformAdapter`** مع دليل **Capacitor** وقالب Cloudflare Worker معطّل. |

---

## حالة الجاهزية بشفافية

| الفئة | المزايا |
|---|---|
| **✅ منفّذ ومختبر محليًا** | كل مزايا V8 وV9 المحلية: المصحف وفهرسه، التفسير، بطاقات الآيات، الختمة، تنزيلات الصوت والصفحات، البحث المحلي، المواقيت، التقويم، القبلة، الأذكار، الإحصاءات المحلية، وضع السيارة، الخصوصية والنسخ الاحتياطي، التوجيه و44 مسار SEO، واختبارات العقد. |
| **🔌 جاهز للربط (`VITE_API_ENABLED=false` افتراضيًا)** | Web Push عبر VAPID، الإحصاءات السحابية الاختيارية، مزامنة المحطات البعيدة SWR، والمزامنة المشفّرة بين الأجهزة — **صفر طلبات إلى `api.qurankareem.live` في البناء الثابت**. |
| **🌐 يتطلب تشغيلًا أو أجهزة خارجية** | نشر خادم `https://api.qurankareem.live`، لوحة الإدارة المعزولة، تجربة الأجهزة الفعلية (Galaxy S25+، iPhone Safari PWA، Telegram الحي، شبكة الإمارات)، وبناء iOS عبر Capacitor على macOS/Xcode. |

---

## لقطات حقيقية من الواجهة (`v9.0.0`)

<div align="center">
  <table>
    <tr>
      <td align="center"><strong>الرئيسية (داكن · جوال)</strong></td>
      <td align="center"><strong>الرئيسية (فاتح · جوال)</strong></td>
      <td align="center"><strong>الختمة اليومية</strong></td>
      <td align="center"><strong>وضع السيارة (&gt;=64px)</strong></td>
    </tr>
    <tr>
      <td><img src="docs/v9/screenshots/after/v9-mobile-dark.png" width="185" alt="الرئيسية بالوضع الداكن على الجوال" /></td>
      <td><img src="docs/v9/screenshots/after/v9-mobile-light.png" width="185" alt="الرئيسية بالوضع الفاتح على الجوال" /></td>
      <td><img src="docs/v9/screenshots/after/v9-khatma-mobile.png" width="185" alt="صفحة الختمة والورد اليومي" /></td>
      <td><img src="docs/v9/screenshots/after/v9-carmode-mobile.png" width="185" alt="وضع السيارة بأزرار كبيرة" /></td>
    </tr>
  </table>
  <br />
  <table>
    <tr>
      <td align="center"><strong>المصحف الشريف (التفسير + بطاقة صورة)</strong></td>
      <td align="center"><strong>سطح المكتب (١٢٨٠px)</strong></td>
    </tr>
    <tr>
      <td><img src="docs/v9/screenshots/after/v9-mushaf-dark.png" width="210" alt="المصحف الشريف وأزرار التفسير وبطاقة الصورة" /></td>
      <td><img src="docs/v9/screenshots/after/v9-desktop-light.png" width="460" alt="الواجهة الرئيسية على سطح المكتب بالوضع الفاتح" /></td>
    </tr>
  </table>
</div>

---

## مؤشرات الجودة والتحقق الفعلية (`v9.0.0`)

| المؤشر | النتيجة المقاسة |
|---|---|
| اختبارات الوحدات وعقد API (`Vitest`) | **`19/19` ملفًا — `79/79` اختبارًا ناجحًا** |
| اختبارات المتصفح والوصول (`Playwright + Axe-core`) | **`33/33` عبر Chromium وFirefox وWebKit · `0` مخالفات WCAG 2.2 AA** |
| التجاوب الأفقي (`320px–1920px` + أفقي + `200%`) | **`0` تمرير أفقي (`false`)** |
| الحزمة الابتدائية (`check:perf`) | **`entry: 46.07 KiB` · `app+vendor: 114.03 KiB` · `css: 10.89 KiB`** |
| Precache & SEO (`validate:seo`) | **`92` عنصرًا (`1912.12 KiB`) · `44` مسارًا ثابتًا + `404.html`** |
| فحص الاعتماديات (`npm audit`) | **`0` ثغرات إنتاج · `0` عالية/حرجة** (`3` متوسطة dev-only في `workbox-build`) |
| فحص `dist/` للأسرار والمحاكي | **`0` مطابقات · `CNAME = qurankareem.live`** |

---

## الهوية البصرية والتقنيات

- **لوحة الألوان الدلالية:** داكن `#0E0D0A` / ذهبي `#D4AF37` / عاجي `#F4F0E6` · فاتح `#F0F1EE` / ذهبي داكن `#7A5A16` / ورق مصحف `#FBF6EA` · خيار **AMOLED** أسود خالص.
- **الخطوط:** `Cairo` للواجهة · `Amiri` للعناوين · `Readex Pro` للأرقام العربية الهندية · **`KFGQPC Uthmanic Script HAFS v18`** للمصحف الشريف.
- **التقنيات:** React 19 · TypeScript Strict (`tsc -b`) · Vite 6 · Tailwind CSS v4 · Zustand · TanStack Query · Zod v4 · Dexie.js v4 · HLS.js · Adhan JS · Workbox (`injectManifest`) · Vitest · Playwright · `@axe-core/playwright`.

---

## أوامر التطوير والتحقق

```bash
npm ci                     # تثبيت الاعتماديات المقفلة
npm run dev                # تشغيل بيئة التطوير المحلية
npm run format:check       # فحص تنسيق Prettier (LF)
npm run lint               # فحص ESLint
npm run typecheck          # فحص TypeScript الصارم (tsc -b)
npm run test               # اختبارات الوحدات وعقد API (79/79)
npm run validate:stations  # التحقق من هوية الإذاعات (أضف --live للفحص الحي)
npm run build              # بناء الإنتاج + 44 صفحة SEO في dist/
npm run validate:seo       # التحقق من CNAME وrobots.txt و404.html وsitemap.xml
npm run check:perf         # التحقق من ميزانية الحزمة الابتدائية
npm run test:e2e           # اختبارات Playwright وAxe (33/33 عبر 3 محركات)
node tools/local-api-mock/server.mjs  # تشغيل محاكي API المحلي المعزول (اختياري)
```

---

## التوثيق والتقارير الهندسية

- **وثائق V9.0.0:** [تقرير الجودة الشامل](docs/v9/QA-REPORT-AR.md) · [مصفوفة الاختبارات](docs/v9/TEST-MATRIX.md) · [سجل التغييرات](CHANGELOG.md) · [الترقية والتراجع](docs/v9/UPGRADE-ROLLBACK.md) · [تقرير صحة الإذاعات الحي](docs/v9/STATION-HEALTH-V9.md) · [سجل التقدم](docs/v9/PROGRESS.md)
- **التكامل مع الخادم المستقبلي:** [OpenAPI 3.1](docs/v9/openapi.yaml) · [توثيق API](docs/v9/API.md) · [دليل تسليم الخادم](docs/v9/SERVER-HANDOFF.md) · [عزل Telegram ولوحة الإدارة](docs/v9/TELEGRAM-AND-ADMIN.md) · [دليل Capacitor](infra/capacitor/README.md) · [قالب Cloudflare Worker](infra/cloudflare-worker/README.md)
- **مصادر المحتوى:** [مصادر القرآن والأذكار](docs/QURAN_CONTENT_SOURCES.md) · [دقة المواقيت](docs/PRAYER_ACCURACY.md) · [نظام التصميم](docs/DESIGN_SYSTEM.md)

---

<div align="center" dir="rtl">

**تم التطوير والتصميم بواسطة [خالد سامح](https://www.linkedin.com/in/k5aloood)** · `https://qurankareem.live`

</div>
