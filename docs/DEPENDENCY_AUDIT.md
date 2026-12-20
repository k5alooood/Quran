# تقرير فحص الحزم والأمان — QuranKareem.live V8.0

- **تاريخ الفحص:** 2026-12-20
- **أمر الفحص:** `npm audit` و `npm audit --omit=dev`

## مقارنة قبل وبعد

| المؤشر | قبل (v7.1.1) | بعد (v8.0.0) |
| :--- | :--- | :--- |
| ثغرات التشغيل الإنتاجي (`--omit=dev`) | **0** | **0** |
| Critical (`devDependencies`) | **2** (`tinypool`, `vitest`) | **0** |
| High (`devDependencies`) | **0** | **0** |
| Moderate (`devDependencies`) | **4** (`@vitest/mocker`, `glob`, `minimatch`, `workbox-build`) | **3** (`glob`, `minimatch`, `workbox-build`) |
| إجمالي الثغرات | **6** | **3** (وقت البناء فقط) |

## الإجراءات المنفذة
- ترقية `vitest` من `^3.1.1` (`3.2.7`) إلى `4.1.12` (إصدار مستقر متوافق مع `vite@^6` و `Node 22+`)؛ أدّى ذلك إلى إزالة `tinypool <=2.1.1` و `@vitest/mocker <=4.1.11` ومعالجة الثغرتين Critical وثغرتي Moderate.
- إعادة تشغيل `npm test`: اجتياز **8/8 ملفات — 27/27 اختباراً** بدون أخطاء.

## الثغرات المتبقية (Moderate — وقت البناء فقط)
توجد 3 إشعارات Moderate غير مؤثرة على بيئة التشغيل النهائية للمستخدم:
- `workbox-build@7.4.1` -> `glob@11.1.0` -> `minimatch@10.2.6`
  - **التأثير الفعلي:** تستخدم فقط أثناء `vite build` داخل بيئة التطوير/CI لفحص ملفات `./dist` المحلية ولا يتم شحنها أبداً إلى المتصفح (`npm audit --omit=dev` = **0**).
  - **قرار عدم الاستخدام الأعمى لـ `overrides` / `audit fix --force`:** `workbox-build@7.4.1` هو أحدث إصدار متاح، وإجبار ترقية `glob` إلى `v14` قد يسبب تعارض API وقت البناء؛ لذا تم إبقاء الإصدار المتوافق وتوثيق الحالة للمتابعة عند صدور إصدار Workbox أحدث.

## الضوابط الأمنية الدفاعية المطبقة
- **Content Security Policy (CSP)** في `index.html`: `default-src 'self'`, `script-src 'self' https://telegram.org`, `object-src 'none'`, `base-uri 'self'`, `form-action 'none'`, `media-src 'self' https: blob:`.
- **فرض HTTPS**: `isSafeHttpsUrl()` لكل روابط الإذاعات والتلاوات.
- **التحقق من البيانات**: `localParsers.ts` للبيانات المحلية و `Zod` للبيانات الخارجية (API و JSON).
- **أمان الروابط الخارجية**: `rel="noopener noreferrer"` على كل الروابط الخارجية.
- **الخصوصية**: تخزين محلي بالكامل بدون إعلانات أو تتبّع أو إرسال سجل الاستماع لأطراف خارجية.
