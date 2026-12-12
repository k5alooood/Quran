#!/usr/bin/env node
/**
 * Standalone Quran Radio Stream Validator
 * - Validates station identity uniqueness (no shared URLs across distinct broadcasters)
 * - Validates HTTPS URLs and schema integrity
 * - Optionally probes live streams with bounded concurrency & timeouts (--live)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const LIVE_MODE = process.argv.includes('--live');
const CONCURRENCY = 5;
const TIMEOUT_MS = 8000;

function extractPrimaryStations() {
  const src = fs.readFileSync(path.join(ROOT, 'src/data/stations.ts'), 'utf-8');
  const stations = [];
  const objRegex = /\{([^{}]+)\}/g;
  let m;
  while ((m = objRegex.exec(src)) !== null) {
    const block = m[1];
    if (!block.includes('id:') || !block.includes('url:')) continue;
    const getField = (key) => {
      const fm = block.match(new RegExp(`${key}:\\s*'([^']*)'`));
      return fm ? fm[1] : undefined;
    };
    const id = getField('id');
    const name = getField('name');
    const url = getField('url');
    const bk = getField('bk');
    const bk2 = getField('bk2');
    if (id && name && url) {
      stations.push({ id, name, url, bk, bk2 });
    }
  }
  return stations;
}

function loadWorldwide() {
  const raw = fs.readFileSync(
    path.join(ROOT, 'public/data/worldwide-quran-radio.json'),
    'utf-8',
  );
  return JSON.parse(raw);
}

function checkIdentityAndUrls(primary, worldwide) {
  const errors = [];
  const urlOwners = new Map();

  const registerUrl = (url, ownerId) => {
    if (!url) return;
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== 'https:') {
        errors.push(`Non-HTTPS URL for ${ownerId}: ${url}`);
      }
    } catch {
      errors.push(`Malformed URL for ${ownerId}: ${url}`);
      return;
    }
    const existing = urlOwners.get(url);
    if (existing && existing !== ownerId) {
      errors.push(`Shared stream URL conflict: ${url} used by both "${existing}" and "${ownerId}"`);
    } else {
      urlOwners.set(url, ownerId);
    }
  };

  for (const st of primary) {
    registerUrl(st.url, st.id);
    registerUrl(st.bk, st.id);
    registerUrl(st.bk2, st.id);
  }

  const wwUrlOwners = new Map();
  const wwIds = new Set();
  for (const w of worldwide) {
    if (!w.id || !w.url) {
      errors.push(`Invalid worldwide record: ${JSON.stringify(w).slice(0, 80)}`);
      continue;
    }
    if (wwIds.has(w.id)) {
      errors.push(`Duplicate worldwide ID: ${w.id}`);
    }
    wwIds.add(w.id);

    const existing = wwUrlOwners.get(w.url);
    if (existing && existing !== w.id) {
      errors.push(`Duplicate worldwide URL ${w.url} for "${existing}" and "${w.id}"`);
    } else {
      wwUrlOwners.set(w.url, w.id);
    }

    if (Array.isArray(w.fallbacks)) {
      for (const fb of w.fallbacks) {
        const fbUrl = typeof fb === 'string' ? fb : fb?.url;
        if (fbUrl) {
          try {
            if (new URL(fbUrl).protocol !== 'https:') {
              errors.push(`Non-HTTPS fallback for ${w.id}: ${fbUrl}`);
            }
          } catch {
            errors.push(`Malformed fallback URL for ${w.id}: ${fbUrl}`);
          }
        }
      }
    }
  }

  return errors;
}

async function probeUrl(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { method: 'GET', signal: ctrl.signal });
    const ct = res.headers.get('content-type') || '';
    if (!res.ok) {
      return { ok: false, status: res.status, reason: `HTTP ${res.status}` };
    }
    if (ct.includes('text/html')) {
      return { ok: false, status: res.status, reason: 'HTML error page returned with HTTP 200' };
    }
    return { ok: true, status: res.status, contentType: ct };
  } catch (err) {
    return { ok: false, status: 0, reason: err instanceof Error ? err.message : 'network_error' };
  } finally {
    clearTimeout(timer);
  }
}

async function main() {
  const primary = extractPrimaryStations();
  const worldwide = loadWorldwide();
  const identityErrors = checkIdentityAndUrls(primary, worldwide);

  const report = {
    checkedAt: new Date().toISOString(),
    primaryCount: primary.length,
    worldwideCount: worldwide.length,
    identityErrors,
    liveChecks: [],
  };

  if (LIVE_MODE) {
    const queue = primary.map((s) => ({ id: s.id, url: s.url }));
    const workers = Array.from({ length: CONCURRENCY }, async () => {
      while (queue.length > 0) {
        const item = queue.shift();
        if (!item) break;
        const result = await probeUrl(item.url);
        report.liveChecks.push({ ...item, ...result });
      }
    });
    await Promise.all(workers);
  }

  console.log(JSON.stringify(report, null, 2));
  if (identityErrors.length > 0) {
    process.exitCode = 1;
  }
}

main();
