import { PRIMARY_STATIONS } from '@/data/stations';
import { WorldwideRadioRecordSchema } from '@/core/validation/schemas';
import type { RadioStation } from '@/types/domain';

let cachedWorldwide: RadioStation[] | null = null;
let inflightLoad: Promise<RadioStation[]> | null = null;

export async function loadWorldwideStations(): Promise<RadioStation[]> {
  if (cachedWorldwide) return cachedWorldwide;
  if (inflightLoad) return inflightLoad;

  inflightLoad = (async () => {
    try {
      const res = await fetch('./data/worldwide-quran-radio.json');
      if (!res.ok) return [];
      const raw: unknown = await res.json();
      if (!Array.isArray(raw)) return [];

      const primaryUrls = new Set(PRIMARY_STATIONS.map((s) => s.url));
      const seen = new Set<string>(primaryUrls);
      const out: RadioStation[] = [];

      for (const item of raw) {
        const parsed = WorldwideRadioRecordSchema.safeParse(item);
        if (!parsed.success) continue;
        const rec = parsed.data;
        if (rec.status !== 'verified') continue;
        if (seen.has(rec.url)) continue;
        seen.add(rec.url);

        const fallbacks = (rec.fallbacks ?? [])
          .map((f) => (typeof f === 'string' ? f : f.url))
          .filter((u) => u && u !== rec.url);

        const station: RadioStation = {
          id: rec.id,
          name: rec.name_ar || rec.name_en || rec.id,
          cat: rec.country || rec.country_code || 'دولية',
          country: rec.country_code || '🌐',
          url: rec.url,
          external: true,
          ...(fallbacks.length > 0 ? { fallbacks } : {}),
          ...(rec.name_en ? { nameEn: rec.name_en } : {}),
          ...(rec.country_code ? { countryCode: rec.country_code } : {}),
          ...(rec.source ? { source: rec.source } : {}),
          ...(rec.protocol ? { protocol: rec.protocol } : {}),
          ...(rec.last_verified_at ? { lastVerifiedAt: rec.last_verified_at } : {}),
        };
        out.push(station);
      }

      cachedWorldwide = out;
      return out;
    } catch {
      return [];
    } finally {
      inflightLoad = null;
    }
  })();

  return inflightLoad;
}
