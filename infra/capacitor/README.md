# دليل التغليف المستقبلي باستخدام Capacitor (Android & iOS)

لم تُضَف أي حزم `@capacitor/*` إلى `package.json` في V9.0.0 للحفاظ على خفة بناء الويب الثابت. يستخدم المشروع طبقة `src/platform/platformAdapter.ts` لعزل قدرات المتصفح وService Worker وTelegram وCapacitor.

## المتطلبات والأذونات

- **الروابط العميقة (App Links / Universal Links):** `https://qurankareem.live/mushaf/`, `/radio/`, `/prayer-times/`, `/khatma/`.
- **الصوت بالخلفية (Background Audio):**
  - Android: Foreground Service (`FOREGROUND_SERVICE_MEDIA_PLAYBACK`) + MediaSession.
  - iOS: Background Mode `audio` داخل `Info.plist`.
- **الموقع الاختياري:** طلب إذن `ACCESS_COARSE_LOCATION` / `NSLocationWhenInUseUsageDescription` فقط عند نقر المستخدم على «تحديد موقعي».
- **Service Worker:** يُعطّل تلقائيًا داخل WebView عبر `platformAdapter.supportsServiceWorker`.

## البناء والتوقيع

1. Android: يمكن البناء والتوقيع محليًا على Windows باستخدام Android Studio وkeystore خاص خارج Git.
2. **iOS:** لا يمكن بناء أو توقيع حزمة `.ipa` على نظام Windows؛ يتطلب جهاز macOS مع Xcode وحساب Apple Developer.
3. انسخ `capacitor.config.example.ts` إلى `capacitor.config.ts` في فرع التغليف المخصص عند البدء الفعلي.
