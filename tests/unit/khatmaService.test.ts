import { beforeEach, describe, expect, it } from 'vitest';
import {
  addCalendarDays,
  createKhatmaPlan,
  getKhatmaSummary,
  redistributeMissedPages,
  splitDayAcrossFivePrayers,
  toggleKhatmaDayCompleted,
  undoLastKhatmaToggle,
} from '@/services/khatmaService';

beforeEach(() => {
  localStorage.clear();
});

describe('C01 — Khatma plan cumulative boundaries, DST safety & redistribution', () => {
  it('distributes 604 pages over 30 days as exactly 4 days × 21 and 26 days × 20 with zero gaps/duplicates', () => {
    const plan = createKhatmaPlan({ startDateKey: '2026-12-20', durationDays: 30 });
    expect(plan.days).toHaveLength(30);
    const count21 = plan.days.filter((d) => d.pageCount === 21).length;
    const count20 = plan.days.filter((d) => d.pageCount === 20).length;
    expect(count21).toBe(4);
    expect(count20).toBe(26);
    expect(plan.days[0]?.startPage).toBe(1);
    expect(plan.days[29]?.endPage).toBe(604);

    // Verify contiguous non-overlapping coverage
    let expectedNext = 1;
    for (const day of plan.days) {
      expect(day.startPage).toBe(expectedNext);
      expectedNext = day.endPage + 1;
    }
    expect(expectedNext).toBe(605);
  });

  it('crosses month, year, and leap/DST boundaries cleanly using calendar date keys', () => {
    expect(addCalendarDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(addCalendarDays('2028-02-28', 1)).toBe('2028-02-29'); // leap year
    const plan = createKhatmaPlan({
      startDateKey: '2026-12-28',
      targetEndDateKey: '2027-01-03',
    });
    expect(plan.days).toHaveLength(7);
    expect(plan.days[6]?.dateKey).toBe('2027-01-03');
  });

  it('clamps duration when plan is longer than remaining pages', () => {
    const plan = createKhatmaPlan({ startDateKey: '2026-12-20', startPage: 600, durationDays: 30 });
    expect(plan.days).toHaveLength(5); // pages 600..604 only
    expect(plan.days.every((d) => d.pageCount === 1)).toBe(true);
  });

  it('supports manual completion, undo, five-prayer split, and missed-page redistribution', () => {
    const plan = createKhatmaPlan({ startDateKey: '2026-12-10', durationDays: 15 });
    const split = splitDayAcrossFivePrayers(plan.days[0]!);
    expect(split).toHaveLength(5);
    expect(split[0]?.startPage).toBe(plan.days[0]?.startPage);
    expect(split[4]?.endPage).toBe(plan.days[0]?.endPage);

    const toggled = toggleKhatmaDayCompleted(plan, 1);
    expect(toggled.days[0]?.completed).toBe(true);
    const undone = undoLastKhatmaToggle(toggled);
    expect(undone.days[0]?.completed).toBe(false);

    const summary = getKhatmaSummary(toggled, '2026-12-15');
    expect(summary.missedCount).toBe(4); // days 2,3,4,5 before Dec 15

    const redone = redistributeMissedPages(toggled, '2026-12-15');
    const unfinishedPages = redone.days
      .filter((d) => !d.completed)
      .reduce((sum, d) => sum + d.pageCount, 0);
    expect(unfinishedPages).toBe(604 - plan.days[0]!.pageCount);

    // Out-of-order completion must NEVER duplicate an already-completed day's pages
    const outOfOrder = toggleKhatmaDayCompleted(toggled, 3);
    const completedTotal = outOfOrder.days
      .filter((d) => d.completed)
      .reduce((sum, d) => sum + d.pageCount, 0);
    const redistributedOoo = redistributeMissedPages(outOfOrder, '2026-12-15');
    const oooRemainingTotal = redistributedOoo.days
      .filter((d) => !d.completed)
      .reduce((sum, d) => sum + d.pageCount, 0);
    expect(completedTotal + oooRemainingTotal).toBe(604);
  });
});
