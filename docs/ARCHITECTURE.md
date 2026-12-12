# معمارية التطبيق — القرآن الكريم مباشر (الإصدار ٧٫٠٫٠)

## النظرة العامة
تطبيق ويب تقدمي (PWA) ثابت بالكامل (Static-First) يعمل على `https://qurankareem.live` عبر GitHub Pages بدون أي خادم خلفي.

## البنية الطبقية
- **`src/types/`**: نماذج النطاق الصارمة (Domain Models).
- **`src/data/`**: البيانات الدينية والثابتة المحفوظة نصًا (`PRIMARY_STATIONS`، `SURAH_NAMES`، `AZKAR_DATA`).
- **`src/core/`**:
  - `audio/audioEngine.ts`: آلة حالات منتهية (FSM) موحدة لإدارة البث الحي والتلاوات، مع منع تعارض الجلسات (`sessionId`) وتحميل `hls.js` عند الحاجة فقط.
  - `streaming/failoverEngine.ts`: محرك التبديل التلقائي مع تقييم صحة الروابط الموزون، قاطع الدائرة (Cooldown 5m)، والتراجع الأسي العشوائي.
  - `storage/db.ts` و `storage/migration.ts`: قاعدة Dexie (IndexedDB) + ترحيل آمن ومتكرر (Idempotent) لبيانات الإصدار السادس.
  - `validation/schemas.ts`: التحقق في وقت التشغيل باستخدام Zod.
- **`src/services/`**: خدمات نقية مستقلة عن DOM (`prayerService`, `qiblaService`, `locationService`, `recitationService`, `worldwideRadioService`, `searchService`).
- **`src/stores/useAppStore.ts`**: مخزن Zustand موحد للحالة التطبيقية.
- **`src/features/`**: وحدات الميزات المعزولة (`home`, `radio`, `recitations`, `prayer-times`, `qibla`, `azkar`, `search`, `settings`).
- **`src/pwa/`**: إشعارات التثبيت الذكي وتحديثات Service Worker الآمنة.
