# مصفوفة الاختبارات النهائية — QuranKareem.live V9.0.0

## 1. الاختبارات الآلية وبوابات الجودة (Q01)

| البوابة | خط الأساس V8.0.0 | الهدف V9.0.0 | النتيجة الفعلية V9.0.0 |
|---|---|---|---|
| `npm ci` | ناجح (560 حزمة، 23s) | ناجح | ناجح (`560` حزمة) |
| `npm run format:check` | فاشل (75 ملف CRLF) | ناجح (LF) | ناجح (`0` أخطاء) |
| `npm run lint` | ناجح (0 أخطاء) | ناجح | ناجح (`0` أخطاء) |
| `npm run typecheck` | `tsc --noEmit` لم يفحص المشاريع | `tsc -b --pretty false` | ناجح (`0` أخطاء) |
| `npm run test` (Vitest) | 9/9 ملفات، 31/31 اختبارًا | تغطية A–D وعقد API | ناجح (`19/19` ملفًا، `79/79` اختبارًا) |
| `npm run validate:stations` | 38 أساسية، 59 دولية، 0 أخطاء هوية | + فحص حي `--live` | ناجح محليًا + حيًا (`126/130` رابطًا، `38/38` أساسية تعمل) |
| `npm run build` | 29 مسارًا / `103.41 KiB` | ضمن الميزانية بدون تراجع | ناجح (`92` عنصر precache / `44` مسارًا ثابتًا + `404.html`) |
| `npm run validate:seo` | 29 مسارًا + 404 + 30 رابطًا | 44 مسارًا + `noindex` | ناجح (`44` مسارًا، `37` مفهرسًا، `7` `noindex`) |
| `npm run check:perf` | `35.45 / 103.41 / 10.39 KiB` | `<= 65 / 150 / 20 KiB` | ناجح (`46.07 / 114.03 / 10.89 KiB`) |
| `npx playwright test` (Chromium) | 9/9 ناجحة (14.3s) | مقسّمة + Axe + 404 + SW | ناجح (`11/11` بما فيها Range 206 + offline reload) |
| `npx playwright test` (Firefox) | غير مختبر | مختبر أو موثّق | ناجح (`11/11`) — ملاحَظة: بذر كاش SW لأن FF يتجاوز `context.route` داخل SW |
| `npx playwright test` (WebKit) | غير مختبر | مختبر أو موثّق | ناجح (`11/11`) — ملاحَظة: بذر كاش SW لأن WebKit يتجاوز `context.route` داخل SW |
| `npm audit --omit=dev --audit-level=moderate` | `0` ثغرات | `0` ثغرات | ناجح (`0` ثغرات) |
| `npm audit --audit-level=high` | `0` عالية/حرجة | `0` عالية/حرجة | ناجح (`0` عالية/حرجة؛ `3` متوسطة في اعتماديات التطوير فقط `workbox-build → glob/minimatch`) |

## 2. مصفوفة المقاسات والتفاعل (Q02)

| المقاس | الوضع | overflow أفقي | Axe WCAG 2.2 AA | ملاحظات |
|---|---|---|---|---|
| `320px` | رأسي | لا يوجد (`false`) | — | شاشة غطاء Fold |
| `360px` | رأسي | لا يوجد (`false`) | — | عنوان الهيدر المدمج «القرآن مباشر» بدون قصّ |
| `390px` | رأسي / أفقي | لا يوجد (`false`) | `0` مخالفات (داكن/فاتح) | أزرار وضع السيارة >= 64px، لقطات قبل/بعد محفوظة |
| `412px` | رأسي | لا يوجد (`false`) | — | هاتف Android كبير |
| `430px` | رأسي | لا يوجد (`false`) | — | هاتف iPhone Pro Max |
| `768px` | رأسي | لا يوجد (`false`) | — | جهاز لوحي |
| `1024px` | أفقي | لا يوجد (`false`) | — | لوحي أفقي / حاسوب صغير |
| `1366px` | أفقي | لا يوجد (`false`) | — | حاسوب محمول |
| `1440px` | أفقي | لا يوجد (`false`) | — | سطح مكتب |
| `1920px` | أفقي | لا يوجد (`false`) | — | شاشة عريضة |
| تكبير `200%` (مكافئ `640px` CSS) | أفقي | لا يوجد (`false`) | — | بدون تمرير أفقي |
| أفقي جوال (`844×390`) | أفقي | لا يوجد (`false`) | — | بدون تمرير أفقي |

### مؤشرات الأداء المحلية المقاسة (Chromium، Loopback + SW)

- `lcpMs`: `64` ms (مقاس محليًا من `PerformanceObserver`؛ لا يمثل بيانات ميدان 3G/4G)
- `cls`: `0.0021`
- `entryJsGzipKB`: `46.07` KiB (سقف `65 KiB`)
- `vendorJsGzipKB`: `67.96` KiB
- `initialAppPlusVendorKB`: `114.03` KiB (سقف `150 KiB`)
- `cssGzipKB`: `10.89` KiB (سقف `20 KiB`)

## 3. حالات الشبكة والبيئة (Q02)

- [x] API غير معد (`VITE_API_ENABLED=false`) — تم التحقق آليًا في المتصفحات الثلاثة من **صفر طلبات** إلى `api.qurankareem.live` أو خدمات IP أو Telegram SDK خارج تيليجرام.
- [x] API معطل / `503` أثناء التشغيل — مغطّى بـ `tests/integration/apiContract.test.ts` مع فتح قاطع الدائرة.
- [x] تأخير / `timeout` (`AbortController`) — مغطّى باختبار العقد ضد `slow`.
- [x] `429` مع احترام `Retry-After` — مغطّى في `apiContract.test.ts` و`mushafDownloadService.test.ts`.
- [x] `JSON` تالف / مخطط غير معروف — مغطّى في `apiContract.test.ts`.
- [x] `ETag` / `304 Not Modified` — مغطّى في `apiContract.test.ts`.
- [x] فشل المصدر الأول للإذاعة والتحول للبديل — مغطّى في `failoverEngine.test.ts` و`audioEngine.test.ts`.
- [x] وضع الطيران (Offline + SW + HTTP 206 Range) — مختبر فعليًا في Chromium (`206`, `128 bytes`).
- [x] وضع توفير البيانات (`Save-Data`) — يُوقف الجلب الاستباقي للمصحف ويطلب تأكيدًا لتنزيل >10 صفحات.
- [x] فشل التخزين (`QuotaExceededError` / تعذر التحقق بعد الكتابة) — مغطّى في `mushafIndexAndIntegrity.test.ts` و`mushafDownloadService.test.ts` و`privacyAndBackup.test.ts` (rollback ذرّي).
- [x] ترقية V8 → V9 — مغطّى بـ `storageMigration.test.ts` و`privacyAndBackup.test.ts` (`V8` backup migration) مع الحفاظ على `quran-offline-audio-v1` و`Dexie v1→v4`.
- [ ] اختبار ميداني لـ Bluetooth / تبديل Wi-Fi↔4G / عودة بعد سكون لساعات (يتطلب أجهزة حقيقية).

## 4. الأجهزة والأنظمة الخارجية غير المختبرة في هذه البيئة

- **Samsung Galaxy S25+ (Chrome / Samsung Internet):** غير مختبر فعليًا (محاكاة فقط).
- **iPhone Safari مثبت كـ PWA:** غير مختبر فعليًا (WebKit سطح المكتب محاكاة فقط).
- **Telegram Mini App حي:** غير مختبر فعليًا (اختبار تحميل شرطي فقط).
- **Push فعلي عبر VAPID:** غير مختبر فعليًا (يتطلب خادم Node.js حقيقيًا).
- **اختبار إذاعة أبوظبي من داخل الإمارات:** يتطلب شبكة إماراتية حقيقية.
- **بناء iOS عبر Capacitor:** يتطلب جهاز macOS + Xcode.
