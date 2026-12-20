export type ThemeMode = 'system' | 'manual';
export type ResolvedTheme = 'light' | 'dark';
export type Madhab = 'shafi' | 'hanafi';
export type StationCategory = 'رسمية' | 'قراء' | 'دولية';

export interface StreamSource {
  readonly url: string;
  readonly protocol: 'direct_audio' | 'hls';
  readonly priority: number;
}

export interface RadioStation {
  readonly id: string;
  readonly name: string;
  readonly nameEn?: string;
  readonly cat: string;
  readonly country: string;
  readonly countryCode?: string;
  readonly url: string;
  readonly bk?: string;
  readonly bk2?: string;
  readonly fallbacks?: readonly string[];
  readonly external?: boolean;
  readonly source?: string;
  readonly protocol?: 'direct_audio' | 'hls';
  readonly lastVerifiedAt?: string;
}

export interface StreamHealth {
  ok: number;
  fail: number;
  consecFail: number;
  avgMs: number | null;
  lastOk: number;
  lastFail: number;
  cooldownUntil: number;
}

export type PlaybackState =
  | 'idle'
  | 'loading'
  | 'connecting'
  | 'buffering'
  | 'playing'
  | 'paused'
  | 'reconnecting'
  | 'switching-source'
  | 'offline'
  | 'ended'
  | 'error';

export type ActiveAudioMode = 'radio' | 'recitation' | null;

export interface PlaybackSession {
  readonly sessionId: number;
  readonly mode: ActiveAudioMode;
  readonly state: PlaybackState;
  readonly title: string;
  readonly subtitle: string;
  readonly activeUrl: string | null;
  readonly isUsingBackup: boolean;
  readonly retryAttempt: number;
  readonly errorMessage: string | null;
  readonly currentTime: number;
  readonly duration: number;
}

export interface Riwayah {
  readonly id: number;
  readonly name: string;
}

export interface Moshaf {
  readonly id: number;
  readonly name: string;
  readonly server: string;
  readonly surah_list: string;
  readonly surah_total?: number | undefined;
  readonly moshaf_type?: number | undefined;
}

export interface Reciter {
  readonly id: number;
  readonly name: string;
  readonly letter?: string | undefined;
  readonly moshaf: readonly Moshaf[];
}

export interface Surah {
  readonly number: number;
  readonly name: string;
}

export interface Recitation {
  readonly reciterId: number;
  readonly reciterName: string;
  readonly riwayahId: number;
  readonly moshafId: number;
  readonly surahNumber: number;
  readonly surahName: string;
  readonly audioUrl: string;
}

export type PrayerKey = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export interface PrayerTimeItem {
  readonly key: PrayerKey;
  readonly nameAr: string;
  readonly timeStr: string;
  readonly timeRaw: string;
  readonly ts: number;
  readonly methodKey: string;
}

export interface PrayerSchedule {
  readonly dateKey: string;
  readonly madhab: Madhab;
  readonly methodKey: string;
  readonly methodLabel: string;
  readonly prayers: readonly PrayerTimeItem[];
  readonly isFallback: boolean;
}

export interface LocationData {
  readonly lat: number;
  readonly lon: number;
  readonly city: string;
  readonly country: string;
  readonly countryCode: string;
  readonly timezone: string;
  readonly src: 'gps' | 'ip' | 'fallback' | 'manual';
  readonly accuracy?: number | undefined;
}

export type QiblaAlignment = 'perfect' | 'aligned' | 'close' | 'off';

export interface QiblaState {
  readonly bearing: number;
  readonly distanceKm: number;
  readonly compassDirectionAr: string;
  readonly heading: number | null;
  readonly diff: number | null;
  readonly alignment: QiblaAlignment | null;
  readonly sensorStatus: 'idle' | 'requesting' | 'active' | 'unsupported' | 'denied';
  readonly needsCalibration: boolean;
}

export type AzkarPeriod = 'morning' | 'evening' | 'duas';

export interface AzkarItem {
  readonly id: string;
  readonly text: string;
  readonly attribution: string;
  readonly targetCount: number;
}

export interface TasbeehSession {
  readonly count: number;
  readonly target: 33 | 66 | 99 | 100 | 1000;
}

export interface UserPreferences {
  readonly theme: ResolvedTheme;
  readonly themeMode: ThemeMode;
  readonly volume: number;
  readonly muted: boolean;
  readonly madhab: Madhab;
  readonly prayerBellEnabled: boolean;
  readonly lastStationId: string | null;
  readonly repeatMode: 'off' | 'one' | 'all';
}

export interface DownloadRecord {
  readonly url: string;
  readonly reciterId: number;
  readonly reciterName: string;
  readonly surahNumber: number;
  readonly surahName: string;
  readonly savedAt: number;
  readonly sizeBytes?: number;
}

export type AppTab =
  'home' | 'radio' | 'recitations' | 'prayer' | 'azkar' | 'favorites' | 'settings';
