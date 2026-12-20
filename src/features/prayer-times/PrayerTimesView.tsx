import { useEffect, useMemo, useState } from 'react';
import { Bell, BellOff, Compass, MapPin, RefreshCw, Volume2 } from 'lucide-react';
import { GoldSelect } from '@/components/ui/GoldSelect';
import { audioEngine } from '@/core/audio/audioEngine';
import {
  PRESET_CITIES,
  detectGpsLocation,
  detectLocation,
  isLocationUnresolved,
  saveCachedLocation,
} from '@/services/locationService';
import { prayerAlertCoordinator } from '@/services/prayerAlertService';
import {
  calculatePrayerSchedule,
  getMadhabLabelAr,
  getNextPrayer,
  getPrayerDisplayName,
  getSunriseInfo,
  getTimezoneOffsetLabel,
} from '@/services/prayerService';
import { useAppStore } from '@/stores/useAppStore';
import { formatCountdownClockAr, toArabicDigits } from '@/utils/arabic';

export function PrayerTimesView() {
  const location = useAppStore((s) => s.location);
  const previewLocation = useAppStore((s) => s.previewLocation);
  const setLocation = useAppStore((s) => s.setLocation);
  const setPreviewLocation = useAppStore((s) => s.setPreviewLocation);
  const commitPreviewLocation = useAppStore((s) => s.commitPreviewLocation);
  const madhab = useAppStore((s) => s.madhab);
  const setMadhab = useAppStore((s) => s.setMadhab);
  const prayerBellEnabled = useAppStore((s) => s.prayerBellEnabled);
  const togglePrayerBell = useAppStore((s) => s.togglePrayerBell);
  const setQiblaOpen = useAppStore((s) => s.setQiblaOpen);
  const showToast = useAppStore((s) => s.showToast);

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [detecting, setDetecting] = useState(false);

  const activeLoc = previewLocation ?? location;
  const isPreviewing = Boolean(previewLocation);

  useEffect(() => {
    if (!location && !previewLocation) {
      setDetecting(true);
      void detectLocation().then((loc) => {
        setLocation(loc);
        setDetecting(false);
      });
    }
  }, [location, previewLocation, setLocation]);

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

  const currentMoment = useMemo(() => new Date(nowMs), [nowMs]);

  const schedule = useMemo(() => {
    if (!activeLoc) return null;
    // Derive calendar day directly from current instant + city's IANA timezone (never device noon)
    return calculatePrayerSchedule(activeLoc, madhab, currentMoment, {
      persistCache: !isPreviewing,
    });
  }, [activeLoc, madhab, currentMoment, isPreviewing]);

  const nextPrayer = useMemo(() => {
    if (!schedule || !activeLoc) return null;
    return getNextPrayer(schedule, nowMs, activeLoc);
  }, [schedule, activeLoc, nowMs]);

  const sunriseInfo = useMemo(() => {
    if (!schedule) return null;
    return getSunriseInfo(schedule, nowMs);
  }, [schedule, nowMs]);

  const tzOffsetLabel = useMemo(() => {
    if (!activeLoc) return '';
    return getTimezoneOffsetLabel(currentMoment, activeLoc.timezone);
  }, [activeLoc, currentMoment]);

  const handleGpsRefresh = async () => {
    setDetecting(true);
    try {
      const gpsLoc = await detectGpsLocation();
      setPreviewLocation(null);
      setLocation(gpsLoc);
      showToast(`تم اعتماد موقعك: ${gpsLoc.city}`);
    } catch {
      showToast('تعذّر الوصول إلى GPS؛ اختر مدينتك يدويًا دون إرسال بيانات موقعك.');
    } finally {
      setDetecting(false);
    }
  };

  const handleTestTakbeer = async () => {
    const res = await prayerAlertCoordinator.playTakbeerSound({
      onBeforePlay: () => {
        const state = useAppStore.getState().playback.state;
        if (state === 'playing' || state === 'connecting' || state === 'buffering') {
          audioEngine.pause();
        }
      },
    });
    if (res === 'played') {
      showToast('تم تشغيل تجربة صوت التكبير');
    } else if (res === 'blocked') {
      showToast('منع المتصفح التشغيل التلقائي — اضغط مرة أخرى لتجربة الصوت');
    } else {
      showToast('تعذّر تشغيل ملف التكبير حاليًا');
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
          {activeLoc && (
            <p className="text-xs text-[var(--color-text-secondary)] flex items-center gap-1.5 mt-0.5 flex-wrap">
              <MapPin className="w-3.5 h-3.5 text-[var(--color-primary)]" />
              <span>
                {activeLoc.city || 'موقعك'}
                {activeLoc.country ? ` — ${activeLoc.country}` : ''}
              </span>
              <span className="text-[11px] text-[var(--color-text-muted)]" dir="ltr">
                ({activeLoc.timezone} · {tzOffsetLabel})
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
            aria-label={prayerBellEnabled ? 'إيقاف تنبيه التكبير' : 'تفعيل تنبيه التكبير'}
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
            aria-label="تحديث الموقع عبر GPS"
            className="touch-target rounded-full border border-[var(--color-separator)] text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] flex items-center justify-center"
          >
            <RefreshCw className={`w-4 h-4 ${detecting ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Preview-Only Banner (from /prayer-times/<city>/) */}
      {isPreviewing && previewLocation && (
        <div
          role="region"
          aria-label="معاينة مدينة"
          className="p-3.5 rounded-2xl bg-[var(--color-primary-dim)] border border-[var(--color-primary)]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs"
        >
          <div className="space-y-0.5">
            <div className="font-bold text-[var(--color-primary)]">
              معاينة مواقيت {previewLocation.city} (لم تتغيّر مدينتك المحفوظة)
            </div>
            <div className="text-[var(--color-text-secondary)]">
              اضغط «اعتماد مدينتي» لحفظ {previewLocation.city} كموقعك الدائم.
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                commitPreviewLocation();
                showToast(`تم اعتماد ${previewLocation.city} كمدينتك`);
              }}
              className="touch-target px-3.5 rounded-full bg-[var(--color-primary)] text-[var(--color-primary-contrast)] font-bold"
            >
              اعتماد مدينتي
            </button>
            <button
              type="button"
              onClick={() => setPreviewLocation(null)}
              className="touch-target px-3 rounded-full border border-[var(--color-border)] text-[var(--color-text-secondary)] font-bold"
            >
              إلغاء
            </button>
          </div>
        </div>
      )}

      {/* Controls: Method, Madhab & Manual City */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          {schedule && (
            <span className="px-3 py-1 rounded-full bg-[var(--color-primary-dim)] border border-[var(--color-border)] text-xs font-bold text-[var(--color-primary)]">
              الطريقة: {schedule.methodLabel}
            </span>
          )}
          <button
            type="button"
            onClick={() => setMadhab(madhab === 'shafi' ? 'hanafi' : 'shafi')}
            className="px-3 py-1 rounded-full border border-[var(--color-separator)] text-xs font-bold text-[var(--color-text-secondary)] hover:border-[var(--color-primary)]"
          >
            المذهب (العصر): {getMadhabLabelAr(madhab)}
          </button>
          <button
            type="button"
            onClick={() => void handleTestTakbeer()}
            className="px-3 py-1 rounded-full border border-[var(--color-separator)] text-xs font-bold text-[var(--color-text-secondary)] hover:border-[var(--color-primary)] inline-flex items-center gap-1"
          >
            <Volume2 className="w-3.5 h-3.5 text-[var(--color-primary)]" />
            <span>تجربة صوت التكبير</span>
          </button>
        </div>

        <GoldSelect
          ariaLabel="اختيار المدينة يدويًا"
          value={activeLoc?.city ?? ''}
          placeholder="اختر مدينة..."
          options={PRESET_CITIES.map((c) => ({ value: c.city, label: c.city }))}
          onChange={(cityName) => {
            const preset = PRESET_CITIES.find((c) => c.city === cityName);
            if (preset) {
              setPreviewLocation(null);
              saveCachedLocation(preset);
              setLocation(preset);
              showToast(`تم اختيار ${preset.city} محليًا بدون إرسال بيانات خارجية`);
            }
          }}
          className="min-w-[180px]"
        />
      </div>

      {/* Unresolved Location Notice (never silently pretend Makkah is the user's city) */}
      {!isPreviewing && isLocationUnresolved(location) && (
        <div
          role="alert"
          className="p-3.5 rounded-2xl bg-[var(--color-error-dim)] border border-[var(--color-error)]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs"
        >
          <div className="space-y-0.5">
            <div className="font-bold text-[var(--color-text-primary)]">لم تُحدَّد مدينتك بعد</div>
            <div className="text-[var(--color-text-secondary)]">
              اختر مدينتك من القائمة أعلاه (محليًا بالكامل) أو حدّد موقعك. تُعرض حاليًا مكة المكرمة بصفة
              مؤقتة فقط.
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
      {nextPrayer && activeLoc && (
        <div className="rounded-2xl bg-[var(--color-primary-dim)] border border-[var(--color-border)] p-4 text-center space-y-1">
          <div className="text-xs font-semibold text-[var(--color-text-secondary)]">
            الصلاة القادمة{schedule?.isFallback ? ' · مكة المكرمة (مؤقت)' : ''}
            {nextPrayer.isTomorrow ? ' (غدًا)' : ''}
          </div>
          <div className="font-display font-bold text-2xl text-[var(--color-text-primary)]">
            {getPrayerDisplayName(
              nextPrayer.prayer,
              activeLoc.timezone,
              new Date(nextPrayer.prayer.ts),
            )}
          </div>
          <div className="text-3xl font-black text-[var(--color-primary)] tabular-nums">
            {formatCountdownClockAr(nextPrayer.remainingMs)}
          </div>
          <div className="text-xs text-[var(--color-text-muted)]">
            الأذان الساعة {toArabicDigits(nextPrayer.prayer.timeStr)} بتوقيت {activeLoc.city}
          </div>
          {sunriseInfo && !sunriseInfo.isPast && (
            <div className="text-xs font-semibold text-[var(--color-text-secondary)] pt-1 border-t border-[var(--color-border)]/50 mt-2">
              الشروق — {toArabicDigits(sunriseInfo.sunrise.timeStr)} (حدث فلكي منفصل)
            </div>
          )}
        </div>
      )}

      {/* 6-Prayer Grid */}
      {schedule && activeLoc && (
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
                  {getPrayerDisplayName(p, activeLoc.timezone, currentMoment)}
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

      <p className="text-[11px] text-[var(--color-text-muted)] leading-relaxed">
        تُحسب المواقيت فلكيًا محليًا عبر مكتبة Adhan وفق طريقة الحساب الموضّحة أعلاه؛ وقد تختلف عن
        التقويم الورقي الرسمي لبعض المدن بحدود دقيقة واحدة. تنبيه التكبير المحلي يعمل أثناء فتح
        التطبيق فقط ولا يُعدّ بديلًا عن إشعارات النظام عند إغلاق المتصفح.
      </p>
    </section>
  );
}
