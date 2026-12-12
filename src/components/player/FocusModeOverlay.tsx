import { useRef } from 'react';
import { Pause, Play, X } from 'lucide-react';
import { useDialogFocusTrap } from '@/hooks/useDialogFocusTrap';
import { useAppStore } from '@/stores/useAppStore';

export function FocusModeOverlay() {
  const focusMode = useAppStore((s) => s.focusMode);
  const setFocusMode = useAppStore((s) => s.setFocusMode);
  const playback = useAppStore((s) => s.playback);
  const togglePlayPause = useAppStore((s) => s.togglePlayPause);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useDialogFocusTrap(focusMode, dialogRef, () => setFocusMode(false));

  if (!focusMode) return null;

  const isPlaying = playback.state === 'playing';

  return (
    <div
      ref={dialogRef}
      className="fixed inset-0 z-[var(--z-modal)] bg-[var(--color-bg)] flex flex-col items-center justify-center p-6 text-center"
      role="dialog"
      aria-modal="true"
      aria-label="وضع التركيز"
    >
      <button
        type="button"
        onClick={() => setFocusMode(false)}
        className="touch-target absolute top-5 start-5 rounded-full bg-[var(--color-surface)] border border-[var(--color-border)] flex items-center justify-center text-[var(--color-text-secondary)] hover:text-[var(--color-primary)]"
        aria-label="إغلاق وضع التركيز"
      >
        <X className="w-5 h-5" />
      </button>

      <div className="flex flex-col items-center gap-6 max-w-md">
        <div className="relative w-44 h-44 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full border border-[var(--color-border)]" />
          <div className="absolute inset-4 rounded-full border border-[var(--color-separator)]" />
          <div className="absolute inset-8 rounded-full border border-[var(--color-border)]/60" />
          <p className="font-display text-lg text-[var(--color-primary)] px-6 leading-relaxed">
            بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
          </p>
        </div>

        <div className="space-y-1.5">
          <h2 className="font-display font-bold text-2xl text-[var(--color-text-primary)]">
            {playback.title}
          </h2>
          <p className="text-sm text-[var(--color-text-secondary)]">{playback.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={togglePlayPause}
          className="w-16 h-16 rounded-full bg-[var(--color-primary)] text-[var(--color-primary-contrast)] flex items-center justify-center shadow-xl"
          aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
        >
          {isPlaying ? <Pause className="w-7 h-7" /> : <Play className="w-7 h-7 ms-0.5" />}
        </button>
      </div>
    </div>
  );
}
