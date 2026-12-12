# دليل النشر على GitHub Pages

## المتطلبات
- النطاق المخصص محفوظ في `public/CNAME` (`qurankareem.live`).
- إعداد Vite بمسار نسبي (`base: './'`) متوافق مع النطاق المخصص وخدمة Service Worker.

## خطوات النشر (بعد اعتماد المراجعة)
1. دمج فرع `rebuild/v7-next-generation` إلى `main` بعد الموافقة الصريحة.
2. في إعدادات المستودع على GitHub: **Settings → Pages → Source: GitHub Actions**.
3. تشغيل سير العمل `.github/workflows/deploy-pages.yml` يدويًا (`workflow_dispatch`) أو عبر الفرع المحمي.
4. التحقق من أن `dist/` يحتوي على `CNAME`, `index.html`, `sw.js`, `manifest.webmanifest`, `data/worldwide-quran-radio.json`, `audio/takbeer.mp3`.

## قيود ترويسات الأمان على GitHub Pages
لا يدعم GitHub Pages ترويسات HTTP مخصصة مثل `X-Frame-Options` أو `Content-Security-Policy` عبر الخادم؛ لذا يتم فرض سياسة CSP عبر `<meta http-equiv="Content-Security-Policy">` في `index.html` (باستثناء `frame-ancestors` التي تتطلب استضافة مثل Cloudflare لفرضها عبر ترويسات HTTP).
