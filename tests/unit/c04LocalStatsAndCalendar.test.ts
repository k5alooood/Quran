import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearLocalStats,
  exportLocalStatsJson,
  loadLocalStats,
  recordKhatmaCompleted,
  recordListeningTick,
  recordMushafPageRead,
  setLocalStatsEnabled,
  summarizeLocalStats,
} from '@/services/localStatsService';

describe('C04 — localStatsService', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('never counts pause, buffering, connecting, idle, or stopped playback', () => {
    for (const state of ['idle', 'paused', 'buffering', 'connecting', 'loading', 'error']) {
      const ok = recordListeningTick({
        tabId: 'tab-a',
        playbackState: state,
        elapsedSeconds: 5,
        dateKey: '2026-12-20',
        nowMs: 1_000,
      });
      expect(ok).toBe(false);
    }
    expect(loadLocalStats().days).toEqual({});
  });

  it('prevents cross-tab double counting via lease while accepting same-tab ticks', () => {
    expect(
      recordListeningTick({
        tabId: 'tab-a',
        playbackState: 'playing',
        elapsedSeconds: 5,
        dateKey: '2026-12-20',
        nowMs: 10_000,
      }),
    ).toBe(true);
    // Second tab trying to record within the 6s lease window is ignored
    expect(
      recordListeningTick({
        tabId: 'tab-b',
        playbackState: 'playing',
        elapsedSeconds: 5,
        dateKey: '2026-12-20',
        nowMs: 12_000,
      }),
    ).toBe(false);
    // After lease expires, tab-b can take over
    expect(
      recordListeningTick({
        tabId: 'tab-b',
        playbackState: 'playing',
        elapsedSeconds: 5,
        dateKey: '2026-12-20',
        nowMs: 17_000,
      }),
    ).toBe(true);
    expect(loadLocalStats().days['2026-12-20']?.listeningSeconds).toBe(10);
  });

  it('rejects elapsed jump >15s, respects opt-out, deduplicates pages, and exports/clears', () => {
    expect(
      recordListeningTick({
        tabId: 'tab-a',
        playbackState: 'playing',
        elapsedSeconds: 600,
        dateKey: '2026-12-20',
        nowMs: 10_000,
      }),
    ).toBe(false);

    recordMushafPageRead(42, '2026-12-20');
    recordMushafPageRead(42, '2026-12-20');
    recordKhatmaCompleted('2026-12-20');

    setLocalStatsEnabled(false);
    recordMushafPageRead(43, '2026-12-20');
    expect(loadLocalStats().days['2026-12-20']?.pagesRead).toEqual([42]);

    const summary = summarizeLocalStats(loadLocalStats(), new Date('2026-12-20T12:00:00'));
    expect(summary.weekPages).toBe(1);
    expect(summary.totalKhatmas).toBe(1);
    expect(JSON.parse(exportLocalStatsJson()).days['2026-12-20'].pagesRead).toEqual([42]);

    clearLocalStats();
    expect(loadLocalStats().days).toEqual({});
  });
});
