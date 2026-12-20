import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { db } from '@/core/storage/db';
import {
  getChaptersOnPage,
  getExpectedVersesForPage,
  getPageForVerseKey,
  migrateBookmarksWithIndex,
  parseAndValidateMushafIndex,
  resolveVerseToPage,
  setCachedMushafIndexForTests,
  validateMushafIndexIntegrity,
} from '@/services/mushafIndex';
import {
  MushafIntegrityError,
  clearMushafServiceMemoryCache,
  fetchMushafChapter,
  fetchMushafPage,
  fetchVerifiedChapterAudio,
  validateVersesConsistency,
} from '@/services/mushafService';
import type { MushafBookmark } from '@/types/domain';

const indexRaw = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'public/data/mushaf-pages-index.json'), 'utf8'),
) as unknown;

const sampleFixture = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'tests/fixtures/mushaf-pages-sample.json'), 'utf8'),
) as { pages: Record<string, { verses: unknown[] }> };

const verifiedIndex = parseAndValidateMushafIndex(indexRaw);

afterEach(() => {
  vi.restoreAllMocks();
  setCachedMushafIndexForTests(null);
  clearMushafServiceMemoryCache();
});

describe('A01 — Madinah Mushaf page index & bookmark migration', () => {
  it('passes full structural integrity for 604 pages, 114 surahs, and 6236 verses', () => {
    expect(validateMushafIndexIntegrity(verifiedIndex)).toEqual([]);
    expect(verifiedIndex.totalPages).toBe(604);
    expect(verifiedIndex.totalChapters).toBe(114);
    expect(verifiedIndex.totalVerses).toBe(6236);
  });

  it('resolves canonical test ayahs accurately without chapter-start fallback', () => {
    expect(resolveVerseToPage(1, 1, verifiedIndex)).toMatchObject({
      ok: true,
      pageNumber: 1,
      juzNumber: 1,
      verseKey: '1:1',
    });
    expect(resolveVerseToPage(2, 255, verifiedIndex)).toMatchObject({
      ok: true,
      pageNumber: 42,
      juzNumber: 3,
      verseKey: '2:255',
    });
    expect(resolveVerseToPage(2, 282, verifiedIndex)).toMatchObject({
      ok: true,
      pageNumber: 48,
      verseKey: '2:282',
    });
    expect(resolveVerseToPage(2, 286, verifiedIndex)).toMatchObject({
      ok: true,
      pageNumber: 49,
      verseKey: '2:286',
    });
    expect(resolveVerseToPage(18, 10, verifiedIndex)).toMatchObject({
      ok: true,
      pageNumber: 294,
      verseKey: '18:10',
    });
    expect(resolveVerseToPage(114, 6, verifiedIndex)).toMatchObject({
      ok: true,
      pageNumber: 604,
      juzNumber: 30,
      verseKey: '114:6',
    });
  });

  it('rejects non-existent ayahs without silent substitution', () => {
    expect(resolveVerseToPage(1, 8, verifiedIndex)).toMatchObject({
      ok: false,
      reason: 'verse_not_found',
    });
    expect(resolveVerseToPage(2, 287, verifiedIndex)).toMatchObject({
      ok: false,
      reason: 'verse_not_found',
    });
    expect(resolveVerseToPage(115, 1, verifiedIndex)).toMatchObject({
      ok: false,
      reason: 'invalid_key',
    });
    expect(getPageForVerseKey('1:8', verifiedIndex)).toBeNull();
  });

  it('handles multi-surah pages cleanly', () => {
    expect(getChaptersOnPage(255, verifiedIndex)).toEqual([13, 14]);
    expect(getChaptersOnPage(604, verifiedIndex)).toEqual([112, 113, 114]);
    const p604 = getExpectedVersesForPage(604, verifiedIndex);
    expect(p604?.length).toBe(15); // 4 + 5 + 6
    expect(p604?.[0]?.verseKey).toBe('112:1');
    expect(p604?.[14]?.verseKey).toBe('114:6');
  });

  it('migrates legacy bookmarks idempotently and fixes contradicting pageNumber', () => {
    const legacy: MushafBookmark[] = [
      {
        verseKey: '2:255',
        chapterNumber: 2,
        verseNumber: 255,
        pageNumber: 2, // contradicting stale V8 page
        chapterName: 'البقرة',
        snippet: 'ٱللَّهُ لَآ إِلَـٰهَ إِلَّا هُوَ',
        savedAt: 1000,
      },
      {
        verseKey: '18:10',
        chapterNumber: 18,
        verseNumber: 10,
        chapterName: 'الكهف',
        snippet: 'إِذْ أَوَى ٱلْفِتْيَةُ',
        savedAt: 2000,
      },
      {
        verseKey: '1:8', // invalid ayah
        chapterNumber: 1,
        verseNumber: 8,
        chapterName: 'الفاتحة',
        snippet: 'invalid',
        savedAt: 3000,
      },
    ];
    const first = migrateBookmarksWithIndex(legacy, verifiedIndex);
    expect(first.changed).toBe(true);
    expect(first.migrated).toHaveLength(2);
    expect(first.migrated[0]?.pageNumber).toBe(42);
    expect(first.migrated[1]?.pageNumber).toBe(294);

    // Second run is a clean no-op
    const second = migrateBookmarksWithIndex(first.migrated, verifiedIndex);
    expect(second.changed).toBe(false);
    expect(second.migrated).toEqual(first.migrated);
  });
});

describe('A02 — Mushaf text, pagination, cache write verification & timing integrity', () => {
  it('validates all real Quran.com API v4 fixture pages against the local index', () => {
    for (const [pgStr, payload] of Object.entries(sampleFixture.pages)) {
      const pg = Number(pgStr);
      const expectedKeys = getExpectedVersesForPage(pg, verifiedIndex)!.map((v) => v.verseKey);
      const validated = validateVersesConsistency(payload.verses, {
        kind: 'page',
        pageNumber: pg,
        expectedKeys,
      });
      expect(validated.length).toBe(expectedKeys.length);
    }
  });

  it('rejects corrupt verse, duplicate verse, missing verse, or mixed script instead of filtering', () => {
    const p1 = sampleFixture.pages['1']!.verses as Record<string, unknown>[];
    const expectedP1 = getExpectedVersesForPage(1, verifiedIndex)!.map((v) => v.verseKey);

    // Empty text on one verse
    const corruptText = p1.map((v, i) => (i === 2 ? { ...v, text_uthmani: '   ' } : v));
    expect(() =>
      validateVersesConsistency(corruptText, {
        kind: 'page',
        pageNumber: 1,
        expectedKeys: expectedP1,
      }),
    ).toThrow(MushafIntegrityError);

    // Duplicate verse
    const dup = [...p1.slice(0, 6), p1[0]!];
    expect(() =>
      validateVersesConsistency(dup, {
        kind: 'page',
        pageNumber: 1,
        expectedKeys: expectedP1,
      }),
    ).toThrow(MushafIntegrityError);

    // Missing verse
    expect(() =>
      validateVersesConsistency(p1.slice(0, 6), {
        kind: 'page',
        pageNumber: 1,
        expectedKeys: expectedP1,
      }),
    ).toThrow(MushafIntegrityError);

    // Mixed script format (one verse missing qpc_uthmani_hafs)
    const mixed = p1.map((v, i) => {
      if (i !== 0) return v;
      const copy = { ...v };
      delete copy.qpc_uthmani_hafs;
      return copy;
    });
    expect(() =>
      validateVersesConsistency(mixed, {
        kind: 'page',
        pageNumber: 1,
        expectedKeys: expectedP1,
      }),
    ).toThrow(MushafIntegrityError);
  });

  it('collects all paginated pages in fetchMushafChapter and rejects short payloads', async () => {
    setCachedMushafIndexForTests(verifiedIndex);
    const p1 = sampleFixture.pages['1']!.verses;
    const part1 = p1.slice(0, 4);
    const part2 = p1.slice(4, 7);

    vi.spyOn(db.mushafChapters, 'get').mockResolvedValue(undefined);
    vi.spyOn(db.mushafChapters, 'put').mockResolvedValue(1);
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/data/surahs-meta.json')) {
        return new Response(
          fs.readFileSync(path.resolve(process.cwd(), 'public/data/surahs-meta.json'), 'utf8'),
          { status: 200 },
        );
      }
      if (url.includes('&page=1')) {
        return new Response(
          JSON.stringify({
            verses: part1,
            pagination: { current_page: 1, total_pages: 2, total_records: 7 },
          }),
          { status: 200 },
        );
      }
      return new Response(
        JSON.stringify({
          verses: part2,
          pagination: { current_page: 2, total_pages: 2, total_records: 7 },
        }),
        { status: 200 },
      );
    });

    const chapter = await fetchMushafChapter(1, { forceRefresh: true });
    expect(chapter.verses).toHaveLength(7);
    expect(fetchSpy).toHaveBeenCalledTimes(3); // meta + page 1 + page 2
  });

  it('reports verifiedOffline=false when Dexie write throws QuotaExceededError', async () => {
    setCachedMushafIndexForTests(verifiedIndex);
    vi.spyOn(db.mushafPages, 'get').mockResolvedValue(undefined);
    vi.spyOn(db.mushafPages, 'put').mockRejectedValue(
      new DOMException('Quota exceeded', 'QuotaExceededError'),
    );
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(sampleFixture.pages['42']), { status: 200 }),
    );

    const page42 = await fetchMushafPage(42, { forceRefresh: true });
    expect(page42.pageNumber).toBe(42);
    expect(page42.verifiedOffline).toBe(false);
    expect(page42.verses.some((v) => v.verse_key === '2:255')).toBe(true);
  });

  it('rejects corrupt or mismatched chapter timestamps while keeping plain audio usable', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          audio_file: {
            audio_url: 'https://verses.quran.com/Alafasy/mp3/002.mp3',
            timestamps: [
              { verse_key: '1:1', timestamp_from: 0, timestamp_to: 3500 }, // wrong chapter!
            ],
          },
        }),
        { status: 200 },
      ),
    );
    const result = await fetchVerifiedChapterAudio(7, 2);
    expect(result).not.toBeNull();
    expect(result?.audioUrl).toBe('https://verses.quran.com/Alafasy/mp3/002.mp3');
    expect(result?.timings).toEqual([]);
    expect(result?.timingsStatus).toBe('invalid_rejected');
  });
});
