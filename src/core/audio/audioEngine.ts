import type HlsType from 'hls.js';
import { failoverEngine } from '@/core/streaming/failoverEngine';
import { isSafeHttpsUrl } from '@/utils/urlSafety';
import type { PlaybackSession, PlaybackState, RadioStation, Recitation } from '@/types/domain';

type Listener = (session: PlaybackSession) => void;

const STALL_TIMEOUT_MS = 15000;
const MAX_RETRY_ATTEMPTS = 4;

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
  private wantPlaying = false;

  private activeStation: RadioStation | null = null;
  private candidates: string[] = [];
  private candidateIdx = 0;
  private activeRecitation: Recitation | null = null;
  private onRecitationEndedCallback: (() => void) | null = null;
  private onPlaybackStartedCallback:
    | ((
        session: PlaybackSession,
        meta: { station?: RadioStation | null; recitation?: Recitation | null },
      ) => void)
    | null = null;
  private segmentEndHandler: (() => void) | null = null;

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
    }
    this.bindAudioEvents();
    this.bindNetworkEvents();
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

  public setOnPlaybackStarted(
    cb:
      | ((
          session: PlaybackSession,
          meta: { station?: RadioStation | null; recitation?: Recitation | null },
        ) => void)
      | null,
  ): void {
    this.onPlaybackStartedCallback = cb;
  }

  public setSegmentWatcher(endMs: number | null, onEnd: (() => void) | null): void {
    this.clearSegmentWatcher();
    if (endMs === null || !onEnd || !Number.isFinite(endMs)) return;
    const handler = () => {
      if (this.session.mode !== 'recitation') return;
      if (this.audio.currentTime * 1000 >= endMs - 40) {
        onEnd();
      }
    };
    this.segmentEndHandler = handler;
    this.audio.addEventListener('timeupdate', handler);
  }

  public clearSegmentWatcher(): void {
    if (this.segmentEndHandler) {
      this.audio.removeEventListener('timeupdate', this.segmentEndHandler);
      this.segmentEndHandler = null;
    }
  }

  public getActiveRecitation(): Recitation | null {
    return this.activeRecitation;
  }

  public getActiveStation(): RadioStation | null {
    return this.activeStation;
  }

  public getCurrentTimeMs(): number {
    return Math.max(0, Math.round((this.audio.currentTime || 0) * 1000));
  }

  public fadeOutAndPause(durationMs = 1500): void {
    const sid = this.sessionId;
    this.wantPlaying = false;
    this.clearTimers();
    void this.fadeOutIfPlaying(durationMs).then(() => {
      if (sid !== this.sessionId || this.wantPlaying) return;
      this.audio.pause();
      if (this.session.state !== 'idle') {
        this.emit({ state: 'paused' as PlaybackState });
        this.updateMediaSession('paused');
      }
    });
  }

  public setVolume(volumePercent: number, muted: boolean): void {
    const clamped = Math.min(100, Math.max(0, volumePercent)) / 100;
    this.targetVolume = clamped;
    this.isMuted = muted;
    this.cancelFade();
    this.audio.volume = clamped;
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
    if (this.isMuted || durationMs <= 0) {
      this.audio.volume = to;
      return Promise.resolve();
    }
    const steps = Math.max(4, Math.round(durationMs / 20));
    const stepMs = durationMs / steps;
    let currentStep = 0;
    this.audio.volume = from;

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

  private bindNetworkEvents(): void {
    if (typeof window === 'undefined') return;
    window.addEventListener('offline', () => {
      if (this.session.mode === 'radio' && this.wantPlaying) {
        this.clearTimers();
        this.emit({
          state: 'offline',
          errorMessage: 'لا يوجد اتصال بالإنترنت',
        });
      }
    });

    window.addEventListener('online', () => {
      if (this.session.mode === 'radio' && this.wantPlaying && this.activeStation) {
        if (this.session.state === 'offline' || this.session.state === 'error') {
          this.retryRadio();
        }
      }
    });
  }

  private bindAudioEvents(): void {
    const isCurrentSession = (sid: number) => sid === this.sessionId;

    this.audio.addEventListener('playing', () => {
      const sid = this.sessionId;
      if (!isCurrentSession(sid)) return;
      this.clearTimers();
      if (this.session.mode === 'radio' && this.session.activeUrl) {
        const latency = this.streamStartMs > 0 ? performance.now() - this.streamStartMs : undefined;
        failoverEngine.recordSuccess(this.session.activeUrl, latency);
      }
      void this.fadeVolume(0, this.targetVolume, 360);
      this.emit({
        state: 'playing',
        retryAttempt: 0,
        errorMessage: null,
      });
      this.onPlaybackStartedCallback?.(this.session, {
        station: this.activeStation,
        recitation: this.activeRecitation,
      });
      this.updateMediaSession('playing');
    });

    this.audio.addEventListener('waiting', () => {
      if (!isCurrentSession(this.sessionId)) return;
      if (this.wantPlaying && this.session.state !== 'loading') {
        this.emit({ state: 'buffering' });
      }
    });

    this.audio.addEventListener('pause', () => {
      if (!isCurrentSession(this.sessionId)) return;
      if (!this.wantPlaying && this.session.state !== 'idle' && this.session.state !== 'ended') {
        this.emit({ state: 'paused' });
        this.updateMediaSession('paused');
      }
    });

    this.audio.addEventListener('timeupdate', () => {
      if (!isCurrentSession(this.sessionId)) return;
      if (this.session.mode === 'recitation') {
        this.emit({
          currentTime: this.audio.currentTime || 0,
          duration: Number.isFinite(this.audio.duration) ? this.audio.duration : 0,
        });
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
      if (!isCurrentSession(this.sessionId)) return;
      if (this.session.mode === 'recitation') {
        this.wantPlaying = false;
        this.emit({ state: 'ended', currentTime: this.session.duration });
        this.onRecitationEndedCallback?.();
      }
    });

    this.audio.addEventListener('error', () => {
      const sid = this.sessionId;
      if (!isCurrentSession(sid)) return;
      if (!this.wantPlaying) return;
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
        this.clearTimers();
        this.emit({
          state: 'paused',
          errorMessage: 'اضغط على زر التشغيل لبدء الاستماع',
        });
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

    this.streamStartMs = performance.now();
    const isHls = /\.m3u8(\?|$)/i.test(url);

    this.stallTimer = window.setTimeout(() => {
      if (sid === this.sessionId && this.wantPlaying && this.session.state !== 'playing') {
        this.handlePlaybackFailure(sid);
      }
    }, STALL_TIMEOUT_MS);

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
      this.destroyHls();
      this.emit({ state: 'offline', errorMessage: 'لا يوجد اتصال بالإنترنت' });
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
          void this.startStreamUrl(nextUrl, sid);
          return;
        }
      }

      const nextRetry = this.session.retryAttempt + 1;
      if (nextRetry <= MAX_RETRY_ATTEMPTS) {
        this.destroyHls();
        const delay = failoverEngine.getRetryDelay(nextRetry);
        this.emit({
          state: 'reconnecting',
          retryAttempt: nextRetry,
          errorMessage: null,
        });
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

    this.destroyHls();
    this.wantPlaying = false;
    this.emit({
      state: 'error',
      errorMessage: 'تعذّر الاتصال بالبث حاليًا. حاول مرة أخرى.',
    });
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

  public async playRadio(station: RadioStation): Promise<void> {
    const sid = ++this.sessionId;
    this.clearSegmentWatcher();
    await this.fadeOutIfPlaying(200);
    if (sid !== this.sessionId) return;
    this.wantPlaying = true;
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

    await this.startStreamUrl(recitation.audioUrl, sid, initialTime);
  }

  public pause(): void {
    const sid = this.sessionId;
    this.wantPlaying = false;
    this.clearTimers();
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
    if (this.session.mode === 'radio' && this.activeStation) {
      await this.playRadio(this.activeStation);
      return;
    }
    if (this.session.mode === 'recitation' && this.activeRecitation) {
      this.cancelFade();
      this.wantPlaying = true;
      const sid = ++this.sessionId;
      try {
        await this.audio.play();
      } catch (err) {
        if (sid !== this.sessionId) return;
        if (err instanceof DOMException && err.name === 'NotAllowedError') {
          this.wantPlaying = false;
          this.emit({ state: 'paused', errorMessage: 'اضغط على زر التشغيل لبدء الاستماع' });
          return;
        }
        await this.playRecitation(this.activeRecitation, this.session.currentTime);
      }
    }
  }

  public stop(): void {
    const sid = ++this.sessionId;
    this.wantPlaying = false;
    this.clearTimers();
    this.clearSegmentWatcher();

    const finishStop = () => {
      if (sid !== this.sessionId) return;
      this.destroyHls();
      this.audio.pause();
      this.audio.removeAttribute('src');
      this.audio.load();
      this.emit({
        sessionId: this.sessionId,
        state: 'idle',
        errorMessage: null,
      });
      this.updateMediaSession('none');
    };

    if (this.audio.paused || this.audio.ended || this.isMuted || this.audio.volume <= 0.01) {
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
  }

  public async retryRadio(): Promise<void> {
    if (this.activeStation) {
      await this.playRadio(this.activeStation);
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
            { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          ],
        });
        navigator.mediaSession.setActionHandler('play', () => void this.resume());
        navigator.mediaSession.setActionHandler('pause', () => this.pause());
        navigator.mediaSession.setActionHandler('stop', () => this.stop());
      }
    } catch {
      // MediaSession unsupported or blocked
    }
  }
}

export const audioEngine = new AudioEngine();
