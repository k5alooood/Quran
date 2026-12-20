import Dexie, { type Table } from 'dexie';
import type {
  DownloadRecord,
  MushafChapterData,
  MushafPageData,
  StreamHealth,
} from '@/types/domain';

export interface StreamHealthRow extends StreamHealth {
  url: string;
}

export interface ApiCacheRow {
  key: string;
  data: unknown;
  expiresAt: number;
}

export interface RemoteStationRow {
  id: string;
  name: string;
  cat: 'رسمية' | 'قراء' | 'دولية';
  country: string;
  url: string;
  bk: string;
  bk2?: string | undefined;
  type: 'mp3' | 'hls';
  healthStatus?: 'healthy' | 'degraded' | 'offline' | 'unknown' | undefined;
  lastCheckedUtc?: string | undefined;
  version: number;
  updatedAtUtc: string;
}

class QuranKareemDB extends Dexie {
  downloads!: Table<DownloadRecord, string>;
  streamHealth!: Table<StreamHealthRow, string>;
  apiCache!: Table<ApiCacheRow, string>;
  mushafChapters!: Table<MushafChapterData, number>;
  mushafPages!: Table<MushafPageData, number>;
  remoteStations!: Table<RemoteStationRow, string>;

  constructor() {
    super('QuranKareemV7DB');
    this.version(1).stores({
      downloads: 'url, reciterId, surahNumber, savedAt',
      streamHealth: 'url, lastOk, cooldownUntil',
      apiCache: 'key, expiresAt',
    });
    this.version(2).stores({
      downloads: 'url, reciterId, surahNumber, savedAt',
      streamHealth: 'url, lastOk, cooldownUntil',
      apiCache: 'key, expiresAt',
      mushafChapters: 'chapterNumber, savedAt',
    });
    this.version(3).stores({
      downloads: 'url, reciterId, surahNumber, savedAt',
      streamHealth: 'url, lastOk, cooldownUntil',
      apiCache: 'key, expiresAt',
      mushafChapters: 'chapterNumber, savedAt',
      mushafPages: 'pageNumber, savedAt',
    });
    this.version(4).stores({
      downloads: 'url, reciterId, surahNumber, savedAt',
      streamHealth: 'url, lastOk, cooldownUntil',
      apiCache: 'key, expiresAt',
      mushafChapters: 'chapterNumber, savedAt',
      mushafPages: 'pageNumber, savedAt',
      remoteStations: 'id, version, healthStatus',
    });
  }
}

export const db = new QuranKareemDB();
