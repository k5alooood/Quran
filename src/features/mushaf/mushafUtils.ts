import type { MushafVerse } from '@/types/domain';

export const BISMILLAH_UTHMANI = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ';
export const REPEAT_OPTIONS = [1, 3, 5, 7, 10] as const;

export interface PageSection {
  chapterId: number;
  verses: MushafVerse[];
}

export function groupVersesByChapter(verses: readonly MushafVerse[]): PageSection[] {
  const sections: PageSection[] = [];
  for (const v of verses) {
    const chId =
      typeof v.chapter_id === 'number' && v.chapter_id >= 1
        ? v.chapter_id
        : Number(String(v.verse_key).split(':')[0]) || 1;
    const last = sections[sections.length - 1];
    if (last && last.chapterId === chId) {
      last.verses.push(v);
    } else {
      sections.push({ chapterId: chId, verses: [v] });
    }
  }
  return sections;
}
