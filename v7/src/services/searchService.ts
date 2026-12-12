import { normalizeArabic } from '@/utils/arabic';
import type { RadioStation, Reciter, Surah } from '@/types/domain';

export type SearchResultItem =
  | { type: 'station'; station: RadioStation; score: number }
  | { type: 'surah'; surah: Surah; score: number }
  | { type: 'reciter'; reciter: Reciter; score: number };

function damerauLevenshteinOne(a: string, b: string): boolean {
  if (a === b) return true;
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > 1) return false;
  let diffs = 0;
  let i = 0;
  let j = 0;
  while (i < la && j < lb) {
    if (a[i] === b[j]) {
      i++;
      j++;
    } else {
      diffs++;
      if (diffs > 1) return false;
      if (la > lb) i++;
      else if (lb > la) j++;
      else {
        i++;
        j++;
      }
    }
  }
  if (i < la || j < lb) diffs++;
  return diffs <= 1;
}

function scoreTextMatch(normTarget: string, normQuery: string): number {
  if (!normQuery) return 10;
  if (normTarget === normQuery) return 100;
  if (normTarget.startsWith(normQuery)) return 85;
  const tokens = normTarget.split(/\s+/);
  for (const token of tokens) {
    if (token.startsWith(normQuery)) return 75;
  }
  if (normTarget.includes(normQuery)) return 60;
  if (normQuery.length >= 3) {
    for (const token of tokens) {
      if (
        token.length >= 3 &&
        damerauLevenshteinOne(token.slice(0, normQuery.length + 1), normQuery)
      ) {
        return 35;
      }
    }
  }
  return 0;
}

export interface SearchIndexInput {
  stations: readonly RadioStation[];
  surahs: readonly Surah[];
  reciters: readonly Reciter[];
}

export function searchUnified(
  query: string,
  input: SearchIndexInput,
  limits = { stations: 6, surahs: 8, reciters: 6 },
): {
  stations: RadioStation[];
  surahs: Surah[];
  reciters: Reciter[];
} {
  const normQ = normalizeArabic(query);

  if (!normQ) {
    return {
      stations: input.stations.slice(0, 5),
      surahs: input.surahs.slice(0, 5),
      reciters: input.reciters.slice(0, 4),
    };
  }

  const matchedStations = input.stations
    .map((station) => {
      const nameScore = scoreTextMatch(normalizeArabic(station.name), normQ);
      const catScore = scoreTextMatch(normalizeArabic(station.cat), normQ) * 0.6;
      const score = Math.max(nameScore, catScore);
      return { station, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limits.stations)
    .map((x) => x.station);

  const matchedSurahs = input.surahs
    .map((surah) => {
      if (String(surah.number) === normQ) {
        return { surah, score: 100 };
      }
      const score = scoreTextMatch(normalizeArabic(surah.name), normQ);
      return { surah, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.surah.number - b.surah.number)
    .slice(0, limits.surahs)
    .map((x) => x.surah);

  const matchedReciters = input.reciters
    .map((reciter) => ({
      reciter,
      score: scoreTextMatch(normalizeArabic(reciter.name), normQ),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limits.reciters)
    .map((x) => x.reciter);

  return {
    stations: matchedStations,
    surahs: matchedSurahs,
    reciters: matchedReciters,
  };
}
