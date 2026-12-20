#!/usr/bin/env node
/**
 * Validates generated dist/ SEO routes, canonical URLs, noindex rules,
 * sitemap.xml, robots.txt, 404.html, and CNAME against src/routing/routes.json.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const distDir = path.join(ROOT, 'dist');
const { siteOrigin, routes } = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'src/routing/routes.json'), 'utf8'),
);
const errors = [];

const cnamePath = path.join(distDir, 'CNAME');
if (!fs.existsSync(cnamePath) || !fs.readFileSync(cnamePath, 'utf8').includes('qurankareem.live')) {
  errors.push('Missing or invalid dist/CNAME');
}

const robotsPath = path.join(distDir, 'robots.txt');
if (!fs.existsSync(robotsPath) || !fs.readFileSync(robotsPath, 'utf8').includes('sitemap.xml')) {
  errors.push('Missing or invalid dist/robots.txt');
}

// Verify all declared routes exist with expected robots/canonical tags
for (const r of routes) {
  const htmlFile = path.join(distDir, r.path.replace(/^\/+/, ''), 'index.html');
  if (!fs.existsSync(htmlFile)) {
    errors.push(`Missing built HTML for route ${r.path}: ${htmlFile}`);
    continue;
  }
  const html = fs.readFileSync(htmlFile, 'utf8');
  const expectedCanonical = `${siteOrigin}${r.canonicalPath || r.path}`;
  if (!html.includes(`rel="canonical" href="${expectedCanonical}"`)) {
    errors.push(`Canonical mismatch in ${r.path} (expected ${expectedCanonical})`);
  }
  if (r.indexable && html.includes('content="noindex')) {
    errors.push(`Indexable route ${r.path} unexpectedly marked noindex`);
  }
  if (!r.indexable && !html.includes('content="noindex')) {
    errors.push(`Private/alias route ${r.path} missing noindex`);
  }
  if (html.includes('src="./assets/') || html.includes('href="./assets/')) {
    errors.push(`Unrewritten relative asset path in ${r.path}`);
  }
}

const sitemapPath = path.join(distDir, 'sitemap.xml');
if (!fs.existsSync(sitemapPath)) {
  errors.push('Missing dist/sitemap.xml');
} else {
  const xml = fs.readFileSync(sitemapPath, 'utf8');
  const locs = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  if (locs.length < 25) {
    errors.push(`Expected >=25 URLs in sitemap.xml, found ${locs.length}`);
  }
  const nonIndexablePaths = new Set(routes.filter((r) => !r.indexable).map((r) => `${siteOrigin}${r.path}`));
  for (const loc of locs) {
    if (!loc.startsWith(`${siteOrigin}/`)) {
      errors.push(`Invalid sitemap URL: ${loc}`);
      continue;
    }
    if (nonIndexablePaths.has(loc)) {
      errors.push(`Non-indexable/private URL leaked into sitemap.xml: ${loc}`);
    }
  }
}

const notFoundPath = path.join(distDir, '404.html');
if (!fs.existsSync(notFoundPath)) {
  errors.push('Missing dist/404.html');
} else {
  const html404 = fs.readFileSync(notFoundPath, 'utf8');
  if (!html404.includes('content="noindex')) {
    errors.push('404.html missing noindex meta tag');
  }
  if (html404.includes('src="./assets/')) {
    errors.push('404.html contains relative ./assets/ path');
  }
}

if (errors.length > 0) {
  console.error('SEO validation failed:\n' + errors.map((e) => `- ${e}`).join('\n'));
  process.exit(1);
}

console.log(
  `SEO validation PASSED: ${routes.length} routes, CNAME, robots.txt, 404.html (noindex), canonical tags, and sitemap.xml verified.`,
);
