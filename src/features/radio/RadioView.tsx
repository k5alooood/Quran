import { useEffect, useMemo, useState } from 'react';
import { RefreshCw, Radio, Search, Star } from 'lucide-react';
import { runtimeEnv } from '@/lib/env';
import { getHealthLabelAr, syncRemoteStationsSWR } from '@/services/remoteStationsService';
import { loadWorldwideStations } from '@/services/worldwideRadioService';
import { useAppStore } from '@/stores/useAppStore';
import { normalizeArabic, toArabicDigits } from '@/utils/arabic';
import type { RadioStation } from '@/types/domain';

interface RadioViewProps {
  favoritesOnly?: boolean;
}

const CATEGORIES = ['الكل', 'المفضلة', 'رسمية', 'قراء', 'دولية'] as const;

export function RadioView({ favoritesOnly = false }: RadioViewProps) {
  const stations = useAppStore((s) => s.stations);
  const worldwideStations = useAppStore((s) => s.worldwideStations);
  const setWorldwideStations = useAppStore((s) => s.setWorldwideStations);
  const favorites = useAppStore((s) => s.favorites);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const activeStationId = useAppStore((s) => s.activeStationId);
  const playback = useAppStore((s) => s.playback);
  const playStation = useAppStore((s) => s.playStation);

  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>(
    favoritesOnly ? 'المفضلة' : 'الكل',
  );
  const [query, setQuery] = useState('');
  const [showAllMobile, setShowAllMobile] = useState(false);
  const [healthById, setHealthById] = useState<
    Record<string, 'healthy' | 'degraded' | 'offline' | 'unknown'>
  >({});
  const [refreshingRemote, setRefreshingRemote] = useState(false);

  useEffect(() => {
    if (worldwideStations.length === 0) {
      void loadWorldwideStations().then((list) => {
        if (list.length > 0) setWorldwideStations(list);
      });
    }
  }, [worldwideStations.length, setWorldwideStations]);

  useEffect(() => {
    let active = true;
    void syncRemoteStationsSWR({ localStations: stations }).then((res) => {
      if (!active) return;
      setHealthById(res.healthById);
    });
    return () => {
      active = false;
    };
  }, [stations]);

  const allStations = useMemo<readonly RadioStation[]>(() => {
    if (category === 'دولية') return worldwideStations;
    if (category === 'الكل' && query.trim().length > 0) {
      return [...stations, ...worldwideStations];
    }
    return stations;
  }, [category, query, stations, worldwideStations]);

  const favSet = useMemo(() => new Set(favorites), [favorites]);

  const filtered = useMemo(() => {
    const normQ = normalizeArabic(query);
    return allStations.filter((st) => {
      if (favoritesOnly || category === 'المفضلة') {
        if (!favSet.has(st.id)) return false;
      } else if (category !== 'الكل' && category !== 'دولية') {
        if (st.cat !== category) return false;
      }
      if (!normQ) return true;
      return normalizeArabic(st.name).includes(normQ) || normalizeArabic(st.cat).includes(normQ);
    });
  }, [allStations, category, favSet, favoritesOnly, query]);

  const visibleStations =
    showAllMobile || query.trim().length > 0 || favoritesOnly ? filtered : filtered.slice(0, 12);

  return (
    <section
      className="surface-card p-4 sm:p-6 space-y-4"
      aria-label={favoritesOnly ? 'المفضلة' : 'الإذاعات المباشرة'}
    >
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h1 className="font-display font-bold text-xl text-[var(--color-primary)] flex items-center gap-2">
          <Radio className="w-5 h-5" />
          <span>{favoritesOnly ? 'الإذاعات المفضلة' : 'إذاعات القرآن الكريم'}</span>
        </h1>
        <div className="flex items-center gap-2">
          {runtimeEnv.remoteStationsEnabled && (
            <button
              type="button"
              disabled={refreshingRemote}
              onClick={() => {
                setRefreshingRemote(true);
                void syncRemoteStationsSWR({ localStations: stations, force: true })
                  .then((res) => setHealthById(res.healthById))
                  .finally(() => setRefreshingRemote(false));
              }}
              aria-label="تحديث حالة الإذاعات"
              className="touch-target px-3 rounded-full border border-[var(--color-separator)] text-xs font-bold text-[var(--color-primary)] inline-flex items-center gap-1"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshingRemote ? 'animate-spin' : ''}`} />
              <span>تحديث</span>
            </button>
          )}
          <span className="text-xs font-semibold text-[var(--color-text-muted)]">
            {toArabicDigits(filtered.length)} إذاعة
          </span>
        </div>
      </div>

      {!favoritesOnly && (
        <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="تصنيف الإذاعات">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-colors border ${
                  active
                    ? 'bg-[var(--color-primary)] text-[var(--color-primary-contrast)] border-[var(--color-primary)]'
                    : 'bg-[var(--color-bg-secondary)] text-[var(--color-text-secondary)] border-[var(--color-separator)] hover:border-[var(--color-border)]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      )}

      <div className="relative">
        <Search className="w-4 h-4 text-[var(--color-text-muted)] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ابحث عن إذاعة أو قارئ..."
          aria-label="ابحث عن إذاعة أو قارئ"
          className="w-full ps-10 pe-4 py-2.5 rounded-xl bg-[var(--color-bg-secondary)] border border-[var(--color-separator)] text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-primary)]"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-10 text-sm text-[var(--color-text-muted)]">
          {favoritesOnly
            ? 'لا توجد إذاعات في المفضلة بعد. اضغط على النجمة لإضافة إذاعة.'
            : 'لا توجد نتائج مطابقة لبحثك.'}
        </div>
      ) : (
        <div
          className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
          role="list"
          aria-label="قائمة الإذاعات"
        >
          {visibleStations.map((st) => {
            const isSelected = activeStationId === st.id && playback.mode === 'radio';
            const isCurrentlyPlaying = isSelected && playback.state === 'playing';
            const isFav = favSet.has(st.id);

            return (
              <div
                key={st.id}
                role="listitem"
                className={`relative flex items-center gap-3 p-3 rounded-2xl border transition-colors ${
                  isSelected
                    ? 'bg-[var(--color-primary-dim)] border-[var(--color-primary)]'
                    : 'bg-[var(--color-bg-secondary)]/70 border-[var(--color-separator)] hover:border-[var(--color-border)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => playStation(st)}
                  aria-label={`تشغيل ${st.name}`}
                  aria-current={isSelected ? 'true' : undefined}
                  className="absolute inset-0 rounded-2xl z-0 focus-visible:outline-2 focus-visible:outline-[var(--color-primary)]"
                />

                <div className="w-10 h-10 rounded-full bg-[var(--color-primary-dim)] border border-[var(--color-border)] flex items-center justify-center text-lg shrink-0 pointer-events-none">
                  {st.country}
                </div>

                <div className="min-w-0 flex-1 pointer-events-none">
                  <div className="text-sm font-bold text-[var(--color-text-primary)] truncate">
                    {st.name}
                  </div>
                  <div className="text-xs text-[var(--color-text-muted)] flex items-center gap-2">
                    <span>{st.cat}</span>
                    {isCurrentlyPlaying && (
                      <span className="text-[var(--color-primary)] font-bold">● مباشر</span>
                    )}
                    {runtimeEnv.remoteStationsEnabled && healthById[st.id] && (
                      <span className="text-[10px] opacity-80">
                        {getHealthLabelAr(healthById[st.id])}
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleFavorite(st.id);
                  }}
                  aria-label={isFav ? `إزالة ${st.name} من المفضلة` : `إضافة ${st.name} للمفضلة`}
                  aria-pressed={isFav}
                  className="relative z-10 touch-target flex items-center justify-center rounded-full text-[var(--color-text-muted)] hover:text-[var(--color-primary)]"
                >
                  <Star
                    className={`w-4 h-4 ${
                      isFav ? 'fill-[var(--color-primary)] text-[var(--color-primary)]' : ''
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {!showAllMobile && !favoritesOnly && query.trim().length === 0 && filtered.length > 12 && (
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={() => setShowAllMobile(true)}
            className="px-5 py-2.5 rounded-full bg-[var(--color-primary-dim)] border border-[var(--color-border)] text-xs font-bold text-[var(--color-primary)] hover:bg-[var(--color-primary)] hover:text-[var(--color-primary-contrast)] transition-colors"
          >
            عرض الكل ({toArabicDigits(filtered.length)})
          </button>
        </div>
      )}
    </section>
  );
}
