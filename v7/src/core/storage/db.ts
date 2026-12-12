import Dexie, { type Table } from 'dexie';
import type { DownloadRecord, StreamHealth } from '@/types/domain';

export interface StreamHealthRow extends StreamHealth {
  url: string;
}

export interface ApiCacheRow {
  key: string;
  data: unknown;
  expiresAt: number;
}

class QuranKareemDB extends Dexie {
  downloads!: Table<DownloadRecord, string>;
  streamHealth!: Table<StreamHealthRow, string>;
  apiCache!: Table<ApiCacheRow, string>;

  constructor() {
    super('QuranKareemV7DB');
    this.version(1).stores({
      downloads: 'url, reciterId, surahNumber, savedAt',
      streamHealth: 'url, lastOk, cooldownUntil',
      apiCache: 'key, expiresAt',
    });
  }
}

export const db = new QuranKareemDB();
