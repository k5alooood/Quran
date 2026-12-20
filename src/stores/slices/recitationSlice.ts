import { audioEngine } from '@/core/audio/audioEngine';
import { getSurahName } from '@/data/surahs';
import {
  buildSurahAudioUrl,
  getMoshafSurahIds,
  pickPreferredMoshaf,
} from '@/utils/recitationHelpers';
import { persistPrefs, safeSetItem } from '@/stores/storeHelpers';
import type { AppSliceCreator, RecitationSlice } from '@/stores/storeTypes';

export const createRecitationSlice: AppSliceCreator<RecitationSlice> = (set, get) => ({
  selectedRiwayahId: null,
  selectedReciter: null,
  selectedMoshaf: null,
  currentSurahNum: 1,
  repeatMode: 'off',
  savedReciterId: null,
  pendingReciterSlug: null,
  savedReciteTime: 0,
  offlineDownloads: [],
  activeOfflineUrl: null,

  setSelectedRiwayahId: (id) => set({ selectedRiwayahId: id }),

  setPendingReciterSlug: (slug) => set({ pendingReciterSlug: slug }),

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
});
