import { describe, expect, it } from 'vitest';
import {
  calculateQiblaBearing,
  distanceToKaaba,
  getAlignmentState,
  getCompassDirectionAr,
  getShortestAngularDifference,
  smoothAngleCircular,
} from '@/services/qiblaService';

describe('QiblaService', () => {
  it('computes accurate great-circle Qibla bearings and distances', () => {
    const cairoBearing = calculateQiblaBearing(30.0444, 31.2357);
    expect(cairoBearing).toBeGreaterThan(134);
    expect(cairoBearing).toBeLessThan(138);

    const londonBearing = calculateQiblaBearing(51.5072, -0.1276);
    expect(londonBearing).toBeGreaterThan(117);
    expect(londonBearing).toBeLessThan(121);

    const distCairo = distanceToKaaba(30.0444, 31.2357);
    expect(distCairo).toBeGreaterThan(1250);
    expect(distCairo).toBeLessThan(1320);
  });

  it('smooths angles across 0/360 boundary without wrap-around jump', () => {
    const smoothed = smoothAngleCircular(358, 2, 0.5);
    expect(smoothed === 0 || smoothed > 359 || smoothed < 1).toBe(true);
  });

  it('computes signed shortest angular difference and alignment states', () => {
    expect(getShortestAngularDifference(350, 10)).toBe(20);
    expect(getShortestAngularDifference(10, 350)).toBe(-20);
    expect(getAlignmentState(2)).toBe('perfect');
    expect(getAlignmentState(4)).toBe('aligned');
    expect(getAlignmentState(8)).toBe('close');
    expect(getAlignmentState(25)).toBe('off');
    expect(getCompassDirectionAr(0)).toBe('شمال');
    expect(getCompassDirectionAr(90)).toBe('شرق');
  });
});
