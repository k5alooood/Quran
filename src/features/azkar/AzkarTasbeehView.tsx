import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, RotateCcw, Sparkles } from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { AZKAR_DATA, TASBEEH_MILESTONES } from '@/data/azkar';
import { useAppStore } from '@/stores/useAppStore';
import type { AzkarPeriod } from '@/types/domain';
import { toArabicDigits } from '@/utils/arabic';

const CIRCLE_RADIUS = 76;
const CIRCLE_CIRCUMFERENCE = 2 * Math.PI * CIRCLE_RADIUS;

export function AzkarTasbeehView() {
  const tasbeehCount = useAppStore((s) => s.tasbeehCount);
  const tasbeehTarget = useAppStore((s) => s.tasbeehTarget);
  const incrementTasbeeh = useAppStore((s) => s.incrementTasbeeh);
  const resetTasbeeh = useAppStore((s) => s.resetTasbeeh);
  const cycleTasbeehTarget = useAppStore((s) => s.cycleTasbeehTarget);

  const azkarProgress = useAppStore((s) => s.azkarProgress);
  const incrementAzkar = useAppStore((s) => s.incrementAzkar);
  const resetAzkarPeriod = useAppStore((s) => s.resetAzkarPeriod);

  const period = useAppStore((s) => s.activeAzkarPeriod);
  const setPeriod = useAppStore((s) => s.setActiveAzkarPeriod);
  const focusTasbih = useAppStore((s) => s.focusTasbih);
  const setFocusTasbih = useAppStore((s) => s.setFocusTasbih);
  const [milestoneMsg, setMilestoneMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState<'tasbeeh' | 'azkar' | null>(null);
  const tasbeehRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!focusTasbih) return;
    tasbeehRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setFocusTasbih(false);
  }, [focusTasbih, setFocusTasbih]);

  const progressRatio = Math.min(
    1,
    (tasbeehCount % tasbeehTarget ||
      (tasbeehCount > 0 && tasbeehCount % tasbeehTarget === 0 ? tasbeehTarget : 0)) / tasbeehTarget,
  );
  const dashOffset = CIRCLE_CIRCUMFERENCE * (1 - progressRatio);

  const handleTasbeehTap = () => {
    const next = incrementTasbeeh();
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(15);
      } catch {
        // Ignore
      }
    }
    const milestone = TASBEEH_MILESTONES[next];
    if (milestone) {
      setMilestoneMsg(milestone);
      window.setTimeout(() => setMilestoneMsg(null), 2400);
    }
  };

  const handleResetTasbeeh = () => {
    if (tasbeehCount === 0) return;
    setConfirmReset('tasbeeh');
  };

  const handleResetAzkar = () => {
    const hasProgress = Object.keys(azkarProgress[period]).length > 0;
    if (!hasProgress) return;
    setConfirmReset('azkar');
  };

  const items = AZKAR_DATA[period];
  const completedCount = items.filter(
    (item) => (azkarProgress[period][item.id] ?? 0) >= item.targetCount,
  ).length;

  return (
    <div id="azCard" className="space-y-4">
      {/* Digital Tasbeeh Card */}
      <section
        id="tasbihCard"
        ref={tasbeehRef}
        className="surface-card p-5 sm:p-6 flex flex-col items-center gap-4"
        aria-label="السبحة الرقمية"
      >
        <div className="w-full flex items-center justify-between gap-2">
          <h1 className="font-display font-bold text-xl text-[var(--color-primary)] flex items-center gap-2">
            <Sparkles className="w-5 h-5" />
            <span>السبحة الرقمية</span>
          </h1>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={cycleTasbeehTarget}
              className="touch-target inline-flex items-center px-3.5 py-1.5 rounded-full bg-[var(--color-primary-dim)] border border-[var(--color-border)] text-xs font-bold text-[var(--color-primary)]"
              aria-label={`الهدف: ${toArabicDigits(tasbeehTarget)} — اضغط لتغيير هدف التسبيح`}
            >
              الهدف: {toArabicDigits(tasbeehTarget)}
            </button>
            <button
              type="button"
              onClick={handleResetTasbeeh}
              aria-label="تصفير السبحة"
              className="touch-target rounded-full border border-[var(--color-separator)] text-[var(--color-text-muted)] hover:text-[var(--color-primary)] flex items-center justify-center"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={handleTasbeehTap}
          aria-label={`تسبيح، العدد الحالي ${toArabicDigits(tasbeehCount)} من ${toArabicDigits(tasbeehTarget)}`}
          className="relative w-48 h-48 rounded-full flex items-center justify-center active:scale-95 transition-transform focus-visible:outline-2 focus-visible:outline-[var(--color-primary)]"
        >
          <svg className="w-full h-full -rotate-90" viewBox="0 0 180 180" aria-hidden="true">
            <circle
              cx="90"
              cy="90"
              r={CIRCLE_RADIUS}
              fill="none"
              stroke="var(--color-primary-dim)"
              strokeWidth="10"
            />
            <circle
              cx="90"
              cy="90"
              r={CIRCLE_RADIUS}
              fill="none"
              stroke="var(--color-primary)"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={CIRCLE_CIRCUMFERENCE}
              strokeDashoffset={dashOffset}
              className="transition-all duration-200"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-4xl font-black text-[var(--color-text-primary)] tabular-nums">
              {toArabicDigits(tasbeehCount)}
            </span>
            <span className="text-xs font-semibold text-[var(--color-text-muted)] mt-1">
              اضغط للتسبيح
            </span>
          </div>
        </button>

        {milestoneMsg && (
          <div
            role="status"
            className="px-4 py-2 rounded-full bg-[var(--color-primary)] text-[var(--color-primary-contrast)] font-display font-bold text-sm"
          >
            {milestoneMsg}
          </div>
        )}
      </section>

      {/* Azkar & Documented Duas Section */}
      <section className="surface-card p-4 sm:p-6 space-y-4" aria-label="الأذكار والأدعية المأثورة">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h2 className="font-display font-bold text-xl text-[var(--color-primary)]">
              الأذكار والأدعية المأثورة
            </h2>
            <p className="text-xs text-[var(--color-text-muted)]">
              أنجزت {toArabicDigits(completedCount)} من {toArabicDigits(items.length)}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex gap-1.5 overflow-x-auto pb-1 max-w-full">
              {(
                [
                  { id: 'morning', label: 'الصباح' },
                  { id: 'evening', label: 'المساء' },
                  { id: 'sleep', label: 'النوم' },
                  { id: 'wakeup', label: 'الاستيقاظ' },
                  { id: 'after-prayer', label: 'بعد الصلاة' },
                  { id: 'quran-duas', label: 'أدعية قرآنية' },
                  { id: 'duas', label: 'أدعية مأثورة' },
                ] as ReadonlyArray<{ id: AzkarPeriod; label: string }>
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPeriod(tab.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors border ${
                    period === tab.id
                      ? 'bg-[var(--color-primary)] text-[var(--color-primary-contrast)] border-[var(--color-primary)]'
                      : 'bg-[var(--color-bg-secondary)] text-[var(--color-text-secondary)] border-[var(--color-separator)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleResetAzkar}
              aria-label="إعادة ضبط القسم"
              className="touch-target rounded-full border border-[var(--color-separator)] text-[var(--color-text-muted)] hover:text-[var(--color-primary)] flex items-center justify-center"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="space-y-2.5">
          {items.map((item) => {
            const count = azkarProgress[period][item.id] ?? 0;
            const isDone = count >= item.targetCount;
            return (
              <div
                key={item.id}
                className={`p-4 rounded-2xl border space-y-2.5 transition-opacity ${
                  isDone
                    ? 'bg-[var(--color-primary-dim)]/50 border-[var(--color-border)] opacity-70'
                    : 'bg-[var(--color-bg-secondary)]/70 border-[var(--color-separator)]'
                }`}
              >
                <p className="font-display text-base sm:text-lg leading-loose text-[var(--color-text-primary)] whitespace-pre-line">
                  {item.text}
                </p>
                <p className="text-xs text-[var(--color-text-secondary)]">{item.attribution}</p>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-xs font-bold text-[var(--color-primary)] tabular-nums">
                    {toArabicDigits(count)} / {toArabicDigits(item.targetCount)}
                  </span>
                  <button
                    type="button"
                    disabled={isDone}
                    onClick={() => incrementAzkar(period, item.id, item.targetCount)}
                    className={`px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                      isDone
                        ? 'bg-[var(--color-primary-dim)] text-[var(--color-primary)] cursor-default'
                        : 'bg-[var(--color-primary)] text-[var(--color-primary-contrast)] hover:opacity-95'
                    }`}
                  >
                    {isDone ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>تم</span>
                      </>
                    ) : (
                      <span>
                        {period === 'duas' || period === 'quran-duas' ? 'قرأتُه' : 'تكرار'}
                      </span>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <ConfirmDialog
        open={confirmReset !== null}
        title={confirmReset === 'tasbeeh' ? 'تصفير عدّاد السبحة' : 'إعادة ضبط الأذكار'}
        message={
          confirmReset === 'tasbeeh'
            ? 'هل تريد تصفير عدّاد السبحة والبدء من جديد؟'
            : 'هل تريد إعادة ضبط التقدم المسجّل لهذا القسم؟'
        }
        confirmLabel={confirmReset === 'tasbeeh' ? 'تصفير' : 'إعادة ضبط'}
        cancelLabel="إلغاء"
        onConfirm={() => {
          if (confirmReset === 'tasbeeh') resetTasbeeh();
          else if (confirmReset === 'azkar') resetAzkarPeriod(period);
          setConfirmReset(null);
        }}
        onCancel={() => setConfirmReset(null)}
      />
    </div>
  );
}
