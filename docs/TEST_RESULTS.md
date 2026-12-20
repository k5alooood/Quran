# نتائج الاختبارات والتحقق — QuranKareem.live V8.0

- **تاريخ التنفيذ:** 2026-12-20
- **البيئة:** Windows PowerShell 5.1 · فرع `upgrade/quran-v8-production` · **متصفح Chromium (Playwright)**

| الفحص | الأمر | النتيجة الفعلية |
| :--- | :--- | :--- |
| تنسيق الكود | `npm run format:check` | **PASS** (Prettier) |
| فحص الأنواع الصارم | `npm run typecheck` | **PASS** (`0` أخطاء — `tsc --noEmit`) |
| الفحص الساكن | `npm run lint` | **PASS** (`0` أخطاء — ESLint) |
| اختبارات الوحدات | `npm test` | **PASS** (`9/9` ملفات · `31/31` اختبارًا — Vitest `4.1.12` في `2.73s`) |
| هوية الإذاعات | `npm run validate:stations` | **PASS** (`38` أساسية · `59` عالمية · `0` أخطاء هوية) |
| البناء الإنتاجي + SEO | `npm run build` | **PASS** (`1826` وحدة · `precache: 82` ملف `1744.63 KiB` · `29` مسار SEO + `404.html` + `sitemap.xml` بـ `30` رابطًا) |
| التحقق من SEO | `npm run validate:seo` | **PASS** (`CNAME`, `robots.txt`, `404.html`, `canonical`, `sitemap.xml`) |
| ميزانية الأداء | `npm run check:perf` | **PASS** (`entry+vendor = 103.41 KiB` gzip · `CSS = 10.45 KiB` gzip) |
| اختبارات المتصفح والوصولية | `npm run test:e2e` | **PASS** (`9/9` في `13.0s` — يشمل التشغيل أوفلاين عبر SW، القبلة، خط `KFGQPC Uthmanic Script HAFS`، صفحات المصحف الـ ٦٠٤، الانتقال التلقائي، تدرج الخط عبر الفولد/موبايل/تابلت/ديسك توب، مؤقت النوم، قوائم التشغيل، الأذكار الموسّعة، `/privacy/`، `/radio/egypt/`، و`0` تمرير أفقي عبر 11 عرضًا و`0` مخالفات Axe-core) |
| تدقيق الاعتماديات (الإنتاج) | `npm audit --omit=dev` | **PASS** (`0 vulnerabilities`) |
| تدقيق الاعتماديات (شامل التطوير) | `npm audit` | **`0` Critical · `0` High · `3` Moderate** (وقت البناء فقط: `workbox-build` -> `glob` -> `minimatch`) |

## قيود الاختبار (بكل شفافية)
- **تم اختبارها فعليًا:** Playwright Chromium (سطح مكتب + محاكاة جوال + 11 عرضًا).
- **غير مختبرة في هذه البيئة:** `Firefox`, `WebKit / Safari`, وأجهزة iPhone/Android المادية الحقيقية.
- **الفحص الحي للإذاعات الخارجية:** لم يُشغّل `--live` ضد جميع البثوث الخارجية داخل بيئة البناء المعزولة؛ التغطية الآلية كانت فحصًا ثابتًا للهوية والبنية والتكرار.
- **Lighthouse CLI:** غير مشغّل في هذه الجولة؛ لم تُدرج درجات تقديرية.
