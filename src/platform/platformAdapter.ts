export type PlatformKind = 'web' | 'pwa' | 'telegram' | 'capacitor-android' | 'capacitor-ios';

export interface PlatformCapabilities {
  readonly kind: PlatformKind;
  readonly supportsServiceWorker: boolean;
  readonly supportsWebPush: boolean;
  readonly supportsExternalLinks: boolean;
}

export function detectPlatformCapabilities(): PlatformCapabilities {
  if (typeof window === 'undefined') {
    return {
      kind: 'web',
      supportsServiceWorker: false,
      supportsWebPush: false,
      supportsExternalLinks: true,
    };
  }

  const win = window as Window & {
    Capacitor?: { getPlatform?: () => string; isNativePlatform?: () => boolean };
    Telegram?: { WebApp?: { initData?: string } };
  };

  if (win.Capacitor?.isNativePlatform?.()) {
    const plat = win.Capacitor.getPlatform?.();
    const kind: PlatformKind = plat === 'ios' ? 'capacitor-ios' : 'capacitor-android';
    return {
      kind,
      // Isolate Service Worker from native WebView containers to avoid stale asset traps
      supportsServiceWorker: false,
      supportsWebPush: false,
      supportsExternalLinks: true,
    };
  }

  if (win.Telegram?.WebApp?.initData) {
    return {
      kind: 'telegram',
      supportsServiceWorker: 'serviceWorker' in navigator,
      supportsWebPush: false,
      supportsExternalLinks: true,
    };
  }

  const nav = navigator as Navigator & { standalone?: boolean };
  const isStandalone =
    nav.standalone === true ||
    (typeof window.matchMedia === 'function' &&
      window.matchMedia('(display-mode: standalone)').matches);

  return {
    kind: isStandalone ? 'pwa' : 'web',
    supportsServiceWorker: 'serviceWorker' in navigator,
    supportsWebPush:
      window.isSecureContext &&
      'serviceWorker' in navigator &&
      'Notification' in window &&
      'PushManager' in window,
    supportsExternalLinks: true,
  };
}
