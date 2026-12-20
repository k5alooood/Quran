#!/usr/bin/env node
/**
 * Performance budget check on dist/ production assets (raw & gzip).
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const assetsDir = path.resolve(process.cwd(), 'dist/assets');
if (!fs.existsSync(assetsDir)) {
  console.error('dist/assets not found.');
  process.exit(1);
}

const files = fs.readdirSync(assetsDir);
const gzipSize = (filePath) => zlib.gzipSync(fs.readFileSync(filePath)).length;

let entryJsGzip = 0;
let vendorJsGzip = 0;
let cssGzip = 0;

for (const f of files) {
  const full = path.join(assetsDir, f);
  if (/^index-.*\.js$/.test(f)) entryJsGzip += gzipSize(full);
  if (/^vendor-.*\.js$/.test(f)) vendorJsGzip += gzipSize(full);
  if (/^index-.*\.css$/.test(f)) cssGzip += gzipSize(full);
}

const report = {
  entryJsGzipKB: +(entryJsGzip / 1024).toFixed(2),
  vendorJsGzipKB: +(vendorJsGzip / 1024).toFixed(2),
  initialAppPlusVendorKB: +((entryJsGzip + vendorJsGzip) / 1024).toFixed(2),
  cssGzipKB: +(cssGzip / 1024).toFixed(2),
};

console.log('Performance budget report:', JSON.stringify(report, null, 2));

const failures = [];
if (report.entryJsGzipKB > 65) failures.push(`index JS gzip ${report.entryJsGzipKB}KB > 65KB budget`);
if (report.initialAppPlusVendorKB > 150) {
  failures.push(`initial app+vendor JS gzip ${report.initialAppPlusVendorKB}KB > 150KB budget`);
}
if (report.cssGzipKB > 20) failures.push(`CSS gzip ${report.cssGzipKB}KB > 20KB budget`);

if (failures.length > 0) {
  console.error('Performance budget exceeded:\n' + failures.map((x) => `- ${x}`).join('\n'));
  process.exit(1);
}
console.log('Performance budget PASSED.');
