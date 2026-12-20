import { describe, expect, it, beforeEach } from 'vitest';
import { V7_MIGRATION_KEY, migrateLegacyV6Storage } from '@/core/storage/migration';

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
});
