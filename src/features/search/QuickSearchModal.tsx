import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Radio, Search, X } from 'lucide-react';
import { SURAHS } from '@/data/surahs';
import { loadWorldwideStations } from '@/services/worldwideRadioService';
import { searchUnified } from '@/services/searchService';
import { useAppStore } from '@/stores/useAppStore';
import { toArabicDigits } from '@/utils/arabic';

export function QuickSearchModal() {
  const searchOpen = useAppStore((s) => s.searchOpen);
  const setSearchOpen = useAppStore((s) => s.setSearchOpen);
  const stations = useAppStore((s) => s.stations);
  const worldwideStations = useAppStore((s) => s.worldwideStations);
  const setWorldwideStations = useAppStore((s) => s.setWorldwideStations);
  const playStation = useAppStore((s) => s.playStation);
  const setActiveTab = useAppStore((s) => s.setActiveTab);

  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!searchOpen) return;
    if (worldwideStations.length === 0) {
      void loadWorldwideStations().then((list) => {
        if (list.length > 0) setWorldwideStations(list);
      });
    }
    const t = window.setTimeout(() => inputRef.current?.focus(), 20);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSearchOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [searchOpen, setSearchOpen, setWorldwideStations, worldwideStations.length]);

  const allStations = useMemo(
    () => [...stations, ...worldwideStations],
    [stations, worldwideStations],
  );

  const results = useMemo(
    () =>
      searchUnified(query, {
        stations: allStations,
        surahs: SURAHS,
        reciters: [],
      }),
    [allStations, query],
  );

  if (!searchOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[var(--z-modal)] bg-black/70 backdrop-blur-sm flex items-start justify-center p-4 pt-12 sm:pt-20"
      role="dialog"
      aria-modal="true"
      aria-label="البحث السريع الموحد"
      onClick={() => setSearchOpen(false)}
    >
      <div
        className="w-full max-w-lg surface-elevated overflow-hidden flex flex-col max-h-[80dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 px-4 py-3 border-b border-[var(--color-separator)]">
          <Search className="w-4 h-4 text-[var(--color-primary)] shrink-0" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث عن إذاعة، قارئ، أو سورة..."
            aria-label="ابحث عن إذاعة أو سورة"
            className="flex-1 bg-transparent text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            className="touch-target rounded-full flex items-center justify-center text-[var(--color-text-muted)] hover:text-[var(--color-primary)]"
            aria-label="إغلاق البحث"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-3 space-y-4">
          {results.stations.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-[var(--color-primary)] px-2">
                الإذاعات المباشرة
              </div>
              {results.stations.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    playStation(st);
                    setSearchOpen(false);
                  }}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl hover:bg-[var(--color-primary-dim)] text-start transition-colors"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Radio className="w-4 h-4 text-[var(--color-primary)] shrink-0" />
                    <span className="text-sm font-semibold text-[var(--color-text-primary)] truncate">
                      {st.name}
                    </span>
                  </span>
                  <span className="text-xs text-[var(--color-text-muted)] shrink-0">{st.cat}</span>
                </button>
              ))}
            </div>
          )}

          {results.surahs.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-[var(--color-primary)] px-2">سور القرآن</div>
              {results.surahs.map((surah) => (
                <button
                  key={surah.number}
                  type="button"
                  onClick={() => {
                    setActiveTab('recitations');
                    setSearchOpen(false);
                  }}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl hover:bg-[var(--color-primary-dim)] text-start transition-colors"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <BookOpen className="w-4 h-4 text-[var(--color-primary)] shrink-0" />
                    <span className="text-sm font-semibold text-[var(--color-text-primary)]">
                      سورة {surah.name}
                    </span>
                  </span>
                  <span className="text-xs text-[var(--color-text-muted)] tabular-nums">
                    {toArabicDigits(surah.number)}
                  </span>
                </button>
              ))}
            </div>
          )}

          {results.stations.length === 0 && results.surahs.length === 0 && (
            <div className="py-8 text-center text-sm text-[var(--color-text-muted)]">
              لا توجد نتائج مطابقة
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
