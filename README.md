<div align="center" dir="rtl">

![القرآن الكريم مباشر — QuranKareem.live 7.2.1](docs/banner-v721.jpg)

# القرآن الكريم مباشر — QuranKareem.live

**تطبيق ويب تقدمي (PWA) مجاني وسريع لبث إذاعات القرآن الكريم على مدار الساعة، والتلاوات الكاملة بدون إنترنت، ومواقيت الصلاة الدقيقة، وبوصلة القبلة، والأذكار اليومية، والسبحة الرقمية — بلا إعلانات وبلا تتبع.**

[![الإصدار](https://img.shields.io/badge/الإصدار-7.2.1-D4AF37?style=for-the-badge&labelColor=0E0D0A)](https://github.com/k5alooood/Quran/blob/main/CHANGELOG.md)
[![الموقع المباشر](https://img.shields.io/badge/الموقع-qurankareem.live-D4AF37?style=for-the-badge&labelColor=0E0D0A)](https://qurankareem.live)
[![تيليجرام](https://img.shields.io/badge/Telegram_Mini_App-@Quran__Live24h-D4AF37?style=for-the-badge&labelColor=0E0D0A)](https://t.me/Quran_Live24h_bot/app)
[![WCAG 2.2 AA](https://img.shields.io/badge/WCAG_2.2_AA-0_Violations-D4AF37?style=for-the-badge&labelColor=0E0D0A)](docs/V7.1_ACCESSIBILITY_REPORT.md)
[![التقنية](https://img.shields.io/badge/React_19_·_TypeScript-Vite_6-D4AF37?style=for-the-badge&labelColor=0E0D0A)](package.json)

[🌐 فتح التطبيق مباشرًا](https://qurankareem.live) · [📱 تطبيق تيليجرام](https://t.me/Quran_Live24h_bot/app) · [📣 قناة @Quran_Live24h](https://t.me/Quran_Live24h) · [🇬🇧 English README](README.en.md)

</div>

---

## لقطات من الواجهة (`7.2.1`)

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
      <td><img src="docs/screenshots/v7-desktop-light.png" width="420" alt="واجهة سطح المكتب بالوضع الفاتح" /></td>
    </tr>
  </table>
</div>

---

## المزايا الرئيسية

<div align="center">

![استعراض مزايا القرآن الكريم مباشر 7.2.1](docs/features-showcase-v721.jpg)

</div>

| القسم | التفاصيل |
|---|---|
| **الإذاعات المباشرة ٢٤/٧** | **38 إذاعة رئيسية** (رسمية وقرّاء) + **59 إذاعة دولية** موثّقة عبر 8 دول، مع محرك تبديل تلقائي ذكي (`FailoverEngine`) يقيّم صحة الروابط بقاطع دائرة وتراجع أسي عشوائي، وبروكسي `cairo-quran-relay` (`200 OK audio/mpeg`) لضمان ثبات إذاعة القرآن الكريم من القاهرة داخل تطبيق تيليجرام. |
| **التلاوات بدون إنترنت** | تكامل مع **MP3 Quran API v3** لجميع السور الـ **114** مع الحفظ المحلي الصريح في `quran-offline-audio-v1`، ودعم **HTTP 206 Range Requests** للتقديم والتأخير دون اتصال، والتنقل بين السور المحفوظة ومتابعة آخر تلاوة. |
| **محرك صوتي موحّد ومحصّن للخلفية** | آلة حالات منتهية (`AudioEngine`) مع وحدتي `audioFade.ts` (حسم مضمون للـ Promises وتخطّي التلاشي عند إخفاء الشاشة) و`mediaSession.ts` (أيقونات مطلقة وأزرار شاشة القفل)، وحماية ضد سباق `hls.js`، ومراقبة `ended` و`stalled`/`waiting` لاستعادة البث أثناء قفل الشاشة والسكون. |
| **مواقيت الصلاة والقبلة** | حسابات محلية دقيقة عبر `Adhan JS` لـ **39 دولة** مع **اشتقاق التاريخ من المنطقة الزمنية للمدينة** لمنع انزياح اليوم عند اختلاف ساعة الجهاز، فصل **الشروق** عن الفروض الخمسة، حساب فجر الغد فلكيًا، وتسميات `ساعة · دقيقة · ثانية`، وبوصلة قبلة متعددة الطبقات مع مرشح دائري عبر 0/360°. |
| **الأذكار والسبحة الرقمية** | أذكار الصباح والمساء والأدعية المأثورة الموثّقة مع **تصفير تلقائي عند منتصف الليل** (`syncAzkarDate`)، وسبحة رقمية بأهداف قابلة للتبديل (`33`، `66`، `99`، `100`، `1000`) واهتزاز لطيف وحوارات تأكيد بالهوية الذهبية. |
| **البحث السريع والتنقل والروابط** | اختصار `/` أو `Ctrl+K` للبحث العربي (تجاهل التشكيل وتطبيع الألف)، دعم كامل لزر الرجوع في Android والمتصفح (`history.pushState`/`popstate`)، والروابط العميقة (`?s=eg`، `?s=ad`)، واختصارات PWA المثبّتة بأيقونات `maskable` ممتدة للحواف. |
| **تكامل تيليجرام الذكي** | يعمل التطبيق كـ [Telegram Mini App](https://t.me/Quran_Live24h_bot/app) مع تحميل كسول لـ SDK داخل بيئة تيليجرام فقط، وناشر تلقائي (`telegram-post.mjs` عبر GitHub Actions) لأذكار الصباح والمساء والنوم والجمعة وأحاديث الصحيحين والمناسبات الهجرية (`HIJRI_OFFSET`). |
| **الخصوصية والهوية البصرية** | هوية ذهبية هادئة (`#D4AF37` داكن / `#7A5A16` فاتح / `#855e14` للتباين في الفاتح) بخطوط محلية (**Cairo** · **Amiri** · **Readex Pro**)، تتبع وضع النظام تلقائيًا لأول زيارة، إفصاح واضح للخصوصية، ومسح كامل للبيانات والكاش وIndexedDB عند إعادة التعيين — **بلا إعلانات وبلا تتبع**. |

---

## التقنيات المستخدمة

- **الواجهة واللغة**: React 19 · TypeScript (Strict Mode) · Vite 6 · Tailwind CSS v4
- **الحالة والتخزين**: Zustand (Slices) · TanStack Query · Zod · Dexie.js (IndexedDB)
- **الصوت والفلك**: HLS.js (Lazy-loaded) · Adhan JS · Media Session API
- **PWA والكاش**: `vite-plugin-pwa` (`injectManifest`) · Workbox (`RangeRequests`, `Precaching`, `StaleWhileRevalidate`)
- **الجودة والاختبارات**: Vitest (`36/36`) · Playwright (`8/8`) · `@axe-core/playwright` (`0` مخالفات) · ESLint · Prettier

---

## أوامر التطوير والاختبار

```bash
npm ci                    # تثبيت الاعتماديات المقفلة
npm run dev               # تشغيل بيئة التطوير المحلية
npm run lint              # فحص ESLint
npm run format:check      # فحص تنسيق Prettier
npm run typecheck         # فحص TypeScript الصارم
npm run test              # اختبارات الوحدات (8 ملفات · 36 اختبارًا)
npm run validate:stations # التحقق من هوية الإذاعات (38 رئيسية · 59 دولية)
npm run build             # بناء نسخة الإنتاج الثابتة في dist/
npm run test:e2e          # اختبارات المتصفح والعمل دون اتصال والقبلة وAxe-core (8/8)
npm run preview           # معاينة نسخة الإنتاج محليًا
```

---

## التوثيق الهندسي

- [سجل التغييرات CHANGELOG](CHANGELOG.md) · [معمارية التطبيق](docs/ARCHITECTURE.md)
- [التقرير الهندسي V7.1](docs/V7.1_ENGINEERING_REPORT.md) · [تقرير الاختبارات](docs/V7.1_TEST_REPORT.md) · [مصفوفة تكافؤ الميزات](docs/V7.1_FEATURE_PARITY.md)
- [تقرير التشغيل دون اتصال](docs/V7.1_OFFLINE_AUDIO_REPORT.md) · [تقرير الإذاعات](docs/V7.1_RADIO_VALIDATION.md) · [تقرير إمكانية الوصول](docs/V7.1_ACCESSIBILITY_REPORT.md)
- [تقرير الأداء](docs/V7.1_PERFORMANCE_REPORT.md) · [دليل النشر على GitHub Pages](docs/V7.1_DEPLOYMENT_GUIDE.md) · [دليل التراجع](docs/V7.1_ROLLBACK_GUIDE.md)

---

<div align="center" dir="rtl">

[**خالد سامح**](https://www.linkedin.com/in/k5aloood) · `qurankareem.live` · `7.2.1`

</div>
