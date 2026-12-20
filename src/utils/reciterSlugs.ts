import type { AppTab, AzkarPeriod, Reciter } from '@/types/domain';
import { normalizeArabic } from '@/utils/arabic';

export interface ReciterSlugMapping {
  readonly slug: string;
  readonly nameAr: string;
  /** Verified MP3Quran API v3 canonical IDs — NEVER mix with Quran.com chapter_recitations IDs */
  readonly mp3QuranIds: readonly number[];
  readonly searchAliases: readonly string[];
}

export const RECITER_SLUGS: readonly ReciterSlugMapping[] = [
  {
    slug: 'al-hussary',
    nameAr: 'محمود خليل الحصري',
    mp3QuranIds: [118],
    searchAliases: ['محمود خليل الحصري', 'الحصري', 'hussary'],
  },
  {
    slug: 'abdul-basit',
    nameAr: 'عبد الباسط عبد الصمد',
    mp3QuranIds: [51, 52, 53],
    searchAliases: ['عبد الباسط عبد الصمد', 'عبدالباسط عبدالصمد', 'abdul basit'],
  },
  {
    slug: 'al-minshawi',
    nameAr: 'محمد صديق المنشاوي',
    mp3QuranIds: [112, 113],
    searchAliases: ['محمد صديق المنشاوي', 'المنشاوي', 'minshawi'],
  },
  {
    slug: 'al-afasy',
    nameAr: 'مشاري راشد العفاسي',
    mp3QuranIds: [123],
    searchAliases: ['مشاري راشد العفاسي', 'مشاري العفاسي', 'العفاسي', 'afasy'],
  },
];

export function getReciterSlugMapping(slug: string): ReciterSlugMapping | null {
  const clean = slug.trim().toLowerCase();
  return RECITER_SLUGS.find((r) => r.slug === clean) ?? null;
}

/**
 * Matches a slug or MP3Quran numeric ID across the FULL reciters list
 * (never truncated to the first 60 displayed cards).
 */
export function findReciterBySlugOrId(
  reciters: readonly Reciter[],
  options: { slug?: string | null; reciterId?: number | null },
): Reciter | null {
  if (options.reciterId && Number.isInteger(options.reciterId) && options.reciterId > 0) {
    const byId = reciters.find((r) => r.id === options.reciterId);
    if (byId) return byId;
  }

  if (!options.slug) return null;
  const mapping = getReciterSlugMapping(options.slug);
  if (!mapping) return null;

  // Prefer normalized name match first so provider ID shifts can never pick the wrong reciter
  for (const alias of mapping.searchAliases) {
    const normAlias = normalizeArabic(alias);
    const matched = reciters.find((r) => normalizeArabic(r.name).includes(normAlias));
    if (matched) return matched;
  }

  // Fallback to known MP3Quran v3 ID only if name aliases didn't match
  for (const id of mapping.mp3QuranIds) {
    const byKnownId = reciters.find((r) => r.id === id);
    if (byKnownId) return byKnownId;
  }

  return null;
}

export function buildTabHref(tab: AppTab, opts?: { azkarPeriod?: AzkarPeriod }): string {
  switch (tab) {
    case 'home':
      return '/';
    case 'radio':
      return '/radio/';
    case 'recitations':
      return '/reciters/';
    case 'mushaf':
      return '/mushaf/';
    case 'prayer':
      return '/prayer-times/';
    case 'azkar':
      return opts?.azkarPeriod ? `/azkar/${opts.azkarPeriod}/` : '/azkar/';
    case 'khatma':
      return '/khatma/';
    case 'calendar':
      return '/calendar/';
    case 'downloads':
      return '/downloads/';
    case 'playlists':
      return '/playlists/';
    case 'history':
      return '/history/';
    case 'favorites':
      return '/favorites/';
    case 'stats':
      return '/stats/';
    case 'car':
      return '/car-mode/';
    case 'settings':
      return '/settings/';
    case 'about':
      return '/about/';
    case 'privacy':
      return '/privacy/';
    case 'sources':
      return '/sources/';
    case 'faq':
      return '/faq/';
    case 'contact':
      return '/contact/';
    case 'not-found':
      return '/';
  }
}
