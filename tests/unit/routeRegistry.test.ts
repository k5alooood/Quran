import { describe, expect, it } from 'vitest';
import { buildUrl, parseRoute } from '@/routing/routeRegistry';
import { findReciterBySlugOrId } from '@/utils/reciterSlugs';
import {
  buildAyahShareUrl,
  buildRecitationShareUrl,
  buildStationShareUrl,
} from '@/utils/shareHelper';
import type { Reciter } from '@/types/domain';

describe('B01 — Unified route registry, canonical URLs & reciter slugs', () => {
  it('distinguishes ?s= as surah inside /mushaf/ and as station ID elsewhere', () => {
    expect(parseRoute('/mushaf/', '?s=2&ayah=255')).toMatchObject({
      tab: 'mushaf',
      surahNumber: 2,
      verseNumber: 255,
      stationId: null,
      unknownPath: false,
    });
    // Arabic digits supported
    expect(parseRoute('/mushaf/', '?s=٢&ayah=٢٥٥')).toMatchObject({
      tab: 'mushaf',
      surahNumber: 2,
      verseNumber: 255,
    });
    expect(parseRoute('/', '?s=eg')).toMatchObject({
      stationId: 'eg',
      surahNumber: null,
    });
    expect(parseRoute('/', '?s=ad')).toMatchObject({
      stationId: 'ad',
      surahNumber: null,
    });
    // Legacy V8 hash deep link compatibility
    expect(parseRoute('/', '?surah=2&ayah=255', '#mushaf')).toMatchObject({
      tab: 'mushaf',
      surahNumber: 2,
      verseNumber: 255,
    });
    // /recitations/ alias maps to recitations tab
    expect(parseRoute('/recitations/')).toMatchObject({
      tab: 'recitations',
      unknownPath: false,
    });
    // /tasbih/ opens azkar with focusTasbih=true
    expect(parseRoute('/tasbih/')).toMatchObject({
      tab: 'azkar',
      focusTasbih: true,
    });
    // /qibla/ opens Qibla dialog
    expect(parseRoute('/qibla/')).toMatchObject({
      tab: 'prayer',
      openQibla: true,
    });
    // Truly unknown route returns not-found
    expect(parseRoute('/this-does-not-exist/')).toMatchObject({
      tab: 'not-found',
      unknownPath: true,
    });
  });

  it('builds canonical URLs cleanly without open redirects', () => {
    expect(buildUrl({ tab: 'mushaf', surahNumber: 2, verseNumber: 255 })).toBe(
      '/mushaf/?s=2&ayah=255',
    );
    expect(buildUrl({ tab: 'recitations', reciterId: 118, surahNumber: 18, timeSec: 95 })).toBe(
      '/reciters/?reciter=118&surah=18&t=95',
    );
    expect(buildAyahShareUrl(2, 255)).toBe('https://qurankareem.live/mushaf/?s=2&ayah=255');
    expect(buildRecitationShareUrl(118, 18, 95)).toBe(
      'https://qurankareem.live/reciters/?reciter=118&surah=18&t=95',
    );
    expect(buildStationShareUrl('eg')).toBe('https://qurankareem.live/?s=eg');
  });

  it('resolves reciter slugs even beyond the first 60 reciters', () => {
    const dummy: Reciter[] = Array.from({ length: 85 }, (_, i) => ({
      id: i + 1,
      name: `قارئ رقم ${i + 1}`,
      moshaf: [],
    }));
    dummy.push({
      id: 118,
      name: 'محمود خليل الحصري',
      moshaf: [],
    });
    const matched = findReciterBySlugOrId(dummy, { slug: 'al-hussary' });
    expect(matched?.id).toBe(118);
    expect(matched?.name).toBe('محمود خليل الحصري');
  });
});
