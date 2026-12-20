import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { ErrorBoundary } from '@/components/feedback/ErrorBoundary';
import { AppShell } from '@/components/layout/AppShell';
import { HomeView } from '@/features/home/HomeView';
import { PwaPrompts } from '@/pwa/PwaPrompts';
import { PwaSplashScreen } from '@/pwa/PwaSplashScreen';
import {
  ensureTelegramSdkLoaded,
  getTelegramWebApp,
  initTelegramMiniApp,
  syncTelegramThemeColors,
} from '@/pwa/telegramMiniApp';
import { audioEngine } from '@/core/audio/audioEngine';
import { recordListeningTick } from '@/services/localStatsService';
import { prayerAlertCoordinator } from '@/services/prayerAlertService';
import { telemetryCoordinator } from '@/services/telemetryService';
import { useAppStore } from '@/stores/useAppStore';

const QuickSearchModal = lazy(() =>
  import('@/features/search/QuickSearchModal').then((m) => ({ default: m.QuickSearchModal })),
);
const FocusModeOverlay = lazy(() =>
  import('@/components/player/FocusModeOverlay').then((m) => ({ default: m.FocusModeOverlay })),
);
const SleepTimerModal = lazy(() =>
  import('@/components/player/SleepTimerModal').then((m) => ({ default: m.SleepTimerModal })),
);
const RadioView = lazy(() =>
  import('@/features/radio/RadioView').then((m) => ({ default: m.RadioView })),
);
const RecitationsView = lazy(() =>
  import('@/features/recitations/RecitationsView').then((m) => ({ default: m.RecitationsView })),
);
const MushafView = lazy(() =>
  import('@/features/mushaf/MushafView').then((m) => ({ default: m.MushafView })),
);
const PrayerTimesView = lazy(() =>
  import('@/features/prayer-times/PrayerTimesView').then((m) => ({ default: m.PrayerTimesView })),
);
const AzkarTasbeehView = lazy(() =>
  import('@/features/azkar/AzkarTasbeehView').then((m) => ({ default: m.AzkarTasbeehView })),
);
const KhatmaView = lazy(() =>
  import('@/features/khatma/KhatmaView').then((m) => ({ default: m.KhatmaView })),
);
const CalendarView = lazy(() =>
  import('@/features/calendar/CalendarView').then((m) => ({ default: m.CalendarView })),
);
const StatsView = lazy(() =>
  import('@/features/stats/StatsView').then((m) => ({ default: m.StatsView })),
);
const CarModeView = lazy(() =>
  import('@/features/car-mode/CarModeView').then((m) => ({ default: m.CarModeView })),
);
const DownloadsView = lazy(() =>
  import('@/features/downloads/DownloadsView').then((m) => ({ default: m.DownloadsView })),
);
const PlaylistsView = lazy(() =>
  import('@/features/playlists/PlaylistsView').then((m) => ({ default: m.PlaylistsView })),
);
const HistoryView = lazy(() =>
  import('@/features/history/HistoryView').then((m) => ({ default: m.HistoryView })),
);
const SettingsView = lazy(() =>
  import('@/features/settings/SettingsView').then((m) => ({ default: m.SettingsView })),
);
const InfoPageView = lazy(() =>
  import('@/features/info/InfoPageView').then((m) => ({ default: m.InfoPageView })),
);
const NotFoundView = lazy(() =>
  import('@/features/info/NotFoundView').then((m) => ({ default: m.NotFoundView })),
);
const QiblaModal = lazy(() => import('@/features/qibla/QiblaModal'));

const NOINDEX_TABS = new Set([
  'downloads',
  'playlists',
  'history',
  'favorites',
  'stats',
  'car',
  'settings',
  'not-found',
]);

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
  const activeTab = useAppStore((s) => s.activeTab);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const theme = useAppStore((s) => s.theme);
  const searchOpen = useAppStore((s) => s.searchOpen);
  const focusMode = useAppStore((s) => s.focusMode);
  const sleepTimerOpen = useAppStore((s) => s.sleepTimerOpen);
  const qiblaOpen = useAppStore((s) => s.qiblaOpen);
  const setSearchOpen = useAppStore((s) => s.setSearchOpen);
  const setFocusMode = useAppStore((s) => s.setFocusMode);
  const setSleepTimerOpen = useAppStore((s) => s.setSleepTimerOpen);
  const setQiblaOpen = useAppStore((s) => s.setQiblaOpen);
  const togglePlayPause = useAppStore((s) => s.togglePlayPause);
  const toggleMute = useAppStore((s) => s.toggleMute);
  const playNextSurah = useAppStore((s) => s.playNextSurah);
  const playPrevSurah = useAppStore((s) => s.playPrevSurah);
  const [tgReady, setTgReady] = useState(false);
  const statsTabIdRef = useRef(`tab-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);

  useEffect(() => {
    initFromStorage();
  }, [initFromStorage]);

  // Privacy-local listening stats ticker + optional opt-in remote telemetry
  useEffect(() => {
    const id = window.setInterval(() => {
      const pb = useAppStore.getState().playback;
      if (pb.state === 'playing') {
        recordListeningTick({
          tabId: statsTabIdRef.current,
          playbackState: pb.state,
          elapsedSeconds: 5,
        });
        if (pb.mode === 'radio' || pb.mode === 'recitation') {
          telemetryCoordinator.recordFirstRealPlay(pb.mode, pb.activeUrl || pb.title);
        }
      }
    }, 5_000);
    const stopTelemetry = telemetryCoordinator.start(() => {
      const mode = useAppStore.getState().playback.mode;
      return mode === 'radio' || mode === 'recitation' ? mode : 'idle';
    });
    return () => {
      window.clearInterval(id);
      stopTelemetry();
    };
  }, []);

  // App-wide prayer time alert coordinator (runs across Radio, Mushaf, Azkar, etc.)
  useEffect(() => {
    return prayerAlertCoordinator.start(
      () => {
        const s = useAppStore.getState();
        return {
          enabled: s.prayerBellEnabled,
          location: s.location,
          madhab: s.madhab,
        };
      },
      (evt) => {
        const s = useAppStore.getState();
        s.showToast(`حان الآن وقت صلاة ${evt.displayName} — ${evt.location.city}`);
        const pb = s.playback;
        const wasPlaying =
          pb.state === 'playing' || pb.state === 'connecting' || pb.state === 'buffering';
        void prayerAlertCoordinator.playTakbeerSound({
          onBeforePlay: () => {
            if (wasPlaying) audioEngine.pause();
          },
        });
      },
    );
  }, []);

  useEffect(() => {
    let active = true;
    if (initTelegramMiniApp(theme)) {
      setTgReady(true);
      return;
    }
    void ensureTelegramSdkLoaded().then((tg) => {
      if (!active || !tg) return;
      if (initTelegramMiniApp(useAppStore.getState().theme)) {
        setTgReady(true);
      }
    });
    return () => {
      active = false;
    };
  }, [theme]);

  useEffect(() => {
    syncTelegramThemeColors(theme);
  }, [theme]);

  // Keep meta robots accurate for client-side transitions into private or 404 routes
  useEffect(() => {
    const robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (!robots) return;
    if (NOINDEX_TABS.has(activeTab)) {
      robots.content = 'noindex, nofollow';
    } else {
      robots.content =
        'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
    }
  }, [activeTab]);

  useEffect(() => {
    const tg = getTelegramWebApp();
    const backBtn = tg?.BackButton;
    if (!backBtn) return;

    const hasSubView =
      qiblaOpen || searchOpen || focusMode || sleepTimerOpen || activeTab !== 'home';
    if (hasSubView) {
      backBtn.show();
    } else {
      backBtn.hide();
    }

    const onBack = () => {
      if (qiblaOpen) setQiblaOpen(false);
      else if (sleepTimerOpen) setSleepTimerOpen(false);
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
    sleepTimerOpen,
    tgReady,
    setActiveTab,
    setFocusMode,
    setQiblaOpen,
    setSearchOpen,
    setSleepTimerOpen,
  ]);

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
            {activeTab === 'mushaf' && <MushafView />}
            {activeTab === 'prayer' && <PrayerTimesView />}
            {activeTab === 'azkar' && <AzkarTasbeehView />}
            {activeTab === 'khatma' && <KhatmaView />}
            {activeTab === 'calendar' && <CalendarView />}
            {activeTab === 'stats' && <StatsView />}
            {activeTab === 'car' && <CarModeView />}
            {activeTab === 'downloads' && <DownloadsView />}
            {activeTab === 'playlists' && <PlaylistsView />}
            {activeTab === 'history' && <HistoryView />}
            {activeTab === 'settings' && <SettingsView />}
            {(activeTab === 'about' ||
              activeTab === 'privacy' ||
              activeTab === 'sources' ||
              activeTab === 'faq' ||
              activeTab === 'contact') && <InfoPageView page={activeTab} />}
            {activeTab === 'not-found' && <NotFoundView />}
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
      {sleepTimerOpen && (
        <Suspense fallback={null}>
          <SleepTimerModal />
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
