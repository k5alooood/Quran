#!/usr/bin/env node
/**
 * Generates clean, static Arabic SEO HTML routes + 404.html + sitemap.xml
 * from the single shared registry src/routing/routes.json after `vite build`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT, 'dist');
const INDEX_HTML_PATH = path.join(DIST_DIR, 'index.html');
const ROUTES_JSON_PATH = path.join(ROOT, 'src/routing/routes.json');
const TODAY = new Date().toISOString().slice(0, 10);

if (!fs.existsSync(INDEX_HTML_PATH)) {
  console.error('dist/index.html not found. Run vite build first.');
  process.exit(1);
}

const { siteOrigin: SITE_ORIGIN, routes: ROUTES } = JSON.parse(
  fs.readFileSync(ROUTES_JSON_PATH, 'utf8'),
);
const baseHtml = fs.readFileSync(INDEX_HTML_PATH, 'utf8');

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function buildStaticFallback(route) {
  return `<main dir="rtl" lang="ar" style="max-width:720px;margin:2rem auto;padding:1.5rem;font-family:Cairo,system-ui,sans-serif;color:#f4f0e6;background:#0e0d0a;line-height:1.8">
      <h1 style="color:#d4af37;margin:0 0 0.75rem">${escapeHtml(route.heading || route.title)}</h1>
      <p>${escapeHtml(route.summary || route.description)}</p>
      <nav aria-label="روابط رئيسية" style="margin-top:1.25rem;display:flex;flex-wrap:wrap;gap:0.75rem">
        <a href="/" style="color:#d4af37">الرئيسية</a>
        <a href="/radio/" style="color:#d4af37">الإذاعات</a>
        <a href="/mushaf/" style="color:#d4af37">المصحف الشريف</a>
        <a href="/reciters/" style="color:#d4af37">التلاوات</a>
        <a href="/prayer-times/" style="color:#d4af37">مواقيت الصلاة</a>
        <a href="/azkar/" style="color:#d4af37">الأذكار</a>
        <a href="/khatma/" style="color:#d4af37">الختمة</a>
      </nav>
    </main>`;
}

function buildRouteHtml(route) {
  const canonical = `${SITE_ORIGIN}${route.canonicalPath || route.path}`;
  const robotsValue = route.indexable
    ? 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
    : 'noindex, nofollow';

  let html = baseHtml
    .replaceAll('href="./', 'href="/')
    .replaceAll('src="./', 'src="/')
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(route.title)}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/>/,
      `<meta name="description" content="${escapeHtml(route.description)}" />`,
    )
    .replace(
      /<meta\s+name="robots"\s+content="[^"]*"\s*\/>/,
      `<meta name="robots" content="${robotsValue}" />`,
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
      `<meta property="og:title" content="${escapeHtml(route.title)}" />`,
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/,
      `<meta property="og:description" content="${escapeHtml(route.description)}" />`,
    )
    .replace('<div id="root"></div>', `<div id="root">${buildStaticFallback(route)}</div>`);

  if (route.indexable) {
    const breadcrumb = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'القرآن الكريم مباشر', item: `${SITE_ORIGIN}/` },
        { '@type': 'ListItem', position: 2, name: route.heading || route.title.split('—')[0].trim(), item: canonical },
      ],
    };
    html = html.replace(
      '</head>',
      `    <script type="application/ld+json">${JSON.stringify(breadcrumb)}</script>\n  </head>`,
    );
  }

  return html;
}

for (const route of ROUTES) {
  const dir = path.join(DIST_DIR, route.path.replace(/^\/+/, ''));
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), buildRouteHtml(route), 'utf8');
}

// GitHub Pages 404.html: absolute asset paths + noindex + Arabic fallback
// SPA router preserves pathname/query/hash directly without redirect loops or open redirects.
const notFoundHtml = baseHtml
  .replaceAll('href="./', 'href="/')
  .replaceAll('src="./', 'src="/')
  .replace(
    /<title>[\s\S]*?<\/title>/,
    '<title>الصفحة غير موجودة — القرآن الكريم مباشر</title>',
  )
  .replace(
    /<meta\s+name="robots"\s+content="[^"]*"\s*\/>/,
    '<meta name="robots" content="noindex, nofollow" />',
  )
  .replace(
    '<div id="root"></div>',
    `<div id="root">${buildStaticFallback({
      heading: 'الصفحة المطلوبة غير موجودة (٤٠٤)',
      summary: 'الرابط الذي طلبته غير متاح. يمكنك العودة إلى الصفحة الرئيسية للقرآن الكريم مباشر.',
    })}</div>`,
  );
fs.writeFileSync(path.join(DIST_DIR, '404.html'), notFoundHtml, 'utf8');

// Generate sitemap.xml containing strictly indexable canonical routes
const sitemapUrls = [
  { loc: `${SITE_ORIGIN}/`, priority: '1.0', changefreq: 'daily' },
  ...ROUTES.filter((r) => r.indexable && !r.canonicalPath).map((r) => ({
    loc: `${SITE_ORIGIN}${r.path}`,
    priority: r.priority,
    changefreq: r.changefreq,
  })),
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
fs.writeFileSync(path.join(ROOT, 'public/sitemap.xml'), sitemapXml, 'utf8');

console.log(
  `Generated ${ROUTES.length} static routes (${sitemapUrls.length} indexable in sitemap.xml) and 404.html.`,
);
