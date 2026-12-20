import { parseStreamHealth } from '@/core/validation/localParsers';
import { isSafeHttpsUrl } from '@/utils/urlSafety';
import type { RadioStation, StreamHealth } from '@/types/domain';

const HEALTH_KEY = 'qr_stream_health_v1';
const COOLDOWN_MS = 5 * 60 * 1000;
const RETRY_DELAYS_MS = [2000, 5000, 10000, 20000, 30000] as const;
const MAX_STORED_URLS = 120;

export class FailoverEngine {
  private healthMap = new Map<string, StreamHealth>();

  constructor(initialHealth?: Record<string, StreamHealth>) {
    if (initialHealth) {
      for (const [url, entry] of Object.entries(initialHealth)) {
        if (isSafeHttpsUrl(url)) {
          this.healthMap.set(url, { ...entry });
        }
      }
    } else {
      this.loadFromStorage();
    }
  }

  private loadFromStorage(): void {
    try {
      const raw = localStorage.getItem(HEALTH_KEY);
      if (!raw) return;
      const parsed: unknown = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return;
      for (const [url, val] of Object.entries(parsed)) {
        if (!isSafeHttpsUrl(url)) continue;
        const parsedHealth = parseStreamHealth(val);
        if (parsedHealth) {
          this.healthMap.set(url, parsedHealth);
        }
      }
    } catch {
      // Ignore corrupt storage
    }
  }

  private saveToStorage(): void {
    try {
      const entries = Array.from(this.healthMap.entries()).slice(-MAX_STORED_URLS);
      const out: Record<string, StreamHealth> = {};
      for (const [k, v] of entries) {
        out[k] = v;
      }
      localStorage.setItem(HEALTH_KEY, JSON.stringify(out));
    } catch {
      // Ignore storage quota errors
    }
  }

  private ensureEntry(url: string): StreamHealth {
    let entry = this.healthMap.get(url);
    if (!entry) {
      entry = {
        ok: 0,
        fail: 0,
        consecFail: 0,
        avgMs: null,
        lastOk: 0,
        lastFail: 0,
        cooldownUntil: 0,
      };
      this.healthMap.set(url, entry);
    }
    return entry;
  }

  /**
   * Weighted health score (0..100+):
   * - Success rate: up to 35 pts
   * - Recent outcome: 25 pts (lastOk > lastFail), 20 pts (never failed), 8 pts (recent fail)
   * - Startup latency: 15 pts (<800ms), 10 pts (<2000ms or unknown), 5 pts (>=2000ms)
   * - Stability: max(0, 15 - consecFail * 5)
   * - Compatibility / source priority: 10 - basePriority * 2
   * - Cooldown circuit breaker: 5 - consecFail when cooling down
   */
  public scoreStream(url: string, basePriority = 0, now = Date.now()): number {
    if (!isSafeHttpsUrl(url)) return -1;
    const e = this.healthMap.get(url);
    if (!e) return 75 - basePriority * 5;
    if (e.cooldownUntil > now) return 5 - e.consecFail;

    const total = e.ok + e.fail;
    const rate = total > 0 ? (e.ok / total) * 35 : 25;
    const recent = e.lastOk > e.lastFail ? 25 : e.lastFail ? 8 : 20;
    const speed = e.avgMs === null ? 10 : e.avgMs < 800 ? 15 : e.avgMs < 2000 ? 10 : 5;
    const stability = Math.max(0, 15 - e.consecFail * 5);
    const compat = 10;

    return Math.round(rate + recent + speed + stability + compat - basePriority * 2);
  }

  public getCandidateUrls(
    station: Pick<RadioStation, 'url' | 'bk' | 'bk2' | 'fallbacks'>,
  ): string[] {
    const raw: Array<string | undefined> = [
      station.url,
      station.bk,
      station.bk2,
      ...(station.fallbacks ?? []),
    ];
    const seen = new Set<string>();
    const clean: string[] = [];
    for (const candidate of raw) {
      if (isSafeHttpsUrl(candidate) && !seen.has(candidate)) {
        seen.add(candidate);
        clean.push(candidate);
      }
    }
    return clean;
  }

  public rankCandidates(
    station: Pick<RadioStation, 'url' | 'bk' | 'bk2' | 'fallbacks'>,
    now = Date.now(),
  ): string[] {
    const urls = this.getCandidateUrls(station);
    return urls
      .map((url, idx) => ({ url, score: this.scoreStream(url, idx, now) }))
      .sort((a, b) => b.score - a.score)
      .map((item) => item.url);
  }

  public recordSuccess(url: string, startupMs?: number, now = Date.now()): void {
    if (!isSafeHttpsUrl(url)) return;
    const e = this.ensureEntry(url);
    e.ok += 1;
    e.consecFail = 0;
    e.lastOk = now;
    e.cooldownUntil = 0;
    if (typeof startupMs === 'number' && Number.isFinite(startupMs) && startupMs >= 0) {
      e.avgMs =
        e.avgMs === null ? Math.round(startupMs) : Math.round(e.avgMs * 0.7 + startupMs * 0.3);
    }
    this.saveToStorage();
  }

  public recordFailure(url: string, now = Date.now()): void {
    if (!isSafeHttpsUrl(url)) return;
    const e = this.ensureEntry(url);
    e.fail += 1;
    e.consecFail += 1;
    e.lastFail = now;
    if (e.consecFail >= 2) {
      e.cooldownUntil = now + COOLDOWN_MS;
    }
    this.saveToStorage();
  }

  public getRetryDelay(attempt: number): number {
    const idx = Math.min(Math.max(0, attempt - 1), RETRY_DELAYS_MS.length - 1);
    const base = RETRY_DELAYS_MS[idx] ?? 30000;
    const jitter = Math.round(base * (0.85 + Math.random() * 0.3));
    return jitter;
  }

  public getHealthSnapshot(): Record<string, StreamHealth> {
    const out: Record<string, StreamHealth> = {};
    for (const [k, v] of this.healthMap.entries()) {
      out[k] = { ...v };
    }
    return out;
  }

  public clear(): void {
    this.healthMap.clear();
    try {
      localStorage.removeItem(HEALTH_KEY);
    } catch {
      // Ignore
    }
  }
}

export const failoverEngine = new FailoverEngine();
