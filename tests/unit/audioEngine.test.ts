import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { AudioEngine } from '@/core/audio/audioEngine';
import { failoverEngine } from '@/core/streaming/failoverEngine';

class MockAudio {
  src = '';
  preload = 'none';
  volume = 0.25;
  muted = false;
  paused = true;
  ended = false;
  error: MediaError | null = null;
  readyState = 0;
  currentTime = 0;
  duration = 0;
  playbackRate = 1;
  hidden = false;
  listeners = new Map<string, Array<() => void>>();
  setAttribute = vi.fn();
  addEventListener = vi.fn((event: string, cb: () => void) => {
    const list = this.listeners.get(event) ?? [];
    list.push(cb);
    this.listeners.set(event, list);
  });
  emit(event: string) {
    for (const cb of this.listeners.get(event) ?? []) {
      cb();
    }
  }
  canPlayType = vi.fn(() => '');
  play = vi.fn(() => Promise.resolve());
  pause = vi.fn();
  removeAttribute = vi.fn();
  load = vi.fn();
}

describe('AudioEngine FSM', () => {
  let latestAudio: MockAudio;
  const capture = (instance: MockAudio) => {
    latestAudio = instance;
  };

  beforeEach(() => {
    failoverEngine.clear();
    Object.defineProperty(document, 'hidden', { value: false, configurable: true });
    vi.stubGlobal(
      'Audio',
      class extends MockAudio {
        constructor() {
          super();
          capture(this);
        }
      },
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('starts in idle state and transitions cleanly between radio and stop', async () => {
    const engine = new AudioEngine();
    expect(engine.getSession().state).toBe('idle');

    await engine.playRadio({
      id: 'eg',
      name: 'إذاعة القرآن الكريم القاهرة',
      cat: 'رسمية',
      country: '🇪🇬',
      url: 'https://cairo-quran-relay.k5alooood.workers.dev/',
    });

    expect(engine.getSession().mode).toBe('radio');
    expect(engine.getSession().state).toBe('connecting');
    expect(engine.getSession().sessionId).toBe(1);
    expect(latestAudio.preload).toBe('auto');

    engine.stop();
    expect(engine.getSession().state).toBe('idle');
    expect(engine.getSession().sessionId).toBe(2);
    expect(latestAudio.preload).toBe('none');
  });

  it('rejects insecure HTTP radio URLs without starting playback', async () => {
    const engine = new AudioEngine();
    await engine.playRadio({
      id: 'bad',
      name: 'محطة غير آمنة',
      cat: 'رسمية',
      country: '🌐',
      url: 'http://insecure.example.com/stream',
    });
    expect(engine.getSession().state).toBe('error');
    expect(engine.getSession().activeUrl).toBeNull();
  });

  it('prevents stale pause() fade-out from pausing an immediately resumed recitation', async () => {
    vi.useFakeTimers();
    const engine = new AudioEngine();
    await engine.playRecitation({
      reciterId: 1,
      reciterName: 'مشاري العفاسي',
      riwayahId: 1,
      moshafId: 1,
      surahNumber: 1,
      surahName: 'الفاتحة',
      audioUrl: 'https://server8.mp3quran.net/afs/001.mp3',
    });

    latestAudio.paused = false;
    engine.pause();
    await engine.resume();
    await vi.advanceTimersByTimeAsync(300);

    expect(latestAudio.pause).not.toHaveBeenCalled();
  });

  it('reconnects automatically when live radio fires ended (socket EOF during sleep)', async () => {
    const engine = new AudioEngine();
    await engine.playRadio({
      id: 'eg',
      name: 'إذاعة القرآن الكريم القاهرة',
      cat: 'رسمية',
      country: '🇪🇬',
      url: 'https://cairo-quran-relay.k5alooood.workers.dev/',
      bk: 'https://cairo-quran-relay.k5alooood.workers.dev/?mode=redirect',
    });

    latestAudio.paused = false;
    latestAudio.emit('playing');
    expect(engine.getSession().state).toBe('playing');

    latestAudio.ended = true;
    latestAudio.emit('ended');

    expect(engine.getSession().state).toBe('switching-source');
    expect(engine.getSession().activeUrl).toBe(
      'https://cairo-quran-relay.k5alooood.workers.dev/?mode=redirect',
    );
  });

  it('recovers mid-stream radio stall via watchdog after timeout', async () => {
    vi.useFakeTimers();
    const engine = new AudioEngine();
    await engine.playRadio({
      id: 'eg',
      name: 'إذاعة القرآن الكريم القاهرة',
      cat: 'رسمية',
      country: '🇪🇬',
      url: 'https://cairo-quran-relay.k5alooood.workers.dev/',
      bk: 'https://cairo-quran-relay.k5alooood.workers.dev/?mode=redirect',
    });

    latestAudio.paused = false;
    latestAudio.emit('playing');
    latestAudio.emit('waiting');
    expect(engine.getSession().state).toBe('buffering');

    await vi.advanceTimersByTimeAsync(15500);
    expect(engine.getSession().state).toBe('switching-source');
    expect(engine.getSession().isUsingBackup).toBe(true);
  });

  it('snaps volume immediately without zeroing when page is hidden/locked', async () => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    const engine = new AudioEngine();
    engine.setVolume(60, false);

    await engine.playRadio({
      id: 'eg',
      name: 'إذاعة القرآن الكريم القاهرة',
      cat: 'رسمية',
      country: '🇪🇬',
      url: 'https://cairo-quran-relay.k5alooood.workers.dev/',
    });

    latestAudio.volume = 0;
    latestAudio.paused = false;
    latestAudio.emit('playing');
    expect(latestAudio.volume).toBe(0.6);
  });

  it('syncs external OS pause honestly and respects explicit user pause on wake/online', async () => {
    const engine = new AudioEngine();
    await engine.playRadio({
      id: 'eg',
      name: 'إذاعة القرآن الكريم القاهرة',
      cat: 'رسمية',
      country: '🇪🇬',
      url: 'https://cairo-quran-relay.k5alooood.workers.dev/',
    });

    latestAudio.paused = false;
    latestAudio.emit('playing');
    expect(engine.getSession().state).toBe('playing');

    // External OS pause (e.g., phone call / focus loss)
    latestAudio.paused = true;
    latestAudio.emit('pause');
    expect(engine.getSession().state).toBe('paused');

    // Explicit offline -> online auto-reconnects when user did not pause
    await engine.playRadio(
      {
        id: 'eg',
        name: 'إذاعة القرآن الكريم القاهرة',
        cat: 'رسمية',
        country: '🇪🇬',
        url: 'https://cairo-quran-relay.k5alooood.workers.dev/',
      },
      { skipFade: true },
    );
    window.dispatchEvent(new Event('offline'));
    expect(engine.getSession().state).toBe('offline');
    window.dispatchEvent(new Event('online'));
    expect(engine.getSession().state).toBe('connecting');

    // Explicit user pause MUST prevent auto-reconnect on online/visibilitychange
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    engine.pause();
    expect(engine.getSession().state).toBe('paused');
    Object.defineProperty(document, 'hidden', { value: false, configurable: true });
    window.dispatchEvent(new Event('online'));
    document.dispatchEvent(new Event('visibilitychange'));
    expect(engine.getSession().state).toBe('paused');
  });

  it('completes pause() even when setVolume() cancels the in-flight fade timer', async () => {
    vi.useFakeTimers();
    const engine = new AudioEngine();
    await engine.playRecitation({
      reciterId: 1,
      reciterName: 'مشاري العفاسي',
      riwayahId: 1,
      moshafId: 1,
      surahNumber: 1,
      surahName: 'الفاتحة',
      audioUrl: 'https://server8.mp3quran.net/afs/001.mp3',
    });

    latestAudio.paused = false;
    latestAudio.emit('playing');
    engine.pause();
    // Changing volume cancels the 200ms fade; AudioFadeController MUST still resolve so pause() runs
    engine.setVolume(40, false);
    await Promise.resolve();
    await Promise.resolve();

    expect(latestAudio.pause).toHaveBeenCalled();
    expect(engine.getSession().state).toBe('paused');
  });

  it('does not start HLS/stream playback if pause() is called while connecting', async () => {
    const engine = new AudioEngine();
    await engine.playRadio({
      id: 'eg',
      name: 'إذاعة القرآن الكريم القاهرة',
      cat: 'رسمية',
      country: '🇪🇬',
      url: 'https://cairo-quran-relay.k5alooood.workers.dev/',
    });
    const beforeCalls = latestAudio.play.mock.calls.length;
    engine.pause();
    engine.setVolume(30, false);
    await Promise.resolve();
    expect(latestAudio.play.mock.calls.length).toBe(beforeCalls);
    expect(engine.getSession().state).toBe('paused');
  });
});
