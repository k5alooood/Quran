import type { AppTab } from '@/types/domain';

const HASH_TAB_MAP: Record<string, AppTab> = {
  '#home': 'home',
  '#radio': 'radio',
  '#stations': 'radio',
  '#recitations': 'recitations',
  '#recite': 'recitations',
  '#prayersection': 'prayer',
  '#prayer': 'prayer',
  '#azcard': 'azkar',
  '#azkar': 'azkar',
  '#tasbih': 'azkar',
  '#tbcard': 'azkar',
  '#favorites': 'favorites',
  '#settings': 'settings',
};

export interface ParsedDeepLink {
  tab: AppTab | null;
  stationId: string | null;
}

export function parseDeepLink(search: string, hash: string): ParsedDeepLink {
  let stationId: string | null = null;
  try {
    const params = new URLSearchParams(search);
    const rawS = params.get('s')?.trim();
    if (rawS && /^[a-z0-9_-]{1,40}$/i.test(rawS)) {
      stationId = rawS;
    }
  } catch {
    stationId = null;
  }

  const normalizedHash = hash.trim().toLowerCase();
  const tab = HASH_TAB_MAP[normalizedHash] ?? null;
  return { tab, stationId };
}
