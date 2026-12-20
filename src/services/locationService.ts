import { parseLocationData } from '@/core/validation/localParsers';
import type { LocationData } from '@/types/domain';

const CACHE_KEY = 'qr_location_v3';
const CONSENT_KEY = 'qr_location_consent_v1';
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;

export interface LocationPrivacyConsent {
  readonly allowIpLookup: boolean;
  readonly allowReverseGeocode: boolean;
}

const DEFAULT_CONSENT: LocationPrivacyConsent = {
  allowIpLookup: false,
  allowReverseGeocode: false,
};

export function getLocationConsent(): LocationPrivacyConsent {
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    if (!raw) return DEFAULT_CONSENT;
    const obj = JSON.parse(raw) as Partial<LocationPrivacyConsent>;
    return {
      allowIpLookup: obj.allowIpLookup === true,
      allowReverseGeocode: obj.allowReverseGeocode === true,
    };
  } catch {
    return DEFAULT_CONSENT;
  }
}

export function setLocationConsent(patch: Partial<LocationPrivacyConsent>): LocationPrivacyConsent {
  const next: LocationPrivacyConsent = {
    ...getLocationConsent(),
    ...patch,
  };
  try {
    localStorage.setItem(CONSENT_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function clearLocationDataAndConsent(): void {
  bumpLocationEpoch();
  try {
    localStorage.removeItem(CACHE_KEY);
    localStorage.removeItem(CONSENT_KEY);
  } catch {
    // Ignore
  }
}

export const PRESET_CITIES: readonly LocationData[] = [
  {
    lat: 21.4225,
    lon: 39.8262,
    city: 'مكة المكرمة',
    country: 'المملكة العربية السعودية',
    countryCode: 'SA',
    timezone: 'Asia/Riyadh',
    src: 'manual',
  },
  {
    lat: 24.4672,
    lon: 39.6111,
    city: 'المدينة المنورة',
    country: 'المملكة العربية السعودية',
    countryCode: 'SA',
    timezone: 'Asia/Riyadh',
    src: 'manual',
  },
  {
    lat: 24.7136,
    lon: 46.6753,
    city: 'الرياض',
    country: 'المملكة العربية السعودية',
    countryCode: 'SA',
    timezone: 'Asia/Riyadh',
    src: 'manual',
  },
  {
    lat: 30.0444,
    lon: 31.2357,
    city: 'القاهرة',
    country: 'مصر',
    countryCode: 'EG',
    timezone: 'Africa/Cairo',
    src: 'manual',
  },
  {
    lat: 31.2001,
    lon: 29.9187,
    city: 'الإسكندرية',
    country: 'مصر',
    countryCode: 'EG',
    timezone: 'Africa/Cairo',
    src: 'manual',
  },
  {
    lat: 25.2048,
    lon: 55.2708,
    city: 'دبي',
    country: 'الإمارات العربية المتحدة',
    countryCode: 'AE',
    timezone: 'Asia/Dubai',
    src: 'manual',
  },
  {
    lat: 24.4539,
    lon: 54.3773,
    city: 'أبوظبي',
    country: 'الإمارات العربية المتحدة',
    countryCode: 'AE',
    timezone: 'Asia/Dubai',
    src: 'manual',
  },
  {
    lat: 25.3463,
    lon: 55.4209,
    city: 'الشارقة',
    country: 'الإمارات العربية المتحدة',
    countryCode: 'AE',
    timezone: 'Asia/Dubai',
    src: 'manual',
  },
  {
    lat: 29.3759,
    lon: 47.9774,
    city: 'الكويت',
    country: 'الكويت',
    countryCode: 'KW',
    timezone: 'Asia/Kuwait',
    src: 'manual',
  },
  {
    lat: 25.2854,
    lon: 51.531,
    city: 'الدوحة',
    country: 'قطر',
    countryCode: 'QA',
    timezone: 'Asia/Qatar',
    src: 'manual',
  },
  {
    lat: 26.2285,
    lon: 50.586,
    city: 'المنامة',
    country: 'البحرين',
    countryCode: 'BH',
    timezone: 'Asia/Bahrain',
    src: 'manual',
  },
  {
    lat: 23.588,
    lon: 58.3829,
    city: 'مسقط',
    country: 'عُمان',
    countryCode: 'OM',
    timezone: 'Asia/Muscat',
    src: 'manual',
  },
  {
    lat: 31.9454,
    lon: 35.9284,
    city: 'عمّان',
    country: 'الأردن',
    countryCode: 'JO',
    timezone: 'Asia/Amman',
    src: 'manual',
  },
  {
    lat: 31.7683,
    lon: 35.2137,
    city: 'القدس',
    country: 'فلسطين',
    countryCode: 'PS',
    timezone: 'Asia/Jerusalem',
    src: 'manual',
  },
  {
    lat: 33.8938,
    lon: 35.5018,
    city: 'بيروت',
    country: 'لبنان',
    countryCode: 'LB',
    timezone: 'Asia/Beirut',
    src: 'manual',
  },
  {
    lat: 33.3152,
    lon: 44.3661,
    city: 'بغداد',
    country: 'العراق',
    countryCode: 'IQ',
    timezone: 'Asia/Baghdad',
    src: 'manual',
  },
  {
    lat: 34.0209,
    lon: -6.8416,
    city: 'الرباط',
    country: 'المغرب',
    countryCode: 'MA',
    timezone: 'Africa/Casablanca',
    src: 'manual',
  },
  {
    lat: 36.7538,
    lon: 3.0588,
    city: 'الجزائر',
    country: 'الجزائر',
    countryCode: 'DZ',
    timezone: 'Africa/Algiers',
    src: 'manual',
  },
  {
    lat: 36.8065,
    lon: 10.1815,
    city: 'تونس',
    country: 'تونس',
    countryCode: 'TN',
    timezone: 'Africa/Tunis',
    src: 'manual',
  },
  {
    lat: 41.0082,
    lon: 28.9784,
    city: 'إسطنبول',
    country: 'تركيا',
    countryCode: 'TR',
    timezone: 'Europe/Istanbul',
    src: 'manual',
  },
  {
    lat: 51.5072,
    lon: -0.1276,
    city: 'لندن',
    country: 'المملكة المتحدة',
    countryCode: 'GB',
    timezone: 'Europe/London',
    src: 'manual',
  },
  {
    lat: 48.8566,
    lon: 2.3522,
    city: 'باريس',
    country: 'فرنسا',
    countryCode: 'FR',
    timezone: 'Europe/Paris',
    src: 'manual',
  },
  {
    lat: 40.7128,
    lon: -74.006,
    city: 'نيويورك',
    country: 'الولايات المتحدة',
    countryCode: 'US',
    timezone: 'America/New_York',
    src: 'manual',
  },
];

export const MAKKAH_FALLBACK: LocationData = {
  ...PRESET_CITIES[0]!,
  src: 'fallback',
};

let locationEpoch = 0;

export function getLocationEpoch(): number {
  return locationEpoch;
}

export function bumpLocationEpoch(): number {
  locationEpoch += 1;
  return locationEpoch;
}

export function isLocationUnresolved(loc: LocationData | null | undefined): boolean {
  return !loc || loc.src === 'fallback';
}

export function getCachedLocation(): LocationData | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const obj = JSON.parse(raw) as { ts?: unknown; data?: unknown };
    if (!obj || typeof obj.ts !== 'number') return null;
    const parsed = parseLocationData(obj.data);
    if (!parsed) return null;
    if (parsed.src === 'manual' || parsed.src === 'gps') return parsed;
    if (Date.now() - obj.ts > CACHE_TTL_MS) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveCachedLocation(data: LocationData): void {
  if (data.src === 'manual' || data.src === 'gps') {
    locationEpoch += 1;
  }
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), data }));
  } catch {
    // Ignore storage errors
  }
}

export function roundCoordinateForPrivacy(val: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round(val * factor) / factor;
}

async function fetchWithTimeout(url: string, ms: number): Promise<Response> {
  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { signal: ctrl.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

async function reverseGeocodeArabic(
  lat: number,
  lon: number,
): Promise<{
  city: string;
  country: string;
  countryCode: string;
} | null> {
  try {
    // Data minimization: round coordinates (~1.1km) before sending to Nominatim
    const rLat = roundCoordinateForPrivacy(lat, 2);
    const rLon = roundCoordinateForPrivacy(lon, 2);
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${rLat}&lon=${rLon}&format=json&accept-language=ar,en&zoom=10`;
    const res = await fetchWithTimeout(url, 5000);
    if (!res.ok) return null;
    const d = (await res.json()) as {
      address?: Record<string, string>;
    };
    const addr = d.address ?? {};
    const city = addr.city || addr.town || addr.village || addr.county || '';
    const country = addr.country || '';
    const countryCode = (addr.country_code || '').toUpperCase();
    return { city: city.slice(0, 80), country: country.slice(0, 80), countryCode };
  } catch {
    return null;
  }
}

function containsArabic(text: string): boolean {
  return /[\u0600-\u06FF]/.test(text);
}

const CITY_AR_MAP: Record<string, string> = {
  dubai: 'دبي',
  'abu dhabi': 'أبوظبي',
  sharjah: 'الشارقة',
  ajman: 'عجمان',
  cairo: 'القاهرة',
  giza: 'الجيزة',
  alexandria: 'الإسكندرية',
  minya: 'المنيا',
  'al minya': 'المنيا',
  makkah: 'مكة المكرمة',
  mecca: 'مكة المكرمة',
  madinah: 'المدينة المنورة',
  medina: 'المدينة المنورة',
  riyadh: 'الرياض',
  jeddah: 'جدة',
  dammam: 'الدمام',
  doha: 'الدوحة',
  kuwait: 'الكويت',
  'kuwait city': 'الكويت',
  manama: 'المنامة',
  muscat: 'مسقط',
  amman: 'عمّان',
  jerusalem: 'القدس',
  beirut: 'بيروت',
  baghdad: 'بغداد',
  rabat: 'الرباط',
  casablanca: 'الدار البيضاء',
  algiers: 'الجزائر',
  tunis: 'تونس',
  istanbul: 'إسطنبول',
  london: 'لندن',
  paris: 'باريس',
  'new york': 'نيويورك',
};

function localizeCityName(city: string): string {
  const trimmed = city.trim();
  if (!trimmed || containsArabic(trimmed)) return trimmed;
  return CITY_AR_MAP[trimmed.toLowerCase()] ?? trimmed;
}

async function detectFromIp(allowReverseGeocode: boolean): Promise<LocationData | null> {
  const endpoints = [
    {
      url: 'https://ipwho.is/',
      map: (d: Record<string, unknown>) => ({
        lat: Number(d.latitude),
        lon: Number(d.longitude),
        city: String(d.city ?? ''),
        country: String(d.country ?? ''),
        cc: String(d.country_code ?? ''),
        tz:
          d.timezone && typeof d.timezone === 'object'
            ? String((d.timezone as { id?: unknown }).id ?? 'UTC')
            : String(d.timezone ?? 'UTC'),
      }),
    },
    {
      url: 'https://get.geojs.io/v1/ip/geo.json',
      map: (d: Record<string, unknown>) => ({
        lat: Number(d.latitude),
        lon: Number(d.longitude),
        city: String(d.city ?? ''),
        country: String(d.country ?? ''),
        cc: String(d.country_code ?? ''),
        tz: String(d.timezone ?? 'UTC'),
      }),
    },
    {
      url: 'https://ipapi.co/json/',
      map: (d: Record<string, unknown>) => ({
        lat: Number(d.latitude),
        lon: Number(d.longitude),
        city: String(d.city ?? ''),
        country: String(d.country_name ?? ''),
        cc: String(d.country_code ?? ''),
        tz: String(d.timezone ?? 'UTC'),
      }),
    },
  ];

  for (const ep of endpoints) {
    try {
      const res = await fetchWithTimeout(ep.url, 5000);
      const ct = res.headers.get('content-type') || '';
      if (!res.ok || !ct.includes('application/json')) continue;
      const raw = (await res.json()) as Record<string, unknown>;
      const mapped = ep.map(raw);
      if (!Number.isFinite(mapped.lat) || !Number.isFinite(mapped.lon)) continue;

      let city = localizeCityName(mapped.city.slice(0, 80));
      let country = mapped.country.slice(0, 80);
      if (allowReverseGeocode && !containsArabic(city)) {
        const ar = await reverseGeocodeArabic(mapped.lat, mapped.lon);
        if (ar?.city && containsArabic(ar.city)) city = ar.city;
        if (ar?.country && containsArabic(ar.country)) country = ar.country;
      }

      const loc: LocationData = {
        lat: roundCoordinateForPrivacy(mapped.lat, 2),
        lon: roundCoordinateForPrivacy(mapped.lon, 2),
        city,
        country,
        countryCode: /^[A-Za-z]{2}$/.test(mapped.cc) ? mapped.cc.toUpperCase() : '',
        timezone: /^[A-Za-z0-9_+\-/]{1,64}$/.test(mapped.tz) ? mapped.tz : 'UTC',
        src: 'ip',
      };
      return loc;
    } catch {
      continue;
    }
  }
  return null;
}

/**
 * Privacy-first location detection:
 * NEVER calls external IP geolocation unless the user explicitly opted in via allowIpLookup.
 */
export async function detectLocation(
  forceRefresh = false,
  options?: { allowIpLookup?: boolean; allowReverseGeocode?: boolean },
): Promise<LocationData> {
  const startEpoch = locationEpoch;
  if (!forceRefresh) {
    const cached = getCachedLocation();
    if (cached) return cached;
  }

  const consent = getLocationConsent();
  const canUseIp = options?.allowIpLookup ?? consent.allowIpLookup;
  const canReverseGeocode = options?.allowReverseGeocode ?? consent.allowReverseGeocode;

  if (!canUseIp) {
    return MAKKAH_FALLBACK;
  }

  const ipLoc = await detectFromIp(canReverseGeocode);
  // Never overwrite a newer manual or GPS selection made while IP detection was in flight
  if (locationEpoch !== startEpoch) {
    const latest = getCachedLocation();
    if (latest) return latest;
  }
  if (ipLoc) {
    saveCachedLocation(ipLoc);
    return ipLoc;
  }

  return MAKKAH_FALLBACK;
}

/**
 * Separates GPS permission from external Nominatim reverse geocoding consent.
 * Coordinates are only sent to Nominatim if allowReverseGeocode is explicitly true.
 */
export async function detectGpsLocation(options?: {
  allowReverseGeocode?: boolean;
}): Promise<LocationData> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    throw new Error('geolocation_unsupported');
  }

  const startEpoch = locationEpoch;
  const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      timeout: 10000,
      maximumAge: 300000,
    });
  });

  const lat = pos.coords.latitude;
  const lon = pos.coords.longitude;
  const consent = getLocationConsent();
  const shouldReverse = options?.allowReverseGeocode ?? consent.allowReverseGeocode;
  const ar = shouldReverse ? await reverseGeocodeArabic(lat, lon) : null;
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

  const loc: LocationData = {
    lat,
    lon,
    city: ar?.city || 'موقعي الحالي (GPS)',
    country: ar?.country || '',
    countryCode: ar?.countryCode || '',
    timezone: tz,
    src: 'gps',
    accuracy: pos.coords.accuracy,
  };

  if (locationEpoch === startEpoch) {
    saveCachedLocation(loc);
  }
  return loc;
}
