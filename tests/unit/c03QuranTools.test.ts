import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import type { MushafPagesIndex } from '@/services/mushafIndex';
import {
  parseDirectQuranRef,
  searchVersesInPages,
  toLatinDigits,
} from '@/services/quranSearchService';
import { fetchTafsirForAyah, stripHtmlToPlainText } from '@/services/tafsirService';
import type { MushafPageData } from '@/types/domain';
import { splitAyahIntoCardSlides } from '@/utils/ayahCardGenerator';

const indexPath = path.resolve(process.cwd(), 'public/data/mushaf-pages-index.json');
const mushafIndex = JSON.parse(fs.readFileSync(indexPath, 'utf8')) as MushafPagesIndex;
const samplePagesPath = path.resolve(process.cwd(), 'tests/fixtures/mushaf-pages-sample.json');
const samplePagesRaw = JSON.parse(fs.readFileSync(samplePagesPath, 'utf8')) as {
  pages: Record<string, { verses: MushafPageData['verses'] }>;
};

describe('C03 — Quran local search, tafsir connector & ayah card splitter', () => {
  it('parses direct ayah and juz references in both Latin and Arabic-Indic digits', () => {
    expect(toLatinDigits('٢:٢٥٥')).toBe('2:255');
    expect(parseDirectQuranRef('2:255', mushafIndex)).toEqual({
      kind: 'ayah',
      chapterNumber: 2,
      verseNumber: 255,
      verseKey: '2:255',
      pageNumber: 42,
    });
    expect(parseDirectQuranRef('٢:٢٥٥', mushafIndex)).toMatchObject({
      kind: 'ayah',
      pageNumber: 42,
    });
    expect(parseDirectQuranRef('جزء ٣٠', mushafIndex)).toMatchObject({
      kind: 'juz',
      juzNumber: 30,
      startPage: 582,
    });
    expect(parseDirectQuranRef('1:8', mushafIndex)).toBeNull();
  });

  it('normalizes diacritics for matching ONLY while preserving verbatim Quranic text', () => {
    const p1Verses = samplePagesRaw.pages['1']?.verses ?? [];
    const p42Verses = samplePagesRaw.pages['42']?.verses ?? [];
    const pages: MushafPageData[] = [
      { pageNumber: 1, verses: p1Verses, savedAt: Date.now(), source: 'fixture' },
      { pageNumber: 42, verses: p42Verses, savedAt: Date.now(), source: 'fixture' },
    ];
    const hits = searchVersesInPages('لا اله الا هو', pages);
    expect(hits.some((h) => h.verseKey === '2:255')).toBe(true);
    const kursiy = hits.find((h) => h.verseKey === '2:255');
    // Output must match original text_uthmani verbatim (with diacritics)
    expect(kursiy?.textUthmani).toBe(p42Verses.find((v) => v.verse_key === '2:255')?.text_uthmani);
  });

  it('strips HTML safely without script execution and validates tafsir resource_id', async () => {
    expect(
      stripHtmlToPlainText(
        '<p>تفسير <b>مبسط</b> &amp; واضح.<script>alert(1)</script></p><br>سطر ثان',
      ),
    ).toBe('تفسير مبسط & واضح.\n\nسطر ثان');

    const okFetch = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            tafsir: {
              resource_id: 16,
              text: '<p>شرح الآية الكريمة</p>',
            },
          }),
          { status: 200 },
        ),
    );
    const entry = await fetchTafsirForAyah(16, '2:255', {
      fetchImpl: okFetch as unknown as typeof fetch,
      useCache: false,
    });
    expect(entry.textPlain).toBe('شرح الآية الكريمة');
    expect(entry.bookNameAr).toBe('التفسير الميسر');

    const wrongIdFetch = vi.fn(
      async () =>
        new Response(JSON.stringify({ tafsir: { resource_id: 91, text: '<p>مختلف</p>' } }), {
          status: 200,
        }),
    );
    await expect(
      fetchTafsirForAyah(16, '2:255', {
        fetchImpl: wrongIdFetch as unknown as typeof fetch,
        useCache: false,
      }),
    ).rejects.toThrow();
  });

  it('splits long text (Ayat ad-Dayn length) strictly on word boundaries with ZERO dropped words', () => {
    const longWords = Array.from({ length: 140 }, (_, i) => `لفظ${i + 1}`);
    const fullText = longWords.join(' ');
    const slides = splitAyahIntoCardSlides(fullText, 240);
    expect(slides.length).toBeGreaterThan(2);
    expect(slides.join(' ')).toBe(fullText);
    expect(slides.every((s) => s.length <= 240 || !s.includes(' '))).toBe(true);
  });
});
