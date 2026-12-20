// @vitest-environment node
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { ApiClientError, createApiClient } from '@/lib/api';
import {
  HealthResponseSchema,
  PushSubscribeResponseSchema,
  StationsResponseSchema,
  VapidPublicKeyResponseSchema,
} from '@/lib/apiSchemas';
// @ts-expect-error — isolated JS mock server outside tsconfig src root
import { createMockServer } from '../../tools/local-api-mock/server.mjs';

let server: ReturnType<typeof createMockServer>;
let mockBaseUrl = '';

beforeAll(async () => {
  server = createMockServer();
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address() as AddressInfo;
      mockBaseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

afterAll(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

describe('D01/D02 — API client contract against isolated local mock server', () => {
  it('makes ZERO fetch calls when apiEnabled is false', async () => {
    const spy = vi.fn();
    const client = createApiClient({
      env: { apiBaseUrl: 'https://api.qurankareem.live', apiEnabled: false },
      fetchImpl: spy as unknown as typeof fetch,
    });
    await expect(client.request('/api/health')).rejects.toMatchObject({ code: 'API_DISABLED' });
    expect(spy).not.toHaveBeenCalled();
  });

  it('rejects external origin injection paths', async () => {
    const client = createApiClient({
      env: { apiBaseUrl: mockBaseUrl, apiEnabled: true },
      allowLoopbackHttp: true,
    });
    await expect(client.request('https://evil.invalid/steal')).rejects.toMatchObject({
      code: 'INVALID_PATH',
    });
    await expect(client.request('/api/../secret')).rejects.toMatchObject({
      code: 'INVALID_PATH',
    });
  });

  it('validates /api/health, /api/stations with ETag/304, VAPID, push & telemetry endpoints', async () => {
    const client = createApiClient({
      env: { apiBaseUrl: mockBaseUrl, apiEnabled: true },
      allowLoopbackHttp: true,
      sleepMs: async () => undefined,
    });

    const health = await client.request('/api/health', { schema: HealthResponseSchema });
    expect(health.status).toBe(200);
    expect(health.data?.status).toBe('ok');

    const stations = await client.request('/api/stations', { schema: StationsResponseSchema });
    expect(stations.status).toBe(200);
    expect(stations.etag).toBeTruthy();
    expect(stations.data?.stations.length).toBeGreaterThanOrEqual(2);

    const notMod = await client.request('/api/stations', {
      schema: StationsResponseSchema,
      ifNoneMatch: stations.etag!,
    });
    expect(notMod.status).toBe(304);
    expect(notMod.notModified).toBe(true);

    const vapid = await client.request('/api/push/vapid-public-key', {
      schema: VapidPublicKeyResponseSchema,
    });
    expect(vapid.data?.publicKey.length).toBeGreaterThan(60);

    const sub = await client.request('/api/push/subscribe', {
      method: 'POST',
      schema: PushSubscribeResponseSchema,
      idempotencyKey: 'test-sub-key-001',
      body: {
        subscription: {
          endpoint: 'https://fcm.googleapis.com/fcm/send/example',
          keys: { p256dh: 'k'.repeat(32), auth: 'a'.repeat(16) },
        },
        timezone: 'Asia/Dubai',
        madhab: 'shafi',
      },
    });
    expect(sub.status).toBe(201);
    expect(sub.data?.status).toBe('active');

    const unsub = await client.request('/api/push/unsubscribe', {
      method: 'POST',
      body: { endpoint: 'https://fcm.googleapis.com/fcm/send/example' },
    });
    expect(unsub.status).toBe(204);

    const presence = await client.request('/api/presence', {
      method: 'POST',
      body: { sessionId: 'a'.repeat(24), timestampUtc: new Date().toISOString(), mode: 'radio' },
    });
    expect(presence.status).toBe(204);

    const install = await client.request('/api/events/install', {
      method: 'POST',
      body: { eventId: 'inst-12345678', timestampUtc: new Date().toISOString(), platform: 'pwa' },
    });
    expect(install.status).toBe(204);

    const play = await client.request('/api/events/play', {
      method: 'POST',
      body: { type: 'radio', contentId: 'eg', timestampUtc: new Date().toISOString() },
    });
    expect(play.status).toBe(204);
  });

  it('handles corrupt JSON, unknown schema, 429 Retry-After, timeout & circuit breaker', async () => {
    const client = createApiClient({
      env: { apiBaseUrl: mockBaseUrl, apiEnabled: true },
      allowLoopbackHttp: true,
      sleepMs: async () => undefined,
      circuitFailureThreshold: 3,
      circuitCooldownMs: 30_000,
    });

    await expect(
      client.request('/api/stations', {
        schema: StationsResponseSchema,
        headers: { 'x-mock-scenario': 'corrupt-json' },
      }),
    ).rejects.toMatchObject({ code: 'INVALID_JSON' });

    await expect(
      client.request('/api/stations', {
        schema: StationsResponseSchema,
        headers: { 'x-mock-scenario': 'unknown-schema' },
      }),
    ).rejects.toMatchObject({ code: 'SCHEMA_MISMATCH' });

    await expect(
      client.request('/api/stations', {
        headers: { 'x-mock-scenario': 'slow' },
        timeoutMs: 120,
      }),
    ).rejects.toBeInstanceOf(ApiClientError);

    client.resetCircuitBreaker();
    await expect(
      client.request('/api/stations', {
        headers: { 'x-mock-scenario': 'rate-limit-429' },
      }),
    ).rejects.toMatchObject({ code: 'RATE_LIMITED', status: 429 });

    client.resetCircuitBreaker();
    await expect(
      client.request('/api/stations', {
        headers: { 'x-mock-scenario': 'error503' },
      }),
    ).rejects.toMatchObject({ code: 'HTTP_ERROR', status: 503 });
    expect(client.isCircuitOpen()).toBe(true);
  });
});
