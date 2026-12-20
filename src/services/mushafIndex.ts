import { MushafPagesIndexSchema } from '@/core/validation/schemas';
import type { MushafBookmark } from '@/types/domain';

export type MushafPageSegment = readonly [
  chapterId: number,
  startVerse: number,
  endVerse: number,
  juzNumber: number,
];

export interface MushafPagesIndex {
  readonly schemaVersion: 1;
  readonly edition: string;
  readonly source: string;
  readonly riwayah: string;
  readonly totalPages: 604;
  readonly totalChapters: 114;
  readonly totalVerses: 6236;
  readonly generatedAt: string;
  readonly pagesSha256: string;
  readonly pages: ReadonlyArray<ReadonlyArray<MushafPageSegment>>;
}

export interface ParsedVerseKey {
  readonly chapterNumber: number;
  readonly verseNumber: number;
  readonly verseKey: string;
}

export interface ExpectedPageVerse {
  readonly chapterNumber: number;
  readonly verseNumber: number;
  readonly verseKey: string;
  readonly juzNumber: number;
}

export type MushafTargetResolution =
  | {
      readonly ok: true;
      readonly chapterNumber: number;
      readonly verseNumber: number;
      readonly verseKey: string;
      readonly pageNumber: number;
      readonly juzNumber: number;
    }
  | {
      readonly ok: false;
      readonly reason: 'invalid_key' | 'verse_not_found' | 'index_unavailable';
      readonly chapterNumber?: number;
      readonly verseNumber?: number;
    };

let cachedIndex: MushafPagesIndex | null = null;
let inflightIndex: Promise<MushafPagesIndex> | null = null;

// Lookup tables rebuilt once from verified index
let verseToPageCache: WeakMap<
  MushafPagesIndex,
  Map<string, { page: number; juz: number }>
> = new WeakMap();
let chapterBoundsCache: WeakMap<
  MushafPagesIndex,
  Map<number, { startPage: number; endPage: number; verseCount: number }>
> = new WeakMap();

export function parseVerseKey(raw: string): ParsedVerseKey | null {
  const trimmed = raw.trim();
  const match = /^(\d{1,3}):(\d{1,3})$/.exec(trimmed);
  if (!match) return null;
  const chapterNumber = Number.parseInt(match[1]!, 10);
  const verseNumber = Number.parseInt(match[2]!, 10);
  if (
    !Number.isInteger(chapterNumber) ||
    chapterNumber < 1 ||
    chapterNumber > 114 ||
    !Number.isInteger(verseNumber) ||
    verseNumber < 1 ||
    verseNumber > 286
  ) {
    return null;
  }
  return {
    chapterNumber,
    verseNumber,
    verseKey: `${chapterNumber}:${verseNumber}`,
  };
}

export function validateMushafIndexIntegrity(index: MushafPagesIndex): string[] {
  const errors: string[] = [];
  if (index.pages.length !== 604) {
    errors.push(`Expected 604 pages, found ${index.pages.length}`);
    return errors;
  }
  const seen = new Set<string>();
  let total = 0;
  let lastCh = 0;
  let lastVerseInCh = 0;

  for (let pIdx = 0; pIdx < index.pages.length; pIdx++) {
    const segs = index.pages[pIdx];
    if (!segs || segs.length === 0) {
      errors.push(`Empty page ${pIdx + 1}`);
      continue;
    }
    for (const [ch, start, end, juz] of segs) {
      if (start > end) {
        errors.push(`Inverted segment on page ${pIdx + 1}: ${ch}:${start}-${end}`);
        continue;
      }
      if (juz < 1 || juz > 30) {
        errors.push(`Invalid juz ${juz} on page ${pIdx + 1}`);
      }
      if (ch < lastCh) {
        errors.push(`Non-monotonic chapter ${ch} after ${lastCh} on page ${pIdx + 1}`);
      } else if (ch === lastCh && start !== lastVerseInCh + 1) {
        errors.push(
          `Discontinuous verse on page ${pIdx + 1}: ${ch}:${start} after ${lastCh}:${lastVerseInCh}`,
        );
      } else if (ch > lastCh) {
        if (ch !== lastCh + 1 || start !== 1) {
          errors.push(`Unexpected chapter transition to ${ch}:${start} on page ${pIdx + 1}`);
        }
      }
      for (let v = start; v <= end; v++) {
        const key = `${ch}:${v}`;
        if (seen.has(key)) {
          errors.push(`Duplicate verse key ${key}`);
        }
        seen.add(key);
        total += 1;
      }
      lastCh = ch;
      lastVerseInCh = end;
    }
  }
  if (lastCh !== 114) {
    errors.push(`Index ended at chapter ${lastCh} instead of 114`);
  }
  if (total !== 6236) {
    errors.push(`Expected 6236 total verses, found ${total}`);
  }
  return errors;
}

function getLookupTables(index: MushafPagesIndex) {
  let vMap = verseToPageCache.get(index);
  let cMap = chapterBoundsCache.get(index);
  if (!vMap || !cMap) {
    vMap = new Map();
    cMap = new Map();
    for (let pIdx = 0; pIdx < index.pages.length; pIdx++) {
      const pageNum = pIdx + 1;
      const segs = index.pages[pIdx]!;
      for (const [ch, start, end, juz] of segs) {
        const existing = cMap.get(ch);
        if (!existing) {
          cMap.set(ch, { startPage: pageNum, endPage: pageNum, verseCount: end });
        } else {
          existing.endPage = pageNum;
          if (end > existing.verseCount) existing.verseCount = end;
        }
        for (let v = start; v <= end; v++) {
          vMap.set(`${ch}:${v}`, { page: pageNum, juz });
        }
      }
    }
    verseToPageCache.set(index, vMap);
    chapterBoundsCache.set(index, cMap);
  }
  return { vMap, cMap };
}

export function getCachedMushafIndex(): MushafPagesIndex | null {
  return cachedIndex;
}

export function setCachedMushafIndexForTests(index: MushafPagesIndex | null): void {
  cachedIndex = index;
  inflightIndex = null;
  if (index === null) {
    verseToPageCache = new WeakMap();
    chapterBoundsCache = new WeakMap();
  }
}

export function parseAndValidateMushafIndex(raw: unknown): MushafPagesIndex {
  const parsed = MushafPagesIndexSchema.parse(raw);
  const errors = validateMushafIndexIntegrity(parsed);
  if (errors.length > 0) {
    throw new Error(`Invalid Mushaf pages index: ${errors[0]}`);
  }
  return parsed;
}

export async function loadMushafIndex(): Promise<MushafPagesIndex> {
  if (cachedIndex) return cachedIndex;
  if (inflightIndex) return inflightIndex;

  inflightIndex = (async () => {
    try {
      const res = await fetch('/data/mushaf-pages-index.json');
      if (!res.ok) {
        throw new Error(`mushaf_index_http_${res.status}`);
      }
      const raw: unknown = await res.json();
      const validated = parseAndValidateMushafIndex(raw);
      cachedIndex = validated;
      return validated;
    } finally {
      inflightIndex = null;
    }
  })();

  return inflightIndex;
}

export function resolveVerseToPage(
  chapterNumber: number,
  verseNumber: number,
  index: MushafPagesIndex | null = cachedIndex,
): MushafTargetResolution {
  if (!index) {
    return { ok: false, reason: 'index_unavailable', chapterNumber, verseNumber };
  }
  if (
    !Number.isInteger(chapterNumber) ||
    chapterNumber < 1 ||
    chapterNumber > 114 ||
    !Number.isInteger(verseNumber) ||
    verseNumber < 1
  ) {
    return { ok: false, reason: 'invalid_key', chapterNumber, verseNumber };
  }
  const verseKey = `${chapterNumber}:${verseNumber}`;
  const { vMap } = getLookupTables(index);
  const entry = vMap.get(verseKey);
  if (!entry) {
    return { ok: false, reason: 'verse_not_found', chapterNumber, verseNumber };
  }
  return {
    ok: true,
    chapterNumber,
    verseNumber,
    verseKey,
    pageNumber: entry.page,
    juzNumber: entry.juz,
  };
}

export function getPageForVerseKey(
  verseKey: string,
  index: MushafPagesIndex | null = cachedIndex,
): number | null {
  const parsed = parseVerseKey(verseKey);
  if (!parsed) return null;
  const resolved = resolveVerseToPage(parsed.chapterNumber, parsed.verseNumber, index);
  return resolved.ok ? resolved.pageNumber : null;
}

export function getChapterBoundsFromIndex(
  chapterNumber: number,
  index: MushafPagesIndex | null = cachedIndex,
): { startPage: number; endPage: number; verseCount: number } | null {
  if (!index) return null;
  return getLookupTables(index).cMap.get(chapterNumber) ?? null;
}

export function getExpectedVersesForPage(
  pageNumber: number,
  index: MushafPagesIndex | null = cachedIndex,
): ExpectedPageVerse[] | null {
  if (!index || !Number.isInteger(pageNumber) || pageNumber < 1 || pageNumber > 604) {
    return null;
  }
  const segs = index.pages[pageNumber - 1];
  if (!segs) return null;
  const out: ExpectedPageVerse[] = [];
  for (const [ch, start, end, juz] of segs) {
    for (let v = start; v <= end; v++) {
      out.push({
        chapterNumber: ch,
        verseNumber: v,
        verseKey: `${ch}:${v}`,
        juzNumber: juz,
      });
    }
  }
  return out;
}

export function getPagesForJuz(
  juzNumber: number,
  index: MushafPagesIndex | null = cachedIndex,
): number[] {
  if (!index || !Number.isInteger(juzNumber) || juzNumber < 1 || juzNumber > 30) {
    return [];
  }
  const pages: number[] = [];
  for (let pIdx = 0; pIdx < index.pages.length; pIdx++) {
    const segs = index.pages[pIdx]!;
    if (segs.some((seg) => seg[3] === juzNumber)) {
      pages.push(pIdx + 1);
    }
  }
  return pages;
}

export function getPagesForChapter(
  chapterNumber: number,
  index: MushafPagesIndex | null = cachedIndex,
): number[] {
  const bounds = getChapterBoundsFromIndex(chapterNumber, index);
  if (!bounds) return [];
  const out: number[] = [];
  for (let p = bounds.startPage; p <= bounds.endPage; p++) {
    out.push(p);
  }
  return out;
}

export function getJuzStartPage(
  juzNumber: number,
  index: MushafPagesIndex | null = cachedIndex,
): number | null {
  const pages = getPagesForJuz(juzNumber, index);
  return pages[0] ?? null;
}

export function getChaptersOnPage(
  pageNumber: number,
  index: MushafPagesIndex | null = cachedIndex,
): number[] {
  if (!index || !Number.isInteger(pageNumber) || pageNumber < 1 || pageNumber > 604) {
    return [];
  }
  const segs = index.pages[pageNumber - 1] ?? [];
  return [...new Set(segs.map((s) => s[0]))];
}

/**
 * Safely and idempotently migrates saved bookmarks against the authoritative index.
 * Never trusts a stale pageNumber that contradicts verseKey.
 */
export function migrateBookmarksWithIndex(
  bookmarks: readonly MushafBookmark[],
  index: MushafPagesIndex,
): { migrated: MushafBookmark[]; changed: boolean } {
  let changed = false;
  const seen = new Set<string>();
  const migrated: MushafBookmark[] = [];

  for (const bm of bookmarks) {
    const parsed = parseVerseKey(bm.verseKey);
    if (!parsed) {
      changed = true;
      continue;
    }
    const resolved = resolveVerseToPage(parsed.chapterNumber, parsed.verseNumber, index);
    if (!resolved.ok) {
      changed = true;
      continue;
    }
    if (seen.has(resolved.verseKey)) {
      changed = true;
      continue;
    }
    seen.add(resolved.verseKey);
    if (
      bm.pageNumber !== resolved.pageNumber ||
      bm.chapterNumber !== resolved.chapterNumber ||
      bm.verseNumber !== resolved.verseNumber ||
      bm.verseKey !== resolved.verseKey
    ) {
      changed = true;
      migrated.push({
        ...bm,
        verseKey: resolved.verseKey,
        chapterNumber: resolved.chapterNumber,
        verseNumber: resolved.verseNumber,
        pageNumber: resolved.pageNumber,
      });
    } else {
      migrated.push(bm);
    }
  }

  return { migrated, changed };
}
