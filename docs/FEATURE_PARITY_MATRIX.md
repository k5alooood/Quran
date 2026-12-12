# مصفوفة تكافؤ الميزات (V6 → V7)

| الميزة في V6 | التنفيذ في V7 | الحالة |
|---|---|---|
| ٣٨ إذاعة رئيسية + ٦٠ رابط إذاعة دولية | `src/data/stations.ts` + `public/data/worldwide-quran-radio.json` | محفوظ بالكامل |
| التبديل التلقائي وتقييم صحة الروابط | `src/core/streaming/failoverEngine.ts` | محسّن ومختبر |
| البحث السريع الموحد (`/` و `Ctrl+K`) | `src/features/search/QuickSearchModal.tsx` + `searchService.ts` | محفوظ ومحسّن |
| ١١٤ سورة و MP3 Quran API v3 | `src/data/surahs.ts` + `recitationService.ts` + `RecitationsView.tsx` | محفوظ بالكامل |
| حفظ التلاوات بدون إنترنت | Cache Storage `quran-offline-audio-v1` + Dexie | متوافق مع V6 |
| المشغل المصغّر ووضع التركيز | `AppShell.tsx` + `FocusModeOverlay.tsx` | محفوظ بالكامل |
| مواقيت الصلاة (٣٩ دولة + حنفي/شافعي + عداد) | `prayerService.ts` + `PrayerTimesView.tsx` | محفوظ ومحسّن |
| تنبيه التكبير (`takbeer.mp3`) | `public/audio/takbeer.mp3` + `PrayerTimesView.tsx` | محفوظ بالكامل |
| بوصلة القبلة وحساب المسافة للكعبة | `qiblaService.ts` + `QiblaModal.tsx` (Lazy-loaded) | محسّن بمرشح دائري |
| أذكار الصباح والمساء + السبحة الرقمية | `src/data/azkar.ts` + `AzkarTasbeehView.tsx` | محفوظ نصًا وعددًا |
| المفضلة + المظهر (نظام/فاتح/داكن) | `useAppStore.ts` + `SettingsView.tsx` | محفوظ بالكامل |
| الأرقام العربية الهندية (٠–٩) | `src/utils/arabic.ts` | مطبّق في كل الواجهة |
| اختصارات لوحة المفاتيح (`Space`, `M`, `[`, `]`, `/`, `Ctrl+K`) | `App.tsx` | محفوظ بالكامل |
| تثبيت PWA وتحديثات Service Worker | `vite-plugin-pwa` + `PwaPrompts.tsx` | محفوظ ومحسّن |
