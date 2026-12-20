import fs from 'node:fs';
import path from 'node:path';
import type { BrowserContext, Page } from '@playwright/test';

export const SAMPLE_MP3_BYTES = fs.readFileSync(
  path.resolve(process.cwd(), 'public/audio/takbeer.mp3'),
);

const SAMPLE_PAGES_FILE = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'tests/fixtures/mushaf-pages-sample.json'), 'utf8'),
) as { pages: Record<string, { verses: unknown[]; pagination?: unknown }> };

export const MOCK_RIWAYAT = {
  riwayat: [
    { id: 1, name: 'حفص عن عاصم' },
    { id: 2, name: 'ورش عن نافع' },
  ],
};

export const MOCK_RECITERS = {
  reciters: [
    {
      id: 123,
      name: 'مشاري راشد العفاسي',
      moshaf: [
        {
          id: 1,
          name: 'حفص عن عاصم - مرتل',
          server: 'https://server8.mp3quran.net/afs/',
          surah_list: '1,2,18,36,112,113,114',
          surah_total: 7,
        },
      ],
    },
    {
      id: 118,
      name: 'محمود خليل الحصري',
      moshaf: [
        {
          id: 2,
          name: 'حفص عن عاصم - مرتل',
          server: 'https://server13.mp3quran.net/husr/',
          surah_list: '1,2,18,36',
          surah_total: 4,
        },
      ],
    },
  ],
};

export async function installDefaultRoutes(
  context: BrowserContext,
  options?: {
    trackExternal?: string[];
  },
): Promise<void> {
  await context.route('**/*', (route) => {
    const url = route.request().url();
    if (url.startsWith('http://127.0.0.1') || url.startsWith('http://localhost')) {
      return route.continue();
    }
    if (options?.trackExternal) {
      options.trackExternal.push(url);
    }
    if (url.includes('mp3quran.net/api/v3/riwayat')) {
      return route.fulfill({ json: MOCK_RIWAYAT });
    }
    if (url.includes('mp3quran.net/api/v3/reciters')) {
      return route.fulfill({ json: MOCK_RECITERS });
    }
    if (url === 'https://server8.mp3quran.net/afs/001.mp3') {
      return route.fulfill({
        status: 200,
        contentType: 'audio/mpeg',
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Content-Length': String(SAMPLE_MP3_BYTES.length),
        },
        body: SAMPLE_MP3_BYTES,
      });
    }
    const pageMatch = /api\.quran\.com\/api\/v4\/verses\/by_page\/(\d+)/.exec(url);
    if (pageMatch) {
      const pNum = pageMatch[1]!;
      const fixture = SAMPLE_PAGES_FILE.pages[pNum];
      if (fixture) {
        return route.fulfill({
          json: {
            verses: fixture.verses,
            pagination: { current_page: 1, total_pages: 1, total_records: fixture.verses.length },
          },
        });
      }
      return route.fulfill({ status: 404, json: { error: 'page_not_in_fixture' } });
    }
    if (url.includes('api.quran.com/api/v4/chapter_recitations/')) {
      return route.fulfill({
        json: {
          audio_file: {
            audio_url: 'https://server8.mp3quran.net/afs/001.mp3',
            timestamps: [],
          },
        },
      });
    }
    return route.abort();
  });
}

export async function seedCairoLocation(page: Page): Promise<void> {
  await page.addInitScript(() => {
    localStorage.setItem(
      'qr_location_v3',
      JSON.stringify({
        ts: Date.now(),
        data: {
          lat: 30.0444,
          lon: 31.2357,
          city: 'القاهرة',
          country: 'مصر',
          countryCode: 'EG',
          timezone: 'Africa/Cairo',
          src: 'manual',
        },
      }),
    );
  });
}
