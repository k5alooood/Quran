import type { QiblaAlignment } from '@/types/domain';

export const KAABA_LATITUDE = 21.422487;
export const KAABA_LONGITUDE = 39.826206;

export const QIBLA_PERFECT_THRESHOLD = 3;
export const QIBLA_ALIGNMENT_THRESHOLD = 5;
export const QIBLA_CLOSE_THRESHOLD = 10;

const CACHE_KEY = 'qr_qibla_cache_v1';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

const COMPASS_POINTS_AR = [
  'شمال',
  'شمال شرقي',
  'شرق',
  'جنوب شرقي',
  'جنوب',
  'جنوب غربي',
  'غرب',
  'شمال غربي',
] as const;

const toRad = (deg: number): number => (deg * Math.PI) / 180;
const toDeg = (rad: number): number => (rad * 180) / Math.PI;

export function normalizeAngle(angle: number): number {
  let a = angle % 360;
  if (a < 0) a += 360;
  return a === 0 ? 0 : a;
}

export function calculateQiblaBearing(latitude: number, longitude: number): number {
  const phi1 = toRad(latitude);
  const phi2 = toRad(KAABA_LATITUDE);
  const deltaLambda = toRad(KAABA_LONGITUDE - longitude);

  const y = Math.sin(deltaLambda) * Math.cos(phi2);
  const x =
    Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(deltaLambda);

  return normalizeAngle(toDeg(Math.atan2(y, x)));
}

export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371;
  const dPhi = toRad(lat2 - lat1);
  const dLambda = toRad(lon2 - lon1);
  const a =
    Math.sin(dPhi / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLambda / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function distanceToKaaba(lat: number, lon: number): number {
  return calculateDistanceKm(lat, lon, KAABA_LATITUDE, KAABA_LONGITUDE);
}

export function getShortestAngularDifference(heading: number, qiblaBearing: number): number {
  let diff = ((qiblaBearing - heading + 540) % 360) - 180;
  if (diff === 0) diff = 0;
  return diff;
}

/**
 * Circular exponential moving average across the 0/360° boundary
 * using sin/cos components to avoid wrap-around jumps.
 */
export function smoothAngleCircular(
  prevAngle: number | null,
  nextAngle: number,
  alpha = 0.25,
): number {
  const normalizedNext = normalizeAngle(nextAngle);
  if (prevAngle === null || !Number.isFinite(prevAngle)) {
    return normalizedNext;
  }
  const prevRad = toRad(prevAngle);
  const nextRad = toRad(normalizedNext);
  const x = (1 - alpha) * Math.cos(prevRad) + alpha * Math.cos(nextRad);
  const y = (1 - alpha) * Math.sin(prevRad) + alpha * Math.sin(nextRad);
  return normalizeAngle(toDeg(Math.atan2(y, x)));
}

export function getCompassDirectionAr(angle: number): string {
  const idx = Math.round(normalizeAngle(angle) / 45) % 8;
  return COMPASS_POINTS_AR[idx] ?? 'شمال';
}

export function getAlignmentState(absDiff: number): QiblaAlignment {
  if (absDiff <= QIBLA_PERFECT_THRESHOLD) return 'perfect';
  if (absDiff <= QIBLA_ALIGNMENT_THRESHOLD) return 'aligned';
  if (absDiff <= QIBLA_CLOSE_THRESHOLD) return 'close';
  return 'off';
}

/**
 * Converts a W3C AbsoluteOrientationSensor unit quaternion [qx, qy, qz, qw]
 * (Earth ENU -> device frame) into a clockwise compass heading (0° = North, 90° = East).
 * Falls back to the device -Z (back camera) axis when held nearly vertical.
 */
export function quaternionToCompassHeading(
  quaternion: readonly [number, number, number, number],
  screenAngle = 0,
): number | null {
  const [qx, qy, qz, qw] = quaternion;
  if (
    !Number.isFinite(qx) ||
    !Number.isFinite(qy) ||
    !Number.isFinite(qz) ||
    !Number.isFinite(qw)
  ) {
    return null;
  }

  // Earth-frame (East, North) projection of device +Y (top of portrait screen)
  const exY = 2 * (qx * qy - qw * qz);
  const eyY = 1 - 2 * (qx * qx + qz * qz);
  const horizY = Math.hypot(exY, eyY);

  let azimuthRad: number;
  if (horizY >= 0.25) {
    azimuthRad = Math.atan2(exY, eyY);
  } else {
    // Device held nearly upright: use -Z (forward/back-camera direction)
    const exNegZ = -2 * (qx * qz + qw * qy);
    const eyNegZ = -2 * (qy * qz - qw * qx);
    if (Math.hypot(exNegZ, eyNegZ) < 0.05) return null;
    azimuthRad = Math.atan2(exNegZ, eyNegZ);
  }

  return normalizeAngle(toDeg(azimuthRad) + screenAngle);
}

export interface OrientationLikeEvent {
  type?: string;
  alpha: number | null;
  absolute?: boolean;
  webkitCompassHeading?: number;
}

/**
 * Extracts an absolute clockwise compass heading (0..360) from a
 * DeviceOrientationEvent. Ignores relative (non-absolute) alpha readings so
 * arbitrary device-relative angles never corrupt true-north Qibla alignment.
 */
export function extractCompassHeading(evt: OrientationLikeEvent, screenAngle = 0): number | null {
  if (typeof evt.webkitCompassHeading === 'number' && Number.isFinite(evt.webkitCompassHeading)) {
    return normalizeAngle(evt.webkitCompassHeading);
  }

  const isAbsoluteEvent = evt.type === 'deviceorientationabsolute' || evt.absolute === true;
  if (!isAbsoluteEvent) {
    return null;
  }

  if (typeof evt.alpha === 'number' && Number.isFinite(evt.alpha)) {
    return normalizeAngle(360 - evt.alpha + screenAngle);
  }

  return null;
}

export function saveQiblaCache(data: {
  lat: number;
  lon: number;
  accuracy?: number;
  src: string;
}): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), data }));
  } catch {
    // Ignore
  }
}

export function getQiblaCache(): { lat: number; lon: number } | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const obj = JSON.parse(raw) as { ts?: unknown; data?: { lat?: unknown; lon?: unknown } };
    if (!obj || typeof obj.ts !== 'number' || Date.now() - obj.ts > CACHE_TTL_MS) return null;
    const d = obj.data;
    if (!d || typeof d.lat !== 'number' || typeof d.lon !== 'number') return null;
    if (!Number.isFinite(d.lat) || !Number.isFinite(d.lon)) return null;
    return { lat: d.lat, lon: d.lon };
  } catch {
    return null;
  }
}
