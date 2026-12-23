import { create } from 'zustand';
import { audioEngine } from '@/core/audio/audioEngine';
import { OFFLINE_AUDIO_CACHE, db } from '@/core/storage/db';
import {
  V7_MIGRATION_KEY,
  V7_PREFS_KEY,
  migrateLegacyV6Storage,
  type MigratedState,
} from '@/core/storage/migration';
import { failoverEngine } from '@/core/streaming/failoverEngine';
import { PRIMARY_STATIONS } from '@/data/stations';
import { createRadioSlice } from '@/stores/slices/radioSlice';
import { createRecitationSlice } from '@/stores/slices/recitationSlice';
import { createWorshipSlice } from '@/stores/slices/worshipSlice';
import { applyDomTheme, getSystemTheme, persistPrefs, safeSetItem } from '@/stores/storeHelpers';
import type { AppState } from '@/stores/storeTypes';
import type { AppTab, ResolvedTheme } from '@/types/domain';
import { parseDeepLink } from '@/utils/deepLink';

export type { AppState } from '@/stores/storeTypes';

export const useAppStore = create<AppState>()((...a) => {
  const [set, get] = a;
  return {
    ...createRadioSlice(...a),
    ...createRecitationSlice(...a),
    ...createWorshipSlice(...a),

    initialized: false,
    activeTab: 'home',
    searchOpen: false,
    qiblaOpen: false,
    focusMode: false,
    mainPlayerVisible: false,

    theme: 'dark',
    themeMode: 'system',
    volume: 25,
    muted: false,
    madhab: 'shafi',
    prayerBellEnabled: false,
    lastStationId: null,
    playback: audioEngine.getSession(),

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

      audioEngine.setTrackHandlers(
        () => get().playPrevSurah(),
        () => get().playNextSurah(),
      );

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
    setMainPlayerVisible: (visible) => set({ mainPlayerVisible: visible }),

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

    togglePlayPause: () => {
      const s = get();
      const { state, mode } = s.playback;
      if (
        state === 'playing' ||
        state === 'loading' ||
        state === 'connecting' ||
        state === 'buffering' ||
        state === 'reconnecting' ||
        state === 'switching-source'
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

    resetAllUserData: async () => {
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
        'qr_location_v3',
        'qr_prayers_v3',
        'qr_qibla_cache_v1',
        'qr_stream_health_v1',
        'qr_geo_backoff_v1',
        'quran-pwa-install-dismissed-v24',
        V7_PREFS_KEY,
        V7_MIGRATION_KEY,
      ];
      for (const k of keys) {
        try {
          localStorage.removeItem(k);
        } catch {
          // Ignore
        }
      }
      failoverEngine.clear();
      audioEngine.stop();
      try {
        await db.delete();
      } catch {
        // Ignore IndexedDB deletion errors
      }
      if (typeof caches !== 'undefined') {
        try {
          await caches.delete(OFFLINE_AUDIO_CACHE);
        } catch {
          // Ignore Cache Storage errors
        }
      }
      if (typeof window !== 'undefined') {
        window.location.reload();
      }
    },
  };
});
