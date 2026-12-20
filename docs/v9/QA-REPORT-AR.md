# تقرير ضمان الجودة الشامل — QuranKareem.live V9.0.0

**تاريخ الإصدار:** 2026-12-20  
**مسار الترقية:** `8.0.0 → 8.0.1 → 8.1.0 → 8.2.0 → 9.0.0`  
**الفرع المحلي:** `feature/quran-v9` (لم يُدفع إلى أي مستودع بعيد)  
**بيئة الاختبار المحلية:** Windows · Node `v26.14.0` (ملاحظة: CI يستهدف Node `22`) · npm `11.21.3` · Python `3.12.10`

---

## 1. ملخص تنفيذي حسب حالة الجاهزية

| الفئة | الوصف | الحالة |
|---|---|---|
| **منفّذ ومختبر محليًا** | إصلاحات A01–A05، فهرس المصحف الـ 604/6236 الموثّق، دقة المواقيت بـ IANA TZ ومعاينة `/prayer-times/<city>/`، حماية الخصوصية والنسخ الاحتياطي الذرّي، التوجيه الموحد و44 مسار SEO + `404.html`، الختمة `/khatma/`، تنزيل صفحات المصحف، البحث المحلي، التفسير الموثّق (16/91)، مولد بطاقة آية PNG، التقويم الهجري، الإحصاءات المحلية، وضع السيارة، عميل API الموحد، عقد OpenAPI 3.1، المحاكي المحلي المعزول، وعزل تكامل Telegram. | مكتمل ومختبر (`79/79` وحدة وتكامل + `33/33` E2E عبر 3 محركات) |
| **جاهز للربط مع خادم مستقبلي** | Web Push (`src/services/pushService.ts` + `src/sw.ts`)، الإحصاءات الاختيارية (`telemetryService.ts`)، مزامنة المحطات البعيدة SWR (`remoteStationsService.ts` + Dexie v4)، طبقة المزامنة المشفّرة (`SyncProvider` + WebCrypto `PBKDF2-SHA256`/`AES-256-GCM`)، و`PlatformAdapter`. | مدمج وآمن؛ معطّل افتراضيًا (`VITE_API_ENABLED=false`) ولا يرسل أي طلبات خارجية |
| **يتطلب تشغيلًا أو أجهزة خارجية** | نشر خادم `https://api.qurankareem.live` ومفاتيح VAPID الحقيقية، نشر لوحة الإدارة المعزولة، تجربة الأجهزة الفعلية (Galaxy S25+، iPhone Safari PWA، Telegram الحي، شبكة الإمارات)، وبناء iOS عبر Capacitor على macOS/Xcode. | موثّق في `SERVER-HANDOFF.md` و`TELEGRAM-AND-ADMIN.md` و`infra/` |

---

## 2. نتائج البوابات الآلية والفحص الأمني

- **Vitest (وحدة + عقد API):** `19/19` ملفًا، **`79/79` اختبارًا ناجحًا** (بما فيها خادم محاكاة HTTP loopback حقيقي يختبر `healthy`, `ETag/304`, `error503`, `rate-limit-429`, `corrupt-json`, `unknown-schema`, و`slow timeout`).
- **Playwright + Axe-core WCAG 2.2 AA:** **`33/33` اختبارًا ناجحًا** عبر **Chromium (`11/11`) وFirefox (`11/11`) وWebKit (`11/11`)** بصفر مخالفات وصول وصفر تمرير أفقي من `320px` إلى `1920px` + الأفقي + مكافئ تكبير `200%`.
  - تم اكتشاف وإصلاح مخالفة حقيقية أثناء الاختبار: عدم تطابق `aria-label` لزر `خروج` في وضع السيارة (`label-content-name-mismatch`).
  - تم اكتشاف وإصلاح مرجع نصي لمحرّف اختبار (`x-mock-scenario`) داخل حزمة `src/lib/api.ts` بعد فحص `dist/`؛ فأصبحت الحزمة النهائية **خالية تمامًا** من المحاكي والمفاتيح السرية.
- **فحص البث المباشر (`validate-stations.mjs --live`):** `126/130` رابطًا فريدًا سليمًا، **`38/38` محطة أساسية تعمل**، `0` أخطاء هوية، وتم تحويل أساسي إذاعة الشارقة (`shj`) إلى رابط HLS الموثّق `live.kwikmotion.com`. تم رصد 4 روابط احتياطية/قديمة معطّلة موثّقة في [STATION-HEALTH-V9.md](./STATION-HEALTH-V9.md).
- **أداء الحزمة (`check:perf`):**
  - `entryJsGzipKB`: `46.07 KiB` (سقف `65 KiB`)
  - `vendorJsGzipKB`: `67.96 KiB`
  - `initialAppPlusVendorKB`: `114.03 KiB` (سقف `150 KiB`)
  - `cssGzipKB`: `10.89 KiB` (سقف `20 KiB`)
  - `precache`: `92` عنصرًا (`1912.12 KiB`)
- **فحص الاعتماديات (`npm audit`):**
  - `--omit=dev --audit-level=moderate`: **`0` ثغرات**.
  - `--audit-level=high`: **`0` ثغرات عالية/حرجة**. توجد `3` إشعارات متوسطة **في اعتماديات وقت البناء فقط** (`workbox-build → glob/minimatch`) وتُركت دون `--force` لتفادي كسر `vite-plugin-pwa`.
- **فحص الخصوصية في البناء الافتراضي:** تم التحقق آليًا من **صفر طلبات** إلى `api.qurankareem.live` أو `ipapi.co` / `ipinfo.io` / `ipwho.is` / `nominatim.openstreetmap.org` / `telegram-web-app.js` خارج بيئة تيليجرام.

---

## 3. قيود وملاحظات شفافة

1. **اختلاف إصدار Node:** التطوير والاختبار جريا على Node `v26.14.0` بينما تستهدف مسارات GitHub Actions الإصدار Node `22`. كُتبت جميع السكربتات بواجهات قياسية متوافقة مع Node `22`.
2. **محاكاة Service Worker في Firefox وWebKit:** يتجاوز Firefox وWebKit اعتراض `context.route()` للطلبات الخارجة من Service Worker، لذا بُذر كاش `quran-mp3quran-api-v1` / `quran-offline-audio-v1` لاختبارهما، بينما اختُبر التنزيل الحي وRange `206` وإعادة التحميل دون اتصال كاملةً على Chromium.
3. **الروابط الاحتياطية الـ 4 المرصودة في التقرير الحي:**
   - `shj` (احتياطي سابق): `l3.itworkscdn.net` (`ENOTFOUND`).
   - `sau` (`bk2`): `n8.radiojar.com/0tpy1h0kxtzuv` (`UNABLE_TO_VERIFY_LEAF_SIGNATURE`).
   - `saad` (`bk`): `qurango.net/radio/saad_alghamdi` (`502`).
   - `ayyub` (`bk`): `qurango.net/radio/mohammed_ayyub` (`502`).
4. **الأجهزة الحقيقية غير المختبرة:** Galaxy S25+، iPhone Safari PWA، Telegram Mini App الحي، شبكة الإمارات لإذاعة أبوظبي، وخادم Web Push فعلي.
5. **أصول `v9-mushaf-dark.png`:** التُقطت لقطة المصحف بعد تشغيل المتصفح الافتراضي بالوضع الفاتح — التصميم والخط العثماني موثّقان وصحيحان بالكامل، مع توفر لقطات `v9-mobile-dark.png`, `v9-khatma-mobile.png`, و`v9-carmode-mobile.png` بالوضع الداكن.

---

## 4. الحُكم الهندسي النهائي

البناء **`quran-kareem-v9.0.0`** جاهز للنشر الثابت الآمن على GitHub Pages (`qurankareem.live`) بوضع `VITE_API_ENABLED=false`، وجاهز للربط التدريجي بالخادم المستقبلي عبر [SERVER-HANDOFF.md](./SERVER-HANDOFF.md) دون أي عوائق إطلاق (Release Blockers) داخل نطاق الواجهة الأمامية.
