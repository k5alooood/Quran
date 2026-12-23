import { TASBEEH_TARGETS } from '@/data/constants';
import { getLocalDateKey } from '@/services/prayerService';
import { safeSetItem } from '@/stores/storeHelpers';
import type { AppSliceCreator, WorshipSlice } from '@/stores/storeTypes';
import type { AzkarPeriod } from '@/types/domain';

export const createWorshipSlice: AppSliceCreator<WorshipSlice> = (set) => ({
  tasbeehCount: 0,
  tasbeehTarget: 99,
  azkarDate: '',
  azkarProgress: { morning: {}, evening: {}, duas: {} },
  location: null,

  setLocation: (location) => set({ location }),

  syncAzkarDate: (dateKey = getLocalDateKey()) => {
    set((s) => {
      if (s.azkarDate === dateKey) return s;
      const empty: Record<AzkarPeriod, Record<string, number>> = {
        morning: {},
        evening: {},
        duas: {},
      };
      safeSetItem('qr_azdate', dateKey);
      safeSetItem('qr_azprog', JSON.stringify(empty));
      return { azkarDate: dateKey, azkarProgress: empty };
    });
  },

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
      const today = getLocalDateKey();
      const baseProgress =
        s.azkarDate === today ? s.azkarProgress : { morning: {}, evening: {}, duas: {} };
      const current = baseProgress[period][id] ?? 0;
      if (current >= max) return s;
      const nextProg: Record<AzkarPeriod, Record<string, number>> = {
        morning: { ...baseProgress.morning },
        evening: { ...baseProgress.evening },
        duas: { ...baseProgress.duas },
      };
      nextProg[period][id] = current + 1;
      safeSetItem('qr_azprog', JSON.stringify(nextProg));
      safeSetItem('qr_azdate', today);
      return { azkarDate: today, azkarProgress: nextProg };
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
});
