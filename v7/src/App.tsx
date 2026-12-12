import { Suspense, lazy, useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppShell } from '@/components/layout/AppShell';
import { FocusModeOverlay } from '@/components/player/FocusModeOverlay';
import { AzkarTasbeehView } from '@/features/azkar/AzkarTasbeehView';
import { HomeView } from '@/features/home/HomeView';
import { PrayerTimesView } from '@/features/prayer-times/PrayerTimesView';
import { RadioView } from '@/features/radio/RadioView';
import { RecitationsView } from '@/features/recitations/RecitationsView';
import { QuickSearchModal } from '@/features/search/QuickSearchModal';
import { SettingsView } from '@/features/settings/SettingsView';
import { PwaPrompts } from '@/pwa/PwaPrompts';
import { PwaSplashScreen } from '@/pwa/PwaSplashScreen';
import { useAppStore } from '@/stores/useAppStore';

const QiblaModal = lazy(() => import('@/features/qibla/QiblaModal'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      refetchOnWindowFocus: false,
    },
  },
});

export function App() {
  const initFromStorage = useAppStore((s) => s.initFromStorage);
  const activeTab = useAppStore((s) => s.activeTab);
  const qiblaOpen = useAppStore((s) => s.qiblaOpen);
  const setSearchOpen = useAppStore((s) => s.setSearchOpen);
  const togglePlayPause = useAppStore((s) => s.togglePlayPause);
  const toggleMute = useAppStore((s) => s.toggleMute);
  const playNextSurah = useAppStore((s) => s.playNextSurah);
  const playPrevSurah = useAppStore((s) => s.playPrevSurah);

  useEffect(() => {
    initFromStorage();
  }, [initFromStorage]);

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
    <QueryClientProvider client={queryClient}>
      <AppShell>
        {activeTab === 'home' && <HomeView />}
        {activeTab === 'radio' && <RadioView />}
        {activeTab === 'favorites' && <RadioView favoritesOnly />}
        {activeTab === 'recitations' && <RecitationsView />}
        {activeTab === 'prayer' && <PrayerTimesView />}
        {activeTab === 'azkar' && <AzkarTasbeehView />}
        {activeTab === 'settings' && <SettingsView />}
      </AppShell>

      <QuickSearchModal />
      <FocusModeOverlay />
      <PwaPrompts />
      <PwaSplashScreen />
      {qiblaOpen && (
        <Suspense fallback={null}>
          <QiblaModal />
        </Suspense>
      )}
    </QueryClientProvider>
  );
}
