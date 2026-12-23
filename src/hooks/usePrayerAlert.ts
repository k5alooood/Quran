import { useEffect, useRef } from 'react';
import {
  OBLIGATORY_PRAYER_KEYS,
  calculatePrayerSchedule,
  getNextPrayer,
} from '@/services/prayerService';
import { useAppStore } from '@/stores/useAppStore';

const ARRIVAL_GRACE_MS = 60_000;

/**
 * Plays optional Takbeer alert when an obligatory prayer time arrives,
 * regardless of which tab the user is currently viewing.
 * Uses the selected city's timezone and a 60s catch window so throttled
 * background ticks don't miss arrival (still requires the app to be open).
 */
export function usePrayerAlert(): void {
  const prayerBellEnabled = useAppStore((s) => s.prayerBellEnabled);
  const location = useAppStore((s) => s.location);
  const madhab = useAppStore((s) => s.madhab);

  const takbeerRef = useRef<HTMLAudioElement | null>(null);
  const lastAlertedTsRef = useRef<number | null>(null);
  const lastCheckMsRef = useRef<number | null>(null);

  useEffect(() => {
    if (!prayerBellEnabled || !location || location.src === 'fallback') {
      lastCheckMsRef.current = null;
      return;
    }

    const check = () => {
      const nowMs = Date.now();
      const prevCheckMs = lastCheckMsRef.current;
      lastCheckMsRef.current = nowMs;

      const schedule = calculatePrayerSchedule(location, madhab, new Date(nowMs));
      const arrivedPrayer = schedule.prayers.find(
        (p) =>
          OBLIGATORY_PRAYER_KEYS.includes(p.key) &&
          p.ts <= nowMs &&
          nowMs - p.ts <= ARRIVAL_GRACE_MS &&
          (prevCheckMs === null ? nowMs - p.ts <= 2000 : p.ts > prevCheckMs),
      );

      const next = getNextPrayer(schedule, nowMs, location);
      const dueTs = arrivedPrayer?.ts ?? (next && next.remainingMs <= 1500 ? next.prayer.ts : null);

      if (dueTs !== null && lastAlertedTsRef.current !== dueTs) {
        lastAlertedTsRef.current = dueTs;
        if (!takbeerRef.current) {
          takbeerRef.current = new Audio('./audio/takbeer.mp3');
          takbeerRef.current.volume = 0.6;
        }
        void takbeerRef.current.play().catch(() => {});
      }
    };

    check();
    const id = window.setInterval(check, 5000);
    document.addEventListener('visibilitychange', check);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', check);
    };
  }, [location, madhab, prayerBellEnabled]);
}
