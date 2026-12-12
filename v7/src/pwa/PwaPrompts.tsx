import { useEffect, useState } from 'react';
import { Download, RefreshCw, X } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useAppStore } from '@/stores/useAppStore';

const DISMISS_KEY = 'quran-pwa-install-dismissed-v24';
const VISITS_KEY = 'qr_visits';
const DISMISS_TTL_MS = 14 * 24 * 60 * 60 * 1000;

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function PwaPrompts() {
  const playback = useAppStore((s) => s.playback);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showInstallBanner, setShowInstallBanner] = useState(false);

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  useEffect(() => {
    try {
      const visits = (Number(localStorage.getItem(VISITS_KEY)) || 0) + 1;
      localStorage.setItem(VISITS_KEY, String(visits));

      const dismissedAt = Number(localStorage.getItem(DISMISS_KEY)) || 0;
      if (dismissedAt && Date.now() - dismissedAt < DISMISS_TTL_MS) {
        return;
      }

      const onBeforeInstall = (e: Event) => {
        e.preventDefault();
        setInstallPrompt(e as BeforeInstallPromptEvent);
        if (visits >= 2) {
          window.setTimeout(() => setShowInstallBanner(true), 8000);
        }
      };

      window.addEventListener('beforeinstallprompt', onBeforeInstall);
      return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
    } catch {
      return undefined;
    }
  }, []);

  // Intent-based prompt: after 20s of active listening
  useEffect(() => {
    if (!installPrompt || showInstallBanner) return;
    if (playback.state !== 'playing') return;

    const timer = window.setTimeout(() => {
      try {
        const dismissedAt = Number(localStorage.getItem(DISMISS_KEY)) || 0;
        if (!dismissedAt || Date.now() - dismissedAt >= DISMISS_TTL_MS) {
          setShowInstallBanner(true);
        }
      } catch {
        setShowInstallBanner(true);
      }
    }, 20000);

    return () => window.clearTimeout(timer);
  }, [installPrompt, playback.state, showInstallBanner]);

  const dismissInstall = () => {
    setShowInstallBanner(false);
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // Ignore
    }
  };

  const triggerInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setShowInstallBanner(false);
    setInstallPrompt(null);
  };

  return (
    <>
      {showInstallBanner && installPrompt && (
        <div
          className="fixed bottom-20 lg:bottom-6 inset-x-3 sm:inset-x-auto sm:start-6 sm:w-96 z-[var(--z-install)] surface-elevated p-3.5 flex items-center justify-between gap-3"
          role="region"
          aria-label="تثبيت التطبيق"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <img src="./icon-192.png" alt="" className="w-10 h-10 rounded-xl shrink-0" />
            <div className="min-w-0">
              <div className="text-sm font-bold text-[var(--color-text-primary)] truncate">
                تثبيت القرآن الكريم مباشر
              </div>
              <div className="text-xs text-[var(--color-text-muted)] truncate">
                وصول أسرع وعمل بدون إنترنت
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => void triggerInstall()}
              className="px-3.5 py-2 rounded-full bg-[var(--color-primary)] text-[var(--color-primary-contrast)] text-xs font-bold inline-flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" />
              <span>تثبيت</span>
            </button>
            <button
              type="button"
              onClick={dismissInstall}
              aria-label="إغلاق إشعار التثبيت"
              className="touch-target rounded-full flex items-center justify-center text-[var(--color-text-muted)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {needRefresh && (
        <div
          className="fixed bottom-20 lg:bottom-6 inset-x-3 sm:inset-x-auto sm:end-6 sm:w-96 z-[var(--z-toast-update)] surface-elevated p-3.5 flex items-center justify-between gap-3"
          role="status"
        >
          <span className="text-xs font-semibold text-[var(--color-text-primary)]">
            يتوفر تحديث جديد للتطبيق
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => void updateServiceWorker(true)}
              className="px-3.5 py-1.5 rounded-full bg-[var(--color-primary)] text-[var(--color-primary-contrast)] text-xs font-bold inline-flex items-center gap-1"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>تحديث</span>
            </button>
            <button
              type="button"
              onClick={() => setNeedRefresh(false)}
              aria-label="تأجيل التحديث"
              className="touch-target rounded-full flex items-center justify-center text-[var(--color-text-muted)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
