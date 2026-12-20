import { useCallback, useEffect, useRef, useState } from 'react';
import { Compass, LocateFixed, RotateCcw, X } from 'lucide-react';
import { useDialogFocusTrap } from '@/hooks/useDialogFocusTrap';
import { detectGpsLocation, detectLocation, MAKKAH_FALLBACK } from '@/services/locationService';
import {
  calculateQiblaBearing,
  distanceToKaaba,
  extractCompassHeading,
  getAlignmentState,
  getCompassDirectionAr,
  getShortestAngularDifference,
  quaternionToCompassHeading,
  saveQiblaCache,
  smoothAngleCircular,
} from '@/services/qiblaService';
import { useAppStore } from '@/stores/useAppStore';
import { formatArabicNumber, toArabicDigits } from '@/utils/arabic';

type SensorStatus = 'idle' | 'waiting' | 'requesting' | 'active' | 'unsupported' | 'denied';
type SensorSource = 'generic' | 'absolute' | 'webkit' | null;

interface DeviceOrientationEventWithWebkit extends DeviceOrientationEvent {
  webkitCompassHeading?: number;
}

interface DeviceOrientationStaticWithPermission {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

interface AbsoluteOrientationSensorLike extends EventTarget {
  quaternion?: readonly [number, number, number, number] | null;
  start: () => void;
  stop: () => void;
}

interface WindowWithSensors extends Window {
  AbsoluteOrientationSensor?: new (options?: {
    frequency?: number;
    referenceFrame?: 'device' | 'screen';
  }) => AbsoluteOrientationSensorLike;
}

export default function QiblaModal() {
  const qiblaOpen = useAppStore((s) => s.qiblaOpen);
  const setQiblaOpen = useAppStore((s) => s.setQiblaOpen);
  const location = useAppStore((s) => s.location);
  const setLocation = useAppStore((s) => s.setLocation);

  const [heading, setHeading] = useState<number | null>(null);
  const [sensorStatus, setSensorStatus] = useState<SensorStatus>('idle');
  const [sensorSource, setSensorSource] = useState<SensorSource>(null);
  const [iosPermissionGranted, setIosPermissionGranted] = useState(false);
  const [needsCalibration, setNeedsCalibration] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  const smoothedHeadingRef = useRef<number | null>(null);
  const activeSourceRef = useRef<SensorSource>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useDialogFocusTrap(qiblaOpen, dialogRef, () => setQiblaOpen(false));

  const activeLoc = location ?? MAKKAH_FALLBACK;
  const bearing = calculateQiblaBearing(activeLoc.lat, activeLoc.lon);
  const distanceKm = distanceToKaaba(activeLoc.lat, activeLoc.lon);
  const compassDir = getCompassDirectionAr(bearing);

  useEffect(() => {
    if (!qiblaOpen) return;
    setGpsError(null);
    if (!location) {
      void detectLocation().then(setLocation);
    } else {
      saveQiblaCache({
        lat: location.lat,
        lon: location.lon,
        src: location.src,
        ...(typeof location.accuracy === 'number' ? { accuracy: location.accuracy } : {}),
      });
    }
  }, [qiblaOpen, location, setLocation]);

  const applyHeading = useCallback((rawHeading: number, source: Exclude<SensorSource, null>) => {
    if (!Number.isFinite(rawHeading)) return;
    // Prefer W3C AbsoluteOrientationSensor once it is actively streaming
    if (activeSourceRef.current === 'generic' && source !== 'generic') return;
    activeSourceRef.current = source;
    const smoothed = smoothAngleCircular(smoothedHeadingRef.current, rawHeading, 0.22);
    smoothedHeadingRef.current = smoothed;
    setHeading(smoothed);
    setSensorSource(source);
    setSensorStatus('active');
    setNeedsCalibration(false);
  }, []);

  useEffect(() => {
    if (!qiblaOpen) {
      smoothedHeadingRef.current = null;
      activeSourceRef.current = null;
      setHeading(null);
      setSensorSource(null);
      setSensorStatus('idle');
      setNeedsCalibration(false);
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setQiblaOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);

    const DeviceOrient = window.DeviceOrientationEvent as unknown as
      DeviceOrientationStaticWithPermission | undefined;

    const needsPermissionTap =
      typeof DeviceOrient?.requestPermission === 'function' && !iosPermissionGranted;

    setSensorStatus(needsPermissionTap ? 'requesting' : 'waiting');
    let sensor: AbsoluteOrientationSensorLike | null = null;
    let orientationAttached = false;

    const handleOrientation = (evt: DeviceOrientationEvent) => {
      const webkitEvt = evt as DeviceOrientationEventWithWebkit;
      const screenAngle = window.screen?.orientation?.angle ?? 0;
      const extracted = extractCompassHeading(
        {
          type: evt.type,
          alpha: evt.alpha,
          absolute: evt.absolute,
          ...(typeof webkitEvt.webkitCompassHeading === 'number'
            ? { webkitCompassHeading: webkitEvt.webkitCompassHeading }
            : {}),
        },
        screenAngle,
      );
      if (extracted === null) return;
      const src: Exclude<SensorSource, null> =
        typeof webkitEvt.webkitCompassHeading === 'number' ? 'webkit' : 'absolute';
      applyHeading(extracted, src);
    };

    const attachOrientationListeners = () => {
      if (orientationAttached || !DeviceOrient) return;
      orientationAttached = true;
      window.addEventListener(
        'deviceorientationabsolute' as keyof WindowEventMap,
        handleOrientation as EventListener,
      );
      window.addEventListener('deviceorientation', handleOrientation);
    };

    // Tier 1: W3C Generic Sensor API (AbsoluteOrientationSensor)
    const SensorCtor = (window as WindowWithSensors).AbsoluteOrientationSensor;
    if (typeof SensorCtor === 'function') {
      try {
        sensor = new SensorCtor({ frequency: 30, referenceFrame: 'device' });
        const onReading = () => {
          if (!sensor?.quaternion || sensor.quaternion.length < 4) return;
          const screenAngle = window.screen?.orientation?.angle ?? 0;
          const qHeading = quaternionToCompassHeading(sensor.quaternion, screenAngle);
          if (qHeading !== null) {
            applyHeading(qHeading, 'generic');
          }
        };
        const onSensorError = () => {
          try {
            sensor?.stop();
          } catch {
            // Ignore cleanup failure
          }
          sensor = null;
          attachOrientationListeners();
        };
        sensor.addEventListener('reading', onReading);
        sensor.addEventListener('error', onSensorError);
        sensor.start();
      } catch {
        sensor = null;
      }
    }

    // Tier 2/3: deviceorientationabsolute + absolute deviceorientation (including iOS webkitCompassHeading)
    attachOrientationListeners();

    const fallbackTimer = window.setTimeout(() => {
      if (smoothedHeadingRef.current === null && !needsPermissionTap) {
        setSensorStatus('unsupported');
      }
    }, 2200);

    return () => {
      window.clearTimeout(fallbackTimer);
      window.removeEventListener('keydown', onKeyDown);
      if (sensor) {
        try {
          sensor.stop();
        } catch {
          // Ignore cleanup failure
        }
      }
      if (orientationAttached) {
        window.removeEventListener(
          'deviceorientationabsolute' as keyof WindowEventMap,
          handleOrientation as EventListener,
        );
        window.removeEventListener('deviceorientation', handleOrientation);
      }
    };
  }, [qiblaOpen, iosPermissionGranted, applyHeading, setQiblaOpen]);

  const requestIosPermission = async () => {
    const DeviceOrient = window.DeviceOrientationEvent as unknown as
      DeviceOrientationStaticWithPermission | undefined;
    if (!DeviceOrient?.requestPermission) return;
    try {
      const res = await DeviceOrient.requestPermission();
      if (res === 'granted') {
        setIosPermissionGranted(true);
        setNeedsCalibration(true);
        setSensorStatus('waiting');
      } else {
        setSensorStatus('denied');
      }
    } catch {
      setSensorStatus('denied');
    }
  };

  const handleRefreshGps = async () => {
    setGpsLoading(true);
    setGpsError(null);
    try {
      const gpsLoc = await detectGpsLocation();
      setLocation(gpsLoc);
      saveQiblaCache({
        lat: gpsLoc.lat,
        lon: gpsLoc.lon,
        src: gpsLoc.src,
        ...(typeof gpsLoc.accuracy === 'number' ? { accuracy: gpsLoc.accuracy } : {}),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg === 'geolocation_unsupported') {
        setGpsError('تحديد الموقع عبر GPS غير مدعوم في هذا المتصفح.');
      } else {
        setGpsError('تعذّر الوصول إلى GPS. تأكد من تفعيل خدمة الموقع ومنح الإذن للمتصفح.');
      }
    } finally {
      setGpsLoading(false);
    }
  };

  if (!qiblaOpen) return null;

  const diff = heading !== null ? getShortestAngularDifference(heading, bearing) : null;
  const alignment = diff !== null ? getAlignmentState(Math.abs(diff)) : null;
  const isAligned = alignment === 'perfect' || alignment === 'aligned';
  const dialRotation = heading !== null ? -heading : 0;

  const locationPrecisionLabel =
    activeLoc.src === 'gps'
      ? 'دقيق (GPS)'
      : activeLoc.src === 'manual'
        ? 'يدوي'
        : activeLoc.src === 'ip'
          ? 'تقريبي (الشبكة)'
          : 'افتراضي';

  const sensorSourceLabel =
    sensorSource === 'generic'
      ? 'مستشعر الاتجاه المطلق'
      : sensorSource === 'webkit'
        ? 'بوصلة iOS'
        : sensorSource === 'absolute'
          ? 'البوصلة الرقمية'
          : null;

  return (
    <div
      ref={dialogRef}
      className="fixed inset-0 z-[var(--z-modal)] bg-[var(--color-bg)] flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label="بوصلة القبلة"
    >
      <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--color-separator)]">
        <div className="flex items-center gap-2 font-display font-bold text-lg text-[var(--color-primary)]">
          <Compass className="w-5 h-5" />
          <span>اتجاه القبلة</span>
        </div>
        <button
          type="button"
          onClick={() => setQiblaOpen(false)}
          className="touch-target rounded-full bg-[var(--color-surface)] border border-[var(--color-border)] flex items-center justify-center text-[var(--color-text-secondary)] hover:text-[var(--color-primary)]"
          aria-label="إغلاق بوصلة القبلة"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-6 flex flex-col items-center justify-center gap-4 text-center">
        <div className="flex flex-col items-center gap-1">
          <div className="text-xs font-semibold text-[var(--color-text-muted)]">زاوية القبلة</div>
          <div className="font-display font-bold text-3xl text-[var(--color-primary)] tabular-nums">
            {toArabicDigits(Math.round(bearing))}° ({compassDir})
          </div>
          {heading !== null && (
            <div className="text-xs text-[var(--color-text-secondary)] tabular-nums">
              اتجاهك الحالي: {toArabicDigits(Math.round(heading))}°
              {sensorSourceLabel ? ` • ${sensorSourceLabel}` : ''}
            </div>
          )}
        </div>

        {/* Compass Dial with fixed top phone-heading marker */}
        <div className="relative w-64 h-64 flex items-center justify-center">
          {/* Fixed top reference pointer showing where the phone's top points */}
          <div
            className={`absolute -top-1 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rotate-45 rounded-[2px] border transition-colors ${
              isAligned
                ? 'bg-[var(--color-primary)] border-[var(--color-primary-light)] shadow-[0_0_12px_var(--color-primary)]'
                : 'bg-[var(--color-surface-elevated)] border-[var(--color-border)]'
            }`}
            aria-hidden="true"
          />
          <svg
            viewBox="0 0 240 240"
            className="w-full h-full transition-transform duration-150 ease-out"
            style={{ transform: `rotate(${dialRotation}deg)` }}
            aria-hidden="true"
          >
            <circle
              cx="120"
              cy="120"
              r="112"
              fill="var(--color-surface)"
              stroke={isAligned ? 'var(--color-primary)' : 'var(--color-border)'}
              strokeWidth={isAligned ? '3' : '2'}
            />
            <circle
              cx="120"
              cy="120"
              r="96"
              fill="none"
              stroke="var(--color-separator)"
              strokeWidth="1"
              strokeDasharray="3 5"
            />
            <text
              x="120"
              y="26"
              textAnchor="middle"
              fill="var(--color-primary)"
              fontSize="14"
              fontWeight="700"
            >
              ش
            </text>
            <text
              x="214"
              y="125"
              textAnchor="middle"
              fill="var(--color-text-muted)"
              fontSize="13"
              fontWeight="700"
            >
              ق
            </text>
            <text
              x="120"
              y="224"
              textAnchor="middle"
              fill="var(--color-text-muted)"
              fontSize="13"
              fontWeight="700"
            >
              ج
            </text>
            <text
              x="26"
              y="125"
              textAnchor="middle"
              fill="var(--color-text-muted)"
              fontSize="13"
              fontWeight="700"
            >
              غ
            </text>

            {/* Qibla Arrow rotated to bearing */}
            <g transform={`rotate(${bearing} 120 120)`}>
              <polygon points="120,34 111,64 129,64" fill="var(--color-primary)" />
              <rect
                x="114"
                y="62"
                width="12"
                height="12"
                rx="2"
                fill="var(--color-bg)"
                stroke="var(--color-primary)"
                strokeWidth="2"
              />
              <line
                x1="120"
                y1="74"
                x2="120"
                y2="120"
                stroke="var(--color-primary)"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <circle cx="120" cy="120" r="7" fill="var(--color-primary)" />
            </g>
          </svg>
        </div>

        {sensorStatus === 'waiting' && (
          <div className="text-xs font-medium text-[var(--color-text-secondary)]">
            جارٍ معايرة وقراءة مستشعر البوصلة…
          </div>
        )}

        {sensorStatus === 'requesting' && (
          <button
            type="button"
            onClick={() => void requestIosPermission()}
            className="touch-target px-6 py-3 rounded-2xl bg-[var(--color-primary)] text-[var(--color-primary-contrast)] font-bold text-sm shadow-sm"
          >
            تفعيل مستشعر البوصلة
          </button>
        )}

        {sensorStatus === 'active' && alignment && (
          <div
            role="status"
            aria-live="polite"
            className={`px-5 py-2 rounded-full border text-sm font-bold transition-colors ${
              isAligned
                ? 'bg-[var(--color-primary)] text-[var(--color-primary-contrast)] border-[var(--color-primary)]'
                : 'bg-[var(--color-primary-dim)] text-[var(--color-primary)] border-[var(--color-border)]'
            }`}
          >
            {alignment === 'perfect'
              ? 'أنت متجه نحو القبلة تمامًا ✦'
              : alignment === 'aligned'
                ? 'محاذاة جيدة للقبلة ✦'
                : diff! > 0
                  ? `أدر الجهاز يمينًا (${toArabicDigits(Math.round(Math.abs(diff!)))}°)`
                  : `أدر الجهاز يسارًا (${toArabicDigits(Math.round(Math.abs(diff!)))}°)`}
          </div>
        )}

        {(sensorStatus === 'unsupported' || sensorStatus === 'denied') && (
          <p className="max-w-xs text-xs leading-relaxed text-[var(--color-text-secondary)] bg-[var(--color-surface)] border border-[var(--color-separator)] rounded-xl p-3">
            {sensorStatus === 'denied'
              ? 'تم رفض إذن مستشعر البوصلة. يمكنك الاتجاه يدويًا نحو زاوية '
              : 'مستشعر البوصلة الحقيقي غير متاح على هذا الجهاز أو المتصفح. اتجه نحو زاوية '}
            <strong className="text-[var(--color-primary)]">
              {toArabicDigits(Math.round(bearing))}°
            </strong>{' '}
            ({compassDir}) من الشمال الجغرافي.
          </p>
        )}

        {needsCalibration && (
          <p className="text-xs text-[var(--color-text-muted)] max-w-xs">
            حرّك الهاتف على شكل رقم ٨ لمعايرة البوصلة بدقة.
          </p>
        )}

        <div className="grid grid-cols-2 gap-3 w-full max-w-xs">
          <div className="p-3 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-separator)]">
            <div className="text-[11px] text-[var(--color-text-muted)]">المسافة إلى الكعبة</div>
            <div className="text-sm font-bold text-[var(--color-text-primary)] tabular-nums">
              {formatArabicNumber(distanceKm, 0)} كم
            </div>
          </div>
          <div className="p-3 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-separator)]">
            <div className="text-[11px] text-[var(--color-text-muted)]">
              الموقع ({locationPrecisionLabel})
            </div>
            <div className="text-sm font-bold text-[var(--color-text-primary)] truncate">
              {activeLoc.city || 'مكة المكرمة'}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void handleRefreshGps()}
          disabled={gpsLoading}
          className="touch-target inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)] text-xs font-bold text-[var(--color-primary)] hover:bg-[var(--color-surface-elevated)] disabled:opacity-60"
        >
          {gpsLoading ? (
            <RotateCcw className="w-4 h-4 animate-spin" />
          ) : (
            <LocateFixed className="w-4 h-4" />
          )}
          <span>
            {gpsLoading
              ? 'جارٍ تحديد موقعك عبر GPS…'
              : activeLoc.src === 'gps'
                ? 'تحديث إحداثيات GPS'
                : 'تحديد موقعي بدقة (GPS)'}
          </span>
        </button>

        {gpsError && (
          <p className="text-xs text-[var(--color-error)] max-w-xs" role="alert">
            {gpsError}
          </p>
        )}
      </div>
    </div>
  );
}
