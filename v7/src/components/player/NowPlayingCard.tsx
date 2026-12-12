import type { CSSProperties } from 'react';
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
      className="surface-card p-5 sm:p-6 flex flex-col items-center text-center gap-4"
      aria-label="المشغل الرئيسي"
    >
      {/* Status Badge — static dot (no pulse) per DESIGN_SYSTEM.md */}
      <div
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

      {/* Pre-Stream Connecting Broadcast Waves OR Active Equalizer Visualizer */}
      <div className="h-12 flex items-center justify-center" aria-hidden="true">
        {isBusy ? (
          <svg
            viewBox="0 0 64 48"
            className="w-16 h-12 text-[var(--color-primary)] drop-shadow-[0_0_8px_var(--color-primary-glow)]"
          >
            <circle cx="32" cy="24" r="4.5" fill="currentColor" className="stream-wave-dot" />
            <path
              d="M23 16a12 12 0 0 0 0 16M41 16a12 12 0 0 1 0 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              className="stream-wave-arc-1"
            />
            <path
              d="M17 11a20 20 0 0 0 0 26M47 11a20 20 0 0 1 0 26"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              className="stream-wave-arc-2"
            />
            <path
              d="M11 6a28 28 0 0 0 0 36M53 6a28 28 0 0 1 0 36"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              className="stream-wave-arc-3"
            />
          </svg>
        ) : (
          <div
            className={`h-11 flex items-end justify-center gap-1.5 ${isPlaying ? 'viz-on' : ''}`}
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
        )}
      </div>

      {/* Title & Subtitle */}
      <div className="space-y-1 max-w-full">
        <h2 className="font-display font-bold text-xl sm:text-2xl text-[var(--color-text-primary)] truncate">
          {playback.title}
        </h2>
        <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] truncate">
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
