import { useEffect, useRef, useState } from 'react';
import { Moon, X } from 'lucide-react';
import { useDialogFocusTrap } from '@/hooks/useDialogFocusTrap';
import { useAppStore } from '@/stores/useAppStore';
import { formatCountdownClockAr, toArabicDigits } from '@/utils/arabic';

const PRESET_MINUTES = [5, 10, 15, 30, 45, 60, 90, 120] as const;

export function SleepTimerModal() {
  const open = useAppStore((s) => s.sleepTimerOpen);
  const setOpen = useAppStore((s) => s.setSleepTimerOpen);
  const sleepTimer = useAppStore((s) => s.sleepTimer);
  const startSleepTimer = useAppStore((s) => s.startSleepTimer);
  const startEndOfSurahTimer = useAppStore((s) => s.startEndOfSurahTimer);
  const extendSleepTimer = useAppStore((s) => s.extendSleepTimer);
  const cancelSleepTimer = useAppStore((s) => s.cancelSleepTimer);
  const playbackMode = useAppStore((s) => s.playback.mode);

  const [customMinutes, setCustomMinutes] = useState('25');
  const [fadeOut, setFadeOut] = useState(sleepTimer.fadeOut);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useDialogFocusTrap(open, dialogRef, () => setOpen(false));

  useEffect(() => {
    if (!open || !sleepTimer.active || sleepTimer.mode !== 'minutes') return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [open, sleepTimer.active, sleepTimer.mode]);

  if (!open) return null;

  const remainingMs =
    sleepTimer.active && sleepTimer.mode === 'minutes' && sleepTimer.endsAt
      ? Math.max(0, sleepTimer.endsAt - nowMs)
      : 0;

  return (
    <div
      className="fixed inset-0 z-[var(--z-modal)] bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="مؤقت النوم"
      onClick={() => setOpen(false)}
    >
      <div
        ref={dialogRef}
        className="w-full sm:max-w-md surface-elevated rounded-t-3xl sm:rounded-2xl p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-xl text-[var(--color-primary)] flex items-center gap-2">
            <Moon className="w-5 h-5" />
            <span>مؤقت النوم</span>
          </h2>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="إغلاق مؤقت النوم"
            className="touch-target rounded-full flex items-center justify-center text-[var(--color-text-muted)] hover:text-[var(--color-primary)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {sleepTimer.active && (
          <div className="p-4 rounded-2xl bg-[var(--color-primary-dim)] border border-[var(--color-border)] text-center space-y-2.5">
            <div className="text-xs font-semibold text-[var(--color-text-secondary)]">
              {sleepTimer.mode === 'end-of-surah'
                ? 'سيتوقف التشغيل تلقائيًا عند نهاية السورة الحالية'
                : 'الوقت المتبقي حتى الإيقاف'}
            </div>
            {sleepTimer.mode === 'minutes' && (
              <div className="text-3xl font-black text-[var(--color-primary)] tabular-nums">
                {formatCountdownClockAr(remainingMs)}
              </div>
            )}
            <div className="flex items-center justify-center gap-2 flex-wrap">
              {sleepTimer.mode === 'minutes' && (
                <button
                  type="button"
                  onClick={() => extendSleepTimer(5)}
                  className="touch-target px-4 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] text-xs font-bold text-[var(--color-primary)]"
                >
                  تمديد {toArabicDigits(5)} دقائق
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  cancelSleepTimer();
                  setOpen(false);
                }}
                className="touch-target px-4 rounded-full border border-[var(--color-error)]/40 bg-[var(--color-error-dim)] text-xs font-bold text-[var(--color-error)]"
              >
                إلغاء المؤقت
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-4 gap-2">
          {PRESET_MINUTES.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                startSleepTimer(m, fadeOut);
                setOpen(false);
              }}
              className="touch-target py-2.5 rounded-xl bg-[var(--color-bg-secondary)] border border-[var(--color-separator)] text-xs font-bold text-[var(--color-text-primary)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-colors tabular-nums"
            >
              {toArabicDigits(m)} د
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const parsed = Number.parseInt(customMinutes, 10);
            if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 240) {
              startSleepTimer(parsed, fadeOut);
              setOpen(false);
            }
          }}
          className="flex items-center gap-2"
        >
          <input
            type="number"
            min={1}
            max={240}
            value={customMinutes}
            onChange={(e) => setCustomMinutes(e.target.value)}
            aria-label="مدة مخصصة بالدقائق"
            className="flex-1 px-3 py-2.5 rounded-xl bg-[var(--color-bg-secondary)] border border-[var(--color-separator)] text-sm text-[var(--color-text-primary)] tabular-nums"
            placeholder="مدة مخصصة..."
          />
          <button
            type="submit"
            className="touch-target px-4 rounded-xl bg-[var(--color-primary)] text-[var(--color-primary-contrast)] text-xs font-bold"
          >
            تشغيل المؤقت
          </button>
        </form>

        {playbackMode === 'recitation' && (
          <button
            type="button"
            onClick={() => {
              startEndOfSurahTimer(fadeOut);
              setOpen(false);
            }}
            className="w-full touch-target py-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-primary-dim)]/50 text-xs font-bold text-[var(--color-primary)] hover:bg-[var(--color-primary-dim)]"
          >
            الإيقاف عند نهاية السورة الحالية
          </button>
        )}

        <label className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--color-text-secondary)] pt-1 cursor-pointer">
          <span>خفض الصوت تدريجيًا عند الانتهاء</span>
          <input
            type="checkbox"
            checked={fadeOut}
            onChange={(e) => setFadeOut(e.target.checked)}
            className="w-4 h-4 accent-[var(--color-primary)]"
          />
        </label>
      </div>
    </div>
  );
}
