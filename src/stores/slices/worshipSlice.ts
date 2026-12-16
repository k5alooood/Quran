import { TASBEEH_TARGETS } from '@/data/constants';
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
});
