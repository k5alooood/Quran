import type { EncryptedSyncEnvelope } from '@/core/sync/e2eCrypto';
import type { SyncProvider } from '@/core/sync/syncProvider';

/**
 * In-memory mock sync adapter strictly for local unit tests and development.
 * NEVER import this module inside production UI bundles.
 */
export function createLocalMockSyncAdapter(): SyncProvider {
  let latest: EncryptedSyncEnvelope | null = null;
  return {
    kind: 'mock',
    async pushEnvelope(envelope) {
      latest = envelope;
      return { accepted: true };
    },
    async pullLatestEnvelope() {
      return latest;
    },
  };
}
