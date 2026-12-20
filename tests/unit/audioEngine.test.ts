import { describe, expect, it, vi, beforeEach } from 'vitest';
import { AudioEngine } from '@/core/audio/audioEngine';

describe('AudioEngine FSM', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'Audio',
      class MockAudio {
        src = '';
        preload = 'none';
        volume = 0.25;
        muted = false;
        paused = true;
        ended = false;
        currentTime = 0;
        duration = 0;
        setAttribute = vi.fn();
        addEventListener = vi.fn();
        canPlayType = vi.fn(() => '');
        play = vi.fn(() => Promise.resolve());
        pause = vi.fn();
        removeAttribute = vi.fn();
        load = vi.fn();
      },
    );
  });

  it('starts in idle state and transitions cleanly between radio and stop', async () => {
    const engine = new AudioEngine();
    expect(engine.getSession().state).toBe('idle');

    await engine.playRadio({
      id: 'eg',
      name: 'إذاعة القرآن الكريم القاهرة',
      cat: 'رسمية',
      country: '🇪🇬',
      url: 'https://stream.radiojar.com/8s5u5tpdtwzuv',
    });

    expect(engine.getSession().mode).toBe('radio');
    expect(engine.getSession().state).toBe('connecting');
    expect(engine.getSession().sessionId).toBe(1);

    engine.stop();
    expect(engine.getSession().state).toBe('idle');
    expect(engine.getSession().sessionId).toBe(2);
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

    // Simulate playing state
    const internalAudio = (
      engine as unknown as { audio: { paused: boolean; pause: ReturnType<typeof vi.fn> } }
    ).audio;
    internalAudio.paused = false;

    engine.pause();
    await engine.resume();
    await vi.advanceTimersByTimeAsync(300);

    expect(internalAudio.pause).not.toHaveBeenCalled();
    vi.useRealTimers();
  });
});
