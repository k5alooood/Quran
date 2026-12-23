import { useEffect, useRef, type CSSProperties } from 'react';
import { Maximize2, Pause, Play, RefreshCw, Volume2, VolumeX } from 'lucide-react';
import { audioEngine } from '@/core/audio/audioEngine';
import { useAppStore } from '@/stores/useAppStore';
import { formatDurationAr, toArabicDigits } from '@/utils/arabic';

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
  const setMainPlayerVisible = useAppStore((s) => s.setMainPlayerVisible);

  const cardRef = useRef<HTMLElement | null>(null);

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
            ? 'بث مباشر (خادم احتياطي)'
            : 'بث مباشر'
          : 'قيد التشغيل';
      case 'connecting':
      case 'loading':
        return 'جاري الاتصال بالبث...';
      case 'buffering':
        return 'جاري التحميل...';
      case 'switching-source':
        return 'جاري التحويل لمصدر احتياطي...';
      case 'reconnecting':
        return `إعادة المحاولة (${toArabicDigits(playback.retryAttempt)})...`;
      case 'offline':
        return 'لا يوجد اتصال بالإنترنت';
      case 'error':
        return playback.errorMessage ?? 'تعذّر التشغيل';
      case 'paused':
        return 'متوقف مؤقتًا';
      case 'ended':
        return 'انتهت التلاوة';
      default:
        return 'جاهز للاستماع';
    }
  })();

  return (
    <section
      ref={cardRef}
      className="relative overflow-hidden surface-card p-5 sm:p-6 flex flex-col items-center text-center gap-4"
      aria-label="المشغل الرئيسي"
    >
      {/* Subtle 8-point geometric watermark echoing the brand icon */}
      <svg
        aria-hidden="true"
        viewBox="0 0 240 240"
        className="pointer-events-none select-none absolute -top-12 -end-12 w-56 h-56 text-[var(--color-primary)] opacity-[0.045]"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      >
        <rect x="44" y="44" width="152" height="152" rx="10" />
        <rect x="44" y="44" width="152" height="152" rx="10" transform="rotate(45 120 120)" />
        <circle cx="120" cy="120" r="46" />
      </svg>

      {/* Status Badge — live region for screen readers */}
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

      {/* Active Equalizer Visualizer */}
      <div
        className={`h-11 flex items-end justify-center gap-1.5 ${isPlaying ? 'viz-on' : ''}`}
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

      {/* Title & Subtitle (no single-line overflow clip so Arabic descenders stay crisp) */}
      <div className="space-y-1 max-w-full">
        <h2 className="font-display font-bold text-xl sm:text-2xl text-[var(--color-text-primary)] leading-normal py-0.5 break-words">
          {playback.title}
        </h2>
        <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] leading-normal py-0.5 break-words">
          {playback.subtitle}
        </p>
      </div>

      {/* Play / Pause & Retry Controls with V6-style Ripple Ring */}
      <div className="flex items-center justify-center gap-4 py-1">
        <button
          type="button"
          onClick={togglePlayPause}
          className={`relative w-16 h-16 rounded-full bg-[var(--color-primary)] text-[var(--color-primary-contrast)] flex items-center justify-center shadow-lg hover:opacity-95 active:scale-95 transition-transform ${
            isPlaying ? 'play-btn-playing' : ''
          }`}
          aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
        >
          {isBusy ? (
            <span className="w-6 h-6 border-2 border-[var(--color-primary-contrast)] border-t-transparent rounded-full animate-spin" />
          ) : isPlaying ? (
            <Pause className="w-7 h-7" />
          ) : (
            <Play className="w-7 h-7 ms-0.5" />
          )}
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

      {/* Real Seek Bar ONLY for On-Demand Recitations */}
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

      {/* Volume & Focus Mode */}
      <div className="w-full max-w-md flex items-center justify-between gap-3 pt-2 border-t border-[var(--color-separator)]">
        <div className="flex items-center gap-2 flex-1">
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

        <button
          type="button"
          onClick={() => setFocusMode(true)}
          className="touch-target px-3 rounded-full border border-[var(--color-separator)] text-xs font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] hover:border-[var(--color-border)] inline-flex items-center gap-1.5"
          aria-label="وضع التركيز"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">وضع التركيز</span>
        </button>
      </div>
    </section>
  );
}
