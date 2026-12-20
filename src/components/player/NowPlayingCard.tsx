import { useEffect, useRef, type CSSProperties } from 'react';
import {
  Heart,
  ListMusic,
  Maximize2,
  Moon,
  Pause,
  Play,
  RefreshCw,
  Share2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { audioEngine } from '@/core/audio/audioEngine';
import { useAppStore } from '@/stores/useAppStore';
import { formatDurationAr, toArabicDigits } from '@/utils/arabic';
import { buildRecitationShareUrl, buildStationShareUrl, shareContent } from '@/utils/shareHelper';

const VIZ_BARS = [
  { h: 24, dur: '0.62s', delay: '0.00s' },
  { h: 38, dur: '0.78s', delay: '0.12s' },
  { h: 28, dur: '0.55s', delay: '0.24s' },
  { h: 42, dur: '0.84s', delay: '0.08s' },
  { h: 32, dur: '0.66s', delay: '0.20s' },
  { h: 40, dur: '0.72s', delay: '0.32s' },
  { h: 26, dur: '0.58s', delay: '0.16s' },
  { h: 36, dur: '0.80s', delay: '0.28s' },
  { h: 22, dur: '0.64s', delay: '0.04s' },
] as const;

export function NowPlayingCard() {
  const playback = useAppStore((s) => s.playback);
  const volume = useAppStore((s) => s.volume);
  const muted = useAppStore((s) => s.muted);
  const setVolume = useAppStore((s) => s.setVolume);
  const toggleMute = useAppStore((s) => s.toggleMute);
  const togglePlayPause = useAppStore((s) => s.togglePlayPause);
  const setFocusMode = useAppStore((s) => s.setFocusMode);
  const setSleepTimerOpen = useAppStore((s) => s.setSleepTimerOpen);
  const setMainPlayerVisible = useAppStore((s) => s.setMainPlayerVisible);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const sleepTimerActive = useAppStore((s) => s.sleepTimer.active);
  const activeStationId = useAppStore((s) => s.activeStationId);
  const stations = useAppStore((s) => s.stations);
  const worldwideStations = useAppStore((s) => s.worldwideStations);
  const favorites = useAppStore((s) => s.favorites);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const selectedReciter = useAppStore((s) => s.selectedReciter);
  const currentSurahNum = useAppStore((s) => s.currentSurahNum);
  const showToast = useAppStore((s) => s.showToast);

  const cardRef = useRef<HTMLElement | null>(null);

  // Track visibility so floating mini player hides cleanly when main player is in view
  useEffect(() => {
    const el = cardRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setMainPlayerVisible(false);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        setMainPlayerVisible(Boolean(entry?.isIntersecting && entry.intersectionRatio >= 0.35));
      },
      { threshold: [0, 0.35, 0.7] },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      setMainPlayerVisible(false);
    };
  }, [setMainPlayerVisible]);

  const activeStation =
    playback.mode === 'radio' && activeStationId
      ? (stations.find((st) => st.id === activeStationId) ??
        worldwideStations.find((st) => st.id === activeStationId) ??
        null)
      : null;

  const isFav = Boolean(activeStation && favorites.includes(activeStation.id));
  const isPlaying = playback.state === 'playing';
  const isError = playback.state === 'error' || playback.state === 'offline';
  const isBusy =
    playback.state === 'loading' ||
    playback.state === 'connecting' ||
    playback.state === 'buffering' ||
    playback.state === 'reconnecting' ||
    playback.state === 'switching-source';

  const statusText = (() => {
    switch (playback.state) {
      case 'playing':
        return playback.mode === 'radio'
          ? playback.isUsingBackup
            ? 'يعمل الآن (مصدر احتياطي)'
            : 'يعمل الآن'
          : 'يعمل الآن';
      case 'connecting':
        return 'جاري الاتصال';
      case 'loading':
        return 'جاري التحميل';
      case 'buffering':
        return 'جاري التحميل';
      case 'switching-source':
        return 'جاري تجربة مصدر بديل';
      case 'reconnecting':
        return `جاري استعادة الاتصال (${toArabicDigits(playback.retryAttempt)})`;
      case 'offline':
        return 'لا يوجد اتصال بالإنترنت';
      case 'error':
        return playback.errorMessage ?? 'تعذر تشغيل البث';
      case 'paused':
        return 'متوقف مؤقتًا';
      case 'ended':
        return 'انتهت التلاوة';
      default:
        return 'جاهز للاستماع';
    }
  })();

  const handleShare = async () => {
    if (playback.mode === 'recitation' && selectedReciter) {
      const url = buildRecitationShareUrl(
        selectedReciter.id,
        currentSurahNum,
        playback.currentTime,
      );
      const res = await shareContent({
        title: `${playback.title} — ${playback.subtitle}`,
        text: `استمع إلى ${playback.title} بصوت ${playback.subtitle}`,
        url,
      });
      if (res === 'copied') showToast('تم نسخ رابط التلاوة');
      return;
    }
    const id = activeStation?.id ?? activeStationId ?? 'eg';
    const url = buildStationShareUrl(id);
    const res = await shareContent({
      title: playback.title,
      text: `استمع مباشرةً إلى ${playback.title}`,
      url,
    });
    if (res === 'copied') showToast('تم نسخ رابط الإذاعة');
  };

  return (
    <section
      ref={cardRef}
      className="surface-card p-5 sm:p-6 flex flex-col items-center text-center gap-4"
      aria-label="المشغل الرئيسي"
    >
      {/* Status Badge */}
      <div
        role="status"
        aria-live="polite"
        className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold border ${
          isError
            ? 'bg-[var(--color-error-dim)] border-[var(--color-error)]/30 text-[var(--color-error)]'
            : 'bg-[var(--color-primary-dim)] border-[var(--color-border)] text-[var(--color-primary)]'
        }`}
      >
        <span
          className={`w-2 h-2 rounded-full ${
            isError ? 'bg-[var(--color-error)]' : 'bg-[var(--color-primary)]'
          }`}
        />
        <span>{statusText}</span>
      </div>

      {/* Real Playback Equalizer (animates strictly when playing) */}
      <div
        className={`h-10 flex items-end justify-center gap-1.5 ${isPlaying ? 'viz-on' : ''}`}
        aria-hidden="true"
      >
        {VIZ_BARS.map((bar, idx) => (
          <span
            key={idx}
            className="viz-bar w-1.5 rounded-full bg-[var(--color-primary)]"
            style={
              {
                height: `${bar.h}px`,
                '--dur': bar.dur,
                '--delay': bar.delay,
              } as CSSProperties
            }
          />
        ))}
      </div>

      {/* Station / Recitation Title */}
      <div className="space-y-1 max-w-full">
        <div className="flex items-center justify-center gap-2">
          {activeStation?.country && (
            <span className="text-lg" aria-hidden="true">
              {activeStation.country}
            </span>
          )}
          <h2 className="font-display font-bold text-xl sm:text-2xl text-[var(--color-text-primary)] leading-relaxed truncate">
            {playback.title}
          </h2>
        </div>
        <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] truncate">
          {playback.mode === null
            ? 'اضغط زر التشغيل للاستماع فورًا لإذاعة القرآن الكريم القاهرة، أو اختر إذاعة أخرى.'
            : playback.subtitle}
        </p>
      </div>

      {/* Primary Play/Pause & Quick Actions */}
      <div className="flex items-center justify-center gap-3 py-1">
        {activeStation && (
          <button
            type="button"
            onClick={() => toggleFavorite(activeStation.id)}
            aria-label={isFav ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}
            aria-pressed={isFav}
            className={`touch-target rounded-full border flex items-center justify-center transition-colors ${
              isFav
                ? 'bg-[var(--color-primary-dim)] border-[var(--color-primary)] text-[var(--color-primary)]'
                : 'border-[var(--color-separator)] text-[var(--color-text-muted)] hover:text-[var(--color-primary)]'
            }`}
          >
            <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
          </button>
        )}

        <button
          type="button"
          onClick={togglePlayPause}
          className={`relative w-16 h-16 rounded-full bg-[var(--color-primary)] text-[var(--color-primary-contrast)] flex items-center justify-center shadow-lg hover:opacity-95 active:scale-95 transition-transform ${
            isPlaying ? 'play-btn-playing' : ''
          }`}
          aria-label={
            isPlaying
              ? 'إيقاف مؤقت'
              : playback.mode === null
                ? 'تشغيل إذاعة القرآن الكريم القاهرة'
                : 'استمع الآن'
          }
        >
          {isBusy ? (
            <span className="w-6 h-6 border-2 border-[var(--color-primary-contrast)] border-t-transparent rounded-full animate-spin" />
          ) : isPlaying ? (
            <Pause className="w-7 h-7" />
          ) : (
            <Play className="w-7 h-7 ms-0.5" />
          )}
        </button>

        <button
          type="button"
          onClick={() => void handleShare()}
          aria-label="مشاركة"
          className="touch-target rounded-full border border-[var(--color-separator)] text-[var(--color-text-muted)] hover:text-[var(--color-primary)] hover:border-[var(--color-border)] flex items-center justify-center transition-colors"
        >
          <Share2 className="w-4 h-4" />
        </button>

        {isError && playback.mode === 'radio' && (
          <button
            type="button"
            onClick={() => void audioEngine.retryRadio()}
            className="touch-target px-4 py-2 rounded-full bg-[var(--color-primary-dim)] border border-[var(--color-border)] text-[var(--color-primary)] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[var(--color-primary)] hover:text-[var(--color-primary-contrast)] transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>إعادة المحاولة</span>
          </button>
        )}
      </div>

      {/* Seek Bar strictly for On-Demand Recitations */}
      {playback.mode === 'recitation' && (
        <div className="w-full max-w-md space-y-1.5">
          <input
            type="range"
            min={0}
            max={playback.duration || 100}
            value={Math.min(playback.currentTime, playback.duration || 100)}
            onChange={(e) => audioEngine.seek(Number(e.target.value))}
            aria-label="موضع التلاوة"
            className="w-full gold-slider"
          />
          <div className="flex justify-between text-xs text-[var(--color-text-muted)] tabular-nums">
            <span>{formatDurationAr(playback.currentTime)}</span>
            <span>{formatDurationAr(playback.duration)}</span>
          </div>
        </div>
      )}

      {/* Volume & Utility Bar */}
      <div className="w-full max-w-lg flex flex-col sm:flex-row items-center justify-between gap-2.5 pt-2 border-t border-[var(--color-separator)]">
        <div className="flex items-center gap-2 w-full sm:flex-1">
          <button
            type="button"
            onClick={toggleMute}
            className="touch-target flex items-center justify-center rounded-full text-[var(--color-text-secondary)] hover:text-[var(--color-primary)]"
            aria-label={muted ? 'إلغاء الكتم' : 'كتم الصوت'}
          >
            {muted || volume === 0 ? (
              <VolumeX className="w-4 h-4" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
          </button>
          <input
            type="range"
            min={0}
            max={100}
            value={muted ? 0 : volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            aria-label="مستوى الصوت"
            className="flex-1 gold-slider"
          />
          <span className="text-xs font-semibold text-[var(--color-text-muted)] w-9 text-end tabular-nums">
            {toArabicDigits(muted ? 0 : volume)}٪
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setSleepTimerOpen(true)}
            aria-label="مؤقت النوم"
            className={`touch-target px-3 rounded-full border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              sleepTimerActive
                ? 'bg-[var(--color-primary-dim)] border-[var(--color-primary)] text-[var(--color-primary)]'
                : 'border-[var(--color-separator)] text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] hover:border-[var(--color-border)]'
            }`}
          >
            <Moon className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">{sleepTimerActive ? 'المؤقت نشط' : 'مؤقت'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('playlists')}
            aria-label="قوائم التشغيل"
            className="touch-target px-2.5 rounded-full border border-[var(--color-separator)] text-xs font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] hover:border-[var(--color-border)] inline-flex items-center justify-center shrink-0 transition-colors"
          >
            <ListMusic className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setFocusMode(true)}
            className="touch-target px-3 rounded-full border border-[var(--color-separator)] text-xs font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] hover:border-[var(--color-border)] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            aria-label="وضع التركيز"
          >
            <Maximize2 className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">وضع التركيز</span>
          </button>
        </div>
      </div>
    </section>
  );
}
