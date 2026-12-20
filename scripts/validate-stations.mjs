#!/usr/bin/env node
/**
 * Standalone Quran Radio Stream Validator (V9)
 * - Default mode: 100% deterministic offline identity, HTTPS, and schema validation
 * - Live mode (--live): bounded-concurrency real stream probing of ALL primary, backup,
 *   and worldwide unique URLs (MIME, byte sample, HTML sniffing, HLS playlist->segment chain,
 *   CORS header check, latency, and JSON + Markdown reports).
 * - Exits with code 1 on identity errors, code 2 on widespread live failure (>25% stations dead).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const LIVE_MODE = process.argv.includes('--live');
const WRITE_REPORTS = process.argv.includes('--write-report') || LIVE_MODE;
const CONCURRENCY = 3;
const TIMEOUT_MS = 10000;
const AUDIO_SAMPLE_BYTES = 1024;
const PLAYLIST_MAX_BYTES = 32768;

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
    const countryCode = getField('countryCode');
    if (id && name && url) {
      stations.push({ id, name, url, bk, bk2, countryCode });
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

async function readSampleBytes(res, maxBytes, ctrl) {
  const reader = res.body?.getReader();
  if (!reader) return Buffer.alloc(0);
  const chunks = [];
  let total = 0;
  try {
    while (total < maxBytes) {
      const { value, done } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(Buffer.from(value));
        total += value.byteLength;
      }
    }
  } finally {
    try {
      await reader.cancel();
    } catch {
      // Ignore cancel error
    }
    ctrl.abort();
  }
  return Buffer.concat(chunks).subarray(0, maxBytes);
}

function resolveHlsChildUrl(playlistText, baseUrl) {
  const lines = playlistText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'));
  if (lines.length === 0) return null;
  try {
    return new URL(lines[0], baseUrl).href;
  } catch {
    return null;
  }
}

async function probeHlsChain(playlistText, baseUrl) {
  const childUrl = resolveHlsChildUrl(playlistText, baseUrl);
  if (!childUrl) {
    return { ok: false, kind: 'hls_empty_playlist', detail: 'No child playlist or segment found' };
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(childUrl, {
      method: 'GET',
      signal: ctrl.signal,
      headers: { Range: 'bytes=0-1023' },
    });
    if (!res.ok) {
      return { ok: false, kind: `hls_child_http_${res.status}`, detail: childUrl };
    }
    const sample = await readSampleBytes(res, childUrl.includes('.m3u8') ? PLAYLIST_MAX_BYTES : AUDIO_SAMPLE_BYTES, ctrl);
    const text = sample.toString('utf8');
    if (text.trimStart().startsWith('#EXTM3U')) {
      const segUrl = resolveHlsChildUrl(text, childUrl);
      if (!segUrl) {
        return { ok: false, kind: 'hls_no_segment', detail: childUrl };
      }
      const segCtrl = new AbortController();
      const segTimer = setTimeout(() => segCtrl.abort(), TIMEOUT_MS);
      try {
        const segRes = await fetch(segUrl, {
          method: 'GET',
          signal: segCtrl.signal,
          headers: { Range: 'bytes=0-1023' },
        });
        if (!segRes.ok) {
          return { ok: false, kind: `hls_segment_http_${segRes.status}`, detail: segUrl };
        }
        const segBytes = await readSampleBytes(segRes, AUDIO_SAMPLE_BYTES, segCtrl);
        return segBytes.length > 0
          ? { ok: true, kind: 'hls_segment_ok', bytes: segBytes.length, detail: segUrl }
          : { ok: false, kind: 'hls_segment_empty', detail: segUrl };
      } finally {
        clearTimeout(segTimer);
      }
    }
    return sample.length > 0
      ? { ok: true, kind: 'hls_segment_ok', bytes: sample.length, detail: childUrl }
      : { ok: false, kind: 'hls_segment_empty', detail: childUrl };
  } catch (err) {
    return {
      ok: false,
      kind: 'hls_chain_error',
      detail: err instanceof Error ? err.message : 'network_error',
    };
  } finally {
    clearTimeout(timer);
  }
}

async function probeUrl(url) {
  const started = Date.now();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method: 'GET',
      signal: ctrl.signal,
      headers: { Accept: '*/*' },
    });
    const firstByteMs = Date.now() - started;
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    const acao = res.headers.get('access-control-allow-origin') || null;
    const corsOk = acao === '*' || Boolean(acao && acao.includes('qurankareem.live'));

    if (!res.ok) {
      let classification = `http_${res.status}`;
      if (res.status === 403) classification = 'forbidden_or_geo_blocked_403';
      else if (res.status >= 500) classification = `server_error_${res.status}`;
      return {
        ok: false,
        status: res.status,
        contentType: ct,
        corsHeader: acao,
        corsOk,
        firstByteMs,
        classification,
        reason: `HTTP ${res.status}`,
      };
    }

    const isHls = /\.m3u8(\?|$)/i.test(url) || ct.includes('mpegurl');
    if (ct.includes('text/html')) {
      return {
        ok: false,
        status: res.status,
        contentType: ct,
        corsHeader: acao,
        corsOk,
        firstByteMs,
        classification: 'html_error_page',
        reason: 'HTML returned with HTTP 200',
      };
    }

    const sample = await readSampleBytes(res, isHls ? PLAYLIST_MAX_BYTES : AUDIO_SAMPLE_BYTES, ctrl);
    const sampleHead = sample.subarray(0, 64).toString('utf8').trimStart().toLowerCase();
    if (sampleHead.startsWith('<!doctype') || sampleHead.startsWith('<html')) {
      return {
        ok: false,
        status: res.status,
        contentType: ct,
        corsHeader: acao,
        corsOk,
        firstByteMs,
        sampleBytes: sample.length,
        classification: 'html_error_body',
        reason: 'HTML body returned with HTTP 200',
      };
    }

    if (isHls) {
      const playlistText = sample.toString('utf8');
      if (!playlistText.includes('#EXTM3U')) {
        return {
          ok: false,
          status: res.status,
          contentType: ct,
          corsHeader: acao,
          corsOk,
          firstByteMs,
          sampleBytes: sample.length,
          classification: 'invalid_hls_playlist',
          reason: 'Missing #EXTM3U header',
        };
      }
      const chain = await probeHlsChain(playlistText, url);
      return {
        ok: chain.ok,
        status: res.status,
        contentType: ct,
        corsHeader: acao,
        corsOk,
        firstByteMs,
        sampleBytes: sample.length,
        classification: chain.kind,
        hlsDetail: chain.detail,
        ...(chain.ok ? {} : { reason: chain.kind }),
      };
    }

    return {
      ok: sample.length > 0,
      status: res.status,
      contentType: ct,
      corsHeader: acao,
      corsOk,
      firstByteMs,
      sampleBytes: sample.length,
      classification: sample.length > 0 ? 'audio_sample_ok' : 'empty_body',
      ...(sample.length > 0 ? {} : { reason: 'Zero bytes received' }),
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'network_error';
    const cause =
      err instanceof Error && err.cause && typeof err.cause === 'object'
        ? /** @type {{ code?: string; message?: string }} */ (err.cause)
        : null;
    const detail = cause?.code || cause?.message || msg;
    const isTimeout = msg.toLowerCase().includes('abort');
    return {
      ok: false,
      status: 0,
      contentType: '',
      corsHeader: null,
      corsOk: false,
      firstByteMs: Date.now() - started,
      classification: isTimeout ? 'timeout' : `network_error:${detail}`,
      reason: isTimeout ? `timeout_${TIMEOUT_MS}ms` : `${msg} (${detail})`,
    };
  } finally {
    clearTimeout(timer);
  }
}

function renderMarkdown(report) {
  const lines = [
    '# تقرير فحص إذاعات القرآن الكريم — V9',
    '',
    `- **وقت الفحص (UTC):** \`${report.checkedAt}\``,
    `- **الإذاعات الأساسية:** \`${report.primaryCount}\``,
    `- **الإذاعات العالمية:** \`${report.worldwideCount}\``,
    `- **الروابط الفريدة:** \`${report.uniqueUrlCount}\``,
    `- **أخطاء الهوية:** \`${report.identityErrors.length}\``,
  ];

  if (report.liveSummary) {
    const s = report.liveSummary;
    lines.push(
      `- **الروابط السليمة:** \`${s.urlsOk}/${s.urlsChecked}\``,
      `- **نسبة نجاح المحطات الأساسية (مع البدائل):** \`${s.primaryStationsWithWorkingSource}/${report.primaryCount}\``,
      `- **ملاحظة:** تم الفحص من شبكة واحدة فقط؛ أي رابط يعيد \`403\` (مثل أبوظبي) قد يكون مقيّدًا جغرافيًا ويتطلب اختبارًا من داخل الإمارات.`,
      '',
      '## الروابط التي فشلت أو تحتاج مراجعة',
      '',
      '| المعرّف | الدور | الرابط | الحالة | التصنيف | CORS |',
      '|---|---|---|---|---|---|',
    );
    const failed = report.liveChecks.filter((c) => !c.ok);
    if (failed.length === 0) {
      lines.push('| — | — | جميع الروابط المختبرة نجحت | 200 | ok | — |');
    } else {
      for (const f of failed) {
        lines.push(
          `| \`${f.owners.join(',')}\` | \`${f.roles.join(',')}\` | \`${f.url}\` | \`${f.status}\` | \`${f.classification}\` | \`${f.corsOk ? 'ok' : 'missing/unknown'}\` |`,
        );
      }
    }
  } else {
    lines.push('', '_تم تشغيل الفحص الثابت فقط (بدون `--live`)._');
  }

  return lines.join('\n') + '\n';
}

async function main() {
  const primary = extractPrimaryStations();
  const worldwide = loadWorldwide();
  const identityErrors = checkIdentityAndUrls(primary, worldwide);

  // Build deduplicated URL registry preserving owners & roles
  const urlMap = new Map();
  const addUrl = (url, owner, role) => {
    if (!url) return;
    let entry = urlMap.get(url);
    if (!entry) {
      entry = { url, owners: [], roles: [] };
      urlMap.set(url, entry);
    }
    if (!entry.owners.includes(owner)) entry.owners.push(owner);
    if (!entry.roles.includes(role)) entry.roles.push(role);
  };

  for (const st of primary) {
    addUrl(st.url, st.id, 'primary');
    addUrl(st.bk, st.id, 'backup');
    addUrl(st.bk2, st.id, 'backup2');
  }
  for (const w of worldwide) {
    addUrl(w.url, w.id, 'worldwide');
    if (Array.isArray(w.fallbacks)) {
      for (const fb of w.fallbacks) {
        const fbUrl = typeof fb === 'string' ? fb : fb?.url;
        addUrl(fbUrl, w.id, 'worldwide_fb');
      }
    }
  }

  const report = {
    checkedAt: new Date().toISOString(),
    primaryCount: primary.length,
    worldwideCount: worldwide.length,
    uniqueUrlCount: urlMap.size,
    identityErrors,
    liveSummary: null,
    liveChecks: [],
  };

  if (LIVE_MODE) {
    const queue = Array.from(urlMap.values());
    const resultByUrl = new Map();
    const workers = Array.from({ length: CONCURRENCY }, async () => {
      while (queue.length > 0) {
        const item = queue.shift();
        if (!item) break;
        const result = await probeUrl(item.url);
        const rec = { ...item, ...result };
        resultByUrl.set(item.url, rec);
        report.liveChecks.push(rec);
      }
    });
    await Promise.all(workers);

    const urlsOk = report.liveChecks.filter((c) => c.ok).length;
    let primaryOk = 0;
    const completelyDeadPrimary = [];
    for (const st of primary) {
      const candidates = [st.url, st.bk, st.bk2].filter(Boolean);
      const anyOk = candidates.some((u) => resultByUrl.get(u)?.ok === true);
      if (anyOk) primaryOk += 1;
      else completelyDeadPrimary.push(st.id);
    }

    report.liveSummary = {
      urlsChecked: report.liveChecks.length,
      urlsOk,
      urlsFailed: report.liveChecks.length - urlsOk,
      primaryStationsWithWorkingSource: primaryOk,
      primaryStationsWithoutWorkingSource: completelyDeadPrimary,
      fallbackSuccessRate:
        report.liveChecks.filter((c) => c.roles.includes('backup') || c.roles.includes('backup2'))
          .length > 0
          ? +(
              (report.liveChecks.filter(
                (c) => (c.roles.includes('backup') || c.roles.includes('backup2')) && c.ok,
              ).length /
                report.liveChecks.filter(
                  (c) => c.roles.includes('backup') || c.roles.includes('backup2'),
                ).length) *
              100
            ).toFixed(1)
          : 0,
    };
  }

  if (WRITE_REPORTS) {
    const outDir = path.join(ROOT, 'docs/v9');
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(
      path.join(outDir, 'station-health-report.json'),
      JSON.stringify(report, null, 2),
      'utf8',
    );
    fs.writeFileSync(path.join(outDir, 'STATION-HEALTH-V9.md'), renderMarkdown(report), 'utf8');
  }

  console.log(
    JSON.stringify(
      {
        checkedAt: report.checkedAt,
        primaryCount: report.primaryCount,
        worldwideCount: report.worldwideCount,
        uniqueUrlCount: report.uniqueUrlCount,
        identityErrors: report.identityErrors,
        liveSummary: report.liveSummary,
      },
      null,
      2,
    ),
  );

  if (identityErrors.length > 0) {
    process.exitCode = 1;
  } else if (
    report.liveSummary &&
    report.liveSummary.primaryStationsWithoutWorkingSource.length > Math.ceil(primary.length * 0.25)
  ) {
    process.exitCode = 2;
  }
}

main();
