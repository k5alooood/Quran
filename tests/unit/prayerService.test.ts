import { describe, expect, it } from 'vitest';
import {
  METHOD_MAP,
  calculatePrayerSchedule,
  getApiMethodForCountry,
  getDateKeyForTimezone,
  getNextPrayer,
  getSunriseInfo,
  isSequential,
} from '@/services/prayerService';
import type { LocationData } from '@/types/domain';

describe('PrayerService', () => {
  it('preserves all 39 documented country methods and defaults unknown to MWL (3)', () => {
    expect(Object.keys(METHOD_MAP)).toHaveLength(39);
    expect(getApiMethodForCountry('SA')).toBe('4');
    expect(getApiMethodForCountry('AE')).toBe('16');
    expect(getApiMethodForCountry('KW')).toBe('9');
    expect(getApiMethodForCountry('QA')).toBe('10');
    expect(getApiMethodForCountry('EG')).toBe('5');
    expect(getApiMethodForCountry('US')).toBe('2');
    expect(getApiMethodForCountry('ZZ')).toBe('3');
  });

  it('validates sequential prayer timestamps with 60s tolerance', () => {
    const base = 1_700_000_000_000;
    const valid = [0, 100_000, 200_000, 300_000, 400_000, 500_000].map((o) => ({ ts: base + o }));
    expect(isSequential(valid)).toBe(true);

    const withinTolerance = [
      { ts: base },
      { ts: base - 60_000 },
      { ts: base + 100_000 },
      { ts: base + 200_000 },
      { ts: base + 300_000 },
      { ts: base + 400_000 },
    ];
    expect(isSequential(withinTolerance)).toBe(true);

    const invalid = [
      { ts: base },
      { ts: base - 60_001 },
      { ts: base + 100_000 },
      { ts: base + 200_000 },
      { ts: base + 300_000 },
      { ts: base + 400_000 },
    ];
    expect(isSequential(invalid)).toBe(false);
    expect(isSequential(valid.slice(0, 5))).toBe(false);
  });

  it('calculates 6 sequential prayer times and Asr madhhab difference', () => {
    const cairo: LocationData = {
      lat: 30.0444,
      lon: 31.2357,
      city: 'القاهرة',
      country: 'مصر',
      countryCode: 'EG',
      timezone: 'Africa/Cairo',
      src: 'manual',
    };
    const date = new Date('2026-06-15T12:00:00Z');
    const shafi = calculatePrayerSchedule(cairo, 'shafi', date);
    const hanafi = calculatePrayerSchedule(cairo, 'hanafi', date);

    expect(shafi.prayers).toHaveLength(6);
    expect(isSequential(shafi.prayers)).toBe(true);
    expect(shafi.methodKey).toBe('Egyptian');
    expect(hanafi.prayers[3]!.ts).toBeGreaterThan(shafi.prayers[3]!.ts);

    const next = getNextPrayer(shafi, shafi.prayers[5]!.ts + 60_000, cairo);
    expect(next?.isTomorrow).toBe(true);
    expect(next?.prayer.key).toBe('fajr');

    // After Fajr and before Sunrise, next obligatory prayer MUST be Dhuhr (never Sunrise)
    const afterFajr = getNextPrayer(shafi, shafi.prayers[0]!.ts + 60_000, cairo);
    expect(afterFajr?.prayer.key).toBe('dhuhr');
    expect(afterFajr?.isTomorrow).toBe(false);

    const sunriseInfo = getSunriseInfo(shafi, shafi.prayers[0]!.ts + 60_000);
    expect(sunriseInfo?.item.key).toBe('sunrise');
    expect(sunriseInfo?.passed).toBe(false);
  });

  it('matches official Dubai IACAD Asr (15:12), Sunrise (06:56), Dhuhr (12:15), and Maghrib (17:31) on 2026-12-15', () => {
    const dubai: LocationData = {
      lat: 25.2048,
      lon: 55.2708,
      city: 'دبي',
      country: 'الإمارات العربية المتحدة',
      countryCode: 'AE',
      timezone: 'Asia/Dubai',
      src: 'manual',
    };
    const date = new Date('2026-12-15T08:00:00Z');
    const schedule = calculatePrayerSchedule(dubai, 'shafi', date);

    const byKey = Object.fromEntries(schedule.prayers.map((p) => [p.key, p.timeRaw]));
    expect(byKey.sunrise).toBe('06:56');
    expect(byKey.dhuhr).toBe('12:15');
    expect(byKey.asr).toBe('15:12');
    expect(byKey.maghrib).toBe('17:31');
  });

  it('aligns MoonsightingCommittee (France/Belgium) without +5m/+3m artificial Dhuhr/Maghrib offsets', () => {
    const paris: LocationData = {
      lat: 48.8566,
      lon: 2.3522,
      city: 'باريس',
      country: 'فرنسا',
      countryCode: 'FR',
      timezone: 'Europe/Paris',
      src: 'manual',
    };
    const schedule = calculatePrayerSchedule(paris, 'shafi', new Date('2026-12-15T12:00:00Z'));
    const byKey = Object.fromEntries(schedule.prayers.map((p) => [p.key, p.timeRaw]));
    expect(byKey.dhuhr).toBe('12:46');
    expect(byKey.maghrib).toBe('16:54');
  });

  it('derives calendar date from city timezone so Makkah 00:25 on UTC device gives ~5h to Fajr (not 29h)', () => {
    const makkah: LocationData = {
      lat: 21.4225,
      lon: 39.8262,
      city: 'مكة المكرمة',
      country: 'المملكة العربية السعودية',
      countryCode: 'SA',
      timezone: 'Asia/Riyadh',
      src: 'manual',
    };
    // 2026-12-22T21:25:00Z === 2026-12-23 00:25 in Makkah (UTC+3)
    const nowUtc = new Date('2026-12-22T21:25:00Z');
    const dateKey = getDateKeyForTimezone(nowUtc, makkah.timezone);
    expect(dateKey).toBe('2026-12-23');

    const schedule = calculatePrayerSchedule(makkah, 'shafi', nowUtc);
    expect(schedule.dateKey).toBe('2026-12-23');

    const next = getNextPrayer(schedule, nowUtc.getTime(), makkah);
    expect(next?.prayer.key).toBe('fajr');
    expect(next?.isTomorrow).toBe(false);
    const hoursRemaining = (next?.remainingMs ?? 0) / 3_600_000;
    expect(hoursRemaining).toBeGreaterThan(4);
    expect(hoursRemaining).toBeLessThan(6.5);
  });
});
