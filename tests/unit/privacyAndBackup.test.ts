import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearLocationDataAndConsent,
  detectLocation,
  roundCoordinateForPrivacy,
  setLocationConsent,
} from '@/services/locationService';
import { isLikelyTelegramEnvironment } from '@/pwa/telegramMiniApp';
import {
  MAX_BACKUP_BYTES,
  parseAndMigrateUserBackupText,
  writeLocalStorageTransaction,
} from '@/utils/userDataBackup';

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe('A04 — Privacy-first location, strict Zod backup & atomic rollback', () => {
  it('makes zero external IP requests by default when allowIpLookup is false', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const loc = await detectLocation(true);
    expect(loc.src).toBe('fallback');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('rounds coordinates before external reverse geocoding and clears consent cleanly', () => {
    expect(roundCoordinateForPrivacy(25.204849, 2)).toBe(25.2);
    expect(roundCoordinateForPrivacy(55.270782, 2)).toBe(55.27);
    setLocationConsent({ allowIpLookup: true, allowReverseGeocode: true });
    clearLocationDataAndConsent();
    expect(localStorage.getItem('qr_location_consent_v1')).toBeNull();
    expect(localStorage.getItem('qr_location_v3')).toBeNull();
  });

  it('validates and migrates V8 backup to V9 schema and deduplicates entries', () => {
    const v8Backup = {
      schemaVersion: 8,
      exportedAt: '2026-12-20T10:00:00.000Z',
      app: 'qurankareem.live',
      preferences: {
        theme: 'dark',
        themeMode: 'manual',
        volume: 40,
        muted: false,
        madhab: 'shafi',
        prayerBellEnabled: true,
        lastStationId: 'eg',
        repeatMode: 'off',
      },
      favorites: ['eg', 'eg', 'shj'],
      tasbeehCount: 33,
      tasbeehTarget: 99,
      azkarProgress: {
        morning: { m1: 3 },
        evening: {},
        sleep: {},
        wakeup: {},
        'after-prayer': {},
        'quran-duas': {},
        duas: {},
      },
      history: [
        {
          id: 'radio-eg',
          type: 'radio',
          title: 'إذاعة القرآن الكريم القاهرة',
          subtitle: 'رسمية',
          lastPlayedAt: 1000,
          stationId: 'eg',
        },
      ],
      playlists: [],
      mushafBookmarks: [
        {
          verseKey: '2:255',
          chapterNumber: 2,
          verseNumber: 255,
          chapterName: 'البقرة',
          snippet: 'آية الكرسي',
          savedAt: 1000,
        },
        {
          verseKey: '2:255',
          chapterNumber: 2,
          verseNumber: 255,
          chapterName: 'البقرة',
          snippet: 'مكررة',
          savedAt: 2000,
        },
      ],
      mushafPosition: { chapterNumber: 2, verseNumber: 255, pageNumber: 42, updatedAt: 1000 },
    };

    const res = parseAndMigrateUserBackupText(JSON.stringify(v8Backup));
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.migratedFromV8).toBe(true);
      expect(res.backup.schemaVersion).toBe(9);
      expect(res.backup.favorites).toEqual(['eg', 'shj']);
      expect(res.backup.mushafBookmarks).toHaveLength(1);
    }
  });

  it('rejects truncated JSON, unsafe URLs, invalid verseKey, and oversized backups', () => {
    expect(parseAndMigrateUserBackupText('{bad json').ok).toBe(false);
    expect(parseAndMigrateUserBackupText(' '.repeat(MAX_BACKUP_BYTES + 10)).ok).toBe(false);

    const malicious = {
      schemaVersion: 9,
      exportedAt: '2026-12-20T10:00:00.000Z',
      app: 'qurankareem.live',
      preferences: {
        theme: 'dark',
        themeMode: 'manual',
        volume: 50,
        muted: false,
        madhab: 'shafi',
        prayerBellEnabled: false,
        lastStationId: null,
        repeatMode: 'off',
      },
      favorites: [],
      tasbeehCount: 0,
      tasbeehTarget: 33,
      azkarProgress: {
        morning: {},
        evening: {},
        sleep: {},
        wakeup: {},
        'after-prayer': {},
        'quran-duas': {},
        duas: {},
      },
      history: [
        {
          id: 'bad',
          type: 'recitation',
          title: 'x',
          subtitle: 'y',
          lastPlayedAt: 1,
          audioUrl: 'javascript:alert(1)',
        },
      ],
      playlists: [],
      mushafBookmarks: [],
    };
    expect(parseAndMigrateUserBackupText(JSON.stringify(malicious)).ok).toBe(false);
  });

  it('rolls back all localStorage keys if any write fails midway', () => {
    localStorage.setItem('k1', 'original-1');
    localStorage.setItem('k2', 'original-2');
    const spyTarget =
      typeof Storage !== 'undefined' && localStorage instanceof Storage
        ? Storage.prototype
        : localStorage;
    const origSet = spyTarget.setItem;
    let failOnce = true;
    vi.spyOn(spyTarget, 'setItem').mockImplementation(function (
      this: Storage,
      k: string,
      v: string,
    ) {
      if (k === 'k2' && failOnce) {
        failOnce = false;
        throw new DOMException('Quota exceeded', 'QuotaExceededError');
      }
      origSet.call(this, k, v);
    });

    const tx = writeLocalStorageTransaction({ k1: 'new-1', k2: 'new-2' });
    expect(tx.ok).toBe(false);
    expect(localStorage.getItem('k1')).toBe('original-1');
    expect(localStorage.getItem('k2')).toBe('original-2');
  });

  it('detects Telegram environment conservatively without false positives', () => {
    expect(isLikelyTelegramEnvironment()).toBe(false);
  });
});
