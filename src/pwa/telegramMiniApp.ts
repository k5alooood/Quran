import type { ResolvedTheme } from '@/types/domain';

interface TelegramBackButton {
  show: () => void;
  hide: () => void;
  onClick: (cb: () => void) => void;
  offClick: (cb: () => void) => void;
}

export interface TelegramWebApp {
  initData?: string;
  platform?: string;
  colorScheme?: 'light' | 'dark';
  ready: () => void;
  expand: () => void;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  BackButton?: TelegramBackButton;
}

interface WindowWithTelegram extends Window {
  Telegram?: {
    WebApp?: TelegramWebApp;
  };
  TelegramWebviewProxy?: unknown;
}

const TELEGRAM_SDK_URL = 'https://telegram.org/js/telegram-web-app.js';
let sdkLoadPromise: Promise<TelegramWebApp | null> | null = null;

export function isLikelyTelegramEnvironment(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as WindowWithTelegram;
  if (w.Telegram?.WebApp?.initData) return true;
  if (w.Telegram?.WebApp?.platform && w.Telegram.WebApp.platform !== 'unknown') return true;
  if (w.TelegramWebviewProxy) return true;
  const href = `${window.location.search}${window.location.hash}`;
  if (/(?:^|[?&#])tgWebApp(?:Data|Platform|Version)=/.test(href)) return true;
  return false;
}

export function getTelegramWebApp(): TelegramWebApp | null {
  if (typeof window === 'undefined') return null;
  const tg = (window as WindowWithTelegram).Telegram?.WebApp;
  if (!tg) return null;
  // Outside Telegram, the stub script sets platform='unknown' and empty initData
  if (!tg.initData && (!tg.platform || tg.platform === 'unknown')) {
    return null;
  }
  return tg;
}

/**
 * Dynamically loads Telegram WebApp SDK ONLY when running inside Telegram.
 * Safe fallback outside Telegram with zero third-party script load.
 */
export function ensureTelegramSdkLoaded(): Promise<TelegramWebApp | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(null);
  }
  const existing = getTelegramWebApp();
  if (existing) return Promise.resolve(existing);
  if (!isLikelyTelegramEnvironment()) return Promise.resolve(null);
  if (sdkLoadPromise) return sdkLoadPromise;

  sdkLoadPromise = new Promise((resolve) => {
    const existingScript = document.querySelector<HTMLScriptElement>(
      `script[src="${TELEGRAM_SDK_URL}"]`,
    );
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve(getTelegramWebApp());
    };
    const timer = window.setTimeout(finish, 4000);

    const onDone = () => {
      window.clearTimeout(timer);
      finish();
    };

    if (existingScript) {
      existingScript.addEventListener('load', onDone, { once: true });
      existingScript.addEventListener('error', onDone, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = TELEGRAM_SDK_URL;
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.addEventListener('load', onDone, { once: true });
    script.addEventListener('error', onDone, { once: true });
    document.head.appendChild(script);
  });

  return sdkLoadPromise;
}

export function initTelegramMiniApp(theme: ResolvedTheme): boolean {
  const tg = getTelegramWebApp();
  if (!tg) return false;
  try {
    tg.ready();
    tg.expand();
    syncTelegramThemeColors(theme);
    return true;
  } catch {
    return false;
  }
}

export function syncTelegramThemeColors(theme: ResolvedTheme): void {
  const tg = getTelegramWebApp();
  if (!tg) return;
  const bg = theme === 'light' ? '#f0f1ee' : '#0e0d0a';
  try {
    tg.setHeaderColor?.(bg);
    tg.setBackgroundColor?.(bg);
  } catch {
    // Ignore unsupported older Telegram clients
  }
}
