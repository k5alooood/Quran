import { create } from 'zustand';
import { audioEngine } from '@/core/audio/audioEngine';
import { V7_PREFS_KEY, migrateLegacyV6Storage, type MigratedState } from '@/core/storage/migration';
import { PRIMARY_STATIONS } from '@/data/stations';
import { PRESET_CITIES } from '@/services/locationService';
import {
  HISTORY_KEY,
  INITIAL_SLEEP_TIMER,
  MUSHAF_BOOKMARKS_KEY,
  MUSHAF_POS_KEY,
  PLAYLISTS_KEY,
  SLEEP_TIMER_KEY,
  createLibrarySlice,
} from '@/stores/slices/librarySlice';
import { createRadioSlice } from '@/stores/slices/radioSlice';
import { createRecitationSlice } from '@/stores/slices/recitationSlice';
import { createWorshipSlice, emptyAzkarProgress } from '@/stores/slices/worshipSlice';
import { applyDomTheme, getSystemTheme, persistPrefs, safeSetItem } from '@/stores/storeHelpers';
import type { AppState } from '@/stores/storeTypes';
import type { AppTab, AzkarPeriod, ResolvedTheme } from '@/types/domain';
import { parseDeepLink } from '@/utils/deepLink';

export type { AppState } from '@/stores/storeTypes';

export const useAppStore = create<AppState>()((...a) => {
  const [set, get] = a;
  return {
    ...createRadioSlice(...a),
    ...createRecitationSlice(...a),
    ...createWorshipSlice(...a),
    ...createLibrarySlice(...a),

    initialized: false,
    activeTab: 'home',
    activeAzkarPeriod: 'morning',
    searchOpen: false,
    qiblaOpen: false,
    focusMode: false,
    sleepTimerOpen: false,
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
          if (s.selectedReciter && s.selectedMoshaf) {
            s.recordHistory({
              id: `rec-${s.selectedReciter.id}-${s.currentSurahNum}`,
              type: 'recitation',
              title: session.title,
              subtitle: session.subtitle,
              lastPlayedAt: Date.now(),
              reciterId: s.selectedReciter.id,
              reciterName: s.selectedReciter.name,
              riwayahId: s.selectedRiwayahId ?? 1,
              moshafId: s.selectedMoshaf.id,
              surahNumber: s.currentSurahNum,
              positionSec: Math.floor(session.currentTime),
              ...(session.activeUrl ? { audioUrl: session.activeUrl } : {}),
            });
          }
        }
      });

      audioEngine.setOnPlaybackStarted((session, meta) => {
        const s = get();
        if (session.mode === 'radio' && meta.station) {
          s.recordHistory({
            id: `radio-${meta.station.id}`,
            type: 'radio',
            title: meta.station.name,
            subtitle: meta.station.cat,
            lastPlayedAt: Date.now(),
            stationId: meta.station.id,
          });
        } else if (session.mode === 'recitation' && meta.recitation) {
          const rec = meta.recitation;
          s.recordHistory({
            id: `rec-${rec.reciterId}-${rec.surahNumber}`,
            type: 'recitation',
            title: `سورة ${rec.surahName}`,
            subtitle: rec.reciterName,
            lastPlayedAt: Date.now(),
            reciterId: rec.reciterId,
            reciterName: rec.reciterName,
            riwayahId: rec.riwayahId,
            moshafId: rec.moshafId,
            surahNumber: rec.surahNumber,
            positionSec: Math.floor(session.currentTime),
            audioUrl: rec.audioUrl,
          });
        }
      });

      audioEngine.setOnRecitationEnded(() => {
        const s = get();
        if (s.sleepTimer.active && s.sleepTimer.mode === 'end-of-surah') {
          safeSetItem(SLEEP_TIMER_KEY, JSON.stringify(INITIAL_SLEEP_TIMER));
          set({ sleepTimer: INITIAL_SLEEP_TIMER });
          s.showToast('انتهت السورة وتوقف التشغيل حسب مؤقت النوم');
          return;
        }
        if (s.repeatMode === 'one') {
          s.playSurah(s.currentSurahNum, 0);
          return;
        }
        if (s.queue.length > 0) {
          const [nextItem, ...rest] = s.queue;
          set({ queue: rest });
          if (nextItem) {
            void audioEngine.playRecitation(
              {
                reciterId: nextItem.reciterId,
                reciterName: nextItem.reciterName,
                riwayahId: nextItem.riwayahId,
                moshafId: nextItem.moshafId,
                surahNumber: nextItem.surahNumber,
                surahName: nextItem.surahName,
                audioUrl: nextItem.audioUrl,
              },
              0,
            );
            return;
          }
        }
        if (s.activePlaylistId) {
          const pl = s.playlists.find((p) => p.id === s.activePlaylistId);
          if (pl && pl.items.length > 0) {
            const nextIdx = s.activePlaylistIndex + 1;
            if (nextIdx < pl.items.length) {
              s.playPlaylist(pl.id, nextIdx);
              return;
            }
            if (s.repeatMode === 'all') {
              s.playPlaylist(pl.id, 0);
              return;
            }
          }
        }
        if (s.repeatMode === 'all') {
          s.playNextSurah();
        }
      });

      let initialTab: AppTab = 'home';
      let initialActiveStationId: string | null = migrated.lastStationId;
      let pendingDeepLinkStationId: string | null = null;
      let initialAzkarPeriod: AzkarPeriod = 'morning';
      let initialOpenQibla = false;
      const initialLocation = migrated.location;
      let initialPreviewLocation = null;
      let initialSurahNum = migrated.reciteState.surahNum;
      let initialReciterId = migrated.reciteState.reciterId;
      let initialReciteTime = migrated.reciteState.time;

      if (typeof window !== 'undefined') {
        const parsedLink = parseDeepLink(
          window.location.search,
          window.location.hash,
          window.location.pathname,
        );
        if (parsedLink.tab) {
          initialTab = parsedLink.tab;
        }
        if (parsedLink.azkarPeriod) {
          initialAzkarPeriod = parsedLink.azkarPeriod;
        }
        if (parsedLink.openQibla) {
          initialOpenQibla = true;
        }
        if (parsedLink.cityName) {
          const matchedCity = PRESET_CITIES.find((c) => c.city === parsedLink.cityName);
          if (matchedCity) {
            // /prayer-times/<city>/ opens PREVIEW ONLY; user must click «اعتماد مدينتي» to persist
            initialPreviewLocation = matchedCity;
          }
        }
        if (parsedLink.surahNumber) {
          initialSurahNum = parsedLink.surahNumber;
        }
        if (parsedLink.reciterId) {
          initialReciterId = parsedLink.reciterId;
        }
        if (parsedLink.timeSec !== null) {
          initialReciteTime = parsedLink.timeSec;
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
        activeAzkarPeriod: initialAzkarPeriod,
        qiblaOpen: initialOpenQibla,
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
        currentSurahNum: initialSurahNum,
        repeatMode: migrated.reciteState.repeatMode,
        savedReciterId: initialReciterId,
        savedReciteTime: initialReciteTime,
        location: initialLocation,
        previewLocation: initialPreviewLocation,
      });

      get().hydrateLibrary();
      if (initialTab === 'mushaf' && typeof window !== 'undefined') {
        const parsedLink = parseDeepLink(
          window.location.search,
          window.location.hash,
          window.location.pathname,
        );
        if (parsedLink.surahNumber || parsedLink.verseNumber) {
          // Do NOT overwrite mushafPosition until MushafView verifies verseKey against the local index & page
          get().requestMushafAyahNavigation(
            parsedLink.surahNumber ?? 1,
            parsedLink.verseNumber ?? 1,
            'url',
          );
        }
      }
    },

    setActiveTab: (tab) => set({ activeTab: tab }),
    setActiveAzkarPeriod: (period) => set({ activeAzkarPeriod: period }),
    setSearchOpen: (open) => set({ searchOpen: open }),
    setQiblaOpen: (open) => set({ qiblaOpen: open }),
    setFocusMode: (open) => set({ focusMode: open }),
    setSleepTimerOpen: (open) => set({ sleepTimerOpen: open }),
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

    setVolume: (volume) => {
      const clamped = Math.min(100, Math.max(0, Math.round(volume)));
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

    togglePlayPause: () => {
      const s = get();
      const pb = s.playback;
      if (pb.state === 'playing' || pb.state === 'connecting' || pb.state === 'buffering') {
        audioEngine.pause();
        return;
      }
      if (pb.mode === 'recitation' && pb.state === 'paused') {
        void audioEngine.resume();
        return;
      }
      if (pb.mode === 'radio' && s.activeStationId) {
        const st =
          s.stations.find((x) => x.id === s.activeStationId) ??
          s.worldwideStations.find((x) => x.id === s.activeStationId);
        if (st) {
          s.playStation(st);
          return;
        }
      }
      const fallback = s.stations[0];
      if (fallback) s.playStation(fallback);
    },

    exportUserBackup: () => {
      const s = get();
      return {
        schemaVersion: 8,
        exportedAt: new Date().toISOString(),
        app: 'qurankareem.live',
        preferences: {
          theme: s.theme,
          themeMode: s.themeMode,
          volume: s.volume,
          muted: s.muted,
          madhab: s.madhab,
          prayerBellEnabled: s.prayerBellEnabled,
          lastStationId: s.lastStationId,
          repeatMode: s.repeatMode,
        },
        favorites: [...s.favorites],
        tasbeehCount: s.tasbeehCount,
        tasbeehTarget: s.tasbeehTarget,
        azkarProgress: s.azkarProgress,
        history: s.history,
        playlists: s.playlists,
        mushafBookmarks: s.mushafBookmarks,
        mushafPosition: s.mushafPosition,
      };
    },

    importUserBackup: (backup, mode) => {
      const s = get();
      const mergedFavorites =
        mode === 'replace'
          ? [...new Set(backup.favorites.filter((x) => typeof x === 'string'))]
          : [
              ...new Set([
                ...s.favorites,
                ...backup.favorites.filter((x) => typeof x === 'string'),
              ]),
            ];
      const mergedHistory =
        mode === 'replace'
          ? backup.history.slice(0, 50)
          : [...backup.history, ...s.history]
              .filter((item, idx, arr) => arr.findIndex((x) => x.id === item.id) === idx)
              .slice(0, 50);
      const mergedPlaylists =
        mode === 'replace'
          ? backup.playlists
          : [
              ...backup.playlists,
              ...s.playlists.filter((p) => !backup.playlists.some((bp) => bp.id === p.id)),
            ];
      const mergedBookmarks =
        mode === 'replace'
          ? backup.mushafBookmarks
          : [
              ...backup.mushafBookmarks,
              ...s.mushafBookmarks.filter(
                (b) => !backup.mushafBookmarks.some((bb) => bb.verseKey === b.verseKey),
              ),
            ];
      const nextTheme =
        backup.preferences.themeMode === 'system' ? getSystemTheme() : backup.preferences.theme;
      applyDomTheme(nextTheme);
      audioEngine.setVolume(backup.preferences.volume, backup.preferences.muted);

      safeSetItem('qr_favs', JSON.stringify(mergedFavorites));
      safeSetItem(HISTORY_KEY, JSON.stringify(mergedHistory));
      safeSetItem(PLAYLISTS_KEY, JSON.stringify(mergedPlaylists));
      safeSetItem(MUSHAF_BOOKMARKS_KEY, JSON.stringify(mergedBookmarks));
      safeSetItem(MUSHAF_POS_KEY, JSON.stringify(backup.mushafPosition));
      safeSetItem('qr_tb', String(backup.tasbeehCount));
      safeSetItem('qr_tgt', String(backup.tasbeehTarget));

      set({
        favorites: mergedFavorites,
        history: mergedHistory,
        playlists: mergedPlaylists,
        mushafBookmarks: mergedBookmarks,
        mushafPosition: backup.mushafPosition,
        tasbeehCount:
          mode === 'replace' ? backup.tasbeehCount : Math.max(s.tasbeehCount, backup.tasbeehCount),
        tasbeehTarget: backup.tasbeehTarget,
        theme: nextTheme,
        themeMode: backup.preferences.themeMode,
        volume: backup.preferences.volume,
        muted: backup.preferences.muted,
        madhab: backup.preferences.madhab,
        prayerBellEnabled: backup.preferences.prayerBellEnabled,
        repeatMode: backup.preferences.repeatMode,
      });
      persistPrefs(get());
      get().showToast(
        mode === 'replace' ? 'تمت استعادة النسخة الاحتياطية بنجاح' : 'تم دمج البيانات بنجاح',
      );
    },

    resetAllUserData: () => {
      try {
        [
          V7_PREFS_KEY,
          'qr_favs',
          'qr_last',
          'qr_vol',
          'qr_muted',
          'qr_theme',
          'qr_theme_mode',
          'qr_madhab',
          'qr_bell',
          'qr_tb',
          'qr_tgt',
          'qr_azprog',
          'qr_azdate',
          'qr_recite_state',
          HISTORY_KEY,
          PLAYLISTS_KEY,
          SLEEP_TIMER_KEY,
          MUSHAF_POS_KEY,
          MUSHAF_BOOKMARKS_KEY,
        ].forEach((k) => localStorage.removeItem(k));
      } catch {
        // Ignore
      }
      const sysTheme = getSystemTheme();
      applyDomTheme(sysTheme);
      audioEngine.setVolume(25, false);
      set({
        favorites: [],
        tasbeehCount: 0,
        tasbeehTarget: 99,
        azkarProgress: emptyAzkarProgress(),
        theme: sysTheme,
        themeMode: 'system',
        volume: 25,
        muted: false,
        madhab: 'shafi',
        prayerBellEnabled: false,
        lastStationId: null,
        history: [],
        playlists: [],
        mushafBookmarks: [],
        mushafPosition: { chapterNumber: 1, verseNumber: 1, updatedAt: 0 },
        sleepTimer: INITIAL_SLEEP_TIMER,
      });
      get().showToast('تمت إعادة تعيين البيانات بنجاح');
    },
  };
});
