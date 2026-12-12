import { db } from '@/core/storage/db';
import {
  RecitersApiResponseSchema,
  RiwayatApiResponseSchema,
  isSafeHttpsUrl,
} from '@/core/validation/schemas';
import { getSurahName } from '@/data/surahs';
import type { DownloadRecord, Moshaf, Reciter, Riwayah } from '@/types/domain';

const API_BASE = 'https://mp3quran.net/api/v3';
export const OFFLINE_AUDIO_CACHE = 'quran-offline-audio-v1';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

const inflightRequests = new Map<string, Promise<unknown>>();
const inflightDownloads = new Map<string, Promise<DownloadRecord>>();

async function fetchJsonWithTimeout(url: string, timeoutMs = 10000): Promise<unknown> {
  const existing = inflightRequests.get(url);
  if (existing) return existing;

  const promise = (async () => {
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: ctrl.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } finally {
      window.clearTimeout(timer);
      inflightRequests.delete(url);
    }
  })();

  inflightRequests.set(url, promise);
  return promise;
}

export async function fetchRiwayat(): Promise<Riwayah[]> {
  const cacheKey = 'riwayat_ar';
  try {
    const cached = await db.apiCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      const parsed = RiwayatApiResponseSchema.safeParse({ riwayat: cached.data });
      if (parsed.success && parsed.data.riwayat) {
        return parsed.data.riwayat;
      }
    }
  } catch {
    // Ignore IndexedDB errors
  }

  const raw = await fetchJsonWithTimeout(`${API_BASE}/riwayat?language=ar`);
  const parsed = RiwayatApiResponseSchema.parse(raw);
  const list = parsed.riwayat ?? parsed.data ?? [];

  try {
    await db.apiCache.put({ key: cacheKey, data: list, expiresAt: Date.now() + CACHE_TTL_MS });
  } catch {
    // Ignore
  }

  return list;
}

export async function fetchReciters(riwayahId: number): Promise<Reciter[]> {
  const cacheKey = `reciters_ar_${riwayahId}`;
  try {
    const cached = await db.apiCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      const parsed = RecitersApiResponseSchema.safeParse({ reciters: cached.data });
      if (parsed.success && parsed.data.reciters) {
        return parsed.data.reciters;
      }
    }
  } catch {
    // Ignore
  }

  let raw: unknown;
  try {
    raw = await fetchJsonWithTimeout(`${API_BASE}/reciters?language=ar&riwayah_id=${riwayahId}`);
  } catch {
    raw = await fetchJsonWithTimeout(`${API_BASE}/reciters?language=ar&riwayat_id=${riwayahId}`);
  }

  const parsed = RecitersApiResponseSchema.parse(raw);
  const list = parsed.reciters ?? parsed.data ?? [];

  try {
    await db.apiCache.put({ key: cacheKey, data: list, expiresAt: Date.now() + CACHE_TTL_MS });
  } catch {
    // Ignore
  }

  return list;
}

export async function getAllCachedReciters(): Promise<Reciter[]> {
  try {
    const rows = await db.apiCache.where('key').startsWith('reciters_ar_').toArray();
    const seen = new Set<number>();
    const out: Reciter[] = [];
    for (const row of rows) {
      const parsed = RecitersApiResponseSchema.safeParse({ reciters: row.data });
      if (!parsed.success || !parsed.data.reciters) continue;
      for (const r of parsed.data.reciters) {
        if (!seen.has(r.id)) {
          seen.add(r.id);
          out.push(r);
        }
      }
    }
    return out;
  } catch {
    return [];
  }
}

export function pickPreferredMoshaf(reciter: Reciter): Moshaf | null {
  const list = reciter.moshaf;
  if (!list.length) return null;
  const full = list.find((m) => m.surah_list.split(',').filter(Boolean).length >= 110);
  return full ?? list[0] ?? null;
}

export function getMoshafSurahIds(moshaf: Moshaf | null): number[] {
  if (!moshaf || !moshaf.surah_list) {
    return Array.from({ length: 114 }, (_, i) => i + 1);
  }
  const ids = moshaf.surah_list
    .split(',')
    .map((s) => Number.parseInt(s.trim(), 10))
    .filter((n) => Number.isInteger(n) && n >= 1 && n <= 114);
  return ids.length > 0 ? ids : Array.from({ length: 114 }, (_, i) => i + 1);
}

export function buildSurahAudioUrl(moshaf: Moshaf | null, surahNumber: number): string {
  if (!moshaf || !moshaf.server) return '';
  const server = moshaf.server.replace(/\/+$/, '').replace(/^http:\/\//i, 'https://');
  const padded = String(surahNumber).padStart(3, '0');
  const candidate = `${server}/${padded}.mp3`;
  return isSafeHttpsUrl(candidate) ? candidate : '';
}

export async function listOfflineAudioUrls(): Promise<Set<string>> {
  if (typeof caches === 'undefined') return new Set();
  try {
    const cache = await caches.open(OFFLINE_AUDIO_CACHE);
    const keys = await cache.keys();
    return new Set(keys.map((req) => req.url));
  } catch {
    return new Set();
  }
}

function parseSurahFromUrl(url: string): number {
  const match = url.match(/\/(\d{3})\.mp3(?:\?.*)?$/i);
  if (!match?.[1]) return 1;
  const n = Number.parseInt(match[1], 10);
  return n >= 1 && n <= 114 ? n : 1;
}

export async function reconcileOfflineDownloads(): Promise<DownloadRecord[]> {
  const cacheUrls = await listOfflineAudioUrls();
  let dbRows: DownloadRecord[] = [];
  try {
    dbRows = await db.downloads.toArray();
  } catch {
    dbRows = [];
  }

  const dbMap = new Map(dbRows.map((r) => [r.url, r]));

  // Remove stale DB records missing from Cache Storage
  for (const row of dbRows) {
    if (!cacheUrls.has(row.url)) {
      try {
        await db.downloads.delete(row.url);
      } catch {
        // Ignore
      }
      dbMap.delete(row.url);
    }
  }

  // Backfill any V6/orphan cached MP3 URLs missing from IndexedDB
  for (const url of cacheUrls) {
    if (!dbMap.has(url)) {
      const surahNumber = parseSurahFromUrl(url);
      const record: DownloadRecord = {
        url,
        reciterId: 0,
        reciterName: 'تلاوة محفوظة',
        surahNumber,
        surahName: getSurahName(surahNumber),
        savedAt: Date.now(),
      };
      dbMap.set(url, record);
      try {
        await db.downloads.put(record);
      } catch {
        // Ignore
      }
    }
  }

  return Array.from(dbMap.values()).sort((a, b) => b.savedAt - a.savedAt);
}

export async function downloadSurahOffline(params: {
  url: string;
  reciterId: number;
  reciterName: string;
  surahNumber: number;
}): Promise<DownloadRecord> {
  if (!isSafeHttpsUrl(params.url)) {
    throw new Error('رابط التلاوة غير آمن.');
  }
  if (typeof caches === 'undefined') {
    throw new Error('المتصفح لا يدعم الحفظ دون اتصال.');
  }

  const existing = inflightDownloads.get(params.url);
  if (existing) return existing;

  const task = (async (): Promise<DownloadRecord> => {
    const res = await fetch(params.url);
    if (!res.ok) {
      throw new Error('تعذّر تنزيل التلاوة من الخادم.');
    }

    const expectedLen = Number(res.headers.get('content-length'));
    const blob = await res.blob();
    if (blob.size < 512) {
      throw new Error('الملف المنزّل غير مكتمل أو تالف.');
    }
    if (Number.isFinite(expectedLen) && expectedLen > 0 && blob.size < expectedLen) {
      throw new Error('انقطع التنزيل قبل اكتمال الملف.');
    }

    const verifiedResponse = new Response(blob, {
      status: 200,
      statusText: 'OK',
      headers: {
        'Content-Type': res.headers.get('content-type') || 'audio/mpeg',
        'Content-Length': String(blob.size),
      },
    });

    try {
      const cache = await caches.open(OFFLINE_AUDIO_CACHE);
      await cache.put(params.url, verifiedResponse);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'QuotaExceededError') {
        throw new Error('مساحة التخزين على الجهاز غير كافية لحفظ التلاوة.');
      }
      throw new Error('تعذّر حفظ التلاوة في ذاكرة الجهاز.');
    }

    const record: DownloadRecord = {
      url: params.url,
      reciterId: params.reciterId,
      reciterName: params.reciterName,
      surahNumber: params.surahNumber,
      surahName: getSurahName(params.surahNumber),
      savedAt: Date.now(),
      sizeBytes: blob.size,
    };

    try {
      await db.downloads.put(record);
    } catch {
      // Cache Storage succeeded; DB metadata optional
    }

    return record;
  })().finally(() => {
    inflightDownloads.delete(params.url);
  });

  inflightDownloads.set(params.url, task);
  return task;
}

export async function removeSurahOffline(url: string): Promise<void> {
  if (typeof caches !== 'undefined') {
    const cache = await caches.open(OFFLINE_AUDIO_CACHE);
    await cache.delete(url);
  }
  try {
    await db.downloads.delete(url);
  } catch {
    // Ignore
  }
}
