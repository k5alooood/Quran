import { useEffect, useMemo, useState } from 'react';
import { Bell, BellOff, Compass, MapPin, RefreshCw } from 'lucide-react';
import { GoldSelect } from '@/components/ui/GoldSelect';
import {
  PRESET_CITIES,
  bumpLocationEpoch,
  detectGpsLocation,
  detectLocation,
  getLocationEpoch,
  isLocationUnresolved,
  saveCachedLocation,
} from '@/services/locationService';
import {
  calculatePrayerSchedule,
  getDateKeyForTimezone,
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
  const dateKey = getDateKeyForTimezone(new Date(nowMs), location?.timezone);
  const [detecting, setDetecting] = useState(false);

  useEffect(() => {
    if (!location) {
      const epoch = getLocationEpoch();
      setDetecting(true);
      void detectLocation().then((loc) => {
        if (getLocationEpoch() === epoch) {
          setLocation(loc);
        }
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
    return calculatePrayerSchedule(location, madhab, new Date(nowMs));
  }, [location, madhab, dateKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const nextPrayer = useMemo(() => {
    if (!schedule || !location) return null;
    return getNextPrayer(schedule, nowMs, location);
  }, [location, schedule, nowMs]);

  const sunriseInfo = useMemo(() => {
    if (!schedule) return null;
    return getSunriseInfo(schedule, nowMs);
  }, [schedule, nowMs]);

  const unresolved = isLocationUnresolved(location);

  const handleGpsRefresh = async () => {
    const epoch = bumpLocationEpoch();
    setDetecting(true);
    try {
      const gpsLoc = await detectGpsLocation();
      if (getLocationEpoch() === epoch) {
        setLocation(gpsLoc);
      }
    } catch {
      const ipLoc = await detectLocation(true);
      if (getLocationEpoch() === epoch) {
        setLocation(ipLoc);
      }
    } finally {
      setDetecting(false);
    }
  };

  const handleCityChange = (cityName: string) => {
    const preset = PRESET_CITIES.find((c) => c.city === cityName);
    if (preset) {
      bumpLocationEpoch();
      saveCachedLocation(preset);
      setLocation(preset);
    }
  };

  const clockParts = nextPrayer ? formatCountdownClockAr(nextPrayer.remainingMs).split(':') : [];

  return (
    <section
      id="prayerSection"
      className="surface-card p-4 sm:p-6 space-y-4"
      aria-label="مواقيت الصلاة"
    >
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h1 className="font-display font-bold text-xl sm:text-2xl text-[var(--color-text-primary)]">
            مواقيت الصلاة
          </h1>
          {location && !unresolved && (
            <p className="text-sm text-[var(--color-text-secondary)] flex items-center gap-1.5 mt-0.5">
              <MapPin className="w-4 h-4 text-[var(--color-primary)] shrink-0" />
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
            className="touch-target px-3.5 rounded-full bg-[var(--color-primary-dim)] border border-[var(--color-border)] text-sm font-bold text-[var(--color-primary)] inline-flex items-center gap-1.5"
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

      {/* Prominent City Picker when location could not be detected */}
      {unresolved ? (
        <div
          role="status"
          className="p-4 sm:p-5 rounded-2xl bg-[var(--color-primary-dim)] border border-[var(--color-primary)]/40 space-y-3 text-center"
        >
          <p className="text-sm font-bold text-[var(--color-text-primary)]">
            تعذر تحديد موقعك تلقائيًا — اختر مدينتك لعرض المواقيت بدقة
          </p>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 max-w-md mx-auto">
            <GoldSelect
              ariaLabel="اختيار المدينة يدويًا"
              value=""
              placeholder="اختر مدينتك..."
              options={PRESET_CITIES.map((c) => ({ value: c.city, label: c.city }))}
              onChange={handleCityChange}
              className="flex-1 min-w-[180px]"
            />
            <button
              type="button"
              onClick={() => void handleGpsRefresh()}
              disabled={detecting}
              className="touch-target px-4 rounded-full bg-[var(--color-primary)] text-[var(--color-primary-contrast)] text-sm font-bold"
            >
              تحديد موقعي
            </button>
          </div>
          {schedule && (
            <p className="text-xs text-[var(--color-text-muted)]">
              يتم عرض مواقيت مكة المكرمة مؤقتًا كمرجع حتى تختار مدينتك.
            </p>
          )}
        </div>
      ) : (
        /* Unified Single Settings Row */
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_auto] items-center gap-2.5 p-2.5 rounded-2xl bg-[var(--color-bg-secondary)]/60 border border-[var(--color-separator)]">
          <GoldSelect
            ariaLabel="اختيار المدينة يدويًا"
            value={location?.city ?? ''}
            placeholder="اختر مدينة..."
            options={PRESET_CITIES.map((c) => ({ value: c.city, label: c.city }))}
            onChange={handleCityChange}
            className="w-full"
          />
          <button
            type="button"
            onClick={() => setMadhab(madhab === 'shafi' ? 'hanafi' : 'shafi')}
            className="touch-target px-3.5 rounded-full border border-[var(--color-separator)] bg-[var(--color-surface)] text-sm font-semibold text-[var(--color-text-secondary)] hover:border-[var(--color-primary)] whitespace-nowrap"
          >
            العصر: {madhab === 'hanafi' ? 'الحنفي' : 'الجمهور'}
          </button>
          {schedule && (
            <span className="px-3 py-1.5 rounded-full bg-[var(--color-primary-dim)] border border-[var(--color-border)] text-xs sm:text-sm font-bold text-[var(--color-primary)] text-center whitespace-nowrap">
              {schedule.methodLabel}
            </span>
          )}
        </div>
      )}

      {/* Next Obligatory Prayer Countdown (hidden as hero when unresolved) */}
      {nextPrayer && location && !unresolved && (
        <div className="rounded-2xl bg-[var(--color-primary-dim)] border border-[var(--color-border)] p-4 sm:p-5 text-center space-y-2">
          <div className="text-sm font-semibold text-[var(--color-text-secondary)]">
            الصلاة القادمة
          </div>
          <div className="font-display font-bold text-2xl sm:text-3xl text-[var(--color-text-primary)]">
            {getPrayerDisplayName(nextPrayer.prayer, location.timezone, new Date(nowMs))}
          </div>
          <div
            className="inline-flex items-start justify-center gap-3 text-[var(--color-primary)] tabular-nums"
            dir="ltr"
          >
            {[
              { val: clockParts[0] ?? '٠٠', label: 'ساعة' },
              { val: clockParts[1] ?? '٠٠', label: 'دقيقة' },
              { val: clockParts[2] ?? '٠٠', label: 'ثانية' },
            ].map((part, idx) => (
              <div key={part.label} className="flex items-start gap-3">
                <div className="flex flex-col items-center">
                  <span className="text-3xl sm:text-4xl font-black leading-none">{part.val}</span>
                  <span className="text-xs font-semibold text-[var(--color-text-secondary)] mt-1">
                    {part.label}
                  </span>
                </div>
                {idx < 2 && <span className="text-2xl sm:text-3xl font-black opacity-60">:</span>}
              </div>
            ))}
          </div>
          <div className="text-sm text-[var(--color-text-secondary)]">
            الأذان الساعة {toArabicDigits(nextPrayer.prayer.timeStr)}
          </div>
          {sunriseInfo && (
            <div className="pt-0.5 text-sm font-semibold text-[var(--color-text-secondary)] tabular-nums">
              الشروق — {sunriseInfo.item.timeStr}
            </div>
          )}
        </div>
      )}

      {/* 6-Prayer Grid */}
      {schedule && location && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {schedule.prayers.map((p) => {
            const isNext =
              !unresolved && nextPrayer?.prayer.key === p.key && !nextPrayer.isTomorrow;
            return (
              <div
                key={p.key}
                className={`p-3 rounded-2xl border text-center space-y-1 ${
                  isNext
                    ? 'bg-[var(--color-primary-dim)] border-[var(--color-primary)]'
                    : 'bg-[var(--color-bg-secondary)]/70 border-[var(--color-separator)]'
                } ${p.key === 'sunrise' ? 'opacity-80' : ''}`}
              >
                <div className="font-display font-bold text-base text-[var(--color-text-primary)]">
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
