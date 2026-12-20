import { useEffect, useState, type MouseEvent, type ReactNode } from 'react';
import {
  BarChart3,
  BookMarked,
  BookOpen,
  BookText,
  Calendar,
  Car,
  Clock,
  Download,
  Heart,
  History,
  Home,
  Info,
  ListMusic,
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
import { APP_VERSION_AR } from '@/data/constants';
import { parseRoute } from '@/routing/routeRegistry';
import { useAppStore } from '@/stores/useAppStore';
import type { AppTab } from '@/types/domain';
import { buildTabHref } from '@/utils/reciterSlugs';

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

const SIDEBAR_EXTRA_ITEMS: ReadonlyArray<{ id: AppTab; label: string; icon: typeof Home }> = [
  { id: 'mushaf', label: 'المصحف الشريف', icon: BookText },
  { id: 'khatma', label: 'الختمة اليومية', icon: BookMarked },
  { id: 'calendar', label: 'التقويم الهجري', icon: Calendar },
  { id: 'downloads', label: 'التنزيلات', icon: Download },
  { id: 'playlists', label: 'قوائم التشغيل', icon: ListMusic },
  { id: 'history', label: 'سجل الاستماع', icon: History },
  { id: 'favorites', label: 'المفضلة', icon: Heart },
  { id: 'stats', label: 'إحصاءاتي', icon: BarChart3 },
  { id: 'car', label: 'وضع السيارة', icon: Car },
  { id: 'settings', label: 'الإعدادات', icon: Settings },
];

export function AppShell({ children }: AppShellProps) {
  const activeTab = useAppStore((s) => s.activeTab);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const setSearchOpen = useAppStore((s) => s.setSearchOpen);
  const theme = useAppStore((s) => s.theme);
  const setTheme = useAppStore((s) => s.setTheme);
  const playback = useAppStore((s) => s.playback);
  const mainPlayerVisible = useAppStore((s) => s.mainPlayerVisible);
  const toastMessage = useAppStore((s) => s.toastMessage);
  const togglePlayPause = useAppStore((s) => s.togglePlayPause);
  const playNextSurah = useAppStore((s) => s.playNextSurah);
  const playPrevSurah = useAppStore((s) => s.playPrevSurah);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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

  // Hide mini player when main player controls are visible on Home
  const showMiniPlayer =
    playback.mode !== null &&
    playback.state !== 'idle' &&
    !(activeTab === 'home' && mainPlayerVisible);

  useEffect(() => {
    const syncFromUrl = () => {
      const s = useAppStore.getState();
      // Close open modal/overlay first on browser Back rather than abruptly exiting the view
      if (mobileMenuOpen) {
        setMobileMenuOpen(false);
      }
      const parsed = parseRoute(
        window.location.pathname,
        window.location.search,
        window.location.hash,
      );
      if (parsed.unknownPath) {
        s.setActiveTab('not-found', { skipUrl: true });
      } else if (parsed.tab && parsed.tab !== s.activeTab) {
        s.setActiveTab(parsed.tab, { skipUrl: true });
      } else if (!parsed.tab && s.activeTab !== 'home') {
        s.setActiveTab('home', { skipUrl: true });
      }
      if (parsed.azkarPeriod) {
        s.setActiveAzkarPeriod(parsed.azkarPeriod);
      }
      if (parsed.focusTasbih) {
        s.setFocusTasbih(true);
      }
      s.setQiblaOpen(parsed.openQibla);
      if (parsed.reciterSlug) {
        s.setPendingReciterSlug(parsed.reciterSlug);
      }
      if (parsed.tab === 'mushaf' && (parsed.surahNumber || parsed.verseNumber)) {
        s.requestMushafAyahNavigation(parsed.surahNumber ?? 1, parsed.verseNumber ?? 1, 'url');
      }
      if (parsed.stationId && parsed.stationId !== s.activeStationId) {
        const matched =
          s.stations.find((st) => st.id === parsed.stationId) ??
          s.worldwideStations.find((st) => st.id === parsed.stationId);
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
  }, [mobileMenuOpen]);

  const handleNavClick = (e: MouseEvent<HTMLAnchorElement>, tab: AppTab, after?: () => void) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    setActiveTab(tab);
    after?.();
  };

  return (
    <div className="min-h-dvh flex flex-col lg:flex-row">
      <a href="#mainContent" className="skip-link">
        تخطّي إلى المحتوى الرئيسي
      </a>

      {/* Desktop Sidebar */}
      <aside
        className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-dvh border-e border-[var(--color-separator)] bg-[var(--color-surface)]/90 backdrop-blur-md p-4 gap-3 overflow-y-auto"
        aria-label="التنقل الرئيسي"
      >
        <a
          href="/"
          onClick={(e) => handleNavClick(e, 'home')}
          className="flex items-center gap-3 px-2 py-2 text-start rounded-xl hover:bg-[var(--color-primary-dim)]/40 transition-colors"
        >
          <div className="w-10 h-10 rounded-full bg-[var(--color-primary-dim)] border border-[var(--color-border)] flex items-center justify-center shrink-0">
            <img src="/icon-simple.svg" alt="" width={24} height={24} className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <div className="font-display font-bold text-base text-[var(--color-text-primary)] truncate">
              القرآن الكريم مباشر
            </div>
            <div className="text-xs font-semibold text-[var(--color-text-secondary)]">
              الإصدار {APP_VERSION_AR}
            </div>
          </div>
        </a>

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
          {[...NAV_ITEMS, ...SIDEBAR_EXTRA_ITEMS].map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <a
                key={item.id}
                href={buildTabHref(item.id)}
                onClick={(e) => handleNavClick(e, item.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-semibold transition-colors ${
                  active
                    ? 'bg-[var(--color-primary-dim)] text-[var(--color-primary)] border border-[var(--color-border)]'
                    : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-primary-dim)]/50 hover:text-[var(--color-text-primary)] border border-transparent'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </a>
            );
          })}
        </nav>

        <div className="flex flex-col gap-2 pt-2 border-t border-[var(--color-separator)]">
          <a
            href={TELEGRAM_CHANNEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between px-3 py-2 rounded-xl bg-[var(--color-primary-dim)]/60 border border-[var(--color-border)] text-sm font-semibold text-[var(--color-primary)] hover:bg-[var(--color-primary-dim)] transition-colors"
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
            className="flex items-center justify-between px-3 py-2 rounded-xl border border-[var(--color-separator)] text-sm font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] hover:border-[var(--color-border)] transition-colors"
          >
            <span className="flex items-center gap-2">
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              <span>{theme === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي'}</span>
            </span>
          </button>

          <div className="flex flex-wrap gap-x-2.5 gap-y-1 px-1 pt-1 text-[11px] text-[var(--color-text-muted)]">
            <a
              href="/about/"
              onClick={(e) => handleNavClick(e, 'about')}
              className="hover:text-[var(--color-primary)]"
            >
              من نحن
            </a>
            <a
              href="/privacy/"
              onClick={(e) => handleNavClick(e, 'privacy')}
              className="hover:text-[var(--color-primary)]"
            >
              الخصوصية
            </a>
            <a
              href="/sources/"
              onClick={(e) => handleNavClick(e, 'sources')}
              className="hover:text-[var(--color-primary)]"
            >
              المصادر
            </a>
            <a
              href="/faq/"
              onClick={(e) => handleNavClick(e, 'faq')}
              className="hover:text-[var(--color-primary)]"
            >
              الأسئلة
            </a>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile/Tablet Header */}
        <header className="lg:hidden sticky top-0 z-[var(--z-header)] bg-[var(--color-bg)]/95 backdrop-blur-md border-b border-[var(--color-separator)] px-3 py-2 flex items-center justify-between gap-2">
          <a
            href="/"
            onClick={(e) => handleNavClick(e, 'home')}
            className="min-h-[44px] flex items-center gap-2 min-w-0 text-start"
          >
            <span className="w-9 h-9 rounded-full bg-[var(--color-primary-dim)] border border-[var(--color-border)] flex items-center justify-center shrink-0">
              <img src="/icon-simple.svg" alt="" width={20} height={20} className="w-5 h-5" />
            </span>
            <span className="font-display font-bold text-base text-[var(--color-text-primary)] leading-snug whitespace-nowrap sm:hidden">
              القرآن مباشر
            </span>
            <span className="hidden sm:inline font-display font-bold text-base text-[var(--color-text-primary)] leading-snug truncate">
              القرآن الكريم مباشر
            </span>
          </a>

          <div className="flex items-center gap-1">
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
              className="lg:hidden fixed inset-0 z-[var(--z-menu)] bg-black/40"
              aria-hidden="true"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="lg:hidden fixed inset-x-0 top-[62px] z-[var(--z-menu)] mx-3 p-2.5 surface-elevated grid grid-cols-2 gap-1 max-h-[75dvh] overflow-y-auto">
              {[
                ...SIDEBAR_EXTRA_ITEMS,
                { id: 'about' as AppTab, label: 'من نحن', icon: Info },
                { id: 'privacy' as AppTab, label: 'سياسة الخصوصية', icon: Info },
                { id: 'sources' as AppTab, label: 'مصادر المحتوى', icon: Info },
                { id: 'faq' as AppTab, label: 'الأسئلة الشائعة', icon: Info },
                { id: 'contact' as AppTab, label: 'تواصل معنا', icon: Info },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <a
                    key={item.id}
                    href={buildTabHref(item.id)}
                    onClick={(e) => handleNavClick(e, item.id, () => setMobileMenuOpen(false))}
                    className="flex items-center gap-2.5 px-3 py-3 rounded-xl text-xs font-bold text-[var(--color-text-primary)] hover:bg-[var(--color-primary-dim)] text-start"
                  >
                    <Icon className="w-4 h-4 text-[var(--color-primary)] shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </a>
                );
              })}
            </div>
          </>
        )}

        <main
          id="mainContent"
          className={`flex-1 w-full max-w-4xl mx-auto px-3 sm:px-6 py-4 sm:py-6 ${
            showMiniPlayer ? 'pb-44 lg:pb-24' : 'pb-24 lg:pb-8'
          }`}
        >
          {children}
        </main>
      </div>

      {/* Transient Arabic Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom,0px))] lg:bottom-6 inset-x-4 sm:inset-x-auto sm:start-6 z-[var(--z-toast-temp)] surface-elevated px-4 py-2.5 text-xs font-bold text-[var(--color-text-primary)] border-[var(--color-primary)]/40 text-center"
        >
          {toastMessage}
        </div>
      )}

      {/* Persistent Floating Mini Player (hidden when main player is visible on Home) */}
      {showMiniPlayer && (
        <div
          className="fixed inset-x-0 bottom-[calc(4.25rem+env(safe-area-inset-bottom,0px))] lg:bottom-4 lg:inset-x-auto lg:end-6 lg:w-96 z-[var(--z-player)] px-3 lg:px-0 transition-transform duration-200"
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

      {/* Mobile Bottom Navigation */}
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
              <a
                key={item.id}
                href={buildTabHref(item.id)}
                onClick={(e) => handleNavClick(e, item.id)}
                aria-current={active ? 'page' : undefined}
                className={`bnav-item flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
                  active ? 'text-[var(--color-primary)]' : 'text-[var(--color-text-muted)]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="truncate max-w-full px-1">{item.label}</span>
              </a>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
