import { audioEngine } from '@/core/audio/audioEngine';
import { PRIMARY_STATIONS } from '@/data/stations';
import { persistPrefs, safeSetItem } from '@/stores/storeHelpers';
import type { AppSliceCreator, RadioSlice } from '@/stores/storeTypes';

export const createRadioSlice: AppSliceCreator<RadioSlice> = (set, get) => ({
  stations: PRIMARY_STATIONS,
  worldwideStations: [],
  favorites: [],
  activeStationId: null,
  pendingDeepLinkStationId: null,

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
});
