import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  BookOpen,
  Clock,
  Heart,
  Home,
  Menu,
  Moon,
  Pause,
  Play,
  Radio,
  Search,
  Settings,
  SkipBack,
  SkipForward,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { audioEngine } from '@/core/audio/audioEngine';
import { useAppStore } from '@/stores/useAppStore';
import type { AppTab } from '@/types/domain';
import { parseDeepLink } from '@/utils/deepLink';

interface AppShellProps {
  children: ReactNode;
}

const TELEGRAM_CHANNEL_URL = 'https://t.me/Quran_Live24h';

function TelegramIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 0 0-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.74-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .38z" />
    </svg>
  );
}

const NAV_ITEMS: ReadonlyArray<{ id: AppTab; label: string; icon: typeof Home }> = [
  { id: 'home', label: 'الرئيسية', icon: Home },
  { id: 'radio', label: 'الإذاعات', icon: Radio },
  { id: 'recitations', label: 'التلاوات', icon: BookOpen },
  { id: 'prayer', label: 'المواقيت', icon: Clock },
  { id: 'azkar', label: 'الأذكار', icon: Sparkles },
];

export function AppShell({ children }: AppShellProps) {
  const activeTab = useAppStore((s) => s.activeTab);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const setSearchOpen = useAppStore((s) => s.setSearchOpen);
  const theme = useAppStore((s) => s.theme);
  const setTheme = useAppStore((s) => s.setTheme);
  const playback = useAppStore((s) => s.playback);
  const togglePlayPause = useAppStore((s) => s.togglePlayPause);
  const playNextSurah = useAppStore((s) => s.playNextSurah);
  const playPrevSurah = useAppStore((s) => s.playPrevSurah);
  const mainPlayerVisible = useAppStore((s) => s.mainPlayerVisible);

  const stations = useAppStore((s) => s.stations);
  const worldwideStations = useAppStore((s) => s.worldwideStations);
  const activeStationId = useAppStore((s) => s.activeStationId);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isPopStateRef = useRef(false);
  const prevTabRef = useRef<AppTab>(activeTab);

  // Sync tab transitions with browser History so Android Back returns to previous tab/Home
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (isPopStateRef.current) {
      isPopStateRef.current = false;
      prevTabRef.current = activeTab;
      return;
    }
    if (prevTabRef.current === activeTab) return;
    prevTabRef.current = activeTab;

    const hashMap: Partial<Record<AppTab, string>> = {
      radio: '#radio',
      favorites: '#favorites',
      recitations: '#recitations',
      prayer: '#prayer',
      azkar: '#azkar',
      settings: '#settings',
    };
    const nextUrl = `${window.location.pathname}${window.location.search}${hashMap[activeTab] ?? ''}`;
    try {
      window.history.pushState({ tab: activeTab }, '', nextUrl);
    } catch {
      // Ignore restricted history APIs
    }
  }, [activeTab]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const isPlaying = playback.state === 'playing';
  const isBusy =
    playback.state === 'loading' ||
    playback.state === 'connecting' ||
    playback.state === 'buffering' ||
    playback.state === 'reconnecting' ||
    playback.state === 'switching-source';

  const showMiniPlayer =
    playback.mode !== null &&
    playback.state !== 'idle' &&
    !(activeTab === 'home' && mainPlayerVisible);

  useEffect(() => {
    const syncFromUrl = () => {
      const { tab, stationId } = parseDeepLink(window.location.search, window.location.hash);
      const nextTab: AppTab = tab ?? 'home';
      if (nextTab !== activeTab) {
        isPopStateRef.current = true;
        setActiveTab(nextTab);
      }
      if (stationId && stationId !== activeStationId) {
        const matched =
          stations.find((st) => st.id === stationId) ??
          worldwideStations.find((st) => st.id === stationId);
        if (matched) {
          audioEngine.selectStationPreview(matched);
          useAppStore.setState({ activeStationId: matched.id });
        }
      }
    };
    window.addEventListener('hashchange', syncFromUrl);
    window.addEventListener('popstate', syncFromUrl);
    return () => {
      window.removeEventListener('hashchange', syncFromUrl);
      window.removeEventListener('popstate', syncFromUrl);
    };
  }, [activeStationId, activeTab, setActiveTab, stations, worldwideStations]);

  return (
    <div className="min-h-dvh flex flex-col lg:flex-row">
      <a href="#mainContent" className="skip-link">
        تخطّي إلى المحتوى الرئيسي
      </a>

      {/* Desktop Sidebar */}
      <aside
        className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-dvh border-e border-[var(--color-separator)] bg-[var(--color-surface)]/80 backdrop-blur-md p-4 gap-4"
        aria-label="التنقل الرئيسي"
      >
        <div className="flex items-center gap-3 px-2 py-2">
          <div className="w-10 h-10 rounded-full bg-[var(--color-primary-dim)] border border-[var(--color-border)] flex items-center justify-center shrink-0">
            <img src="./icon-simple.svg" alt="" className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <div className="font-display font-bold text-base text-[var(--color-text-primary)] truncate">
              القرآن الكريم مباشر
            </div>
            <div className="text-xs font-semibold text-[var(--color-text-secondary)]">
              الإصدار ٧٫٢٫١
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-[var(--color-bg-secondary)] border border-[var(--color-separator)] text-sm text-[var(--color-text-secondary)] hover:border-[var(--color-primary)] transition-colors"
          aria-label="بحث سريع"
        >
          <span className="flex items-center gap-2">
            <Search className="w-4 h-4 text-[var(--color-primary)]" />
            <span>بحث سريع...</span>
          </span>
          <kbd className="text-xs px-1.5 py-0.5 rounded bg-[var(--color-surface)] border border-[var(--color-separator)] text-[var(--color-text-muted)]">
            /
          </kbd>
        </button>

        <nav className="flex flex-col gap-1 flex-1" aria-label="الأقسام">
          {[
            ...NAV_ITEMS,
            { id: 'favorites' as AppTab, label: 'المفضلة', icon: Heart },
            { id: 'settings' as AppTab, label: 'الإعدادات', icon: Settings },
          ].map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`min-h-[44px] flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                  active
                    ? 'bg-[var(--color-primary-dim)] text-[var(--color-primary)] border border-[var(--color-border)]'
                    : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-primary-dim)]/50 hover:text-[var(--color-text-primary)] border border-transparent'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex flex-col gap-2">
          <a
            href={TELEGRAM_CHANNEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] flex items-center justify-between px-3 py-2.5 rounded-xl bg-[var(--color-primary-dim)]/60 border border-[var(--color-border)] text-sm font-semibold text-[var(--color-primary)] hover:bg-[var(--color-primary-dim)] transition-colors"
            aria-label="قناة القرآن الكريم مباشر على تيليجرام"
          >
            <span className="flex items-center gap-2">
              <TelegramIcon className="w-4 h-4 shrink-0" />
              <span>قناة تيليجرام</span>
            </span>
          </a>

          <button
            type="button"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark', 'manual')}
            className="min-h-[44px] flex items-center justify-between px-3 py-2.5 rounded-xl border border-[var(--color-separator)] text-sm font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] hover:border-[var(--color-border)] transition-colors"
          >
            <span className="flex items-center gap-2">
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              <span>{theme === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي'}</span>
            </span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile/Tablet Header (never clips brand title on 360px phones) */}
        <header className="lg:hidden sticky top-0 z-[var(--z-header)] bg-[var(--color-bg)]/90 backdrop-blur-md border-b border-[var(--color-separator)] px-2 sm:px-4 py-2 flex items-center justify-between gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="min-h-[44px] flex items-center gap-2 min-w-0 text-start shrink-0"
          >
            <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[var(--color-primary-dim)] border border-[var(--color-border)] flex items-center justify-center shrink-0">
              <img src="./icon-simple.svg" alt="" className="w-5 h-5" />
            </span>
            <span className="font-display font-bold text-sm sm:text-base text-[var(--color-text-primary)] whitespace-nowrap">
              القرآن الكريم مباشر
            </span>
          </button>

          <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="touch-target flex items-center justify-center rounded-full text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] hover:bg-[var(--color-primary-dim)]"
              aria-label="بحث سريع"
            >
              <Search className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark', 'manual')}
              className="touch-target flex items-center justify-center rounded-full text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] hover:bg-[var(--color-primary-dim)]"
              aria-label={theme === 'dark' ? 'تبديل إلى الوضع النهاري' : 'تبديل إلى الوضع الليلي'}
            >
              {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
            <a
              href={TELEGRAM_CHANNEL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="touch-target flex items-center justify-center rounded-full text-[var(--color-primary)] hover:bg-[var(--color-primary-dim)] transition-colors"
              aria-label="قناة القرآن الكريم مباشر على تيليجرام"
              title="قناة تيليجرام @Quran_Live24h"
            >
              <TelegramIcon className="w-5 h-5" />
            </a>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label="المزيد"
              className="touch-target flex items-center justify-center rounded-full text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] hover:bg-[var(--color-primary-dim)]"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </header>

        {/* Mobile Secondary Menu Sheet with Backdrop */}
        {mobileMenuOpen && (
          <>
            <div
              className="lg:hidden fixed inset-0 z-[var(--z-menu)]"
              aria-hidden="true"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="lg:hidden fixed inset-x-0 top-[60px] z-[var(--z-menu)] mx-4 p-2 surface-elevated flex flex-col gap-1">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('favorites');
                  setMobileMenuOpen(false);
                }}
                className="flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-semibold text-[var(--color-text-primary)] hover:bg-[var(--color-primary-dim)]"
              >
                <Heart className="w-4 h-4 text-[var(--color-primary)]" />
                <span>المفضلة</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('settings');
                  setMobileMenuOpen(false);
                }}
                className="flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-semibold text-[var(--color-text-primary)] hover:bg-[var(--color-primary-dim)]"
              >
                <Settings className="w-4 h-4 text-[var(--color-primary)]" />
                <span>الإعدادات</span>
              </button>
            </div>
          </>
        )}

        <main
          id="mainContent"
          className={`flex-1 w-full max-w-4xl mx-auto px-3 sm:px-6 py-4 sm:py-6 ${
            showMiniPlayer ? 'pb-40 lg:pb-24' : 'pb-24 lg:pb-8'
          }`}
        >
          {children}
          <footer className="mt-6 pt-4 border-t border-[var(--color-separator)] flex justify-center">
            <a
              href="https://www.linkedin.com/in/k5aloood"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="خالد سامح على لينكدإن"
              className="group touch-target inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-[var(--color-surface)] border border-[var(--color-border)] hover:border-[var(--color-primary)] hover:bg-[var(--color-primary-dim)]/60 transition-colors"
            >
              <span
                className="w-6 h-6 rounded-md bg-[var(--color-primary-dim)] border border-[var(--color-border)] group-hover:border-[var(--color-primary)] flex items-center justify-center text-[var(--color-primary)] transition-colors"
                aria-hidden="true"
              >
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="currentColor">
                  <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                </svg>
              </span>
              <span className="font-display font-bold text-base text-[var(--color-text-primary)] group-hover:text-[var(--color-primary)] transition-colors leading-none">
                خالد سامح
              </span>
            </a>
          </footer>
        </main>
      </div>

      {/* Persistent Mini Player */}
      {showMiniPlayer && (
        <div
          className="fixed inset-x-0 bottom-[calc(4.25rem+env(safe-area-inset-bottom,0px))] lg:bottom-4 lg:inset-x-auto lg:end-6 lg:w-96 z-[var(--z-player)] px-3 lg:px-0"
          role="region"
          aria-label="المشغل المصغر"
        >
          <div className="surface-elevated px-3.5 py-2.5 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setActiveTab(playback.mode === 'recitation' ? 'recitations' : 'radio')}
              className="flex items-center gap-3 min-w-0 flex-1 text-start"
            >
              <span className="w-9 h-9 rounded-full bg-[var(--color-primary-dim)] border border-[var(--color-border)] flex items-center justify-center shrink-0">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    playback.state === 'error' || playback.state === 'offline'
                      ? 'bg-[var(--color-error)]'
                      : 'bg-[var(--color-primary)]'
                  }`}
                />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold text-[var(--color-text-primary)] truncate">
                  {playback.title}
                </span>
                <span className="block text-xs text-[var(--color-text-secondary)] truncate">
                  {playback.errorMessage
                    ? playback.errorMessage
                    : isBusy
                      ? 'جاري الاتصال...'
                      : playback.subtitle}
                </span>
              </span>
            </button>

            <div className="flex items-center gap-1 shrink-0">
              {playback.mode === 'recitation' && (
                <button
                  type="button"
                  onClick={playPrevSurah}
                  className="touch-target flex items-center justify-center rounded-full text-[var(--color-text-secondary)] hover:text-[var(--color-primary)]"
                  aria-label="السورة السابقة"
                >
                  <SkipForward className="w-4 h-4" />
                </button>
              )}

              <button
                type="button"
                onClick={togglePlayPause}
                className="w-10 h-10 rounded-full bg-[var(--color-primary)] text-[var(--color-primary-contrast)] flex items-center justify-center shadow-sm hover:opacity-95"
                aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>

              {playback.mode === 'recitation' && (
                <button
                  type="button"
                  onClick={playNextSurah}
                  className="touch-target flex items-center justify-center rounded-full text-[var(--color-text-secondary)] hover:text-[var(--color-primary)]"
                  aria-label="السورة التالية"
                >
                  <SkipBack className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation (5 items matching V6) */}
      <nav
        id="bnav"
        className="lg:hidden fixed bottom-0 inset-x-0 z-[var(--z-nav)] bg-[var(--color-surface)]/95 backdrop-blur-md border-t border-[var(--color-separator)] px-1 pb-[env(safe-area-inset-bottom,0px)]"
        aria-label="التنقل السفلي"
      >
        <div className="grid grid-cols-5 h-16">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`bnav-item flex flex-col items-center justify-center gap-0.5 text-xs font-semibold transition-colors ${
                  active ? 'text-[var(--color-primary)]' : 'text-[var(--color-text-muted)]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="leading-normal whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
