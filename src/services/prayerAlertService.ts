import {
  OBLIGATORY_PRAYER_KEYS,
  buildPrayerEventKey,
  calculatePrayerSchedule,
  getPrayerDisplayName,
} from '@/services/prayerService';
import type { LocationData, Madhab, PrayerKey, PrayerTimeItem } from '@/types/domain';

export const PRAYER_ALERT_GRACE_MS = 120_000; // 2-minute grace window blocks stale late alerts after hours of sleep
export const ALERT_DEDUP_STORAGE_KEY = 'qr_prayer_alerts_fired_v1';
const DEDUP_RETENTION_MS = 48 * 60 * 60 * 1000;
const MAX_DEDUP_ENTRIES = 60;

export interface PrayerCrossingEvent {
  readonly eventKey: string;
  readonly prayer: PrayerTimeItem;
  readonly displayName: string;
  readonly dateKey: string;
  readonly location: LocationData;
}

/**
 * Pure crossing check between lastTickMs and nowMs.
 * - Never fires BEFORE prayer.ts (nowMs >= prayer.ts)
 * - Fires even if a tick jumped past prayer.ts (e.g., 2s late tick)
 * - Blocks late alerts older than graceMs (e.g., resuming after hours)
 */
export function findCrossedPrayer(params: {
  lastTickMs: number;
  nowMs: number;
  location: LocationData;
  madhab: Madhab;
  graceMs?: number;
  firedKeys: ReadonlySet<string>;
}): PrayerCrossingEvent | null {
  const { lastTickMs, nowMs, location, madhab, firedKeys } = params;
  const graceMs = params.graceMs ?? PRAYER_ALERT_GRACE_MS;

  if (!Number.isFinite(nowMs) || !Number.isFinite(lastTickMs) || nowMs < lastTickMs) {
    return null;
  }
  if (location.src === 'fallback') return null;

  // Check both yesterday/today (in case midnight just crossed) via current instant
  const candidateDates = [new Date(nowMs)];
  if (nowMs - lastTickMs > 60_000) {
    candidateDates.push(new Date(lastTickMs));
  }

  const seenDateKeys = new Set<string>();
  for (const d of candidateDates) {
    const schedule = calculatePrayerSchedule(location, madhab, d, { persistCache: false });
    if (seenDateKeys.has(schedule.dateKey)) continue;
    seenDateKeys.add(schedule.dateKey);

    for (const p of schedule.prayers) {
      if (!OBLIGATORY_PRAYER_KEYS.includes(p.key as PrayerKey)) continue;
      if (nowMs < p.ts) continue; // Never fire before prayer time
      const ageMs = nowMs - p.ts;
      if (ageMs > graceMs) continue; // Block stale alerts after sleep/hours
      if (lastTickMs > p.ts) continue; // Already passed before lastTick

      const eventKey = buildPrayerEventKey(schedule.dateKey, p.key, location);
      if (firedKeys.has(eventKey)) continue;

      return {
        eventKey,
        prayer: p,
        displayName: getPrayerDisplayName(p, location.timezone, new Date(p.ts)),
        dateKey: schedule.dateKey,
        location,
      };
    }
  }
  return null;
}

export function readFiredPrayerEventKeys(nowMs = Date.now()): Map<string, number> {
  const map = new Map<string, number>();
  try {
    const raw = localStorage.getItem(ALERT_DEDUP_STORAGE_KEY);
    if (!raw) return map;
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return map;
    for (const [k, ts] of Object.entries(parsed)) {
      if (typeof ts === 'number' && Number.isFinite(ts) && nowMs - ts < DEDUP_RETENTION_MS) {
        map.set(k, ts);
      }
    }
  } catch {
    // Ignore storage errors
  }
  return map;
}

export function markPrayerEventFired(eventKey: string, nowMs = Date.now()): boolean {
  const map = readFiredPrayerEventKeys(nowMs);
  if (map.has(eventKey)) return false;
  map.set(eventKey, nowMs);
  const trimmed = Array.from(map.entries()).slice(-MAX_DEDUP_ENTRIES);
  const obj: Record<string, number> = {};
  for (const [k, v] of trimmed) obj[k] = v;
  try {
    localStorage.setItem(ALERT_DEDUP_STORAGE_KEY, JSON.stringify(obj));
  } catch {
    // Ignore quota errors
  }
  return true;
}

/**
 * Coordinates cross-tab deduplication using BroadcastChannel (when supported) + localStorage.
 */
class PrayerAlertCoordinator {
  private timerId: number | null = null;
  private takbeerAudio: HTMLAudioElement | null = null;
  private lastTickMs = Date.now();
  private sessionFired = new Set<string>();
  private channel: BroadcastChannel | null = null;
  private testPlaying = false;

  public ensureChannel(): BroadcastChannel | null {
    if (typeof BroadcastChannel === 'undefined') return null;
    if (!this.channel) {
      try {
        this.channel = new BroadcastChannel('qurankareem-prayer-alerts');
        this.channel.onmessage = (evt) => {
          const data = evt.data as { eventKey?: unknown } | null;
          if (data && typeof data.eventKey === 'string') {
            this.sessionFired.add(data.eventKey);
          }
        };
      } catch {
        return null;
      }
    }
    return this.channel;
  }

  public recordExternalPushEvent(eventKey: string): void {
    this.sessionFired.add(eventKey);
    markPrayerEventFired(eventKey);
  }

  public claimEvent(eventKey: string, nowMs = Date.now()): boolean {
    if (this.sessionFired.has(eventKey)) return false;
    const stored = readFiredPrayerEventKeys(nowMs);
    if (stored.has(eventKey)) {
      this.sessionFired.add(eventKey);
      return false;
    }
    this.sessionFired.add(eventKey);
    const marked = markPrayerEventFired(eventKey, nowMs);
    if (marked) {
      this.ensureChannel()?.postMessage({ eventKey });
    }
    return marked;
  }

  public async playTakbeerSound(options?: {
    onBeforePlay?: () => void;
  }): Promise<'played' | 'blocked' | 'error'> {
    if (typeof Audio === 'undefined') return 'error';
    options?.onBeforePlay?.();
    try {
      if (!this.takbeerAudio) {
        this.takbeerAudio = new Audio('/audio/takbeer.mp3');
      }
      this.takbeerAudio.currentTime = 0;
      this.testPlaying = true;
      await this.takbeerAudio.play();
      return 'played';
    } catch (err) {
      this.testPlaying = false;
      if (err instanceof DOMException && err.name === 'NotAllowedError') {
        return 'blocked';
      }
      return 'error';
    }
  }

  public stopTakbeer(): void {
    if (this.takbeerAudio && this.testPlaying) {
      this.takbeerAudio.pause();
      this.takbeerAudio.currentTime = 0;
      this.testPlaying = false;
    }
  }

  public start(
    getState: () => { enabled: boolean; location: LocationData | null; madhab: Madhab },
    onAlert: (evt: PrayerCrossingEvent) => void,
  ): () => void {
    this.stop();
    this.ensureChannel();
    this.lastTickMs = Date.now();

    const tick = () => {
      const nowMs = Date.now();
      const prev = this.lastTickMs;
      this.lastTickMs = nowMs;

      const { enabled, location, madhab } = getState();
      if (!enabled || !location) return;

      const stored = readFiredPrayerEventKeys(nowMs);
      const firedSet = new Set<string>([...this.sessionFired, ...stored.keys()]);

      const crossed = findCrossedPrayer({
        lastTickMs: prev,
        nowMs,
        location,
        madhab,
        firedKeys: firedSet,
      });

      if (crossed && this.claimEvent(crossed.eventKey, nowMs)) {
        onAlert(crossed);
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        tick();
      }
    };

    this.timerId = window.setInterval(tick, 1000);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      this.stop();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }

  public stop(): void {
    if (this.timerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  public clearAllData(): void {
    this.stopTakbeer();
    this.sessionFired.clear();
    try {
      localStorage.removeItem(ALERT_DEDUP_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }
}

export const prayerAlertCoordinator = new PrayerAlertCoordinator();
