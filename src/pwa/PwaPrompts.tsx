import { useEffect, useRef, useState } from 'react';
import { Download, RefreshCw, X } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { usePwaInstall } from '@/pwa/installHelper';
import { useAppStore } from '@/stores/useAppStore';

const DISMISS_KEY = 'quran-pwa-install-dismissed-v24';
const VISITS_KEY = 'qr_visits';
const DISMISS_TTL_MS = 14 * 24 * 60 * 60 * 1000;
const UPDATE_CHECK_COOLDOWN_MS = 15 * 60 * 1000;

export function PwaPrompts() {
  const playback = useAppStore((s) => s.playback);
  const { hasPrompt, isInstalled, triggerPrompt } = usePwaInstall();
  const [showInstallBanner, setShowInstallBanner] = useState(false);

  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);
  const lastUpdateCheckRef = useRef(0);
  const reloadingRef = useRef(false);
  const userRequestedUpdateRef = useRef(false);

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, reg) {
      if (!reg) return;
      registrationRef.current = reg;
      lastUpdateCheckRef.current = Date.now();
    },
  });

  // Throttled update check when user returns to tab (never creates a second SW registration)
  useEffect(() => {
    const checkForUpdates = () => {
      if (document.visibilityState !== 'visible' || !navigator.onLine) return;
      const reg = registrationRef.current;
      if (!reg) return;
      const now = Date.now();
      if (now - lastUpdateCheckRef.current < UPDATE_CHECK_COOLDOWN_MS) return;
      lastUpdateCheckRef.current = now;
      void reg.update().catch(() => undefined);
    };
    document.addEventListener('visibilitychange', checkForUpdates);
    return () => document.removeEventListener('visibilitychange', checkForUpdates);
  }, []);

  // Single-reload controllerchange guard across multiple tabs
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    const onControllerChange = () => {
      if (!userRequestedUpdateRef.current || reloadingRef.current) return;
      reloadingRef.current = true;
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);
    return () =>
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
  }, []);

  useEffect(() => {
    if (!hasPrompt || isInstalled) return;
    try {
      const visits = (Number(localStorage.getItem(VISITS_KEY)) || 0) + 1;
      localStorage.setItem(VISITS_KEY, String(visits));

      const dismissedAt = Number(localStorage.getItem(DISMISS_KEY)) || 0;
      if (dismissedAt && Date.now() - dismissedAt < DISMISS_TTL_MS) {
        return;
      }

      if (visits >= 2) {
        const t = window.setTimeout(() => setShowInstallBanner(true), 8000);
        return () => window.clearTimeout(t);
      }
    } catch {
      return undefined;
    }
    return undefined;
  }, [hasPrompt, isInstalled]);

  // Intent-based prompt: after 20s of active listening
  useEffect(() => {
    if (!hasPrompt || isInstalled || showInstallBanner) return;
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
  }, [hasPrompt, isInstalled, playback.state, showInstallBanner]);

  const dismissInstall = () => {
    setShowInstallBanner(false);
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // Ignore
    }
  };

  const handleUpdateNow = () => {
    // Persist current reading/listening position before reloading
    const state = useAppStore.getState();
    try {
      if (state.mushafPosition.chapterNumber >= 1) {
        localStorage.setItem('qr_mushaf_pos_v1', JSON.stringify(state.mushafPosition));
      }
      if (state.playback.mode === 'recitation' && state.selectedReciter) {
        localStorage.setItem(
          'qr_recite_state',
          JSON.stringify({
            riwayahId: state.selectedRiwayahId,
            reciterId: state.selectedReciter.id,
            surahNum: state.currentSurahNum,
            time: Math.floor(state.playback.currentTime),
            vol: state.volume,
            repeatMode: state.repeatMode,
          }),
        );
      }
    } catch {
      // Non-fatal
    }
    userRequestedUpdateRef.current = true;
    void updateServiceWorker(true);
  };

  const showMiniPlayer = playback.mode !== null && playback.state !== 'idle';
  const isActivelyPlaying = playback.state === 'playing';
  const mobileBottomClass = showMiniPlayer
    ? 'bottom-[calc(9.5rem+env(safe-area-inset-bottom,0px))] lg:bottom-6'
    : 'bottom-[calc(5rem+env(safe-area-inset-bottom,0px))] lg:bottom-6';

  return (
    <>
      {showInstallBanner && hasPrompt && !isInstalled && !needRefresh && (
        <div
          className={`fixed ${mobileBottomClass} inset-x-3 sm:inset-x-auto sm:start-6 sm:w-96 z-[var(--z-install)] surface-elevated p-3.5 flex items-center justify-between gap-3`}
          role="region"
          aria-label="تثبيت التطبيق"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <img src="/icon-192.png" alt="" className="w-10 h-10 rounded-xl shrink-0" />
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
              onClick={() => {
                void triggerPrompt().then(() => setShowInstallBanner(false));
              }}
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
          className={`fixed ${mobileBottomClass} inset-x-3 sm:inset-x-auto sm:end-6 sm:w-96 z-[var(--z-toast-update)] surface-elevated p-3.5 space-y-2`}
          role="status"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-0.5">
              <div className="text-xs font-bold text-[var(--color-text-primary)]">
                يوجد تحديث جديد للتطبيق
              </div>
              {isActivelyPlaying && (
                <div className="text-[11px] text-[var(--color-text-muted)]">
                  سيُحفظ موضعك الحالي قبل إعادة التحميل (قد ينقطع الصوت مؤقتًا).
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setNeedRefresh(false)}
              aria-label="تأجيل التحديث"
              className="p-1 text-[var(--color-text-muted)] hover:text-[var(--color-primary)] shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setNeedRefresh(false)}
              className="px-3 py-1.5 rounded-full border border-[var(--color-separator)] text-xs font-bold text-[var(--color-text-secondary)]"
            >
              لاحقًا
            </button>
            <button
              type="button"
              onClick={handleUpdateNow}
              className="px-3.5 py-1.5 rounded-full bg-[var(--color-primary)] text-[var(--color-primary-contrast)] text-xs font-bold inline-flex items-center gap-1"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>تحديث الآن</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
}
