import { Suspense, lazy, useEffect } from 'react';
import { ErrorBoundary } from '@/components/feedback/ErrorBoundary';
import { AppShell } from '@/components/layout/AppShell';
import { HomeView } from '@/features/home/HomeView';
import { PwaPrompts } from '@/pwa/PwaPrompts';
import { PwaSplashScreen } from '@/pwa/PwaSplashScreen';
import { usePrayerAlert } from '@/hooks/usePrayerAlert';
import {
  getTelegramWebApp,
  initTelegramMiniApp,
  loadTelegramSdkIfNeeded,
  syncTelegramThemeColors,
} from '@/pwa/telegramMiniApp';
import { useAppStore } from '@/stores/useAppStore';

const QuickSearchModal = lazy(() =>
  import('@/features/search/QuickSearchModal').then((m) => ({ default: m.QuickSearchModal })),
);
const FocusModeOverlay = lazy(() =>
  import('@/components/player/FocusModeOverlay').then((m) => ({ default: m.FocusModeOverlay })),
);

const RadioView = lazy(() =>
  import('@/features/radio/RadioView').then((m) => ({ default: m.RadioView })),
);
const RecitationsView = lazy(() =>
  import('@/features/recitations/RecitationsView').then((m) => ({ default: m.RecitationsView })),
);
const PrayerTimesView = lazy(() =>
  import('@/features/prayer-times/PrayerTimesView').then((m) => ({ default: m.PrayerTimesView })),
);
const AzkarTasbeehView = lazy(() =>
  import('@/features/azkar/AzkarTasbeehView').then((m) => ({ default: m.AzkarTasbeehView })),
);
const SettingsView = lazy(() =>
  import('@/features/settings/SettingsView').then((m) => ({ default: m.SettingsView })),
);
const QiblaModal = lazy(() => import('@/features/qibla/QiblaModal'));

function TabFallback() {
  return (
    <div
      role="status"
      className="surface-card p-6 space-y-3"
      aria-busy="true"
      aria-label="جاري التحميل"
    >
      <div className="h-6 w-40 rounded-lg bg-[var(--color-primary-dim)] animate-pulse" />
      <div className="h-24 rounded-2xl bg-[var(--color-primary-dim)] animate-pulse" />
    </div>
  );
}

export function App() {
  const initFromStorage = useAppStore((s) => s.initFromStorage);
  const syncAzkarDate = useAppStore((s) => s.syncAzkarDate);
  const activeTab = useAppStore((s) => s.activeTab);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const theme = useAppStore((s) => s.theme);
  const searchOpen = useAppStore((s) => s.searchOpen);
  const focusMode = useAppStore((s) => s.focusMode);
  const qiblaOpen = useAppStore((s) => s.qiblaOpen);
  const setSearchOpen = useAppStore((s) => s.setSearchOpen);
  const setFocusMode = useAppStore((s) => s.setFocusMode);
  const setQiblaOpen = useAppStore((s) => s.setQiblaOpen);
  const togglePlayPause = useAppStore((s) => s.togglePlayPause);
  const toggleMute = useAppStore((s) => s.toggleMute);
  const playNextSurah = useAppStore((s) => s.playNextSurah);
  const playPrevSurah = useAppStore((s) => s.playPrevSurah);

  useEffect(() => {
    initFromStorage();
  }, [initFromStorage]);

  usePrayerAlert();

  useEffect(() => {
    const checkDate = () => syncAzkarDate();
    const id = window.setInterval(checkDate, 60_000);
    document.addEventListener('visibilitychange', checkDate);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', checkDate);
    };
  }, [syncAzkarDate]);

  useEffect(() => {
    let active = true;
    if (initTelegramMiniApp(theme)) return;
    void loadTelegramSdkIfNeeded().then((loaded) => {
      if (active && loaded) {
        initTelegramMiniApp(theme);
      }
    });
    return () => {
      active = false;
    };
  }, [theme]);

  useEffect(() => {
    syncTelegramThemeColors(theme);
  }, [theme]);

  useEffect(() => {
    const tg = getTelegramWebApp();
    const backBtn = tg?.BackButton;
    if (!backBtn) return;

    const hasSubView = qiblaOpen || searchOpen || focusMode || activeTab !== 'home';
    if (hasSubView) {
      backBtn.show();
    } else {
      backBtn.hide();
    }

    const onBack = () => {
      if (qiblaOpen) setQiblaOpen(false);
      else if (searchOpen) setSearchOpen(false);
      else if (focusMode) setFocusMode(false);
      else if (activeTab !== 'home') setActiveTab('home');
    };

    backBtn.onClick(onBack);
    return () => {
      backBtn.offClick(onBack);
    };
  }, [
    activeTab,
    focusMode,
    qiblaOpen,
    searchOpen,
    setActiveTab,
    setFocusMode,
    setQiblaOpen,
    setSearchOpen,
  ]);

  // Global keyboard shortcuts matching V6 behavior
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
        return;
      }

      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      const role = target?.getAttribute?.('role') ?? '';
      const isInteractive =
        tag === 'INPUT' ||
        tag === 'SELECT' ||
        tag === 'TEXTAREA' ||
        tag === 'BUTTON' ||
        tag === 'A' ||
        tag === 'SUMMARY' ||
        Boolean(target?.isContentEditable) ||
        /^(button|link|tab|switch|checkbox|slider|menuitem|option)$/.test(role);

      if (e.ctrlKey || e.altKey || e.metaKey || isInteractive) return;

      if (e.key === '/') {
        e.preventDefault();
        setSearchOpen(true);
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlayPause();
        return;
      }
      if (e.code === 'KeyM') {
        toggleMute();
        return;
      }
      if (window.matchMedia('(min-width: 1024px)').matches) {
        if (e.key === ']') playNextSurah();
        if (e.key === '[') playPrevSurah();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [playNextSurah, playPrevSurah, setSearchOpen, toggleMute, togglePlayPause]);

  return (
    <ErrorBoundary>
      <AppShell>
        {activeTab === 'home' && <HomeView />}
        {activeTab !== 'home' && (
          <Suspense fallback={<TabFallback />}>
            {activeTab === 'radio' && <RadioView />}
            {activeTab === 'favorites' && <RadioView favoritesOnly />}
            {activeTab === 'recitations' && <RecitationsView />}
            {activeTab === 'prayer' && <PrayerTimesView />}
            {activeTab === 'azkar' && <AzkarTasbeehView />}
            {activeTab === 'settings' && <SettingsView />}
          </Suspense>
        )}
      </AppShell>

      {searchOpen && (
        <Suspense fallback={null}>
          <QuickSearchModal />
        </Suspense>
      )}
      {focusMode && (
        <Suspense fallback={null}>
          <FocusModeOverlay />
        </Suspense>
      )}
      <PwaPrompts />
      <PwaSplashScreen />
      {qiblaOpen && (
        <Suspense fallback={null}>
          <QiblaModal />
        </Suspense>
      )}
    </ErrorBoundary>
  );
}
