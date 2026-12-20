const SITE_ORIGIN = 'https://qurankareem.live';

export function buildStationShareUrl(stationId: string): string {
  const safeId = encodeURIComponent(stationId.replace(/[^a-zA-Z0-9_-]/g, ''));
  return `${SITE_ORIGIN}/?s=${safeId}`;
}

export function buildRecitationShareUrl(
  reciterId: number,
  surahNumber: number,
  timeSec = 0,
): string {
  const params = new URLSearchParams();
  if (Number.isInteger(reciterId) && reciterId > 0) params.set('reciter', String(reciterId));
  if (Number.isInteger(surahNumber) && surahNumber >= 1 && surahNumber <= 114) {
    params.set('surah', String(surahNumber));
  }
  if (Number.isFinite(timeSec) && timeSec >= 1) {
    params.set('t', String(Math.floor(timeSec)));
  }
  return `${SITE_ORIGIN}/reciters/?${params.toString()}`;
}

export function buildAyahShareUrl(chapterNumber: number, verseNumber: number): string {
  return `${SITE_ORIGIN}/mushaf/?s=${chapterNumber}&ayah=${verseNumber}`;
}

export async function shareContent(payload: {
  title: string;
  text: string;
  url: string;
}): Promise<'shared' | 'copied' | 'cancelled' | 'failed'> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share(payload);
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'cancelled';
      }
      // Fall through to clipboard
    }
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      const content = `${payload.text}\n${payload.url}`.trim();
      await navigator.clipboard.writeText(content);
      return 'copied';
    } catch {
      return 'failed';
    }
  }

  return 'failed';
}
