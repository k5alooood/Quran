import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { WorldwideRadioRecordSchema } from '@/core/validation/schemas';

describe('Worldwide Quran Radio Dataset', () => {
  it('validates all records, unique IDs, and unique URLs in public/data/worldwide-quran-radio.json', () => {
    const filePath = path.resolve(__dirname, '../../public/data/worldwide-quran-radio.json');
    const raw = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as unknown[];
    expect(Array.isArray(raw)).toBe(true);
    expect(raw.length).toBeGreaterThanOrEqual(59);

    const ids = new Set<string>();
    const urls = new Set<string>();
    const countries = new Set<string>();
    for (const item of raw) {
      const parsed = WorldwideRadioRecordSchema.safeParse(item);
      expect(parsed.success).toBe(true);
      if (parsed.success) {
        expect(ids.has(parsed.data.id)).toBe(false);
        expect(urls.has(parsed.data.url)).toBe(false);
        ids.add(parsed.data.id);
        urls.add(parsed.data.url);
        if (parsed.data.country_code) countries.add(parsed.data.country_code);
      }
    }
    expect(countries.size).toBe(8);
  });
});
