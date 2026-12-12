import { useEffect, useRef, useState } from 'react';
import { Compass, X } from 'lucide-react';
import { useDialogFocusTrap } from '@/hooks/useDialogFocusTrap';
import { detectLocation, MAKKAH_FALLBACK } from '@/services/locationService';
import {
  calculateQiblaBearing,
  distanceToKaaba,
  getAlignmentState,
  getCompassDirectionAr,
  getShortestAngularDifference,
  normalizeAngle,
  saveQiblaCache,
  smoothAngleCircular,
} from '@/services/qiblaService';
import { useAppStore } from '@/stores/useAppStore';
import { formatArabicNumber, toArabicDigits } from '@/utils/arabic';

type SensorStatus = 'idle' | 'requesting' | 'active' | 'unsupported' | 'denied';

interface DeviceOrientationEventWithWebkit extends DeviceOrientationEvent {
  webkitCompassHeading?: number;
}

interface DeviceOrientationStaticWithPermission {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

export default function QiblaModal() {
  const qiblaOpen = useAppStore((s) => s.qiblaOpen);
  const setQiblaOpen = useAppStore((s) => s.setQiblaOpen);
  const location = useAppStore((s) => s.location);
  const setLocation = useAppStore((s) => s.setLocation);

  const [heading, setHeading] = useState<number | null>(null);
  const [sensorStatus, setSensorStatus] = useState<SensorStatus>('idle');
  const [needsCalibration, setNeedsCalibration] = useState(false);
  const smoothedHeadingRef = useRef<number | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useDialogFocusTrap(qiblaOpen, dialogRef, () => setQiblaOpen(false));

  const activeLoc = location ?? MAKKAH_FALLBACK;
  const bearing = calculateQiblaBearing(activeLoc.lat, activeLoc.lon);
  const distanceKm = distanceToKaaba(activeLoc.lat, activeLoc.lon);
  const compassDir = getCompassDirectionAr(bearing);

  useEffect(() => {
    if (!qiblaOpen) return;
    if (!location) {
      void detectLocation().then(setLocation);
    } else {
      saveQiblaCache({ lat: location.lat, lon: location.lon, src: location.src });
    }
  }, [qiblaOpen, location, setLocation]);

  useEffect(() => {
    if (!qiblaOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setQiblaOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);

    const DeviceOrient = window.DeviceOrientationEvent as unknown as
      DeviceOrientationStaticWithPermission | undefined;

    if (!DeviceOrient) {
      setSensorStatus('unsupported');
      return () => window.removeEventListener('keydown', onKeyDown);
    }

    if (typeof DeviceOrient.requestPermission === 'function') {
      setSensorStatus('requesting');
      return () => window.removeEventListener('keydown', onKeyDown);
    }

    const handleOrientation = (evt: DeviceOrientationEvent) => {
      const webkitEvt = evt as DeviceOrientationEventWithWebkit;
      let rawHeading: number | null = null;
      if (typeof webkitEvt.webkitCompassHeading === 'number') {
        rawHeading = webkitEvt.webkitCompassHeading;
      } else if (typeof evt.alpha === 'number') {
        const screenAngle = window.screen?.orientation?.angle ?? 0;
        rawHeading = normalizeAngle(360 - evt.alpha + screenAngle);
      }
      if (rawHeading === null || !Number.isFinite(rawHeading)) return;

      const smoothed = smoothAngleCircular(smoothedHeadingRef.current, rawHeading, 0.25);
      smoothedHeadingRef.current = smoothed;
      setHeading(smoothed);
      setSensorStatus('active');
      setNeedsCalibration(false);
    };

    window.addEventListener(
      'deviceorientationabsolute' as keyof WindowEventMap,
      handleOrientation as EventListener,
    );
    window.addEventListener('deviceorientation', handleOrientation);

    const fallbackTimer = window.setTimeout(() => {
      if (smoothedHeadingRef.current === null) {
        setSensorStatus('unsupported');
      }
    }, 1800);

    return () => {
      window.clearTimeout(fallbackTimer);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener(
        'deviceorientationabsolute' as keyof WindowEventMap,
        handleOrientation as EventListener,
      );
      window.removeEventListener('deviceorientation', handleOrientation);
    };
  }, [qiblaOpen, setQiblaOpen]);

  const requestIosPermission = async () => {
    const DeviceOrient = window.DeviceOrientationEvent as unknown as
      DeviceOrientationStaticWithPermission | undefined;
    if (!DeviceOrient?.requestPermission) return;
    try {
      const res = await DeviceOrient.requestPermission();
      if (res === 'granted') {
        setSensorStatus('active');
        setNeedsCalibration(true);
      } else {
        setSensorStatus('denied');
      }
    } catch {
      setSensorStatus('denied');
    }
  };

  if (!qiblaOpen) return null;

  const diff = heading !== null ? getShortestAngularDifference(heading, bearing) : null;
  const alignment = diff !== null ? getAlignmentState(Math.abs(diff)) : null;
  const dialRotation = heading !== null ? -heading : 0;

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

      <div className="flex-1 overflow-y-auto p-6 flex flex-col items-center justify-center gap-5 text-center">
        <div>
          <div className="text-xs font-semibold text-[var(--color-text-muted)]">زاوية القبلة</div>
          <div className="font-display font-bold text-3xl text-[var(--color-primary)] tabular-nums">
            {toArabicDigits(Math.round(bearing))}° ({compassDir})
          </div>
        </div>

        {/* Compass Dial */}
        <div className="relative w-64 h-64 flex items-center justify-center">
          <svg
            viewBox="0 0 240 240"
            className="w-full h-full transition-transform duration-150"
            style={{ transform: `rotate(${dialRotation}deg)` }}
            aria-hidden="true"
          >
            <circle
              cx="120"
              cy="120"
              r="112"
              fill="var(--color-surface)"
              stroke="var(--color-border)"
              strokeWidth="2"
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
              <line
                x1="120"
                y1="62"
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

        {sensorStatus === 'requesting' && (
          <button
            type="button"
            onClick={() => void requestIosPermission()}
            className="px-6 py-3 rounded-2xl bg-[var(--color-primary)] text-[var(--color-primary-contrast)] font-bold text-sm"
          >
            تفعيل مستشعر البوصلة
          </button>
        )}

        {sensorStatus === 'active' && alignment && (
          <div className="px-5 py-2 rounded-full bg-[var(--color-primary-dim)] border border-[var(--color-border)] text-sm font-bold text-[var(--color-primary)]">
            {alignment === 'perfect'
              ? 'أنت متجه نحو القبلة تمامًا ✦'
              : alignment === 'aligned'
                ? 'محاذاة جيدة للقبلة'
                : diff! > 0
                  ? `أدر الجهاز يمينًا (${toArabicDigits(Math.round(Math.abs(diff!)))}°)`
                  : `أدر الجهاز يسارًا (${toArabicDigits(Math.round(Math.abs(diff!)))}°)`}
          </div>
        )}

        {(sensorStatus === 'unsupported' || sensorStatus === 'denied') && (
          <p className="max-w-xs text-xs text-[var(--color-text-secondary)] bg-[var(--color-surface)] border border-[var(--color-separator)] rounded-xl p-3">
            مستشعر البوصلة غير متاح على هذا الجهاز. اتجه نحو زاوية{' '}
            <strong className="text-[var(--color-primary)]">
              {toArabicDigits(Math.round(bearing))}°
            </strong>{' '}
            ({compassDir}).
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
            <div className="text-[11px] text-[var(--color-text-muted)]">الموقع</div>
            <div className="text-sm font-bold text-[var(--color-text-primary)] truncate">
              {activeLoc.city || 'مكة المكرمة'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
