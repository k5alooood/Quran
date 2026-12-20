import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  Circle,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import {
  createKhatmaPlan,
  getKhatmaSummary,
  loadKhatmaPlan,
  redistributeMissedPages,
  saveKhatmaPlan,
  splitDayAcrossFivePrayers,
  toggleKhatmaDayCompleted,
  undoLastKhatmaToggle,
  type KhatmaPlan,
} from '@/services/khatmaService';
import { recordKhatmaCompleted } from '@/services/localStatsService';
import { getExpectedVersesForPage, loadMushafIndex } from '@/services/mushafIndex';
import { getDateKeyInTimezone } from '@/services/prayerService';
import { useAppStore } from '@/stores/useAppStore';
import { toArabicDigits } from '@/utils/arabic';

const PRESET_DURATIONS = [7, 15, 30, 60] as const;

export function KhatmaView() {
  const location = useAppStore((s) => s.location);
  const requestMushafAyahNavigation = useAppStore((s) => s.requestMushafAyahNavigation);
  const showToast = useAppStore((s) => s.showToast);

  const tz = location?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  const todayDateKey = useMemo(() => getDateKeyInTimezone(new Date(), tz), [tz]);

  const [plan, setPlan] = useState<KhatmaPlan | null>(() => loadKhatmaPlan());
  const [durationDays, setDurationDays] = useState<number>(30);
  const [useCustomEndDate, setUseCustomEndDate] = useState(false);
  const [customEndDate, setCustomEndDate] = useState('');
  const [startPageInput, setStartPageInput] = useState(1);
  const [splitPrayers, setSplitPrayers] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  useEffect(() => {
    saveKhatmaPlan(plan);
  }, [plan]);

  const summary = useMemo(
    () => (plan ? getKhatmaSummary(plan, todayDateKey) : null),
    [plan, todayDateKey],
  );

  const openPageInMushaf = async (pageNumber: number) => {
    try {
      const idx = await loadMushafIndex();
      const firstVerse = getExpectedVersesForPage(pageNumber, idx)?.[0];
      if (firstVerse) {
        requestMushafAyahNavigation(firstVerse.chapterNumber, firstVerse.verseNumber, 'khatma');
        return;
      }
    } catch {
      // Fallback below
    }
    requestMushafAyahNavigation(1, 1, 'khatma');
    showToast('تعذر تحديد أول آية في الصفحة؛ تأكد من تحميل الفهرس المحلي.');
  };

  const handleCreate = () => {
    if (useCustomEndDate && (!customEndDate || customEndDate < todayDateKey)) {
      showToast('اختر تاريخ انتهاء صالحًا (اليوم أو بعده).');
      return;
    }
    const created = createKhatmaPlan({
      startDateKey: todayDateKey,
      startPage: startPageInput,
      durationDays,
      ...(useCustomEndDate && customEndDate ? { targetEndDateKey: customEndDate } : {}),
      distributeAcrossPrayers: splitPrayers,
    });
    setPlan(created);
    showToast(`تم إنشاء خطة ختمة لمدة ${toArabicDigits(created.totalDays)} يومًا`);
  };

  if (!plan || !summary) {
    return (
      <section className="surface-card p-5 sm:p-6 space-y-5" aria-label="الختمة والورد اليومي">
        <div className="space-y-1">
          <h1 className="font-display font-bold text-2xl text-[var(--color-primary)] flex items-center gap-2">
            <BookOpen className="w-5 h-5" />
            <span>الختمة والورد اليومي</span>
          </h1>
          <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
            أنشئ خطة متوازنة للصفحات الـ ٦٠٤ دون فقد أو تكرار. فتح الصفحة لا يُسجّل إنجازًا تلقائيًا —
            أنت من يؤكد إتمام الورد.
          </p>
        </div>

        <div className="space-y-4 p-4 rounded-2xl bg-[var(--color-bg-secondary)] border border-[var(--color-separator)]">
          <div className="space-y-2">
            <div className="text-xs font-bold text-[var(--color-text-primary)]">مدة الختمة</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {PRESET_DURATIONS.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    setUseCustomEndDate(false);
                    setDurationDays(d);
                  }}
                  aria-pressed={!useCustomEndDate && durationDays === d}
                  className={`touch-target rounded-xl border text-xs font-bold transition-colors ${
                    !useCustomEndDate && durationDays === d
                      ? 'bg-[var(--color-primary)] text-[var(--color-primary-contrast)] border-[var(--color-primary)]'
                      : 'bg-[var(--color-surface)] border-[var(--color-separator)] text-[var(--color-text-secondary)]'
                  }`}
                >
                  {toArabicDigits(d)} {d === 7 ? 'أيام' : 'يومًا'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="space-y-1.5">
              <span className="font-bold text-[var(--color-text-primary)] flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                <span>أو تاريخ انتهاء مخصص</span>
              </span>
              <input
                type="date"
                min={todayDateKey}
                value={customEndDate}
                onChange={(e) => {
                  setCustomEndDate(e.target.value);
                  setUseCustomEndDate(Boolean(e.target.value));
                }}
                className="w-full px-3 py-2.5 rounded-xl bg-[var(--color-surface)] border border-[var(--color-separator)] text-[var(--color-text-primary)]"
              />
            </label>

            <label className="space-y-1.5">
              <span className="font-bold text-[var(--color-text-primary)] block">
                البداية من الصفحة (١–٦٠٤)
              </span>
              <input
                type="number"
                min={1}
                max={604}
                value={startPageInput}
                onChange={(e) =>
                  setStartPageInput(Math.max(1, Math.min(604, Number(e.target.value) || 1)))
                }
                className="w-full px-3 py-2.5 rounded-xl bg-[var(--color-surface)] border border-[var(--color-separator)] text-[var(--color-text-primary)] tabular-nums"
              />
            </label>
          </div>

          <label className="flex items-center gap-2.5 text-xs font-semibold text-[var(--color-text-primary)] cursor-pointer">
            <input
              type="checkbox"
              checked={splitPrayers}
              onChange={(e) => setSplitPrayers(e.target.checked)}
              className="accent-[var(--color-primary)] w-4 h-4"
            />
            <span>تقسيم ورد اليوم اختياريًا بعد الصلوات الخمس المفروضة</span>
          </label>

          <button
            type="button"
            onClick={handleCreate}
            className="touch-target w-full rounded-xl bg-[var(--color-primary)] text-[var(--color-primary-contrast)] text-sm font-bold hover:opacity-95"
          >
            بدء الختمة الآن
          </button>
        </div>
      </section>
    );
  }

  const todayPrayerSplits =
    summary.todayDay && plan.distributeAcrossPrayers
      ? splitDayAcrossFivePrayers(summary.todayDay)
      : [];

  return (
    <section className="surface-card p-5 sm:p-6 space-y-5" aria-label="الختمة والورد اليومي">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="space-y-0.5">
          <h1 className="font-display font-bold text-2xl text-[var(--color-primary)] flex items-center gap-2">
            <BookOpen className="w-5 h-5" />
            <span>{plan.label}</span>
          </h1>
          <p className="text-xs text-[var(--color-text-muted)]">
            {plan.status === 'completed'
              ? 'مبارك! اكتملت الختمة بفضل الله.'
              : plan.status === 'paused'
                ? 'الخطة متوقفة مؤقتًا.'
                : `التقدّم: ${toArabicDigits(summary.completedPages)} من ${toArabicDigits(summary.totalPages)} صفحة (${toArabicDigits(summary.percent)}٪)`}
          </p>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {plan.lastUndoSnapshot && (
            <button
              type="button"
              onClick={() => {
                setPlan(undoLastKhatmaToggle(plan));
                showToast('تم التراجع عن آخر تعديل');
              }}
              className="touch-target px-3 rounded-full border border-[var(--color-separator)] text-xs font-bold text-[var(--color-text-secondary)] inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>تراجع</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              const nextStatus = plan.status === 'paused' ? 'active' : 'paused';
              setPlan({ ...plan, status: nextStatus, updatedAt: Date.now() });
            }}
            className="touch-target px-3 rounded-full border border-[var(--color-border)] text-xs font-bold text-[var(--color-primary)] inline-flex items-center gap-1"
          >
            {plan.status === 'paused' ? (
              <>
                <Play className="w-3.5 h-3.5" />
                <span>استئناف</span>
              </>
            ) : (
              <>
                <Pause className="w-3.5 h-3.5" />
                <span>إيقاف مؤقت</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => setConfirmDeleteOpen(true)}
            aria-label="حذف خطة الختمة"
            className="touch-target px-3 rounded-full border border-[var(--color-error)]/40 text-xs font-bold text-[var(--color-error)] inline-flex items-center gap-1"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>حذف</span>
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="space-y-1">
        <div
          className="h-3 rounded-full bg-[var(--color-bg-secondary)] border border-[var(--color-separator)] overflow-hidden"
          role="progressbar"
          aria-valuenow={summary.percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="نسبة إنجاز الختمة"
        >
          <div
            className="h-full bg-[var(--color-primary)] transition-all duration-300"
            style={{ width: `${summary.percent}%` }}
          />
        </div>
      </div>

      {/* Catch-up Banner when days are missed */}
      {summary.missedCount > 0 && plan.status === 'active' && (
        <div className="p-3.5 rounded-2xl bg-[var(--color-primary-dim)] border border-[var(--color-primary)]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-[var(--color-text-primary)]">
            لديك {toArabicDigits(summary.missedCount)} أيام فائتة غير مكتملة. هل تريد إعادة توزيع
            الباقي بالتساوي؟
          </span>
          <button
            type="button"
            onClick={() => {
              setPlan(redistributeMissedPages(plan, todayDateKey));
              showToast('تمت إعادة توزيع الصفحات المتبقية على الأيام القادمة');
            }}
            className="touch-target px-3.5 rounded-full bg-[var(--color-primary)] text-[var(--color-primary-contrast)] font-bold inline-flex items-center gap-1 shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>تعويض الفائت</span>
          </button>
        </div>
      )}

      {/* Today's Wird Card */}
      {summary.todayDay && plan.status !== 'completed' && (
        <div className="p-4 rounded-2xl bg-[var(--color-bg-secondary)] border border-[var(--color-primary)]/40 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <div className="text-xs font-bold text-[var(--color-primary)]">
                ورد اليوم ({summary.todayDay.dateKey})
              </div>
              <div className="font-display font-bold text-xl text-[var(--color-text-primary)]">
                من صفحة {toArabicDigits(summary.todayDay.startPage)} إلى{' '}
                {toArabicDigits(summary.todayDay.endPage)} (
                {toArabicDigits(summary.todayDay.pageCount)} صفحة)
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void openPageInMushaf(summary.todayDay!.startPage)}
                className="touch-target px-4 rounded-full bg-[var(--color-primary)] text-[var(--color-primary-contrast)] text-xs font-bold"
              >
                فتح في المصحف
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = toggleKhatmaDayCompleted(plan, summary.todayDay!.dayNumber);
                  setPlan(next);
                  if (plan.status !== 'completed' && next.status === 'completed') {
                    recordKhatmaCompleted(todayDateKey);
                    showToast('مبارك! أتممت الختمة المباركة بفضل الله');
                  } else {
                    showToast('تقبّل الله منك! تم تسجيل إتمام الورد');
                  }
                }}
                className="touch-target px-3.5 rounded-full border border-[var(--color-primary)] text-xs font-bold text-[var(--color-primary)]"
              >
                تأكيد الإتمام
              </button>
            </div>
          </div>

          {todayPrayerSplits.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2 border-t border-[var(--color-separator)] text-center text-xs">
              {todayPrayerSplits.map((sp) => (
                <div
                  key={sp.prayerNameAr}
                  className="p-2 rounded-xl bg-[var(--color-surface)] border border-[var(--color-separator)]"
                >
                  <div className="font-bold text-[var(--color-primary)]">{sp.prayerNameAr}</div>
                  <div className="text-[11px] text-[var(--color-text-secondary)] tabular-nums">
                    ص {toArabicDigits(sp.startPage)}–{toArabicDigits(sp.endPage)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Full Schedule List */}
      <div className="space-y-2 max-h-[420px] overflow-y-auto pe-1">
        {plan.days.map((day) => (
          <div
            key={day.dayNumber}
            className={`flex items-center justify-between gap-2 p-3 rounded-xl border text-xs ${
              day.completed
                ? 'bg-[var(--color-primary-dim)]/60 border-[var(--color-primary)]/40'
                : 'bg-[var(--color-bg-secondary)]/70 border-[var(--color-separator)]'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                const next = toggleKhatmaDayCompleted(plan, day.dayNumber);
                setPlan(next);
                if (plan.status !== 'completed' && next.status === 'completed') {
                  recordKhatmaCompleted(todayDateKey);
                  showToast('مبارك! أتممت الختمة المباركة بفضل الله');
                }
              }}
              className="flex items-center gap-2.5 text-start min-w-0 flex-1"
              aria-pressed={day.completed}
            >
              {day.completed ? (
                <CheckCircle2 className="w-5 h-5 text-[var(--color-primary)] shrink-0" />
              ) : (
                <Circle className="w-5 h-5 text-[var(--color-text-muted)] shrink-0" />
              )}
              <span className="min-w-0">
                <span className="font-bold text-[var(--color-text-primary)] block">
                  اليوم {toArabicDigits(day.dayNumber)} · {day.dateKey}
                </span>
                <span className="text-[var(--color-text-secondary)] block tabular-nums">
                  صفحة {toArabicDigits(day.startPage)} إلى {toArabicDigits(day.endPage)} (
                  {toArabicDigits(day.pageCount)} صفحة)
                </span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => void openPageInMushaf(day.startPage)}
              className="px-3 py-1.5 rounded-lg border border-[var(--color-separator)] text-[var(--color-primary)] font-bold shrink-0"
            >
              قراءة
            </button>
          </div>
        ))}
      </div>

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="حذف خطة الختمة"
        message="هل تريد حذف خطة الختمة الحالية وتقدمها من هذا الجهاز؟ يمكنك إنشاء خطة جديدة لاحقًا."
        confirmLabel="نعم، حذف الخطة"
        cancelLabel="إلغاء"
        variant="danger"
        onConfirm={() => {
          setConfirmDeleteOpen(false);
          setPlan(null);
        }}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </section>
  );
}
