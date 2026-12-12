import { z } from 'zod';

export function isSafeHttpsUrl(url: unknown): url is string {
  if (typeof url !== 'string' || !url.trim()) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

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
