import { db } from '@/core/storage/db';
import {
  ChapterRecitationApiResponseSchema,
  MushafTimestampSchema,
  MushafVersesApiResponseSchema,
} from '@/core/validation/schemas';
import { getExpectedVersesForPage, loadMushafIndex, parseVerseKey } from '@/services/mushafIndex';
import {
  MUSHAF_DATA_VERSION,
  MUSHAF_EDITION_ID,
  type AyahTiming,
  type MushafChapterData,
  type MushafChapterMeta,
  type MushafPageData,
  type MushafVerse,
  type SyncedReciter,
  type VerifiedChapterAudio,
} from '@/types/domain';
import { isSafeHttpsUrl } from '@/utils/urlSafety';

export const TOTAL_MUSHAF_PAGES = 604;
const QURAN_API_BASE = 'https://api.quran.com/api/v4';
const CHAPTER_SOURCE_LABEL = 'Quran.com API v4 — النص العثماني (مجمع الملك فهد)';

export const SYNCED_RECITERS: readonly SyncedReciter[] = [
  { id: 7, nameAr: 'مشاري راشد العفاسي', styleAr: 'مرتل', riwayahAr: 'حفص عن عاصم' },
  { id: 6, nameAr: 'محمود خليل الحصري', styleAr: 'مرتل', riwayahAr: 'حفص عن عاصم' },
  { id: 2, nameAr: 'عبد الباسط عبد الصمد', styleAr: 'مرتل', riwayahAr: 'حفص عن عاصم' },
  { id: 1, nameAr: 'عبد الباسط عبد الصمد', styleAr: 'مجود', riwayahAr: 'حفص عن عاصم' },
  { id: 9, nameAr: 'محمد صديق المنشاوي', styleAr: 'مرتل', riwayahAr: 'حفص عن عاصم' },
  { id: 8, nameAr: 'محمد صديق المنشاوي', styleAr: 'مجود', riwayahAr: 'حفص عن عاصم' },
  { id: 3, nameAr: 'عبد الرحمن السديس', styleAr: 'مرتل', riwayahAr: 'حفص عن عاصم' },
  { id: 10, nameAr: 'سعود الشريم', styleAr: 'مرتل', riwayahAr: 'حفص عن عاصم' },
];

let cachedMeta: MushafChapterMeta[] | null = null;
const inflightPages = new Map<number, Promise<MushafPageData>>();
const inflightChapters = new Map<number, Promise<MushafChapterData>>();

export class MushafIntegrityError extends Error {
  public readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'MushafIntegrityError';
    this.code = code;
  }
}

export function clearMushafServiceMemoryCache(): void {
  cachedMeta = null;
  inflightPages.clear();
  inflightChapters.clear();
}

export async function loadChaptersMeta(): Promise<MushafChapterMeta[]> {
  if (cachedMeta) return cachedMeta;
  try {
    const res = await fetch('/data/surahs-meta.json');
    if (!res.ok) throw new Error('meta_load_failed');
    const raw = (await res.json()) as unknown;
    if (Array.isArray(raw) && raw.length === 114) {
      cachedMeta = raw as MushafChapterMeta[];
      return cachedMeta;
    }
  } catch {
    // Fall through to remote API
  }
  const remote = await fetch(`${QURAN_API_BASE}/chapters?language=ar`);
  if (!remote.ok) throw new Error(`HTTP ${remote.status}`);
  const data = (await remote.json()) as { chapters?: MushafChapterMeta[] };
  if (!Array.isArray(data.chapters) || data.chapters.length !== 114) {
    throw new Error('invalid_chapters');
  }
  cachedMeta = data.chapters;
  return cachedMeta;
}

function normalizeVerseStrict(raw: {
  id: number;
  verse_number: number;
  verse_key: string;
  chapter_id?: number | undefined;
  text_uthmani: string;
  qpc_uthmani_hafs?: string | undefined;
  page_number: number;
  juz_number: number;
  hizb_number?: number | undefined;
  sajdah_number?: number | null | undefined;
}): MushafVerse {
  const parsedKey = parseVerseKey(raw.verse_key);
  if (!parsedKey) {
    throw new MushafIntegrityError('invalid_verse_key', `Invalid verse_key: ${raw.verse_key}`);
  }
  if (parsedKey.verseNumber !== raw.verse_number) {
    throw new MushafIntegrityError(
      'verse_number_mismatch',
      `verse_key ${raw.verse_key} contradicts verse_number ${raw.verse_number}`,
    );
  }
  if (raw.chapter_id !== undefined && raw.chapter_id !== parsedKey.chapterNumber) {
    throw new MushafIntegrityError(
      'chapter_id_mismatch',
      `verse_key ${raw.verse_key} contradicts chapter_id ${raw.chapter_id}`,
    );
  }
  const textUthmani = raw.text_uthmani.trim();
  if (!textUthmani) {
    throw new MushafIntegrityError('empty_verse_text', `Empty text_uthmani for ${raw.verse_key}`);
  }
  const qpc = raw.qpc_uthmani_hafs?.trim();
  return {
    id: raw.id,
    verse_number: raw.verse_number,
    verse_key: parsedKey.verseKey,
    chapter_id: parsedKey.chapterNumber,
    text_uthmani: textUthmani,
    ...(qpc ? { qpc_uthmani_hafs: qpc } : {}),
    page_number: raw.page_number,
    juz_number: raw.juz_number,
    ...(typeof raw.hizb_number === 'number' ? { hizb_number: raw.hizb_number } : {}),
    ...(raw.sajdah_number !== undefined ? { sajdah_number: raw.sajdah_number } : {}),
  };
}

export function validateVersesConsistency(
  rawVerses: readonly unknown[],
  context:
    | { kind: 'page'; pageNumber: number; expectedKeys?: readonly string[] }
    | { kind: 'chapter'; chapterNumber: number; expectedCount?: number },
): MushafVerse[] {
  if (!Array.isArray(rawVerses) || rawVerses.length === 0) {
    throw new MushafIntegrityError('empty_verses', 'Empty verses payload');
  }

  const parsedResp = MushafVersesApiResponseSchema.safeParse({ verses: rawVerses });
  if (!parsedResp.success) {
    throw new MushafIntegrityError(
      'schema_invalid',
      `Verse schema validation failed: ${parsedResp.error.issues[0]?.message ?? 'unknown'}`,
    );
  }

  const clean: MushafVerse[] = [];
  const seenKeys = new Set<string>();
  let qpcCount = 0;

  for (const rv of parsedResp.data.verses) {
    const v = normalizeVerseStrict(rv);
    if (seenKeys.has(v.verse_key)) {
      throw new MushafIntegrityError('duplicate_verse', `Duplicate verse ${v.verse_key}`);
    }
    seenKeys.add(v.verse_key);
    if (v.qpc_uthmani_hafs) qpcCount += 1;

    if (context.kind === 'page' && v.page_number !== context.pageNumber) {
      throw new MushafIntegrityError(
        'page_mismatch',
        `Verse ${v.verse_key} belongs to page ${v.page_number}, expected ${context.pageNumber}`,
      );
    }
    if (context.kind === 'chapter' && v.chapter_id !== context.chapterNumber) {
      throw new MushafIntegrityError(
        'chapter_mismatch',
        `Verse ${v.verse_key} belongs to chapter ${v.chapter_id}, expected ${context.chapterNumber}`,
      );
    }
    clean.push(v);
  }

  // Never mix QPC and plain Uthmani rendering on the same page/chapter silently
  if (qpcCount > 0 && qpcCount !== clean.length) {
    throw new MushafIntegrityError(
      'mixed_script_format',
      `Mixed qpc_uthmani_hafs coverage (${qpcCount}/${clean.length})`,
    );
  }

  // Strict ordering check
  for (let i = 1; i < clean.length; i++) {
    const prev = clean[i - 1]!;
    const curr = clean[i]!;
    const prevCh = prev.chapter_id ?? 0;
    const currCh = curr.chapter_id ?? 0;
    if (currCh < prevCh || (currCh === prevCh && curr.verse_number <= prev.verse_number)) {
      throw new MushafIntegrityError(
        'out_of_order',
        `Verses out of order: ${curr.verse_key} after ${prev.verse_key}`,
      );
    }
  }

  if (context.kind === 'page' && context.expectedKeys) {
    if (clean.length !== context.expectedKeys.length) {
      throw new MushafIntegrityError(
        'page_count_mismatch',
        `Page ${context.pageNumber}: expected ${context.expectedKeys.length} verses, got ${clean.length}`,
      );
    }
    for (let i = 0; i < context.expectedKeys.length; i++) {
      if (clean[i]!.verse_key !== context.expectedKeys[i]) {
        throw new MushafIntegrityError(
          'page_key_mismatch',
          `Page ${context.pageNumber}: expected ${context.expectedKeys[i]}, got ${clean[i]!.verse_key}`,
        );
      }
    }
  }

  if (context.kind === 'chapter') {
    if (context.expectedCount !== undefined && clean.length !== context.expectedCount) {
      throw new MushafIntegrityError(
        'chapter_count_mismatch',
        `Chapter ${context.chapterNumber}: expected ${context.expectedCount} verses, got ${clean.length}`,
      );
    }
    for (let i = 0; i < clean.length; i++) {
      const expectedNum = i + 1;
      if (clean[i]!.verse_number !== expectedNum) {
        throw new MushafIntegrityError(
          'chapter_sequence_gap',
          `Chapter ${context.chapterNumber}: expected verse ${expectedNum}, got ${clean[i]!.verse_number}`,
        );
      }
    }
  }

  return clean;
}

async function fetchJsonWithTimeout(url: string, timeoutMs: number): Promise<unknown> {
  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (res.status === 429) {
      const err = new Error('HTTP 429') as Error & { retryAfterSec?: number; status?: number };
      err.status = 429;
      const headerVal = Number(res.headers.get('retry-after'));
      if (Number.isFinite(headerVal) && headerVal > 0) err.retryAfterSec = headerVal;
      throw err;
    }
    if (!res.ok) {
      const err = new Error(`HTTP ${res.status}`) as Error & { status?: number };
      err.status = res.status;
      throw err;
    }
    return await res.json();
  } finally {
    window.clearTimeout(timer);
  }
}

async function fetchAllPaginatedVerses(baseUrl: string, timeoutMs = 12_000): Promise<unknown[]> {
  const collected: unknown[] = [];
  let page = 1;
  let totalPages = 1;
  const maxPagesSafety = 25;

  while (page <= totalPages && page <= maxPagesSafety) {
    const sep = baseUrl.includes('?') ? '&' : '?';
    const raw = await fetchJsonWithTimeout(`${baseUrl}${sep}page=${page}`, timeoutMs);
    const parsed = MushafVersesApiResponseSchema.safeParse(raw);
    if (!parsed.success) {
      throw new MushafIntegrityError(
        'pagination_invalid',
        `Invalid verses response on page ${page}: ${parsed.error.issues[0]?.message ?? 'unknown'}`,
      );
    }
    collected.push(...parsed.data.verses);
    if (parsed.data.pagination) {
      if (parsed.data.pagination.current_page !== page) {
        throw new MushafIntegrityError(
          'pagination_sequence_error',
          `Expected pagination page ${page}, got ${parsed.data.pagination.current_page}`,
        );
      }
      totalPages = parsed.data.pagination.total_pages;
    } else {
      break;
    }
    page += 1;
  }

  return collected;
}

function isCompatibleEdition(edition: string | undefined): boolean {
  return !edition || edition === MUSHAF_EDITION_ID;
}

function validateStoredPageRecord(
  row: MushafPageData | undefined,
  pageNumber: number,
  expectedKeys?: readonly string[],
): MushafPageData | null {
  if (!row || row.pageNumber !== pageNumber || !isCompatibleEdition(row.edition)) return null;
  try {
    const validatedVerses = validateVersesConsistency(row.verses, {
      kind: 'page',
      pageNumber,
      ...(expectedKeys ? { expectedKeys } : {}),
    });
    return { ...row, verses: validatedVerses };
  } catch {
    return null;
  }
}

function validateStoredChapterRecord(
  row: MushafChapterData | undefined,
  chapterNumber: number,
  expectedCount?: number,
): MushafChapterData | null {
  if (!row || row.chapterNumber !== chapterNumber || !isCompatibleEdition(row.edition)) return null;
  try {
    const validatedVerses = validateVersesConsistency(row.verses, {
      kind: 'chapter',
      chapterNumber,
      ...(expectedCount !== undefined ? { expectedCount } : {}),
    });
    return { ...row, verses: validatedVerses };
  } catch {
    return null;
  }
}

async function getExpectedKeysForPageSafe(pageNumber: number): Promise<string[] | undefined> {
  try {
    const index = await loadMushafIndex();
    const expected = getExpectedVersesForPage(pageNumber, index);
    return expected ? expected.map((v) => v.verseKey) : undefined;
  } catch {
    return undefined;
  }
}

async function getExpectedChapterCountSafe(chapterNumber: number): Promise<number | undefined> {
  try {
    const meta = await loadChaptersMeta();
    return meta.find((c) => c.id === chapterNumber)?.verses_count;
  } catch {
    return undefined;
  }
}

async function persistPageAndVerify(pageData: MushafPageData): Promise<MushafPageData> {
  try {
    await db.mushafPages.put({ ...pageData, verifiedOffline: true });
    const readBack = await db.mushafPages.get(pageData.pageNumber);
    if (
      readBack &&
      readBack.pageNumber === pageData.pageNumber &&
      readBack.verses.length === pageData.verses.length &&
      readBack.verses[0]?.verse_key === pageData.verses[0]?.verse_key &&
      readBack.verses[readBack.verses.length - 1]?.verse_key ===
        pageData.verses[pageData.verses.length - 1]?.verse_key
    ) {
      return { ...pageData, verifiedOffline: true };
    }
    return { ...pageData, verifiedOffline: false };
  } catch {
    return { ...pageData, verifiedOffline: false };
  }
}

async function persistChapterAndVerify(chapterData: MushafChapterData): Promise<boolean> {
  try {
    await db.mushafChapters.put(chapterData);
    const readBack = await db.mushafChapters.get(chapterData.chapterNumber);
    return Boolean(
      readBack &&
      readBack.chapterNumber === chapterData.chapterNumber &&
      readBack.verses.length === chapterData.verses.length,
    );
  } catch {
    return false;
  }
}

export async function getCachedMushafChapter(
  chapterNumber: number,
): Promise<MushafChapterData | null> {
  try {
    const row = await db.mushafChapters.get(chapterNumber);
    const expectedCount = await getExpectedChapterCountSafe(chapterNumber);
    return validateStoredChapterRecord(row, chapterNumber, expectedCount);
  } catch {
    return null;
  }
}

export async function listOfflineMushafChapters(): Promise<number[]> {
  try {
    const rows = await db.mushafChapters.toArray();
    return rows.map((r) => r.chapterNumber).sort((a, b) => a - b);
  } catch {
    return [];
  }
}

export async function fetchMushafChapter(
  chapterNumber: number,
  options?: { forceRefresh?: boolean },
): Promise<MushafChapterData> {
  if (!Number.isInteger(chapterNumber) || chapterNumber < 1 || chapterNumber > 114) {
    throw new MushafIntegrityError('invalid_chapter', 'Invalid chapter number');
  }

  const existingInflight = inflightChapters.get(chapterNumber);
  if (existingInflight && !options?.forceRefresh) return existingInflight;

  const task = (async () => {
    const expectedCount = await getExpectedChapterCountSafe(chapterNumber);
    let lastValidCached: MushafChapterData | null = null;
    try {
      const row = await db.mushafChapters.get(chapterNumber);
      lastValidCached = validateStoredChapterRecord(row, chapterNumber, expectedCount);
    } catch {
      lastValidCached = null;
    }

    if (lastValidCached && !options?.forceRefresh) {
      return lastValidCached;
    }

    try {
      const url = `${QURAN_API_BASE}/verses/by_chapter/${chapterNumber}?words=false&fields=qpc_uthmani_hafs,text_uthmani,chapter_id,juz_number,page_number,hizb_number,sajdah_number&per_page=100`;
      const rawVerses = await fetchAllPaginatedVerses(url, 15_000);
      const cleanVerses = validateVersesConsistency(rawVerses, {
        kind: 'chapter',
        chapterNumber,
        ...(expectedCount !== undefined ? { expectedCount } : {}),
      });

      const chapterData: MushafChapterData = {
        chapterNumber,
        verses: cleanVerses,
        savedAt: Date.now(),
        source: CHAPTER_SOURCE_LABEL,
        schemaVersion: MUSHAF_DATA_VERSION,
        edition: MUSHAF_EDITION_ID,
      };

      await persistChapterAndVerify(chapterData);
      return chapterData;
    } catch (err) {
      // Never delete or discard last verified valid copy on update failure
      if (lastValidCached) return lastValidCached;
      throw err;
    }
  })().finally(() => {
    inflightChapters.delete(chapterNumber);
  });

  inflightChapters.set(chapterNumber, task);
  return task;
}

export async function getCachedMushafPage(pageNumber: number): Promise<MushafPageData | null> {
  try {
    const row = await db.mushafPages.get(pageNumber);
    const expectedKeys = await getExpectedKeysForPageSafe(pageNumber);
    return validateStoredPageRecord(row, pageNumber, expectedKeys);
  } catch {
    return null;
  }
}

export async function listOfflineMushafPages(): Promise<number[]> {
  try {
    const rows = await db.mushafPages.toArray();
    return rows
      .filter((r) => r.verifiedOffline !== false && Array.isArray(r.verses) && r.verses.length > 0)
      .map((r) => r.pageNumber)
      .sort((a, b) => a - b);
  } catch {
    return [];
  }
}

export async function fetchMushafPage(
  pageNumber: number,
  options?: { forceRefresh?: boolean },
): Promise<MushafPageData> {
  if (!Number.isInteger(pageNumber) || pageNumber < 1 || pageNumber > TOTAL_MUSHAF_PAGES) {
    throw new MushafIntegrityError('invalid_page', 'Invalid page number');
  }

  const existingInflight = inflightPages.get(pageNumber);
  if (existingInflight && !options?.forceRefresh) return existingInflight;

  const task = (async () => {
    const expectedKeys = await getExpectedKeysForPageSafe(pageNumber);
    let lastValidCached: MushafPageData | null = null;
    try {
      const row = await db.mushafPages.get(pageNumber);
      lastValidCached = validateStoredPageRecord(row, pageNumber, expectedKeys);
    } catch {
      lastValidCached = null;
    }

    if (
      lastValidCached &&
      lastValidCached.verses.every((v) => Boolean(v.qpc_uthmani_hafs)) &&
      !options?.forceRefresh
    ) {
      return lastValidCached;
    }

    try {
      const url = `${QURAN_API_BASE}/verses/by_page/${pageNumber}?words=false&fields=qpc_uthmani_hafs,text_uthmani,chapter_id,juz_number,page_number,hizb_number,sajdah_number&per_page=50`;
      const rawVerses = await fetchAllPaginatedVerses(url, 12_000);
      const cleanVerses = validateVersesConsistency(rawVerses, {
        kind: 'page',
        pageNumber,
        ...(expectedKeys ? { expectedKeys } : {}),
      });

      const pageData: MushafPageData = {
        pageNumber,
        verses: cleanVerses,
        savedAt: Date.now(),
        source: CHAPTER_SOURCE_LABEL,
        schemaVersion: MUSHAF_DATA_VERSION,
        edition: MUSHAF_EDITION_ID,
      };

      return await persistPageAndVerify(pageData);
    } catch (err) {
      // Never delete last good copy if refresh failed; return verified cache if available
      if (lastValidCached) return lastValidCached;
      throw err;
    }
  })().finally(() => {
    inflightPages.delete(pageNumber);
  });

  inflightPages.set(pageNumber, task);
  return task;
}

export async function removeOfflineMushafPages(pageNumbers: readonly number[]): Promise<void> {
  if (pageNumbers.length === 0) return;
  await db.mushafPages.bulkDelete([...pageNumbers]);
}

function validateVerifiedTimings(
  rawTimestamps: readonly unknown[] | undefined,
  chapterNumber: number,
): { timings: AyahTiming[]; status: 'verified' | 'unavailable' | 'invalid_rejected' } {
  if (!Array.isArray(rawTimestamps) || rawTimestamps.length === 0) {
    return { timings: [], status: 'unavailable' };
  }
  const timings: AyahTiming[] = [];
  const seenKeys = new Set<string>();
  let prevFrom = -1;

  for (const item of rawTimestamps) {
    const parsed = MushafTimestampSchema.safeParse(item);
    if (!parsed.success) {
      return { timings: [], status: 'invalid_rejected' };
    }
    const { verse_key, timestamp_from, timestamp_to } = parsed.data;
    const pk = parseVerseKey(verse_key);
    if (!pk || pk.chapterNumber !== chapterNumber) {
      return { timings: [], status: 'invalid_rejected' };
    }
    if (timestamp_to <= timestamp_from) {
      return { timings: [], status: 'invalid_rejected' };
    }
    if (seenKeys.has(pk.verseKey)) {
      return { timings: [], status: 'invalid_rejected' };
    }
    if (timestamp_from < prevFrom) {
      return { timings: [], status: 'invalid_rejected' };
    }
    seenKeys.add(pk.verseKey);
    prevFrom = timestamp_from;
    timings.push({
      verseKey: pk.verseKey,
      fromMs: timestamp_from,
      toMs: timestamp_to,
    });
  }

  return { timings, status: 'verified' };
}

export async function fetchVerifiedChapterAudio(
  reciterId: number,
  chapterNumber: number,
): Promise<VerifiedChapterAudio | null> {
  if (
    !Number.isInteger(reciterId) ||
    reciterId <= 0 ||
    !Number.isInteger(chapterNumber) ||
    chapterNumber < 1 ||
    chapterNumber > 114
  ) {
    return null;
  }

  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), 10_000);
  try {
    const res = await fetch(
      `${QURAN_API_BASE}/chapter_recitations/${reciterId}/${chapterNumber}?segments=true`,
      { signal: ctrl.signal },
    );
    if (!res.ok) return null;
    const raw: unknown = await res.json();
    const parsed = ChapterRecitationApiResponseSchema.safeParse(raw);
    if (!parsed.success || !isSafeHttpsUrl(parsed.data.audio_file.audio_url)) {
      return null;
    }

    const { timings, status } = validateVerifiedTimings(
      parsed.data.audio_file.timestamps,
      chapterNumber,
    );

    return {
      reciterId,
      chapterNumber,
      riwayahId: 1, // Quran.com chapter_recitations IDs mapped in SYNCED_RECITERS are Hafs 'an 'Asim
      audioUrl: parsed.data.audio_file.audio_url,
      timings,
      timingsStatus: status,
    };
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}
