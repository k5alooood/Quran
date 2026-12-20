import { CalculationMethod, Coordinates, Madhab as AdhanMadhab, PrayerTimes } from 'adhan';
import { toArabicDigits } from '@/utils/arabic';
import type {
  LocationData,
  Madhab,
  PrayerKey,
  PrayerSchedule,
  PrayerTimeItem,
} from '@/types/domain';

const CACHE_KEY = 'qr_prayers_v3';

export const METHOD_MAP: Record<string, string> = {
  SA: 'UmmAlQura',
  AE: 'Dubai',
  KW: 'Kuwait',
  QA: 'Qatar',
  BH: 'UmmAlQura',
  OM: 'UmmAlQura',
  YE: 'UmmAlQura',
  IQ: 'UmmAlQura',
  EG: 'Egyptian',
  SD: 'Egyptian',
  LY: 'Egyptian',
  MA: 'Egyptian',
  DZ: 'Egyptian',
  TN: 'Egyptian',
  SY: 'Egyptian',
  JO: 'Egyptian',
  PS: 'Egyptian',
  LB: 'Egyptian',
  IR: 'Tehran',
  TR: 'Turkey',
  AZ: 'Turkey',
  PK: 'Karachi',
  AF: 'Karachi',
  IN: 'Karachi',
  BD: 'Karachi',
  FR: 'MoonsightingCommittee',
  BE: 'MoonsightingCommittee',
  GB: 'MWL',
  IE: 'MWL',
  DE: 'MWL',
  NL: 'MWL',
  SE: 'MWL',
  NO: 'MWL',
  CA: 'NorthAmerica',
  US: 'NorthAmerica',
  MX: 'NorthAmerica',
  MY: 'Singapore',
  SG: 'Singapore',
  ID: 'Singapore',
};

const METHOD_LABELS_AR: Record<string, string> = {
  UmmAlQura: 'أم القرى',
  Dubai: 'دبي',
  Kuwait: 'الكويت',
  Qatar: 'قطر',
  Egyptian: 'الهيئة المصرية',
  Tehran: 'طهران',
  Turkey: 'ديانت تركيا',
  Karachi: 'كراتشي',
  MoonsightingCommittee: 'لجنة رؤية الهلال',
  MWL: 'رابطة العالم الإسلامي',
  NorthAmerica: 'أمريكا الشمالية',
  Singapore: 'سنغافورة',
};

export const ADHAN_KEY_TO_API: Record<string, string> = {
  UmmAlQura: '4',
  Dubai: '16',
  Kuwait: '9',
  Qatar: '10',
  Egyptian: '5',
  Tehran: '7',
  Turkey: '13',
  Karachi: '1',
  MoonsightingCommittee: '15',
  MWL: '3',
  NorthAmerica: '2',
  Singapore: '11',
};

export function getApiMethodForCountry(countryCode: string): string {
  const key = METHOD_MAP[countryCode.toUpperCase()];
  return key ? (ADHAN_KEY_TO_API[key] ?? '3') : '3';
}

export const PRAYER_NAMES_AR: Record<PrayerKey, string> = {
  fajr: 'الفجر',
  sunrise: 'الشروق',
  dhuhr: 'الظهر',
  asr: 'العصر',
  maghrib: 'المغرب',
  isha: 'العشاء',
};

export const PRAYER_KEYS: readonly PrayerKey[] = [
  'fajr',
  'sunrise',
  'dhuhr',
  'asr',
  'maghrib',
  'isha',
];

export function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isSequential(times: readonly { ts: number }[]): boolean {
  if (!Array.isArray(times) || times.length !== 6) return false;
  for (let i = 1; i < times.length; i++) {
    const prev = times[i - 1];
    const curr = times[i];
    if (!prev || !curr) return false;
    if (curr.ts < prev.ts - 60_000) return false;
  }
  return true;
}

function getCalculationParams(methodKey: string, madhab: Madhab) {
  const map: Record<string, () => ReturnType<typeof CalculationMethod.MuslimWorldLeague>> = {
    UmmAlQura: () => CalculationMethod.UmmAlQura(),
    Dubai: () => {
      const p = CalculationMethod.Dubai();
      // adhan-js applies hardcoded -3/+3/+3/+3 offsets on Dubai that shift Asr/Maghrib by +3m
      // and Sunrise by -3m compared to official Dubai IACAD & Aladhan method=16 timetables.
      p.methodAdjustments = { fajr: 0, sunrise: 0, dhuhr: 1, asr: 0, maghrib: 0, isha: 0 };
      return p;
    },
    Kuwait: () => CalculationMethod.Kuwait(),
    Qatar: () => CalculationMethod.Qatar(),
    Egyptian: () => CalculationMethod.Egyptian(),
    Tehran: () => CalculationMethod.Tehran(),
    Turkey: () => CalculationMethod.Turkey(),
    Karachi: () => CalculationMethod.Karachi(),
    MoonsightingCommittee: () => {
      const p = CalculationMethod.MoonsightingCommittee();
      p.methodAdjustments = { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 };
      return p;
    },
    MWL: () => CalculationMethod.MuslimWorldLeague(),
    NorthAmerica: () => CalculationMethod.NorthAmerica(),
    Singapore: () => CalculationMethod.Singapore(),
  };

  const factory = map[methodKey] ?? map.MWL!;
  const params = factory();
  params.madhab = madhab === 'hanafi' ? AdhanMadhab.Hanafi : AdhanMadhab.Shafi;
  return params;
}

export function getDateKeyInTimezone(date: Date, timezone?: string): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      timeZone: timezone || undefined,
    }).formatToParts(date);
    const y = Number(parts.find((p) => p.type === 'year')?.value);
    const m = Number(parts.find((p) => p.type === 'month')?.value);
    const d = Number(parts.find((p) => p.type === 'day')?.value);
    if (Number.isInteger(y) && Number.isInteger(m) && Number.isInteger(d)) {
      return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  } catch {
    // Fallback below
  }
  return getLocalDateKey(date);
}

export function getTimezoneOffsetLabel(date: Date, timezone: string): string {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      timeZoneName: 'shortOffset',
    }).formatToParts(date);
    return parts.find((p) => p.type === 'timeZoneName')?.value ?? timezone;
  } catch {
    return timezone;
  }
}

export function buildPrayerEventKey(
  dateKey: string,
  prayerKey: PrayerKey,
  location: Pick<LocationData, 'city' | 'lat' | 'lon'>,
): string {
  const citySlug = `${location.lat.toFixed(2)},${location.lon.toFixed(2)}`;
  return `prayer:${dateKey}:${prayerKey}:${citySlug}`;
}

export function getMadhabLabelAr(madhab: Madhab): string {
  return madhab === 'hanafi' ? 'الحنفي' : 'الجمهور (الشافعي)';
}

function resolveCalendarDateForTimezone(
  date: Date,
  timezone: string,
): { calcDate: Date; dateKey: string } {
  const dateKey = getDateKeyInTimezone(date, timezone);
  const [yStr, mStr, dStr] = dateKey.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  const d = Number(dStr);
  if (Number.isInteger(y) && Number.isInteger(m) && Number.isInteger(d)) {
    return {
      // adhan-js reads local Y/M/D getters from the passed Date object
      calcDate: new Date(y, m - 1, d, 12, 0, 0),
      dateKey,
    };
  }
  return { calcDate: date, dateKey };
}

function formatPrayerTime(date: Date, timezone: string): { timeStr: string; timeRaw: string } {
  let hours24 = date.getHours();
  let minutes = date.getMinutes();

  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: timezone || undefined,
    }).formatToParts(date);
    const hPart = parts.find((p) => p.type === 'hour')?.value;
    const mPart = parts.find((p) => p.type === 'minute')?.value;
    if (hPart && mPart) {
      hours24 = Number.parseInt(hPart, 10) % 24;
      minutes = Number.parseInt(mPart, 10);
    }
  } catch {
    // Fallback to local Date hours/minutes
  }

  const timeRaw = `${String(hours24).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  const period = hours24 >= 12 ? 'م' : 'ص';
  const h12 = hours24 % 12 || 12;
  const timeStr = toArabicDigits(`${h12}:${String(minutes).padStart(2, '0')} ${period}`);
  return { timeStr, timeRaw };
}

function calculatePrayerScheduleInternal(
  location: LocationData,
  madhab: Madhab = 'shafi',
  date = new Date(),
): PrayerSchedule {
  const methodKey = METHOD_MAP[location.countryCode.toUpperCase()] ?? 'MWL';
  const params = getCalculationParams(methodKey, madhab);
  const coords = new Coordinates(location.lat, location.lon);
  const { calcDate, dateKey } = resolveCalendarDateForTimezone(date, location.timezone);
  const pt = new PrayerTimes(coords, calcDate, params);

  const rawDates: Record<PrayerKey, Date> = {
    fajr: pt.fajr,
    sunrise: pt.sunrise,
    dhuhr: pt.dhuhr,
    asr: pt.asr,
    maghrib: pt.maghrib,
    isha: pt.isha,
  };

  const prayers: PrayerTimeItem[] = PRAYER_KEYS.map((key) => {
    const d = rawDates[key];
    const { timeStr, timeRaw } = formatPrayerTime(d, location.timezone);
    return {
      key,
      nameAr: PRAYER_NAMES_AR[key],
      timeStr,
      timeRaw,
      ts: d.getTime(),
      methodKey,
    };
  });

  return {
    dateKey,
    madhab,
    methodKey,
    methodLabel: METHOD_LABELS_AR[methodKey] ?? 'رابطة العالم الإسلامي',
    prayers,
    isFallback: location.src === 'fallback',
  };
}

export function calculatePrayerSchedule(
  location: LocationData,
  madhab: Madhab = 'shafi',
  date = new Date(),
  options?: { persistCache?: boolean },
): PrayerSchedule {
  const schedule = calculatePrayerScheduleInternal(location, madhab, date);
  const prayers = schedule.prayers;

  if (options?.persistCache !== false && location.src !== 'fallback') {
    try {
      localStorage.setItem(
        CACHE_KEY,
        JSON.stringify({
          date: schedule.dateKey,
          lat: location.lat,
          lon: location.lon,
          timezone: location.timezone,
          madhab,
          prayers,
        }),
      );
    } catch {
      // Ignore storage errors
    }
  }

  return schedule;
}

export function formatCityDates(
  date: Date,
  timezone: string,
): { hijriStr: string; gregStr: string; dayStr: string; dateKey: string } {
  const dateKey = getDateKeyInTimezone(date, timezone);
  let hijri = '';
  try {
    hijri = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: timezone || undefined,
    }).format(date);
  } catch {
    hijri = '';
  }
  let greg = '';
  let day = '';
  try {
    greg = new Intl.DateTimeFormat('ar-EG', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: timezone || undefined,
    }).format(date);
    day = new Intl.DateTimeFormat('ar-EG', {
      weekday: 'long',
      timeZone: timezone || undefined,
    }).format(date);
  } catch {
    greg = dateKey;
  }
  return {
    hijriStr: toArabicDigits(hijri),
    gregStr: toArabicDigits(greg),
    dayStr: day,
    dateKey,
  };
}

export function isFridayInTimezone(timezone: string, date = new Date()): boolean {
  try {
    return (
      new Intl.DateTimeFormat('en-US', {
        weekday: 'short',
        timeZone: timezone || undefined,
      }).format(date) === 'Fri'
    );
  } catch {
    return date.getDay() === 5;
  }
}

export function getPrayerDisplayName(
  prayer: Pick<PrayerTimeItem, 'key' | 'nameAr'>,
  timezone: string,
  date = new Date(),
): string {
  if (prayer.key === 'dhuhr' && isFridayInTimezone(timezone, date)) {
    return 'الجمعة';
  }
  return prayer.nameAr;
}

export const OBLIGATORY_PRAYER_KEYS: readonly PrayerKey[] = [
  'fajr',
  'dhuhr',
  'asr',
  'maghrib',
  'isha',
];

export function getSunriseInfo(
  schedule: PrayerSchedule,
  nowMs = Date.now(),
): { sunrise: PrayerTimeItem; remainingMs: number; isPast: boolean } | null {
  const sunrise = schedule.prayers.find((p) => p.key === 'sunrise');
  if (!sunrise) return null;
  const isPast = sunrise.ts <= nowMs;
  return {
    sunrise,
    remainingMs: Math.max(0, sunrise.ts - nowMs),
    isPast,
  };
}

export function getNextPrayer(
  schedule: PrayerSchedule,
  nowMs = Date.now(),
  location?: LocationData,
): { prayer: PrayerTimeItem; remainingMs: number; isTomorrow: boolean } | null {
  const obligatory = schedule.prayers.filter((p) => OBLIGATORY_PRAYER_KEYS.includes(p.key));
  if (!obligatory.length) return null;

  for (const p of obligatory) {
    if (p.ts > nowMs) {
      return {
        prayer: p,
        remainingMs: p.ts - nowMs,
        isTomorrow: false,
      };
    }
  }

  // After Isha: compute tomorrow's actual Fajr astronomically when location is provided
  if (location) {
    const baseDate = new Date(`${schedule.dateKey}T12:00:00Z`);
    baseDate.setUTCDate(baseDate.getUTCDate() + 1);
    const tomorrowSchedule = calculatePrayerScheduleInternal(location, schedule.madhab, baseDate);
    const tomorrowFajr = tomorrowSchedule.prayers.find((p) => p.key === 'fajr');
    if (tomorrowFajr && tomorrowFajr.ts > nowMs) {
      return {
        prayer: tomorrowFajr,
        remainingMs: tomorrowFajr.ts - nowMs,
        isTomorrow: true,
      };
    }
  }

  const fajr = obligatory[0];
  if (!fajr) return null;
  const tomorrowFajrTs = fajr.ts + 24 * 60 * 60 * 1000;
  return {
    prayer: { ...fajr, ts: tomorrowFajrTs },
    remainingMs: Math.max(0, tomorrowFajrTs - nowMs),
    isTomorrow: true,
  };
}
