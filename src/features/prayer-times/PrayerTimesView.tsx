import { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, BellOff, Compass, MapPin, RefreshCw } from 'lucide-react';
import { GoldSelect } from '@/components/ui/GoldSelect';
import {
  PRESET_CITIES,
  detectGpsLocation,
  detectLocation,
  isLocationUnresolved,
  saveCachedLocation,
} from '@/services/locationService';
import {
  calculatePrayerSchedule,
  getLocalDateKey,
  getNextPrayer,
  getPrayerDisplayName,
  getSunriseInfo,
} from '@/services/prayerService';
import { useAppStore } from '@/stores/useAppStore';
import { formatCountdownClockAr, toArabicDigits } from '@/utils/arabic';

export function PrayerTimesView() {
  const location = useAppStore((s) => s.location);
  const setLocation = useAppStore((s) => s.setLocation);
  const madhab = useAppStore((s) => s.madhab);
  const setMadhab = useAppStore((s) => s.setMadhab);
  const prayerBellEnabled = useAppStore((s) => s.prayerBellEnabled);
  const togglePrayerBell = useAppStore((s) => s.togglePrayerBell);
  const setQiblaOpen = useAppStore((s) => s.setQiblaOpen);

  const [nowMs, setNowMs] = useState(() => Date.now());
  const dateKey = getLocalDateKey(new Date(nowMs));
  const [detecting, setDetecting] = useState(false);
  const takbeerRef = useRef<HTMLAudioElement | null>(null);
  const lastAlertedTsRef = useRef<number | null>(null);

  useEffect(() => {
    if (!location) {
      setDetecting(true);
      void detectLocation().then((loc) => {
        setLocation(loc);
        setDetecting(false);
      });
    }
  }, [location, setLocation]);

  useEffect(() => {
    const tick = () => setNowMs(Date.now());
    let id = window.setInterval(tick, 1000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        tick();
        window.clearInterval(id);
        id = window.setInterval(tick, 1000);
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

  const schedule = useMemo(() => {
    if (!location) return null;
    return calculatePrayerSchedule(location, madhab, new Date(`${dateKey}T12:00:00`));
  }, [location, madhab, dateKey]);

  const nextPrayer = useMemo(() => {
    if (!schedule || !location) return null;
    return getNextPrayer(schedule, nowMs, location);
  }, [schedule, location, nowMs]);

  const sunriseInfo = useMemo(() => {
    if (!schedule) return null;
    return getSunriseInfo(schedule, nowMs);
  }, [schedule, nowMs]);

  useEffect(() => {
    if (!prayerBellEnabled || !nextPrayer) return;
    if (nextPrayer.remainingMs <= 1000 && lastAlertedTsRef.current !== nextPrayer.prayer.ts) {
      lastAlertedTsRef.current = nextPrayer.prayer.ts;
      if (!takbeerRef.current) {
        takbeerRef.current = new Audio('/audio/takbeer.mp3');
      }
      void takbeerRef.current.play().catch(() => {});
    }
  }, [prayerBellEnabled, nextPrayer]);

  const handleGpsRefresh = async () => {
    setDetecting(true);
    try {
      const gpsLoc = await detectGpsLocation();
      setLocation(gpsLoc);
    } catch {
      const ipLoc = await detectLocation(true);
      setLocation(ipLoc);
    } finally {
      setDetecting(false);
    }
  };

  return (
    <section
      id="prayerSection"
      className="surface-card p-4 sm:p-6 space-y-4"
      aria-label="مواقيت الصلاة"
    >
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h1 className="font-display font-bold text-xl text-[var(--color-primary)]">
            مواقيت الصلاة
          </h1>
          {location && (
            <p className="text-xs text-[var(--color-text-secondary)] flex items-center gap-1.5 mt-0.5">
              <MapPin className="w-3.5 h-3.5 text-[var(--color-primary)]" />
              <span>
                {location.city || 'موقعك'}
                {location.country ? ` — ${location.country}` : ''}
              </span>
            </p>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setQiblaOpen(true)}
            data-qibla-open="true"
            className="touch-target px-3 rounded-full bg-[var(--color-primary-dim)] border border-[var(--color-border)] text-xs font-bold text-[var(--color-primary)] inline-flex items-center gap-1.5"
            aria-label="بوصلة القبلة"
          >
            <Compass className="w-4 h-4" />
            <span>القبلة</span>
          </button>

          <button
            type="button"
            onClick={togglePrayerBell}
            aria-pressed={prayerBellEnabled}
            aria-label={prayerBellEnabled ? 'إيقاف تنبيه الأذان' : 'تفعيل تنبيه الأذان'}
            className={`touch-target rounded-full border flex items-center justify-center ${
              prayerBellEnabled
                ? 'bg-[var(--color-primary-dim)] border-[var(--color-primary)] text-[var(--color-primary)]'
                : 'border-[var(--color-separator)] text-[var(--color-text-muted)]'
            }`}
          >
            {prayerBellEnabled ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => void handleGpsRefresh()}
            disabled={detecting}
            aria-label="تحديث الموقع"
            className="touch-target rounded-full border border-[var(--color-separator)] text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] flex items-center justify-center"
          >
            <RefreshCw className={`w-4 h-4 ${detecting ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Controls: Method, Madhab & Manual City */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          {schedule && (
            <span className="px-3 py-1 rounded-full bg-[var(--color-primary-dim)] border border-[var(--color-border)] text-xs font-bold text-[var(--color-primary)]">
              {schedule.methodLabel}
            </span>
          )}
          <button
            type="button"
            onClick={() => setMadhab(madhab === 'shafi' ? 'hanafi' : 'shafi')}
            className="px-3 py-1 rounded-full border border-[var(--color-separator)] text-xs font-bold text-[var(--color-text-secondary)] hover:border-[var(--color-primary)]"
          >
            العصر: {madhab === 'hanafi' ? 'الحنفي' : 'الجمهور'}
          </button>
        </div>

        <GoldSelect
          ariaLabel="اختيار المدينة يدويًا"
          value={location?.city ?? ''}
          placeholder="اختر مدينة..."
          options={PRESET_CITIES.map((c) => ({ value: c.city, label: c.city }))}
          onChange={(cityName) => {
            const preset = PRESET_CITIES.find((c) => c.city === cityName);
            if (preset) {
              saveCachedLocation(preset);
              setLocation(preset);
            }
          }}
          className="min-w-[180px]"
        />
      </div>

      {/* Unresolved Location Notice (never silently pretend Makkah is the user's city) */}
      {isLocationUnresolved(location) && (
        <div
          role="alert"
          className="p-3.5 rounded-2xl bg-[var(--color-error-dim)] border border-[var(--color-error)]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs"
        >
          <div className="space-y-0.5">
            <div className="font-bold text-[var(--color-text-primary)]">تعذر تحديد موقعك</div>
            <div className="text-[var(--color-text-secondary)]">
              يرجى اختيار مدينتك لعرض مواقيت الصلاة بدقة. تُعرض حاليًا مكة المكرمة مؤقتًا.
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleGpsRefresh()}
            className="touch-target px-3.5 rounded-full bg-[var(--color-primary)] text-[var(--color-primary-contrast)] font-bold shrink-0"
          >
            تحديد موقعي
          </button>
        </div>
      )}

      {/* Next Obligatory Prayer Countdown */}
      {nextPrayer && location && (
        <div className="rounded-2xl bg-[var(--color-primary-dim)] border border-[var(--color-border)] p-4 text-center space-y-1">
          <div className="text-xs font-semibold text-[var(--color-text-secondary)]">
            الصلاة القادمة{schedule?.isFallback ? ' · مكة المكرمة (مؤقت)' : ''}
          </div>
          <div className="font-display font-bold text-2xl text-[var(--color-text-primary)]">
            {getPrayerDisplayName(nextPrayer.prayer, location.timezone, new Date(nowMs))}
          </div>
          <div className="text-3xl font-black text-[var(--color-primary)] tabular-nums">
            {formatCountdownClockAr(nextPrayer.remainingMs)}
          </div>
          <div className="text-xs text-[var(--color-text-muted)]">
            الأذان الساعة {toArabicDigits(nextPrayer.prayer.timeStr)}
          </div>
          {sunriseInfo && !sunriseInfo.isPast && (
            <div className="text-xs font-semibold text-[var(--color-text-secondary)] pt-1 border-t border-[var(--color-border)]/50 mt-2">
              الشروق — {toArabicDigits(sunriseInfo.sunrise.timeStr)} (حدث فلكي منفصل)
            </div>
          )}
        </div>
      )}

      {/* 6-Prayer Grid */}
      {schedule && location && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {schedule.prayers.map((p) => {
            const isNext = nextPrayer?.prayer.key === p.key && !nextPrayer.isTomorrow;
            return (
              <div
                key={p.key}
                className={`p-3 rounded-2xl border text-center space-y-1 ${
                  isNext
                    ? 'bg-[var(--color-primary-dim)] border-[var(--color-primary)]'
                    : 'bg-[var(--color-bg-secondary)]/70 border-[var(--color-separator)]'
                } ${p.key === 'sunrise' ? 'opacity-75' : ''}`}
              >
                <div className="font-display font-bold text-sm text-[var(--color-text-primary)]">
                  {getPrayerDisplayName(p, location.timezone, new Date(nowMs))}
                </div>
                <div
                  className="text-sm font-bold text-[var(--color-primary)] tabular-nums"
                  dir="ltr"
                >
                  {p.timeStr}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
