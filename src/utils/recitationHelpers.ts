import type { Moshaf, Reciter } from '@/types/domain';
import { isSafeHttpsUrl } from '@/utils/urlSafety';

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
