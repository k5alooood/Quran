import type { ResolvedTheme } from '@/types/domain';

interface TelegramBackButton {
  show: () => void;
  hide: () => void;
  onClick: (cb: () => void) => void;
  offClick: (cb: () => void) => void;
}

interface TelegramWebApp {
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
let sdkLoadingPromise: Promise<boolean> | null = null;

/**
 * Detects whether the app is opened inside Telegram Mini App without loading
 * Telegram's external script for regular web / PWA visitors.
 */
export function isTelegramEnvironment(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as WindowWithTelegram;
  if (w.TelegramWebviewProxy) return true;
  if (w.Telegram?.WebApp?.initData) return true;
  const combined = `${window.location.search}${window.location.hash}`;
  return /tgWebApp(Data|Platform|Version)=/i.test(combined);
}

export function loadTelegramSdkIfNeeded(): Promise<boolean> {
  if (typeof window === 'undefined' || !isTelegramEnvironment()) {
    return Promise.resolve(false);
  }
  if (getTelegramWebApp()) {
    return Promise.resolve(true);
  }
  if (sdkLoadingPromise) return sdkLoadingPromise;

  sdkLoadingPromise = new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${TELEGRAM_SDK_URL}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(getTelegramWebApp())), {
        once: true,
      });
      existing.addEventListener('error', () => resolve(false), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = TELEGRAM_SDK_URL;
    script.async = true;
    script.onload = () => resolve(Boolean(getTelegramWebApp()));
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });

  return sdkLoadingPromise;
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
