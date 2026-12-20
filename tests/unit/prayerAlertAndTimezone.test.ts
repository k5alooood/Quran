import { beforeEach, describe, expect, it } from 'vitest';
import {
  ALERT_DEDUP_STORAGE_KEY,
  findCrossedPrayer,
  markPrayerEventFired,
  readFiredPrayerEventKeys,
} from '@/services/prayerAlertService';
import {
  buildPrayerEventKey,
  calculatePrayerSchedule,
  getDateKeyInTimezone,
  getNextPrayer,
  getPrayerDisplayName,
} from '@/services/prayerService';
import type { LocationData } from '@/types/domain';

const CAIRO: LocationData = {
  lat: 30.0444,
  lon: 31.2357,
  city: 'القاهرة',
  country: 'مصر',
  countryCode: 'EG',
  timezone: 'Africa/Cairo',
  src: 'manual',
};

const LONDON: LocationData = {
  lat: 51.5072,
  lon: -0.1276,
  city: 'لندن',
  country: 'المملكة المتحدة',
  countryCode: 'GB',
  timezone: 'Europe/London',
  src: 'manual',
};

beforeEach(() => {
  localStorage.clear();
});

describe('A03 — IANA timezone prayer calculation & app-wide alert crossing', () => {
  it('derives Cairo date Dec 19 when Dubai device clock reads 2026-12-20 00:30 (+04:00)', () => {
    // 2026-12-20T00:30:00+04:00 === 2026-12-19T20:30:00Z === 2026-12-19 22:30 in Africa/Cairo
    const instant = new Date('2026-12-20T00:30:00+04:00');
    expect(getDateKeyInTimezone(instant, 'Asia/Dubai')).toBe('2026-12-20');
    expect(getDateKeyInTimezone(instant, 'Africa/Cairo')).toBe('2026-12-19');

    const schedule = calculatePrayerSchedule(CAIRO, 'shafi', instant, { persistCache: false });
    expect(schedule.dateKey).toBe('2026-12-19');

    const next = getNextPrayer(schedule, instant.getTime(), CAIRO);
    expect(next?.prayer.key).toBe('fajr');
    expect(next?.isTomorrow).toBe(true);
    expect(getDateKeyInTimezone(new Date(next!.prayer.ts), 'Africa/Cairo')).toBe('2026-12-20');
  });

  it('handles DST transitions accurately for Europe/London', () => {
    const winter = calculatePrayerSchedule(LONDON, 'shafi', new Date('2026-01-15T12:00:00Z'), {
      persistCache: false,
    });
    const summer = calculatePrayerSchedule(LONDON, 'shafi', new Date('2026-07-15T12:00:00Z'), {
      persistCache: false,
    });
    expect(winter.dateKey).toBe('2026-01-15');
    expect(summer.dateKey).toBe('2026-07-15');
    const winterDhuhr = winter.prayers.find((p) => p.key === 'dhuhr')!;
    const summerDhuhr = summer.prayers.find((p) => p.key === 'dhuhr')!;
    // Solar noon in BST (UTC+1) shifts ~1 hour later on local wall clock than GMT
    expect(Number(summerDhuhr.timeRaw.split(':')[0])).toBeGreaterThanOrEqual(13);
    expect(Number(winterDhuhr.timeRaw.split(':')[0])).toBe(12);
  });

  it('displays الجمعة for Dhuhr on Friday in the city timezone', () => {
    // 2026-12-18 is Friday
    const friday = new Date('2026-12-18T10:00:00Z');
    expect(getPrayerDisplayName({ key: 'dhuhr', nameAr: 'الظهر' }, 'Africa/Cairo', friday)).toBe(
      'الجمعة',
    );
    const saturday = new Date('2026-12-19T10:00:00Z');
    expect(getPrayerDisplayName({ key: 'dhuhr', nameAr: 'الظهر' }, 'Africa/Cairo', saturday)).toBe(
      'الظهر',
    );
  });

  it('never fires before prayer time, catches 2s tick jump, blocks stale alerts after hours, and deduplicates', () => {
    const schedule = calculatePrayerSchedule(CAIRO, 'shafi', new Date('2026-12-19T10:00:00Z'), {
      persistCache: false,
    });
    const dhuhr = schedule.prayers.find((p) => p.key === 'dhuhr')!;

    // Before prayer time -> null
    expect(
      findCrossedPrayer({
        lastTickMs: dhuhr.ts - 5000,
        nowMs: dhuhr.ts - 1,
        location: CAIRO,
        madhab: 'shafi',
        firedKeys: new Set(),
      }),
    ).toBeNull();

    // Tick jumped 2s past prayer time -> fires!
    const crossed = findCrossedPrayer({
      lastTickMs: dhuhr.ts - 1000,
      nowMs: dhuhr.ts + 2000,
      location: CAIRO,
      madhab: 'shafi',
      firedKeys: new Set(),
    });
    expect(crossed).not.toBeNull();
    expect(crossed?.prayer.key).toBe('dhuhr');
    expect(crossed?.eventKey).toBe(buildPrayerEventKey('2026-12-19', 'dhuhr', CAIRO));

    // Deduplicated after recording
    expect(markPrayerEventFired(crossed!.eventKey, dhuhr.ts + 2000)).toBe(true);
    expect(markPrayerEventFired(crossed!.eventKey, dhuhr.ts + 3000)).toBe(false);
    const storedKeys = new Set(readFiredPrayerEventKeys(dhuhr.ts + 3000).keys());
    expect(storedKeys.has(crossed!.eventKey)).toBe(true);
    expect(
      findCrossedPrayer({
        lastTickMs: dhuhr.ts - 1000,
        nowMs: dhuhr.ts + 3000,
        location: CAIRO,
        madhab: 'shafi',
        firedKeys: storedKeys,
      }),
    ).toBeNull();

    // Resuming 3 hours later -> blocked by 2-minute grace window!
    localStorage.removeItem(ALERT_DEDUP_STORAGE_KEY);
    expect(
      findCrossedPrayer({
        lastTickMs: dhuhr.ts - 1000,
        nowMs: dhuhr.ts + 3 * 60 * 60 * 1000,
        location: CAIRO,
        madhab: 'shafi',
        firedKeys: new Set(),
      }),
    ).toBeNull();
  });
});
