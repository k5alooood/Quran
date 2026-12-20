import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, BookText, Radio, Search, User, X } from 'lucide-react';
import { SURAHS } from '@/data/surahs';
import { useDialogFocusTrap } from '@/hooks/useDialogFocusTrap';
import { searchQuranLocal, type QuranLocalSearchResult } from '@/services/quranSearchService';
import { getAllCachedReciters } from '@/services/recitationService';
import { searchUnified } from '@/services/searchService';
import { loadWorldwideStations } from '@/services/worldwideRadioService';
import { useAppStore } from '@/stores/useAppStore';
import type { Reciter } from '@/types/domain';
import { toArabicDigits } from '@/utils/arabic';

export function QuickSearchModal() {
  const searchOpen = useAppStore((s) => s.searchOpen);
  const setSearchOpen = useAppStore((s) => s.setSearchOpen);
  const stations = useAppStore((s) => s.stations);
  const worldwideStations = useAppStore((s) => s.worldwideStations);
  const setWorldwideStations = useAppStore((s) => s.setWorldwideStations);
  const playStation = useAppStore((s) => s.playStation);
  const selectReciter = useAppStore((s) => s.selectReciter);
  const requestMushafAyahNavigation = useAppStore((s) => s.requestMushafAyahNavigation);
  const setActiveTab = useAppStore((s) => s.setActiveTab);

  const [query, setQuery] = useState('');
  const [cachedReciters, setCachedReciters] = useState<Reciter[]>([]);
  const [quranSearch, setQuranSearch] = useState<QuranLocalSearchResult>({
    directRef: null,
    verseHits: [],
    localPagesCount: 0,
    totalPages: 604,
  });
  const inputRef = useRef<HTMLInputElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useDialogFocusTrap(searchOpen, dialogRef, () => setSearchOpen(false), inputRef);

  useEffect(() => {
    if (!searchOpen) return;
    if (worldwideStations.length === 0) {
      void loadWorldwideStations().then((list) => {
        if (list.length > 0) setWorldwideStations(list);
      });
    }
    void getAllCachedReciters().then(setCachedReciters);
  }, [searchOpen, setWorldwideStations, worldwideStations.length]);

  useEffect(() => {
    if (!searchOpen) return;
    let active = true;
    const timer = window.setTimeout(() => {
      void searchQuranLocal(query, { limit: 15 }).then((res) => {
        if (active) setQuranSearch(res);
      });
    }, 120);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query, searchOpen]);

  const allStations = useMemo(
    () => [...stations, ...worldwideStations],
    [stations, worldwideStations],
  );

  const results = useMemo(
    () =>
      searchUnified(query, {
        stations: allStations,
        surahs: SURAHS,
        reciters: cachedReciters,
      }),
    [allStations, cachedReciters, query],
  );

  if (!searchOpen) return null;

  const hasAnyResult =
    Boolean(quranSearch.directRef) ||
    quranSearch.verseHits.length > 0 ||
    results.stations.length > 0 ||
    results.reciters.length > 0 ||
    results.surahs.length > 0;

  return (
    <div
      className="fixed inset-0 z-[var(--z-modal)] bg-black/70 backdrop-blur-sm flex items-start justify-center p-4 pt-12 sm:pt-20"
      role="dialog"
      aria-modal="true"
      aria-label="البحث السريع الموحد"
      onClick={() => setSearchOpen(false)}
    >
      <div
        ref={dialogRef}
        className="w-full max-w-lg surface-elevated overflow-hidden flex flex-col max-h-[80dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 px-4 py-3 border-b border-[var(--color-separator)]">
          <Search className="w-4 h-4 text-[var(--color-primary)] shrink-0" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="إذاعة، قارئ، سورة، أو 2:255 / جزء 30 / كلمة..."
            aria-label="ابحث في الإذاعات والقرّاء والسور والآيات المحفوظة"
            className="flex-1 bg-transparent text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            className="touch-target rounded-full flex items-center justify-center text-[var(--color-text-muted)] hover:text-[var(--color-primary)]"
            aria-label="إغلاق البحث"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-3 space-y-4">
          {quranSearch.directRef && (
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-[var(--color-primary)] px-2">
                انتقال مباشر في المصحف
              </div>
              <button
                type="button"
                onClick={() => {
                  const ref = quranSearch.directRef!;
                  if (ref.kind === 'ayah') {
                    requestMushafAyahNavigation(ref.chapterNumber, ref.verseNumber, 'search');
                  } else {
                    const [chStr, vStr] = ref.firstVerseKey.split(':');
                    requestMushafAyahNavigation(Number(chStr) || 1, Number(vStr) || 1, 'search');
                  }
                  setSearchOpen(false);
                }}
                className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-[var(--color-primary-dim)]/70 border border-[var(--color-primary)]/40 text-start transition-colors"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <BookText className="w-4 h-4 text-[var(--color-primary)] shrink-0" />
                  <span className="text-sm font-bold text-[var(--color-text-primary)]">
                    {quranSearch.directRef.kind === 'ayah'
                      ? `الآية ${toArabicDigits(quranSearch.directRef.verseKey)} (صفحة ${toArabicDigits(quranSearch.directRef.pageNumber)})`
                      : `الجزء ${toArabicDigits(quranSearch.directRef.juzNumber)} (صفحة ${toArabicDigits(quranSearch.directRef.startPage)})`}
                  </span>
                </span>
                <span className="text-xs font-bold text-[var(--color-primary)]">فتح</span>
              </button>
            </div>
          )}

          {quranSearch.verseHits.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 px-2">
                <span className="text-xs font-bold text-[var(--color-primary)]">
                  نتائج في الآيات المحفوظة محليًا
                </span>
                <span className="text-[11px] text-[var(--color-text-muted)] tabular-nums">
                  التغطية: {toArabicDigits(quranSearch.localPagesCount)}/٦٠٤
                </span>
              </div>
              {quranSearch.verseHits.map((hit) => (
                <button
                  key={hit.verseKey}
                  type="button"
                  onClick={() => {
                    requestMushafAyahNavigation(hit.chapterNumber, hit.verseNumber, 'search');
                    setSearchOpen(false);
                  }}
                  className="w-full px-3 py-2.5 rounded-xl hover:bg-[var(--color-primary-dim)] text-start transition-colors space-y-1"
                >
                  <div className="font-quran text-base leading-relaxed text-[var(--color-text-primary)] line-clamp-2">
                    {hit.textUthmani}
                  </div>
                  <div className="text-[11px] text-[var(--color-text-muted)] tabular-nums">
                    {toArabicDigits(hit.verseKey)} · صفحة {toArabicDigits(hit.pageNumber)} · الجزء{' '}
                    {toArabicDigits(hit.juzNumber)}
                  </div>
                </button>
              ))}
            </div>
          )}

          {results.stations.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-[var(--color-primary)] px-2">
                الإذاعات المباشرة
              </div>
              {results.stations.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    playStation(st);
                    setSearchOpen(false);
                  }}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl hover:bg-[var(--color-primary-dim)] text-start transition-colors"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Radio className="w-4 h-4 text-[var(--color-primary)] shrink-0" />
                    <span className="text-sm font-semibold text-[var(--color-text-primary)] truncate">
                      {st.name}
                    </span>
                  </span>
                  <span className="text-xs text-[var(--color-text-muted)] shrink-0">{st.cat}</span>
                </button>
              ))}
            </div>
          )}

          {results.reciters.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-[var(--color-primary)] px-2">القرّاء</div>
              {results.reciters.map((rec) => (
                <button
                  key={rec.id}
                  type="button"
                  onClick={() => {
                    selectReciter(rec);
                    setActiveTab('recitations');
                    setSearchOpen(false);
                  }}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl hover:bg-[var(--color-primary-dim)] text-start transition-colors"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <User className="w-4 h-4 text-[var(--color-primary)] shrink-0" />
                    <span className="text-sm font-semibold text-[var(--color-text-primary)] truncate">
                      {rec.name}
                    </span>
                  </span>
                  <span className="text-xs text-[var(--color-text-muted)] shrink-0">
                    {toArabicDigits(rec.moshaf[0]?.surah_total ?? 114)} سورة
                  </span>
                </button>
              ))}
            </div>
          )}

          {results.surahs.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-[var(--color-primary)] px-2">سور القرآن</div>
              {results.surahs.map((surah) => (
                <div
                  key={surah.number}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-[var(--color-primary-dim)] transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => {
                      requestMushafAyahNavigation(surah.number, 1, 'search');
                      setSearchOpen(false);
                    }}
                    className="flex items-center gap-2.5 min-w-0 flex-1 text-start"
                  >
                    <BookOpen className="w-4 h-4 text-[var(--color-primary)] shrink-0" />
                    <span className="text-sm font-semibold text-[var(--color-text-primary)]">
                      سورة {surah.name}
                    </span>
                  </button>
                  <div className="flex items-center gap-2 shrink-0 text-[11px]">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('recitations');
                        setSearchOpen(false);
                      }}
                      className="px-2 py-1 rounded-lg border border-[var(--color-separator)] text-[var(--color-text-secondary)] hover:text-[var(--color-primary)]"
                    >
                      استماع
                    </button>
                    <span className="text-[var(--color-text-muted)] tabular-nums">
                      {toArabicDigits(surah.number)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {!hasAnyResult && (
            <div className="py-8 text-center text-sm text-[var(--color-text-muted)] space-y-1">
              <p>لا توجد نتائج مطابقة</p>
              <p className="text-[11px]">
                نطاق البحث النصي داخل الآيات حاليًا: {toArabicDigits(quranSearch.localPagesCount)}
                /٦٠٤ صفحة محفوظة على الجهاز.
              </p>
            </div>
          )}

          {query.trim().length >= 2 && quranSearch.localPagesCount < 604 && (
            <p className="text-[11px] text-[var(--color-text-muted)] px-2 pt-2 border-t border-[var(--color-separator)]">
              للبحث النصي في المصحف كاملًا دون إنترنت، يمكنك تنزيل الصفحات من قسم التنزيلات (المحفوظ
              حاليًا: {toArabicDigits(quranSearch.localPagesCount)}/٦٠٤).
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
