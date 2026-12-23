import type { StateCreator } from 'zustand';
import type { TASBEEH_TARGETS } from '@/data/constants';
import type {
  AppTab,
  AzkarPeriod,
  DownloadRecord,
  LocationData,
  Madhab,
  Moshaf,
  PlaybackSession,
  RadioStation,
  Reciter,
  ResolvedTheme,
  ThemeMode,
} from '@/types/domain';

export interface RadioSlice {
  stations: readonly RadioStation[];
  worldwideStations: readonly RadioStation[];
  favorites: string[];
  activeStationId: string | null;
  pendingDeepLinkStationId: string | null;
  toggleFavorite: (stationId: string) => void;
  setWorldwideStations: (stations: RadioStation[]) => void;
  playStation: (station: RadioStation) => void;
  playNextStation: () => void;
  playPrevStation: () => void;
}

export interface RecitationSlice {
  selectedRiwayahId: number | null;
  selectedReciter: Reciter | null;
  selectedMoshaf: Moshaf | null;
  currentSurahNum: number;
  repeatMode: 'off' | 'one' | 'all';
  savedReciterId: number | null;
  savedReciteTime: number;
  offlineDownloads: DownloadRecord[];
  activeOfflineUrl: string | null;
  setSelectedRiwayahId: (id: number | null) => void;
  selectReciter: (reciter: Reciter) => void;
  clearSelectedReciter: () => void;
  setSelectedMoshaf: (moshaf: Moshaf) => void;
  setOfflineDownloads: (records: DownloadRecord[]) => void;
  playSurah: (surahNum: number, initialTime?: number) => void;
  playOfflineDownload: (record: DownloadRecord) => void;
  playNextSurah: () => void;
  playPrevSurah: () => void;
  cycleRepeatMode: () => void;
}

export interface WorshipSlice {
  tasbeehCount: number;
  tasbeehTarget: (typeof TASBEEH_TARGETS)[number];
  azkarDate: string;
  azkarProgress: Record<AzkarPeriod, Record<string, number>>;
  location: LocationData | null;
  setLocation: (location: LocationData) => void;
  syncAzkarDate: (dateKey?: string) => void;
  incrementTasbeeh: () => number;
  resetTasbeeh: () => void;
  cycleTasbeehTarget: () => void;
  incrementAzkar: (period: AzkarPeriod, id: string, max: number) => void;
  resetAzkarPeriod: (period: AzkarPeriod) => void;
}

export interface AppState extends RadioSlice, RecitationSlice, WorshipSlice {
  initialized: boolean;
  activeTab: AppTab;
  searchOpen: boolean;
  qiblaOpen: boolean;
  focusMode: boolean;
  mainPlayerVisible: boolean;

  theme: ResolvedTheme;
  themeMode: ThemeMode;
  volume: number;
  muted: boolean;
  madhab: Madhab;
  prayerBellEnabled: boolean;
  lastStationId: string | null;

  playback: PlaybackSession;

  initFromStorage: () => void;
  setActiveTab: (tab: AppTab) => void;
  setSearchOpen: (open: boolean) => void;
  setQiblaOpen: (open: boolean) => void;
  setFocusMode: (open: boolean) => void;
  setMainPlayerVisible: (visible: boolean) => void;
  setTheme: (theme: ResolvedTheme, mode?: ThemeMode) => void;
  setThemeModeSystem: () => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  togglePlayPause: () => void;
  setMadhab: (madhab: Madhab) => void;
  togglePrayerBell: () => void;
  resetAllUserData: () => Promise<void>;
}

export type AppSliceCreator<T> = StateCreator<AppState, [], [], T>;
