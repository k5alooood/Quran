import { runtimeEnv } from '@/lib/env';

export const TELEMETRY_CONSENT_KEY = 'qr_telemetry_consent_v1';
const TELEMETRY_LEASE_KEY = 'qr_telemetry_leader_v1';
const HEARTBEAT_MS = 30_000;
const LEASE_TTL_MS = 38_000;

export function isDntOrGpcEnabled(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  return navigator.doNotTrack === '1' || nav.globalPrivacyControl === true;
}

export function getTelemetryConsent(): boolean {
  if (isDntOrGpcEnabled()) return false;
  try {
    return localStorage.getItem(TELEMETRY_CONSENT_KEY) === '1';
  } catch {
    return false;
  }
}

export function setTelemetryConsent(granted: boolean): void {
  try {
    if (granted) localStorage.setItem(TELEMETRY_CONSENT_KEY, '1');
    else localStorage.removeItem(TELEMETRY_CONSENT_KEY);
  } catch {
    // Ignore storage failure
  }
}

/** Random ephemeral in-memory session ID (NEVER stored in cookies or localStorage). */
function createEphemeralSessionId(): string {
  const bytes = new Uint8Array(12);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function tryAcquireLeaderLease(tabId: string, nowMs = Date.now()): boolean {
  try {
    const raw = localStorage.getItem(TELEMETRY_LEASE_KEY);
    if (raw) {
      const lease = JSON.parse(raw) as { tabId?: string; expiresAt?: number };
      if (lease.tabId && lease.tabId !== tabId && (lease.expiresAt ?? 0) > nowMs) {
        return false;
      }
    }
    localStorage.setItem(
      TELEMETRY_LEASE_KEY,
      JSON.stringify({ tabId, expiresAt: nowMs + LEASE_TTL_MS }),
    );
    return true;
  } catch {
    return true;
  }
}

export function sendTelemetryPayload(
  path: '/api/presence' | '/api/events/install' | '/api/events/play',
  payload: Record<string, unknown>,
  options?: {
    enabled?: boolean;
    baseUrl?: string;
    useBeacon?: boolean;
    fetchImpl?: typeof fetch;
    beaconImpl?: (url: string, data: BodyInit) => boolean;
  },
): boolean {
  const enabled = options?.enabled ?? runtimeEnv.telemetryEnabled;
  if (!enabled || !getTelemetryConsent() || isDntOrGpcEnabled()) return false;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;

  const baseUrl = options?.baseUrl ?? runtimeEnv.apiBaseUrl;
  const url = `${baseUrl}${path}`;
  const serialized = JSON.stringify(payload);

  if (options?.useBeacon) {
    const beaconFn =
      options.beaconImpl ??
      (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function'
        ? (u: string, d: BodyInit) => navigator.sendBeacon(u, d)
        : null);
    if (beaconFn) {
      try {
        const blob = new Blob([serialized], { type: 'application/json' });
        if (beaconFn(url, blob)) return true;
      } catch {
        // Fall through to keepalive fetch
      }
    }
  }

  const fetchFn = options?.fetchImpl ?? fetch;
  void fetchFn(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: serialized,
    credentials: 'omit',
    keepalive: true,
  }).catch(() => {
    // Best-effort only — never queue backlog or interrupt user playback
  });
  return true;
}

class TelemetryCoordinator {
  private sessionId = createEphemeralSessionId();
  private timerId: number | null = null;
  private installSent = false;
  private lastPlayedKey: string | null = null;
  private running = false;

  start(
    getMode: () => 'idle' | 'radio' | 'recitation',
    options?: { enabled?: boolean; intervalMs?: number },
  ): () => void {
    const enabled = options?.enabled ?? runtimeEnv.telemetryEnabled;
    if (!enabled || this.running) return () => undefined;
    this.running = true;

    const sendHeartbeat = () => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      if (!getTelemetryConsent() || isDntOrGpcEnabled()) return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      if (!tryAcquireLeaderLease(this.sessionId)) return;

      sendTelemetryPayload(
        '/api/presence',
        {
          sessionId: this.sessionId,
          timestampUtc: new Date().toISOString(),
          mode: getMode(),
        },
        { enabled },
      );
    };

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') return;
      sendHeartbeat();
    };
    const onPageHide = () => {
      if (this.timerId !== null) {
        window.clearInterval(this.timerId);
        this.timerId = null;
      }
    };
    const onAppInstalled = () => {
      if (this.installSent || !getTelemetryConsent()) return;
      this.installSent = true;
      sendTelemetryPayload(
        '/api/events/install',
        {
          eventId: `inst-${createEphemeralSessionId()}`,
          timestampUtc: new Date().toISOString(),
          platform: 'pwa',
        },
        { enabled, useBeacon: true },
      );
    };

    this.timerId = window.setInterval(sendHeartbeat, options?.intervalMs ?? HEARTBEAT_MS);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('appinstalled', onAppInstalled);

    return () => {
      this.running = false;
      if (this.timerId !== null) {
        window.clearInterval(this.timerId);
        this.timerId = null;
      }
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }

  recordFirstRealPlay(
    type: 'radio' | 'recitation',
    contentId: string,
    enabled = runtimeEnv.telemetryEnabled,
  ): boolean {
    const key = `${type}:${contentId}`;
    if (this.lastPlayedKey === key) return false;
    this.lastPlayedKey = key;
    return sendTelemetryPayload(
      '/api/events/play',
      {
        type,
        contentId: contentId.slice(0, 80),
        timestampUtc: new Date().toISOString(),
      },
      { enabled },
    );
  }

  resetForTests(): void {
    this.installSent = false;
    this.lastPlayedKey = null;
    this.sessionId = createEphemeralSessionId();
  }
}

export const telemetryCoordinator = new TelemetryCoordinator();
