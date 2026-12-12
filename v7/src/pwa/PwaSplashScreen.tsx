import { useEffect, useState } from 'react';

export function PwaSplashScreen() {
  const [phase, setPhase] = useState<'visible' | 'fading' | 'gone'>(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return 'gone';
    }
    return 'visible';
  });

  useEffect(() => {
    if (phase === 'gone') return;
    const t1 = window.setTimeout(() => setPhase('fading'), 650);
    const t2 = window.setTimeout(() => setPhase('gone'), 1000);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [phase]);

  if (phase === 'gone') return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[var(--z-modal)] bg-[var(--color-bg)] flex flex-col items-center justify-center p-6 text-center transition-opacity duration-350 pointer-events-none ${
        phase === 'fading' ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <div className="pwa-splash-emblem flex flex-col items-center gap-5">
        <div className="relative w-28 h-28 flex items-center justify-center">
          <div className="pwa-splash-ring absolute inset-0 rounded-full border border-dashed border-[var(--color-primary)]/45" />
          <div className="absolute inset-2 rounded-full border border-[var(--color-border)] bg-[var(--color-primary-dim)] shadow-[0_0_32px_var(--color-primary-glow)]" />
          <img src="./icon-simple.svg" alt="" className="relative w-12 h-12" />
        </div>

        <div className="space-y-1.5">
          <div className="font-display font-bold text-2xl sm:text-3xl text-[var(--color-primary)]">
            القرآن الكريم مباشر
          </div>
          <div className="text-xs sm:text-sm text-[var(--color-text-secondary)]">
            إذاعات القرآن · التلاوات · المواقيت والأذكار
          </div>
        </div>
      </div>
    </div>
  );
}
