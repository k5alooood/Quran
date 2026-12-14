import {
  LegacyAzkarProgressSchema,
  LegacyReciteStateSchema,
  LocationDataSchema,
  StreamHealthSchema,
  isSafeHttpsUrl,
} from '@/core/validation/schemas';
import type {
  AzkarPeriod,
  LocationData,
  Madhab,
  ResolvedTheme,
  StreamHealth,
  ThemeMode,
} from '@/types/domain';
import { TASBEEH_TARGETS } from '@/data/azkar';

export const V7_PREFS_KEY = 'qr_v7_prefs';
export const V7_MIGRATION_KEY = 'qr_v7_migrated_v1';

export interface MigratedState {
  favorites: string[];
  theme: ResolvedTheme;
  themeMode: ThemeMode;
  volume: number;
  muted: boolean;
  madhab: Madhab;
  prayerBellEnabled: boolean;
  lastStationId: string | null;
  tasbeehCount: number;
  tasbeehTarget: (typeof TASBEEH_TARGETS)[number];
  azkarDate: string;
  azkarProgress: Record<AzkarPeriod, Record<string, number>>;
  reciteState: {
    riwayahId: number | null;
    reciterId: number | null;
    surahNum: number;
    time: number;
    repeatMode: 'off' | 'one' | 'all';
  };
  location: LocationData | null;
  streamHealth: Record<string, StreamHealth>;
}

function safeJsonParse(raw: string | null): unknown {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function readLegacyAndV7State(storage: Storage = localStorage): MigratedState {
  // Favorites
  let favorites: string[] = [];
  const rawFavs = safeJsonParse(storage.getItem('qr_favs'));
  if (Array.isArray(rawFavs)) {
    favorites = rawFavs.filter((id): id is string => typeof id === 'string' && id.length > 0);
  }

  // Theme (default to 'system' so new users follow device light/dark mode automatically)
  const rawThemeMode = storage.getItem('qr_theme_mode');
  const rawTheme = storage.getItem('qr_theme');
  const themeMode: ThemeMode =
    rawThemeMode === 'manual'
      ? 'manual'
      : rawThemeMode === 'system'
        ? 'system'
        : rawTheme === 'light' || rawTheme === 'dark'
          ? 'manual'
          : 'system';
  const theme: ResolvedTheme = rawTheme === 'light' ? 'light' : 'dark';

  // Volume & mute (default 25% when no saved value)
  const rawVol = storage.getItem('qr_vol');
  const parsedVol = rawVol !== null && rawVol.trim() !== '' ? Number(rawVol) : Number.NaN;
  const volume = Number.isFinite(parsedVol)
    ? Math.min(100, Math.max(0, Math.round(parsedVol)))
    : 25;
  const rawMuted = storage.getItem('qr_muted');
  const muted = rawMuted === '1' || rawMuted === 'true';

  // Prayer settings
  const madhab: Madhab = storage.getItem('qr_madhab') === 'hanafi' ? 'hanafi' : 'shafi';
  const prayerBellEnabled = storage.getItem('qr_bell') === '1';

  // Last station
  const rawLast = storage.getItem('qr_last');
  const lastStationId = rawLast && rawLast.trim() ? rawLast.trim() : null;

  // Tasbeeh
  const parsedTb = Number(storage.getItem('qr_tb'));
  const tasbeehCount = Number.isFinite(parsedTb) && parsedTb >= 0 ? Math.floor(parsedTb) : 0;
  const parsedTgt = Number(storage.getItem('qr_tgt'));
  const validTarget = TASBEEH_TARGETS.find((t) => t === parsedTgt) ?? 99;

  // Azkar progress (with date-aware reset)
  const today = getLocalDateKey();
  const storedDate = storage.getItem('qr_azdate') ?? '';
  let azkarProgress: Record<AzkarPeriod, Record<string, number>> = {
    morning: {},
    evening: {},
    duas: {},
  };
  if (storedDate === today) {
    const parsedAz = LegacyAzkarProgressSchema.safeParse(
      safeJsonParse(storage.getItem('qr_azprog')),
    );
    if (parsedAz.success) {
      azkarProgress = {
        morning: parsedAz.data.morning,
        evening: parsedAz.data.evening,
        duas: parsedAz.data.duas,
      };
    }
  }

  // Recite state
  const parsedRecite = LegacyReciteStateSchema.safeParse(
    safeJsonParse(storage.getItem('qr_recite_state')),
  );
  const reciteState = parsedRecite.success
    ? {
        riwayahId: parsedRecite.data.riwayahId ?? null,
        reciterId: parsedRecite.data.reciterId ?? null,
        surahNum: parsedRecite.data.surahNum ?? 1,
        time: parsedRecite.data.time ?? 0,
        repeatMode: parsedRecite.data.repeatMode ?? 'off',
      }
    : {
        riwayahId: null,
        reciterId: null,
        surahNum: 1,
        time: 0,
        repeatMode: 'off' as const,
      };

  // Location cache
  let location: LocationData | null = null;
  const rawLoc = safeJsonParse(storage.getItem('qr_location_v3')) as {
    ts?: unknown;
    data?: unknown;
  } | null;
  if (rawLoc && typeof rawLoc === 'object' && rawLoc.data) {
    const parsedLoc = LocationDataSchema.safeParse(rawLoc.data);
    if (parsedLoc.success) {
      location = parsedLoc.data;
    }
  }

  // Stream health
  const streamHealth: Record<string, StreamHealth> = {};
  const rawHealth = safeJsonParse(storage.getItem('qr_stream_health_v1'));
  if (rawHealth && typeof rawHealth === 'object' && !Array.isArray(rawHealth)) {
    for (const [url, entry] of Object.entries(rawHealth)) {
      if (!isSafeHttpsUrl(url)) continue;
      const parsed = StreamHealthSchema.safeParse(entry);
      if (parsed.success) {
        streamHealth[url] = parsed.data;
      }
    }
  }

  return {
    favorites,
    theme,
    themeMode,
    volume,
    muted,
    madhab,
    prayerBellEnabled,
    lastStationId,
    tasbeehCount,
    tasbeehTarget: validTarget,
    azkarDate: today,
    azkarProgress,
    reciteState,
    location,
    streamHealth,
  };
}

export function migrateLegacyV6Storage(storage: Storage = localStorage): MigratedState {
  const state = readLegacyAndV7State(storage);
  try {
    if (!storage.getItem(V7_MIGRATION_KEY)) {
      storage.setItem(
        V7_PREFS_KEY,
        JSON.stringify({
          theme: state.theme,
          themeMode: state.themeMode,
          volume: state.volume,
          muted: state.muted,
          madhab: state.madhab,
          prayerBellEnabled: state.prayerBellEnabled,
          lastStationId: state.lastStationId,
          repeatMode: state.reciteState.repeatMode,
        }),
      );
      storage.setItem(V7_MIGRATION_KEY, String(Date.now()));
    }
  } catch {
    // Storage quota or private mode; non-fatal
  }
  return state;
}
