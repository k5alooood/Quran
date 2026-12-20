import { create } from 'zustand';
import { audioEngine } from '@/core/audio/audioEngine';
import { db } from '@/core/storage/db';
import { V7_PREFS_KEY, migrateLegacyV6Storage, type MigratedState } from '@/core/storage/migration';
import { PRIMARY_STATIONS } from '@/data/stations';
import { PRESET_CITIES, clearLocationDataAndConsent } from '@/services/locationService';
import { prayerAlertCoordinator } from '@/services/prayerAlertService';
import { buildUrl, navigateToUrl, parseRoute } from '@/routing/routeRegistry';
import { buildTabHref } from '@/utils/reciterSlugs';
import { writeLocalStorageTransaction } from '@/utils/userDataBackup';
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
    focusTasbih: false,
    searchOpen: false,
    qiblaOpen: false,
    focusMode: false,
    sleepTimerOpen: false,
    mainPlayerVisible: false,

    theme: 'dark',
    themeMode: 'system',
    amoledMode: false,
    dataSaverEnabled: false,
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
      let storedAmoled = false;
      let storedDataSaver = false;
      try {
        storedAmoled = localStorage.getItem('qr_amoled') === '1';
        const rawSaver = localStorage.getItem('qr_data_saver');
        if (rawSaver !== null) {
          storedDataSaver = rawSaver === '1';
        } else {
          // Respect browser Save-Data hint on first run
          const conn = (navigator as Navigator & { connection?: { saveData?: boolean } })
            .connection;
          storedDataSaver = conn?.saveData === true;
        }
      } catch {
        // Ignore storage errors
      }
      applyDomTheme(resolvedTheme, storedAmoled);
      audioEngine.setVolume(migrated.volume, migrated.muted);

      if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
        const media = window.matchMedia('(prefers-color-scheme: light)');
        media.addEventListener('change', (e) => {
          if (get().themeMode === 'system') {
            const nextTheme: ResolvedTheme = e.matches ? 'light' : 'dark';
            applyDomTheme(nextTheme, get().amoledMode);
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
      let initialFocusTasbih = false;
      let initialPendingReciterSlug: string | null = null;
      const initialLocation = migrated.location;
      let initialPreviewLocation = null;
      let initialSurahNum = migrated.reciteState.surahNum;
      let initialReciterId = migrated.reciteState.reciterId;
      let initialReciteTime = migrated.reciteState.time;

      if (typeof window !== 'undefined') {
        const parsedLink = parseRoute(
          window.location.pathname,
          window.location.search,
          window.location.hash,
        );
        if (parsedLink.unknownPath) {
          initialTab = 'not-found';
        } else if (parsedLink.tab) {
          initialTab = parsedLink.tab;
        }
        if (parsedLink.azkarPeriod) {
          initialAzkarPeriod = parsedLink.azkarPeriod;
        }
        if (parsedLink.openQibla) {
          initialOpenQibla = true;
        }
        if (parsedLink.focusTasbih) {
          initialFocusTasbih = true;
        }
        if (parsedLink.reciterSlug) {
          initialPendingReciterSlug = parsedLink.reciterSlug;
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
        focusTasbih: initialFocusTasbih,
        qiblaOpen: initialOpenQibla,
        activeStationId: initialActiveStationId,
        pendingDeepLinkStationId,
        pendingReciterSlug: initialPendingReciterSlug,
        theme: resolvedTheme,
        themeMode: migrated.themeMode,
        amoledMode: storedAmoled,
        dataSaverEnabled: storedDataSaver,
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
        const parsedLink = parseRoute(
          window.location.pathname,
          window.location.search,
          window.location.hash,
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
      // Normalize legacy /recitations/ URL cleanly without pushing extra history entry
      if (typeof window !== 'undefined' && window.location.pathname.startsWith('/recitations')) {
        navigateToUrl(buildUrl({ tab: 'recitations' }), { replace: true });
      }
    },

    setActiveTab: (tab, options) => {
      set({ activeTab: tab });
      if (!options?.skipUrl && tab !== 'not-found') {
        navigateToUrl(buildTabHref(tab), { replace: options?.replaceUrl === true });
      }
    },
    setActiveAzkarPeriod: (period) => set({ activeAzkarPeriod: period }),
    setFocusTasbih: (focus) => set({ focusTasbih: focus }),
    setSearchOpen: (open) => set({ searchOpen: open }),
    setQiblaOpen: (open) => set({ qiblaOpen: open }),
    setFocusMode: (open) => set({ focusMode: open }),
    setSleepTimerOpen: (open) => set({ sleepTimerOpen: open }),
    setMainPlayerVisible: (visible) => set({ mainPlayerVisible: visible }),

    setTheme: (theme, mode = 'manual') => {
      applyDomTheme(theme, get().amoledMode);
      set((s) => {
        const next = { ...s, theme, themeMode: mode };
        persistPrefs(next);
        return { theme, themeMode: mode };
      });
    },

    setThemeModeSystem: () => {
      const resolved = getSystemTheme();
      applyDomTheme(resolved, get().amoledMode);
      set((s) => {
        const next = { ...s, theme: resolved, themeMode: 'system' as const };
        persistPrefs(next);
        return { theme: resolved, themeMode: 'system' };
      });
    },

    toggleAmoledMode: () => {
      set((s) => {
        const nextAmoled = !s.amoledMode;
        safeSetItem('qr_amoled', nextAmoled ? '1' : '0');
        applyDomTheme(s.theme, nextAmoled);
        return { amoledMode: nextAmoled };
      });
    },

    toggleDataSaver: () => {
      set((s) => {
        const nextSaver = !s.dataSaverEnabled;
        safeSetItem('qr_data_saver', nextSaver ? '1' : '0');
        return { dataSaverEnabled: nextSaver };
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
      // Never export secrets, push subscriptions, telemetry IDs, or exact GPS coordinates
      return {
        schemaVersion: 9,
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
          amoledMode: s.amoledMode,
          dataSaverEnabled: s.dataSaverEnabled,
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
      const nextTasbeeh =
        mode === 'replace' ? backup.tasbeehCount : Math.max(s.tasbeehCount, backup.tasbeehCount);

      const tx = writeLocalStorageTransaction({
        qr_favs: JSON.stringify(mergedFavorites),
        [HISTORY_KEY]: JSON.stringify(mergedHistory),
        [PLAYLISTS_KEY]: JSON.stringify(mergedPlaylists),
        [MUSHAF_BOOKMARKS_KEY]: JSON.stringify(mergedBookmarks),
        [MUSHAF_POS_KEY]: JSON.stringify(backup.mushafPosition),
        qr_tb: String(nextTasbeeh),
        qr_tgt: String(backup.tasbeehTarget),
        qr_azprog: JSON.stringify(backup.azkarProgress),
      });

      if (!tx.ok) {
        get().showToast(tx.error);
        return false;
      }

      const nextTheme =
        backup.preferences.themeMode === 'system' ? getSystemTheme() : backup.preferences.theme;
      applyDomTheme(nextTheme);
      audioEngine.setVolume(backup.preferences.volume, backup.preferences.muted);

      set({
        favorites: mergedFavorites,
        history: mergedHistory,
        playlists: mergedPlaylists,
        mushafBookmarks: mergedBookmarks,
        mushafPosition: backup.mushafPosition,
        azkarProgress: backup.azkarProgress,
        tasbeehCount: nextTasbeeh,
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
      return true;
    },

    resetPreferencesOnly: () => {
      const sysTheme = getSystemTheme();
      applyDomTheme(sysTheme);
      audioEngine.setVolume(25, false);
      try {
        [
          V7_PREFS_KEY,
          'qr_vol',
          'qr_muted',
          'qr_theme',
          'qr_theme_mode',
          'qr_amoled',
          'qr_data_saver',
          'qr_madhab',
          'qr_bell',
          'qr_mushaf_font_v1',
          'qr_mushaf_autoturn',
        ].forEach((k) => localStorage.removeItem(k));
      } catch {
        // Ignore storage errors
      }
      set({
        theme: sysTheme,
        themeMode: 'system',
        amoledMode: false,
        dataSaverEnabled: false,
        volume: 25,
        muted: false,
        madhab: 'shafi',
        prayerBellEnabled: false,
        repeatMode: 'off',
        mushafFontSize: 28,
      });
      get().showToast('تمت إعادة ضبط التفضيلات مع الاحتفاظ ببياناتك ومحفوظاتك');
    },

    resetAllUserData: async () => {
      // 1. Stop all active audio, timers, and prayer watchers cleanly
      audioEngine.stop();
      prayerAlertCoordinator.clearAllData();
      get().cancelSleepTimer();
      clearLocationDataAndConsent();

      // 2. Remove ONLY app-owned localStorage keys (never wipe other apps sharing origin)
      try {
        const ownedKeys = [
          V7_PREFS_KEY,
          'qr_favs',
          'qr_last',
          'qr_vol',
          'qr_muted',
          'qr_theme',
          'qr_theme_mode',
          'qr_amoled',
          'qr_data_saver',
          'qr_madhab',
          'qr_bell',
          'qr_tb',
          'qr_tgt',
          'qr_azprog',
          'qr_azdate',
          'qr_recite_state',
          'qr_location_v3',
          'qr_location_consent_v1',
          'qr_prayers_v3',
          'qr_qibla_cache_v1',
          'qr_stream_health_v1',
          'qr_mushaf_font_v1',
          'qr_mushaf_autoturn',
          'qr_visits',
          'qr_v7_migrated_v1',
          'qr_telemetry_consent_v1',
          'qr_push_meta_v1',
          'qr_push_pending_unsub_v1',
          'qr_khatma_v1',
          'qr_local_stats_v1',
          'qr_local_stats_enabled_v1',
          'qr_history_enabled_v1',
          'quran-pwa-install-dismissed-v24',
          HISTORY_KEY,
          PLAYLISTS_KEY,
          SLEEP_TIMER_KEY,
          MUSHAF_POS_KEY,
          MUSHAF_BOOKMARKS_KEY,
        ];
        ownedKeys.forEach((k) => localStorage.removeItem(k));
        // Also sweep any stray qr_* keys owned by this app
        for (let i = localStorage.length - 1; i >= 0; i--) {
          const key = localStorage.key(i);
          if (key && (key.startsWith('qr_') || key.startsWith('quran-pwa-'))) {
            localStorage.removeItem(key);
          }
        }
      } catch {
        // Ignore
      }

      // 3. Clear owned Dexie tables (without deleting unrelated databases)
      try {
        await Promise.all(db.tables.map((t) => t.clear()));
      } catch {
        // Ignore blocked IndexedDB
      }

      // 4. Delete ONLY app-owned Cache Storage entries (preserve other apps' caches)
      if (typeof caches !== 'undefined') {
        try {
          const ownedCachePrefixes = ['quran-offline-audio-', 'quran-com-', 'quran-mp3quran-'];
          const keys = await caches.keys();
          await Promise.all(
            keys
              .filter((k) => ownedCachePrefixes.some((prefix) => k.startsWith(prefix)))
              .map((k) => caches.delete(k)),
          );
        } catch {
          // Ignore cache deletion failure
        }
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
        amoledMode: false,
        dataSaverEnabled: false,
        volume: 25,
        muted: false,
        madhab: 'shafi',
        prayerBellEnabled: false,
        lastStationId: null,
        location: null,
        previewLocation: null,
        history: [],
        playlists: [],
        offlineDownloads: [],
        mushafBookmarks: [],
        mushafPosition: { chapterNumber: 1, verseNumber: 1, updatedAt: 0 },
        pendingMushafTarget: null,
        mushafFontSize: 28,
        sleepTimer: INITIAL_SLEEP_TIMER,
      });
      get().showToast('تم حذف جميع بياناتك المحلية من هذا الجهاز');
    },
  };
});
