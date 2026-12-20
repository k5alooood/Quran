# دليل التراجع الآمن — QuranKareem.live V8.0

## نقطة التراجع المرجعية قبل الترقية
- **الفرع الإنتاجي الحالي:** `main`
- **Commit المرجعي (v7.1.1):** `b64db56`
- **فرع الترقية المعزول:** `upgrade/quran-v8-production`

## التراجع المحلي (قبل النشر)
إذا لم ترغب في اعتماد `upgrade/quran-v8-production`:
```bash
git checkout main
```
لن تتأثر `main` ولا بيانات المستخدمين ولا ملفات المشروع غير الملتزمة.

## التراجع بعد النشر (إن تم النشر مستقبلًا)
1. التراجع بـ Git Revert آمن (بدون Force Push):
   ```bash
   git revert -m 1 <merge-commit-hash>
   git push origin main
   ```
2. أو إعادة نشر Release / Tag سابق (`v7.1.1` / `b64db56`) عبر GitHub Actions.
3. **حماية بيانات المستخدمين:** الترقية من V7 إلى V8 تحافظ على جميع مفاتيح التخزين السابقة (`qr_*`) وتضيف `Dexie v2` بشكل تراكمي غير هدّام، كما لا يحذف Service Worker ذاكرة `quran-offline-audio-v1` أبدًا.
