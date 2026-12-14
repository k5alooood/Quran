import { describe, expect, it } from 'vitest';
import {
  calculateQiblaBearing,
  distanceToKaaba,
  extractCompassHeading,
  getAlignmentState,
  getCompassDirectionAr,
  getShortestAngularDifference,
  quaternionToCompassHeading,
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

  it('converts W3C AbsoluteOrientationSensor quaternions to compass headings', () => {
    // Identity quaternion: flat device pointing North (0°)
    expect(quaternionToCompassHeading([0, 0, 0, 1])).toBe(0);

    // 90° clockwise rotation around Earth Up (+Z): pointing East (90°)
    const half = Math.SQRT1_2;
    const east = quaternionToCompassHeading([0, 0, -half, half]);
    expect(east).not.toBeNull();
    expect(Math.round(east!)).toBe(90);

    // Upright device held vertically facing North (+90° pitch around +X)
    const uprightNorth = quaternionToCompassHeading([half, 0, 0, half]);
    expect(uprightNorth).not.toBeNull();
    expect(Math.round(uprightNorth!)).toBe(0);
  });

  it('extracts absolute compass headings and rejects relative-only deviceorientation', () => {
    // iOS Safari webkitCompassHeading
    expect(
      extractCompassHeading({ type: 'deviceorientation', alpha: 10, webkitCompassHeading: 136 }),
    ).toBe(136);

    // Android deviceorientationabsolute with screen rotation compensation
    expect(
      extractCompassHeading({ type: 'deviceorientationabsolute', alpha: 270, absolute: true }, 90),
    ).toBe(180);

    // Non-absolute deviceorientation without webkitCompassHeading must be ignored
    expect(
      extractCompassHeading({ type: 'deviceorientation', alpha: 45, absolute: false }),
    ).toBeNull();
  });
});
