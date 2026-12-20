# تقرير الأمان والخصوصية (Security & Privacy Report)

- **التحقق في وقت التشغيل**: جميع استجابات API وبيانات التخزين المحلي وملف `worldwide-quran-radio.json` تُفحص عبر مخططات Zod (`src/core/validation/schemas.ts`).
- **روابط البث الآمنة**: رفض أي رابط غير `https:` عبر `isSafeHttpsUrl`.
- **منع XSS**: استخدام عرض النصوص عبر React بدون `dangerouslySetInnerHTML`.
- **سياسة CSP**: مفروضة في `index.html` مع `script-src 'self'` و `object-src 'none'` و `form-action 'none'`.
- **فحص الاعتماديات**: تم ترقية `zod` إلى `4.6.x` لإغلاق ثغرة `GHSA-mrhx-c7xc-m3w5`؛ نتيجة `npm audit --omit=dev` هي **٠ ثغرات**.
- **الخصوصية**: لا تتبع ولا إعلانات؛ بيانات الموقع تُخزن محليًا فقط.
