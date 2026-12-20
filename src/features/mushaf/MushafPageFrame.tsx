import type { CSSProperties, RefObject, TouchEvent } from 'react';
import { BISMILLAH_UTHMANI, type PageSection } from '@/features/mushaf/mushafUtils';
import type { MushafChapterMeta, MushafVerse } from '@/types/domain';
import { toArabicDigits } from '@/utils/arabic';

interface MushafPageFrameProps {
  pageFrameRef: RefObject<HTMLElement | null>;
  currentPageNum: number;
  currentJuz: number;
  headerSurahNames: string;
  pageSections: readonly PageSection[];
  chaptersMeta: readonly MushafChapterMeta[];
  selectedAyahKey: string;
  activePlayingAyahKey: string | null;
  hideText: boolean;
  userFontScale: number;
  onSelectVerse: (chapterId: number, verse: MushafVerse) => void;
  onTouchStart: (e: TouchEvent<HTMLElement>) => void;
  onTouchEnd: (e: TouchEvent<HTMLElement>) => void;
}

export function MushafPageFrame({
  pageFrameRef,
  currentPageNum,
  currentJuz,
  headerSurahNames,
  pageSections,
  chaptersMeta,
  selectedAyahKey,
  activePlayingAyahKey,
  hideText,
  userFontScale,
  onSelectVerse,
  onTouchStart,
  onTouchEnd,
}: MushafPageFrameProps) {
  return (
    <article
      ref={pageFrameRef}
      className="mushaf-page"
      style={{ '--mushaf-user-scale': String(userFontScale) } as CSSProperties}
      aria-label={`صفحة ${toArabicDigits(currentPageNum)} من المصحف الشريف`}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {/* Delicate 4-corner geometric accents aligned flush with inner hairline frame */}
      <svg
        className="mushaf-corner top-[11px] start-[11px]"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <path d="M22 2H6L2 6v16M18 6H8L6 8v10" stroke="currentColor" strokeWidth="1.2" />
        <circle cx="6" cy="6" r="1.4" fill="currentColor" />
      </svg>
      <svg
        className="mushaf-corner top-[11px] end-[11px] -scale-x-100"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <path d="M22 2H6L2 6v16M18 6H8L6 8v10" stroke="currentColor" strokeWidth="1.2" />
        <circle cx="6" cy="6" r="1.4" fill="currentColor" />
      </svg>
      <svg
        className="mushaf-corner bottom-[11px] start-[11px] -scale-y-100"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <path d="M22 2H6L2 6v16M18 6H8L6 8v10" stroke="currentColor" strokeWidth="1.2" />
        <circle cx="6" cy="6" r="1.4" fill="currentColor" />
      </svg>
      <svg
        className="mushaf-corner bottom-[11px] end-[11px] -scale-x-100 -scale-y-100"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <path d="M22 2H6L2 6v16M18 6H8L6 8v10" stroke="currentColor" strokeWidth="1.2" />
        <circle cx="6" cy="6" r="1.4" fill="currentColor" />
      </svg>

      {/* Running Page Header */}
      <div className="flex items-center justify-between gap-2 px-6 pt-1 pb-2 border-b border-[var(--color-primary)]/25 text-xs font-semibold text-[var(--color-primary)]">
        <span>الجزء {toArabicDigits(currentJuz)}</span>
        <span className="font-display font-bold text-sm truncate">
          {headerSurahNames ? `سورة ${headerSurahNames}` : 'المصحف الشريف'}
        </span>
        <span>صفحة {toArabicDigits(currentPageNum)}</span>
      </div>

      {/* Render each Surah segment on this real Mushaf page */}
      <div className="space-y-4 pt-2">
        {pageSections.map((section) => {
          const secMeta = chaptersMeta.find((c) => c.id === section.chapterId) ?? null;
          const startsAtBeginning = section.verses[0]?.verse_number === 1;
          const isCenteredPage =
            currentPageNum <= 2 || (pageSections.length === 1 && section.verses.length <= 8);

          return (
            <div key={`${currentPageNum}-${section.chapterId}`} className="space-y-2">
              {startsAtBeginning && secMeta && (
                <>
                  <header className="mushaf-surah-banner">
                    <svg
                      className="absolute top-1/2 -translate-y-1/2 start-3 w-4 h-4 text-[var(--color-primary)] opacity-75 pointer-events-none"
                      viewBox="0 0 24 24"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M12 2l2.8 5.2L20 10l-5.2 2.8L12 18l-2.8-5.2L4 10l5.2-2.8L12 2z"
                        stroke="currentColor"
                        strokeWidth="1.4"
                      />
                      <circle cx="12" cy="10" r="1.6" fill="currentColor" />
                    </svg>
                    <h2 className="font-quran text-2xl sm:text-3xl font-normal text-[var(--color-primary)] leading-relaxed">
                      سُورَةُ {secMeta.name_arabic}
                    </h2>
                    <p className="text-[11px] font-semibold text-[var(--color-text-muted)]">
                      {secMeta.revelation_place === 'makkah' ? 'مكية' : 'مدنية'} ·{' '}
                      {toArabicDigits(secMeta.verses_count)} آية · الصفحات{' '}
                      {toArabicDigits(secMeta.pages[0])}–{toArabicDigits(secMeta.pages[1])}
                    </p>
                    <svg
                      className="absolute top-1/2 -translate-y-1/2 end-3 w-4 h-4 text-[var(--color-primary)] opacity-75 pointer-events-none"
                      viewBox="0 0 24 24"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M12 2l2.8 5.2L20 10l-5.2 2.8L12 18l-2.8-5.2L4 10l5.2-2.8L12 2z"
                        stroke="currentColor"
                        strokeWidth="1.4"
                      />
                      <circle cx="12" cy="10" r="1.6" fill="currentColor" />
                    </svg>
                  </header>

                  {secMeta.bismillah_pre && (
                    <p
                      className="font-quran text-center pb-1.5 pt-0.5 leading-[2.05]"
                      style={{
                        fontSize:
                          'calc(var(--mushaf-base-font) * var(--mushaf-user-scale, 1) * 1.02)',
                      }}
                      lang="ar"
                    >
                      {BISMILLAH_UTHMANI}
                    </p>
                  )}
                </>
              )}

              <div
                className={`mushaf-text ${!isCenteredPage ? 'mushaf-text-justify' : ''} py-1 ${hideText ? 'blur-md select-none' : ''}`}
                lang="ar"
                data-testid="mushaf-text"
              >
                {section.verses.map((v) => {
                  const isSelected = v.verse_key === selectedAyahKey;
                  const isSynced = v.verse_key === activePlayingAyahKey;
                  return (
                    <span
                      key={v.verse_key}
                      role="button"
                      tabIndex={0}
                      data-testid="mushaf-ayah"
                      data-verse-key={v.verse_key}
                      onClick={() => onSelectVerse(section.chapterId, v)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectVerse(section.chapterId, v);
                        }
                      }}
                      className={`mushaf-ayah ${
                        isSynced
                          ? 'bg-[var(--color-primary)]/25'
                          : isSelected
                            ? 'bg-[var(--color-primary-dim)]'
                            : 'hover:bg-[var(--color-primary-dim)]/50'
                      }`}
                    >
                      {(() => {
                        const qpc = v.qpc_uthmani_hafs;
                        if (qpc) {
                          // Split ONLY trailing NBSP + Arabic-Indic ayah marker for gold coloring; never alter Quranic glyphs
                          const match = qpc.match(/^([\s\S]*?)(\s*[\u0660-\u0669]+)$/);
                          if (match) {
                            return (
                              <>
                                {match[1]}
                                <span className="text-[var(--color-primary)]" aria-hidden="true">
                                  {match[2]}
                                </span>{' '}
                              </>
                            );
                          }
                          return <>{qpc} </>;
                        }
                        return (
                          <>
                            {v.text_uthmani}
                            <span className="mushaf-ayah-marker" aria-hidden="true">
                              <svg viewBox="0 0 36 36" fill="none">
                                <circle
                                  cx="18"
                                  cy="18"
                                  r="13.5"
                                  stroke="currentColor"
                                  strokeWidth="1.6"
                                  opacity="0.9"
                                />
                                <circle
                                  cx="18"
                                  cy="18"
                                  r="10.5"
                                  stroke="currentColor"
                                  strokeWidth="0.9"
                                  strokeDasharray="2 1.8"
                                  opacity="0.65"
                                />
                                <path
                                  d="M18 1.5l1.9 3.1M18 34.5l1.9-3.1M1.5 18l3.1 1.9M34.5 18l-3.1 1.9"
                                  stroke="currentColor"
                                  strokeWidth="1.2"
                                  strokeLinecap="round"
                                />
                              </svg>
                              <span className="relative z-10">
                                {toArabicDigits(v.verse_number)}
                              </span>
                            </span>
                          </>
                        );
                      })()}
                      <span className="sr-only"> (آية {toArabicDigits(v.verse_number)}) </span>
                    </span>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Classic Printed Mushaf Page Footer */}
      <footer className="mt-4 pt-2 border-t border-[var(--color-primary)]/25 flex items-center justify-center">
        <span className="px-4 py-0.5 rounded-full border border-[var(--color-primary)]/35 text-xs font-bold text-[var(--color-primary)] tabular-nums">
          {toArabicDigits(currentPageNum)}
        </span>
      </footer>
    </article>
  );
}
