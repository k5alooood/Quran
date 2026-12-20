import { beforeEach, describe, expect, it, vi } from 'vitest';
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
