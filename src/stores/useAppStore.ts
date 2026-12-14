import { create } from 'zustand';
import { audioEngine } from '@/core/audio/audioEngine';
import { V7_PREFS_KEY, migrateLegacyV6Storage, type MigratedState } from '@/core/storage/migration';
import { PRIMARY_STATIONS } from '@/data/stations';
import { TASBEEH_TARGETS } from '@/data/azkar';
import { getSurahName } from '@/data/surahs';
import {
  buildSurahAudioUrl,
  getMoshafSurahIds,
  pickPreferredMoshaf,
} from '@/services/recitationService';
import { parseDeepLink } from '@/utils/deepLink';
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

interface AppState {
  initialized: boolean;
  activeTab: AppTab;
  searchOpen: boolean;
  qiblaOpen: boolean;
  focusMode: boolean;

  // Theme & preferences
  theme: ResolvedTheme;
  themeMode: ThemeMode;
  volume: number;
  muted: boolean;
  madhab: Madhab;
  prayerBellEnabled: boolean;
  lastStationId: string | null;

  // Radio
  stations: readonly RadioStation[];
  worldwideStations: readonly RadioStation[];
  favorites: string[];
  activeStationId: string | null;
  pendingDeepLinkStationId: string | null;

  // Audio session
  playback: PlaybackSession;

  // Recitations
  selectedRiwayahId: number | null;
  selectedReciter: Reciter | null;
  selectedMoshaf: Moshaf | null;
  currentSurahNum: number;
  repeatMode: 'off' | 'one' | 'all';
  savedReciterId: number | null;
  savedReciteTime: number;
  offlineDownloads: DownloadRecord[];
  activeOfflineUrl: string | null;

  // Worship
  tasbeehCount: number;
  tasbeehTarget: (typeof TASBEEH_TARGETS)[number];
  azkarDate: string;
  azkarProgress: Record<AzkarPeriod, Record<string, number>>;

  // Location
  location: LocationData | null;

  // Actions
  initFromStorage: () => void;
  setActiveTab: (tab: AppTab) => void;
  setSearchOpen: (open: boolean) => void;
  setQiblaOpen: (open: boolean) => void;
  setFocusMode: (open: boolean) => void;

  setTheme: (theme: ResolvedTheme, mode?: ThemeMode) => void;
  setThemeModeSystem: () => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  toggleFavorite: (stationId: string) => void;
  setWorldwideStations: (stations: RadioStation[]) => void;

  playStation: (station: RadioStation) => void;
  togglePlayPause: () => void;
  playNextStation: () => void;
  playPrevStation: () => void;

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

  setMadhab: (madhab: Madhab) => void;
  togglePrayerBell: () => void;
  setLocation: (location: LocationData) => void;

  incrementTasbeeh: () => number;
  resetTasbeeh: () => void;
  cycleTasbeehTarget: () => void;
  incrementAzkar: (period: AzkarPeriod, id: string, max: number) => void;
  resetAzkarPeriod: (period: AzkarPeriod) => void;
  resetAllUserData: () => void;
}

function applyDomTheme(resolved: ResolvedTheme): void {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-theme', resolved);
  const meta = document.getElementById('themeColorMeta');
  if (meta) {
    meta.setAttribute('content', resolved === 'light' ? '#f0f1ee' : '#0e0d0a');
  }
}

function getSystemTheme(): ResolvedTheme {
  if (typeof window === 'undefined' || !window.matchMedia) return 'dark';
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

function safeSetItem(key: string, val: string): void {
  try {
    localStorage.setItem(key, val);
  } catch {
    // Ignore storage errors
  }
}

function persistPrefs(
  state: Pick<
    AppState,
    | 'theme'
    | 'themeMode'
    | 'volume'
    | 'muted'
    | 'madhab'
    | 'prayerBellEnabled'
    | 'lastStationId'
    | 'repeatMode'
  >,
): void {
  safeSetItem(
    V7_PREFS_KEY,
    JSON.stringify({
      theme: state.theme,
      themeMode: state.themeMode,
      volume: state.volume,
      muted: state.muted,
      madhab: state.madhab,
      prayerBellEnabled: state.prayerBellEnabled,
      lastStationId: state.lastStationId,
      repeatMode: state.repeatMode,
    }),
  );
  safeSetItem('qr_theme', state.theme);
  safeSetItem('qr_theme_mode', state.themeMode);
  safeSetItem('qr_vol', String(state.volume));
  safeSetItem('qr_muted', state.muted ? '1' : '0');
  safeSetItem('qr_madhab', state.madhab);
  safeSetItem('qr_bell', state.prayerBellEnabled ? '1' : '0');
  if (state.lastStationId) {
    safeSetItem('qr_last', state.lastStationId);
  }
}

export const useAppStore = create<AppState>((set, get) => ({
  initialized: false,
  activeTab: 'home',
  searchOpen: false,
  qiblaOpen: false,
  focusMode: false,

  theme: 'dark',
  themeMode: 'system',
  volume: 25,
  muted: false,
  madhab: 'shafi',
  prayerBellEnabled: false,
  lastStationId: null,

  stations: PRIMARY_STATIONS,
  worldwideStations: [],
  favorites: [],
  activeStationId: null,
  pendingDeepLinkStationId: null,

  playback: audioEngine.getSession(),

  selectedRiwayahId: null,
  selectedReciter: null,
  selectedMoshaf: null,
  currentSurahNum: 1,
  repeatMode: 'off',
  savedReciterId: null,
  savedReciteTime: 0,
  offlineDownloads: [],
  activeOfflineUrl: null,

  tasbeehCount: 0,
  tasbeehTarget: 99,
  azkarDate: '',
  azkarProgress: { morning: {}, evening: {}, duas: {} },

  location: null,

  initFromStorage: () => {
    if (get().initialized) return;
    const migrated: MigratedState = migrateLegacyV6Storage();
    const resolvedTheme = migrated.themeMode === 'system' ? getSystemTheme() : migrated.theme;
    applyDomTheme(resolvedTheme);
    audioEngine.setVolume(migrated.volume, migrated.muted);

    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      const media = window.matchMedia('(prefers-color-scheme: light)');
      media.addEventListener('change', (e) => {
        if (get().themeMode === 'system') {
          const nextTheme: ResolvedTheme = e.matches ? 'light' : 'dark';
          applyDomTheme(nextTheme);
          set({ theme: nextTheme });
        }
      });
    }

    let lastSavedTime = -1;
    audioEngine.subscribe((session) => {
      set({ playback: session });
      if (
        session.mode === 'recitation' &&
        session.state === 'playing' &&
        Math.abs(session.currentTime - lastSavedTime) >= 5
      ) {
        lastSavedTime = session.currentTime;
        const s = get();
        safeSetItem(
          'qr_recite_state',
          JSON.stringify({
            riwayahId: s.selectedRiwayahId,
            reciterId: s.selectedReciter?.id ?? null,
            surahNum: s.currentSurahNum,
            time: Math.floor(session.currentTime),
            vol: s.volume,
            repeatMode: s.repeatMode,
          }),
        );
      }
    });

    audioEngine.setOnRecitationEnded(() => {
      const s = get();
      if (s.repeatMode === 'one') {
        s.playSurah(s.currentSurahNum, 0);
      } else if (s.repeatMode === 'all') {
        s.playNextSurah();
      }
    });

    // Centralized deep-link parsing (?s=... and #hash)
    let initialTab: AppTab = 'home';
    let initialActiveStationId: string | null = migrated.lastStationId;
    let pendingDeepLinkStationId: string | null = null;

    if (typeof window !== 'undefined') {
      const parsedLink = parseDeepLink(window.location.search, window.location.hash);
      if (parsedLink.tab) {
        initialTab = parsedLink.tab;
      }
      if (parsedLink.stationId) {
        const matched = PRIMARY_STATIONS.find((st) => st.id === parsedLink.stationId);
        if (matched) {
          initialActiveStationId = matched.id;
          audioEngine.selectStationPreview(matched);
          if (!parsedLink.tab) initialTab = 'home';
        } else {
          pendingDeepLinkStationId = parsedLink.stationId;
        }
      } else if (migrated.lastStationId) {
        const lastSt = PRIMARY_STATIONS.find((st) => st.id === migrated.lastStationId);
        if (lastSt) {
          audioEngine.selectStationPreview(lastSt);
        }
      }
    }

    set({
      initialized: true,
      activeTab: initialTab,
      activeStationId: initialActiveStationId,
      pendingDeepLinkStationId,
      theme: resolvedTheme,
      themeMode: migrated.themeMode,
      volume: migrated.volume,
      muted: migrated.muted,
      madhab: migrated.madhab,
      prayerBellEnabled: migrated.prayerBellEnabled,
      lastStationId: migrated.lastStationId,
      favorites: migrated.favorites,
      tasbeehCount: migrated.tasbeehCount,
      tasbeehTarget: migrated.tasbeehTarget,
      azkarDate: migrated.azkarDate,
      azkarProgress: migrated.azkarProgress,
      selectedRiwayahId: migrated.reciteState.riwayahId,
      currentSurahNum: migrated.reciteState.surahNum,
      repeatMode: migrated.reciteState.repeatMode,
      savedReciterId: migrated.reciteState.reciterId,
      savedReciteTime: migrated.reciteState.time,
      location: migrated.location,
    });
  },

  setActiveTab: (tab) => set({ activeTab: tab }),
  setSearchOpen: (open) => set({ searchOpen: open }),
  setQiblaOpen: (open) => set({ qiblaOpen: open }),
  setFocusMode: (open) => set({ focusMode: open }),

  setTheme: (theme, mode = 'manual') => {
    applyDomTheme(theme);
    set((s) => {
      const next = { ...s, theme, themeMode: mode };
      persistPrefs(next);
      return { theme, themeMode: mode };
    });
  },

  setThemeModeSystem: () => {
    const resolved = getSystemTheme();
    applyDomTheme(resolved);
    set((s) => {
      const next = { ...s, theme: resolved, themeMode: 'system' as const };
      persistPrefs(next);
      return { theme: resolved, themeMode: 'system' };
    });
  },

  setVolume: (vol) => {
    const clamped = Math.min(100, Math.max(0, Math.round(vol)));
    const muted = clamped === 0;
    audioEngine.setVolume(clamped, muted);
    set((s) => {
      const next = { ...s, volume: clamped, muted };
      persistPrefs(next);
      return { volume: clamped, muted };
    });
  },

  toggleMute: () => {
    set((s) => {
      const muted = !s.muted;
      audioEngine.setVolume(s.volume, muted);
      const next = { ...s, muted };
      persistPrefs(next);
      return { muted };
    });
  },

  toggleFavorite: (stationId) => {
    set((s) => {
      const exists = s.favorites.includes(stationId);
      const favorites = exists
        ? s.favorites.filter((id) => id !== stationId)
        : [...s.favorites, stationId];
      safeSetItem('qr_favs', JSON.stringify(favorites));
      return { favorites };
    });
  },

  setWorldwideStations: (worldwideStations) => {
    const pendingId = get().pendingDeepLinkStationId;
    if (pendingId) {
      const matched = worldwideStations.find((st) => st.id === pendingId);
      if (matched) {
        audioEngine.selectStationPreview(matched);
        set({
          worldwideStations,
          activeStationId: matched.id,
          pendingDeepLinkStationId: null,
        });
        return;
      }
    }
    set({ worldwideStations, pendingDeepLinkStationId: null });
  },

  playStation: (station) => {
    set((s) => {
      const next = { ...s, activeStationId: station.id, lastStationId: station.id };
      persistPrefs(next);
      return { activeStationId: station.id, lastStationId: station.id };
    });
    void audioEngine.playRadio(station);
  },

  togglePlayPause: () => {
    const s = get();
    const { state, mode } = s.playback;
    if (
      state === 'playing' ||
      state === 'loading' ||
      state === 'connecting' ||
      state === 'buffering'
    ) {
      audioEngine.pause();
      return;
    }
    if (mode === 'radio' || mode === 'recitation') {
      void audioEngine.resume();
      return;
    }
    const targetStation = s.stations.find((st) => st.id === s.lastStationId) ?? s.stations[0];
    if (targetStation) {
      s.playStation(targetStation);
    }
  },

  playNextStation: () => {
    const s = get();
    const list = s.stations;
    if (!list.length) return;
    const idx = list.findIndex((st) => st.id === s.activeStationId);
    const next = list[(idx + 1) % list.length];
    if (next) s.playStation(next);
  },

  playPrevStation: () => {
    const s = get();
    const list = s.stations;
    if (!list.length) return;
    const idx = list.findIndex((st) => st.id === s.activeStationId);
    const prev = list[(idx - 1 + list.length) % list.length];
    if (prev) s.playStation(prev);
  },

  setSelectedRiwayahId: (id) => set({ selectedRiwayahId: id }),

  selectReciter: (reciter) => {
    const moshaf = pickPreferredMoshaf(reciter);
    set({ selectedReciter: reciter, selectedMoshaf: moshaf });
  },

  clearSelectedReciter: () => set({ selectedReciter: null, selectedMoshaf: null }),

  setSelectedMoshaf: (moshaf) => set({ selectedMoshaf: moshaf }),

  setOfflineDownloads: (offlineDownloads) => set({ offlineDownloads }),

  playOfflineDownload: (record) => {
    set({ currentSurahNum: record.surahNumber, activeOfflineUrl: record.url });
    void audioEngine.playRecitation(
      {
        reciterId: record.reciterId,
        reciterName: record.reciterName,
        riwayahId: get().selectedRiwayahId ?? 1,
        moshafId: 0,
        surahNumber: record.surahNumber,
        surahName: record.surahName,
        audioUrl: record.url,
      },
      0,
    );
  },

  playSurah: (surahNum, initialTime = 0) => {
    const s = get();
    if (!s.selectedReciter || !s.selectedMoshaf) return;
    const url = buildSurahAudioUrl(s.selectedMoshaf, surahNum);
    if (!url) return;
    set({
      currentSurahNum: surahNum,
      activeOfflineUrl: null,
      savedReciterId: s.selectedReciter.id,
      savedReciteTime: initialTime,
    });
    safeSetItem(
      'qr_recite_state',
      JSON.stringify({
        riwayahId: s.selectedRiwayahId,
        reciterId: s.selectedReciter.id,
        surahNum,
        time: initialTime,
        vol: s.volume,
        repeatMode: s.repeatMode,
      }),
    );
    void audioEngine.playRecitation(
      {
        reciterId: s.selectedReciter.id,
        reciterName: s.selectedReciter.name,
        riwayahId: s.selectedRiwayahId ?? 1,
        moshafId: s.selectedMoshaf.id,
        surahNumber: surahNum,
        surahName: getSurahName(surahNum),
        audioUrl: url,
      },
      initialTime,
    );
  },

  playNextSurah: () => {
    const s = get();
    if (s.activeOfflineUrl && s.offlineDownloads.length > 0) {
      const idx = s.offlineDownloads.findIndex((d) => d.url === s.activeOfflineUrl);
      const next = s.offlineDownloads[(idx + 1) % s.offlineDownloads.length];
      if (next) s.playOfflineDownload(next);
      return;
    }
    const ids = getMoshafSurahIds(s.selectedMoshaf);
    const idx = ids.indexOf(s.currentSurahNum);
    const nextNum = ids[(idx + 1) % ids.length] ?? 1;
    s.playSurah(nextNum, 0);
  },

  playPrevSurah: () => {
    const s = get();
    if (s.activeOfflineUrl && s.offlineDownloads.length > 0) {
      const idx = s.offlineDownloads.findIndex((d) => d.url === s.activeOfflineUrl);
      const prev =
        s.offlineDownloads[(idx - 1 + s.offlineDownloads.length) % s.offlineDownloads.length];
      if (prev) s.playOfflineDownload(prev);
      return;
    }
    const ids = getMoshafSurahIds(s.selectedMoshaf);
    const idx = ids.indexOf(s.currentSurahNum);
    const prevNum = ids[(idx - 1 + ids.length) % ids.length] ?? 1;
    s.playSurah(prevNum, 0);
  },

  cycleRepeatMode: () => {
    const order: Array<'off' | 'one' | 'all'> = ['off', 'one', 'all'];
    set((s) => {
      const nextMode = order[(order.indexOf(s.repeatMode) + 1) % order.length] ?? 'off';
      const next = { ...s, repeatMode: nextMode };
      persistPrefs(next);
      return { repeatMode: nextMode };
    });
  },

  setMadhab: (madhab) => {
    set((s) => {
      const next = { ...s, madhab };
      persistPrefs(next);
      return { madhab };
    });
  },

  togglePrayerBell: () => {
    set((s) => {
      const prayerBellEnabled = !s.prayerBellEnabled;
      const next = { ...s, prayerBellEnabled };
      persistPrefs(next);
      return { prayerBellEnabled };
    });
  },

  setLocation: (location) => set({ location }),

  incrementTasbeeh: () => {
    let nextCount = 0;
    set((s) => {
      nextCount = s.tasbeehCount + 1;
      safeSetItem('qr_tb', String(nextCount));
      return { tasbeehCount: nextCount };
    });
    return nextCount;
  },

  resetTasbeeh: () => {
    safeSetItem('qr_tb', '0');
    set({ tasbeehCount: 0 });
  },

  cycleTasbeehTarget: () => {
    set((s) => {
      const idx = TASBEEH_TARGETS.indexOf(s.tasbeehTarget);
      const nextTarget = TASBEEH_TARGETS[(idx + 1) % TASBEEH_TARGETS.length] ?? 99;
      safeSetItem('qr_tgt', String(nextTarget));
      return { tasbeehTarget: nextTarget };
    });
  },

  incrementAzkar: (period, id, max) => {
    set((s) => {
      const current = s.azkarProgress[period][id] ?? 0;
      if (current >= max) return s;
      const nextProg: Record<AzkarPeriod, Record<string, number>> = {
        morning: { ...s.azkarProgress.morning },
        evening: { ...s.azkarProgress.evening },
        duas: { ...s.azkarProgress.duas },
      };
      nextProg[period][id] = current + 1;
      safeSetItem('qr_azprog', JSON.stringify(nextProg));
      safeSetItem('qr_azdate', s.azkarDate);
      return { azkarProgress: nextProg };
    });
  },

  resetAzkarPeriod: (period) => {
    set((s) => {
      const nextProg: Record<AzkarPeriod, Record<string, number>> = {
        morning: period === 'morning' ? {} : { ...s.azkarProgress.morning },
        evening: period === 'evening' ? {} : { ...s.azkarProgress.evening },
        duas: period === 'duas' ? {} : { ...s.azkarProgress.duas },
      };
      safeSetItem('qr_azprog', JSON.stringify(nextProg));
      return { azkarProgress: nextProg };
    });
  },

  resetAllUserData: () => {
    const keys = [
      'qr_favs',
      'qr_tb',
      'qr_tgt',
      'qr_azprog',
      'qr_azdate',
      'qr_vol',
      'qr_muted',
      'qr_theme',
      'qr_theme_mode',
      'qr_last',
      'qr_visits',
      'qr_bell',
      'qr_madhab',
      'qr_recite_state',
      V7_PREFS_KEY,
    ];
    for (const k of keys) {
      try {
        localStorage.removeItem(k);
      } catch {
        // Ignore
      }
    }
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  },
}));
