// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { decryptSyncPayload, encryptSyncPayload } from '@/core/sync/e2eCrypto';
import { createLocalMockSyncAdapter } from '@/core/sync/localMockSyncAdapter';
import { mergeSyncRecordsWithTombstones } from '@/core/sync/syncProvider';

describe('D07 — E2E WebCrypto sync & conflict merge (Node runtime)', () => {
  it('round-trips E2E encrypted sync across 2 devices, detects tampering & wrong key, and merges conflicts', async () => {
    const adapter = createLocalMockSyncAdapter();
    const secretPayload = JSON.stringify({ favorites: ['eg', 'ksa'], updatedAt: 200 });
    const env = await encryptSyncPayload(secretPayload, 'StrongPass!2026', 'device-A', 10_000);
    await adapter.pushEnvelope(env);

    const pulled = await adapter.pullLatestEnvelope();
    expect(pulled).not.toBeNull();
    expect(await decryptSyncPayload(pulled!, 'StrongPass!2026')).toBe(secretPayload);

    // Wrong passphrase / lost recovery key must reject cleanly
    await expect(decryptSyncPayload(pulled!, 'WrongPass!9999')).rejects.toThrow();

    // Ciphertext tampering must fail AES-GCM authentication
    const tamperedBytes = atob(pulled!.ciphertextB64).split('');
    tamperedBytes[0] = String.fromCharCode(tamperedBytes[0]!.charCodeAt(0) ^ 0xff);
    await expect(
      decryptSyncPayload(
        { ...pulled!, ciphertextB64: btoa(tamperedBytes.join('')) },
        'StrongPass!2026',
      ),
    ).rejects.toThrow();

    // Conflict merge with delete tombstone
    const merged = mergeSyncRecordsWithTombstones(
      [{ key: 'fav:eg', value: true, updatedAt: 100 }],
      [{ key: 'fav:eg', value: false, updatedAt: 250, deleted: true }],
    );
    expect(merged.conflicts).toHaveLength(1);
    expect(merged.conflicts[0]?.resolvedWinner).toBe('remote');
    expect(merged.merged[0]?.deleted).toBe(true);
  });
});
