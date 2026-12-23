# معمارية التطبيق — القرآن الكريم مباشر (الإصدار ٧٫٢٫١)

## النظرة العامة
تطبيق ويب تقدمي (PWA) ثابت بالكامل (Static-First) يعمل على `https://qurankareem.live` عبر GitHub Pages بدون أي خادم خلفي.

## البنية الطبقية
- **`src/types/`**: نماذج النطاق الصارمة (Domain Models).
- **`src/data/`**: البيانات الدينية والثابتة المحفوظة نصًا (`PRIMARY_STATIONS`، `SURAH_NAMES`، `AZKAR_DATA`).
- **`src/core/`**:
  - `audio/audioEngine.ts`: آلة حالات منتهية (FSM) موحدة لإدارة البث الحي والتلاوات، مع منع تعارض الجلسات (`sessionId`)، واستعادة البث بعد السكون/قفل الشاشة، وتحميل `hls.js` عند الحاجة فقط.
  - `audio/audioFade.ts`: متحكم تلاشي الصوت الآمن (يُنهي الـ Promises دائمًا عند الإلغاء ويتجاوز `setInterval` في الخلفية).
  - `audio/mediaSession.ts`: طبقة Media Session موحدة مع مسارات أيقونات مطلقة وأزرار التحكم بالتلاوات وموضع التشغيل.
  - `streaming/failoverEngine.ts`: محرك التبديل التلقائي مع تقييم صحة الروابط الموزون، قاطع الدائرة (Cooldown 5m)، والتراجع الأسي العشوائي.
  - `storage/db.ts` و `storage/migration.ts`: قاعدة Dexie (IndexedDB) + ترحيل آمن ومتكرر (Idempotent) لبيانات الإصدار السادس.
  - `validation/schemas.ts`: التحقق في وقت التشغيل باستخدام Zod.
- **`src/services/`**: خدمات نقية مستقلة عن DOM (`prayerService` مع تواريخ مرتبطة بالمنطقة الزمنية للمدينة، `qiblaService`, `locationService`, `recitationService`, `worldwideRadioService`, `searchService`).
- **`src/hooks/`**: خطافات عامة مثل `usePrayerAlert` (يعمل على مستوى التطبيق مع نافذة التقاط `60s`) و`useDialogFocusTrap`.
- **`src/stores/`**: مخزن Zustand مقسّم إلى شرائح (`radioSlice`, `recitationSlice`, `worshipSlice`) مع مسح كامل للموقع والكاش وIndexedDB عند إعادة التعيين.
- **`src/features/`**: وحدات الميزات المعزولة (`home`, `radio`, `recitations`, `prayer-times`, `qibla`, `azkar`, `search`, `settings`).
- **`src/pwa/`**: إشعارات التثبيت الذكي وتحديثات Service Worker الآمنة، وتحميل Telegram Mini App SDK كسولًا داخل بيئة تيليجرام فقط.
