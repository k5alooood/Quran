import {
  fetchMushafPage,
  listOfflineMushafPages,
  removeOfflineMushafPages,
} from '@/services/mushafService';

export const MUSHAF_DOWNLOAD_QUEUE_KEY = 'qr_mushaf_dl_queue_v1';
export const ESTIMATED_BYTES_PER_PAGE = 9_500; // ~9.5 KiB JSON per Uthmani page
const MAX_CONCURRENCY = 2;

export interface MushafDownloadQueueState {
  readonly status: 'idle' | 'running' | 'paused' | 'cancelled' | 'completed';
  readonly requestedPages: readonly number[];
  readonly completedPages: readonly number[];
  readonly failedPages: readonly number[];
  readonly quotaFailure?: boolean;
  readonly updatedAt: number;
}

export function createQueueState(
  targetPages: readonly number[],
  alreadySaved: ReadonlySet<number>,
): MushafDownloadQueueState {
  const unique = [
    ...new Set(targetPages.filter((p) => Number.isInteger(p) && p >= 1 && p <= 604)),
  ].sort((a, b) => a - b);
  const completedPages = unique.filter((p) => alreadySaved.has(p));
  return {
    status: completedPages.length === unique.length ? 'completed' : 'idle',
    requestedPages: unique,
    completedPages,
    failedPages: [],
    updatedAt: Date.now(),
  };
}

export function loadDownloadQueueState(): MushafDownloadQueueState | null {
  try {
    const raw = localStorage.getItem(MUSHAF_DOWNLOAD_QUEUE_KEY);
    if (!raw) return null;
    const obj = JSON.parse(raw) as MushafDownloadQueueState;
    if (!obj || !Array.isArray(obj.requestedPages) || !Array.isArray(obj.completedPages)) {
      return null;
    }
    return {
      ...obj,
      // After reload/close, a previously 'running' queue becomes 'paused' (never claims background progress)
      status: obj.status === 'running' ? 'paused' : obj.status,
    };
  } catch {
    return null;
  }
}

export function saveDownloadQueueState(state: MushafDownloadQueueState | null): void {
  try {
    if (!state) localStorage.removeItem(MUSHAF_DOWNLOAD_QUEUE_KEY);
    else localStorage.setItem(MUSHAF_DOWNLOAD_QUEUE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota error
  }
}

export async function runMushafDownloadQueue(params: {
  pages: readonly number[];
  signal: AbortSignal;
  onProgress: (state: MushafDownloadQueueState) => void;
  fetchPage?: typeof fetchMushafPage;
  listOffline?: () => Promise<number[]>;
  sleepMs?: (ms: number) => Promise<void>;
}): Promise<MushafDownloadQueueState> {
  const fetcher = params.fetchPage ?? fetchMushafPage;
  const lister = params.listOffline ?? listOfflineMushafPages;
  const sleep = params.sleepMs ?? ((ms: number) => new Promise((r) => setTimeout(r, ms)));

  const existingOffline = new Set(await lister());
  const uniquePages = [
    ...new Set(params.pages.filter((p) => Number.isInteger(p) && p >= 1 && p <= 604)),
  ].sort((a, b) => a - b);
  const completed = new Set<number>(uniquePages.filter((p) => existingOffline.has(p)));
  const failed = new Set<number>();
  let quotaFailure = false;
  const pending = uniquePages.filter((p) => !completed.has(p));

  const emit = (status: MushafDownloadQueueState['status']) => {
    const snapshot: MushafDownloadQueueState = {
      status,
      requestedPages: uniquePages,
      completedPages: [...completed].sort((a, b) => a - b),
      failedPages: [...failed].sort((a, b) => a - b),
      ...(quotaFailure ? { quotaFailure: true } : {}),
      updatedAt: Date.now(),
    };
    saveDownloadQueueState(snapshot);
    params.onProgress(snapshot);
    return snapshot;
  };

  if (pending.length === 0) return emit('completed');
  emit('running');

  const workers = Array.from({ length: MAX_CONCURRENCY }, async () => {
    while (pending.length > 0 && !params.signal.aborted && !quotaFailure) {
      const pageNum = pending.shift();
      if (pageNum === undefined) break;
      try {
        const res = await fetcher(pageNum);
        if (res.verifiedOffline === false) {
          failed.add(pageNum);
          quotaFailure = true;
        } else {
          completed.add(pageNum);
          failed.delete(pageNum);
        }
      } catch (err) {
        const retryAfterSec = (err as { retryAfterSec?: number })?.retryAfterSec;
        if (typeof retryAfterSec === 'number' && retryAfterSec > 0 && !params.signal.aborted) {
          await sleep(Math.min(retryAfterSec, 10) * 1000);
          try {
            const retryRes = await fetcher(pageNum);
            if (retryRes.verifiedOffline !== false) {
              completed.add(pageNum);
              failed.delete(pageNum);
            } else {
              failed.add(pageNum);
              quotaFailure = true;
            }
          } catch {
            failed.add(pageNum);
          }
        } else {
          failed.add(pageNum);
        }
      }
      if (!params.signal.aborted) {
        emit('running');
      }
    }
  });

  await Promise.all(workers);

  if (params.signal.aborted) {
    return emit('paused');
  }
  return emit(failed.size > 0 || quotaFailure ? 'paused' : 'completed');
}

export async function deleteOfflinePagesBatch(pages: readonly number[]): Promise<void> {
  await removeOfflineMushafPages(pages);
}

export function estimateDownloadBytes(pageCount: number): number {
  return Math.max(0, Math.round(pageCount)) * ESTIMATED_BYTES_PER_PAGE;
}

export async function getStorageQuotaInfo(): Promise<{
  usageBytes: number;
  quotaBytes: number;
} | null> {
  if (typeof navigator === 'undefined' || !navigator.storage?.estimate) return null;
  try {
    const est = await navigator.storage.estimate();
    if (typeof est.usage === 'number' && typeof est.quota === 'number') {
      return { usageBytes: est.usage, quotaBytes: est.quota };
    }
    return null;
  } catch {
    return null;
  }
}
