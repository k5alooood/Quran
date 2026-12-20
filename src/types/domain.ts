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

export interface MushafChapterMeta {
  readonly id: number;
  readonly name_arabic: string;
  readonly name_simple: string;
  readonly revelation_place: 'makkah' | 'madinah';
  readonly verses_count: number;
  readonly bismillah_pre: boolean;
  readonly pages: readonly [number, number];
}

export interface MushafVerse {
  readonly id: number;
  readonly verse_number: number;
  readonly verse_key: string;
  readonly chapter_id?: number;
  readonly text_uthmani: string;
  readonly qpc_uthmani_hafs?: string;
  readonly page_number: number;
  readonly juz_number: number;
  readonly hizb_number?: number;
  readonly sajdah_number?: number | null;
}

export const MUSHAF_DATA_VERSION = 2;
export const MUSHAF_EDITION_ID = 'madinah-mushaf-hafs-1421h-quran-com-v4';

export interface MushafChapterData {
  readonly chapterNumber: number;
  readonly verses: readonly MushafVerse[];
  readonly savedAt: number;
  readonly source: string;
  readonly schemaVersion?: number;
  readonly edition?: string;
}

export interface MushafPageData {
  readonly pageNumber: number;
  readonly verses: readonly MushafVerse[];
  readonly savedAt: number;
  readonly source: string;
  readonly schemaVersion?: number;
  readonly edition?: string;
  readonly verifiedOffline?: boolean;
}

export interface MushafBookmark {
  readonly verseKey: string;
  readonly chapterNumber: number;
  readonly verseNumber: number;
  readonly pageNumber?: number;
  readonly chapterName: string;
  readonly snippet: string;
  readonly savedAt: number;
}

export interface MushafNavigationTarget {
  readonly chapterNumber: number;
  readonly verseNumber: number;
  readonly source: 'url' | 'user' | 'bookmark' | 'khatma' | 'recitation' | 'search' | 'history';
  readonly requestId?: number;
}

export interface MushafReadingPosition {
  readonly chapterNumber: number;
  readonly verseNumber: number;
  readonly pageNumber?: number;
  readonly updatedAt: number;
}

export interface SyncedReciter {
  readonly id: number;
  readonly nameAr: string;
  readonly styleAr: string;
  readonly riwayahAr?: string;
}

export interface AyahTiming {
  readonly verseKey: string;
  readonly fromMs: number;
  readonly toMs: number;
}

export interface VerifiedChapterAudio {
  readonly reciterId: number;
  readonly chapterNumber: number;
  readonly riwayahId?: number;
  readonly audioUrl: string;
  readonly timings: readonly AyahTiming[];
  readonly timingsStatus: 'verified' | 'unavailable' | 'invalid_rejected';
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

export type AzkarPeriod =
  'morning' | 'evening' | 'sleep' | 'wakeup' | 'after-prayer' | 'quran-duas' | 'duas';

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

export type SleepTimerMode = 'minutes' | 'end-of-surah';

export interface SleepTimerState {
  readonly active: boolean;
  readonly mode: SleepTimerMode;
  readonly endsAt: number | null;
  readonly durationMinutes: number;
  readonly fadeOut: boolean;
}

export interface ListeningHistoryItem {
  readonly id: string;
  readonly type: 'radio' | 'recitation';
  readonly title: string;
  readonly subtitle: string;
  readonly lastPlayedAt: number;
  readonly stationId?: string;
  readonly reciterId?: number;
  readonly reciterName?: string;
  readonly riwayahId?: number;
  readonly moshafId?: number;
  readonly surahNumber?: number;
  readonly positionSec?: number;
  readonly audioUrl?: string;
}

export interface PlaylistItem {
  readonly id: string;
  readonly reciterId: number;
  readonly reciterName: string;
  readonly riwayahId: number;
  readonly moshafId: number;
  readonly surahNumber: number;
  readonly surahName: string;
  readonly audioUrl: string;
  readonly addedAt: number;
}

export interface Playlist {
  readonly id: string;
  readonly name: string;
  readonly items: readonly PlaylistItem[];
  readonly createdAt: number;
  readonly updatedAt: number;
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

export type InfoPageSlug = 'about' | 'privacy' | 'sources' | 'faq' | 'contact';

export type AppTab =
  | 'home'
  | 'radio'
  | 'recitations'
  | 'mushaf'
  | 'prayer'
  | 'azkar'
  | 'khatma'
  | 'calendar'
  | 'downloads'
  | 'playlists'
  | 'history'
  | 'favorites'
  | 'stats'
  | 'car'
  | 'settings'
  | 'not-found'
  | InfoPageSlug;
