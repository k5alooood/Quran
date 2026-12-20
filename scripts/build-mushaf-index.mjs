#!/usr/bin/env node
/**
 * One-time deterministic builder for public/data/mushaf-pages-index.json
 * Source: Quran.com API v4 (Madinah Mushaf, Riwayah Hafs 'an 'Asim)
 * Run manually with network access: node scripts/build-mushaf-index.mjs
 *
 * Also saves small verified real-API fixtures under tests/fixtures/ for deterministic tests.
 * Never alters Quranic text.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const API_BASE = 'https://api.quran.com/api/v4';
const CONCURRENCY = 6;

async function fetchJsonWithRetry(url, attempts = 3) {
  for (let i = 1; i <= attempts; i++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    try {
      const res = await fetch(url, { signal: ctrl.signal });
      if (res.status === 429) {
        const retryAfter = Number(res.headers.get('retry-after')) || i * 2;
        await new Promise((r) => setTimeout(r, retryAfter * 1000));
        continue;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      return await res.json();
    } catch (err) {
      if (i === attempts) throw err;
      await new Promise((r) => setTimeout(r, i * 600));
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error(`Failed after ${attempts} attempts: ${url}`);
}

async function fetchAllVersesOfChapter(chapterId) {
  const verses = [];
  let page = 1;
  let totalPages = 1;
  while (page <= totalPages) {
    const url = `${API_BASE}/verses/by_chapter/${chapterId}?words=false&fields=chapter_id,page_number,juz_number&per_page=100&page=${page}`;
    const data = await fetchJsonWithRetry(url);
    if (!Array.isArray(data.verses)) {
      throw new Error(`Missing verses array for chapter ${chapterId} page ${page}`);
    }
    verses.push(...data.verses);
    totalPages = data.pagination?.total_pages ?? 1;
    page += 1;
  }
  return verses;
}

async function main() {
  const surahsMeta = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public/data/surahs-meta.json'), 'utf8'),
  );
  if (surahsMeta.length !== 114) {
    throw new Error(`Expected 114 surahs in surahs-meta.json, got ${surahsMeta.length}`);
  }

  const chapterVerses = new Map();
  const queue = surahsMeta.map((c) => c.id);
  const workers = Array.from({ length: CONCURRENCY }, async () => {
    while (queue.length > 0) {
      const chId = queue.shift();
      if (!chId) break;
      const verses = await fetchAllVersesOfChapter(chId);
      const expected = surahsMeta.find((c) => c.id === chId).verses_count;
      if (verses.length !== expected) {
        throw new Error(`Chapter ${chId} count mismatch: expected ${expected}, got ${verses.length}`);
      }
      chapterVerses.set(chId, verses);
    }
  });
  await Promise.all(workers);

  // Build exact contiguous segments per page (1..604)
  // Segment tuple: [chapterId, startVerse, endVerse, juzNumber]
  const pageBuckets = Array.from({ length: 604 }, () => []);
  let totalVerses = 0;
  const seenKeys = new Set();

  for (let chId = 1; chId <= 114; chId++) {
    const verses = chapterVerses.get(chId);
    verses.sort((a, b) => a.verse_number - b.verse_number);
    for (const v of verses) {
      if (seenKeys.has(v.verse_key)) {
        throw new Error(`Duplicate verse key: ${v.verse_key}`);
      }
      seenKeys.add(v.verse_key);
      totalVerses += 1;
      const pg = v.page_number;
      if (!Number.isInteger(pg) || pg < 1 || pg > 604) {
        throw new Error(`Invalid page ${pg} for ${v.verse_key}`);
      }
      pageBuckets[pg - 1].push({
        chapterId: chId,
        verseNumber: v.verse_number,
        juzNumber: v.juz_number,
      });
    }
  }

  if (totalVerses !== 6236) {
    throw new Error(`Expected 6236 total verses, got ${totalVerses}`);
  }

  const pages = pageBuckets.map((items, idx) => {
    if (items.length === 0) {
      throw new Error(`Empty page ${idx + 1}`);
    }
    const segments = [];
    for (const it of items) {
      const last = segments[segments.length - 1];
      if (
        last &&
        last[0] === it.chapterId &&
        last[2] + 1 === it.verseNumber &&
        last[3] === it.juzNumber
      ) {
        last[2] = it.verseNumber;
      } else {
        segments.push([it.chapterId, it.verseNumber, it.verseNumber, it.juzNumber]);
      }
    }
    return segments;
  });

  // Verify surah boundaries match surahs-meta.json
  for (const meta of surahsMeta) {
    const foundPages = [];
    for (let p = 1; p <= 604; p++) {
      if (pages[p - 1].some((seg) => seg[0] === meta.id)) {
        foundPages.push(p);
      }
    }
    if (foundPages[0] !== meta.pages[0] || foundPages[foundPages.length - 1] !== meta.pages[1]) {
      throw new Error(
        `Surah ${meta.id} page range mismatch: meta=${meta.pages} actual=${foundPages[0]}-${foundPages[foundPages.length - 1]}`,
      );
    }
  }

  const pagesJson = JSON.stringify(pages);
  const sha256 = crypto.createHash('sha256').update(pagesJson).digest('hex');

  const indexPayload = {
    schemaVersion: 1,
    edition: 'madinah-mushaf-hafs-1421h-quran-com-v4',
    source: 'https://api.quran.com/api/v4',
    riwayah: 'hafs-an-asim',
    totalPages: 604,
    totalChapters: 114,
    totalVerses: 6236,
    generatedAt: new Date().toISOString().slice(0, 10),
    pagesSha256: sha256,
    // pages[pageNumber - 1] = Array<[chapterId, startVerse, endVerse, juzNumber]>
    pages,
  };

  fs.mkdirSync(path.join(ROOT, 'public/data'), { recursive: true });
  fs.writeFileSync(
    path.join(ROOT, 'public/data/mushaf-pages-index.json'),
    JSON.stringify(indexPayload),
    'utf8',
  );
  console.log(
    `Wrote public/data/mushaf-pages-index.json (${totalVerses} verses, 604 pages, sha256=${sha256.slice(0, 12)}...)`,
  );

  // Save verified real test fixtures for key pages and verses
  const fixtureDir = path.join(ROOT, 'tests/fixtures');
  fs.mkdirSync(fixtureDir, { recursive: true });
  const fixturePages = [1, 2, 42, 48, 49, 255, 294, 604];
  const pagesFixture = {};
  for (const pg of fixturePages) {
    const res = await fetchJsonWithRetry(
      `${API_BASE}/verses/by_page/${pg}?words=false&fields=qpc_uthmani_hafs,text_uthmani,chapter_id,juz_number,page_number,hizb_number,sajdah_number&per_page=50`,
    );
    pagesFixture[String(pg)] = res;
  }
  fs.writeFileSync(
    path.join(fixtureDir, 'mushaf-pages-sample.json'),
    JSON.stringify(
      {
        source: 'https://api.quran.com/api/v4/verses/by_page/{p}',
        fetchedAt: new Date().toISOString().slice(0, 10),
        pages: pagesFixture,
      },
      null,
      2,
    ),
    'utf8',
  );
  console.log(`Wrote tests/fixtures/mushaf-pages-sample.json (${fixturePages.length} pages)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
