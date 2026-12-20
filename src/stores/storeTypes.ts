import type { StateCreator } from 'zustand';
import type { TASBEEH_TARGETS } from '@/data/constants';
import type {
  AppTab,
  AzkarPeriod,
  DownloadRecord,
  ListeningHistoryItem,
  LocationData,
  Madhab,
  Moshaf,
  MushafBookmark,
  MushafNavigationTarget,
  MushafReadingPosition,
  PlaybackSession,
  Playlist,
  PlaylistItem,
  RadioStation,
  Reciter,
  ResolvedTheme,
  SleepTimerState,
  ThemeMode,
} from '@/types/domain';
import type { ExportedUserBackup } from '@/utils/userDataBackup';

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
  pendingReciterSlug: string | null;
  savedReciteTime: number;
  offlineDownloads: DownloadRecord[];
  activeOfflineUrl: string | null;
  setSelectedRiwayahId: (id: number | null) => void;
  setPendingReciterSlug: (slug: string | null) => void;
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
  previewLocation: LocationData | null;
  setLocation: (location: LocationData) => void;
  setPreviewLocation: (location: LocationData | null) => void;
  commitPreviewLocation: () => void;
  incrementTasbeeh: () => number;
  resetTasbeeh: () => void;
  cycleTasbeehTarget: () => void;
  incrementAzkar: (period: AzkarPeriod, id: string, max: number) => void;
  resetAzkarPeriod: (period: AzkarPeriod) => void;
}

export interface LibrarySlice {
  sleepTimer: SleepTimerState;
  historyEnabled: boolean;
  history: ListeningHistoryItem[];
  playlists: Playlist[];
  activePlaylistId: string | null;
  activePlaylistIndex: number;
  queue: PlaylistItem[];
  mushafPosition: MushafReadingPosition;
  mushafBookmarks: MushafBookmark[];
  pendingMushafTarget: MushafNavigationTarget | null;
  mushafFontSize: number;
  toastMessage: string | null;
  hydrateLibrary: () => void;
  startSleepTimer: (minutes: number, fadeOut?: boolean) => void;
  startEndOfSurahTimer: (fadeOut?: boolean) => void;
  extendSleepTimer: (extraMinutes: number) => void;
  cancelSleepTimer: () => void;
  setHistoryEnabled: (enabled: boolean) => void;
  recordHistory: (item: ListeningHistoryItem) => void;
  removeHistoryItem: (id: string) => void;
  clearHistory: () => void;
  createPlaylist: (name: string) => void;
  renamePlaylist: (id: string, name: string) => void;
  deletePlaylist: (id: string) => void;
  addToPlaylist: (playlistId: string, item: Omit<PlaylistItem, 'id' | 'addedAt'>) => void;
  removeFromPlaylist: (playlistId: string, itemId: string) => void;
  movePlaylistItem: (playlistId: string, fromIndex: number, toIndex: number) => void;
  playPlaylist: (playlistId: string, startIndex?: number) => void;
  addToQueueNext: (item: Omit<PlaylistItem, 'id' | 'addedAt'>) => void;
  clearQueue: () => void;
  setMushafPosition: (chapterNumber: number, verseNumber?: number, pageNumber?: number) => void;
  setPendingMushafTarget: (target: MushafNavigationTarget | null) => void;
  requestMushafAyahNavigation: (
    chapterNumber: number,
    verseNumber: number,
    source: MushafNavigationTarget['source'],
  ) => void;
  replaceMushafBookmarks: (bookmarks: MushafBookmark[]) => void;
  toggleMushafBookmark: (bookmark: Omit<MushafBookmark, 'savedAt'>) => void;
  setMushafFontSize: (size: number) => void;
  showToast: (message: string) => void;
  clearToast: () => void;
}

export interface AppState extends RadioSlice, RecitationSlice, WorshipSlice, LibrarySlice {
  initialized: boolean;
  activeTab: AppTab;
  activeAzkarPeriod: AzkarPeriod;
  focusTasbih: boolean;
  searchOpen: boolean;
  qiblaOpen: boolean;
  focusMode: boolean;
  sleepTimerOpen: boolean;
  mainPlayerVisible: boolean;
  theme: ResolvedTheme;
  themeMode: ThemeMode;
  amoledMode: boolean;
  dataSaverEnabled: boolean;
  volume: number;
  muted: boolean;
  madhab: Madhab;
  prayerBellEnabled: boolean;
  lastStationId: string | null;
  playback: PlaybackSession;

  initFromStorage: () => void;
  setActiveTab: (tab: AppTab, options?: { skipUrl?: boolean; replaceUrl?: boolean }) => void;
  setActiveAzkarPeriod: (period: AzkarPeriod) => void;
  setFocusTasbih: (focus: boolean) => void;
  setSearchOpen: (open: boolean) => void;
  setQiblaOpen: (open: boolean) => void;
  setFocusMode: (open: boolean) => void;
  setSleepTimerOpen: (open: boolean) => void;
  setMainPlayerVisible: (visible: boolean) => void;
  setTheme: (theme: ResolvedTheme, mode?: ThemeMode) => void;
  setThemeModeSystem: () => void;
  toggleAmoledMode: () => void;
  toggleDataSaver: () => void;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
  setMadhab: (madhab: Madhab) => void;
  togglePrayerBell: () => void;
  togglePlayPause: () => void;
  exportUserBackup: () => ExportedUserBackup;
  importUserBackup: (backup: ExportedUserBackup, mode: 'merge' | 'replace') => boolean;
  resetPreferencesOnly: () => void;
  resetAllUserData: () => Promise<void>;
}

export type AppSliceCreator<T> = StateCreator<AppState, [], [], T>;
