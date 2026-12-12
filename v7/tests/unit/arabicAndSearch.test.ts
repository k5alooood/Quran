import { describe, expect, it } from 'vitest';
import { PRIMARY_STATIONS } from '@/data/stations';
import { SURAHS } from '@/data/surahs';
import { searchUnified } from '@/services/searchService';
import {
  formatCountdownClockAr,
  formatCountdownWordsAr,
  normalizeArabic,
  toArabicDigits,
} from '@/utils/arabic';

describe('Arabic formatting and unified search', () => {
  it('formats Arabic-Indic digits and countdowns without Latin digits', () => {
    expect(toArabicDigits('2026-12-12')).toBe('٢٠٢٦-١٢-١٢');
    const clock = formatCountdownClockAr((3 * 3600 + 25 * 60 + 9) * 1000);
    expect(clock).toBe('٠٣:٢٥:٠٩');
    expect(/[0-9]/.test(clock)).toBe(false);

    expect(formatCountdownWordsAr(0)).toBe('الآن');
    expect(formatCountdownWordsAr(-5000)).toBe('الآن');
    expect(formatCountdownWordsAr(3600 * 1000)).toBe('بعد ١ ساعة');
  });

  it('normalizes Arabic diacritics and Alef variants without mutating source data', () => {
    expect(normalizeArabic('إبْرَاهِيم')).toBe('ابراهيم');
    expect(normalizeArabic('الفَاتِحَة')).toBe('الفاتحه');
  });

  it('finds stations and Surahs across normalized Arabic queries and numbers', () => {
    const res1 = searchUnified('القاهره', {
      stations: PRIMARY_STATIONS,
      surahs: SURAHS,
      reciters: [],
    });
    expect(res1.stations[0]?.id).toBe('eg');

    const res2 = searchUnified('18', {
      stations: PRIMARY_STATIONS,
      surahs: SURAHS,
      reciters: [],
    });
    expect(res2.surahs[0]?.name).toBe('الكهف');

    const res3 = searchUnified('ابراهيم', {
      stations: PRIMARY_STATIONS,
      surahs: SURAHS,
      reciters: [],
    });
    expect(res3.surahs.some((s) => s.number === 14)).toBe(true);
  });
});
