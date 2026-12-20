import { z } from 'zod';

export const ApiErrorBodySchema = z.object({
  error: z.object({
    code: z.string().min(1),
    message: z.string().min(1),
    retryable: z.boolean(),
    requestId: z.string().optional(),
  }),
});

export const HealthResponseSchema = z.object({
  status: z.enum(['ok', 'degraded']),
  version: z.string().min(1),
  serverTimeUtc: z.string().min(1),
  features: z.record(z.string(), z.boolean()).optional(),
});

export const VapidPublicKeyResponseSchema = z.object({
  publicKey: z.string().min(64).max(200),
  updatedAt: z.string().optional(),
});

export const PushSubscribeResponseSchema = z.object({
  subscriptionId: z.string().min(1),
  status: z.literal('active'),
  serverTimeUtc: z.string().min(1),
});

export const RemoteStationSchema = z.object({
  id: z.string().min(1).max(40),
  name: z.string().min(2).max(120),
  cat: z.enum(['رسمية', 'قراء', 'دولية']),
  country: z.string().max(16),
  url: z.string().startsWith('https://'),
  bk: z.string().startsWith('https://'),
  bk2: z.string().startsWith('https://').optional(),
  type: z.enum(['mp3', 'hls']),
  healthStatus: z.enum(['healthy', 'degraded', 'offline', 'unknown']).optional(),
  lastCheckedUtc: z.string().optional(),
});

export const StationsResponseSchema = z.object({
  schemaVersion: z.literal(1),
  version: z.number().int().min(1),
  updatedAtUtc: z.string().min(1),
  stations: z.array(RemoteStationSchema).min(1),
});

export type HealthResponse = z.infer<typeof HealthResponseSchema>;
export type VapidPublicKeyResponse = z.infer<typeof VapidPublicKeyResponseSchema>;
export type PushSubscribeResponse = z.infer<typeof PushSubscribeResponseSchema>;
export type RemoteStationDTO = z.infer<typeof RemoteStationSchema>;
export type StationsResponse = z.infer<typeof StationsResponseSchema>;
