# توثيق واجهة برمجة التطبيقات — QuranKareem.live V9

الواجهة الأمامية في V9.0.0 جاهزة للربط مع خادم Node.js المستقبلي عند النطاق `https://api.qurankareem.live` وفق العقد الكامل في [openapi.yaml](./openapi.yaml).

> **حالة النشر الحالية:** الخادم غير منشور في هذه المرحلة. يعمل البناء الثابت على GitHub Pages مع `VITE_API_ENABLED=false` فلا تُرسل **أي طلبات** إلى `api.qurankareem.live`.

## نقاط النهاية (Endpoints)

| الطريقة | المسار | الغرض | التخزين المؤقت / الإعادة |
|---|---|---|---|
| `GET` | `/api/health` | فحص جاهزية الخادم وإصداره والوقت العالمي UTC | بدون إعادة بعد فشل circuit breaker |
| `GET` | `/api/stations` | جلب قائمة المحطات الموثّقة وحالة فحصها | يدعم `ETag` / `If-None-Match` و`304` + Dexie SWR |
| `GET` | `/api/push/vapid-public-key` | المفتاح العام VAPID بصيغة Base64URL | GET مع مهلة وCircuit Breaker |
| `POST` | `/api/push/subscribe` | حفظ أو تحديث اشتراك Web Push | يتطلب `Idempotency-Key` |
| `POST` | `/api/push/unsubscribe` | إلغاء اشتراك Web Push (`204`) | idempotent؛ يُعاد محليًا عند الفشل عبر طابور |
| `POST` | `/api/presence` | نبضة حضور مجهولة كل 30 ثانية أثناء رؤية التبويب فقط | بدون إعادة تلقائية؛ يحترم `DNT`/`GPC` |
| `POST` | `/api/events/install` | حدث تثبيت PWA مرة واحدة (بموافقة صريحة) | `Idempotency-Key` |
| `POST` | `/api/events/play` | أول تشغيل فعلي بصوت يتقدم (`radio`/`recitation` + `contentId`) | بدون بيانات موقع أو هوية |

## صيغة الخطأ الموحدة

```json
{
  "error": {
    "code": "RATE_LIMITED",
    "message": "تم تجاوز حد الطلبات المؤقت.",
    "retryable": true,
    "requestId": "req_01j..."
  }
}
```

## أمان العميل (`src/lib/api.ts`)

- يقبل HTTPS فقط (أو `http://127.0.0.1` / `localhost` في التطوير والاختبار فقط).
- لا يرسل `credentials: 'include'` ولا أي ملفات تعريف ارتباط أو بصمة متصفح.
- مهلة صارمة عبر `AbortController`، بحد أقصى محاولتين لإعادة `GET` مع jitter واحترام `429` / `Retry-After`.
- لا يعيد طلبات `POST` تلقائيًا إلا عند وجود `Idempotency-Key` وتوجيه صريح.
- يفصل أصل API عن أي مدخل من المستخدم (منع SSRF/open redirect).
- لا يسجل أي مفاتيح أو روابط اشتراك Push أو بيانات موقع في `console`.

## الاختبار المحلي المعزول

يمكن تشغيل المحاكي المحلي (لا يُضمَّن في `dist/` ولا في الإنتاج):

```bash
node tools/local-api-mock/server.mjs
```

يدعم المحاكي سيناريوهات الفحص عبر الترويسة `x-mock-scenario`:
`healthy` · `slow` · `error503` · `corrupt-json` · `unknown-schema` · `cors-denied` · `rate-limit-429`.
