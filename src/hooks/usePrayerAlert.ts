import { useEffect, useRef } from 'react';
import { calculatePrayerSchedule, getLocalDateKey, getNextPrayer } from '@/services/prayerService';
import { useAppStore } from '@/stores/useAppStore';

/**
 * Plays optional Takbeer alert when an obligatory prayer time arrives,
 * regardless of which tab the user is currently viewing.
 */
export function usePrayerAlert(): void {
  const prayerBellEnabled = useAppStore((s) => s.prayerBellEnabled);
  const location = useAppStore((s) => s.location);
  const madhab = useAppStore((s) => s.madhab);

  const takbeerRef = useRef<HTMLAudioElement | null>(null);
  const lastAlertedTsRef = useRef<number | null>(null);

  useEffect(() => {
    if (!prayerBellEnabled || !location || location.src === 'fallback') return;

    const check = () => {
      const nowMs = Date.now();
      const dateKey = getLocalDateKey(new Date(nowMs));
      const schedule = calculatePrayerSchedule(location, madhab, new Date(`${dateKey}T12:00:00`));
      const next = getNextPrayer(schedule, nowMs, location);
      if (!next) return;
      if (next.remainingMs <= 1500 && lastAlertedTsRef.current !== next.prayer.ts) {
        lastAlertedTsRef.current = next.prayer.ts;
        if (!takbeerRef.current) {
          takbeerRef.current = new Audio('./audio/takbeer.mp3');
        }
        void takbeerRef.current.play().catch(() => {});
      }
    };

    check();
    const id = window.setInterval(check, 1000);
    return () => window.clearInterval(id);
  }, [location, madhab, prayerBellEnabled]);
}
