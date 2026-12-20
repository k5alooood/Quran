import { useMemo } from 'react';
import { Car, Heart, Pause, Play, SkipBack, SkipForward, Square, X } from 'lucide-react';
import { audioEngine } from '@/core/audio/audioEngine';
import { useAppStore } from '@/stores/useAppStore';

export function CarModeView() {
  const playback = useAppStore((s) => s.playback);
  const stations = useAppStore((s) => s.stations);
  const worldwideStations = useAppStore((s) => s.worldwideStations);
  const favorites = useAppStore((s) => s.favorites);
  const activeStationId = useAppStore((s) => s.activeStationId);
  const playStation = useAppStore((s) => s.playStation);
  const togglePlayPause = useAppStore((s) => s.togglePlayPause);
  const playNextSurah = useAppStore((s) => s.playNextSurah);
  const playPrevSurah = useAppStore((s) => s.playPrevSurah);
  const setActiveTab = useAppStore((s) => s.setActiveTab);

  const isPlaying = playback.state === 'playing';
  const allStations = useMemo(
    () => [...stations, ...worldwideStations],
    [stations, worldwideStations],
  );
  const favoriteStations = useMemo(
    () =>
      favorites
        .map((id) => allStations.find((s) => s.id === id))
        .filter((s): s is (typeof stations)[number] => Boolean(s))
        .slice(0, 6),
    [allStations, favorites],
  );

  const stepStation = (delta: 1 | -1) => {
    if (playback.mode === 'recitation') {
      if (delta === 1) playNextSurah();
      else playPrevSurah();
      return;
    }
    const pool = stations.length > 0 ? stations : allStations;
    if (pool.length === 0) return;
    const idx = pool.findIndex((s) => s.id === activeStationId);
    const nextIdx = (idx + delta + pool.length) % pool.length;
    const target = pool[nextIdx];
    if (target) playStation(target);
  };

  return (
    <section className="surface-card p-5 sm:p-8 space-y-6" aria-label="وضع السيارة المبسط">
      <div className="flex items-center justify-between gap-2">
        <div className="space-y-0.5">
          <h1 className="font-display font-bold text-2xl text-[var(--color-primary)] flex items-center gap-2">
            <Car className="w-6 h-6" />
            <span>وضع السيارة</span>
          </h1>
          <p className="text-xs text-[var(--color-text-muted)]">
            أزرار كبيرة وواضحة للتحكم السريع دون تشتيت أو GPS.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setActiveTab('home')}
          aria-label="الخروج من وضع السيارة"
          className="min-h-[64px] px-5 rounded-2xl border border-[var(--color-separator)] bg-[var(--color-bg-secondary)] font-bold text-sm text-[var(--color-text-primary)] inline-flex items-center gap-2"
        >
          <X className="w-5 h-5" />
          <span>خروج</span>
        </button>
      </div>

      {/* Now Playing high-contrast display */}
      <div className="p-5 rounded-3xl bg-[var(--color-bg-secondary)] border-2 border-[var(--color-border)] text-center space-y-1">
        <div className="font-display font-bold text-2xl sm:text-3xl text-[var(--color-text-primary)] truncate">
          {playback.title || 'اختر إذاعة للبدء'}
        </div>
        <div className="text-sm font-semibold text-[var(--color-primary)] truncate">
          {playback.state === 'playing'
            ? 'قيد التشغيل'
            : playback.state === 'paused'
              ? 'متوقف مؤقتًا'
              : playback.state === 'error' || playback.state === 'offline'
                ? playback.errorMessage || 'تعذر الاتصال'
                : playback.subtitle || 'جاهز للتشغيل'}
        </div>
      </div>

      {/* Giant >=64px driving-safe controls */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => stepStation(-1)}
          aria-label="السابق"
          className="min-h-[84px] rounded-3xl bg-[var(--color-bg-secondary)] border-2 border-[var(--color-separator)] hover:border-[var(--color-primary)] text-[var(--color-text-primary)] flex flex-col items-center justify-center gap-1.5 font-bold text-sm"
        >
          <SkipForward className="w-8 h-8" />
          <span>السابق</span>
        </button>

        <button
          type="button"
          onClick={togglePlayPause}
          aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
          className="min-h-[84px] rounded-3xl bg-[var(--color-primary)] text-[var(--color-primary-contrast)] flex flex-col items-center justify-center gap-1.5 font-bold text-base shadow-md"
        >
          {isPlaying ? <Pause className="w-9 h-9" /> : <Play className="w-9 h-9 ms-0.5" />}
          <span>{isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}</span>
        </button>

        <button
          type="button"
          onClick={() => stepStation(1)}
          aria-label="التالي"
          className="min-h-[84px] rounded-3xl bg-[var(--color-bg-secondary)] border-2 border-[var(--color-separator)] hover:border-[var(--color-primary)] text-[var(--color-text-primary)] flex flex-col items-center justify-center gap-1.5 font-bold text-sm"
        >
          <SkipBack className="w-8 h-8" />
          <span>التالي</span>
        </button>
      </div>

      <button
        type="button"
        onClick={() => audioEngine.stop()}
        aria-label="إيقاف كامل"
        className="w-full min-h-[68px] rounded-2xl border-2 border-[var(--color-error)]/50 bg-[var(--color-error-dim)] text-[var(--color-error)] font-bold text-base flex items-center justify-center gap-2"
      >
        <Square className="w-6 h-6" />
        <span>إيقاف كامل</span>
      </button>

      {favoriteStations.length > 0 && (
        <div className="space-y-2.5">
          <h2 className="font-display font-bold text-base text-[var(--color-primary)] flex items-center gap-1.5">
            <Heart className="w-4 h-4" />
            <span>المفضلة السريعة</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {favoriteStations.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => playStation(st)}
                className="min-h-[68px] px-4 rounded-2xl bg-[var(--color-bg-secondary)] border-2 border-[var(--color-separator)] hover:border-[var(--color-primary)] text-start flex items-center gap-3 font-bold text-base text-[var(--color-text-primary)]"
              >
                <span className="text-xl shrink-0">{st.country}</span>
                <span className="truncate">{st.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
