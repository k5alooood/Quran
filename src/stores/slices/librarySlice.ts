import { audioEngine } from '@/core/audio/audioEngine';
import { safeSetItem } from '@/stores/storeHelpers';
import { toArabicDigits } from '@/utils/arabic';
import type { AppSliceCreator, LibrarySlice } from '@/stores/storeTypes';
import type {
  ListeningHistoryItem,
  MushafBookmark,
  MushafReadingPosition,
  Playlist,
  PlaylistItem,
  SleepTimerState,
} from '@/types/domain';

export const HISTORY_KEY = 'qr_history_v1';
export const HISTORY_ENABLED_KEY = 'qr_history_enabled_v1';
export const PLAYLISTS_KEY = 'qr_playlists_v1';
export const SLEEP_TIMER_KEY = 'qr_sleep_timer_v1';
export const MUSHAF_POS_KEY = 'qr_mushaf_pos_v1';
export const MUSHAF_BOOKMARKS_KEY = 'qr_mushaf_bookmarks_v1';
export const MUSHAF_FONT_KEY = 'qr_mushaf_font_v1';

const MAX_HISTORY_ITEMS = 50;

let sleepIntervalId: number | null = null;
let toastTimeoutId: number | null = null;
let mushafNavSeq = 0;

function stopSleepInterval(): void {
  if (sleepIntervalId !== null && typeof window !== 'undefined') {
    window.clearInterval(sleepIntervalId);
    sleepIntervalId = null;
  }
}

export function readStoredJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export const INITIAL_SLEEP_TIMER: SleepTimerState = {
  active: false,
  mode: 'minutes',
  endsAt: null,
  durationMinutes: 30,
  fadeOut: true,
};

export function createLibrarySlice(
  ...args: Parameters<AppSliceCreator<LibrarySlice>>
): LibrarySlice {
  const [set, get] = args;

  const scheduleSleepWatcher = () => {
    stopSleepInterval();
    if (typeof window === 'undefined') return;
    sleepIntervalId = window.setInterval(() => {
      const timer = get().sleepTimer;
      if (!timer.active || timer.mode !== 'minutes' || !timer.endsAt) {
        stopSleepInterval();
        return;
      }
      if (Date.now() >= timer.endsAt) {
        stopSleepInterval();
        if (timer.fadeOut) {
          audioEngine.fadeOutAndPause(2000);
        } else {
          audioEngine.pause();
        }
        safeSetItem(SLEEP_TIMER_KEY, JSON.stringify(INITIAL_SLEEP_TIMER));
        set({ sleepTimer: INITIAL_SLEEP_TIMER });
        get().showToast('انتهى مؤقت النوم وتم إيقاف التشغيل');
      }
    }, 1000);
  };

  return {
    sleepTimer: INITIAL_SLEEP_TIMER,
    historyEnabled: true,
    history: [],
    playlists: [],
    activePlaylistId: null,
    activePlaylistIndex: -1,
    queue: [],
    mushafPosition: { chapterNumber: 1, verseNumber: 1, updatedAt: 0 },
    mushafBookmarks: [],
    pendingMushafTarget: null,
    mushafFontSize: 28,
    toastMessage: null,

    hydrateLibrary: () => {
      if (typeof window === 'undefined') return;
      const historyEnabled = localStorage.getItem(HISTORY_ENABLED_KEY) !== '0';
      const rawHistory = readStoredJson<unknown>(HISTORY_KEY, []);
      const history: ListeningHistoryItem[] = Array.isArray(rawHistory)
        ? rawHistory.filter(
            (x): x is ListeningHistoryItem =>
              Boolean(x) &&
              typeof x === 'object' &&
              typeof (x as ListeningHistoryItem).id === 'string',
          )
        : [];
      const rawPlaylists = readStoredJson<unknown>(PLAYLISTS_KEY, []);
      const playlists: Playlist[] = Array.isArray(rawPlaylists)
        ? rawPlaylists.filter(
            (x): x is Playlist =>
              Boolean(x) && typeof x === 'object' && typeof (x as Playlist).id === 'string',
          )
        : [];
      const rawPos = readStoredJson<Partial<MushafReadingPosition> | null>(MUSHAF_POS_KEY, null);
      const mushafPosition: MushafReadingPosition =
        rawPos &&
        typeof rawPos.chapterNumber === 'number' &&
        rawPos.chapterNumber >= 1 &&
        rawPos.chapterNumber <= 114
          ? {
              chapterNumber: rawPos.chapterNumber,
              verseNumber:
                typeof rawPos.verseNumber === 'number' && rawPos.verseNumber >= 1
                  ? rawPos.verseNumber
                  : 1,
              ...(typeof rawPos.pageNumber === 'number' &&
              rawPos.pageNumber >= 1 &&
              rawPos.pageNumber <= 604
                ? { pageNumber: Math.round(rawPos.pageNumber) }
                : {}),
              updatedAt: typeof rawPos.updatedAt === 'number' ? rawPos.updatedAt : Date.now(),
            }
          : { chapterNumber: 1, verseNumber: 1, pageNumber: 1, updatedAt: 0 };

      const rawBookmarks = readStoredJson<unknown>(MUSHAF_BOOKMARKS_KEY, []);
      const mushafBookmarks: MushafBookmark[] = Array.isArray(rawBookmarks)
        ? rawBookmarks
            .filter(
              (x): x is MushafBookmark =>
                Boolean(x) &&
                typeof x === 'object' &&
                typeof (x as MushafBookmark).verseKey === 'string',
            )
            .map((b) => ({
              ...b,
              ...(typeof b.pageNumber === 'number' &&
              Number.isInteger(b.pageNumber) &&
              b.pageNumber >= 1 &&
              b.pageNumber <= 604
                ? { pageNumber: b.pageNumber }
                : {}),
            }))
        : [];

      const rawFont = Number(localStorage.getItem(MUSHAF_FONT_KEY));
      const mushafFontSize =
        Number.isFinite(rawFont) && rawFont >= 20 && rawFont <= 44 ? Math.round(rawFont) : 28;

      const rawSleep = readStoredJson<Partial<SleepTimerState> | null>(SLEEP_TIMER_KEY, null);
      let sleepTimer = INITIAL_SLEEP_TIMER;
      if (rawSleep?.active) {
        if (rawSleep.mode === 'end-of-surah') {
          sleepTimer = {
            active: true,
            mode: 'end-of-surah',
            endsAt: null,
            durationMinutes: 0,
            fadeOut: rawSleep.fadeOut !== false,
          };
        } else if (typeof rawSleep.endsAt === 'number' && rawSleep.endsAt > Date.now()) {
          sleepTimer = {
            active: true,
            mode: 'minutes',
            endsAt: rawSleep.endsAt,
            durationMinutes:
              typeof rawSleep.durationMinutes === 'number' ? rawSleep.durationMinutes : 30,
            fadeOut: rawSleep.fadeOut !== false,
          };
          scheduleSleepWatcher();
        } else {
          safeSetItem(SLEEP_TIMER_KEY, JSON.stringify(INITIAL_SLEEP_TIMER));
        }
      }

      set({
        historyEnabled,
        history,
        playlists,
        mushafPosition,
        mushafBookmarks,
        mushafFontSize,
        sleepTimer,
      });
    },

    startSleepTimer: (minutes, fadeOut = true) => {
      const safeMinutes = Math.max(1, Math.min(240, Math.round(minutes)));
      const next: SleepTimerState = {
        active: true,
        mode: 'minutes',
        endsAt: Date.now() + safeMinutes * 60_000,
        durationMinutes: safeMinutes,
        fadeOut,
      };
      safeSetItem(SLEEP_TIMER_KEY, JSON.stringify(next));
      set({ sleepTimer: next });
      scheduleSleepWatcher();
      get().showToast(`تم تفعيل مؤقت النوم لمدة ${toArabicDigits(safeMinutes)} دقيقة`);
    },

    startEndOfSurahTimer: (fadeOut = true) => {
      stopSleepInterval();
      const next: SleepTimerState = {
        active: true,
        mode: 'end-of-surah',
        endsAt: null,
        durationMinutes: 0,
        fadeOut,
      };
      safeSetItem(SLEEP_TIMER_KEY, JSON.stringify(next));
      set({ sleepTimer: next });
      get().showToast('سيتوقف التشغيل عند نهاية السورة الحالية');
    },

    extendSleepTimer: (extraMinutes) => {
      const current = get().sleepTimer;
      if (!current.active || current.mode !== 'minutes' || !current.endsAt) return;
      const safeExtra = Math.max(1, Math.min(120, Math.round(extraMinutes)));
      const next: SleepTimerState = {
        ...current,
        endsAt: current.endsAt + safeExtra * 60_000,
        durationMinutes: current.durationMinutes + safeExtra,
      };
      safeSetItem(SLEEP_TIMER_KEY, JSON.stringify(next));
      set({ sleepTimer: next });
      scheduleSleepWatcher();
      get().showToast(`تم تمديد مؤقت النوم ${toArabicDigits(safeExtra)} دقائق`);
    },

    cancelSleepTimer: () => {
      stopSleepInterval();
      safeSetItem(SLEEP_TIMER_KEY, JSON.stringify(INITIAL_SLEEP_TIMER));
      set({ sleepTimer: INITIAL_SLEEP_TIMER });
      get().showToast('تم إلغاء مؤقت النوم');
    },

    setHistoryEnabled: (enabled) => {
      safeSetItem(HISTORY_ENABLED_KEY, enabled ? '1' : '0');
      set({ historyEnabled: enabled });
    },

    recordHistory: (item) => {
      if (!get().historyEnabled) return;
      set((s) => {
        const filtered = s.history.filter((h) => h.id !== item.id);
        const next = [item, ...filtered].slice(0, MAX_HISTORY_ITEMS);
        safeSetItem(HISTORY_KEY, JSON.stringify(next));
        return { history: next };
      });
    },

    removeHistoryItem: (id) => {
      set((s) => {
        const next = s.history.filter((h) => h.id !== id);
        safeSetItem(HISTORY_KEY, JSON.stringify(next));
        return { history: next };
      });
    },

    clearHistory: () => {
      safeSetItem(HISTORY_KEY, '[]');
      set({ history: [] });
      get().showToast('تم مسح سجل الاستماع');
    },

    createPlaylist: (name) => {
      const clean = name.trim().slice(0, 60);
      if (!clean) return;
      const now = Date.now();
      const playlist: Playlist = {
        id: `pl-${now}-${Math.random().toString(36).slice(2, 6)}`,
        name: clean,
        items: [],
        createdAt: now,
        updatedAt: now,
      };
      set((s) => {
        const next = [playlist, ...s.playlists];
        safeSetItem(PLAYLISTS_KEY, JSON.stringify(next));
        return { playlists: next };
      });
      get().showToast(`تم إنشاء قائمة «${clean}»`);
    },

    renamePlaylist: (id, name) => {
      const clean = name.trim().slice(0, 60);
      if (!clean) return;
      set((s) => {
        const next = s.playlists.map((p) =>
          p.id === id ? { ...p, name: clean, updatedAt: Date.now() } : p,
        );
        safeSetItem(PLAYLISTS_KEY, JSON.stringify(next));
        return { playlists: next };
      });
    },

    deletePlaylist: (id) => {
      set((s) => {
        const next = s.playlists.filter((p) => p.id !== id);
        safeSetItem(PLAYLISTS_KEY, JSON.stringify(next));
        return {
          playlists: next,
          ...(s.activePlaylistId === id ? { activePlaylistId: null, activePlaylistIndex: -1 } : {}),
        };
      });
      get().showToast('تم حذف قائمة التشغيل');
    },

    addToPlaylist: (playlistId, item) => {
      const entry: PlaylistItem = {
        ...item,
        id: `${item.reciterId}-${item.surahNumber}-${Date.now()}`,
        addedAt: Date.now(),
      };
      set((s) => {
        const next = s.playlists.map((p) => {
          if (p.id !== playlistId) return p;
          if (p.items.some((x) => x.audioUrl === item.audioUrl)) return p;
          return { ...p, items: [...p.items, entry], updatedAt: Date.now() };
        });
        safeSetItem(PLAYLISTS_KEY, JSON.stringify(next));
        return { playlists: next };
      });
      get().showToast(`أضيفت سورة ${item.surahName} إلى القائمة`);
    },

    removeFromPlaylist: (playlistId, itemId) => {
      set((s) => {
        const next = s.playlists.map((p) =>
          p.id === playlistId
            ? { ...p, items: p.items.filter((x) => x.id !== itemId), updatedAt: Date.now() }
            : p,
        );
        safeSetItem(PLAYLISTS_KEY, JSON.stringify(next));
        return { playlists: next };
      });
    },

    movePlaylistItem: (playlistId, fromIndex, toIndex) => {
      set((s) => {
        const next = s.playlists.map((p) => {
          if (p.id !== playlistId) return p;
          if (
            fromIndex < 0 ||
            toIndex < 0 ||
            fromIndex >= p.items.length ||
            toIndex >= p.items.length ||
            fromIndex === toIndex
          ) {
            return p;
          }
          const copy = [...p.items];
          const [moved] = copy.splice(fromIndex, 1);
          if (!moved) return p;
          copy.splice(toIndex, 0, moved);
          return { ...p, items: copy, updatedAt: Date.now() };
        });
        safeSetItem(PLAYLISTS_KEY, JSON.stringify(next));
        return { playlists: next };
      });
    },

    playPlaylist: (playlistId, startIndex = 0) => {
      const playlist = get().playlists.find((p) => p.id === playlistId);
      const item = playlist?.items[startIndex];
      if (!playlist || !item) return;
      set({ activePlaylistId: playlistId, activePlaylistIndex: startIndex });
      void audioEngine.playRecitation(
        {
          reciterId: item.reciterId,
          reciterName: item.reciterName,
          riwayahId: item.riwayahId,
          moshafId: item.moshafId,
          surahNumber: item.surahNumber,
          surahName: item.surahName,
          audioUrl: item.audioUrl,
        },
        0,
      );
    },

    addToQueueNext: (item) => {
      const entry: PlaylistItem = {
        ...item,
        id: `q-${item.reciterId}-${item.surahNumber}-${Date.now()}`,
        addedAt: Date.now(),
      };
      set((s) => ({ queue: [entry, ...s.queue.filter((x) => x.audioUrl !== item.audioUrl)] }));
      get().showToast(`أضيفت سورة ${item.surahName} للتشغيل التالي`);
    },

    clearQueue: () => set({ queue: [], activePlaylistId: null, activePlaylistIndex: -1 }),

    setMushafPosition: (chapterNumber, verseNumber = 1, pageNumber) => {
      const next: MushafReadingPosition = {
        chapterNumber: Math.min(114, Math.max(1, Math.round(chapterNumber))),
        verseNumber: Math.max(1, Math.round(verseNumber)),
        ...(typeof pageNumber === 'number' && Number.isFinite(pageNumber)
          ? { pageNumber: Math.min(604, Math.max(1, Math.round(pageNumber))) }
          : {}),
        updatedAt: Date.now(),
      };
      safeSetItem(MUSHAF_POS_KEY, JSON.stringify(next));
      set({ mushafPosition: next });
    },

    setPendingMushafTarget: (target) => set({ pendingMushafTarget: target }),

    requestMushafAyahNavigation: (chapterNumber, verseNumber, source) => {
      mushafNavSeq += 1;
      set({
        activeTab: 'mushaf',
        pendingMushafTarget: {
          chapterNumber,
          verseNumber,
          source,
          requestId: mushafNavSeq,
        },
      });
    },

    replaceMushafBookmarks: (bookmarks) => {
      safeSetItem(MUSHAF_BOOKMARKS_KEY, JSON.stringify(bookmarks));
      set({ mushafBookmarks: bookmarks });
    },

    toggleMushafBookmark: (bookmark) => {
      set((s) => {
        const exists = s.mushafBookmarks.some((b) => b.verseKey === bookmark.verseKey);
        const next = exists
          ? s.mushafBookmarks.filter((b) => b.verseKey !== bookmark.verseKey)
          : [{ ...bookmark, savedAt: Date.now() }, ...s.mushafBookmarks];
        safeSetItem(MUSHAF_BOOKMARKS_KEY, JSON.stringify(next));
        get().showToast(
          exists
            ? 'تمت إزالة الإشارة المرجعية'
            : `تم حفظ إشارة مرجعية عند ${bookmark.chapterName} (${toArabicDigits(bookmark.verseNumber)})`,
        );
        return { mushafBookmarks: next };
      });
    },

    setMushafFontSize: (size) => {
      const clamped = Math.min(44, Math.max(20, Math.round(size)));
      safeSetItem(MUSHAF_FONT_KEY, String(clamped));
      set({ mushafFontSize: clamped });
    },

    showToast: (message) => {
      if (toastTimeoutId !== null && typeof window !== 'undefined') {
        window.clearTimeout(toastTimeoutId);
      }
      set({ toastMessage: message });
      if (typeof window !== 'undefined') {
        toastTimeoutId = window.setTimeout(() => {
          toastTimeoutId = null;
          set({ toastMessage: null });
        }, 3200);
      }
    },

    clearToast: () => set({ toastMessage: null }),
  };
}
