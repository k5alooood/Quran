import type { AzkarPeriod, LocationData, StreamHealth } from '@/types/domain';

function isPlainRecord(val: unknown): val is Record<string, unknown> {
  return Boolean(val) && typeof val === 'object' && !Array.isArray(val);
}

function isNonNegFinite(val: unknown): val is number {
  return typeof val === 'number' && Number.isFinite(val) && val >= 0;
}

export function parseLocationData(raw: unknown): LocationData | null {
  if (!isPlainRecord(raw)) return null;
  const { lat, lon, city, country, countryCode, timezone, src, accuracy } = raw;
  if (typeof lat !== 'number' || !Number.isFinite(lat) || lat < -90 || lat > 90) return null;
  if (typeof lon !== 'number' || !Number.isFinite(lon) || lon < -180 || lon > 180) return null;
  if (typeof city !== 'string' || city.length > 80) return null;
  if (typeof country !== 'string' || country.length > 80) return null;
  if (
    typeof countryCode !== 'string' ||
    (countryCode !== '' && !/^[A-Za-z]{2}$/.test(countryCode))
  ) {
    return null;
  }
  if (typeof timezone !== 'string' || !/^[A-Za-z0-9_+\-/]{1,64}$/.test(timezone)) {
    return null;
  }
  if (src !== 'gps' && src !== 'ip' && src !== 'fallback' && src !== 'manual') return null;

  return {
    lat,
    lon,
    city,
    country,
    countryCode,
    timezone,
    src,
    ...(typeof accuracy === 'number' && Number.isFinite(accuracy) ? { accuracy } : {}),
  };
}

export function parseStreamHealth(raw: unknown): StreamHealth | null {
  if (!isPlainRecord(raw)) return null;
  const ok = raw.ok === undefined ? 0 : raw.ok;
  const fail = raw.fail === undefined ? 0 : raw.fail;
  const consecFail = raw.consecFail === undefined ? 0 : raw.consecFail;
  const avgMs = raw.avgMs === undefined ? null : raw.avgMs;
  const lastOk = raw.lastOk === undefined ? 0 : raw.lastOk;
  const lastFail = raw.lastFail === undefined ? 0 : raw.lastFail;
  const cooldownUntil = raw.cooldownUntil === undefined ? 0 : raw.cooldownUntil;

  if (
    !isNonNegFinite(ok) ||
    !isNonNegFinite(fail) ||
    !isNonNegFinite(consecFail) ||
    !isNonNegFinite(lastOk) ||
    !isNonNegFinite(lastFail) ||
    !isNonNegFinite(cooldownUntil)
  ) {
    return null;
  }
  if (avgMs !== null && !isNonNegFinite(avgMs)) return null;

  return { ok, fail, consecFail, avgMs, lastOk, lastFail, cooldownUntil };
}

export interface ParsedLegacyReciteState {
  riwayahId?: number | null;
  reciterId?: number | null;
  surahNum?: number;
  time?: number;
  vol?: number;
  repeatMode?: 'off' | 'one' | 'all';
}

export function parseLegacyReciteState(raw: unknown): ParsedLegacyReciteState | null {
  if (!isPlainRecord(raw)) return null;
  const out: ParsedLegacyReciteState = {};

  if (raw.riwayahId === null) {
    out.riwayahId = null;
  } else if (
    typeof raw.riwayahId === 'number' &&
    Number.isInteger(raw.riwayahId) &&
    raw.riwayahId > 0
  ) {
    out.riwayahId = raw.riwayahId;
  } else if (raw.riwayahId !== undefined) {
    return null;
  }

  if (raw.reciterId === null) {
    out.reciterId = null;
  } else if (
    typeof raw.reciterId === 'number' &&
    Number.isInteger(raw.reciterId) &&
    raw.reciterId > 0
  ) {
    out.reciterId = raw.reciterId;
  } else if (raw.reciterId !== undefined) {
    return null;
  }

  if (raw.surahNum !== undefined) {
    if (
      typeof raw.surahNum !== 'number' ||
      !Number.isInteger(raw.surahNum) ||
      raw.surahNum < 1 ||
      raw.surahNum > 114
    ) {
      return null;
    }
    out.surahNum = raw.surahNum;
  }

  if (raw.time !== undefined) {
    if (!isNonNegFinite(raw.time)) return null;
    out.time = raw.time;
  }

  if (raw.vol !== undefined) {
    if (typeof raw.vol !== 'number' || !Number.isFinite(raw.vol) || raw.vol < 0 || raw.vol > 100) {
      return null;
    }
    out.vol = raw.vol;
  }

  if (raw.repeatMode !== undefined) {
    if (raw.repeatMode !== 'off' && raw.repeatMode !== 'one' && raw.repeatMode !== 'all') {
      return null;
    }
    out.repeatMode = raw.repeatMode;
  }

  return out;
}

function sanitizeCountMap(val: unknown): Record<string, number> | null {
  if (val === undefined) return {};
  if (!isPlainRecord(val)) return null;
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(val)) {
    if (typeof v !== 'number' || !Number.isInteger(v) || v < 0) return null;
    out[k] = v;
  }
  return out;
}

export function parseLegacyAzkarProgress(
  raw: unknown,
): Record<AzkarPeriod, Record<string, number>> | null {
  if (!isPlainRecord(raw)) return null;
  const morning = sanitizeCountMap(raw.morning);
  const evening = sanitizeCountMap(raw.evening);
  const sleep = sanitizeCountMap(raw.sleep);
  const wakeup = sanitizeCountMap(raw.wakeup);
  const afterPrayer = sanitizeCountMap(raw['after-prayer']);
  const quranDuas = sanitizeCountMap(raw['quran-duas']);
  const duas = sanitizeCountMap(raw.duas);
  if (!morning || !evening || !sleep || !wakeup || !afterPrayer || !quranDuas || !duas) return null;
  return {
    morning,
    evening,
    sleep,
    wakeup,
    'after-prayer': afterPrayer,
    'quran-duas': quranDuas,
    duas,
  };
}
