import { useEffect, useMemo, useState } from 'react';
import { BookOpen, ChevronLeft, Compass, Radio, Sparkles } from 'lucide-react';
import { NowPlayingCard } from '@/components/player/NowPlayingCard';
import { detectLocation } from '@/services/locationService';
import {
  calculatePrayerSchedule,
  getLocalDateKey,
  getNextPrayer,
  getPrayerDisplayName,
} from '@/services/prayerService';
import { useAppStore } from '@/stores/useAppStore';
import type { LocationData, PrayerSchedule } from '@/types/domain';
import { formatCountdownWordsAr, toArabicDigits } from '@/utils/arabic';

function NextPrayerQuickChip({
  schedule,
  location,
  onOpenPrayer,
}: {
  schedule: PrayerSchedule | null;
  location: LocationData | null;
  onOpenPrayer: () => void;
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
    if (!schedule) return null;
    return getNextPrayer(schedule, nowMs);
  }, [schedule, nowMs]);

  if (!nextPrayer || !location) return null;

  return (
    <button
      type="button"
      onClick={onOpenPrayer}
      className="w-full surface-card px-4 py-3.5 flex items-center justify-between gap-3 hover:border-[var(--color-primary)] transition-colors text-start"
    >
      <div className="min-w-0">
        <div className="text-xs text-[var(--color-text-muted)]">
          الصلاة القادمة · {location.city || 'مكة المكرمة'}
        </div>
        <div className="font-display font-bold text-lg text-[var(--color-text-primary)]">
          {getPrayerDisplayName(nextPrayer.prayer, location.timezone, new Date(nowMs))} —{' '}
          <span className="text-[var(--color-primary)] tabular-nums">
            {toArabicDigits(nextPrayer.prayer.timeStr)}
          </span>
        </div>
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
  const lastStationId = useAppStore((s) => s.lastStationId);
  const playStation = useAppStore((s) => s.playStation);
  const location = useAppStore((s) => s.location);
  const setLocation = useAppStore((s) => s.setLocation);
  const madhab = useAppStore((s) => s.madhab);

  const [dateKey, setDateKey] = useState(() => getLocalDateKey());
  const featuredStation = stations.find((st) => st.id === lastStationId) ?? stations[0];

  useEffect(() => {
    if (!location) {
      void detectLocation().then(setLocation);
    }
  }, [location, setLocation]);

  useEffect(() => {
    const syncDate = () => {
      const nextKey = getLocalDateKey();
      setDateKey((prev) => (prev === nextKey ? prev : nextKey));
    };
    const id = window.setInterval(syncDate, 60_000);
    document.addEventListener('visibilitychange', syncDate);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', syncDate);
    };
  }, []);

  const { hijriStr, gregStr, dayStr } = useMemo(() => {
    const d = new Date(`${dateKey}T12:00:00`);
    let hijri = '';
    try {
      hijri = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(d);
    } catch {
      hijri = '';
    }
    const greg = new Intl.DateTimeFormat('ar-EG', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(d);
    const day = new Intl.DateTimeFormat('ar-EG', { weekday: 'long' }).format(d);
    return {
      hijriStr: toArabicDigits(hijri),
      gregStr: toArabicDigits(greg),
      dayStr: day,
    };
  }, [dateKey]);

  const schedule = useMemo(() => {
    if (!location) return null;
    return calculatePrayerSchedule(location, madhab, new Date(`${dateKey}T12:00:00`));
  }, [location, madhab, dateKey]);

  return (
    <div className="space-y-4">
      {/* Hero Banner */}
      <section className="surface-card p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--color-primary-dim)] border border-[var(--color-border)] text-xs font-bold text-[var(--color-primary)]">
            <span className="w-2 h-2 rounded-full bg-[var(--color-primary)]" />
            <span>بث مباشر على مدار الساعة</span>
          </span>
          <span className="text-xs font-semibold text-[var(--color-text-muted)]">
            {dayStr} — {hijriStr || gregStr}
          </span>
        </div>

        <div className="space-y-1.5">
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-[var(--color-text-primary)]">
            القرآن الكريم مباشر
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)] max-w-xl leading-relaxed">
            استمع لإذاعات القرآن الكريم الرسمية وأشهر القرّاء، تلاوات كاملة، مواقيت الصلاة بدقة،
            اتجاه القبلة، والأذكار اليومية.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <button
            type="button"
            onClick={() => {
              if (featuredStation) playStation(featuredStation);
            }}
            className="px-6 py-3 rounded-full bg-[var(--color-primary)] text-[var(--color-primary-contrast)] font-bold text-sm shadow-md hover:opacity-95 transition-opacity"
          >
            {featuredStation
              ? `استمع الآن — ${featuredStation.name}`
              : 'استمع الآن — إذاعة القاهرة'}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('recitations')}
            className="px-4 py-3 rounded-full border border-[var(--color-border)] text-sm font-bold text-[var(--color-primary)] hover:bg-[var(--color-primary-dim)] transition-colors"
          >
            تصفح التلاوات
          </button>
        </div>
      </section>

      {/* Next Prayer Quick Chip (isolated timer avoids re-rendering HomeView) */}
      <NextPrayerQuickChip
        schedule={schedule}
        location={location}
        onOpenPrayer={() => setActiveTab('prayer')}
      />

      {/* Main Audio Player */}
      <NowPlayingCard />

      {/* Quick Stations Strip */}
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

      {/* Quick Worship Shortcuts */}
      <div className="grid grid-cols-3 gap-2.5">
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
          onClick={() => setActiveTab('recitations')}
          className="surface-card p-3.5 flex flex-col items-center justify-center gap-1.5 hover:border-[var(--color-primary)] transition-colors"
        >
          <BookOpen className="w-5 h-5 text-[var(--color-primary)]" />
          <span className="text-xs font-bold text-[var(--color-text-primary)]">١١٤ سورة</span>
        </button>
      </div>
    </div>
  );
}
