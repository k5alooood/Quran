import type {
  AzkarPeriod,
  ListeningHistoryItem,
  Madhab,
  MushafBookmark,
  MushafReadingPosition,
  Playlist,
  ResolvedTheme,
  ThemeMode,
} from '@/types/domain';
import { TASBEEH_TARGETS } from '@/data/constants';

export interface ExportedUserBackup {
  schemaVersion: 8;
  exportedAt: string;
  app: 'qurankareem.live';
  preferences: {
    theme: ResolvedTheme;
    themeMode: ThemeMode;
    volume: number;
    muted: boolean;
    madhab: Madhab;
    prayerBellEnabled: boolean;
    lastStationId: string | null;
    repeatMode: 'off' | 'one' | 'all';
  };
  favorites: string[];
  tasbeehCount: number;
  tasbeehTarget: (typeof TASBEEH_TARGETS)[number];
  azkarProgress: Record<AzkarPeriod, Record<string, number>>;
  history: ListeningHistoryItem[];
  playlists: Playlist[];
  mushafBookmarks: MushafBookmark[];
  mushafPosition: MushafReadingPosition;
}

export function isValidUserBackup(raw: unknown): raw is ExportedUserBackup {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
  const obj = raw as Partial<ExportedUserBackup>;
  if (obj.app !== 'qurankareem.live' || obj.schemaVersion !== 8) return false;
  if (!obj.preferences || typeof obj.preferences !== 'object') return false;
  if (!Array.isArray(obj.favorites)) return false;
  if (!Array.isArray(obj.history ?? [])) return false;
  if (!Array.isArray(obj.playlists ?? [])) return false;
  if (!Array.isArray(obj.mushafBookmarks ?? [])) return false;
  return true;
}

export function downloadJsonBackup(backup: ExportedUserBackup): void {
  const blob = new Blob([JSON.stringify(backup, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateStamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `qurankareem-backup-${dateStamp}.json`;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
