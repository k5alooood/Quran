import { V7_PREFS_KEY } from '@/core/storage/migration';
import type { AppState } from '@/stores/storeTypes';
import type { ResolvedTheme } from '@/types/domain';

export function applyDomTheme(resolved: ResolvedTheme, amoledMode = false): void {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-theme', resolved);
  if (resolved === 'dark' && amoledMode) {
    document.documentElement.setAttribute('data-amoled', 'true');
  } else {
    document.documentElement.removeAttribute('data-amoled');
  }
  const meta = document.getElementById('themeColorMeta');
  if (meta) {
    meta.setAttribute(
      'content',
      resolved === 'light' ? '#f0f1ee' : amoledMode ? '#000000' : '#0e0d0a',
    );
  }
}

export function getSystemTheme(): ResolvedTheme {
  if (typeof window === 'undefined' || !window.matchMedia) return 'dark';
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

export function safeSetItem(key: string, val: string): void {
  try {
    localStorage.setItem(key, val);
  } catch {
    // Ignore storage errors
  }
}

export function persistPrefs(
  state: Pick<
    AppState,
    | 'theme'
    | 'themeMode'
    | 'volume'
    | 'muted'
    | 'madhab'
    | 'prayerBellEnabled'
    | 'lastStationId'
    | 'repeatMode'
  >,
): void {
  safeSetItem(
    V7_PREFS_KEY,
    JSON.stringify({
      theme: state.theme,
      themeMode: state.themeMode,
      volume: state.volume,
      muted: state.muted,
      madhab: state.madhab,
      prayerBellEnabled: state.prayerBellEnabled,
      lastStationId: state.lastStationId,
      repeatMode: state.repeatMode,
    }),
  );
  safeSetItem('qr_theme', state.theme);
  safeSetItem('qr_theme_mode', state.themeMode);
  safeSetItem('qr_vol', String(state.volume));
  safeSetItem('qr_muted', state.muted ? '1' : '0');
  safeSetItem('qr_madhab', state.madhab);
  safeSetItem('qr_bell', state.prayerBellEnabled ? '1' : '0');
  if (state.lastStationId) {
    safeSetItem('qr_last', state.lastStationId);
  }
}
