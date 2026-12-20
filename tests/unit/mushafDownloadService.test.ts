import { beforeEach, describe, expect, it } from 'vitest';
import {
  MUSHAF_DOWNLOAD_QUEUE_KEY,
  createQueueState,
  loadDownloadQueueState,
  runMushafDownloadQueue,
} from '@/services/mushafDownloadService';
import type { MushafPageData } from '@/types/domain';

function fakePage(pageNumber: number, verifiedOffline = true): MushafPageData {
  return {
    pageNumber,
    verses: [
      {
        id: pageNumber,
        verse_number: 1,
        verse_key: `${Math.min(114, pageNumber)}:1`,
        text_uthmani: 'آية',
        page_number: pageNumber,
        juz_number: 1,
      },
    ],
    savedAt: Date.now(),
    source: 'test',
    verifiedOffline,
  };
}

describe('mushafDownloadService', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('deduplicates shared/already-saved pages without duplicate downloads', async () => {
    const state = createQueueState([50, 51, 51, 52], new Set([50, 52]));
    expect(state.requestedPages).toEqual([50, 51, 52]);
    expect(state.completedPages).toEqual([50, 52]);

    const fetched: number[] = [];
    const ctrl = new AbortController();
    const res = await runMushafDownloadQueue({
      pages: [50, 51, 51, 52],
      signal: ctrl.signal,
      listOffline: async () => [50, 52],
      fetchPage: async (p) => {
        fetched.push(p);
        return fakePage(p);
      },
      onProgress: () => undefined,
    });
    expect(fetched).toEqual([51]);
    expect(res.status).toBe('completed');
    expect(res.completedPages).toEqual([50, 51, 52]);
  });

  it('respects Retry-After header once and recovers', async () => {
    let calls = 0;
    const sleeps: number[] = [];
    const res = await runMushafDownloadQueue({
      pages: [10],
      signal: new AbortController().signal,
      listOffline: async () => [],
      sleepMs: async (ms) => {
        sleeps.push(ms);
      },
      fetchPage: async (p) => {
        calls += 1;
        if (calls === 1) {
          const err = new Error('HTTP 429') as Error & { retryAfterSec?: number };
          err.retryAfterSec = 2;
          throw err;
        }
        return fakePage(p);
      },
      onProgress: () => undefined,
    });
    expect(sleeps).toEqual([2000]);
    expect(calls).toBe(2);
    expect(res.status).toBe('completed');
  });

  it('pauses and reports quotaFailure when write verification returns false', async () => {
    const res = await runMushafDownloadQueue({
      pages: [1, 2, 3],
      signal: new AbortController().signal,
      listOffline: async () => [],
      fetchPage: async (p) => fakePage(p, false),
      onProgress: () => undefined,
    });
    expect(res.status).toBe('paused');
    expect(res.quotaFailure).toBe(true);
    expect(res.failedPages.length).toBeGreaterThan(0);
  });

  it('restores previously running queue as paused on reload (no background promise)', () => {
    localStorage.setItem(
      MUSHAF_DOWNLOAD_QUEUE_KEY,
      JSON.stringify({
        status: 'running',
        requestedPages: [1, 2, 3],
        completedPages: [1],
        failedPages: [],
        updatedAt: Date.now(),
      }),
    );
    const loaded = loadDownloadQueueState();
    expect(loaded?.status).toBe('paused');
    expect(loaded?.completedPages).toEqual([1]);
  });
});
