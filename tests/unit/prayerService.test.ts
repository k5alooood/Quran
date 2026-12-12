import { describe, expect, it } from 'vitest';
import {
  METHOD_MAP,
  calculatePrayerSchedule,
  getApiMethodForCountry,
  getNextPrayer,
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

    const next = getNextPrayer(shafi, shafi.prayers[5]!.ts + 60_000);
    expect(next?.isTomorrow).toBe(true);
    expect(next?.prayer.key).toBe('fajr');
  });
});
