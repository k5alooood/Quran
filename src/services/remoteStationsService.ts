import { db, type RemoteStationRow } from '@/core/storage/db';
import { apiClient, type ApiClient } from '@/lib/api';
import { StationsResponseSchema, type RemoteStationDTO } from '@/lib/apiSchemas';
import { runtimeEnv } from '@/lib/env';
import type { RadioStation } from '@/types/domain';
import { isSafeHttpsUrl } from '@/utils/urlSafety';

const META_STORAGE_KEY = 'qr_remote_stations_meta_v1';
const CACHE_TTL_MS = 10 * 60 * 1000;

interface RemoteStationsMeta {
  version: number;
  etag: string | null;
  fetchedAt: number;
}

export interface MergedStationsResult {
  readonly stations: RadioStation[];
  readonly healthById: Record<string, 'healthy' | 'degraded' | 'offline' | 'unknown'>;
  readonly updatedFromRemote: boolean;
  readonly skippedReason?: 'disabled' | 'fresh-cache' | 'not-modified' | 'stale-version' | 'error';
}

function readMeta(): RemoteStationsMeta | null {
  try {
    const raw = localStorage.getItem(META_STORAGE_KEY);
    if (!raw) return null;
    const obj = JSON.parse(raw) as RemoteStationsMeta;
    return typeof obj?.version === 'number' ? obj : null;
  } catch {
    return null;
  }
}

function writeMeta(meta: RemoteStationsMeta): void {
  try {
    localStorage.setItem(META_STORAGE_KEY, JSON.stringify(meta));
  } catch {
    // Ignore storage failure
  }
}

/**
 * Pure merge helper: never mutates identity of existing primary station IDs,
 * rejects non-HTTPS stream URLs, and returns subtle health metadata without marking unknown as broken.
 */
export function mergeRemoteStationsWithLocal(
  localStations: readonly RadioStation[],
  remoteDtos: readonly RemoteStationDTO[],
): {
  merged: RadioStation[];
  healthById: Record<string, 'healthy' | 'degraded' | 'offline' | 'unknown'>;
} {
  const healthById: Record<string, 'healthy' | 'degraded' | 'offline' | 'unknown'> = {};
  const byId = new Map<string, RadioStation>();
  for (const st of localStations) {
    byId.set(st.id, st);
    healthById[st.id] = 'unknown';
  }

  for (const dto of remoteDtos) {
    if (!isSafeHttpsUrl(dto.url) || !isSafeHttpsUrl(dto.bk)) continue;
    if (dto.bk2 && !isSafeHttpsUrl(dto.bk2)) continue;
    healthById[dto.id] = dto.healthStatus ?? 'unknown';

    const existing = byId.get(dto.id);
    if (existing) {
      // Preserve canonical local name/category identity; allow verified HTTPS stream URL refresh only
      byId.set(dto.id, {
        ...existing,
        url: dto.url,
        bk: dto.bk,
        ...(dto.bk2 ? { bk2: dto.bk2 } : {}),
        protocol: dto.type === 'hls' ? 'hls' : 'direct_audio',
        ...(dto.lastCheckedUtc ? { lastVerifiedAt: dto.lastCheckedUtc } : {}),
      });
    } else {
      byId.set(dto.id, {
        id: dto.id,
        name: dto.name,
        cat: dto.cat,
        country: dto.country,
        url: dto.url,
        bk: dto.bk,
        ...(dto.bk2 ? { bk2: dto.bk2 } : {}),
        protocol: dto.type === 'hls' ? 'hls' : 'direct_audio',
        ...(dto.lastCheckedUtc ? { lastVerifiedAt: dto.lastCheckedUtc } : {}),
      });
    }
  }

  return { merged: [...byId.values()], healthById };
}

export async function syncRemoteStationsSWR(params: {
  localStations: readonly RadioStation[];
  force?: boolean;
  client?: ApiClient;
  enabled?: boolean;
}): Promise<MergedStationsResult> {
  const enabled = params.enabled ?? runtimeEnv.remoteStationsEnabled;
  const client = params.client ?? apiClient;

  // Always load verified Dexie cache first for instant offline display
  let cachedRows: RemoteStationRow[] = [];
  try {
    cachedRows = await db.remoteStations.toArray();
  } catch {
    cachedRows = [];
  }
  const baseMerge = mergeRemoteStationsWithLocal(params.localStations, cachedRows);

  if (!enabled) {
    return {
      stations: baseMerge.merged,
      healthById: baseMerge.healthById,
      updatedFromRemote: false,
      skippedReason: 'disabled',
    };
  }

  const meta = readMeta();
  if (
    !params.force &&
    meta &&
    Date.now() - meta.fetchedAt < CACHE_TTL_MS &&
    cachedRows.length > 0
  ) {
    return {
      stations: baseMerge.merged,
      healthById: baseMerge.healthById,
      updatedFromRemote: false,
      skippedReason: 'fresh-cache',
    };
  }

  try {
    const res = await client.request('/api/stations', {
      schema: StationsResponseSchema,
      ...(meta?.etag && !params.force ? { ifNoneMatch: meta.etag } : {}),
    });

    if (res.notModified) {
      if (meta) writeMeta({ ...meta, fetchedAt: Date.now() });
      return {
        stations: baseMerge.merged,
        healthById: baseMerge.healthById,
        updatedFromRemote: false,
        skippedReason: 'not-modified',
      };
    }

    const payload = res.data;
    if (!payload || payload.stations.length === 0) {
      return {
        stations: baseMerge.merged,
        healthById: baseMerge.healthById,
        updatedFromRemote: false,
        skippedReason: 'error',
      };
    }

    // Reject older payload version to prevent rollback attacks
    if (meta && payload.version < meta.version) {
      return {
        stations: baseMerge.merged,
        healthById: baseMerge.healthById,
        updatedFromRemote: false,
        skippedReason: 'stale-version',
      };
    }

    const nextMerge = mergeRemoteStationsWithLocal(params.localStations, payload.stations);

    // Atomic Dexie write
    try {
      await db.transaction('rw', db.remoteStations, async () => {
        await db.remoteStations.clear();
        await db.remoteStations.bulkPut(
          payload.stations.map((s) => ({
            ...s,
            version: payload.version,
            updatedAtUtc: payload.updatedAtUtc,
          })),
        );
      });
    } catch {
      // Non-fatal: still return validated in-memory merge
    }

    writeMeta({
      version: payload.version,
      etag: res.etag,
      fetchedAt: Date.now(),
    });

    return {
      stations: nextMerge.merged,
      healthById: nextMerge.healthById,
      updatedFromRemote: true,
    };
  } catch {
    return {
      stations: baseMerge.merged,
      healthById: baseMerge.healthById,
      updatedFromRemote: false,
      skippedReason: 'error',
    };
  }
}

export function getHealthLabelAr(
  status: 'healthy' | 'degraded' | 'offline' | 'unknown' | undefined,
): string {
  switch (status) {
    case 'healthy':
      return 'متاحة';
    case 'degraded':
      return 'تعمل ببطء';
    case 'offline':
      return 'غير متاحة مؤقتًا';
    default:
      return 'لم تُفحص';
  }
}
