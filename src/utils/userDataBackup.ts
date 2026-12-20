import { z } from 'zod';
import { TASBEEH_TARGETS } from '@/data/constants';
import { isSafeHttpsUrl } from '@/utils/urlSafety';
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

export const MAX_BACKUP_BYTES = 2 * 1024 * 1024; // 2 MiB hard cap

const SafeHttpsUrlSchema = z.string().max(1024).refine(isSafeHttpsUrl, {
  message: 'URL must be a safe HTTPS URL',
});

const CountMapSchema = z.record(z.string().max(80), z.number().int().min(0).max(1000));

const AzkarProgressSchema = z.object({
  morning: CountMapSchema.default({}),
  evening: CountMapSchema.default({}),
  sleep: CountMapSchema.default({}),
  wakeup: CountMapSchema.default({}),
  'after-prayer': CountMapSchema.default({}),
  'quran-duas': CountMapSchema.default({}),
  duas: CountMapSchema.default({}),
});

const ListeningHistoryItemSchema = z.object({
  id: z.string().min(1).max(120),
  type: z.enum(['radio', 'recitation']),
  title: z.string().min(1).max(160),
  subtitle: z.string().max(160),
  lastPlayedAt: z.number().finite().nonnegative(),
  stationId: z.string().max(80).optional(),
  reciterId: z.number().int().nonnegative().max(1_000_000).optional(),
  reciterName: z.string().max(160).optional(),
  riwayahId: z.number().int().nonnegative().max(1000).optional(),
  moshafId: z.number().int().nonnegative().max(1_000_000).optional(),
  surahNumber: z.number().int().min(1).max(114).optional(),
  positionSec: z.number().finite().min(0).max(86400).optional(),
  audioUrl: SafeHttpsUrlSchema.optional(),
});

const PlaylistItemSchema = z.object({
  id: z.string().min(1).max(120),
  reciterId: z.number().int().nonnegative().max(1_000_000),
  reciterName: z.string().min(1).max(160),
  riwayahId: z.number().int().nonnegative().max(1000),
  moshafId: z.number().int().nonnegative().max(1_000_000),
  surahNumber: z.number().int().min(1).max(114),
  surahName: z.string().min(1).max(80),
  audioUrl: SafeHttpsUrlSchema,
  addedAt: z.number().finite().nonnegative(),
});

const PlaylistSchema = z.object({
  id: z.string().min(1).max(120),
  name: z.string().min(1).max(60),
  items: z.array(PlaylistItemSchema).max(200),
  createdAt: z.number().finite().nonnegative(),
  updatedAt: z.number().finite().nonnegative(),
});

const MushafBookmarkSchema = z.object({
  verseKey: z
    .string()
    .regex(/^(?:[1-9]|[1-9]\d|10\d|11[0-4]):(?:[1-9]|[1-9]\d|1\d\d|2[0-7]\d|28[0-6])$/),
  chapterNumber: z.number().int().min(1).max(114),
  verseNumber: z.number().int().min(1).max(286),
  pageNumber: z.number().int().min(1).max(604).optional(),
  chapterName: z.string().min(1).max(80),
  snippet: z.string().max(400),
  savedAt: z.number().finite().nonnegative(),
});

const MushafPositionSchema = z.object({
  chapterNumber: z.number().int().min(1).max(114),
  verseNumber: z.number().int().min(1).max(286),
  pageNumber: z.number().int().min(1).max(604).optional(),
  updatedAt: z.number().finite().nonnegative(),
});

const PreferencesSchema = z.object({
  theme: z.enum(['light', 'dark']),
  themeMode: z.enum(['system', 'manual']),
  volume: z.number().finite().min(0).max(100),
  muted: z.boolean(),
  madhab: z.enum(['shafi', 'hanafi']).default('shafi'),
  prayerBellEnabled: z.boolean().default(false),
  lastStationId: z.string().max(80).nullable().default(null),
  repeatMode: z.enum(['off', 'one', 'all']).default('off'),
  amoledMode: z.boolean().optional(),
  dataSaverEnabled: z.boolean().optional(),
});

const TasbeehTargetSchema = z.union([
  z.literal(33),
  z.literal(66),
  z.literal(99),
  z.literal(100),
  z.literal(1000),
]);

export const UserBackupSchema = z.object({
  schemaVersion: z.union([z.literal(8), z.literal(9)]),
  exportedAt: z.string().min(10).max(64),
  app: z.literal('qurankareem.live'),
  preferences: PreferencesSchema,
  favorites: z.array(z.string().min(1).max(80)).max(500),
  tasbeehCount: z.number().int().min(0).max(10_000_000),
  tasbeehTarget: TasbeehTargetSchema,
  azkarProgress: AzkarProgressSchema,
  history: z.array(ListeningHistoryItemSchema).max(100).default([]),
  playlists: z.array(PlaylistSchema).max(100).default([]),
  mushafBookmarks: z.array(MushafBookmarkSchema).max(500).default([]),
  mushafPosition: MushafPositionSchema.default({
    chapterNumber: 1,
    verseNumber: 1,
    pageNumber: 1,
    updatedAt: 0,
  }),
});

export interface ExportedUserBackup {
  schemaVersion: 8 | 9;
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
    amoledMode?: boolean;
    dataSaverEnabled?: boolean;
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

export type BackupParseResult =
  { ok: true; backup: ExportedUserBackup; migratedFromV8: boolean } | { ok: false; error: string };

export function parseAndMigrateUserBackupText(rawText: string): BackupParseResult {
  if (typeof rawText !== 'string' || rawText.trim().length === 0) {
    return { ok: false, error: 'ملف النسخة الاحتياطية فارغ.' };
  }
  const byteSize = new TextEncoder().encode(rawText).byteLength;
  if (byteSize > MAX_BACKUP_BYTES) {
    return { ok: false, error: 'حجم ملف النسخة الاحتياطية يتجاوز الحد الأقصى المسموح (٢ م.ب).' };
  }
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'تعذر قراءة الملف: صيغة JSON غير صالحة أو مبتورة.' };
  }
  return parseAndMigrateUserBackup(parsedJson);
}

export function parseAndMigrateUserBackup(raw: unknown): BackupParseResult {
  const result = UserBackupSchema.safeParse(raw);
  if (!result.success) {
    const issue = result.error.issues[0];
    return {
      ok: false,
      error: `بيانات النسخة الاحتياطية غير صالحة (${issue?.path.join('.') || 'root'}: ${issue?.message || 'schema_mismatch'}).`,
    };
  }

  const d = result.data;
  // Deduplicate favorites, bookmarks, playlists, and history defensively
  const favs = [...new Set(d.favorites)];
  const bookmarksSeen = new Set<string>();
  const bookmarks: MushafBookmark[] = [];
  for (const bm of d.mushafBookmarks) {
    if (bookmarksSeen.has(bm.verseKey)) continue;
    bookmarksSeen.add(bm.verseKey);
    bookmarks.push({
      verseKey: bm.verseKey,
      chapterNumber: bm.chapterNumber,
      verseNumber: bm.verseNumber,
      ...(bm.pageNumber !== undefined ? { pageNumber: bm.pageNumber } : {}),
      chapterName: bm.chapterName,
      snippet: bm.snippet,
      savedAt: bm.savedAt,
    });
  }

  const historySeen = new Set<string>();
  const history: ListeningHistoryItem[] = [];
  for (const h of d.history) {
    if (historySeen.has(h.id)) continue;
    historySeen.add(h.id);
    history.push({
      id: h.id,
      type: h.type,
      title: h.title,
      subtitle: h.subtitle,
      lastPlayedAt: h.lastPlayedAt,
      ...(h.stationId !== undefined ? { stationId: h.stationId } : {}),
      ...(h.reciterId !== undefined ? { reciterId: h.reciterId } : {}),
      ...(h.reciterName !== undefined ? { reciterName: h.reciterName } : {}),
      ...(h.riwayahId !== undefined ? { riwayahId: h.riwayahId } : {}),
      ...(h.moshafId !== undefined ? { moshafId: h.moshafId } : {}),
      ...(h.surahNumber !== undefined ? { surahNumber: h.surahNumber } : {}),
      ...(h.positionSec !== undefined ? { positionSec: h.positionSec } : {}),
      ...(h.audioUrl !== undefined ? { audioUrl: h.audioUrl } : {}),
    });
  }

  const playlistsSeen = new Set<string>();
  const playlists: Playlist[] = [];
  for (const p of d.playlists) {
    if (playlistsSeen.has(p.id)) continue;
    playlistsSeen.add(p.id);
    playlists.push(p);
  }

  const backup: ExportedUserBackup = {
    schemaVersion: 9,
    exportedAt: d.exportedAt,
    app: 'qurankareem.live',
    preferences: {
      theme: d.preferences.theme,
      themeMode: d.preferences.themeMode,
      volume: Math.round(d.preferences.volume),
      muted: d.preferences.muted,
      madhab: d.preferences.madhab,
      prayerBellEnabled: d.preferences.prayerBellEnabled,
      lastStationId: d.preferences.lastStationId,
      repeatMode: d.preferences.repeatMode,
      ...(d.preferences.amoledMode !== undefined ? { amoledMode: d.preferences.amoledMode } : {}),
      ...(d.preferences.dataSaverEnabled !== undefined
        ? { dataSaverEnabled: d.preferences.dataSaverEnabled }
        : {}),
    },
    favorites: favs,
    tasbeehCount: d.tasbeehCount,
    tasbeehTarget: d.tasbeehTarget,
    azkarProgress: {
      morning: d.azkarProgress.morning,
      evening: d.azkarProgress.evening,
      sleep: d.azkarProgress.sleep,
      wakeup: d.azkarProgress.wakeup,
      'after-prayer': d.azkarProgress['after-prayer'],
      'quran-duas': d.azkarProgress['quran-duas'],
      duas: d.azkarProgress.duas,
    },
    history: history.slice(0, 50),
    playlists,
    mushafBookmarks: bookmarks,
    mushafPosition: {
      chapterNumber: d.mushafPosition.chapterNumber,
      verseNumber: d.mushafPosition.verseNumber,
      ...(d.mushafPosition.pageNumber !== undefined
        ? { pageNumber: d.mushafPosition.pageNumber }
        : {}),
      updatedAt: d.mushafPosition.updatedAt,
    },
  };

  return { ok: true, backup, migratedFromV8: d.schemaVersion === 8 };
}

export function isValidUserBackup(raw: unknown): raw is ExportedUserBackup {
  return parseAndMigrateUserBackup(raw).ok;
}

/**
 * Atomic transactional writer for localStorage backup import with full rollback on error.
 */
export function writeLocalStorageTransaction(entries: Record<string, string>):
  | {
      ok: true;
    }
  | {
      ok: false;
      error: string;
    } {
  const snapshot = new Map<string, string | null>();
  for (const key of Object.keys(entries)) {
    try {
      snapshot.set(key, localStorage.getItem(key));
    } catch {
      return { ok: false, error: 'تعذر الوصول إلى ذاكرة التخزين المحلية.' };
    }
  }

  try {
    for (const [key, value] of Object.entries(entries)) {
      localStorage.setItem(key, value);
    }
    return { ok: true };
  } catch {
    // Roll back every modified key so partial corruption cannot happen
    for (const [key, prev] of snapshot.entries()) {
      try {
        if (prev === null) localStorage.removeItem(key);
        else localStorage.setItem(key, prev);
      } catch {
        // Best-effort rollback
      }
    }
    return { ok: false, error: 'فشلت كتابة البيانات في مساحة الجهاز؛ تمت استعادة الحالة السابقة.' };
  }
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
