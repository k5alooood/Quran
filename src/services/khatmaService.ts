import { toArabicDigits } from '@/utils/arabic';

export interface KhatmaDay {
  readonly dayNumber: number;
  readonly dateKey: string; // YYYY-MM-DD in city/local calendar (DST-safe UTC arithmetic)
  readonly startPage: number;
  readonly endPage: number;
  readonly pageCount: number;
  readonly completed: boolean;
  readonly completedAt?: number;
}

export interface KhatmaPlan {
  readonly id: string;
  readonly label: string;
  readonly startDateKey: string;
  readonly startPage: number;
  readonly endPage: number;
  readonly totalDays: number;
  readonly status: 'active' | 'paused' | 'completed';
  readonly distributeAcrossPrayers: boolean;
  readonly createdAt: number;
  readonly updatedAt: number;
  readonly days: readonly KhatmaDay[];
  readonly lastUndoSnapshot?: { dayNumber: number; completed: boolean } | null;
}

export const KHATMA_STORAGE_KEY = 'qr_khatma_v1';
export const TOTAL_PAGES = 604;

function parseDateKeyToUtcNoon(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map((x) => Number.parseInt(x, 10));
  return new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1, 12, 0, 0));
}

export function addCalendarDays(dateKey: string, deltaDays: number): string {
  const dt = parseDateKeyToUtcNoon(dateKey);
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function diffCalendarDays(startDateKey: string, endDateKey: string): number {
  const a = parseDateKeyToUtcNoon(startDateKey).getTime();
  const b = parseDateKeyToUtcNoon(endDateKey).getTime();
  return Math.round((b - a) / (24 * 60 * 60 * 1000));
}

/**
 * Splits [startPage..endPage] across targetDays using cumulative boundaries
 * so ZERO pages are dropped or duplicated (e.g. 604 pages / 30 days = 4×21 + 26×20).
 */
export function buildPageRanges(
  startPage: number,
  endPage: number,
  targetDays: number,
): Array<{ startPage: number; endPage: number; pageCount: number }> {
  const safeStart = Math.max(1, Math.min(TOTAL_PAGES, Math.round(startPage)));
  const safeEnd = Math.max(safeStart, Math.min(TOTAL_PAGES, Math.round(endPage)));
  const totalPages = safeEnd - safeStart + 1;
  const effectiveDays = Math.max(1, Math.min(Math.round(targetDays), totalPages));

  const base = Math.floor(totalPages / effectiveDays);
  const remainder = totalPages % effectiveDays;

  const ranges: Array<{ startPage: number; endPage: number; pageCount: number }> = [];
  let cursor = safeStart;
  for (let i = 0; i < effectiveDays; i++) {
    // First `remainder` days receive +1 page (30 days on 604 => 4 days × 21 + 26 days × 20)
    const count = base + (i < remainder ? 1 : 0);
    const rangeEnd = cursor + count - 1;
    ranges.push({ startPage: cursor, endPage: rangeEnd, pageCount: count });
    cursor = rangeEnd + 1;
  }
  return ranges;
}

export function createKhatmaPlan(params: {
  startDateKey: string;
  startPage?: number;
  endPage?: number;
  durationDays?: number;
  targetEndDateKey?: string;
  distributeAcrossPrayers?: boolean;
  label?: string;
}): KhatmaPlan {
  const startPage = Math.max(1, Math.min(TOTAL_PAGES, Math.round(params.startPage ?? 1)));
  const endPage = Math.max(
    startPage,
    Math.min(TOTAL_PAGES, Math.round(params.endPage ?? TOTAL_PAGES)),
  );

  let requestedDays = params.durationDays ?? 30;
  if (params.targetEndDateKey) {
    const inclusiveSpan = diffCalendarDays(params.startDateKey, params.targetEndDateKey) + 1;
    requestedDays = Math.max(1, inclusiveSpan);
  }

  const ranges = buildPageRanges(startPage, endPage, requestedDays);
  const now = Date.now();
  const days: KhatmaDay[] = ranges.map((r, idx) => ({
    dayNumber: idx + 1,
    dateKey: addCalendarDays(params.startDateKey, idx),
    startPage: r.startPage,
    endPage: r.endPage,
    pageCount: r.pageCount,
    completed: false,
  }));

  return {
    id: `kh-${now}`,
    label: params.label?.trim() || `ختمة ${toArabicDigits(days.length)} يومًا`,
    startDateKey: params.startDateKey,
    startPage,
    endPage,
    totalDays: days.length,
    status: 'active',
    distributeAcrossPrayers: params.distributeAcrossPrayers === true,
    createdAt: now,
    updatedAt: now,
    days,
    lastUndoSnapshot: null,
  };
}

export interface PrayerWirdSplit {
  readonly prayerNameAr: string;
  readonly startPage: number;
  readonly endPage: number;
  readonly pageCount: number;
}

const FIVE_PRAYERS_AR = ['الفجر', 'الظهر', 'العصر', 'المغرب', 'العشاء'] as const;

export function splitDayAcrossFivePrayers(
  day: Pick<KhatmaDay, 'startPage' | 'endPage'>,
): PrayerWirdSplit[] {
  const ranges = buildPageRanges(day.startPage, day.endPage, 5);
  return ranges.map((r, idx) => ({
    prayerNameAr: FIVE_PRAYERS_AR[idx] ?? 'صلاة',
    startPage: r.startPage,
    endPage: r.endPage,
    pageCount: r.pageCount,
  }));
}

export function toggleKhatmaDayCompleted(plan: KhatmaPlan, dayNumber: number): KhatmaPlan {
  const target = plan.days.find((d) => d.dayNumber === dayNumber);
  if (!target) return plan;
  const now = Date.now();
  const nextDays = plan.days.map((d) =>
    d.dayNumber === dayNumber
      ? {
          ...d,
          completed: !d.completed,
          ...(d.completed ? {} : { completedAt: now }),
        }
      : d,
  );
  const allDone = nextDays.every((d) => d.completed);
  return {
    ...plan,
    days: nextDays,
    status: allDone ? 'completed' : plan.status === 'completed' ? 'active' : plan.status,
    updatedAt: now,
    lastUndoSnapshot: { dayNumber, completed: target.completed },
  };
}

export function undoLastKhatmaToggle(plan: KhatmaPlan): KhatmaPlan {
  const snap = plan.lastUndoSnapshot;
  if (!snap) return plan;
  const nextDays = plan.days.map((d) =>
    d.dayNumber === snap.dayNumber ? { ...d, completed: snap.completed } : d,
  );
  return {
    ...plan,
    days: nextDays,
    status: nextDays.every((d) => d.completed) ? 'completed' : 'active',
    updatedAt: Date.now(),
    lastUndoSnapshot: null,
  };
}

/**
 * Redistributes all incomplete pages evenly across remaining days starting at todayDateKey.
 */
export function redistributeMissedPages(plan: KhatmaPlan, todayDateKey: string): KhatmaPlan {
  const remainingDays = plan.days.filter((d) => !d.completed);
  if (remainingDays.length === 0) return plan;
  const completedDays = plan.days.filter((d) => d.completed);

  // Collect ONLY pages belonging to incomplete days so out-of-order completed days are never duplicated
  const remainingPagesSet = new Set<number>();
  for (const d of remainingDays) {
    for (let p = d.startPage; p <= d.endPage; p++) {
      remainingPagesSet.add(p);
    }
  }
  const remainingPages = [...remainingPagesSet].sort((a, b) => a - b);
  const activeCount = Math.max(
    1,
    Math.min(
      remainingPages.length,
      remainingDays.filter((d) => d.dateKey >= todayDateKey).length || 1,
    ),
  );

  const base = Math.floor(remainingPages.length / activeCount);
  const remainder = remainingPages.length % activeCount;
  const redistributed: KhatmaDay[] = [];
  let offset = 0;

  for (let i = 0; i < activeCount; i++) {
    const count = base + (i < remainder ? 1 : 0);
    const slice = remainingPages.slice(offset, offset + count);
    offset += count;
    if (slice.length === 0) continue;
    redistributed.push({
      dayNumber: completedDays.length + redistributed.length + 1,
      dateKey: addCalendarDays(todayDateKey, redistributed.length),
      startPage: slice[0]!,
      endPage: slice[slice.length - 1]!,
      pageCount: slice.length,
      completed: false,
    });
  }

  const normalizedCompleted = completedDays.map((d, idx) => ({ ...d, dayNumber: idx + 1 }));
  return {
    ...plan,
    days: [...normalizedCompleted, ...redistributed],
    totalDays: normalizedCompleted.length + redistributed.length,
    updatedAt: Date.now(),
    status: 'active',
  };
}

export function getKhatmaSummary(plan: KhatmaPlan, todayDateKey: string) {
  const totalPages = plan.endPage - plan.startPage + 1;
  const completedPages = plan.days.reduce((sum, d) => sum + (d.completed ? d.pageCount : 0), 0);
  const percent =
    totalPages > 0 ? Math.min(100, Math.round((completedPages / totalPages) * 100)) : 0;
  const todayDay =
    plan.days.find((d) => d.dateKey === todayDateKey && !d.completed) ??
    plan.days.find((d) => !d.completed) ??
    null;
  const missedCount = plan.days.filter((d) => !d.completed && d.dateKey < todayDateKey).length;
  return { totalPages, completedPages, percent, todayDay, missedCount };
}

export function loadKhatmaPlan(): KhatmaPlan | null {
  try {
    const raw = localStorage.getItem(KHATMA_STORAGE_KEY);
    if (!raw) return null;
    const obj = JSON.parse(raw) as KhatmaPlan;
    if (!obj || typeof obj.id !== 'string' || !Array.isArray(obj.days)) return null;
    return obj;
  } catch {
    return null;
  }
}

export function saveKhatmaPlan(plan: KhatmaPlan | null): void {
  try {
    if (!plan) localStorage.removeItem(KHATMA_STORAGE_KEY);
    else localStorage.setItem(KHATMA_STORAGE_KEY, JSON.stringify(plan));
  } catch {
    // Ignore storage quota error
  }
}
