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
