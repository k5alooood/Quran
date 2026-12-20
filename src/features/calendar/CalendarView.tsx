import { useMemo, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Info } from 'lucide-react';
import { getDateKeyInTimezone } from '@/services/prayerService';
import { useAppStore } from '@/stores/useAppStore';
import { toArabicDigits } from '@/utils/arabic';

interface HijriParts {
  year: number;
  month: number;
  day: number;
  monthName: string;
}

interface IslamicOccasion {
  readonly hijriMonth: number;
  readonly hijriDay: number;
  readonly titleAr: string;
  readonly noteAr: string;
}

const ISLAMIC_OCCASIONS: readonly IslamicOccasion[] = [
  { hijriMonth: 1, hijriDay: 1, titleAr: 'رأس السنة الهجرية', noteAr: 'بداية شهر المحرم' },
  {
    hijriMonth: 1,
    hijriDay: 10,
    titleAr: 'يوم عاشوراء',
    noteAr: 'يستحب صيامه مع يوم قبله أو بعده',
  },
  {
    hijriMonth: 9,
    hijriDay: 1,
    titleAr: 'بداية شهر رمضان المبارك',
    noteAr: 'مرتبط بثبوت رؤية الهلال',
  },
  {
    hijriMonth: 9,
    hijriDay: 21,
    titleAr: 'بداية العشر الأواخر من رمضان',
    noteAr: 'تحري ليلة القدر في الليالي الوترية',
  },
  { hijriMonth: 10, hijriDay: 1, titleAr: 'عيد الفطر المبارك', noteAr: 'أول أيام شوال' },
  { hijriMonth: 12, hijriDay: 9, titleAr: 'يوم عرفة', noteAr: 'الوقوف بعرفات وصيامه لغير الحاج' },
  { hijriMonth: 12, hijriDay: 10, titleAr: 'عيد الأضحى المبارك', noteAr: 'عاشر ذي الحجة' },
];

const WEEKDAYS_AR = [
  'الأحد',
  'الاثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
] as const;

function getHijriParts(date: Date, timeZone: string): HijriParts | null {
  for (const locale of ['ar-SA-u-ca-islamic-umalqura', 'ar-u-ca-islamic']) {
    try {
      const fmt = new Intl.DateTimeFormat(locale, {
        timeZone,
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
      });
      const nameFmt = new Intl.DateTimeFormat(locale, {
        timeZone,
        month: 'long',
      });
      const parts = fmt.formatToParts(date);
      const y = Number(parts.find((p) => p.type === 'year')?.value);
      const m = Number(parts.find((p) => p.type === 'month')?.value);
      const d = Number(parts.find((p) => p.type === 'day')?.value);
      if (Number.isFinite(y) && Number.isFinite(m) && Number.isFinite(d)) {
        return { year: y, month: m, day: d, monthName: nameFmt.format(date) };
      }
    } catch {
      continue;
    }
  }
  return null;
}

function getCurrentYearMonthInTz(timeZone: string): { year: number; month: number } {
  const key = getDateKeyInTimezone(new Date(), timeZone);
  const [y, m] = key.split('-').map((v) => Number.parseInt(v, 10));
  return { year: y || 2026, month: m || 1 };
}

export function CalendarView() {
  const location = useAppStore((s) => s.location);
  const tz = location?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  const todayKey = useMemo(() => getDateKeyInTimezone(new Date(), tz), [tz]);
  const initialYm = useMemo(() => getCurrentYearMonthInTz(tz), [tz]);

  const [viewYear, setViewYear] = useState(initialYm.year);
  const [viewMonth, setViewMonth] = useState(initialYm.month); // 1..12

  const gregMonthLabel = useMemo(() => {
    const dt = new Date(Date.UTC(viewYear, viewMonth - 1, 15, 12, 0, 0));
    return new Intl.DateTimeFormat('ar-EG-u-nu-arab', {
      timeZone: tz,
      month: 'long',
      year: 'numeric',
    }).format(dt);
  }, [tz, viewMonth, viewYear]);

  const daysInMonth = useMemo(
    () => new Date(Date.UTC(viewYear, viewMonth, 0, 12, 0, 0)).getUTCDate(),
    [viewMonth, viewYear],
  );
  const firstWeekday = useMemo(
    () => new Date(Date.UTC(viewYear, viewMonth - 1, 1, 12, 0, 0)).getUTCDay(),
    [viewMonth, viewYear],
  );

  const cells = useMemo(() => {
    const list: Array<{
      dateKey: string;
      gregDay: number;
      hijri: HijriParts | null;
      occasions: readonly IslamicOccasion[];
    } | null> = [];
    for (let i = 0; i < firstWeekday; i++) list.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const noonUtc = new Date(Date.UTC(viewYear, viewMonth - 1, d, 12, 0, 0));
      const dateKey = `${viewYear}-${String(viewMonth).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const hijri = getHijriParts(noonUtc, tz);
      const occasions = hijri
        ? ISLAMIC_OCCASIONS.filter((o) => o.hijriMonth === hijri.month && o.hijriDay === hijri.day)
        : [];
      list.push({ dateKey, gregDay: d, hijri, occasions });
    }
    return list;
  }, [daysInMonth, firstWeekday, tz, viewMonth, viewYear]);

  const monthHijriSpan = useMemo(() => {
    const names = new Set<string>();
    const years = new Set<number>();
    for (const c of cells) {
      if (c?.hijri) {
        names.add(c.hijri.monthName);
        years.add(c.hijri.year);
      }
    }
    if (names.size === 0) return '';
    return `${[...names].join(' / ')} ${[...years].map((y) => toArabicDigits(y)).join('–')} هـ`;
  }, [cells]);

  const goPrevMonth = () => {
    if (viewMonth === 1) {
      setViewYear((y) => y - 1);
      setViewMonth(12);
    } else {
      setViewMonth((m) => m - 1);
    }
  };
  const goNextMonth = () => {
    if (viewMonth === 12) {
      setViewYear((y) => y + 1);
      setViewMonth(1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };
  const goToday = () => {
    const ym = getCurrentYearMonthInTz(tz);
    setViewYear(ym.year);
    setViewMonth(ym.month);
  };

  return (
    <section className="surface-card p-4 sm:p-6 space-y-4" aria-label="التقويم الهجري والميلادي">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h1 className="font-display font-bold text-xl sm:text-2xl text-[var(--color-primary)] flex items-center gap-2">
            <CalendarIcon className="w-5 h-5" />
            <span>التقويم الهجري والميلادي</span>
          </h1>
          <p className="text-xs text-[var(--color-text-muted)]">
            {location ? `${location.city} · ` : ''}المنطقة الزمنية: {tz}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={goPrevMonth}
            aria-label="الشهر السابق"
            className="touch-target rounded-full border border-[var(--color-separator)] flex items-center justify-center text-[var(--color-text-secondary)]"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={goToday}
            className="touch-target px-3 rounded-full border border-[var(--color-border)] text-xs font-bold text-[var(--color-primary)]"
          >
            اليوم
          </button>
          <button
            type="button"
            onClick={goNextMonth}
            aria-label="الشهر التالي"
            className="touch-target rounded-full border border-[var(--color-separator)] flex items-center justify-center text-[var(--color-text-secondary)]"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="text-center space-y-0.5 py-2 rounded-2xl bg-[var(--color-bg-secondary)] border border-[var(--color-separator)]">
        <div className="font-display font-bold text-lg text-[var(--color-text-primary)]">
          {gregMonthLabel}
        </div>
        {monthHijriSpan && (
          <div className="text-xs font-semibold text-[var(--color-primary)]">{monthHijriSpan}</div>
        )}
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-[var(--color-text-muted)]">
        {WEEKDAYS_AR.map((day) => (
          <div key={day} className="py-1 truncate">
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {cells.map((cell, idx) => {
          if (!cell) return <div key={`empty-${idx}`} className="min-h-[54px]" />;
          const isToday = cell.dateKey === todayKey;
          const hasOccasion = cell.occasions.length > 0;
          return (
            <div
              key={cell.dateKey}
              className={`min-h-[58px] p-1.5 rounded-xl border flex flex-col justify-between text-center ${
                isToday
                  ? 'bg-[var(--color-primary)] text-[var(--color-primary-contrast)] border-[var(--color-primary)] font-bold'
                  : hasOccasion
                    ? 'bg-[var(--color-primary-dim)] border-[var(--color-primary)]/40 text-[var(--color-text-primary)]'
                    : 'bg-[var(--color-bg-secondary)]/60 border-[var(--color-separator)] text-[var(--color-text-primary)]'
              }`}
              title={cell.occasions.map((o) => o.titleAr).join(' · ') || undefined}
            >
              <span className="text-sm font-bold tabular-nums">{toArabicDigits(cell.gregDay)}</span>
              {cell.hijri && (
                <span
                  className={`text-[10px] tabular-nums ${
                    isToday
                      ? 'text-[var(--color-primary-contrast)]/90'
                      : 'text-[var(--color-primary)]'
                  }`}
                >
                  {toArabicDigits(cell.hijri.day)}
                </span>
              )}
              {hasOccasion && (
                <span
                  aria-hidden="true"
                  className={`mx-auto w-1.5 h-1.5 rounded-full ${
                    isToday ? 'bg-[var(--color-primary-contrast)]' : 'bg-[var(--color-primary)]'
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>

      <div className="p-3.5 rounded-2xl bg-[var(--color-bg-secondary)] border border-[var(--color-separator)] space-y-2">
        <h2 className="font-display font-bold text-sm text-[var(--color-primary)]">
          المناسبات الإسلامية الموثّقة
        </h2>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-[var(--color-text-secondary)]">
          {ISLAMIC_OCCASIONS.map((o) => (
            <li
              key={`${o.hijriMonth}-${o.hijriDay}`}
              className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[var(--color-surface)] border border-[var(--color-separator)]"
            >
              <span className="font-bold text-[var(--color-text-primary)]">{o.titleAr}</span>
              <span className="text-[11px] text-[var(--color-primary)] tabular-nums shrink-0">
                {toArabicDigits(o.hijriDay)}/{toArabicDigits(o.hijriMonth)} هـ
              </span>
            </li>
          ))}
        </ul>
        <p className="text-[11px] text-[var(--color-text-muted)] flex items-start gap-1.5 pt-1">
          <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[var(--color-primary)]" />
          <span>
            التواريخ الهجرية معروضة وفق تقويم أم القرى، وقد تختلف يومًا واحدًا بحسب ثبوت رؤية الهلال
            في بلدك.
          </span>
        </p>
      </div>
    </section>
  );
}
