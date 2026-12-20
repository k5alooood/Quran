import type { z } from 'zod';
import { ApiErrorBodySchema } from '@/lib/apiSchemas';
import { normalizeApiBaseUrl, runtimeEnv, type AppRuntimeEnv } from '@/lib/env';

export type ApiErrorCode =
  | 'API_DISABLED'
  | 'INVALID_PATH'
  | 'CIRCUIT_OPEN'
  | 'TIMEOUT'
  | 'NETWORK_ERROR'
  | 'HTTP_ERROR'
  | 'RATE_LIMITED'
  | 'INVALID_JSON'
  | 'SCHEMA_MISMATCH'
  | 'NOT_MODIFIED';

export class ApiClientError extends Error {
  readonly code: ApiErrorCode;
  readonly status?: number;
  readonly retryable: boolean;
  readonly retryAfterSec?: number;

  constructor(params: {
    code: ApiErrorCode;
    message: string;
    status?: number;
    retryable?: boolean;
    retryAfterSec?: number;
  }) {
    super(params.message);
    this.name = 'ApiClientError';
    this.code = params.code;
    if (params.status !== undefined) this.status = params.status;
    this.retryable = params.retryable ?? false;
    if (params.retryAfterSec !== undefined) this.retryAfterSec = params.retryAfterSec;
  }
}

export interface ApiRequestOptions<T> {
  readonly method?: 'GET' | 'POST';
  readonly body?: unknown;
  readonly schema?: z.ZodType<T>;
  readonly headers?: Record<string, string>;
  readonly timeoutMs?: number;
  readonly idempotencyKey?: string;
  readonly retryOnTransient?: boolean;
  readonly ifNoneMatch?: string;
  readonly signal?: AbortSignal;
}

export interface ApiResponse<T> {
  readonly status: number;
  readonly data: T | null;
  readonly etag: string | null;
  readonly notModified: boolean;
}

export interface ApiClientConfig {
  readonly env: Pick<AppRuntimeEnv, 'apiBaseUrl' | 'apiEnabled'>;
  readonly fetchImpl?: typeof fetch;
  readonly allowLoopbackHttp?: boolean;
  readonly defaultTimeoutMs?: number;
  readonly sleepMs?: (ms: number) => Promise<void>;
  readonly circuitFailureThreshold?: number;
  readonly circuitCooldownMs?: number;
}

export interface ApiClient {
  request<T = unknown>(path: string, options?: ApiRequestOptions<T>): Promise<ApiResponse<T>>;
  resetCircuitBreaker(): void;
  isCircuitOpen(): boolean;
}

const MAX_GET_RETRIES = 2;

export function createApiClient(config: ApiClientConfig): ApiClient {
  const fetchFn = config.fetchImpl ?? fetch;
  const baseUrl = normalizeApiBaseUrl(config.env.apiBaseUrl, config.allowLoopbackHttp ?? false);
  const timeoutDefault = config.defaultTimeoutMs ?? 10_000;
  const sleep = config.sleepMs ?? ((ms: number) => new Promise((r) => setTimeout(r, ms)));
  const failureThreshold = config.circuitFailureThreshold ?? 3;
  const cooldownMs = config.circuitCooldownMs ?? 30_000;

  let consecutiveFailures = 0;
  let openUntilMs = 0;
  const inflightGets = new Map<string, Promise<ApiResponse<unknown>>>();

  const isCircuitOpen = () => Date.now() < openUntilMs;
  const recordSuccess = () => {
    consecutiveFailures = 0;
    openUntilMs = 0;
  };
  const recordFailure = () => {
    consecutiveFailures += 1;
    if (consecutiveFailures >= failureThreshold) {
      openUntilMs = Date.now() + cooldownMs;
    }
  };

  const executeOnce = async <T>(
    url: string,
    method: 'GET' | 'POST',
    options: ApiRequestOptions<T>,
  ): Promise<ApiResponse<T>> => {
    const controller = new AbortController();
    const timeoutMs = options.timeoutMs ?? timeoutDefault;
    const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);

    const onExternalAbort = () => controller.abort();
    if (options.signal) {
      if (options.signal.aborted) controller.abort();
      else options.signal.addEventListener('abort', onExternalAbort, { once: true });
    }

    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...(options.headers ?? {}),
    };
    if (options.ifNoneMatch) headers['If-None-Match'] = options.ifNoneMatch;
    if (options.idempotencyKey) headers['Idempotency-Key'] = options.idempotencyKey;
    if (method === 'POST' && options.body !== undefined) {
      headers['Content-Type'] = 'application/json; charset=utf-8';
    }

    try {
      const res = await fetchFn(url, {
        method,
        headers,
        credentials: 'omit', // Zero cookies sent to backend
        signal: controller.signal,
        ...(method === 'POST' && options.body !== undefined
          ? { body: JSON.stringify(options.body) }
          : {}),
      });

      const etag = res.headers.get('etag');

      if (res.status === 304) {
        recordSuccess();
        return { status: 304, data: null, etag, notModified: true };
      }

      if (res.status === 204) {
        recordSuccess();
        return { status: 204, data: null, etag, notModified: false };
      }

      if (res.status === 429) {
        const retryHeader = Number(res.headers.get('retry-after'));
        const retryAfterSec =
          Number.isFinite(retryHeader) && retryHeader > 0 ? Math.min(retryHeader, 10) : 2;
        throw new ApiClientError({
          code: 'RATE_LIMITED',
          message: 'Rate limit exceeded',
          status: 429,
          retryable: true,
          retryAfterSec,
        });
      }

      if (!res.ok) {
        let serverMsg = `HTTP ${res.status}`;
        let retryable = res.status >= 500;
        try {
          const errJson: unknown = await res.json();
          const parsedErr = ApiErrorBodySchema.safeParse(errJson);
          if (parsedErr.success) {
            serverMsg = parsedErr.data.error.message;
            retryable = parsedErr.data.error.retryable;
          }
        } catch {
          // Ignore non-JSON error body
        }
        if (res.status >= 500) recordFailure();
        throw new ApiClientError({
          code: 'HTTP_ERROR',
          message: serverMsg,
          status: res.status,
          retryable,
        });
      }

      let json: unknown;
      try {
        json = await res.json();
      } catch {
        recordFailure();
        throw new ApiClientError({
          code: 'INVALID_JSON',
          message: 'Response body is not valid JSON',
          status: res.status,
          retryable: false,
        });
      }

      if (options.schema) {
        const parsed = options.schema.safeParse(json);
        if (!parsed.success) {
          throw new ApiClientError({
            code: 'SCHEMA_MISMATCH',
            message: 'Response failed schema validation',
            status: res.status,
            retryable: false,
          });
        }
        recordSuccess();
        return { status: res.status, data: parsed.data, etag, notModified: false };
      }

      recordSuccess();
      return { status: res.status, data: json as T, etag, notModified: false };
    } catch (err) {
      if (err instanceof ApiClientError) throw err;
      const isAbort = err instanceof Error && err.name === 'AbortError';
      if (!options.signal?.aborted) recordFailure();
      throw new ApiClientError({
        code: isAbort ? 'TIMEOUT' : 'NETWORK_ERROR',
        message: isAbort ? 'Request timed out' : 'Network request failed',
        retryable: !options.signal?.aborted,
      });
    } finally {
      globalThis.clearTimeout(timer);
      options.signal?.removeEventListener('abort', onExternalAbort);
    }
  };

  const request = async <T = unknown>(
    path: string,
    options: ApiRequestOptions<T> = {},
  ): Promise<ApiResponse<T>> => {
    // Hard gate: ZERO network calls when API is disabled
    if (!config.env.apiEnabled) {
      throw new ApiClientError({
        code: 'API_DISABLED',
        message: 'Backend API integration is disabled in this build.',
        retryable: false,
      });
    }

    // Strict relative /api/ path only — prevents user-derived origin injection / SSRF
    if (!path.startsWith('/api/') || path.includes('://') || path.includes('..')) {
      throw new ApiClientError({
        code: 'INVALID_PATH',
        message: 'API path must start with /api/ and cannot include an origin.',
        retryable: false,
      });
    }

    if (isCircuitOpen()) {
      throw new ApiClientError({
        code: 'CIRCUIT_OPEN',
        message: 'Backend API temporarily paused due to repeated failures.',
        retryable: true,
      });
    }

    const method = options.method ?? 'GET';
    const url = `${baseUrl}${path}`;

    // Deduplicate concurrent identical GET requests
    if (method === 'GET' && !options.ifNoneMatch && !options.signal) {
      const headerSig = options.headers
        ? Object.entries(options.headers)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([k, v]) => `${k}=${v}`)
            .join('&')
        : '';
      const dedupKey = `${url}:${headerSig}`;
      const existing = inflightGets.get(dedupKey);
      if (existing) return existing as Promise<ApiResponse<T>>;

      const promise = (async () => {
        let lastErr: unknown;
        for (let attempt = 0; attempt <= MAX_GET_RETRIES; attempt++) {
          try {
            return await executeOnce(url, method, options);
          } catch (err) {
            lastErr = err;
            const apiErr = err instanceof ApiClientError ? err : null;
            if (!apiErr?.retryable || attempt >= MAX_GET_RETRIES || isCircuitOpen()) throw err;
            const baseDelay = apiErr.retryAfterSec
              ? apiErr.retryAfterSec * 1000
              : 250 * 2 ** attempt;
            const jitter = Math.floor(Math.random() * 120);
            await sleep(Math.min(baseDelay + jitter, 10_000));
          }
        }
        throw lastErr;
      })().finally(() => {
        inflightGets.delete(dedupKey);
      });

      inflightGets.set(dedupKey, promise as Promise<ApiResponse<unknown>>);
      return promise;
    }

    // POST requests NEVER auto-retry without an explicit Idempotency-Key + opt-in retry flag
    const canRetryPost =
      method === 'POST' && Boolean(options.idempotencyKey) && options.retryOnTransient === true;
    const maxAttempts = method === 'GET' ? MAX_GET_RETRIES : canRetryPost ? 1 : 0;

    let lastErr: unknown;
    for (let attempt = 0; attempt <= maxAttempts; attempt++) {
      try {
        return await executeOnce(url, method, options);
      } catch (err) {
        lastErr = err;
        const apiErr = err instanceof ApiClientError ? err : null;
        if (!apiErr?.retryable || attempt >= maxAttempts || options.signal?.aborted) throw err;
        const delayMs = apiErr.retryAfterSec ? apiErr.retryAfterSec * 1000 : 300;
        await sleep(Math.min(delayMs, 10_000));
      }
    }
    throw lastErr;
  };

  return {
    request,
    isCircuitOpen,
    resetCircuitBreaker: () => {
      consecutiveFailures = 0;
      openUntilMs = 0;
    },
  };
}

export const apiClient = createApiClient({
  env: runtimeEnv,
  allowLoopbackHttp: Boolean(import.meta.env?.DEV),
});
