/**
 * Safe volume fade controller that ALWAYS resolves cancelled Promises
 * and skips setInterval timers when the page is hidden/locked.
 */
export class AudioFadeController {
  private timer: number | null = null;
  private resolvePending: (() => void) | null = null;

  public cancel(): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    if (this.resolvePending) {
      const done = this.resolvePending;
      this.resolvePending = null;
      done();
    }
  }

  public fade(
    audio: HTMLAudioElement,
    from: number,
    to: number,
    durationMs: number,
    options: { muted: boolean; hidden: boolean },
  ): Promise<void> {
    this.cancel();
    if (options.muted || durationMs <= 0 || options.hidden) {
      try {
        audio.volume = to;
      } catch {
        // Ignore read-only volume on iOS
      }
      return Promise.resolve();
    }

    const steps = Math.max(4, Math.round(durationMs / 20));
    const stepMs = durationMs / steps;
    let currentStep = 0;

    try {
      audio.volume = from;
    } catch {
      return Promise.resolve();
    }

    return new Promise((resolve) => {
      this.resolvePending = resolve;
      this.timer = window.setInterval(() => {
        currentStep += 1;
        const progress = Math.min(1, currentStep / steps);
        const eased = progress < 0.5 ? 2 * progress * progress : 1 - (-2 * progress + 2) ** 2 / 2;
        try {
          audio.volume = Math.min(1, Math.max(0, from + (to - from) * eased));
        } catch {
          // Ignore read-only volume on iOS
        }
        if (currentStep >= steps) {
          this.cancel();
        }
      }, stepMs);
    });
  }
}
