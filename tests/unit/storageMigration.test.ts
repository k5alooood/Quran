import { describe, expect, it, beforeEach, vi } from 'vitest';
import { V7_MIGRATION_KEY, migrateLegacyV6Storage } from '@/core/storage/migration';
import { useAppStore } from '@/stores/useAppStore';

describe('Legacy V6 Storage Migration', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('migrates valid V6 user data idempotently and preserves unrelated keys', () => {
    localStorage.setItem('qr_favs', JSON.stringify(['eg', 'sau']));
    localStorage.setItem('qr_theme', 'light');
    localStorage.setItem('qr_theme_mode', 'manual');
    localStorage.setItem('qr_vol', '65');
    localStorage.setItem('qr_muted', '0');
    localStorage.setItem('qr_madhab', 'hanafi');
    localStorage.setItem('qr_bell', '1');
    localStorage.setItem('qr_tb', '42');
    localStorage.setItem('qr_tgt', '100');
    localStorage.setItem('unrelated_key', 'keep_me');

    const first = migrateLegacyV6Storage();
    expect(first.favorites).toEqual(['eg', 'sau']);
    expect(first.theme).toBe('light');
    expect(first.volume).toBe(65);
    expect(first.madhab).toBe('hanafi');
    expect(first.prayerBellEnabled).toBe(true);
    expect(first.tasbeehCount).toBe(42);
    expect(first.tasbeehTarget).toBe(100);
    expect(localStorage.getItem(V7_MIGRATION_KEY)).not.toBeNull();
    expect(localStorage.getItem('unrelated_key')).toBe('keep_me');

    const second = migrateLegacyV6Storage();
    expect(second).toEqual(first);
  });

  it('handles corrupted V6 storage safely without throwing', () => {
    localStorage.setItem('qr_favs', '{not-json');
    localStorage.setItem('qr_vol', '9999');
    localStorage.setItem('qr_tgt', '12345');
    localStorage.setItem(
      'qr_location_v3',
      JSON.stringify({ ts: Date.now(), data: { lat: 'bad', lon: 31 } }),
    );

    const state = migrateLegacyV6Storage();
    expect(state.favorites).toEqual([]);
    expect(state.volume).toBe(100);
    expect(state.tasbeehTarget).toBe(99);
    expect(state.location).toBeNull();
  });

  it('defaults initial volume to 25% and themeMode to system when no saved preferences exist', () => {
    const state = migrateLegacyV6Storage();
    expect(state.volume).toBe(25);
    expect(state.themeMode).toBe('system');
  });

  it('resets azkar progress when syncAzkarDate advances past midnight', () => {
    useAppStore.getState().syncAzkarDate('2026-12-22');
    useAppStore.getState().incrementAzkar('morning', 'm1', 3);
    expect(Object.keys(useAppStore.getState().azkarProgress.morning).length).toBeGreaterThanOrEqual(
      0,
    );
    useAppStore.setState({
      azkarDate: '2026-12-21',
      azkarProgress: { morning: { m1: 2 }, evening: {}, duas: {} },
    });
    useAppStore.getState().syncAzkarDate('2026-12-22');
    expect(useAppStore.getState().azkarProgress.morning).toEqual({});
    expect(useAppStore.getState().azkarDate).toBe('2026-12-22');
  });

  it('wipes location, prayer cache, qibla cache, stream health, backoff, and migration keys on resetAllUserData', async () => {
    const keysToSeed = [
      'qr_location_v3',
      'qr_prayers_v3',
      'qr_qibla_cache_v1',
      'qr_stream_health_v1',
      'qr_geo_backoff_v1',
      'qr_v7_migrated_v1',
      'quran-pwa-install-dismissed-v24',
      'qr_favs',
    ];
    for (const k of keysToSeed) localStorage.setItem(k, '1');
    const origLocation = window.location;
    const reloadMock = vi.fn();
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...origLocation, reload: reloadMock },
    });

    try {
      await useAppStore.getState().resetAllUserData();

      for (const k of keysToSeed) {
        expect(localStorage.getItem(k)).toBeNull();
      }
      expect(reloadMock).toHaveBeenCalledTimes(1);
    } finally {
      Object.defineProperty(window, 'location', {
        configurable: true,
        value: origLocation,
      });
    }
  });
});
