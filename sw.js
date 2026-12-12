'use strict';

/* ══════════════════════════════════════════════════════════════════════════
   سجلّ الاستراتيجية (v5.8) — اقرأ هذا أولًا قبل تعديل أي شيء في هذا الملف
   ══════════════════════════════════════════════════════════════════════════
   الكاشات:
   • CACHE_S  'quran-static-…'   الأصول الثابتة (CSS/JS/أيقونات/vendor/خط). تُخزَّن مسبقًا (PRECACHE/ASSETS) وتُحدَّث عند كل طلب.
   • CACHE_P  'quran-pages-…'    الصفحات (index.html وmanifest.json وoffline.html).
   • 'quran-offline-audio-v1'    تلاوات حفظها المستخدم يدويًا (لا يُمسّ في activate ولا يُرفع رقمه).
   الاستراتيجيات:
   • الصفحات والـmanifest: network-first بمهلة 1800ms ثم النسخة المخزّنة، مع revalidation حقيقي (cache:'no-cache').
   • الأصول المعروفة (ASSETS): network-first أيضًا — كانت staleWhileRevalidate وسببت عرض CSS/JS قديمة بعد النشر.
   • أي شيء آخر من نفس النطاق: cache-first.
   • لا تعترض (bypass): البث المباشر وHLS وملفات mp3 وواجهات الموقع والمواقيت والخطوط (انظر BYPASS)؛ الاستثناء الوحيد
     تلاوة .mp3 محفوظة يدويًا فتُخدَّم من كاش الصوت. صفحة offline.html تُعاد لطلبات التنقّل فقط، وأي طلب آخر يفشل بـ503
     (كي لا يُخدَّم HTML كأنه صوت أو سكربت).
   • التحديث: لا skipWaiting تلقائيًا ولا إعادة تحميل تلقائية؛ يصل SKIP_WAITING من زر «تحديث الآن» فقط (تحمي الصوت المشغَّل).
   متى يُرفع رقم الكاش (CACHE_S/CACHE_P معًا): عند أي تغيير في index.html أو css أو js أو الأيقونات أو manifest أو قائمة PRECACHE/ASSETS؛
   وكذلك حين تتغير هذه الاستراتيجية. لا حاجة له عند تغيير الوثائق أو الاختبارات فقط. */

/* Quran Kareem Direct — Service Worker v6.0 (r31: desktop shell rewritten from
   scratch, per explicit request after the user viewed r30 live and found it
   "disorganized" despite structurally correct grid/sidebar/nav. Root-caused two
   real issues neither prior pass fixed: (1) card internal padding used clamp()
   values capped around 22px regardless of how wide the outer card box became on
   desktop — components looked like "mobile cards with more air around them," not
   desktop-designed; (2) mixing differently-sized widgets (tasbih/azkar/etc.) into
   a uniform 2-3 column auto-grid produced an arbitrary, visually unbalanced
   composition. Fix: replaced the multi-column card grid with a single coherent
   content column — full-width ONLY for the three features whose own internal
   layout benefits from width (station tile grid, the two-pane recitation browser,
   the 6-wide prayer dashboard), comfortably capped and centered for the rest
   (now-playing, calendar, tasbih, azkar) instead of stretched edge-to-edge — plus
   a root font-size bump (16px→17px at 1024px, →18px at 1440px) so every rem-sized
   element across every card scales up together from one place instead of patching
   dozens of selectors by hand. Sidebar/header/theme-button/mini-player/keyboard-
   shortcut work from r27-r29 is retained, only repositioned to fit the new column
   math. Sub-1024px mobile CSS is untouched — confirmed identical byte-length base
   before/after. Cache buster bump only — same caching strategy throughout.) */
const CACHE_S = 'quran-static-v15-r11';
const CACHE_P = 'quran-pages-v15-r11';
const OFFLINE_AUDIO_CACHE = 'quran-offline-audio-v1';

const PRECACHE = [
  './icon.svg', './icon-180.png', './icon-192.png', './icon-512.png',
  './icon-maskable-192.png', './icon-maskable-512.png',
  './favicon-16.png', './favicon-32.png', './favicon-48.png',
  './audio/takbeer.mp3'
  /* ملاحظة: vendor/adhan.umd.min.js موجود في ASSETS (ويُخزَّن في CACHE_S أثناء install).
     vendor/hls.min.js مقصود استبعاده من التخزين المسبق الإلزامي —
     413KB لا يستحق تحميلها لكل زائر؛ يُخزَّن تلقائيًا بواسطة CACHE_S العادي
     في أول مرة يُطلَب فيها فعليًا (أول تشغيل لإذاعة HLS)، فيتوفر بعدها بلا
     إنترنت أيضًا دون فرضه على كل من لم يشغّل الراديو أصلًا */
];

const PAGES = ['./', './index.html', './manifest.json', './offline.html'];

const ASSETS = [
  './css/styles.min.css', './css/enhancements.css',
  './js/boot.js', './js/sw-register.js', './js/dialog-a11y.js', './js/safe-dom.js',
  './js/failoverEngine.js', './js/app.js', './js/locationService.js', './js/qiblaService.js', './js/qiblaUI.js',
  './js/prayerService.js', './js/ui.js',
  './js/ui-enhancements.js', './js/pwa-install.js',
  './js/recitationService.js', './js/recitationUI.js', './js/quick-search.js',
  './data/worldwide-quran-radio.json',
  './vendor/adhan.umd.min.js'
];

const BYPASS = [
  'radiojar.com', 'qurango.net', 'holol.com', 'itworkscdn.net', 'kwikmotion.com',
  'starzplayarabia.com',
  'jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com',
  'ipapi.co', 'ipwho.is', 'get.geojs.io', 'nominatim.openstreetmap.org',
  'api.aladhan.com', 'mp3quran.net'
];

function bypass(url) {
  try {
    const u = new URL(url);
    if (BYPASS.some((host) => u.hostname.includes(host))) return true;
    if (['.m3u8', '.aac', '.ts'].some((ext) => u.pathname.endsWith(ext))) return true;
    if (u.pathname.endsWith('.mp3') && !u.pathname.includes('takbeer')) return true;
    return false;
  } catch (_) { return true; }
}

self.addEventListener('install', (event) => {
  event.waitUntil(Promise.all([
    caches.open(CACHE_S).then((cache) => Promise.all(
      PRECACHE.map((url) => fetch(url, { cache: 'no-cache' }).then((res) => {
        if (res.ok) return cache.put(url, res);
      }).catch(() => {}))
    )),
    caches.open(CACHE_S).then((cache) => Promise.all(
      ASSETS.map((url) => fetch(url, { cache: 'no-cache' }).then((res) => {
        if (res.ok) return cache.put(url, res);
      }).catch(() => {}))
    )),
    caches.open(CACHE_P).then((cache) => Promise.all(
      PAGES.map((url) => fetch(url, { cache: 'no-cache' }).then((res) => {
        if (res.ok) return cache.put(url, res);
      }).catch(() => {}))
    ))
  ]));
});

self.addEventListener('activate', (event) => {
  const valid = [CACHE_S, CACHE_P, OFFLINE_AUDIO_CACHE];
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => !valid.includes(key)).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  /* تلاوات محفوظة يدويًا بدون اتصال (Feature 19، مُصلَحة v5.3.1):
     الطلبات لملفات mp3 تُفحص أولاً مقابل ذاكرة التخزين المؤقت المخصّصة
     للتلاوات المحفوظة — قبل أي منطق bypass، لأن bypass يستثني mp3quran.net
     والملفات .mp3 عمدًا (لتفادي تخزين كل تلاوة يسمعها أي زائر تلقائيًا،
     وهو سلوك صحيح ومقصود). لكن لو المستخدم حفظ تلاوة بعينها صراحة عبر زر
     "حفظ بدون اتصال"، فهذا الطلب المحدد يجب أن يُخدَّم من الكاش دون اتصال.
     العنصر <audio> يستطيع تشغيل استجابة opaque (cross-origin بلا CORS)
     مباشرة من المتصفح دون أي مشكلة — القيد الوحيد هو أن كود الصفحة نفسه
     لا يقدر يقرأ البايتات (بالضبط لهذا فشلت محاولة .blob() السابقة). */
  let reqUrl;
  try { reqUrl = new URL(event.request.url); } catch (_) { return; }

  if (reqUrl.pathname.endsWith('.mp3') && !reqUrl.pathname.includes('takbeer')) {
    event.respondWith(
      caches.open(OFFLINE_AUDIO_CACHE).then((c) => c.match(event.request)).then((cached) => {
        if (cached) return cached;
        return fetch(event.request);
      }).catch(() => fetch(event.request))
    );
    return;
  }

  /* v5.8: طلبات الصوت/الفيديو لا تدخل منطق الصفحات أبدًا (مثلًا بث بمسار ينتهي بـ / على نطاق غير مُدرج في BYPASS) */
  if (event.request.destination === 'audio' || event.request.destination === 'video') return;

  if (bypass(event.request.url)) return;

  let url;
  try { url = new URL(event.request.url); } catch (_) { return; }

  const path = url.pathname;
  const isPage = path.endsWith('/') || path.endsWith('.html') || path.endsWith('manifest.json');
  const isAsset = ASSETS.some((asset) => event.request.url.includes(asset.replace('./', '')));

  if (isPage) {
    event.respondWith(networkFirst(event.request, CACHE_P));
    return;
  }

  if (isAsset) {
    event.respondWith(networkFirst(event.request, CACHE_S));
    return;
  }

  event.respondWith(cacheFirst(event.request, CACHE_S));
});

async function networkFirst(request, cacheName, timeoutMs = 1800) {
  /* v29: سباق بمهلة — لو الشبكة بطيئة (مش معطوبة تمامًا)، منستنّاش أكتر من
     المهلة المحددة قبل ما نرجّع أي نسخة مخزّنة صالحة فورًا؛ الطلب الشبكي
     يكمل في الخلفية ويحدّث الكاش لأي زيارة تالية. بيحافظ على قصد "الأحدث
     دايمًا" بدون ما يوقّف عرض الصفحة على اتصال بطيء.
     v20-review: fetch مع {cache:'no-cache'} — يجبر الشبكة على *مراجعة*
     الخادم دائمًا (conditional request بـETag/Last-Modified) بدل ما يقبل
     نسخة من الـHTTP disk cache للمتصفح بلا أي اتصال فعلي بالسيرفر. ده هو
     السبب الحقيقي لمشكلة "التصفح المتخفي يعرض نسخة جديدة والعادي يعرض
     نسخة قديمة": صفحات GitHub Pages بتُخزَّن بـETag قوي، والمتصفح العادي
     ممكن يشبع طلب fetch() بالكامل من القرص دون أي طلب شبكي حقيقي، فتفشل
     استراتيجية networkFirst في تحقيق قصدها الأساسي. no-cache (مش
     no-store) مقصودة: تضمن نفس الأمان (مراجعة فعلية مع الخادم في كل مرة)
     لكن تسمح برد 304 خفيف عند عدم التغيير بدل تنزيل الملف كاملًا من
     الصفر في كل تحميل صفحة — أوفر بيانات وأسرع من no-store دون أي تضحية
     في الصحة. */
  const cache = await caches.open(cacheName);
  /* التنقّل بـ query string (مثل ?source=pwa) يجب ألا يفوّت نسخة الصفحة المخزّنة */
  const cached = await cache.match(request, request.mode === 'navigate' ? { ignoreSearch: true } : undefined);
  const networkPromise = fetch(new Request(request, { cache: 'no-cache' })).then((response) => {
    if (response?.ok) cache.put(request, response.clone());
    return response;
  }).catch(() => null);

  if (cached) {
    const timeout = new Promise((resolve) => setTimeout(() => resolve(null), timeoutMs));
    const winner = await Promise.race([networkPromise, timeout]);
    if (winner) return winner;
    /* الطلب الشبكي يكمل في الخلفية ويحدّث الكاش عبر networkPromise نفسها */
    return cached;
  }

  const response = await networkPromise;
  if (response) return response;
  /* v5.8: صفحة «غير متصل» لطلبات التنقّل فقط؛ غيرها (صوت/سكربت/صورة) يفشل بـ503 بدل أن يتسلّم HTML خاطئ النوع */
  if (request.mode !== 'navigate') return new Response('', { status: 503 });
  const offlinePage = await caches.match('./offline.html');
  if (offlinePage) return offlinePage;
  return new Response('<h1 dir="rtl">غير متصل</h1>', {
    headers: { 'Content-Type': 'text/html;charset=utf-8' }
  });
}

async function cacheFirst(request, cacheName) {
  const cached = await caches.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response?.ok && response.type !== 'opaque') {
      caches.open(cacheName).then((cache) => cache.put(request, response.clone()));
    }
    return response;
  } catch (_) {
    return new Response('', { status: 503 });
  }
}
