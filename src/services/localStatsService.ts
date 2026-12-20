export const LOCAL_STATS_KEY = 'qr_local_stats_v1';
export const LOCAL_STATS_ENABLED_KEY = 'qr_local_stats_enabled_v1';
export const LOCAL_STATS_LEASE_KEY = 'qr_stats_lease_v1';
const LEASE_TTL_MS = 6_000;

export interface DailyLocalStat {
  readonly listeningSeconds: number;
  readonly pagesRead: readonly number[];
  readonly khatmasCompleted: number;
}

export interface LocalStatsStore {
  readonly version: 1;
  readonly days: Record<string, DailyLocalStat>;
  readonly updatedAt: number;
}

export function getLocalDateKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isLocalStatsEnabled(): boolean {
  try {
    return localStorage.getItem(LOCAL_STATS_ENABLED_KEY) !== '0';
  } catch {
    return true;
  }
}

export function setLocalStatsEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(LOCAL_STATS_ENABLED_KEY, enabled ? '1' : '0');
  } catch {
    // Ignore storage error
  }
}

function emptyStore(): LocalStatsStore {
  return { version: 1, days: {}, updatedAt: Date.now() };
}

export function loadLocalStats(): LocalStatsStore {
  try {
    const raw = localStorage.getItem(LOCAL_STATS_KEY);
    if (!raw) return emptyStore();
    const parsed = JSON.parse(raw) as LocalStatsStore;
    if (!parsed || typeof parsed.days !== 'object' || parsed.days === null) {
      return emptyStore();
    }
    return parsed;
  } catch {
    return emptyStore();
  }
}

function saveLocalStats(store: LocalStatsStore): void {
  try {
    localStorage.setItem(LOCAL_STATS_KEY, JSON.stringify(store));
  } catch {
    // Ignore quota error
  }
}

/**
 * Acquires a short-lived localStorage lease so multiple open tabs NEVER double-count
 * the same playback session.
 */
export function tryAcquireStatsLease(tabId: string, nowMs = Date.now()): boolean {
  try {
    const raw = localStorage.getItem(LOCAL_STATS_LEASE_KEY);
    if (raw) {
      const lease = JSON.parse(raw) as { tabId?: string; expiresAt?: number };
      if (lease.tabId && lease.tabId !== tabId && (lease.expiresAt ?? 0) > nowMs) {
        return false;
      }
    }
    localStorage.setItem(
      LOCAL_STATS_LEASE_KEY,
      JSON.stringify({ tabId, expiresAt: nowMs + LEASE_TTL_MS }),
    );
    return true;
  } catch {
    return true;
  }
}

export function recordListeningTick(params: {
  tabId: string;
  playbackState: string;
  elapsedSeconds: number;
  dateKey?: string;
  nowMs?: number;
}): boolean {
  if (!isLocalStatsEnabled()) return false;
  // NEVER count pause, buffering, connecting, loading, idle, error, or stopped states
  if (params.playbackState !== 'playing') return false;
  if (!Number.isFinite(params.elapsedSeconds) || params.elapsedSeconds <= 0) return false;
  if (params.elapsedSeconds > 15) return false; // guard against background timer jumps
  if (!tryAcquireStatsLease(params.tabId, params.nowMs ?? Date.now())) return false;

  const dateKey = params.dateKey ?? getLocalDateKey();
  const store = loadLocalStats();
  const prev = store.days[dateKey] ?? {
    listeningSeconds: 0,
    pagesRead: [],
    khatmasCompleted: 0,
  };
  const next: LocalStatsStore = {
    version: 1,
    days: {
      ...store.days,
      [dateKey]: {
        ...prev,
        listeningSeconds: prev.listeningSeconds + Math.round(params.elapsedSeconds),
      },
    },
    updatedAt: params.nowMs ?? Date.now(),
  };
  saveLocalStats(next);
  return true;
}

export function recordMushafPageRead(pageNumber: number, dateKey = getLocalDateKey()): void {
  if (!isLocalStatsEnabled()) return;
  if (!Number.isInteger(pageNumber) || pageNumber < 1 || pageNumber > 604) return;
  const store = loadLocalStats();
  const prev = store.days[dateKey] ?? {
    listeningSeconds: 0,
    pagesRead: [],
    khatmasCompleted: 0,
  };
  if (prev.pagesRead.includes(pageNumber)) return;
  saveLocalStats({
    version: 1,
    days: {
      ...store.days,
      [dateKey]: {
        ...prev,
        pagesRead: [...prev.pagesRead, pageNumber].sort((a, b) => a - b),
      },
    },
    updatedAt: Date.now(),
  });
}

export function recordKhatmaCompleted(dateKey = getLocalDateKey()): void {
  if (!isLocalStatsEnabled()) return;
  const store = loadLocalStats();
  const prev = store.days[dateKey] ?? {
    listeningSeconds: 0,
    pagesRead: [],
    khatmasCompleted: 0,
  };
  saveLocalStats({
    version: 1,
    days: {
      ...store.days,
      [dateKey]: {
        ...prev,
        khatmasCompleted: prev.khatmasCompleted + 1,
      },
    },
    updatedAt: Date.now(),
  });
}

export function summarizeLocalStats(store: LocalStatsStore, now = new Date()) {
  const todayKey = getLocalDateKey(now);
  const weekCutoff = new Date(now);
  weekCutoff.setDate(weekCutoff.getDate() - 6);
  const weekKey = getLocalDateKey(weekCutoff);
  const monthCutoff = new Date(now);
  monthCutoff.setDate(monthCutoff.getDate() - 29);
  const monthKey = getLocalDateKey(monthCutoff);

  let todayListeningSec = 0;
  let weekListeningSec = 0;
  let monthListeningSec = 0;
  let weekPages = 0;
  let monthPages = 0;
  let totalKhatmas = 0;

  for (const [key, day] of Object.entries(store.days)) {
    totalKhatmas += day.khatmasCompleted ?? 0;
    if (key === todayKey) todayListeningSec += day.listeningSeconds ?? 0;
    if (key >= weekKey && key <= todayKey) {
      weekListeningSec += day.listeningSeconds ?? 0;
      weekPages += day.pagesRead?.length ?? 0;
    }
    if (key >= monthKey && key <= todayKey) {
      monthListeningSec += day.listeningSeconds ?? 0;
      monthPages += day.pagesRead?.length ?? 0;
    }
  }

  return {
    todayListeningSec,
    weekListeningSec,
    monthListeningSec,
    weekPages,
    monthPages,
    totalKhatmas,
  };
}

export function clearLocalStats(): void {
  try {
    localStorage.removeItem(LOCAL_STATS_KEY);
    localStorage.removeItem(LOCAL_STATS_LEASE_KEY);
  } catch {
    // Ignore
  }
}

export function exportLocalStatsJson(): string {
  return JSON.stringify(loadLocalStats(), null, 2);
}
