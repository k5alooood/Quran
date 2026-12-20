import { useEffect, useMemo, useState } from 'react';
import {
  BookMarked,
  BookOpen,
  BookText,
  Calendar,
  Car,
  ChevronLeft,
  Compass,
  Download,
  Heart,
  History,
  ListMusic,
  MapPin,
  Radio,
  Sparkles,
  Sunrise,
} from 'lucide-react';
import { NowPlayingCard } from '@/components/player/NowPlayingCard';
import { audioEngine } from '@/core/audio/audioEngine';
import {
  detectGpsLocation,
  detectLocation,
  isLocationUnresolved,
} from '@/services/locationService';
import {
  calculatePrayerSchedule,
  formatCityDates,
  getNextPrayer,
  getPrayerDisplayName,
  getSunriseInfo,
} from '@/services/prayerService';
import { useAppStore } from '@/stores/useAppStore';
import type { LocationData, PrayerSchedule } from '@/types/domain';
import { formatCountdownWordsAr, toArabicDigits } from '@/utils/arabic';

function NextPrayerQuickChip({
  schedule,
  location,
  onOpenPrayer,
  onLocateGps,
}: {
  schedule: PrayerSchedule | null;
  location: LocationData | null;
  onOpenPrayer: () => void;
  onLocateGps: () => void;
}) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const tick = () => setNowMs(Date.now());
    let id = window.setInterval(tick, 10000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        tick();
        window.clearInterval(id);
        id = window.setInterval(tick, 10000);
      } else {
        window.clearInterval(id);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const nextPrayer = useMemo(() => {
    if (!schedule || !location) return null;
    return getNextPrayer(schedule, nowMs, location);
  }, [schedule, location, nowMs]);

  const sunriseInfo = useMemo(() => {
    if (!schedule) return null;
    return getSunriseInfo(schedule, nowMs);
  }, [schedule, nowMs]);

  if (!location || isLocationUnresolved(location)) {
    return (
      <div className="surface-card px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <MapPin className="w-4 h-4 text-[var(--color-primary)] mt-0.5 shrink-0" />
          <div className="text-xs leading-relaxed">
            <div className="font-bold text-[var(--color-text-primary)]">تعذر تحديد موقعك</div>
            <div className="text-[var(--color-text-muted)]">
              يرجى اختيار مدينتك لعرض مواقيت الصلاة بدقة
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onLocateGps}
            className="touch-target px-3.5 rounded-full bg-[var(--color-primary)] text-[var(--color-primary-contrast)] text-xs font-bold"
          >
            تحديد موقعي
          </button>
          <button
            type="button"
            onClick={onOpenPrayer}
            className="touch-target px-3.5 rounded-full border border-[var(--color-border)] text-xs font-bold text-[var(--color-primary)]"
          >
            اختيار المدينة
          </button>
        </div>
      </div>
    );
  }

  if (!nextPrayer) return null;

  return (
    <button
      type="button"
      onClick={onOpenPrayer}
      className="w-full surface-card px-4 py-3.5 flex items-center justify-between gap-3 hover:border-[var(--color-primary)] transition-colors text-start"
    >
      <div className="min-w-0 space-y-0.5">
        <div className="text-xs text-[var(--color-text-muted)]">
          الصلاة القادمة · {location.city}
        </div>
        <div className="font-display font-bold text-lg text-[var(--color-text-primary)]">
          {getPrayerDisplayName(nextPrayer.prayer, location.timezone, new Date(nowMs))} —{' '}
          <span className="text-[var(--color-primary)] tabular-nums">
            {toArabicDigits(nextPrayer.prayer.timeStr)}
          </span>
        </div>
        {sunriseInfo && !sunriseInfo.isPast && (
          <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--color-text-muted)]">
            <Sunrise className="w-3.5 h-3.5 text-[var(--color-primary)]" />
            <span className="tabular-nums">
              الشروق — {toArabicDigits(sunriseInfo.sunrise.timeStr)}
            </span>
          </div>
        )}
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <span className="text-sm font-extrabold text-[var(--color-primary)] tabular-nums">
          {formatCountdownWordsAr(nextPrayer.remainingMs)}
        </span>
        <ChevronLeft className="w-4 h-4 text-[var(--color-text-muted)]" />
      </div>
    </button>
  );
}

export function HomeView() {
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const setQiblaOpen = useAppStore((s) => s.setQiblaOpen);
  const stations = useAppStore((s) => s.stations);
  const worldwideStations = useAppStore((s) => s.worldwideStations);
  const favorites = useAppStore((s) => s.favorites);
  const history = useAppStore((s) => s.history);
  const mushafPosition = useAppStore((s) => s.mushafPosition);
  const requestMushafAyahNavigation = useAppStore((s) => s.requestMushafAyahNavigation);
  const playStation = useAppStore((s) => s.playStation);
  const location = useAppStore((s) => s.location);
  const setLocation = useAppStore((s) => s.setLocation);
  const madhab = useAppStore((s) => s.madhab);
  const showToast = useAppStore((s) => s.showToast);

  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!location) {
      // Only checks local cache unless user explicitly opted into IP estimation
      void detectLocation().then(setLocation);
    }
  }, [location, setLocation]);

  useEffect(() => {
    const syncNow = () => setNowMs(Date.now());
    const id = window.setInterval(syncNow, 30_000);
    document.addEventListener('visibilitychange', syncNow);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', syncNow);
    };
  }, []);

  const displayTimezone = location?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  const currentMoment = useMemo(() => new Date(nowMs), [nowMs]);

  const { hijriStr, gregStr, dayStr } = useMemo(
    () => formatCityDates(currentMoment, displayTimezone),
    [currentMoment, displayTimezone],
  );

  const schedule = useMemo(() => {
    if (!location) return null;
    // Derive prayer schedule directly from the current instant in the city's IANA timezone
    return calculatePrayerSchedule(location, madhab, currentMoment);
  }, [location, madhab, currentMoment]);

  const favoriteStations = useMemo(() => {
    if (favorites.length === 0) return [];
    const pool = [...stations, ...worldwideStations];
    return favorites
      .map((id) => pool.find((st) => st.id === id))
      .filter((st): st is (typeof stations)[number] => Boolean(st))
      .slice(0, 4);
  }, [favorites, stations, worldwideStations]);

  const recentItems = useMemo(() => history.slice(0, 3), [history]);

  const handleGpsLocate = async () => {
    try {
      const loc = await detectGpsLocation();
      setLocation(loc);
      showToast(`تم تحديد موقعك: ${loc.city}`);
    } catch {
      setActiveTab('prayer');
      showToast('اختر مدينتك يدويًا من صفحة المواقيت');
    }
  };

  return (
    <div className="space-y-4">
      {/* 1. Compact Header Banner (no 360px clipping, direct Mushaf & Qibla shortcuts) */}
      <section className="surface-card px-4 py-3.5 sm:px-5 sm:py-4 flex items-center justify-between gap-3 flex-wrap">
        <div className="space-y-1 min-w-0">
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-[var(--color-text-primary)] leading-relaxed">
            القرآن الكريم مباشر
          </h1>
          <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
            {dayStr} — {hijriStr ? `${hijriStr} · ${gregStr}` : gregStr}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={() => setActiveTab('mushaf')}
            className="touch-target px-3 py-1.5 rounded-full bg-[var(--color-primary-dim)] border border-[var(--color-border)] text-xs font-bold text-[var(--color-primary)] inline-flex items-center gap-1.5"
          >
            <BookText className="w-3.5 h-3.5" />
            <span>المصحف</span>
          </button>
          <button
            type="button"
            onClick={() => setQiblaOpen(true)}
            className="touch-target px-3 py-1.5 rounded-full border border-[var(--color-separator)] text-xs font-bold text-[var(--color-text-secondary)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] inline-flex items-center gap-1.5"
          >
            <Compass className="w-3.5 h-3.5 text-[var(--color-primary)]" />
            <span>القبلة</span>
          </button>
        </div>
      </section>

      {/* Continue Reading / Listening smart prompt (only when user has real progress) */}
      {((mushafPosition.pageNumber && mushafPosition.pageNumber > 1) || recentItems[0]) && (
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-2.5" aria-label="متابعة التقدم">
          {recentItems[0] && (
            <button
              type="button"
              onClick={() => {
                const item = recentItems[0]!;
                if (item.type === 'radio' && item.stationId) {
                  const st =
                    stations.find((x) => x.id === item.stationId) ??
                    worldwideStations.find((x) => x.id === item.stationId);
                  if (st) playStation(st);
                } else if (item.type === 'recitation' && item.audioUrl && item.surahNumber) {
                  void audioEngine.playRecitation(
                    {
                      reciterId: item.reciterId ?? 0,
                      reciterName: item.reciterName ?? item.subtitle,
                      riwayahId: item.riwayahId ?? 1,
                      moshafId: item.moshafId ?? 0,
                      surahNumber: item.surahNumber,
                      surahName: item.title.replace(/^سورة\s+/, ''),
                      audioUrl: item.audioUrl,
                    },
                    item.positionSec ?? 0,
                  );
                }
              }}
              className="surface-card px-4 py-3 flex items-center justify-between gap-2 text-start hover:border-[var(--color-primary)] transition-colors"
            >
              <span className="min-w-0">
                <span className="block text-[11px] font-bold text-[var(--color-primary)]">
                  متابعة الاستماع
                </span>
                <span className="block text-sm font-bold text-[var(--color-text-primary)] truncate">
                  {recentItems[0].title}
                </span>
              </span>
              <Radio className="w-4 h-4 text-[var(--color-primary)] shrink-0" />
            </button>
          )}
          {mushafPosition.pageNumber && mushafPosition.pageNumber > 1 && (
            <button
              type="button"
              onClick={() =>
                requestMushafAyahNavigation(
                  mushafPosition.chapterNumber,
                  mushafPosition.verseNumber,
                  'history',
                )
              }
              className="surface-card px-4 py-3 flex items-center justify-between gap-2 text-start hover:border-[var(--color-primary)] transition-colors"
            >
              <span className="min-w-0">
                <span className="block text-[11px] font-bold text-[var(--color-primary)]">
                  متابعة القراءة
                </span>
                <span className="block text-sm font-bold text-[var(--color-text-primary)] truncate">
                  صفحة {toArabicDigits(mushafPosition.pageNumber)} · آية{' '}
                  {toArabicDigits(mushafPosition.verseNumber)}
                </span>
              </span>
              <BookText className="w-4 h-4 text-[var(--color-primary)] shrink-0" />
            </button>
          )}
        </section>
      )}

      {/* 2. Main Audio Player */}
      <NowPlayingCard />

      {/* 3. Next Obligatory Prayer (Sunrise shown separately) */}
      <NextPrayerQuickChip
        schedule={schedule}
        location={location}
        onOpenPrayer={() => setActiveTab('prayer')}
        onLocateGps={() => void handleGpsLocate()}
      />

      {/* 4. Recently Played (only when data exists) */}
      {recentItems.length > 0 && (
        <section className="surface-card p-4 sm:p-5 space-y-3" aria-label="آخر ما استمعت إليه">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg text-[var(--color-primary)] flex items-center gap-2">
              <History className="w-4 h-4" />
              <span>آخر ما استمعت إليه</span>
            </h2>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className="touch-target inline-flex items-center px-2 text-xs font-bold text-[var(--color-primary)] hover:underline"
            >
              السجل
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {recentItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.type === 'radio' && item.stationId) {
                    const st =
                      stations.find((x) => x.id === item.stationId) ??
                      worldwideStations.find((x) => x.id === item.stationId);
                    if (st) playStation(st);
                  } else if (item.type === 'recitation' && item.audioUrl && item.surahNumber) {
                    void audioEngine.playRecitation(
                      {
                        reciterId: item.reciterId ?? 0,
                        reciterName: item.reciterName ?? item.subtitle,
                        riwayahId: item.riwayahId ?? 1,
                        moshafId: item.moshafId ?? 0,
                        surahNumber: item.surahNumber,
                        surahName: item.title.replace(/^سورة\s+/, ''),
                        audioUrl: item.audioUrl,
                      },
                      item.positionSec ?? 0,
                    );
                  }
                }}
                className="flex flex-col gap-0.5 p-3 rounded-2xl bg-[var(--color-bg-secondary)]/70 border border-[var(--color-separator)] hover:border-[var(--color-primary)] text-start transition-colors"
              >
                <span className="text-sm font-bold text-[var(--color-text-primary)] truncate">
                  {item.title}
                </span>
                <span className="text-xs text-[var(--color-text-muted)] truncate">
                  {item.type === 'recitation' && item.positionSec && item.positionSec > 5
                    ? `متابعة من حيث توقفت · ${item.subtitle}`
                    : item.subtitle}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 5. Favorite Stations (only when data exists) */}
      {favoriteStations.length > 0 && (
        <section className="surface-card p-4 sm:p-5 space-y-3" aria-label="إذاعاتك المفضلة">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg text-[var(--color-primary)] flex items-center gap-2">
              <Heart className="w-4 h-4" />
              <span>إذاعاتك المفضلة</span>
            </h2>
            <button
              type="button"
              onClick={() => setActiveTab('favorites')}
              className="touch-target inline-flex items-center px-2 text-xs font-bold text-[var(--color-primary)] hover:underline"
            >
              عرض الكل
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {favoriteStations.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => playStation(st)}
                className="flex items-center gap-3 p-3 rounded-2xl bg-[var(--color-bg-secondary)]/70 border border-[var(--color-separator)] hover:border-[var(--color-primary)] text-start transition-colors"
              >
                <span className="w-9 h-9 rounded-full bg-[var(--color-primary-dim)] border border-[var(--color-border)] flex items-center justify-center text-base shrink-0">
                  {st.country}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-[var(--color-text-primary)] truncate">
                    {st.name}
                  </span>
                  <span className="block text-xs text-[var(--color-text-muted)]">{st.cat}</span>
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 6. Featured Stations */}
      <section className="surface-card p-4 sm:p-5 space-y-3" aria-label="إذاعات مختارة">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-lg text-[var(--color-primary)] flex items-center gap-2">
            <Radio className="w-4 h-4" />
            <span>إذاعات مختارة</span>
          </h2>
          <button
            type="button"
            onClick={() => setActiveTab('radio')}
            className="touch-target inline-flex items-center px-2 text-xs font-bold text-[var(--color-primary)] hover:underline"
          >
            عرض الكل
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {stations.slice(0, 4).map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => playStation(st)}
              className="flex items-center gap-3 p-3 rounded-2xl bg-[var(--color-bg-secondary)]/70 border border-[var(--color-separator)] hover:border-[var(--color-primary)] text-start transition-colors"
            >
              <span className="w-9 h-9 rounded-full bg-[var(--color-primary-dim)] border border-[var(--color-border)] flex items-center justify-center text-base shrink-0">
                {st.country}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold text-[var(--color-text-primary)] truncate">
                  {st.name}
                </span>
                <span className="block text-xs text-[var(--color-text-muted)]">{st.cat}</span>
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* 7. Daily Worship Tools */}
      <section aria-label="أدواتك اليومية" className="space-y-2.5">
        <h2 className="font-display font-bold text-lg text-[var(--color-primary)] px-1">
          أدواتك اليومية
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => setActiveTab('mushaf')}
            className="surface-card p-3.5 flex flex-col items-center justify-center gap-1.5 hover:border-[var(--color-primary)] transition-colors"
          >
            <BookText className="w-5 h-5 text-[var(--color-primary)]" />
            <span className="text-xs font-bold text-[var(--color-text-primary)]">
              المصحف الشريف
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('recitations')}
            className="surface-card p-3.5 flex flex-col items-center justify-center gap-1.5 hover:border-[var(--color-primary)] transition-colors"
          >
            <BookOpen className="w-5 h-5 text-[var(--color-primary)]" />
            <span className="text-xs font-bold text-[var(--color-text-primary)]">أشهر القرّاء</span>
          </button>
          <button
            type="button"
            onClick={() => setQiblaOpen(true)}
            className="surface-card p-3.5 flex flex-col items-center justify-center gap-1.5 hover:border-[var(--color-primary)] transition-colors"
          >
            <Compass className="w-5 h-5 text-[var(--color-primary)]" />
            <span className="text-xs font-bold text-[var(--color-text-primary)]">بوصلة القبلة</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('azkar')}
            className="surface-card p-3.5 flex flex-col items-center justify-center gap-1.5 hover:border-[var(--color-primary)] transition-colors"
          >
            <Sparkles className="w-5 h-5 text-[var(--color-primary)]" />
            <span className="text-xs font-bold text-[var(--color-text-primary)]">
              الأذكار والسبحة
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('playlists')}
            className="surface-card p-3.5 flex flex-col items-center justify-center gap-1.5 hover:border-[var(--color-primary)] transition-colors"
          >
            <ListMusic className="w-5 h-5 text-[var(--color-primary)]" />
            <span className="text-xs font-bold text-[var(--color-text-primary)]">
              قوائم التشغيل
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('khatma')}
            className="surface-card p-3.5 flex flex-col items-center justify-center gap-1.5 hover:border-[var(--color-primary)] transition-colors"
          >
            <BookMarked className="w-5 h-5 text-[var(--color-primary)]" />
            <span className="text-xs font-bold text-[var(--color-text-primary)]">
              الختمة اليومية
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('calendar')}
            className="surface-card p-3.5 flex flex-col items-center justify-center gap-1.5 hover:border-[var(--color-primary)] transition-colors"
          >
            <Calendar className="w-5 h-5 text-[var(--color-primary)]" />
            <span className="text-xs font-bold text-[var(--color-text-primary)]">
              التقويم الهجري
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('car')}
            className="surface-card p-3.5 flex flex-col items-center justify-center gap-1.5 hover:border-[var(--color-primary)] transition-colors"
          >
            <Car className="w-5 h-5 text-[var(--color-primary)]" />
            <span className="text-xs font-bold text-[var(--color-text-primary)]">وضع السيارة</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('downloads')}
            className="surface-card p-3.5 flex flex-col items-center justify-center gap-1.5 hover:border-[var(--color-primary)] transition-colors"
          >
            <Download className="w-5 h-5 text-[var(--color-primary)]" />
            <span className="text-xs font-bold text-[var(--color-text-primary)]">التنزيلات</span>
          </button>
        </div>
      </section>
    </div>
  );
}
