<div align="center" dir="rtl">

![القرآن الكريم مباشر — QuranKareem.live v7.2.1](docs/banner-v7.jpg)

# القرآن الكريم مباشر — QuranKareem.live

**تطبيق ويب تقدمي (PWA) مجاني وسريع لبث إذاعات القرآن الكريم على مدار الساعة، والتلاوات الكاملة دون إنترنت، ومواقيت الصلاة، وبوصلة القبلة، والأذكار، والسبحة الرقمية.**

[![Version](https://img.shields.io/badge/الإصدار-v7.2.1-D4AF37?style=for-the-badge&labelColor=0E0D0A)](https://github.com/k5alooood/Quran/releases/tag/v7.2.1)
[![Live](https://img.shields.io/badge/الموقع%20المباشر-qurankareem.live-D4AF37?style=for-the-badge&labelColor=0E0D0A)](https://qurankareem.live)
[![WCAG 2.2 AA](https://img.shields.io/badge/WCAG%202.2%20AA-0%20Violations-D4AF37?style=for-the-badge&labelColor=0E0D0A)](docs/V7.1_ACCESSIBILITY_REPORT.md)
[![License](https://img.shields.io/badge/React%2019%20%C2%B7%20TypeScript-Vite%206-D4AF37?style=for-the-badge&labelColor=0E0D0A)](package.json)

[🌐 فتح التطبيق مباشرًا](https://qurankareem.live) · [🇬🇧 English README](README.en.md) · [📋 التقرير الهندسي V7.1](docs/V7.1_ENGINEERING_REPORT.md)

</div>

---

## لقطات من الواجهة (`v7.2.1`)

<div align="center">
  <table>
    <tr>
      <td align="center"><strong>الوضع الداكن (جوال)</strong></td>
      <td align="center"><strong>الوضع الفاتح (جوال)</strong></td>
      <td align="center"><strong>سطح المكتب (شريط جانبي)</strong></td>
    </tr>
    <tr>
      <td><img src="docs/screenshots/v7-mobile-dark.png" width="220" alt="الوضع الداكن على الجوال" /></td>
      <td><img src="docs/screenshots/v7-mobile-light.png" width="220" alt="الوضع الفاتح على الجوال" /></td>
      <td><img src="docs/screenshots/v7-desktop-light.png" width="420" alt="واجهة سطح المكتب" /></td>
    </tr>
  </table>
</div>

---

## المزايا الرئيسية

<div align="center">

![استعراض مزايا القرآن الكريم مباشر v7.1](docs/features-showcase-v7.jpg)

</div>

| القسم | التفاصيل |
|---|---|
| **الإذاعات المباشرة والتبديل التلقائي** | **٣٨ إذاعة رئيسية** (رسمية وقراء) + **٥٩ إذاعة دولية** موثقة عبر ٨ دول، مع محرك تبديل تلقائي ذكي (`FailoverEngine`) يقيّم صحة البث، ويستخدم قاطع دائرة وتراجعًا أسيًا عشوائيًا. |
| **التلاوات الكاملة والعمل دون اتصال** | تكامل مع **MP3 Quran API v3** لجميع السور الـ **١١٤** مع حفظ التلاوات محليًا في `quran-offline-audio-v1`، ودعم **HTTP 206 Range Requests** للتقديم والتأخير، والتنقل بين السور المحفوظة، وميزة «متابعة آخر تلاوة». |
| **محرك صوتي موحّد** | آلة حالات منتهية (`AudioEngine`) تمنع تداخل الإذاعات والتلاوات وحالات السباق، مع تدرّج ناعم للصوت (`Fade-in / Fade-out`)، ومعالجة `NotAllowedError` في مسار `HLS.js` المحمّل مؤجّلًا، و`Media Session API`، ووضع التركيز. |
| **مواقيت الصلاة وبوصلة القبلة** | حسابات محلية دقيقة عبر `Adhan JS` لـ **٣٩ دولة**، مع اختيار مذهب العصر (الشافعي/الحنفي)، تنبيه التكبير الاختياري، وتعريب أسماء المدن، وبوصلة قبلة متعددة الطبقات (`AbsoluteOrientationSensor` + `deviceorientationabsolute` + `iOS Safari` + زر `GPS` مباشر) مع مرشح دائري عبر حد 0/360°. |
| **الأذكار والسبحة الرقمية** | أذكار الصباح والمساء والأدعية المأثورة الموثقة مع تتبّع التقدم اليومي، وسبحة رقمية بأهداف قابلة للتبديل (`٣٣`، `٦٦`، `٩٩`، `١٠٠`، `١٠٠٠`) واهتزاز لطيف ونوافذ تأكيد مخصّصة بالهوية الذهبية. |
| **البحث السريع الموحد والروابط العميقة** | اختصار `/` أو `Ctrl+K` للبحث الفوري باللغة العربية (تجاهل التشكيل وتطبيع الألف وتحمل الأخطاء الإملائية) عبر الإذاعات، السور الـ ١١٤، والقرّاء، مع دعم كامل للروابط العميقة (`?s=eg`, `?s=ad`) واختصارات PWA. |
| **هوية بصرية وإتاحة WCAG 2.2 AA** | هوية ذهبية دافئة (`#D4AF37` داكن / `#7A5A16` فاتح) مع خطي **Cairo** و**Amiri** و**Readex Pro** للأرقام العربية الهندية، وتحديث آمن للـ Service Worker (`prompt`)، و**٠ مخالفات** في فحص `axe-core` بالوضعين الداكن والفاتح. |

---

## التقنيات المستخدمة

- **الواجهة واللغة**: React 19 · TypeScript (Strict Mode) · Vite 6 · Tailwind CSS v4
- **الحالة والبيانات**: Zustand · TanStack Query · Zod · Dexie.js (IndexedDB)
- **الصوت والفلك**: HLS.js (Lazy-loaded) · Adhan JS
- **PWA والكاش**: `vite-plugin-pwa` (`injectManifest`) · Workbox (`RangeRequests`, `Precaching`, `StaleWhileRevalidate`)
- **الجودة والاختبارات**: Vitest · Playwright · `@axe-core/playwright` · ESLint · Prettier

---

## أوامر التطوير والاختبار

```bash
npm ci                 # تثبيت الاعتماديات المقفلة
npm run dev            # تشغيل بيئة التطوير المحلية
npm run typecheck      # فحص TypeScript الصارم
npm run lint           # فحص ESLint
npm run format:check   # فحص تنسيق Prettier
npm run test           # اختبارات الوحدات (25/25)
npm run test:e2e       # اختبارات المتصفح والعمل دون اتصال والقبلة وAxe-core (7/7)
npm run validate:stations # التحقق من هوية الإذاعات وخلوها من التكرار
npm run build          # بناء نسخة الإنتاج الثابتة في dist/
npm run preview        # معاينة نسخة الإنتاج محليًا
```

---

## التوثيق الهندسي والتقارير

- [التقرير الهندسي V7.1](docs/V7.1_ENGINEERING_REPORT.md) · [تقرير الاختبارات](docs/V7.1_TEST_REPORT.md) · [مصفوفة تكافؤ الميزات](docs/V7.1_FEATURE_PARITY.md)
- [تقرير التشغيل دون اتصال](docs/V7.1_OFFLINE_AUDIO_REPORT.md) · [تقرير الإذاعات](docs/V7.1_RADIO_VALIDATION.md) · [تقرير إمكانية الوصول](docs/V7.1_ACCESSIBILITY_REPORT.md)
- [تقرير الأداء](docs/V7.1_PERFORMANCE_REPORT.md) · [دليل النشر على GitHub Pages](docs/V7.1_DEPLOYMENT_GUIDE.md) · [دليل التراجع](docs/V7.1_ROLLBACK_GUIDE.md)

---

<div align="center" dir="rtl">

**تم التطوير بواسطة [خالد سامح](https://www.linkedin.com/in/k5aloood)** · `https://qurankareem.live`

</div>
