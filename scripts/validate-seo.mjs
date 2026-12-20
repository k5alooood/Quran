#!/usr/bin/env node
/**
 * Validates generated dist/ SEO routes, canonical URLs, sitemap.xml, robots.txt, and CNAME.
 */
import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve(process.cwd(), 'dist');
const errors = [];

const cnamePath = path.join(distDir, 'CNAME');
if (!fs.existsSync(cnamePath) || !fs.readFileSync(cnamePath, 'utf8').includes('qurankareem.live')) {
  errors.push('Missing or invalid dist/CNAME');
}

const robotsPath = path.join(distDir, 'robots.txt');
if (!fs.existsSync(robotsPath) || !fs.readFileSync(robotsPath, 'utf8').includes('sitemap.xml')) {
  errors.push('Missing or invalid dist/robots.txt');
}

const sitemapPath = path.join(distDir, 'sitemap.xml');
if (!fs.existsSync(sitemapPath)) {
  errors.push('Missing dist/sitemap.xml');
} else {
  const xml = fs.readFileSync(sitemapPath, 'utf8');
  const locs = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  if (locs.length < 15) {
    errors.push(`Expected >=15 URLs in sitemap.xml, found ${locs.length}`);
  }
  for (const loc of locs) {
    if (!loc.startsWith('https://qurankareem.live/')) {
      errors.push(`Invalid sitemap URL: ${loc}`);
      continue;
    }
    const rel = loc.replace('https://qurankareem.live/', '');
    const htmlFile = rel ? path.join(distDir, rel, 'index.html') : path.join(distDir, 'index.html');
    if (!fs.existsSync(htmlFile)) {
      errors.push(`Sitemap URL missing built HTML file: ${htmlFile}`);
      continue;
    }
    const html = fs.readFileSync(htmlFile, 'utf8');
    if (!html.includes(`rel="canonical" href="${loc}"`)) {
      errors.push(`Missing matching canonical tag in ${htmlFile}`);
    }
    if (rel && html.includes('src="./assets/')) {
      errors.push(`Unrewritten relative asset path in nested route ${htmlFile}`);
    }
  }
}

if (!fs.existsSync(path.join(distDir, '404.html'))) {
  errors.push('Missing dist/404.html');
}

if (errors.length > 0) {
  console.error('SEO validation failed:\n' + errors.map((e) => `- ${e}`).join('\n'));
  process.exit(1);
}

console.log('SEO validation PASSED: CNAME, robots.txt, 404.html, canonical tags, and sitemap.xml verified.');
