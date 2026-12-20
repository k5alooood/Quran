import type { AppTab, AzkarPeriod } from '@/types/domain';
import { buildTabHref } from '@/utils/reciterSlugs';

export const HASH_TAB_MAP: Record<string, AppTab> = {
  '#home': 'home',
  '#radio': 'radio',
  '#stations': 'radio',
  '#recitations': 'recitations',
  '#reciters': 'recitations',
  '#recite': 'recitations',
  '#mushaf': 'mushaf',
  '#prayersection': 'prayer',
  '#prayer': 'prayer',
  '#azcard': 'azkar',
  '#azkar': 'azkar',
  '#tasbih': 'azkar',
  '#tbcard': 'azkar',
  '#khatma': 'khatma',
  '#calendar': 'calendar',
  '#downloads': 'downloads',
  '#playlists': 'playlists',
  '#history': 'history',
  '#favorites': 'favorites',
  '#stats': 'stats',
  '#car': 'car',
  '#car-mode': 'car',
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
  alexandria: 'الإسكندرية',
  minya: 'المنيا',
  makkah: 'مكة المكرمة',
  madinah: 'المدينة المنورة',
  riyadh: 'الرياض',
  kuwait: 'الكويت',
  doha: 'الدوحة',
  manama: 'المنامة',
  muscat: 'مسقط',
  amman: 'عمّان',
  jerusalem: 'القدس',
  beirut: 'بيروت',
  baghdad: 'بغداد',
  rabat: 'الرباط',
  algiers: 'الجزائر',
  tunis: 'تونس',
  istanbul: 'إسطنبول',
  london: 'لندن',
  paris: 'باريس',
  'new-york': 'نيويورك',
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

const VALID_AZKAR_PERIODS: readonly AzkarPeriod[] = [
  'morning',
  'evening',
  'sleep',
  'wakeup',
  'after-prayer',
  'quran-duas',
  'duas',
];

const KNOWN_RECITER_SLUGS = new Set(['al-hussary', 'abdul-basit', 'al-minshawi', 'al-afasy']);

export function normalizeAsciiDigits(input: string): string {
  return input
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

function parsePositiveIntInRange(raw: string | null, min: number, max: number): number | null {
  if (!raw) return null;
  const ascii = normalizeAsciiDigits(raw.trim());
  if (!/^\d{1,6}$/.test(ascii)) return null;
  const n = Number.parseInt(ascii, 10);
  if (!Number.isInteger(n) || n < min || n > max) return null;
  return n;
}

export interface ParsedRoute {
  tab: AppTab | null;
  unknownPath: boolean;
  stationId: string | null;
  cityName: string | null;
  surahNumber: number | null;
  reciterId: number | null;
  reciterSlug: string | null;
  timeSec: number | null;
  azkarPeriod: AzkarPeriod | null;
  openQibla: boolean;
  focusTasbih: boolean;
  verseNumber: number | null;
  canonicalPath: string;
}

export function parseRoute(pathname = '/', search = '', hash = ''): ParsedRoute {
  let stationId: string | null = null;
  let cityName: string | null = null;
  let surahNumber: number | null = null;
  let reciterId: number | null = null;
  let reciterSlug: string | null = null;
  let timeSec: number | null = null;
  let azkarPeriod: AzkarPeriod | null = null;
  let openQibla = false;
  let focusTasbih = false;
  let verseNumber: number | null = null;
  let pathTab: AppTab | null = null;
  let unknownPath = false;

  let decodedPath = pathname || '/';
  try {
    decodedPath = decodeURIComponent(decodedPath);
  } catch {
    // Keep raw pathname if percent-encoding is malformed
  }

  const cleanPath = decodedPath.replace(/\/+$/, '').toLowerCase();
  const segments = cleanPath.split('/').filter(Boolean);
  const first = segments[0];
  const second = segments[1];
  const hasExtraSegments = segments.length > 2;

  if (!first || first === 'index.html') {
    pathTab = null; // Root falls back to 'home' or hashTab
  } else if (first === 'radio') {
    if (segments.length === 1) {
      pathTab = 'radio';
    } else if (segments.length === 2 && second && STATION_SLUG_MAP[second]) {
      pathTab = 'radio';
      stationId = STATION_SLUG_MAP[second]!;
    } else {
      unknownPath = true;
    }
  } else if (first === 'reciters' || first === 'recitations') {
    pathTab = 'recitations';
    if (segments.length === 2 && second) {
      if (KNOWN_RECITER_SLUGS.has(second)) {
        reciterSlug = second;
      } else {
        const parsedId = parsePositiveIntInRange(second, 1, 999999);
        if (parsedId !== null) reciterId = parsedId;
        else unknownPath = true;
      }
    } else if (hasExtraSegments) {
      unknownPath = true;
    }
  } else if (first === 'surah') {
    pathTab = 'mushaf';
    if (segments.length === 2 && second) {
      if (SURAH_SLUG_MAP[second]) {
        surahNumber = SURAH_SLUG_MAP[second]!;
      } else {
        const n = parsePositiveIntInRange(second, 1, 114);
        if (n !== null) surahNumber = n;
        else unknownPath = true;
      }
    } else if (hasExtraSegments) {
      unknownPath = true;
    }
  } else if (first === 'prayer-times') {
    pathTab = 'prayer';
    if (segments.length === 2 && second) {
      if (CITY_SLUG_MAP[second]) {
        cityName = CITY_SLUG_MAP[second]!;
      } else {
        unknownPath = true;
      }
    } else if (hasExtraSegments) {
      unknownPath = true;
    }
  } else if (first === 'azkar') {
    pathTab = 'azkar';
    if (segments.length === 2 && second) {
      if (VALID_AZKAR_PERIODS.includes(second as AzkarPeriod)) {
        azkarPeriod = second as AzkarPeriod;
      } else {
        unknownPath = true;
      }
    } else if (hasExtraSegments) {
      unknownPath = true;
    }
  } else if (first === 'qibla' && segments.length === 1) {
    pathTab = 'prayer';
    openQibla = true;
  } else if (first === 'tasbih' && segments.length === 1) {
    pathTab = 'azkar';
    focusTasbih = true;
  } else if (first === 'mushaf' && segments.length === 1) {
    pathTab = 'mushaf';
  } else if (first === 'khatma' && segments.length === 1) {
    pathTab = 'khatma';
  } else if (first === 'calendar' && segments.length === 1) {
    pathTab = 'calendar';
  } else if (first === 'downloads' && segments.length === 1) {
    pathTab = 'downloads';
  } else if (first === 'playlists' && segments.length === 1) {
    pathTab = 'playlists';
  } else if (first === 'history' && segments.length === 1) {
    pathTab = 'history';
  } else if (first === 'favorites' && segments.length === 1) {
    pathTab = 'favorites';
  } else if (first === 'stats' && segments.length === 1) {
    pathTab = 'stats';
  } else if (first === 'car-mode' && segments.length === 1) {
    pathTab = 'car';
  } else if (first === 'settings' && segments.length === 1) {
    pathTab = 'settings';
  } else if (
    segments.length === 1 &&
    (first === 'about' ||
      first === 'privacy' ||
      first === 'sources' ||
      first === 'faq' ||
      first === 'contact')
  ) {
    pathTab = first;
  } else {
    unknownPath = true;
  }

  const normalizedHash = hash.trim().toLowerCase();
  const hashTab = HASH_TAB_MAP[normalizedHash] ?? null;
  if (normalizedHash === '#tasbih' || normalizedHash === '#tbcard') {
    focusTasbih = true;
  }

  // Decide tab before interpreting ambiguous `?s=` param:
  // Inside Mushaf context, `s` means surah number. Everywhere else, `s` means station ID!
  const effectiveTab = hashTab ?? (unknownPath ? 'not-found' : pathTab);
  const isMushafContext = effectiveTab === 'mushaf';

  try {
    const params = new URLSearchParams(search);
    const rawS = params.get('s')?.trim();
    if (rawS) {
      if (isMushafContext) {
        const surahFromS = parsePositiveIntInRange(rawS, 1, 114);
        if (surahFromS !== null) surahNumber = surahFromS;
      } else if (/^[a-z0-9_-]{1,40}$/i.test(rawS)) {
        stationId = rawS;
      }
    }

    const rawSurah = params.get('surah');
    const surahParam = parsePositiveIntInRange(rawSurah, 1, 114);
    if (surahParam !== null) surahNumber = surahParam;

    const rawReciter = params.get('reciter');
    const reciterParam = parsePositiveIntInRange(rawReciter, 1, 999999);
    if (reciterParam !== null) reciterId = reciterParam;

    const rawTime = params.get('t');
    const timeParam = parsePositiveIntInRange(rawTime, 0, 86400);
    if (timeParam !== null) timeSec = timeParam;

    // Accept up to 999 here so invalid ayahs like 1:8 or 2:287 pass through to explicit rejection (never silently dropped)
    const rawAyah = params.get('ayah');
    const ayahParam = parsePositiveIntInRange(rawAyah, 1, 999);
    if (ayahParam !== null) verseNumber = ayahParam;
  } catch {
    // Ignore malformed query string
  }

  const canonicalPath =
    effectiveTab && effectiveTab !== 'not-found'
      ? buildTabHref(effectiveTab, azkarPeriod ? { azkarPeriod } : undefined)
      : '/';

  return {
    tab: effectiveTab,
    unknownPath: unknownPath && !hashTab,
    stationId,
    cityName,
    surahNumber,
    reciterId,
    reciterSlug,
    timeSec,
    azkarPeriod,
    openQibla,
    focusTasbih,
    verseNumber,
    canonicalPath,
  };
}

export function buildUrl(opts: {
  tab: AppTab;
  azkarPeriod?: AzkarPeriod;
  stationId?: string;
  surahNumber?: number;
  verseNumber?: number;
  reciterId?: number;
  timeSec?: number;
}): string {
  if (opts.tab === 'mushaf' && opts.surahNumber) {
    const params = new URLSearchParams();
    params.set('s', String(opts.surahNumber));
    if (opts.verseNumber && opts.verseNumber >= 1) {
      params.set('ayah', String(opts.verseNumber));
    }
    return `/mushaf/?${params.toString()}`;
  }
  if (opts.tab === 'recitations' && (opts.reciterId || opts.surahNumber)) {
    const params = new URLSearchParams();
    if (opts.reciterId) params.set('reciter', String(opts.reciterId));
    if (opts.surahNumber) params.set('surah', String(opts.surahNumber));
    if (opts.timeSec && opts.timeSec >= 1) params.set('t', String(Math.floor(opts.timeSec)));
    return `/reciters/?${params.toString()}`;
  }
  if (opts.stationId && (opts.tab === 'home' || opts.tab === 'radio')) {
    return `/?s=${encodeURIComponent(opts.stationId)}`;
  }
  if (opts.tab === 'not-found') return '/';
  return buildTabHref(opts.tab, opts.azkarPeriod ? { azkarPeriod: opts.azkarPeriod } : undefined);
}

/**
 * Updates browser URL safely without open redirects or spamming history.
 * - pushState for explicit user navigation
 * - replaceState for normalization / in-place updates
 */
export function navigateToUrl(href: string, options?: { replace?: boolean }): void {
  if (typeof window === 'undefined') return;
  // Security: strictly allow same-origin relative paths only
  if (!href.startsWith('/') || href.startsWith('//')) return;
  const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (current === href) return;
  if (options?.replace) {
    window.history.replaceState(null, '', href);
  } else {
    window.history.pushState(null, '', href);
  }
}
