# قرارات التقنية (Architecture Decision Records)

## ١. React 19 + TypeScript Strict + Vite 6
- **القرار**: استخدام React 19 مع TypeScript بالوضع الصارم (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitReturns`) وVite 6.
- **المبرر**: نضج النظام البيئي، تجزئة الحزم التلقائية، وتوافق كامل مع النشر الثابت على GitHub Pages.

## ٢. Zustand + TanStack Query + Zod + Dexie
- **Zustand**: حالة عالمية خفيفة ومستقرة بدون تعقيد Redux.
- **TanStack Query**: إدارة استعلامات MP3 Quran API v3 مع إعادة المحاولة والتخزين المؤقت.
- **Zod**: التحقق الصارم من البيانات الخارجية وبيانات التخزين المحلي المهاجرة.
- **Dexie.js**: تخزين منظم في IndexedDB لبيانات التنزيلات وكاش API.

## ٣. تقييم Rust و WebAssembly
- **القرار**: عدم إدخال وحدة Rust/WASM في الإصدار ٧٫٠٫٠.
- **المبرر**: حجم البيانات القابلة للبحث (~١٠٠ محطة إذاعية + ١١٤ سورة + قائمة القرّاء) يُعالَج في TypeScript المُحسَّن بزمن أقل من ١ مللي ثانية، بينما إضافة وحدة WASM ستضيف ٣٠–٦٠ كيلوبايت إلى الحزمة وتأخير تهيئة غير مبرر على الأجهزة المحمولة.

## ٤. التوجيه المتوافق مع GitHub Pages
- **القرار**: إدارة التنقل عبر الحالة والروابط المجزأة (`#prayerSection`, `#azCard`, `#radio`, `#recitations`, `#favorites`, `#settings`).
- **المبرر**: يضمن عدم حدوث أخطاء ٤٠٤ عند إعادة تحميل الصفحة أو العمل دون اتصال على GitHub Pages.
