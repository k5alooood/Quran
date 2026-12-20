# سجل التقدم — QuranKareem.live (8.0.0 → 9.0.0)

## خط الأساس V8.0.0 (2026-12-20)

- **المسار المستقل:** `quran-kareem-v9/` (مستخرج من `quran-kareem-v8.0.0-source.zip` مع إبقاء الأرشيفات الأصلية دون تعديل؛ مرجع الإنتاج المستخرج في `reference-v8-prod/` للقراءة فقط).
- **الفرع المحلي:** `feature/quran-v9` (فرع الأساس `main`، commit: `7941f9a`).
- **الأدوات المحلية:** Node `v26.14.0` (ملاحظة: CI يستهدف Node `22`)، npm `11.21.3`، git `2.56.0.windows.4`، Python `3.12.10`.
- **متصفحات Playwright المتوفرة محليًا:** Chromium (`1255`/`1259`)، Firefox (`1586`)، WebKit (`2405`).
- **النتائج الأساسية:**
  - `npm ci`: ناجح (`560` حزمة في `23s`).
  - `npm run lint`: ناجح (`0` أخطاء).
  - `npm run format:check`: **فاشل** (`75` ملفًا بسبب اختلاف نهايات الأسطر CRLF/LF عند الاستخراج على Windows — سيتم ضبط `.gitattributes` و`LF` دون كسر المنطق).
  - `npm run typecheck`: يعمل بدون `-b` على `tsconfig.json` الفارغ (مشكلة معروفة تُصلح في Q01)؛ أما `npx tsc -b --pretty false` فنجح (`0` أخطاء).
  - `npm run test`: ناجح (`9/9` ملفات، `31/31` اختبارًا، `2.89s`).
  - `npm run validate:stations`: ناجح (`38` أساسية، `59` دولية، `0` أخطاء هوية، `liveChecks: []`).
  - `npm run build`: ناجح (`5.61s`، `precache: 82 entries / 1744.13 KiB`، `29` صفحة SEO + `404.html` + `sitemap.xml` بـ `30` رابطًا).
  - `npm run validate:seo`: ناجح.
  - `npm run check:perf`: ناجح (`entryJsGzipKB: 35.45`, `vendorJsGzipKB: 67.96`, `initialAppPlusVendorKB: 103.41`, `cssGzipKB: 10.39`).
  - `npm run test:e2e`: ناجح في Chromium (`9/9`، `14.3s`). (ملاحظة بيئة: يتطلب تشغيل Playwright خارج العزل للسماح لـ Chromium بالاتصال بـ `127.0.0.1:4173` لأن بروكسي العزل يعترض loopback.)
  - `npm audit --omit=dev --audit-level=moderate`: ناجح (`0` ثغرات).
  - `npm audit --audit-level=high`: ناجح (`0` ثغرات عالية/حرجة؛ `3` متوسطة في اعتماديات التطوير `workbox-build -> glob/minimatch`، موثّقة بدون `--force`).

## حالات المهام

الرموز: `[ ]` لم تبدأ · `[~]` قيد التنفيذ · `[x]` منفذة ومختبرة محليًا · `[R]` جاهزة للربط مع خادم مستقبلي · `[B]` محجوبة بمانع خارجي موثّق

### المرحلة 1: إصدار 8.0.1 — صحة المحتوى والثبات

| الرمز | المهمة الفرعية | الحالة | الملفات الأساسية | اختبار القبول | الدليل | Commit | المانع / الخطوة التالية |
|---|---|---|---|---|---|---|---|
| A01 | فهرس محلي موثّق `verse_key -> page` (604 صفحات / 6236 آية حفص) | [x] | `public/data/mushaf-pages-index.json`, `src/services/mushafIndex.ts` | يغطي 6236 مفتاحًا و604 صفحات وحدود السور وتعدد السور بالصفحة | 10/10 في `mushafIndexAndIntegrity.test.ts` (`10.2 KiB`) | `5d49dc8` | — |
| A01 | توحيد الانتقال للآية وأسبقية الهدف وإصلاح `/?surah=2&ayah=255#mushaf` وترحيل العلامات | [x] | `src/features/mushaf/MushafView.tsx`, `src/stores/slices/librarySlice.ts`, `src/stores/useAppStore.ts` | 1:1، 2:255 (ص42)، 2:286، 18:10، 114:6، رفض 1:8، رابطان متتاليان | اختبار الوحدة + تحقق E2E في Q01 | `5d49dc8` | — |
| A02 | مخططات Zod صارمة وجمع pagination وحماية الكاش (Workbox/Dexie) والحفظ المؤكد | [x] | `src/services/mushafService.ts`, `src/core/validation/schemas.ts`, `src/sw.ts` | سورة البقرة كاملة، عزل رد تالف، QuotaExceeded، قراءة باردة | `mushafIndexAndIntegrity.test.ts` | `5d49dc8` | — |
| A02 | التحقق من تطابق القارئ والرواية والتوقيت بالمللي ثانية وعدم التداخل | [x] | `src/services/mushafService.ts`, `src/core/audio/audioEngine.ts` | حدود صفحات/سور، تكرار، تغيير القارئ، غياب التوقيت | `mushafIndexAndIntegrity.test.ts` | `5d49dc8` | — |
| A03 | حساب المواقيت بـ IANA timezone واليوم/الغد دون ظهر الجهاز + معاينة `/prayer-times/<city>/` | [x] | `src/services/prayerService.ts`, `src/features/home/HomeView.tsx`, `src/features/prayer-times/PrayerTimesView.tsx` | دبي 00:30 يوم 20 ديسمبر / القاهرة 19، DST، بعد العشاء، الجمعة، الشروق | `prayerAlertAndTimezone.test.ts` (4/4) | `518e7ab` | الفروق عن التقاويم الورقية موثّقة |
| A03 | خدمة متابعة الصلاة على مستوى التطبيق مع منع التكرار وتجربة الصوت | [x] | `src/services/prayerAlertService.ts`, `src/App.tsx` | عبور الموعد، سماح قصير، تبويبين، داخل الراديو، استئناف بعد ساعات | `prayerAlertAndTimezone.test.ts` | `518e7ab` | — |
| A04 | فصل إذن GPS عن Nominatim واختيار يدوي دون طلبات خارجية ومطابقة سياسة الخصوصية | [x] | `src/services/locationService.ts`, `src/features/info/InfoPageView.tsx` | وضع يدوي = 0 طلبات خارجية، سحب الموافقة، تقليل الدقة | `privacyAndBackup.test.ts` (6/6) | `219d915` | — |
| A04 | فصل «إعادة ضبط التفضيلات» عن «حذف جميع بياناتي» وتنظيف كامل آمن | [x] | `src/stores/useAppStore.ts`, `src/features/settings/SettingsView.tsx` | يوقف الصوت، يمسح المفاتيح وDexie والكاش المملوك دون مسح غيره | `tsc -b`, `eslint`, `vitest` 51/51 | `219d915` | — |
| A04 | مخطط Zod متكامل للنسخ الاحتياطي + ترحيل + معاينة دمج/استبدال + رجوع عند الفشل | [x] | `src/utils/userDataBackup.ts`, `src/features/settings/SettingsView.tsx` | round-trip، نسخة V8، ملف مبتور/مكرر، فشل كتابة | `privacyAndBackup.test.ts` + `v8Features.test.ts` | `219d915` | — |
| A04 | تحميل Telegram SDK عند الحاجة فقط مع fallback وحماية من السباق | [x] | `index.html`, `src/pwa/telegramMiniApp.ts`, `src/App.tsx` | خارج Telegram لا يُحمّل السكربت؛ داخله يعمل BackButton بأمان | `privacyAndBackup.test.ts` | `219d915` | — |
| A05 | تدقيق المحطات الأساسية والبديلة والدولية وتقرير حي منفصل + تحسين المدقّق | [x] | `scripts/validate-stations.mjs`, `src/data/stations.ts`, `docs/v9/STATION-HEALTH-V9.md` | 126/130 رابطًا حيًا سليمًا، 38/38 أساسية تعمل، 0 أخطاء هوية | `station-health-report.json` + `STATION-HEALTH-V9.md` | `a5c463a` | 4 روابط احتياطية/قديمة مرصودة وموثّقة |
| A05 | تحسين مرونة `audioEngine` و`failoverEngine` وحالة الشبكة وعدم استئناف بعد إيقاف يدوي | [x] | `src/core/audio/audioEngine.ts`, `src/core/streaming/failoverEngine.ts` | تدمير HLS عند التبديل/الإخفاق/offline، اختبار 51/51 | `audioEngine.test.ts`, `failoverEngine.test.ts` | `a5c463a` | اختبار Bluetooth/أجهزة حقيقية خارج البيئة |

### المرحلة 2: إصدار 8.1 — التنقل والتجربة والأداء

| الرمز | المهمة الفرعية | الحالة | الملفات الأساسية | اختبار القبول | الدليل | Commit | المانع / الخطوة التالية |
|---|---|---|---|---|---|---|---|
| B01 | سجل مسارات موحّد (`parseRoute`/`buildUrl`/`navigate`) وتوافق كل الروابط القديمة والقياسية | [x] | `src/routing/routeRegistry.ts`, `src/utils/deepLink.ts`, `src/utils/shareHelper.ts`, `src/components/layout/AppShell.tsx` | `/mushaf/?s=2&ayah=255`, `/?s=eg`, `/?s=ad`, `/recitations/`, `/qibla/`, `/tasbih/`, popstate | `routeRegistry.test.ts` (3/3) + E2E في Q01 | `f9cb871` | — |
| B01 | ربط معرّفات القرّاء الثابتة (`al-hussary`, `abdul-basit`, `al-minshawi`) خارج أول 60 | [x] | `src/utils/reciterSlugs.ts`, `src/features/recitations/RecitationsView.tsx` | اختيار القارئ الفعلي من القائمة الكاملة وحالة تعذر التحميل | `routeRegistry.test.ts` + `tsc -b` | `f9cb871` | — |
| B01 | توليد HTML ثابت لكل مسار + `404.html` بأصول مطلقة + `noindex` + SEO و`sitemap` ومحتوى HTML عربي | [x] | `scripts/generate-seo-pages.mjs`, `scripts/validate-seo.mjs`, `vite.config.ts` | 44 مسارًا ثابتًا (37 مفهرسًا + 7 noindex) + `404.html` + `validate:seo` | `build` + `validate:seo` ناجحان | `f9cb871` | — |
| B02 | لقطات مقارنة قبل/بعد وتحسين شاشة 360px والهيدر والمشغل والهوية والوصول وAMOLED | [x] | `src/components/layout/AppShell.tsx`, `src/features/home/HomeView.tsx`, `src/components/player/NowPlayingCard.tsx`, `src/styles/tokens.css` | 320–1920px، بدون قصّ، 44×44، AMOLED/Data Saver | `check:perf` + مصفوفة القبول الكاملة في Q02 | `f9cb871` | استكمال اللقطات والقياسات في Q02 |
| B03 | تفكيك `MushafView.tsx` إلى وحدات ومكوّنات نظيفة والحفاظ على مشغل واحد | [x] | `src/features/mushaf/*` | تفكيك إلى 5 ملفات نظيفة مع احترام `dataSaverEnabled` | `vitest` 58/58 + `build` ناجح | `f9cb871` | — |
| B03 | تطوير آلية تحديث PWA (`controllerchange` guard، حفظ الموضع، فحص بالعودة، تبويبين) وميزانية الأداء | [x] | `src/pwa/PwaPrompts.tsx`, `src/sw.ts`, `scripts/check-perf-budget.mjs` | حفظ الموضع، حارس إعادة تحميل واحد، ميزانية 42.79/110.75/10.53 KiB | `check:perf` ناجح + اختبار SW في Q01 | `f9cb871` | — |

### المرحلة 3: إصدار 8.2 — المزايا اليومية

| الرمز | المهمة الفرعية | الحالة | الملفات الأساسية | اختبار القبول | الدليل | Commit | المانع / الخطوة التالية |
|---|---|---|---|---|---|---|---|
| C01 | الختمة والورد `/khatma/` (7/15/30/60 يومًا أو تاريخ مخصص، حدود تراكمية، تعويض، استئناف) | [x] | `src/features/khatma/*`, `src/services/khatmaService.ts`, `src/App.tsx`, `src/components/layout/AppShell.tsx` | 30 يومًا = 4×21 + 26×20، عبور شهر/سنة/DST، حماية الإتمام خارج الترتيب | `khatmaService.test.ts` (4/4) + `build` | `a6bdf78` | — |
| C02 | تنزيل نص المصحف (صفحة/سورة/جزء/كامل) بطابور محدود واسترداد + وضع توفير البيانات | [x] | `src/services/mushafDownloadService.ts`, `src/features/downloads/DownloadsView.tsx` | عدم تكرار الصفحات، `Retry-After`، كشف امتلاء المساحة، إعادة الفتح = paused | `mushafDownloadService.test.ts` (4/4) | `a6bdf78` | — |
| C03 | بحث قرآني موسّع (مفتاح/نص/سورة/جزء) بفهرس مؤجل وتطبيع للمطابقة فقط | [x] | `src/services/quranSearchService.ts`, `src/features/search/QuickSearchModal.tsx` | تطبيع الألف الخنجرية/التشكيل للمطابقة مع نص عثماني أصلي + تغطية `X/604` | `c03QuranTools.test.ts` (4/4) | `a6bdf78` | — |
| C03 | موصّل التفسير الميسر والسعدي بمصادر موثقة مع علم ميزة وفصل دلالي | [x] | `src/services/tafsirService.ts`, `src/features/mushaf/MushafTafsirPanel.tsx` | المعرّفان 16 و91 موثّقان، تنقية HTML نصيًا دون innerHTML، رفض معرّف خاطئ | `c03QuranTools.test.ts` | `a6bdf78` | اختبار اتصال حي عند توفر شبكة |
| C03 | مولّد بطاقة مشاركة آية PNG محليًا (مع تقسيم الآيات الطويلة مثل 2:282) | [x] | `src/utils/ayahCardGenerator.ts`, `src/features/mushaf/MushafCardModal.tsx` | تقسيم على حدود الكلمات دون إسقاط كلمة، إلغاء مشاركة، بديل تنزيل/نسخ | `c03QuranTools.test.ts` | `a6bdf78` | — |
| C04 | التقويم الهجري/الميلادي والمناسبات الموثقة + إحصاءات محلية + وضع السيارة | [x] | `src/features/calendar/*`, `src/services/localStatsService.ts`, `src/features/stats/*`, `src/features/car-mode/*` | DST/منطقة زمنية، حارس تبويبين، عدم احتساب التوقف، أزرار >=64px بدون GPS | `c04LocalStatsAndCalendar.test.ts` (3/3) + `check:perf` | `a6bdf78` | — |

### المرحلة 4: إصدار 9.0 — طبقة الخدمات الجاهزة للسيرفر

| الرمز | المهمة الفرعية | الحالة | الملفات الأساسية | اختبار القبول | الدليل | Commit | المانع / الخطوة التالية |
|---|---|---|---|---|---|---|---|
| D01 | عميل API موحد `src/lib/api.ts` + `.env.example` + أعلام ميزات + CSP + توثيق CORS | [x] | `src/lib/api.ts`, `src/lib/env.ts`, `src/lib/apiSchemas.ts`, `.env.example`, `index.html` | HTTPS only، AbortController، retries/429/cooldown، zero calls when disabled | `d03ToD07.test.ts` + `apiContract.test.ts` | v9.0 | جاهز للربط عند نشر الخادم |
| D02 | عقد OpenAPI 3.1 + `API.md` + `SERVER-HANDOFF.md` + محاكي HTTP محلي معزول خارج `dist` | [x] | `docs/v9/openapi.yaml`, `docs/v9/API.md`, `docs/v9/SERVER-HANDOFF.md`, `tools/local-api-mock/server.mjs` | اختبارات عقد كاملة + ETag/304 + أخطاء + بطء + JSON تالف | `apiContract.test.ts` (4/4) | v9.0 | — |
| D03 | Web Push واجهة فقط + `push`/`notificationclick` في `src/sw.ts` | [R] | `src/services/pushService.ts`, `src/sw.ts`, `src/features/settings/SettingsView.tsx` | إذن مباشر، iOS standalone، تقريب إحداثيات، حالة صادقة «غير متاح حاليًا» | `d03ToD07.test.ts` + `apiContract.test.ts` | v9.0 | يتطلب خادم VAPID لإرسال فعلي |
| D04 | إحصاءات اختيارية تحترم الخصوصية (`presence`, `install`, `play`) | [R] | `src/services/telemetryService.ts`, `src/App.tsx`, `src/features/settings/SettingsView.tsx` | موافقة صريحة، DNT/GPC، 30s مرئي فقط، sendBeacon/keepalive | `d03ToD07.test.ts` | v9.0 | يتطلب خادم استقبال فعلي |
| D05 | دمج المحطات البعيدة SWR + Dexie atomically + ETag/304 + واجهة حالة | [R] | `src/services/remoteStationsService.ts`, `src/core/storage/db.ts`, `src/features/radio/RadioView.tsx` | Dexie v4، حفظ هوية المحلي، رفض HTTP، «لم تُفحص» ليست عطلًا | `d03ToD07.test.ts` + `apiContract.test.ts` | v9.0 | يتطلب خادم محطات فعلي |
| D06 | عزل تكامل Telegram + توثيق لوحة الإدارة ونقل الجدولة + نموذج Cloudflare Worker اختياري معطّل | [x] | `src/services/telegramConnector.ts`, `docs/v9/TELEGRAM-AND-ADMIN.md`, `infra/cloudflare-worker/` | صفر أسرار/FFmpeg/إدارة في `dist`، ملاحظة تحديث نص 41→97 | فحص الشيفرة + البناء | v9.0 | التشغيل الخارجي لاحق |
| D07 | واجهة `SyncProvider` (local-only افتراضي + تشفير طرفي WebCrypto قياسي + محول تجريبي خارج الإنتاج) + `PlatformAdapter` + دليل Capacitor | [R] | `src/core/sync/*`, `src/platform/*`, `infra/capacitor/` | جهازين افتراضيين، كشف عبث التشفير/مفتاح خاطئ، تعارض tombstone، عزل SW | `d03ToD07.test.ts` | v9.0 | المزامنة الفعلية/iOS تتطلب خادمًا/macOS |

### المرحلة 5: الجودة والتسليم

| الرمز | المهمة الفرعية | الحالة | الملفات الأساسية | اختبار القبول | الدليل | Commit | المانع / الخطوة التالية |
|---|---|---|---|---|---|---|---|
| Q01 | إصلاح `typecheck` (`tsc -b`) + تقسيم E2E + Chromium/Firefox/WebKit + Axe + خادم 404 ثابت | [x] | `package.json`, `playwright.config.ts`, `tests/e2e/*` | `79/79` Vitest/عقد + `33/33` Playwright (3 محركات) + 0 ثغرات إنتاج | `TEST-MATRIX.md` + سجل Playwright | Q01-Q03 | — |
| Q02 | مصفوفة الأحجام 320–1920 + 200% + الشبكات + ترقية V8→V9 + مقارنة الأداء قبل/بعد | [x] | `docs/v9/TEST-MATRIX.md`, `docs/v9/screenshots/*` | 0 تمرير أفقي، 0 Axe، لقطات قبل/بعد مفحوصة، `46.07/114.03/10.89 KiB` | `TEST-MATRIX.md` + `docs/v9/screenshots/after/` | Q01-Q03 | الأجهزة الفعلية موثّقة كغير مختبرة |
| Q03 | الوثائق النهائية + `CHANGELOG.md` + `QA-REPORT-AR.md` + `UPGRADE-ROLLBACK.md` + حزمتا ZIP + `SHA256SUMS` + تحقق فك الضغط وإعادة البناء | [x] | `releases/*`, `docs/v9/*`, `VERSION`, `package.json`, `package-lock.json` | مطابقة SHA-256، `/` بالـ ZIP، خلو تام من الأسرار والمحاكي، فك ضغط وإعادة بناء | `releases/SHA256SUMS` + تحقق Python | Q01-Q03 | لم يُدفع أو يُنشر عن بُعد |
