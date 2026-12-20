# دليل الترقية والتراجع (Upgrade & Rollback) — V8.0.0 ↔ V9.0.0

## 1. الترقية من V8.0.0 إلى V9.0.0

### توافق بيانات المستخدم المحلية
- **تفضيلات `localStorage`:** تحفظ المفاتيح القديمة (`qr_favs`, `qr_theme`, `qr_madhab`, `qr_tb`, `qr_tgt`, `qr_azprog`, `qr_mushaf_pos_v1`, `qr_mushaf_bookmarks_v1`, إلخ).
- **النسخ الاحتياطية JSON:** يقبل `Settings → استيراد البيانات` ملفات V8 تلقائيًا ويرحّلها إلى مخطط V9 مع معاينة «دمج» أو «استبدال» وتنفيذ ذرّي مع rollback عند فشل الكتابة.
- **العلامات المرجعية للمصحف:** تُرحَّل تلقائيًا وبشكل متكرر آمن (`idempotent`) باستخدام `public/data/mushaf-pages-index.json` لتصحيح أي `pageNumber` لا يطابق `verseKey`.
- **IndexedDB (`QuranKareemV7DB`):** ترقية Dexie آمنة من `v3` إلى `v4` بإضافة جدول `remoteStations` فقط دون حذف أو تعديل الجداول السابقة (`downloads`, `streamHealth`, `apiCache`, `mushafChapters`, `mushafPages`).
- **Cache Storage:** يحتفظ Service Worker دائمًا بكاش التلاوات المحفوظة **`quran-offline-audio-v1`** دون مساس عند التحديث، ويدعم Range Requests (`206`).

### خطوات التفعيل التدريجي للخادم المستقبلي (عند جاهزيته)
1. انشر خادم Node.js عند `https://api.qurankareem.live` وتحقق من `GET /api/health`.
2. أعد بناء الواجهة مع `VITE_API_ENABLED=true` وفعّل كل علم ميزة على حدة:
   - `VITE_ENABLE_REMOTE_STATIONS=true`
   - `VITE_ENABLE_PUSH=true`
   - `VITE_ENABLE_TELEMETRY=true`
   - `VITE_ENABLE_SYNC=true`

## 2. خطة التراجع السريع (Rollback)

### سيناريو أ: مشكلة في ميزة خادمية بعد تفعيل API
- أعد العلم المتأثر (أو `VITE_API_ENABLED`) إلى `false` وأعد البناء والنشر.
- ستستمر جميع ميزات V8 وV9 المحلية (المصحف، المواقيت، الأذكار، الختمة، التنزيلات، الإحصاءات المحلية، وضع السيارة) فورًا دون أي فقد بيانات.

### سيناريو ب: التراجع الكامل من V9.0.0 إلى V8.0.0
1. انشر أرشيف `quran-kareem-v8.0.0-production.zip` الأصلي (لم يُعدَّل أو يُستبدل).
2. عند تحميل V8 على متصفح زار V9 سابقًا:
   - **ملاحظة:** قد يظهر تحذير ترقية IndexedDB من `v4` إلى `v3` إذا فتح المستخدم نسخة V8 الأقدم — لا يُحذف `quran-offline-audio-v1`.
   - يُنصح بإصدار نسخة hotfix `v9.0.1` بدلاً من الرجوع الخام إلى `v8.0.0` إلا في الطوارئ القصوى، والاحتفاظ بتصدير JSON من `الإعدادات → تصدير البيانات`.
3. امسح إصدار Service Worker الجديد بإصدار تحديث جديد (تجنّب إلغاء التسجيل اليدوي الذي قد يعيق عمل المستخدمين دون اتصال).
