import type HlsType from 'hls.js';
import { failoverEngine } from '@/core/streaming/failoverEngine';
import { isSafeHttpsUrl } from '@/utils/urlSafety';
import type { PlaybackSession, PlaybackState, RadioStation, Recitation } from '@/types/domain';

type Listener = (session: PlaybackSession) => void;

const STALL_TIMEOUT_MS = 15000;
const MAX_RETRY_ATTEMPTS = 6;
const POSITION_STATE_INTERVAL_MS = 2000;

function resolveAssetUrl(relativePath: string): string {
  if (typeof window === 'undefined' || !window.location?.href) return relativePath;
  try {
    return new URL(relativePath, window.location.href).href;
  } catch {
    return relativePath;
  }
}

export class AudioEngine {
  private audio: HTMLAudioElement;
  private hls: HlsType | null = null;
  private listeners = new Set<Listener>();
  private sessionId = 0;
  private retryTimer: number | null = null;
  private stallTimer: number | null = null;
  private fadeTimer: number | null = null;
  private targetVolume = 0.25;
  private isMuted = false;
  private streamStartMs = 0;
  private lastProgressMs = 0;
  private lastPositionSyncMs = 0;
  private wantPlaying = false;
  private userPausedOrStopped = false;
  private needsReconnectOnWake = false;

  private activeStation: RadioStation | null = null;
  private candidates: string[] = [];
  private candidateIdx = 0;
  private activeRecitation: Recitation | null = null;
  private onRecitationEndedCallback: (() => void) | null = null;
  private onPrevTrackCallback: (() => void) | null = null;
  private onNextTrackCallback: (() => void) | null = null;

  private session: PlaybackSession = {
    sessionId: 0,
    mode: null,
    state: 'idle',
    title: 'اختر إذاعة أو تلاوة للبدء',
    subtitle: 'القرآن الكريم مباشر',
    activeUrl: null,
    isUsingBackup: false,
    retryAttempt: 0,
    errorMessage: null,
    currentTime: 0,
    duration: 0,
  };

  constructor() {
    this.audio = new Audio();
    this.audio.preload = 'none';
    if (typeof this.audio.setAttribute === 'function') {
      this.audio.setAttribute('playsinline', '');
      this.audio.setAttribute('webkit-playsinline', '');
      this.audio.setAttribute('x-webkit-airplay', 'allow');
      this.audio.setAttribute('aria-hidden', 'true');
    }
    this.mountAudioElement();
    this.bindAudioEvents();
    this.bindNetworkEvents();
  }

  private mountAudioElement(): void {
    if (typeof document === 'undefined' || !document.body) return;
    if (typeof Node !== 'undefined' && this.audio instanceof Node && !this.audio.isConnected) {
      this.audio.hidden = true;
      document.body.appendChild(this.audio);
    }
  }

  private isPageHidden(): boolean {
    return typeof document !== 'undefined' && Boolean(document.hidden);
  }

  private emit(patch: Partial<PlaybackSession>): void {
    this.session = { ...this.session, ...patch };
    for (const listener of this.listeners) {
      listener(this.session);
    }
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.session);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSession(): PlaybackSession {
    return this.session;
  }

  public setOnRecitationEnded(cb: (() => void) | null): void {
    this.onRecitationEndedCallback = cb;
  }

  public setTrackHandlers(onPrev: (() => void) | null, onNext: (() => void) | null): void {
    this.onPrevTrackCallback = onPrev;
    this.onNextTrackCallback = onNext;
  }

  public setVolume(volumePercent: number, muted: boolean): void {
    const clamped = Math.min(100, Math.max(0, volumePercent)) / 100;
    this.targetVolume = clamped;
    this.isMuted = muted;
    this.cancelFade();
    try {
      this.audio.volume = clamped;
    } catch {
      // Ignore read-only volume on iOS
    }
    this.audio.muted = muted;
  }

  private cancelFade(): void {
    if (this.fadeTimer !== null) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
  }

  private fadeVolume(from: number, to: number, durationMs: number): Promise<void> {
    this.cancelFade();
    // Never delay or zero volume with throttled setInterval timers when hidden/locked
    if (this.isMuted || durationMs <= 0 || this.isPageHidden()) {
      try {
        this.audio.volume = to;
      } catch {
        // Ignore read-only volume on iOS
      }
      return Promise.resolve();
    }
    const steps = Math.max(4, Math.round(durationMs / 20));
    const stepMs = durationMs / steps;
    let currentStep = 0;
    try {
      this.audio.volume = from;
    } catch {
      return Promise.resolve();
    }

    return new Promise((resolve) => {
      this.fadeTimer = window.setInterval(() => {
        currentStep += 1;
        const progress = Math.min(1, currentStep / steps);
        const eased = progress < 0.5 ? 2 * progress * progress : 1 - (-2 * progress + 2) ** 2 / 2;
        try {
          this.audio.volume = Math.min(1, Math.max(0, from + (to - from) * eased));
        } catch {
          // Ignore read-only volume on iOS
        }
        if (currentStep >= steps) {
          this.cancelFade();
          resolve();
        }
      }, stepMs);
    });
  }

  private async fadeOutIfPlaying(durationMs = 220): Promise<void> {
    if (this.isPageHidden()) return;
    if (!this.audio.paused && !this.audio.ended && !this.isMuted) {
      const startVol = this.audio.volume;
      if (startVol > 0.01) {
        await this.fadeVolume(startVol, 0, durationMs);
      }
    }
  }

  private clearTimers(): void {
    if (this.retryTimer !== null) {
      window.clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
    if (this.stallTimer !== null) {
      window.clearTimeout(this.stallTimer);
      this.stallTimer = null;
    }
  }

  private armStallWatchdog(sid: number): void {
    if (this.stallTimer !== null) {
      window.clearTimeout(this.stallTimer);
    }
    this.stallTimer = window.setTimeout(() => {
      if (sid === this.sessionId && this.wantPlaying && !this.userPausedOrStopped) {
        this.handlePlaybackFailure(sid);
      }
    }, STALL_TIMEOUT_MS);
  }

  private destroyHls(): void {
    if (this.hls) {
      try {
        this.hls.destroy();
      } catch {
        // Ignore cleanup errors
      }
      this.hls = null;
    }
  }

  private attemptWakeRecovery(): void {
    if (this.session.mode !== 'radio' || !this.activeStation || this.userPausedOrStopped) return;
    const needsRetry =
      this.needsReconnectOnWake ||
      this.audio.ended ||
      Boolean(this.audio.error) ||
      this.session.state === 'offline' ||
      this.session.state === 'error';
    if (needsRetry) {
      void this.retryRadio();
      return;
    }
    const isStalledWaiting =
      this.wantPlaying &&
      (this.session.state === 'buffering' ||
        this.session.state === 'connecting' ||
        this.session.state === 'reconnecting' ||
        this.session.state === 'switching-source') &&
      Date.now() - this.lastProgressMs > STALL_TIMEOUT_MS;
    if (isStalledWaiting) {
      void this.retryRadio();
    }
  }

  private bindNetworkEvents(): void {
    if (typeof window === 'undefined') return;
    window.addEventListener('offline', () => {
      if (this.session.mode === 'radio' && this.wantPlaying && !this.userPausedOrStopped) {
        this.needsReconnectOnWake = true;
        this.clearTimers();
        this.emit({
          state: 'offline',
          errorMessage: 'لا يوجد اتصال بالإنترنت',
        });
        this.updateMediaSession('paused');
      }
    });

    window.addEventListener('online', () => {
      this.attemptWakeRecovery();
    });

    window.addEventListener('pageshow', () => {
      this.attemptWakeRecovery();
    });

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) {
          this.attemptWakeRecovery();
        }
      });
    }
  }

  private bindAudioEvents(): void {
    const isCurrentSession = (sid: number) => sid === this.sessionId;

    this.audio.addEventListener('playing', () => {
      const sid = this.sessionId;
      if (!isCurrentSession(sid)) return;
      this.clearTimers();
      this.needsReconnectOnWake = false;
      this.lastProgressMs = Date.now();
      if (this.session.mode === 'radio' && this.session.activeUrl) {
        const latency = this.streamStartMs > 0 ? performance.now() - this.streamStartMs : undefined;
        failoverEngine.recordSuccess(this.session.activeUrl, latency);
      }
      // Keep audible immediately when waking/reconnecting in background; soft ramp only in foreground
      const startVol = this.isPageHidden() ? this.targetVolume : this.targetVolume * 0.35;
      void this.fadeVolume(startVol, this.targetVolume, 260);
      this.emit({
        state: 'playing',
        retryAttempt: 0,
        errorMessage: null,
      });
      this.updateMediaSession('playing');
    });

    this.audio.addEventListener('waiting', () => {
      const sid = this.sessionId;
      if (!isCurrentSession(sid)) return;
      if (this.wantPlaying && !this.userPausedOrStopped) {
        if (this.session.state !== 'loading' && this.session.state !== 'connecting') {
          this.emit({ state: 'buffering' });
        }
        this.armStallWatchdog(sid);
      }
    });

    this.audio.addEventListener('stalled', () => {
      const sid = this.sessionId;
      if (!isCurrentSession(sid)) return;
      if (this.wantPlaying && !this.userPausedOrStopped && !this.audio.paused) {
        this.armStallWatchdog(sid);
      }
    });

    this.audio.addEventListener('pause', () => {
      if (!isCurrentSession(this.sessionId)) return;
      if (this.session.state === 'idle' || this.session.state === 'ended') return;
      if (!this.wantPlaying) {
        this.emit({ state: 'paused' });
        this.updateMediaSession('paused');
        return;
      }
      // External OS pause (call, Bluetooth disconnect, audio focus loss) without error/EOF:
      // reflect paused state honestly instead of staying stuck on "playing"
      if (
        !this.userPausedOrStopped &&
        this.session.state === 'playing' &&
        !this.audio.ended &&
        !this.audio.error
      ) {
        this.wantPlaying = false;
        this.clearTimers();
        this.emit({ state: 'paused' });
        this.updateMediaSession('paused');
      }
    });

    this.audio.addEventListener('timeupdate', () => {
      if (!isCurrentSession(this.sessionId)) return;
      this.lastProgressMs = Date.now();
      if (this.session.mode === 'recitation') {
        const currentTime = this.audio.currentTime || 0;
        const duration = Number.isFinite(this.audio.duration) ? this.audio.duration : 0;
        this.emit({ currentTime, duration });
        this.syncMediaPositionState(currentTime, duration);
      }
    });

    this.audio.addEventListener('loadedmetadata', () => {
      if (!isCurrentSession(this.sessionId)) return;
      if (this.session.mode === 'recitation') {
        this.emit({
          duration: Number.isFinite(this.audio.duration) ? this.audio.duration : 0,
        });
      }
    });

    this.audio.addEventListener('ended', () => {
      const sid = this.sessionId;
      if (!isCurrentSession(sid)) return;
      if (this.session.mode === 'recitation') {
        this.wantPlaying = false;
        this.clearTimers();
        this.emit({ state: 'ended', currentTime: this.session.duration });
        this.onRecitationEndedCallback?.();
        return;
      }
      // Live radio streams should never "end"; EOF during sleep/handoff means dropped socket
      if (this.session.mode === 'radio' && this.wantPlaying && !this.userPausedOrStopped) {
        this.handlePlaybackFailure(sid);
      }
    });

    this.audio.addEventListener('error', () => {
      const sid = this.sessionId;
      if (!isCurrentSession(sid)) return;
      if (!this.wantPlaying || this.userPausedOrStopped) return;
      this.handlePlaybackFailure(sid);
    });
  }

  private async playAudioSafely(sid: number): Promise<boolean> {
    try {
      await this.audio.play();
      return true;
    } catch (err) {
      if (sid !== this.sessionId) return false;
      if (err instanceof DOMException && err.name === 'NotAllowedError') {
        this.wantPlaying = false;
        this.userPausedOrStopped = true;
        this.needsReconnectOnWake = false;
        this.clearTimers();
        this.emit({
          state: 'paused',
          errorMessage: 'اضغط على زر التشغيل لبدء الاستماع',
        });
        this.updateMediaSession('paused');
        return false;
      }
      this.handlePlaybackFailure(sid);
      return false;
    }
  }

  private applyInitialTime(sid: number, initialTime: number): void {
    if (initialTime <= 0) return;
    if (this.audio.readyState >= 1) {
      try {
        this.audio.currentTime = initialTime;
      } catch {
        // Ignore seek errors before duration is known
      }
      return;
    }
    const onMetadata = () => {
      if (sid !== this.sessionId) return;
      try {
        this.audio.currentTime = initialTime;
      } catch {
        // Ignore seek errors
      }
    };
    this.audio.addEventListener('loadedmetadata', onMetadata, { once: true });
  }

  private async startStreamUrl(url: string, sid: number, initialTime = 0): Promise<void> {
    if (sid !== this.sessionId) return;
    this.destroyHls();
    this.clearTimers();
    this.mountAudioElement();
    this.audio.preload = 'auto';

    this.streamStartMs = performance.now();
    this.lastProgressMs = Date.now();
    const isHls = /\.m3u8(\?|$)/i.test(url);

    this.armStallWatchdog(sid);

    if (isHls && !this.audio.canPlayType('application/vnd.apple.mpegurl')) {
      try {
        const HlsModule = await import('hls.js');
        if (sid !== this.sessionId) return;
        const Hls = HlsModule.default;
        if (Hls.isSupported()) {
          const hls = new Hls({
            enableWorker: true,
            lowLatencyMode: false,
            backBufferLength: 30,
            maxBufferLength: 60,
            maxMaxBufferLength: 120,
            fragLoadingMaxRetry: 6,
            manifestLoadingMaxRetry: 4,
            levelLoadingMaxRetry: 4,
          });
          this.hls = hls;
          hls.on(Hls.Events.ERROR, (_evt, data) => {
            if (sid !== this.sessionId) return;
            if (data.fatal) {
              this.handlePlaybackFailure(sid);
            }
          });
          hls.loadSource(url);
          hls.attachMedia(this.audio);
          await this.playAudioSafely(sid);
          return;
        }
      } catch {
        if (sid !== this.sessionId) return;
        this.handlePlaybackFailure(sid);
        return;
      }
    }

    this.audio.src = url;
    this.applyInitialTime(sid, initialTime);
    await this.playAudioSafely(sid);
  }

  private handlePlaybackFailure(sid: number): void {
    if (sid !== this.sessionId) return;
    this.clearTimers();

    if (typeof navigator !== 'undefined' && !navigator.onLine && this.session.mode === 'radio') {
      this.needsReconnectOnWake = true;
      this.emit({ state: 'offline', errorMessage: 'لا يوجد اتصال بالإنترنت' });
      this.updateMediaSession('paused');
      return;
    }

    if (this.session.mode === 'radio' && this.activeStation) {
      if (this.session.activeUrl) {
        failoverEngine.recordFailure(this.session.activeUrl);
      }
      const nextIdx = this.candidateIdx + 1;
      if (nextIdx < this.candidates.length) {
        this.candidateIdx = nextIdx;
        const nextUrl = this.candidates[nextIdx];
        if (nextUrl) {
          this.emit({
            state: 'switching-source',
            activeUrl: nextUrl,
            isUsingBackup: nextIdx > 0,
          });
          this.updateMediaSession('playing');
          void this.startStreamUrl(nextUrl, sid);
          return;
        }
      }

      const nextRetry = this.session.retryAttempt + 1;
      if (nextRetry <= MAX_RETRY_ATTEMPTS) {
        const delay = failoverEngine.getRetryDelay(nextRetry);
        this.emit({
          state: 'reconnecting',
          retryAttempt: nextRetry,
          errorMessage: null,
        });
        this.updateMediaSession('playing');
        this.retryTimer = window.setTimeout(() => {
          if (sid !== this.sessionId || !this.wantPlaying || !this.activeStation) return;
          this.candidates = failoverEngine.rankCandidates(this.activeStation);
          this.candidateIdx = 0;
          const url = this.candidates[0];
          if (url) {
            this.emit({ activeUrl: url, isUsingBackup: false });
            void this.startStreamUrl(url, sid);
          }
        }, delay);
        return;
      }
    }

    this.wantPlaying = false;
    this.needsReconnectOnWake = this.session.mode === 'radio' && !this.userPausedOrStopped;
    this.emit({
      state: 'error',
      errorMessage: 'تعذّر الاتصال بالبث حاليًا. حاول مرة أخرى.',
    });
    this.updateMediaSession('paused');
  }

  public selectStationPreview(station: RadioStation): void {
    this.activeStation = station;
    this.activeRecitation = null;
    this.emit({
      mode: 'radio',
      state: 'idle',
      title: station.name,
      subtitle: station.cat,
      activeUrl: station.url,
      errorMessage: null,
      currentTime: 0,
      duration: 0,
    });
  }

  public async playRadio(station: RadioStation, options?: { skipFade?: boolean }): Promise<void> {
    const sid = ++this.sessionId;
    if (!options?.skipFade) {
      await this.fadeOutIfPlaying(200);
      if (sid !== this.sessionId) return;
    }
    this.wantPlaying = true;
    this.userPausedOrStopped = false;
    this.needsReconnectOnWake = false;
    this.activeStation = station;
    this.activeRecitation = null;
    this.candidates = failoverEngine.rankCandidates(station);
    this.candidateIdx = 0;

    const firstUrl = this.candidates[0];
    if (!firstUrl) {
      this.wantPlaying = false;
      this.emit({
        sessionId: sid,
        mode: 'radio',
        state: 'error',
        title: station.name,
        subtitle: station.cat,
        activeUrl: null,
        errorMessage: 'لا يوجد رابط بث آمن لهذه المحطة',
      });
      this.updateMediaSession('none');
      return;
    }

    this.emit({
      sessionId: sid,
      mode: 'radio',
      state: 'connecting',
      title: station.name,
      subtitle: station.cat,
      activeUrl: firstUrl,
      isUsingBackup: false,
      retryAttempt: 0,
      errorMessage: null,
      currentTime: 0,
      duration: 0,
    });
    this.updateMediaSession('playing');

    await this.startStreamUrl(firstUrl, sid);
  }

  public async playRecitation(recitation: Recitation, initialTime = 0): Promise<void> {
    if (!isSafeHttpsUrl(recitation.audioUrl)) {
      this.emit({
        state: 'error',
        errorMessage: 'رابط التلاوة غير صالح',
      });
      return;
    }
    const sid = ++this.sessionId;
    await this.fadeOutIfPlaying(200);
    if (sid !== this.sessionId) return;
    this.wantPlaying = true;
    this.userPausedOrStopped = false;
    this.needsReconnectOnWake = false;
    this.activeStation = null;
    this.activeRecitation = recitation;
    this.candidates = [recitation.audioUrl];
    this.candidateIdx = 0;

    this.emit({
      sessionId: sid,
      mode: 'recitation',
      state: 'loading',
      title: `سورة ${recitation.surahName}`,
      subtitle: recitation.reciterName,
      activeUrl: recitation.audioUrl,
      isUsingBackup: false,
      retryAttempt: 0,
      errorMessage: null,
      currentTime: initialTime,
      duration: 0,
    });
    this.updateMediaSession('playing');

    await this.startStreamUrl(recitation.audioUrl, sid, initialTime);
  }

  public pause(): void {
    const sid = this.sessionId;
    this.wantPlaying = false;
    this.userPausedOrStopped = true;
    this.needsReconnectOnWake = false;
    this.clearTimers();
    if (this.isPageHidden()) {
      this.cancelFade();
      this.audio.pause();
      if (this.session.state !== 'idle') {
        this.emit({ state: 'paused' as PlaybackState });
        this.updateMediaSession('paused');
      }
      return;
    }
    void this.fadeOutIfPlaying(200).then(() => {
      if (sid !== this.sessionId || this.wantPlaying) return;
      this.audio.pause();
      if (this.session.state !== 'idle') {
        this.emit({ state: 'paused' as PlaybackState });
        this.updateMediaSession('paused');
      }
    });
  }

  public async resume(): Promise<void> {
    this.userPausedOrStopped = false;
    this.needsReconnectOnWake = false;
    if (this.session.mode === 'radio' && this.activeStation) {
      await this.playRadio(this.activeStation, { skipFade: true });
      return;
    }
    if (this.session.mode === 'recitation' && this.activeRecitation) {
      this.cancelFade();
      this.wantPlaying = true;
      const sid = ++this.sessionId;
      try {
        this.audio.volume = this.targetVolume;
      } catch {
        // Ignore read-only volume on iOS
      }
      try {
        await this.audio.play();
      } catch (err) {
        if (sid !== this.sessionId) return;
        if (err instanceof DOMException && err.name === 'NotAllowedError') {
          this.wantPlaying = false;
          this.userPausedOrStopped = true;
          this.emit({ state: 'paused', errorMessage: 'اضغط على زر التشغيل لبدء الاستماع' });
          this.updateMediaSession('paused');
          return;
        }
        await this.playRecitation(this.activeRecitation, this.session.currentTime);
      }
    }
  }

  public stop(): void {
    const sid = ++this.sessionId;
    this.wantPlaying = false;
    this.userPausedOrStopped = true;
    this.needsReconnectOnWake = false;
    this.clearTimers();

    const finishStop = () => {
      if (sid !== this.sessionId) return;
      this.destroyHls();
      this.audio.pause();
      this.audio.preload = 'none';
      this.audio.removeAttribute('src');
      this.audio.load();
      this.emit({
        sessionId: this.sessionId,
        state: 'idle',
        errorMessage: null,
      });
      this.updateMediaSession('none');
    };

    if (
      this.isPageHidden() ||
      this.audio.paused ||
      this.audio.ended ||
      this.isMuted ||
      this.audio.volume <= 0.01
    ) {
      finishStop();
      return;
    }

    void this.fadeOutIfPlaying(180).then(finishStop);
  }

  public seek(timeSeconds: number): void {
    if (this.session.mode !== 'recitation') return;
    if (!Number.isFinite(timeSeconds) || timeSeconds < 0) return;
    this.audio.currentTime = timeSeconds;
    this.emit({ currentTime: timeSeconds });
    this.syncMediaPositionState(timeSeconds, this.session.duration, true);
  }

  public async retryRadio(): Promise<void> {
    if (this.activeStation) {
      await this.playRadio(this.activeStation, { skipFade: true });
    }
  }

  private syncMediaPositionState(currentTime: number, duration: number, force = false): void {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    if (typeof navigator.mediaSession.setPositionState !== 'function') return;
    if (!Number.isFinite(duration) || duration <= 0) return;
    const now = Date.now();
    if (!force && now - this.lastPositionSyncMs < POSITION_STATE_INTERVAL_MS) return;
    this.lastPositionSyncMs = now;
    try {
      navigator.mediaSession.setPositionState({
        duration,
        position: Math.min(duration, Math.max(0, currentTime)),
        playbackRate: this.audio.playbackRate || 1,
      });
    } catch {
      // Unsupported or invalid position state
    }
  }

  private updateMediaSession(playbackState: MediaSessionPlaybackState): void {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.playbackState = playbackState;
      if (playbackState !== 'none') {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: this.session.title,
          artist: this.session.subtitle,
          album: 'القرآن الكريم مباشر',
          artwork: [
            { src: resolveAssetUrl('./icon-192.png'), sizes: '192x192', type: 'image/png' },
            { src: resolveAssetUrl('./icon-512.png'), sizes: '512x512', type: 'image/png' },
          ],
        });
        navigator.mediaSession.setActionHandler('play', () => void this.resume());
        navigator.mediaSession.setActionHandler('pause', () => this.pause());
        navigator.mediaSession.setActionHandler('stop', () => this.stop());
        if (this.session.mode === 'recitation') {
          navigator.mediaSession.setActionHandler(
            'previoustrack',
            this.onPrevTrackCallback ? () => this.onPrevTrackCallback?.() : null,
          );
          navigator.mediaSession.setActionHandler(
            'nexttrack',
            this.onNextTrackCallback ? () => this.onNextTrackCallback?.() : null,
          );
          navigator.mediaSession.setActionHandler('seekbackward', () =>
            this.seek(Math.max(0, (this.audio.currentTime || 0) - 10)),
          );
          navigator.mediaSession.setActionHandler('seekforward', () =>
            this.seek((this.audio.currentTime || 0) + 10),
          );
        } else {
          navigator.mediaSession.setActionHandler('previoustrack', null);
          navigator.mediaSession.setActionHandler('nexttrack', null);
          navigator.mediaSession.setActionHandler('seekbackward', null);
          navigator.mediaSession.setActionHandler('seekforward', null);
        }
      }
    } catch {
      // MediaSession unsupported or blocked
    }
  }
}

export const audioEngine = new AudioEngine();
