/**
 * Strict build-time public environment parser.
 * SECURITY: All VITE_* values are embedded in the public browser bundle.
 * NEVER store tokens, private keys, or secrets in VITE_*.
 */

export const DEFAULT_API_BASE_URL = 'https://api.qurankareem.live';

export interface AppRuntimeEnv {
  readonly apiBaseUrl: string;
  readonly apiEnabled: boolean;
  readonly remoteStationsEnabled: boolean;
  readonly pushEnabled: boolean;
  readonly telemetryEnabled: boolean;
  readonly syncEnabled: boolean;
  readonly tafsirEnabled: boolean;
  readonly telegramLinksEnabled: boolean;
}

/** Never use Boolean("false") — parse explicitly. */
export function parseStrictBoolean(raw: unknown, fallback = false): boolean {
  if (typeof raw === 'boolean') return raw;
  if (typeof raw !== 'string') return fallback;
  const norm = raw.trim().toLowerCase();
  if (norm === 'true' || norm === '1' || norm === 'yes') return true;
  if (norm === 'false' || norm === '0' || norm === 'no' || norm === '') return false;
  return fallback;
}

/** Validates HTTPS origin (or loopback HTTP for local testing only) and strips trailing /api. */
export function normalizeApiBaseUrl(raw: unknown, allowLoopbackHttp = false): string {
  const candidate =
    typeof raw === 'string' && raw.trim().length > 0 ? raw.trim() : DEFAULT_API_BASE_URL;
  try {
    const parsed = new URL(candidate);
    const isHttps = parsed.protocol === 'https:';
    const isLoopback =
      parsed.protocol === 'http:' &&
      (parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost');
    if (!isHttps && !(allowLoopbackHttp && isLoopback)) {
      return DEFAULT_API_BASE_URL;
    }
    const cleanPath = parsed.pathname.replace(/\/+$/, '').replace(/\/api$/i, '');
    return `${parsed.origin}${cleanPath}`;
  } catch {
    return DEFAULT_API_BASE_URL;
  }
}

export function resolveRuntimeEnv(
  source: Partial<Record<string, unknown>> = import.meta.env ?? {},
  options?: { allowLoopbackHttp?: boolean },
): AppRuntimeEnv {
  const isDev = Boolean(import.meta.env?.DEV);
  const apiEnabled = parseStrictBoolean(source.VITE_API_ENABLED, false);
  return {
    apiBaseUrl: normalizeApiBaseUrl(source.VITE_API_BASE_URL, options?.allowLoopbackHttp ?? isDev),
    apiEnabled,
    remoteStationsEnabled:
      apiEnabled && parseStrictBoolean(source.VITE_ENABLE_REMOTE_STATIONS, false),
    pushEnabled: apiEnabled && parseStrictBoolean(source.VITE_ENABLE_PUSH, false),
    telemetryEnabled: apiEnabled && parseStrictBoolean(source.VITE_ENABLE_TELEMETRY, false),
    syncEnabled: apiEnabled && parseStrictBoolean(source.VITE_ENABLE_SYNC, false),
    tafsirEnabled: parseStrictBoolean(source.VITE_ENABLE_TAFSIR, true),
    telegramLinksEnabled: parseStrictBoolean(source.VITE_ENABLE_TELEGRAM_LINKS, true),
  };
}

export const runtimeEnv: AppRuntimeEnv = resolveRuntimeEnv();
