import { db } from '@/core/storage/db';
import {
  getJuzStartPage,
  getExpectedVersesForPage,
  loadMushafIndex,
  resolveVerseToPage,
  type MushafPagesIndex,
} from '@/services/mushafIndex';
import type { MushafPageData } from '@/types/domain';
import { normalizeArabic } from '@/utils/arabic';

export type DirectQuranRef =
  | {
      readonly kind: 'ayah';
      readonly chapterNumber: number;
      readonly verseNumber: number;
      readonly verseKey: string;
      readonly pageNumber: number;
    }
  | {
      readonly kind: 'juz';
      readonly juzNumber: number;
      readonly startPage: number;
      readonly firstVerseKey: string;
    };

export interface LocalVerseHit {
  readonly verseKey: string;
  readonly chapterNumber: number;
  readonly verseNumber: number;
  readonly pageNumber: number;
  readonly juzNumber: number;
  /** ALWAYS original verbatim Quranic Uthmani text (never stripped/normalized) */
  readonly textUthmani: string;
}

export interface QuranLocalSearchResult {
  readonly directRef: DirectQuranRef | null;
  readonly verseHits: readonly LocalVerseHit[];
  readonly localPagesCount: number;
  readonly totalPages: 604;
}

export function toLatinDigits(raw: string): string {
  return String(raw)
    .replace(/[\u0660-\u0669]/g, (ch) => String(ch.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (ch) => String(ch.charCodeAt(0) - 0x06f0));
}

export function parseDirectQuranRef(
  rawQuery: string,
  index: MushafPagesIndex | null,
): DirectQuranRef | null {
  const cleaned = toLatinDigits(rawQuery).trim();
  if (!cleaned) return null;

  const ayahMatch = /^(\d{1,3})\s*[:：]\s*(\d{1,3})$/.exec(cleaned);
  if (ayahMatch && index) {
    const ch = Number.parseInt(ayahMatch[1]!, 10);
    const v = Number.parseInt(ayahMatch[2]!, 10);
    const resolved = resolveVerseToPage(ch, v, index);
    if (resolved.ok) {
      return {
        kind: 'ayah',
        chapterNumber: resolved.chapterNumber,
        verseNumber: resolved.verseNumber,
        verseKey: resolved.verseKey,
        pageNumber: resolved.pageNumber,
      };
    }
    return null;
  }

  const juzMatch = /^(?:الجزء|جزء|juz)\s*(\d{1,2})$/i.exec(cleaned);
  if (juzMatch && index) {
    const juz = Number.parseInt(juzMatch[1]!, 10);
    if (juz >= 1 && juz <= 30) {
      const startPage = getJuzStartPage(juz, index);
      if (startPage) {
        const expected = getExpectedVersesForPage(startPage, index);
        const firstInJuz = expected?.find((v) => v.juzNumber === juz) ?? expected?.[0];
        if (firstInJuz) {
          return {
            kind: 'juz',
            juzNumber: juz,
            startPage,
            firstVerseKey: firstInJuz.verseKey,
          };
        }
      }
    }
  }

  return null;
}

export function normalizeQuranForSearch(input: string): string {
  return normalizeArabic(
    String(input || '')
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا'),
  );
}

/**
 * Pure normalized search across a supplied array of cached Mushaf pages.
 * Diacritics/hamzas/digits/waqf marks are normalized ONLY for matching; output keeps original text verbatim.
 */
export function searchVersesInPages(
  query: string,
  pages: readonly MushafPageData[],
  limit = 20,
): LocalVerseHit[] {
  const normQ = normalizeQuranForSearch(toLatinDigits(query));
  if (normQ.length < 2) return [];

  const hits: LocalVerseHit[] = [];
  const seen = new Set<string>();
  const sortedPages = [...pages].sort((a, b) => a.pageNumber - b.pageNumber);

  for (const page of sortedPages) {
    for (const verse of page.verses) {
      if (seen.has(verse.verse_key)) continue;
      const normText = normalizeQuranForSearch(verse.text_uthmani);
      if (normText.includes(normQ)) {
        seen.add(verse.verse_key);
        const ch = verse.chapter_id ?? (Number(verse.verse_key.split(':')[0]) || 1);
        hits.push({
          verseKey: verse.verse_key,
          chapterNumber: ch,
          verseNumber: verse.verse_number,
          pageNumber: page.pageNumber,
          juzNumber: verse.juz_number,
          textUthmani: verse.text_uthmani,
        });
        if (hits.length >= limit) return hits;
      }
    }
  }
  return hits;
}

export async function searchQuranLocal(
  query: string,
  options?: { limit?: number; index?: MushafPagesIndex | null; pages?: readonly MushafPageData[] },
): Promise<QuranLocalSearchResult> {
  const idx =
    options?.index !== undefined ? options.index : await loadMushafIndex().catch(() => null);
  const pages =
    options?.pages !== undefined ? options.pages : await db.mushafPages.toArray().catch(() => []);

  const validPages = pages.filter((p) => p.verifiedOffline !== false && p.verses.length > 0);
  const directRef = parseDirectQuranRef(query, idx);
  const verseHits = searchVersesInPages(query, validPages, options?.limit ?? 20);

  return {
    directRef,
    verseHits,
    localPagesCount: validPages.length,
    totalPages: 604,
  };
}
