import { z } from 'zod';
import { db } from '@/core/storage/db';
import { parseVerseKey } from '@/services/mushafIndex';

export interface TafsirBookMeta {
  readonly id: 16 | 91;
  readonly nameAr: string;
  readonly slug: string;
  readonly sourceLabel: string;
}

/** Verified Quran.com API v4 Arabic tafsir IDs */
export const TAFSIR_BOOKS: readonly TafsirBookMeta[] = [
  {
    id: 16,
    nameAr: 'التفسير الميسر',
    slug: 'ar-tafsir-muyassar',
    sourceLabel: 'Quran.com API v4 — التفسير الميسر (مجمع الملك فهد)',
  },
  {
    id: 91,
    nameAr: 'تفسير السعدي',
    slug: 'ar-tafseer-al-saddi',
    sourceLabel: 'Quran.com API v4 — تيسير الكريم الرحمن للشيخ السعدي',
  },
];

const QURAN_API_BASE = 'https://api.quran.com/api/v4';
const CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000;

const TafsirApiResponseSchema = z.object({
  tafsir: z.object({
    text: z.string().min(1),
    resource_id: z.number().int().positive().optional(),
    resource_name: z.string().optional(),
    verse_key: z.string().optional(),
  }),
});

export interface VerifiedTafsirEntry {
  readonly verseKey: string;
  readonly bookId: 16 | 91;
  readonly bookNameAr: string;
  readonly sourceLabel: string;
  /** Plain text strictly stripped of HTML tags — never inject with dangerouslySetInnerHTML */
  readonly textPlain: string;
  readonly fetchedAt: number;
  readonly fromCache: boolean;
}

export function isTafsirEnabled(): boolean {
  const raw = import.meta.env?.VITE_ENABLE_TAFSIR;
  if (typeof raw === 'string' && raw.trim().toLowerCase() === 'false') {
    return false;
  }
  return true;
}

const NAMED_ENTITIES: Record<string, string> = {
  '&nbsp;': ' ',
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&apos;': "'",
};

/** Pure HTML-to-plain-text sanitizer (zero DOM innerHTML execution). */
export function stripHtmlToPlainText(rawHtml: string): string {
  let out = rawHtml
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<\s*(?:br|\/p|\/div|\/li|\/h[1-6])\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '');

  out = out.replace(
    /&(?:nbsp|amp|lt|gt|quot|apos|#39);/gi,
    (m) => NAMED_ENTITIES[m.toLowerCase()] ?? m,
  );
  out = out.replace(/&#(\d+);/g, (_, num: string) => {
    const code = Number.parseInt(num, 10);
    return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
  });
  out = out.replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => {
    const code = Number.parseInt(hex, 16);
    return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
  });

  return out
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join('\n\n');
}

export async function fetchTafsirForAyah(
  bookId: 16 | 91,
  verseKey: string,
  options?: { fetchImpl?: typeof fetch; useCache?: boolean },
): Promise<VerifiedTafsirEntry> {
  if (!isTafsirEnabled()) {
    throw new Error('خدمة التفسير معطّلة في هذا البناء.');
  }
  const book = TAFSIR_BOOKS.find((b) => b.id === bookId);
  const parsedKey = parseVerseKey(verseKey);
  if (!book || !parsedKey) {
    throw new Error('معرّف الآية أو كتاب التفسير غير صالح.');
  }

  const cacheKey = `tafsir:v1:${book.id}:${parsedKey.verseKey}`;
  const useCache = options?.useCache !== false;

  if (useCache) {
    try {
      const cached = await db.apiCache.get(cacheKey);
      if (
        cached &&
        cached.expiresAt > Date.now() &&
        typeof cached.data === 'object' &&
        cached.data !== null &&
        typeof (cached.data as VerifiedTafsirEntry).textPlain === 'string'
      ) {
        return { ...(cached.data as VerifiedTafsirEntry), fromCache: true };
      }
    } catch {
      // Ignore cache read error
    }
  }

  const fetcher = options?.fetchImpl ?? fetch;
  const ctrl = new AbortController();
  const timer = globalThis.setTimeout(() => ctrl.abort(), 12_000);
  try {
    const res = await fetcher(
      `${QURAN_API_BASE}/tafsirs/${book.id}/by_ayah/${encodeURIComponent(parsedKey.verseKey)}`,
      { signal: ctrl.signal },
    );
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const raw: unknown = await res.json();
    const parsed = TafsirApiResponseSchema.safeParse(raw);
    if (!parsed.success) {
      throw new Error('تنسيق استجابة التفسير غير صالح.');
    }
    if (
      parsed.data.tafsir.resource_id !== undefined &&
      parsed.data.tafsir.resource_id !== book.id
    ) {
      throw new Error('مصدر التفسير الوارد لا يطابق الكتاب المطلوب.');
    }
    const textPlain = stripHtmlToPlainText(parsed.data.tafsir.text);
    if (!textPlain) {
      throw new Error('نص التفسير فارغ.');
    }

    const entry: VerifiedTafsirEntry = {
      verseKey: parsedKey.verseKey,
      bookId: book.id,
      bookNameAr: book.nameAr,
      sourceLabel: book.sourceLabel,
      textPlain,
      fetchedAt: Date.now(),
      fromCache: false,
    };

    if (useCache) {
      try {
        await db.apiCache.put({
          key: cacheKey,
          data: entry,
          expiresAt: Date.now() + CACHE_TTL_MS,
        });
      } catch {
        // Ignore quota error
      }
    }
    return entry;
  } finally {
    globalThis.clearTimeout(timer);
  }
}
