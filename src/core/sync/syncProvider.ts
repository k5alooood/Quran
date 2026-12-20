import type { EncryptedSyncEnvelope } from '@/core/sync/e2eCrypto';

export interface SyncRecord<T = unknown> {
  readonly key: string;
  readonly value: T;
  readonly updatedAt: number;
  readonly deleted?: boolean;
}

/** Excluded keys that MUST NEVER enter cloud sync envelopes */
export const SYNC_EXCLUDED_CATEGORIES = [
  'audio-downloads',
  'protected-quran-azkar-text',
  'gps-location',
  'push-subscriptions',
  'secrets',
] as const;

export interface SyncConflict {
  readonly key: string;
  readonly local: SyncRecord;
  readonly remote: SyncRecord;
  readonly resolvedWinner: 'local' | 'remote';
}

export interface SyncProvider {
  readonly kind: 'local-only' | 'mock' | 'remote-e2ee';
  pushEnvelope(envelope: EncryptedSyncEnvelope): Promise<{ accepted: boolean }>;
  pullLatestEnvelope(): Promise<EncryptedSyncEnvelope | null>;
}

/** Default safe provider for GitHub Pages builds: zero network calls. */
export const localOnlySyncProvider: SyncProvider = {
  kind: 'local-only',
  async pushEnvelope() {
    return { accepted: false };
  },
  async pullLatestEnvelope() {
    return null;
  },
};

/**
 * Deterministic LWW merge with tombstone support and full conflict preview.
 */
export function mergeSyncRecordsWithTombstones<T>(
  local: readonly SyncRecord<T>[],
  remote: readonly SyncRecord<T>[],
): {
  merged: SyncRecord<T>[];
  conflicts: SyncConflict[];
} {
  const byKey = new Map<string, SyncRecord<T>>();
  for (const rec of local) byKey.set(rec.key, rec);

  const conflicts: SyncConflict[] = [];
  for (const r of remote) {
    const l = byKey.get(r.key);
    if (!l) {
      byKey.set(r.key, r);
      continue;
    }
    if (l.updatedAt === r.updatedAt && l.deleted === r.deleted) {
      continue;
    }
    const winner: 'local' | 'remote' = r.updatedAt >= l.updatedAt ? 'remote' : 'local';
    conflicts.push({
      key: r.key,
      local: l,
      remote: r,
      resolvedWinner: winner,
    });
    byKey.set(r.key, winner === 'remote' ? r : l);
  }

  return { merged: [...byKey.values()], conflicts };
}
