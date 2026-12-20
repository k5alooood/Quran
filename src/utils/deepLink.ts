import type { AppTab, AzkarPeriod } from '@/types/domain';

const HASH_TAB_MAP: Record<string, AppTab> = {
  '#home': 'home',
  '#radio': 'radio',
  '#stations': 'radio',
  '#recitations': 'recitations',
  '#recite': 'recitations',
  '#mushaf': 'mushaf',
  '#prayersection': 'prayer',
  '#prayer': 'prayer',
  '#azcard': 'azkar',
  '#azkar': 'azkar',
  '#tasbih': 'azkar',
  '#tbcard': 'azkar',
  '#downloads': 'downloads',
  '#playlists': 'playlists',
  '#history': 'history',
  '#favorites': 'favorites',
  '#settings': 'settings',
  '#about': 'about',
  '#privacy': 'privacy',
  '#sources': 'sources',
  '#faq': 'faq',
  '#contact': 'contact',
};

const STATION_SLUG_MAP: Record<string, string> = {
  egypt: 'eg',
  cairo: 'eg',
  'abu-dhabi': 'ad',
  sharjah: 'shj',
  'saudi-arabia': 'sau',
};

const CITY_SLUG_MAP: Record<string, string> = {
  dubai: 'دبي',
  'abu-dhabi': 'أبوظبي',
  sharjah: 'الشارقة',
  cairo: 'القاهرة',
  minya: 'المنيا',
  makkah: 'مكة المكرمة',
  madinah: 'المدينة المنورة',
  riyadh: 'الرياض',
  kuwait: 'الكويت',
  doha: 'الدوحة',
  manama: 'المنامة',
  muscat: 'مسقط',
};

const SURAH_SLUG_MAP: Record<string, number> = {
  'al-fatihah': 1,
  'al-baqarah': 2,
  'al-kahf': 18,
  yasin: 36,
  'ar-rahman': 55,
  'al-mulk': 67,
  'al-ikhlas': 112,
};

export interface ParsedDeepLink {
  tab: AppTab | null;
  stationId: string | null;
  cityName: string | null;
  surahNumber: number | null;
  reciterId: number | null;
  timeSec: number | null;
  azkarPeriod: AzkarPeriod | null;
  openQibla: boolean;
  verseNumber: number | null;
}

export function parseDeepLink(search: string, hash: string, pathname = ''): ParsedDeepLink {
  let stationId: string | null = null;
  let cityName: string | null = null;
  let surahNumber: number | null = null;
  let reciterId: number | null = null;
  let timeSec: number | null = null;
  let azkarPeriod: AzkarPeriod | null = null;
  let openQibla = false;
  let verseNumber: number | null = null;
  let pathTab: AppTab | null = null;

  const cleanPath = pathname.replace(/\/+$/, '').toLowerCase();
  const segments = cleanPath.split('/').filter(Boolean);
  const first = segments[0];
  const second = segments[1];

  if (first === 'radio') {
    pathTab = 'radio';
    if (second && STATION_SLUG_MAP[second]) {
      stationId = STATION_SLUG_MAP[second]!;
    }
  } else if (first === 'reciters') {
    pathTab = 'recitations';
  } else if (first === 'surah') {
    pathTab = 'mushaf';
    if (second) {
      if (SURAH_SLUG_MAP[second]) {
        surahNumber = SURAH_SLUG_MAP[second]!;
      } else if (/^\d+$/.test(second)) {
        const n = Number.parseInt(second, 10);
        if (n >= 1 && n <= 114) surahNumber = n;
      }
    }
  } else if (first === 'prayer-times') {
    pathTab = 'prayer';
    if (second && CITY_SLUG_MAP[second]) {
      cityName = CITY_SLUG_MAP[second]!;
    }
  } else if (first === 'azkar') {
    pathTab = 'azkar';
    if (second === 'morning') azkarPeriod = 'morning';
    else if (second === 'evening') azkarPeriod = 'evening';
    else if (second === 'sleep') azkarPeriod = 'sleep';
  } else if (first === 'qibla') {
    pathTab = 'prayer';
    openQibla = true;
  } else if (first === 'tasbih') {
    pathTab = 'azkar';
  } else if (first === 'mushaf') {
    pathTab = 'mushaf';
  } else if (first === 'downloads') {
    pathTab = 'downloads';
  } else if (first === 'playlists') {
    pathTab = 'playlists';
  } else if (first === 'history') {
    pathTab = 'history';
  } else if (
    first === 'about' ||
    first === 'privacy' ||
    first === 'sources' ||
    first === 'faq' ||
    first === 'contact'
  ) {
    pathTab = first;
  }

  try {
    const params = new URLSearchParams(search);
    const rawS = params.get('s')?.trim();
    if (rawS && /^[a-z0-9_-]{1,40}$/i.test(rawS)) {
      stationId = rawS;
    }
    const rawSurah = params.get('surah')?.trim();
    if (rawSurah && /^\d{1,3}$/.test(rawSurah)) {
      const n = Number.parseInt(rawSurah, 10);
      if (n >= 1 && n <= 114) surahNumber = n;
    }
    const rawReciter = params.get('reciter')?.trim();
    if (rawReciter && /^\d{1,6}$/.test(rawReciter)) {
      const n = Number.parseInt(rawReciter, 10);
      if (n > 0) reciterId = n;
    }
    const rawTime = params.get('t')?.trim();
    if (rawTime && /^\d{1,6}$/.test(rawTime)) {
      const n = Number.parseInt(rawTime, 10);
      if (n >= 0) timeSec = n;
    }
    const rawAyah = params.get('ayah')?.trim();
    if (rawAyah && /^\d{1,3}$/.test(rawAyah)) {
      const n = Number.parseInt(rawAyah, 10);
      if (n >= 1 && n <= 286) verseNumber = n;
    }
  } catch {
    // Ignore malformed search strings
  }

  const normalizedHash = hash.trim().toLowerCase();
  const hashTab = HASH_TAB_MAP[normalizedHash] ?? null;

  return {
    tab: hashTab ?? pathTab,
    stationId,
    cityName,
    surahNumber,
    reciterId,
    timeSec,
    azkarPeriod,
    openQibla,
    verseNumber,
  };
}
