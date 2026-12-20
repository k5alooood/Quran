import { describe, expect, it } from 'vitest';
import {
  bumpLocationEpoch,
  getLocationEpoch,
  isLocationUnresolved,
  MAKKAH_FALLBACK,
} from '@/services/locationService';
import { parseDeepLink } from '@/utils/deepLink';
import {
  buildAyahShareUrl,
  buildRecitationShareUrl,
  buildStationShareUrl,
} from '@/utils/shareHelper';
import { isValidUserBackup } from '@/utils/userDataBackup';

describe('V8.0 Routing, Location Guard, Share & Backup', () => {
  it('parses clean SEO routes and legacy deep links accurately', () => {
    expect(parseDeepLink('', '', '/radio/egypt/')).toMatchObject({
      tab: 'radio',
      stationId: 'eg',
    });
    expect(parseDeepLink('', '', '/prayer-times/dubai/')).toMatchObject({
      tab: 'prayer',
      cityName: 'دبي',
    });
    expect(parseDeepLink('', '', '/surah/al-kahf/')).toMatchObject({
      tab: 'mushaf',
      surahNumber: 18,
    });
    expect(parseDeepLink('', '', '/azkar/evening/')).toMatchObject({
      tab: 'azkar',
      azkarPeriod: 'evening',
    });
    expect(parseDeepLink('', '', '/qibla/')).toMatchObject({
      tab: 'prayer',
      openQibla: true,
    });
    expect(parseDeepLink('', '', '/privacy/')).toMatchObject({ tab: 'privacy' });
    expect(parseDeepLink('?reciter=7&surah=18&t=120', '#recitations')).toMatchObject({
      tab: 'recitations',
      reciterId: 7,
      surahNumber: 18,
      timeSec: 120,
    });
  });

  it('flags fallback location as unresolved and increments epoch on explicit selection', () => {
    expect(isLocationUnresolved(null)).toBe(true);
    expect(isLocationUnresolved(MAKKAH_FALLBACK)).toBe(true);
    expect(isLocationUnresolved({ ...MAKKAH_FALLBACK, src: 'manual' })).toBe(false);

    const before = getLocationEpoch();
    bumpLocationEpoch();
    expect(getLocationEpoch()).toBe(before + 1);
  });

  it('builds safe share URLs without unwanted autoplay flags', () => {
    expect(buildStationShareUrl('eg')).toBe('https://qurankareem.live/?s=eg');
    expect(buildRecitationShareUrl(7, 18, 95)).toBe(
      'https://qurankareem.live/?reciter=7&surah=18&t=95#recitations',
    );
    expect(buildAyahShareUrl(2, 255)).toBe('https://qurankareem.live/?surah=2&ayah=255#mushaf');
  });

  it('validates exported user backup format strictly', () => {
    expect(isValidUserBackup(null)).toBe(false);
    expect(isValidUserBackup({ app: 'other', schemaVersion: 8 })).toBe(false);
    expect(
      isValidUserBackup({
        schemaVersion: 8,
        exportedAt: new Date().toISOString(),
        app: 'qurankareem.live',
        preferences: { theme: 'dark', themeMode: 'system', volume: 25, muted: false },
        favorites: ['eg'],
        tasbeehCount: 33,
        tasbeehTarget: 99,
        azkarProgress: {
          morning: {},
          evening: {},
          sleep: {},
          wakeup: {},
          'after-prayer': {},
          'quran-duas': {},
          duas: {},
        },
        history: [],
        playlists: [],
        mushafBookmarks: [],
        mushafPosition: { chapterNumber: 1, verseNumber: 1, updatedAt: 0 },
      }),
    ).toBe(true);
  });
});
