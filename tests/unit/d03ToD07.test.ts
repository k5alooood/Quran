import { beforeEach, describe, expect, it, vi } from 'vitest';
import { decryptSyncPayload, encryptSyncPayload } from '@/core/sync/e2eCrypto';
import { createLocalMockSyncAdapter } from '@/core/sync/localMockSyncAdapter';
import { mergeSyncRecordsWithTombstones } from '@/core/sync/syncProvider';
import { normalizeApiBaseUrl, parseStrictBoolean, resolveRuntimeEnv } from '@/lib/env';
import { detectPlatformCapabilities } from '@/platform/platformAdapter';
import { getPushStatusReport, urlBase64ToUint8Array } from '@/services/pushService';
import { getHealthLabelAr, mergeRemoteStationsWithLocal } from '@/services/remoteStationsService';
import {
  sendTelemetryPayload,
  setTelemetryConsent,
  telemetryCoordinator,
} from '@/services/telemetryService';
import type { RadioStation } from '@/types/domain';

describe('D01-D07 — Env, Push, Telemetry, Remote Stations, E2E Sync & Platform Adapter', () => {
  beforeEach(() => {
    localStorage.clear();
    telemetryCoordinator.resetForTests();
  });

  it('parses env booleans strictly and normalizes API origin without duplicate /api', () => {
    expect(parseStrictBoolean('false')).toBe(false);
    expect(parseStrictBoolean('0')).toBe(false);
    expect(parseStrictBoolean('true')).toBe(true);
    expect(normalizeApiBaseUrl('https://api.qurankareem.live/api/')).toBe(
      'https://api.qurankareem.live',
    );
    expect(normalizeApiBaseUrl('http://insecure.example.com')).toBe('https://api.qurankareem.live');
    const resolved = resolveRuntimeEnv({
      VITE_API_ENABLED: 'false',
      VITE_ENABLE_PUSH: 'true',
      VITE_ENABLE_TELEMETRY: 'true',
    });
    expect(resolved.apiEnabled).toBe(false);
    expect(resolved.pushEnabled).toBe(false);
    expect(resolved.telemetryEnabled).toBe(false);
  });

  it('reports honest disabled push status and decodes Base64URL VAPID keys', () => {
    const status = getPushStatusReport(false);
    expect(status.state).toBe('disabled');
    expect(status.messageAr).toContain('غير متاحة');
    const bytes = urlBase64ToUint8Array('AQAB');
    expect([...bytes]).toEqual([1, 0, 1]);
  });

  it('blocks telemetry without consent and falls back from false sendBeacon to keepalive fetch', () => {
    const fetchSpy = vi.fn(async () => new Response(null, { status: 204 }));
    expect(
      sendTelemetryPayload(
        '/api/events/play',
        { type: 'radio', contentId: 'eg' },
        {
          enabled: true,
          baseUrl: 'https://api.qurankareem.live',
          fetchImpl: fetchSpy as unknown as typeof fetch,
        },
      ),
    ).toBe(false);
    expect(fetchSpy).not.toHaveBeenCalled();

    setTelemetryConsent(true);
    const beaconSpy = vi.fn(() => false);
    const sent = sendTelemetryPayload(
      '/api/events/install',
      { eventId: 'inst-12345' },
      {
        enabled: true,
        baseUrl: 'https://api.qurankareem.live',
        useBeacon: true,
        beaconImpl: beaconSpy,
        fetchImpl: fetchSpy as unknown as typeof fetch,
      },
    );
    expect(sent).toBe(true);
    expect(beaconSpy).toHaveBeenCalledOnce();
    expect(fetchSpy).toHaveBeenCalledWith(
      'https://api.qurankareem.live/api/events/install',
      expect.objectContaining({ credentials: 'omit', keepalive: true }),
    );
  });

  it('merges remote stations preserving canonical local identity and rejecting HTTP URLs', () => {
    const local: RadioStation[] = [
      {
        id: 'eg',
        name: 'إذاعة القرآن الكريم — القاهرة',
        cat: 'رسمية',
        country: '🇪🇬',
        url: 'https://local.example/eg.mp3',
        bk: 'https://bk.example/eg.mp3',
        protocol: 'direct_audio',
      },
    ];
    const { merged, healthById } = mergeRemoteStationsWithLocal(local, [
      {
        id: 'eg',
        name: 'Attempted Rename',
        cat: 'دولية',
        country: 'XX',
        url: 'https://updated.example/eg.mp3',
        bk: 'https://updated-bk.example/eg.mp3',
        type: 'mp3',
        healthStatus: 'healthy',
      },
      {
        id: 'bad',
        name: 'Insecure',
        cat: 'دولية',
        country: 'XX',
        url: 'http://insecure.example/x.mp3',
        bk: 'http://insecure.example/x.mp3',
        type: 'mp3',
      },
    ]);
    expect(merged).toHaveLength(1);
    expect(merged[0]?.name).toBe('إذاعة القرآن الكريم — القاهرة');
    expect(merged[0]?.url).toBe('https://updated.example/eg.mp3');
    expect(healthById.eg).toBe('healthy');
    expect(getHealthLabelAr(undefined)).toBe('لم تُفحص');
  });

  it('round-trips E2E encrypted sync across 2 devices, detects tampering & wrong key, and merges conflicts', async () => {
    const adapter = createLocalMockSyncAdapter();
    const secretPayload = JSON.stringify({ favorites: ['eg', 'ksa'], updatedAt: 200 });
    const env = await encryptSyncPayload(secretPayload, 'StrongPass!2026', 'device-A', 10_000);
    await adapter.pushEnvelope(env);

    const pulled = await adapter.pullLatestEnvelope();
    expect(pulled).not.toBeNull();
    expect(await decryptSyncPayload(pulled!, 'StrongPass!2026')).toBe(secretPayload);

    // Wrong passphrase / lost recovery key must reject cleanly
    await expect(decryptSyncPayload(pulled!, 'WrongPass!9999')).rejects.toThrow();

    // Ciphertext tampering must fail AES-GCM authentication
    const tamperedBytes = atob(pulled!.ciphertextB64).split('');
    tamperedBytes[0] = String.fromCharCode(tamperedBytes[0]!.charCodeAt(0) ^ 0xff);
    await expect(
      decryptSyncPayload(
        { ...pulled!, ciphertextB64: btoa(tamperedBytes.join('')) },
        'StrongPass!2026',
      ),
    ).rejects.toThrow();

    // Conflict merge with delete tombstone
    const merged = mergeSyncRecordsWithTombstones(
      [{ key: 'fav:eg', value: true, updatedAt: 100 }],
      [{ key: 'fav:eg', value: false, updatedAt: 250, deleted: true }],
    );
    expect(merged.conflicts).toHaveLength(1);
    expect(merged.conflicts[0]?.resolvedWinner).toBe('remote');
    expect(merged.merged[0]?.deleted).toBe(true);
  });

  it('isolates Service Worker inside Capacitor native WebView', () => {
    const orig = (window as unknown as { Capacitor?: unknown }).Capacitor;
    (window as unknown as { Capacitor?: unknown }).Capacitor = {
      isNativePlatform: () => true,
      getPlatform: () => 'ios',
    };
    const caps = detectPlatformCapabilities();
    expect(caps.kind).toBe('capacitor-ios');
    expect(caps.supportsServiceWorker).toBe(false);
    (window as unknown as { Capacitor?: unknown }).Capacitor = orig;
  });
});
