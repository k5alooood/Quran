# دليل ترحيل بيانات المستخدم (V6 → V7)

## المفاتيح المحفوظة والمهاجرة
تقرأ دالة `migrateLegacyV6Storage()` في `src/core/storage/migration.ts` جميع مفاتيح الإصدار السادس بشكل آمن ومتكرر (Idempotent) مع التحقق عبر Zod:
- `qr_favs` (المفضلة)
- `qr_theme`, `qr_theme_mode` (المظهر)
- `qr_vol`, `qr_muted` (الصوت)
- `qr_madhab`, `qr_bell` (إعدادات الصلاة)
- `qr_last` (آخر إذاعة)
- `qr_tb`, `qr_tgt` (السبحة)
- `qr_azprog`, `qr_azdate` (تقدم الأذكار اليومي)
- `qr_recite_state` (آخر تلاوة)
- `qr_location_v3`, `qr_qibla_cache_v1`, `qr_stream_health_v1`
- كاش التلاوات دون اتصال: `quran-offline-audio-v1` (مقروء مباشرة بدون فقدان).

## الأمان والتعامل مع التلف
- البيانات التالفة أو خارج النطاق تُرفض بصمت مع الرجوع للقيم الافتراضية النظيفة.
- لا يتم مسح مفاتيح المتصفح غير المتعلقة بالتطبيق.
