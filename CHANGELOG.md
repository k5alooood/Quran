# سجل التغييرات (CHANGELOG)

## [7.0.0] — 2026-12-12
### إعادة البناء الجذري (Next-Generation Rebuild)
- إعادة بناء كاملة من الصفر باستخدام React 19 وTypeScript Strict Mode وVite 6 وTailwind CSS.
- محرك صوتي موحّد (`AudioEngine`) بآلة حالات منتهية (FSM) ومنع تعارض الجلسات وتحميل `hls.js` عند الحاجة فقط.
- إعادة بناء `FailoverEngine` بتقييم صحة موزون، قاطع دائرة، وتراجع أسي عشوائي.
- ترحيل آمن ومتكرر لبيانات الإصدار السادس (`qr_favs`, `qr_tb`, `qr_azprog`, `qr_theme`, `qr_madhab`, `qr_bell`, `qr_recite_state`, `quran-offline-audio-v1`).
- إعادة بناء PWA عبر `vite-plugin-pwa` وWorkbox مع الحفاظ على عدم تخزين البث الحي.
- اختبارات شاملة: Vitest (وحدات)، Playwright (E2E)، وAxe-core (إمكانية الوصول WCAG 2.2 AA).
