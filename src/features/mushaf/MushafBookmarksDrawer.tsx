import type { MushafBookmark } from '@/types/domain';
import { toArabicDigits } from '@/utils/arabic';

interface MushafBookmarksDrawerProps {
  bookmarks: readonly MushafBookmark[];
  onSelectBookmark: (bookmark: MushafBookmark) => void;
}

export function MushafBookmarksDrawer({ bookmarks, onSelectBookmark }: MushafBookmarksDrawerProps) {
  return (
    <div className="p-3 rounded-2xl bg-[var(--color-bg-secondary)] border border-[var(--color-separator)] space-y-2">
      <div className="text-xs font-bold text-[var(--color-primary)]">الإشارات المرجعية</div>
      {bookmarks.length === 0 ? (
        <p className="text-xs text-[var(--color-text-muted)]">
          لا توجد إشارات مرجعية بعد. اضغط على أي آية لحفظ موضعك.
        </p>
      ) : (
        <div className="space-y-1.5">
          {bookmarks.map((b) => (
            <button
              key={b.verseKey}
              type="button"
              onClick={() => onSelectBookmark(b)}
              className="w-full p-2.5 rounded-xl bg-[var(--color-surface)] border border-[var(--color-separator)] text-start hover:border-[var(--color-primary)]"
            >
              <div className="text-xs font-bold text-[var(--color-primary)]">
                سورة {b.chapterName} — الآية {toArabicDigits(b.verseNumber)}
                {b.pageNumber ? ` · ص ${toArabicDigits(b.pageNumber)}` : ''}
              </div>
              <div className="text-xs text-[var(--color-text-secondary)] truncate mt-0.5">
                {b.snippet}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
