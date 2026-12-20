import { z } from 'zod';
import { isSafeHttpsUrl } from '@/utils/urlSafety';

export { isSafeHttpsUrl };

export const HttpsUrlSchema = z.string().refine(isSafeHttpsUrl, {
  message: 'Stream URL must use HTTPS',
});

export const WorldwideRadioRecordSchema = z.object({
  id: z.string().min(1),
  name_ar: z.string().min(1),
  name_en: z.string().optional(),
  country: z.string().optional(),
  country_code: z.string().min(2).max(4).optional(),
  category: z.string().optional(),
  url: HttpsUrlSchema,
  fallbacks: z.array(z.union([HttpsUrlSchema, z.object({ url: HttpsUrlSchema })])).optional(),
  protocol: z.enum(['direct_audio', 'hls']).optional(),
  status: z.string(),
  last_verified_at: z.string().optional(),
  verification_method: z.string().optional(),
  source: z.string().optional(),
});

export const LocationDataSchema = z.object({
  lat: z.number().finite().min(-90).max(90),
  lon: z.number().finite().min(-180).max(180),
  city: z.string().max(80),
  country: z.string().max(80),
  countryCode: z
    .string()
    .regex(/^[A-Za-z]{2}$/)
    .or(z.literal('')),
  timezone: z.string().regex(/^[A-Za-z0-9_+\-/]{1,64}$/),
  src: z.enum(['gps', 'ip', 'fallback', 'manual']),
  accuracy: z.number().finite().optional(),
});

export const RiwayahSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1),
});

export const RiwayatApiResponseSchema = z.object({
  riwayat: z.array(RiwayahSchema).optional(),
  data: z.array(RiwayahSchema).optional(),
});

export const MoshafSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1),
  server: z.string().min(1),
  surah_list: z.string(),
  surah_total: z.number().int().optional(),
  moshaf_type: z.number().int().optional(),
});

export const ReciterSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1),
  letter: z.string().optional(),
  moshaf: z.array(MoshafSchema),
});

export const RecitersApiResponseSchema = z.object({
  reciters: z.array(ReciterSchema).optional(),
  data: z.array(ReciterSchema).optional(),
});

export const StreamHealthSchema = z.object({
  ok: z.number().finite().nonnegative().default(0),
  fail: z.number().finite().nonnegative().default(0),
  consecFail: z.number().finite().nonnegative().default(0),
  avgMs: z.number().finite().nonnegative().nullable().default(null),
  lastOk: z.number().finite().nonnegative().default(0),
  lastFail: z.number().finite().nonnegative().default(0),
  cooldownUntil: z.number().finite().nonnegative().default(0),
});

export const LegacyReciteStateSchema = z.object({
  riwayahId: z.number().int().positive().nullable().optional(),
  reciterId: z.number().int().positive().nullable().optional(),
  surahNum: z.number().int().min(1).max(114).optional(),
  time: z.number().finite().nonnegative().optional(),
  vol: z.number().finite().min(0).max(100).optional(),
  repeatMode: z.enum(['off', 'one', 'all']).optional(),
});

export const LegacyAzkarProgressSchema = z.object({
  morning: z.record(z.string(), z.number().int().nonnegative()).default({}),
  evening: z.record(z.string(), z.number().int().nonnegative()).default({}),
  duas: z.record(z.string(), z.number().int().nonnegative()).default({}),
});

export const MushafPageSegmentSchema = z.tuple([
  z.number().int().min(1).max(114), // chapterId
  z.number().int().min(1).max(286), // startVerse
  z.number().int().min(1).max(286), // endVerse
  z.number().int().min(1).max(30), // juzNumber
]);

export const MushafPagesIndexSchema = z.object({
  schemaVersion: z.literal(1),
  edition: z.string().min(1),
  source: z.string().min(1),
  riwayah: z.string().min(1),
  totalPages: z.literal(604),
  totalChapters: z.literal(114),
  totalVerses: z.literal(6236),
  generatedAt: z.string().min(8),
  pagesSha256: z.string().regex(/^[a-f0-9]{64}$/),
  pages: z.array(z.array(MushafPageSegmentSchema).min(1)).length(604),
});

export const MushafVerseSchema = z.object({
  id: z.number().int().positive(),
  verse_number: z.number().int().min(1).max(286),
  verse_key: z
    .string()
    .regex(/^(?:[1-9]|[1-9]\d|10\d|11[0-4]):(?:[1-9]|[1-9]\d|1\d\d|2[0-7]\d|28[0-6])$/),
  chapter_id: z.number().int().min(1).max(114).optional(),
  text_uthmani: z.string().trim().min(1),
  qpc_uthmani_hafs: z.string().trim().min(1).optional(),
  page_number: z.number().int().min(1).max(604),
  juz_number: z.number().int().min(1).max(30),
  hizb_number: z.number().int().min(1).max(60).optional(),
  sajdah_number: z.number().int().positive().nullable().optional(),
});

export const MushafPaginationSchema = z.object({
  per_page: z.number().int().positive().optional(),
  current_page: z.number().int().positive(),
  next_page: z.number().int().positive().nullable().optional(),
  total_pages: z.number().int().positive(),
  total_records: z.number().int().nonnegative().optional(),
});

export const MushafVersesApiResponseSchema = z.object({
  verses: z.array(MushafVerseSchema).min(1),
  pagination: MushafPaginationSchema.optional(),
});

export const MushafTimestampSchema = z.object({
  verse_key: z.string().regex(/^\d{1,3}:\d{1,3}$/),
  timestamp_from: z.number().finite().nonnegative(),
  timestamp_to: z.number().finite().positive(),
});

export const ChapterRecitationApiResponseSchema = z.object({
  audio_file: z.object({
    audio_url: HttpsUrlSchema,
    timestamps: z.array(z.unknown()).optional(),
  }),
});
