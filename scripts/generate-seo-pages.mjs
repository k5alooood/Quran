#!/usr/bin/env node
/**
 * Generates clean, static, indexable Arabic SEO HTML routes + 404.html + sitemap.xml
 * inside dist/ after `vite build` for GitHub Pages static hosting (qurankareem.live).
 */
import fs from 'node:fs';
import path from 'node:path';

const DIST_DIR = path.resolve(process.cwd(), 'dist');
const INDEX_HTML_PATH = path.join(DIST_DIR, 'index.html');
const SITE_ORIGIN = 'https://qurankareem.live';
const TODAY = new Date().toISOString().slice(0, 10);

if (!fs.existsSync(INDEX_HTML_PATH)) {
  console.error('dist/index.html not found. Run vite build first.');
  process.exit(1);
}

const baseHtml = fs.readFileSync(INDEX_HTML_PATH, 'utf8');

const ROUTES = [
  {
    path: '/radio/',
    title: 'إذاعات القرآن الكريم بث مباشر — القرآن الكريم مباشر',
    description: 'استمع لأكثر من 90 إذاعة قرآنية مباشرة من مصر والإمارات والسعودية والعالم بدون إعلانات وبث مستقر.',
    priority: '0.9',
    changefreq: 'daily',
  },
  {
    path: '/radio/egypt/',
    title: 'إذاعة القرآن الكريم من القاهرة بث مباشر — القرآن الكريم مباشر',
    description: 'البث المباشر لإذاعة القرآن الكريم من القاهرة على مدار الساعة بجودة عالية وثبات تلقائي عبر HTTPS.',
    priority: '0.9',
    changefreq: 'daily',
  },
  {
    path: '/radio/abu-dhabi/',
    title: 'إذاعة القرآن الكريم أبوظبي بث مباشر — القرآن الكريم مباشر',
    description: 'استمع للبث الحي لإذاعة القرآن الكريم من أبوظبي على مدار الساعة مجانًا بدون إعلانات.',
    priority: '0.8',
    changefreq: 'daily',
  },
  {
    path: '/radio/sharjah/',
    title: 'إذاعة القرآن الكريم الشارقة بث مباشر — القرآن الكريم مباشر',
    description: 'البث الحي لإذاعة القرآن الكريم من الشارقة بجودة واضحة ومتواصلة من المتصفح.',
    priority: '0.8',
    changefreq: 'daily',
  },
  {
    path: '/radio/saudi-arabia/',
    title: 'إذاعة القرآن الكريم السعودية بث مباشر — القرآن الكريم مباشر',
    description: 'استمع لإذاعة القرآن الكريم من المملكة العربية السعودية بثًا مباشرًا على مدار الساعة.',
    priority: '0.8',
    changefreq: 'daily',
  },
  {
    path: '/reciters/',
    title: 'أشهر القرّاء والتلاوات الكاملة — القرآن الكريم مباشر',
    description: 'تصفح واستمع وحمّل تلاوات القرآن الكريم كاملة بأصوات أشهر القراء بروايات متعددة بدون إنترنت.',
    priority: '0.9',
    changefreq: 'weekly',
  },
  {
    path: '/reciters/al-hussary/',
    title: 'تلاوات الشيخ محمود خليل الحصري — القرآن الكريم مباشر',
    description: 'استمع لتلاوات الشيخ محمود خليل الحصري الكاملة وإذاعته المباشرة بجودة عالية.',
    priority: '0.8',
    changefreq: 'weekly',
  },
  {
    path: '/reciters/abdul-basit/',
    title: 'تلاوات الشيخ عبد الباسط عبد الصمد — القرآن الكريم مباشر',
    description: 'القرآن الكريم كاملًا بصوت الشيخ عبد الباسط عبد الصمد مجودًا ومرتلًا مع إمكانية الاستماع دون اتصال.',
    priority: '0.8',
    changefreq: 'weekly',
  },
  {
    path: '/reciters/al-minshawi/',
    title: 'تلاوات الشيخ محمد صديق المنشاوي — القرآن الكريم مباشر',
    description: 'استمع لتلاوات الشيخ محمد صديق المنشاوي الخاشعة الكاملة مجانًا بدون إعلانات.',
    priority: '0.8',
    changefreq: 'weekly',
  },
  {
    path: '/mushaf/',
    title: 'المصحف الشريف بالرسم العثماني — القرآن الكريم مباشر',
    description: 'اقرأ المصحف الشريف كاملًا بالرسم العثماني الموثق مع حفظ الموضع والإشارات المرجعية ووضع الحفظ والقراءة بدون إنترنت.',
    priority: '0.9',
    changefreq: 'weekly',
  },
  {
    path: '/surah/',
    title: 'سور القرآن الكريم الـ ١١٤ — القرآن الكريم مباشر',
    description: 'تصفح جميع سور القرآن الكريم المائة والأربع عشرة مع الاستماع والقراءة العثمانية الموثقة.',
    priority: '0.8',
    changefreq: 'weekly',
  },
  {
    path: '/surah/al-fatihah/',
    title: 'سورة الفاتحة — قراءة واستماع | القرآن الكريم مباشر',
    description: 'اقرأ واستمع إلى سورة الفاتحة بالرسم العثماني الموثق مع التلاوات المتاحة.',
    priority: '0.8',
    changefreq: 'monthly',
  },
  {
    path: '/surah/al-baqarah/',
    title: 'سورة البقرة — قراءة واستماع | القرآن الكريم مباشر',
    description: 'سورة البقرة كاملة بالرسم العثماني الموثق مع إمكانية الحفظ والتلاوة.',
    priority: '0.8',
    changefreq: 'monthly',
  },
  {
    path: '/surah/al-kahf/',
    title: 'سورة الكهف — قراءة واستماع | القرآن الكريم مباشر',
    description: 'اقرأ واستمع إلى سورة الكهف كاملة ليوم الجمعة بالرسم العثماني الموثق.',
    priority: '0.8',
    changefreq: 'monthly',
  },
  {
    path: '/surah/yasin/',
    title: 'سورة يس — قراءة واستماع | القرآن الكريم مباشر',
    description: 'اقرأ واستمع إلى سورة يس كاملة بالرسم العثماني الموثق بدون إعلانات.',
    priority: '0.8',
    changefreq: 'monthly',
  },
  {
    path: '/prayer-times/',
    title: 'مواقيت الصلاة بدقة حسب موقعك — القرآن الكريم مباشر',
    description: 'اعرف مواقيت الصلاة اليوم والعد التنازلي للصلاة المفروضة القادمة حسب مدينتك وطريقة الحساب المعتمدة.',
    priority: '0.9',
    changefreq: 'daily',
  },
  {
    path: '/prayer-times/dubai/',
    title: 'مواقيت الصلاة في دبي — القرآن الكريم مباشر',
    description: 'مواقيت الفجر والظهر والعصر والمغرب والعشاء والشروق اليوم في دبي.',
    priority: '0.8',
    changefreq: 'daily',
  },
  {
    path: '/prayer-times/abu-dhabi/',
    title: 'مواقيت الصلاة في أبوظبي — القرآن الكريم مباشر',
    description: 'مواقيت الصلاة اليوم في أبوظبي مع العد التنازلي للصلاة القادمة.',
    priority: '0.8',
    changefreq: 'daily',
  },
  {
    path: '/prayer-times/cairo/',
    title: 'مواقيت الصلاة في القاهرة — القرآن الكريم مباشر',
    description: 'مواقيت الصلاة اليوم في القاهرة وفق الهيئة المصرية العامة للمساحة.',
    priority: '0.8',
    changefreq: 'daily',
  },
  {
    path: '/qibla/',
    title: 'اتجاه القبلة بدقة من موقعك — القرآن الكريم مباشر',
    description: 'حدد اتجاه القبلة نحو الكعبة المشرفة باستخدام البوصلة الرقمية والزاوية الجغرافية الدقيقة.',
    priority: '0.8',
    changefreq: 'monthly',
  },
  {
    path: '/azkar/',
    title: 'الأذكار اليومية والسبحة الرقمية — القرآن الكريم مباشر',
    description: 'أذكار الصباح والمساء والنوم والاستيقاظ وبعد الصلاة مع الأدعية القرآنية والمأثورة والسبحة الرقمية.',
    priority: '0.8',
    changefreq: 'weekly',
  },
  {
    path: '/azkar/morning/',
    title: 'أذكار الصباح مكتوبة — القرآن الكريم مباشر',
    description: 'أذكار الصباح الصحيحة الموثقة مع عدّاد التكرار اليومي وتابع الإنجاز بدون إنترنت.',
    priority: '0.8',
    changefreq: 'weekly',
  },
  {
    path: '/azkar/evening/',
    title: 'أذكار المساء مكتوبة — القرآن الكريم مباشر',
    description: 'أذكار المساء المأثورة الموثقة مع عدّاد التكرار وحفظ التقدم محليًا على جهازك.',
    priority: '0.8',
    changefreq: 'weekly',
  },
  {
    path: '/tasbih/',
    title: 'السبحة الرقمية الإلكترونية — القرآن الكريم مباشر',
    description: 'سبحة رقمية هادئة ومريحة بيد واحدة مع أهداف تسبيح مرنة وحفظ تلقائي للعدد.',
    priority: '0.7',
    changefreq: 'monthly',
  },
  {
    path: '/about/',
    title: 'من نحن — القرآن الكريم مباشر',
    description: 'تعرّف على رسالة منصة القرآن الكريم مباشر المجانية للاستماع والتلاوة والعبادة اليومية.',
    priority: '0.5',
    changefreq: 'yearly',
  },
  {
    path: '/privacy/',
    title: 'سياسة الخصوصية — القرآن الكريم مباشر',
    description: 'القرآن الكريم مباشر يحترم خصوصيتك: تخزين محلي بالكامل بدون إعلانات أو تتبع خارجي.',
    priority: '0.5',
    changefreq: 'yearly',
  },
  {
    path: '/sources/',
    title: 'مصادر المحتوى الديني والبث — القرآن الكريم مباشر',
    description: 'المصادر الرسمية الموثقة للنص العثماني، توقيت الآيات، إذاعات القرآن، ومواقيت الصلاة.',
    priority: '0.5',
    changefreq: 'yearly',
  },
  {
    path: '/faq/',
    title: 'الأسئلة الشائعة — القرآن الكريم مباشر',
    description: 'إجابات سريعة حول تشغيل الإذاعات، التحميل بدون إنترنت، المصحف الشريف ومواقيت الصلاة.',
    priority: '0.5',
    changefreq: 'monthly',
  },
  {
    path: '/contact/',
    title: 'تواصل معنا — القرآن الكريم مباشر',
    description: 'قنوات التواصل الرسمية لمنصة القرآن الكريم مباشر على تيليجرام و GitHub و LinkedIn.',
    priority: '0.5',
    changefreq: 'yearly',
  },
];

function escapeHtmlAttr(str) {
  return str.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function buildRouteHtml(route) {
  const canonical = `${SITE_ORIGIN}${route.path}`;
  let html = baseHtml
    // Rewrite root-relative ./ paths to / so nested static routes load assets cleanly on GitHub Pages
    .replaceAll('href="./', 'href="/')
    .replaceAll('src="./', 'src="/')
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtmlAttr(route.title)}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/>/,
      `<meta name="description" content="${escapeHtmlAttr(route.description)}" />`,
    )
    .replace(
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/>/,
      `<link rel="canonical" href="${canonical}" />`,
    )
    .replace(
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/>/,
      `<meta property="og:url" content="${canonical}" />`,
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/,
      `<meta property="og:title" content="${escapeHtmlAttr(route.title)}" />`,
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/,
      `<meta property="og:description" content="${escapeHtmlAttr(route.description)}" />`,
    );

  // Add subtle BreadcrumbList JSON-LD for deep SEO routes
  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'القرآن الكريم مباشر', item: `${SITE_ORIGIN}/` },
      { '@type': 'ListItem', position: 2, name: route.title.split('—')[0].trim(), item: canonical },
    ],
  };
  html = html.replace(
    '</head>',
    `    <script type="application/ld+json">${JSON.stringify(breadcrumb)}</script>\n  </head>`,
  );

  return html;
}

for (const route of ROUTES) {
  const dir = path.join(DIST_DIR, route.path.replace(/^\/+/, ''));
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), buildRouteHtml(route), 'utf8');
}

// GitHub Pages SPA 404 fallback using absolute asset paths
const notFoundHtml = baseHtml
  .replaceAll('href="./', 'href="/')
  .replaceAll('src="./', 'src="/');
fs.writeFileSync(path.join(DIST_DIR, '404.html'), notFoundHtml, 'utf8');

// Generate comprehensive sitemap.xml
const sitemapUrls = [
  { loc: `${SITE_ORIGIN}/`, priority: '1.0', changefreq: 'daily' },
  ...ROUTES.map((r) => ({ loc: `${SITE_ORIGIN}${r.path}`, priority: r.priority, changefreq: r.changefreq })),
];

const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${sitemapUrls
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${TODAY}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>${
      u.loc === `${SITE_ORIGIN}/`
        ? `
    <image:image>
      <image:loc>${SITE_ORIGIN}/docs/banner.jpg</image:loc>
      <image:title>القرآن الكريم مباشر — إذاعات القرآن وتلاوات ومواقيت الصلاة</image:title>
    </image:image>`
        : ''
    }
  </url>`,
  )
  .join('\n')}
</urlset>
`;

fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), sitemapXml, 'utf8');
fs.writeFileSync(path.resolve(process.cwd(), 'public/sitemap.xml'), sitemapXml, 'utf8');

console.log(`Generated ${ROUTES.length} static SEO routes, 404.html, and sitemap.xml (${sitemapUrls.length} URLs).`);
