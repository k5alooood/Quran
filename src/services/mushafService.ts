import { db } from '@/core/storage/db';
import type {
  AyahTiming,
  MushafChapterData,
  MushafChapterMeta,
  MushafPageData,
  MushafVerse,
  SyncedReciter,
  VerifiedChapterAudio,
} from '@/types/domain';
import { isSafeHttpsUrl } from '@/utils/urlSafety';

export const TOTAL_MUSHAF_PAGES = 604;
const QURAN_API_BASE = 'https://api.quran.com/api/v4';
const CHAPTER_SOURCE_LABEL = 'Quran.com API v4 — النص العثماني (مجمع الملك فهد)';

export const SYNCED_RECITERS: readonly SyncedReciter[] = [
  { id: 7, nameAr: 'مشاري راشد العفاسي', styleAr: 'مرتل' },
  { id: 6, nameAr: 'محمود خليل الحصري', styleAr: 'مرتل' },
  { id: 2, nameAr: 'عبد الباسط عبد الصمد', styleAr: 'مرتل' },
  { id: 1, nameAr: 'عبد الباسط عبد الصمد', styleAr: 'مجود' },
  { id: 9, nameAr: 'محمد صديق المنشاوي', styleAr: 'مرتل' },
  { id: 8, nameAr: 'محمد صديق المنشاوي', styleAr: 'مجود' },
  { id: 3, nameAr: 'عبد الرحمن السديس', styleAr: 'مرتل' },
  { id: 10, nameAr: 'سعود الشريم', styleAr: 'مرتل' },
];

let cachedMeta: MushafChapterMeta[] | null = null;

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
  if (!Array.isArray(data.chapters)) throw new Error('invalid_chapters');
  cachedMeta = data.chapters;
  return cachedMeta;
}

export async function getCachedMushafChapter(
  chapterNumber: number,
): Promise<MushafChapterData | null> {
  try {
    const row = await db.mushafChapters.get(chapterNumber);
    return row ?? null;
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

export async function fetchMushafChapter(chapterNumber: number): Promise<MushafChapterData> {
  if (chapterNumber < 1 || chapterNumber > 114) {
    throw new Error('invalid_chapter');
  }
  const cached = await getCachedMushafChapter(chapterNumber);
  if (cached && cached.verses.length > 0) {
    return cached;
  }

  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), 12_000);
  try {
    const url = `${QURAN_API_BASE}/verses/by_chapter/${chapterNumber}?fields=text_uthmani,juz_number,page_number,hizb_number,sajdah_number&per_page=300`;
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const payload = (await res.json()) as { verses?: MushafVerse[] };
    if (!Array.isArray(payload.verses) || payload.verses.length === 0) {
      throw new Error('empty_verses');
    }
    const cleanVerses: MushafVerse[] = payload.verses
      .filter((v) => v && typeof v.text_uthmani === 'string' && typeof v.verse_number === 'number')
      .map((v) => ({
        id: v.id,
        verse_number: v.verse_number,
        verse_key: v.verse_key,
        text_uthmani: v.text_uthmani,
        page_number: v.page_number,
        juz_number: v.juz_number,
        ...(typeof v.hizb_number === 'number' ? { hizb_number: v.hizb_number } : {}),
        ...(v.sajdah_number !== undefined ? { sajdah_number: v.sajdah_number } : {}),
      }));

    const chapterData: MushafChapterData = {
      chapterNumber,
      verses: cleanVerses,
      savedAt: Date.now(),
      source: CHAPTER_SOURCE_LABEL,
    };

    try {
      await db.mushafChapters.put(chapterData);
    } catch {
      // Ignore quota errors
    }

    return chapterData;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function getCachedMushafPage(pageNumber: number): Promise<MushafPageData | null> {
  try {
    const row = await db.mushafPages.get(pageNumber);
    return row ?? null;
  } catch {
    return null;
  }
}

export async function listOfflineMushafPages(): Promise<number[]> {
  try {
    const rows = await db.mushafPages.toArray();
    return rows.map((r) => r.pageNumber).sort((a, b) => a - b);
  } catch {
    return [];
  }
}

export async function fetchMushafPage(pageNumber: number): Promise<MushafPageData> {
  if (pageNumber < 1 || pageNumber > TOTAL_MUSHAF_PAGES) {
    throw new Error('invalid_page');
  }
  const cached = await getCachedMushafPage(pageNumber);
  if (cached && cached.verses.length > 0 && cached.verses[0]?.qpc_uthmani_hafs) {
    return cached;
  }

  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), 12_000);
  try {
    const url = `${QURAN_API_BASE}/verses/by_page/${pageNumber}?words=false&fields=qpc_uthmani_hafs,text_uthmani,chapter_id,juz_number,page_number,hizb_number,sajdah_number&per_page=50`;
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const payload = (await res.json()) as { verses?: MushafVerse[] };
    if (!Array.isArray(payload.verses) || payload.verses.length === 0) {
      throw new Error('empty_page');
    }
    const cleanVerses: MushafVerse[] = payload.verses
      .filter((v) => v && typeof v.text_uthmani === 'string' && typeof v.verse_number === 'number')
      .map((v) => {
        const parsedChapter =
          typeof v.chapter_id === 'number'
            ? v.chapter_id
            : Number(String(v.verse_key ?? '').split(':')[0]);
        return {
          id: v.id,
          verse_number: v.verse_number,
          verse_key: v.verse_key,
          ...(Number.isFinite(parsedChapter) && parsedChapter >= 1
            ? { chapter_id: parsedChapter }
            : {}),
          text_uthmani: v.text_uthmani,
          ...(typeof v.qpc_uthmani_hafs === 'string' && v.qpc_uthmani_hafs.length > 0
            ? { qpc_uthmani_hafs: v.qpc_uthmani_hafs }
            : {}),
          page_number: v.page_number,
          juz_number: v.juz_number,
          ...(typeof v.hizb_number === 'number' ? { hizb_number: v.hizb_number } : {}),
          ...(v.sajdah_number !== undefined ? { sajdah_number: v.sajdah_number } : {}),
        };
      });

    const pageData: MushafPageData = {
      pageNumber,
      verses: cleanVerses,
      savedAt: Date.now(),
      source: CHAPTER_SOURCE_LABEL,
    };

    try {
      await db.mushafPages.put(pageData);
    } catch {
      // Ignore quota errors
    }

    return pageData;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function fetchVerifiedChapterAudio(
  reciterId: number,
  chapterNumber: number,
): Promise<VerifiedChapterAudio | null> {
  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), 10_000);
  try {
    const res = await fetch(
      `${QURAN_API_BASE}/chapter_recitations/${reciterId}/${chapterNumber}?segments=true`,
      { signal: ctrl.signal },
    );
    if (!res.ok) return null;
    const payload = (await res.json()) as {
      audio_file?: {
        audio_url?: string;
        timestamps?: Array<{
          verse_key?: string;
          timestamp_from?: number;
          timestamp_to?: number;
        }>;
      };
    };
    const file = payload.audio_file;
    if (!file || !isSafeHttpsUrl(file.audio_url)) return null;

    const timings: AyahTiming[] = Array.isArray(file.timestamps)
      ? file.timestamps
          .filter(
            (t): t is { verse_key: string; timestamp_from: number; timestamp_to: number } =>
              typeof t.verse_key === 'string' &&
              typeof t.timestamp_from === 'number' &&
              typeof t.timestamp_to === 'number' &&
              t.timestamp_to > t.timestamp_from,
          )
          .map((t) => ({
            verseKey: t.verse_key,
            fromMs: t.timestamp_from,
            toMs: t.timestamp_to,
          }))
      : [];

    return {
      reciterId,
      chapterNumber,
      audioUrl: file.audio_url,
      timings,
    };
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}
