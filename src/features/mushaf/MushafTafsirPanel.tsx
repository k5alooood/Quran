import { useEffect, useState } from 'react';
import { BookOpenCheck, X } from 'lucide-react';
import {
  TAFSIR_BOOKS,
  fetchTafsirForAyah,
  type VerifiedTafsirEntry,
} from '@/services/tafsirService';
import { toArabicDigits } from '@/utils/arabic';

interface MushafTafsirPanelProps {
  verseKey: string;
  surahName: string;
  verseNumber: number;
  verseTextUthmani: string;
  onClose: () => void;
}

export function MushafTafsirPanel({
  verseKey,
  surahName,
  verseNumber,
  verseTextUthmani,
  onClose,
}: MushafTafsirPanelProps) {
  const [bookId, setBookId] = useState<16 | 91>(16);
  const [entry, setEntry] = useState<VerifiedTafsirEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    void fetchTafsirForAyah(bookId, verseKey)
      .then((res) => {
        if (!cancelled) setEntry(res);
      })
      .catch(() => {
        if (!cancelled) {
          setEntry(null);
          setError('تعذر جلب التفسير حاليًا. تحقق من الاتصال بالإنترنت ثم أعد المحاولة.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [bookId, verseKey]);

  return (
    <aside
      aria-label={`تفسير آية ${toArabicDigits(verseNumber)}`}
      className="max-w-[780px] 2xl:max-w-[840px] mx-auto p-4 rounded-2xl bg-[var(--color-bg-secondary)] border border-[var(--color-primary)]/40 space-y-3 text-sm"
    >
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h2 className="font-display font-bold text-base text-[var(--color-primary)] flex items-center gap-1.5">
          <BookOpenCheck className="w-4 h-4" />
          <span>
            تفسير سورة {surahName} — آية {toArabicDigits(verseNumber)}
          </span>
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق لوحة التفسير"
          className="touch-target rounded-full flex items-center justify-center text-[var(--color-text-muted)] hover:text-[var(--color-primary)]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Book switcher */}
      <div
        className="flex items-center gap-1.5 flex-wrap"
        role="tablist"
        aria-label="اختيار التفسير"
      >
        {TAFSIR_BOOKS.map((book) => (
          <button
            key={book.id}
            type="button"
            role="tab"
            aria-selected={bookId === book.id}
            onClick={() => setBookId(book.id)}
            className={`px-3 py-1.5 rounded-full text-xs font-bold border ${
              bookId === book.id
                ? 'bg-[var(--color-primary)] text-[var(--color-primary-contrast)] border-[var(--color-primary)]'
                : 'bg-[var(--color-surface)] border-[var(--color-separator)] text-[var(--color-text-secondary)]'
            }`}
          >
            {book.nameAr}
          </button>
        ))}
      </div>

      {/* Strictly separated Quran text */}
      <blockquote
        lang="ar"
        className="font-quran text-lg leading-[2.1] text-[var(--color-text-primary)] p-3 rounded-xl bg-[var(--color-surface)] border border-[var(--color-separator)]"
      >
        ﴿{verseTextUthmani}﴾
      </blockquote>

      {/* Strictly separated Tafsir text rendered safely as plain text */}
      {loading ? (
        <p className="text-xs text-[var(--color-text-muted)] py-3" role="status">
          جاري تحميل التفسير...
        </p>
      ) : error || !entry ? (
        <p className="text-xs text-[var(--color-error)] py-2" role="alert">
          {error ?? 'التفسير غير متاح حاليًا.'}
        </p>
      ) : (
        <div className="space-y-2">
          <p className="text-xs font-bold text-[var(--color-primary)]">
            {entry.bookNameAr}
            {entry.fromCache ? ' · محفوظ محليًا' : ''}
          </p>
          <div className="text-sm leading-relaxed text-[var(--color-text-primary)] whitespace-pre-line">
            {entry.textPlain}
          </div>
          <p className="text-[11px] text-[var(--color-text-muted)] pt-2 border-t border-[var(--color-separator)]">
            المصدر: {entry.sourceLabel} · المرجع: {toArabicDigits(entry.verseKey)}
          </p>
        </div>
      )}
    </aside>
  );
}
