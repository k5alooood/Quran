import { db } from '@/core/storage/db';
import {
  RecitersApiResponseSchema,
  RiwayatApiResponseSchema,
  isSafeHttpsUrl,
} from '@/core/validation/schemas';
import { getSurahName } from '@/data/surahs';
import type { Moshaf, Reciter, Riwayah } from '@/types/domain';

const API_BASE = 'https://mp3quran.net/api/v3';
const OFFLINE_AUDIO_CACHE = 'quran-offline-audio-v1';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

const inflightRequests = new Map<string, Promise<unknown>>();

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

export async function downloadSurahOffline(params: {
  url: string;
  reciterId: number;
  reciterName: string;
  surahNumber: number;
}): Promise<boolean> {
  if (!isSafeHttpsUrl(params.url) || typeof caches === 'undefined') return false;
  const res = await fetch(params.url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const cache = await caches.open(OFFLINE_AUDIO_CACHE);
  await cache.put(params.url, res.clone());
  const contentLen = Number(res.headers.get('content-length'));
  try {
    await db.downloads.put({
      url: params.url,
      reciterId: params.reciterId,
      reciterName: params.reciterName,
      surahNumber: params.surahNumber,
      surahName: getSurahName(params.surahNumber),
      savedAt: Date.now(),
      ...(Number.isFinite(contentLen) && contentLen > 0 ? { sizeBytes: contentLen } : {}),
    });
  } catch {
    // Cache Storage succeeded; Dexie metadata optional
  }
  return true;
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
