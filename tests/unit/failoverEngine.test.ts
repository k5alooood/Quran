import { describe, expect, it, beforeEach } from 'vitest';
import { FailoverEngine } from '@/core/streaming/failoverEngine';
import { isSafeHttpsUrl } from '@/core/validation/schemas';

describe('FailoverEngine & URL Security', () => {
  let engine: FailoverEngine;

  beforeEach(() => {
    localStorage.clear();
    engine = new FailoverEngine({});
  });

  it('accepts only HTTPS URLs and rejects insecure/malformed URLs', () => {
    expect(isSafeHttpsUrl('https://stream.radiojar.com/8s5u5tpdtwzuv')).toBe(true);
    expect(isSafeHttpsUrl('http://stream.radiojar.com/8s5u5tpdtwzuv')).toBe(false);
    expect(isSafeHttpsUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeHttpsUrl('data:text/plain,hello')).toBe(false);
    expect(isSafeHttpsUrl('not-a-url')).toBe(false);
    expect(isSafeHttpsUrl('')).toBe(false);
  });

  it('ranks healthy primary first and promotes backup after 2 consecutive failures', () => {
    const station = {
      url: 'https://primary.example.com/live',
      bk: 'https://backup1.example.com/live',
      bk2: 'https://backup2.example.com/live',
    };

    expect(engine.rankCandidates(station)[0]).toBe(station.url);

    engine.recordFailure(station.url);
    engine.recordFailure(station.url);
    const rankedAfterFail = engine.rankCandidates(station);
    expect(rankedAfterFail[0]).toBe(station.bk);

    engine.recordFailure(station.bk!);
    engine.recordFailure(station.bk!);
    expect(engine.rankCandidates(station)[0]).toBe(station.bk2);
  });

  it('restores primary score after recovery', () => {
    const url = 'https://primary.example.com/live';
    engine.recordFailure(url);
    engine.recordFailure(url);
    const lowScore = engine.scoreStream(url, 0);
    engine.recordSuccess(url, 320);
    const recoveredScore = engine.scoreStream(url, 0);
    expect(recoveredScore).toBeGreaterThan(lowScore);
  });

  it('computes bounded exponential backoff with jitter', () => {
    const d1 = engine.getRetryDelay(1);
    const d3 = engine.getRetryDelay(3);
    const d5 = engine.getRetryDelay(5);
    expect(d1).toBeGreaterThanOrEqual(1700);
    expect(d1).toBeLessThanOrEqual(2300);
    expect(d3).toBeGreaterThanOrEqual(8500);
    expect(d3).toBeLessThanOrEqual(11500);
    expect(d5).toBeGreaterThanOrEqual(25500);
    expect(d5).toBeLessThanOrEqual(34500);
  });
});
