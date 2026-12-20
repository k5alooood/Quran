import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import './mushafFont.css';
import {
  Bookmark,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  Minus,
  Pause,
  Play,
  Plus,
  Repeat,
  Share2,
} from 'lucide-react';
import { GoldSelect } from '@/components/ui/GoldSelect';
import { audioEngine } from '@/core/audio/audioEngine';
import {
  SYNCED_RECITERS,
  TOTAL_MUSHAF_PAGES,
  fetchMushafPage,
  fetchVerifiedChapterAudio,
  listOfflineMushafPages,
  loadChaptersMeta,
} from '@/services/mushafService';
import { useAppStore } from '@/stores/useAppStore';
import type {
  MushafChapterMeta,
  MushafPageData,
  MushafVerse,
  VerifiedChapterAudio,
} from '@/types/domain';
import { toArabicDigits } from '@/utils/arabic';
import { buildAyahShareUrl, shareContent } from '@/utils/shareHelper';

const BISMILLAH_UTHMANI = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ';
const REPEAT_OPTIONS = [1, 3, 5, 7, 10] as const;

interface PageSection {
  chapterId: number;
  verses: MushafVerse[];
}

function groupVersesByChapter(verses: readonly MushafVerse[]): PageSection[] {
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

export function MushafView() {
  const mushafPosition = useAppStore((s) => s.mushafPosition);
  const setMushafPosition = useAppStore((s) => s.setMushafPosition);
  const mushafBookmarks = useAppStore((s) => s.mushafBookmarks);
  const toggleMushafBookmark = useAppStore((s) => s.toggleMushafBookmark);
  const mushafFontSize = useAppStore((s) => s.mushafFontSize);
  const setMushafFontSize = useAppStore((s) => s.setMushafFontSize);
  const playback = useAppStore((s) => s.playback);
  const showToast = useAppStore((s) => s.showToast);

  const [chaptersMeta, setChaptersMeta] = useState<MushafChapterMeta[]>([]);
  const [pageData, setPageData] = useState<MushafPageData | null>(null);
  const [offlinePages, setOfflinePages] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activePageNum, setActivePageNum] = useState<number>(
    mushafPosition.pageNumber && mushafPosition.pageNumber >= 1 && mushafPosition.pageNumber <= 604
      ? mushafPosition.pageNumber
      : 1,
  );
  const [pageInput, setPageInput] = useState<string>(String(activePageNum));
  const [selectedAyahKey, setSelectedAyahKey] = useState<string>(
    `${mushafPosition.chapterNumber}:${mushafPosition.verseNumber}`,
  );
  const [fullscreen, setFullscreen] = useState(false);
  const [showBookmarks, setShowBookmarks] = useState(false);

  // Memorization & verified audio sync state
  const [reciterId, setReciterId] = useState<number>(SYNCED_RECITERS[0]!.id);
  const [chapterAudio, setChapterAudio] = useState<VerifiedChapterAudio | null>(null);
  const [syncUnavailable, setSyncUnavailable] = useState(false);
  const [memorizeMode, setMemorizeMode] = useState(false);
  const [autoTurnPage, setAutoTurnPage] = useState<boolean>(() => {
    try {
      return localStorage.getItem('qr_mushaf_autoturn') !== '0';
    } catch {
      return true;
    }
  });
  const [hideText, setHideText] = useState(false);
  const [rangeStart, setRangeStart] = useState(1);
  const [rangeEnd, setRangeEnd] = useState(1);
  const [repeatCount, setRepeatCount] = useState<number>(3);
  const [pauseSec, setPauseSec] = useState<number>(0);
  const repeatDoneRef = useRef(0);
  const pauseTimeoutRef = useRef<number | null>(null);
  const pageFrameRef = useRef<HTMLElement | null>(null);
  const initializedFromMetaRef = useRef(false);
  const lastAutoTurnFromRef = useRef<number | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  // User scale factor centered around 28 = 100% auto-fit to screen size
  const userFontScale = Math.max(0.75, Math.min(1.55, mushafFontSize / 28));
  const scalePercent = Math.round(userFontScale * 100);

  useEffect(() => {
    void loadChaptersMeta()
      .then((list) => {
        setChaptersMeta(list);
        if (!initializedFromMetaRef.current) {
          initializedFromMetaRef.current = true;
          if (!mushafPosition.pageNumber) {
            const meta = list.find((c) => c.id === mushafPosition.chapterNumber);
            if (meta?.pages[0]) {
              setActivePageNum(meta.pages[0]);
              setPageInput(String(meta.pages[0]));
            }
          }
        }
      })
      .catch(() => setChaptersMeta([]));
    void listOfflineMushafPages().then(setOfflinePages);
  }, [mushafPosition.chapterNumber, mushafPosition.pageNumber]);

  const goToPage = useCallback((pageNum: number, scrollTop = false) => {
    const clamped = Math.min(TOTAL_MUSHAF_PAGES, Math.max(1, Math.round(pageNum)));
    setActivePageNum(clamped);
    setPageInput(String(clamped));
    if (scrollTop) {
      window.setTimeout(() => {
        pageFrameRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setChapterAudio(null);
    setSyncUnavailable(false);
    audioEngine.clearSegmentWatcher();

    void fetchMushafPage(activePageNum)
      .then((data) => {
        if (cancelled) return;
        setPageData(data);
        setOfflinePages((prev) =>
          prev.includes(activePageNum) ? prev : [...prev, activePageNum].sort((a, b) => a - b),
        );
        const firstVerse = data.verses[0];
        if (firstVerse) {
          const hasExistingOnPage = data.verses.some((v) => v.verse_key === selectedAyahKey);
          const targetVerse = hasExistingOnPage
            ? (data.verses.find((v) => v.verse_key === selectedAyahKey) ?? firstVerse)
            : firstVerse;
          const chId =
            targetVerse.chapter_id ?? (Number(String(targetVerse.verse_key).split(':')[0]) || 1);
          setSelectedAyahKey(targetVerse.verse_key);
          setMushafPosition(chId, targetVerse.verse_number, activePageNum);
          setRangeStart(targetVerse.verse_number);
          const sameChVerses = data.verses.filter(
            (v) => (v.chapter_id ?? Number(v.verse_key.split(':')[0])) === chId,
          );
          const lastOnPage = sameChVerses[sameChVerses.length - 1];
          setRangeEnd(lastOnPage?.verse_number ?? targetVerse.verse_number);
        }
      })
      .catch(() => {
        if (cancelled) return;
        setError('تعذر تحميل صفحة المصحف حاليًا. تأكد من اتصالك بالإنترنت أو اختر صفحة محفوظة.');
        setPageData(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // Intentionally load only when activePageNum changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePageNum]);

  const pageSections = useMemo(
    () => (pageData ? groupVersesByChapter(pageData.verses) : []),
    [pageData],
  );

  const selectedVerseObj = useMemo(() => {
    if (!pageData || pageData.verses.length === 0) return null;
    return pageData.verses.find((v) => v.verse_key === selectedAyahKey) ?? pageData.verses[0]!;
  }, [pageData, selectedAyahKey]);

  const activeChapterNum = selectedVerseObj
    ? (selectedVerseObj.chapter_id ?? (Number(selectedVerseObj.verse_key.split(':')[0]) || 1))
    : mushafPosition.chapterNumber;

  const activeMeta = chaptersMeta.find((c) => c.id === activeChapterNum) ?? null;

  useEffect(() => {
    let cancelled = false;
    void fetchVerifiedChapterAudio(reciterId, activeChapterNum).then((info) => {
      if (cancelled) return;
      if (info && info.timings.length > 0) {
        setChapterAudio(info);
        setSyncUnavailable(false);
      } else {
        setChapterAudio(info);
        setSyncUnavailable(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [reciterId, activeChapterNum]);

  useEffect(() => {
    return () => {
      audioEngine.clearSegmentWatcher();
      if (pauseTimeoutRef.current !== null) {
        window.clearTimeout(pauseTimeoutRef.current);
      }
    };
  }, []);

  // Silent background prefetch of the next page so auto/manual page turn feels instant
  useEffect(() => {
    if (!pageData || activePageNum >= TOTAL_MUSHAF_PAGES) return;
    const timer = window.setTimeout(() => {
      void fetchMushafPage(activePageNum + 1).catch(() => undefined);
    }, 600);
    return () => window.clearTimeout(timer);
  }, [activePageNum, pageData]);

  // Reset auto-turn guard whenever the reader lands on a new page
  useEffect(() => {
    lastAutoTurnFromRef.current = null;
  }, [activePageNum]);

  // Keyboard page flipping (RTL Arabic Mushaf: ArrowLeft = next page, ArrowRight = previous page)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }
      if (e.key === 'ArrowLeft' && activePageNum < TOTAL_MUSHAF_PAGES) {
        goToPage(activePageNum + 1, true);
      } else if (e.key === 'ArrowRight' && activePageNum > 1) {
        goToPage(activePageNum - 1, true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePageNum, goToPage]);

  // Track active ayah from verified audio timestamps ONLY
  const activePlayingAyahKey = useMemo(() => {
    if (
      !chapterAudio ||
      chapterAudio.timings.length === 0 ||
      playback.mode !== 'recitation' ||
      playback.activeUrl !== chapterAudio.audioUrl
    ) {
      return null;
    }
    const ms = playback.currentTime * 1000;
    const match = chapterAudio.timings.find((t) => ms >= t.fromMs && ms < t.toMs);
    return match?.verseKey ?? null;
  }, [chapterAudio, playback.activeUrl, playback.currentTime, playback.mode]);

  // Automatically turn to the next Mushaf page when synced recitation passes the last verse on this page
  useEffect(() => {
    if (
      !autoTurnPage ||
      !activePlayingAyahKey ||
      !pageData ||
      activePageNum >= TOTAL_MUSHAF_PAGES ||
      lastAutoTurnFromRef.current === activePageNum
    ) {
      return;
    }
    const isOnCurrentPage = pageData.verses.some((v) => v.verse_key === activePlayingAyahKey);
    if (isOnCurrentPage) return;

    const [chStr, vStr] = activePlayingAyahKey.split(':');
    const playCh = Number(chStr);
    const playVerse = Number(vStr);
    if (!Number.isFinite(playCh) || !Number.isFinite(playVerse)) return;

    const sameChOnPage = pageData.verses.filter(
      (v) => (v.chapter_id ?? Number(v.verse_key.split(':')[0])) === playCh,
    );
    if (sameChOnPage.length === 0) return;

    const maxVerseOnPage = Math.max(...sameChOnPage.map((v) => v.verse_number));
    if (playVerse > maxVerseOnPage) {
      lastAutoTurnFromRef.current = activePageNum;
      goToPage(activePageNum + 1, true);
    }
  }, [activePageNum, activePlayingAyahKey, autoTurnPage, goToPage, pageData]);

  // Auto-advance from the end of a synced page when the user reaches the end of a Surah that ends on this page
  const toggleAutoTurn = useCallback(() => {
    setAutoTurnPage((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('qr_mushaf_autoturn', next ? '1' : '0');
      } catch {
        // Ignore storage error
      }
      return next;
    });
  }, []);

  const handlePlayVerse = useCallback(
    (verseNumber: number) => {
      const verseKey = `${activeChapterNum}:${verseNumber}`;
      setSelectedAyahKey(verseKey);
      setMushafPosition(activeChapterNum, verseNumber, activePageNum);
      if (!chapterAudio) {
        showToast('التلاوة المتزامنة غير متاحة حاليًا لهذه السورة');
        return;
      }
      const timing = chapterAudio.timings.find((t) => t.verseKey === verseKey);
      const startSec = timing ? timing.fromMs / 1000 : 0;
      const reciter = SYNCED_RECITERS.find((r) => r.id === reciterId) ?? SYNCED_RECITERS[0]!;

      if (!timing && chapterAudio.timings.length === 0) {
        showToast('توقيت الآيات الدقيق غير متاح؛ سيتم تشغيل السورة كاملة');
      }

      void audioEngine.playRecitation(
        {
          reciterId: reciter.id,
          reciterName: reciter.nameAr,
          riwayahId: 1,
          moshafId: reciter.id,
          surahNumber: activeChapterNum,
          surahName: activeMeta?.name_arabic ?? String(activeChapterNum),
          audioUrl: chapterAudio.audioUrl,
        },
        startSec,
      );

      if (memorizeMode && chapterAudio.timings.length > 0) {
        const startKey = `${activeChapterNum}:${Math.min(rangeStart, rangeEnd)}`;
        const endKey = `${activeChapterNum}:${Math.max(rangeStart, rangeEnd)}`;
        const startT = chapterAudio.timings.find((t) => t.verseKey === startKey);
        const endT = chapterAudio.timings.find((t) => t.verseKey === endKey);
        if (startT && endT) {
          repeatDoneRef.current = 0;
          audioEngine.setSegmentWatcher(endT.toMs, () => {
            repeatDoneRef.current += 1;
            if (repeatDoneRef.current >= repeatCount) {
              audioEngine.clearSegmentWatcher();
              audioEngine.pause();
              showToast(`اكتمل التكرار (${toArabicDigits(repeatCount)} مرات)`);
              return;
            }
            if (pauseSec > 0) {
              audioEngine.pause();
              pauseTimeoutRef.current = window.setTimeout(() => {
                void audioEngine.resume().then(() => audioEngine.seek(startT.fromMs / 1000));
              }, pauseSec * 1000);
            } else {
              audioEngine.seek(startT.fromMs / 1000);
            }
          });
        }
      } else {
        audioEngine.clearSegmentWatcher();
      }
    },
    [
      activeChapterNum,
      activeMeta?.name_arabic,
      activePageNum,
      chapterAudio,
      memorizeMode,
      pauseSec,
      rangeEnd,
      rangeStart,
      reciterId,
      repeatCount,
      setMushafPosition,
      showToast,
    ],
  );

  const isBookmarked = Boolean(
    selectedVerseObj && mushafBookmarks.some((b) => b.verseKey === selectedVerseObj.verse_key),
  );

  const currentJuz = selectedVerseObj?.juz_number ?? pageData?.verses[0]?.juz_number ?? 1;
  const headerSurahNames = useMemo(() => {
    const unique = [...new Set(pageSections.map((s) => s.chapterId))];
    const names = unique
      .map((id) => chaptersMeta.find((c) => c.id === id)?.name_arabic)
      .filter((x): x is string => Boolean(x));
    return names.length > 0 ? names.join(' · ') : (activeMeta?.name_arabic ?? '');
  }, [activeMeta?.name_arabic, chaptersMeta, pageSections]);

  const handlePageInputSubmit = () => {
    const parsed = Number(pageInput);
    if (Number.isFinite(parsed) && parsed >= 1 && parsed <= TOTAL_MUSHAF_PAGES) {
      goToPage(parsed);
    } else {
      setPageInput(String(activePageNum));
    }
  };

  return (
    <section
      className={
        fullscreen
          ? 'fixed inset-0 z-[var(--z-modal)] bg-[var(--color-bg)] overflow-y-auto p-4 sm:p-8 space-y-4'
          : 'surface-card p-4 sm:p-6 space-y-4'
      }
      aria-label="المصحف الشريف"
    >
      {/* Header & Controls */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="space-y-0.5">
          <h1 className="font-display font-bold text-xl sm:text-2xl text-[var(--color-primary)] flex items-center gap-2">
            <BookOpen className="w-5 h-5" />
            <span>المصحف الشريف</span>
          </h1>
          <p className="text-[11px] text-[var(--color-text-muted)]">
            خط مصحف المدينة العثماني — مجمع الملك فهد ({toArabicDigits(TOTAL_MUSHAF_PAGES)} صفحة)
            {offlinePages.includes(activePageNum) ? ' · الصفحة محفوظة بدون إنترنت' : ''}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowBookmarks((v) => !v)}
            className="touch-target px-3 rounded-full border border-[var(--color-separator)] text-xs font-bold text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] inline-flex items-center gap-1"
            aria-label="الإشارات المرجعية"
          >
            <Bookmark className="w-4 h-4" />
            <span className="hidden sm:inline">
              الإشارات ({toArabicDigits(mushafBookmarks.length)})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setFullscreen((v) => !v)}
            className="touch-target rounded-full border border-[var(--color-separator)] text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] flex items-center justify-center"
            aria-label={fullscreen ? 'إنهاء ملء الشاشة' : 'وضع القراءة بملء الشاشة'}
          >
            {fullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Navigation Bar: Surah Jump, Page Flip (1..604), Font Size */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 flex-wrap">
          <GoldSelect
            ariaLabel="اختيار السورة"
            value={String(activeChapterNum)}
            options={
              chaptersMeta.length > 0
                ? chaptersMeta.map((c) => ({
                    value: String(c.id),
                    label: `${toArabicDigits(c.id)}. سورة ${c.name_arabic}`,
                  }))
                : [
                    {
                      value: String(activeChapterNum),
                      label: `سورة ${toArabicDigits(activeChapterNum)}`,
                    },
                  ]
            }
            onChange={(val) => {
              const targetCh = Number(val);
              const meta = chaptersMeta.find((c) => c.id === targetCh);
              const startPage = meta?.pages[0] ?? 1;
              setSelectedAyahKey(`${targetCh}:1`);
              goToPage(startPage);
            }}
            className="min-w-[165px]"
          />

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={activePageNum <= 1}
              onClick={() => goToPage(activePageNum - 1)}
              aria-label="الصفحة السابقة"
              className="touch-target rounded-full border border-[var(--color-separator)] flex items-center justify-center text-[var(--color-text-secondary)] disabled:opacity-40 hover:border-[var(--color-primary)]"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handlePageInputSubmit();
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-[var(--color-bg-secondary)] border border-[var(--color-separator)] text-xs font-bold"
            >
              <span className="text-[var(--color-text-muted)]">ص</span>
              <input
                type="number"
                min={1}
                max={TOTAL_MUSHAF_PAGES}
                value={pageInput}
                onChange={(e) => setPageInput(e.target.value)}
                onBlur={handlePageInputSubmit}
                aria-label="رقم الصفحة في المصحف"
                className="w-11 text-center bg-transparent text-[var(--color-primary)] tabular-nums focus:outline-none"
              />
              <span className="text-[var(--color-text-muted)] tabular-nums">
                / {toArabicDigits(TOTAL_MUSHAF_PAGES)}
              </span>
            </form>

            <button
              type="button"
              disabled={activePageNum >= TOTAL_MUSHAF_PAGES}
              onClick={() => goToPage(activePageNum + 1)}
              aria-label="الصفحة التالية"
              className="touch-target rounded-full border border-[var(--color-separator)] flex items-center justify-center text-[var(--color-text-secondary)] disabled:opacity-40 hover:border-[var(--color-primary)]"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setMushafFontSize(mushafFontSize - 2)}
            aria-label="تصغير خط المصحف"
            className="touch-target rounded-full border border-[var(--color-separator)] flex items-center justify-center text-[var(--color-text-secondary)]"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setMushafFontSize(28)}
            aria-label="إعادة الخط للحجم التلقائي المناسب للشاشة"
            title="اضغط للعودة للحجم التلقائي"
            className="text-[11px] font-bold text-[var(--color-primary)] min-w-[54px] px-1.5 text-center tabular-nums"
          >
            {scalePercent === 100 ? 'تلقائي' : `${toArabicDigits(scalePercent)}٪`}
          </button>
          <button
            type="button"
            onClick={() => setMushafFontSize(mushafFontSize + 2)}
            aria-label="تكبير خط المصحف"
            className="touch-target rounded-full border border-[var(--color-separator)] flex items-center justify-center text-[var(--color-text-secondary)]"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bookmarks Drawer */}
      {showBookmarks && (
        <div className="p-3 rounded-2xl bg-[var(--color-bg-secondary)] border border-[var(--color-separator)] space-y-2">
          <div className="text-xs font-bold text-[var(--color-primary)]">الإشارات المرجعية</div>
          {mushafBookmarks.length === 0 ? (
            <p className="text-xs text-[var(--color-text-muted)]">
              لا توجد إشارات مرجعية بعد. اضغط على أي آية لحفظ موضعك.
            </p>
          ) : (
            <div className="space-y-1.5">
              {mushafBookmarks.map((b) => (
                <button
                  key={b.verseKey}
                  type="button"
                  onClick={() => {
                    const meta = chaptersMeta.find((c) => c.id === b.chapterNumber);
                    setSelectedAyahKey(b.verseKey);
                    setMushafPosition(b.chapterNumber, b.verseNumber, meta?.pages[0]);
                    if (meta?.pages[0]) {
                      goToPage(meta.pages[0]);
                    }
                    setShowBookmarks(false);
                  }}
                  className="w-full p-2.5 rounded-xl bg-[var(--color-surface)] border border-[var(--color-separator)] text-start hover:border-[var(--color-primary)]"
                >
                  <div className="text-xs font-bold text-[var(--color-primary)]">
                    سورة {b.chapterName} — الآية {toArabicDigits(b.verseNumber)}
                  </div>
                  <div className="text-xs text-[var(--color-text-secondary)] truncate mt-0.5">
                    {b.snippet}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Audio Sync & Memorization Toolbar */}
      <div className="p-3 rounded-2xl bg-[var(--color-bg-secondary)]/80 border border-[var(--color-separator)] space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <GoldSelect
            ariaLabel="اختيار قارئ التزامن"
            value={String(reciterId)}
            options={SYNCED_RECITERS.map((r) => ({
              value: String(r.id),
              label: `${r.nameAr} (${r.styleAr})`,
            }))}
            onChange={(val) => setReciterId(Number(val))}
            className="min-w-[180px]"
          />
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => {
                if (playback.state === 'playing' && playback.activeUrl === chapterAudio?.audioUrl) {
                  audioEngine.pause();
                } else {
                  handlePlayVerse(selectedVerseObj?.verse_number ?? 1);
                }
              }}
              className="touch-target px-3.5 rounded-full bg-[var(--color-primary)] text-[var(--color-primary-contrast)] text-xs font-bold inline-flex items-center gap-1.5"
            >
              {playback.state === 'playing' && playback.activeUrl === chapterAudio?.audioUrl ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span>إيقاف مؤقت</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>تشغيل من آية {toArabicDigits(selectedVerseObj?.verse_number ?? 1)}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMemorizeMode((v) => !v)}
              aria-pressed={memorizeMode}
              className={`touch-target px-3 rounded-full border text-xs font-bold inline-flex items-center gap-1 ${
                memorizeMode
                  ? 'bg-[var(--color-primary-dim)] border-[var(--color-primary)] text-[var(--color-primary)]'
                  : 'border-[var(--color-separator)] text-[var(--color-text-secondary)]'
              }`}
            >
              <Repeat className="w-3.5 h-3.5" />
              <span>وضع الحفظ</span>
            </button>

            <button
              type="button"
              onClick={toggleAutoTurn}
              aria-pressed={autoTurnPage}
              className={`touch-target px-3 rounded-full border text-xs font-bold inline-flex items-center gap-1 ${
                autoTurnPage
                  ? 'bg-[var(--color-primary-dim)] border-[var(--color-primary)] text-[var(--color-primary)]'
                  : 'border-[var(--color-separator)] text-[var(--color-text-secondary)]'
              }`}
            >
              <span>انتقال تلقائي</span>
            </button>
          </div>
        </div>

        {syncUnavailable && (
          <p className="text-[11px] font-semibold text-[var(--color-warning)]">
            توقيت الآيات الدقيق غير متاح لهذا التسجيل حاليًا — يمكنك الاستماع للسورة كاملة بشكل طبيعي
            دون مزامنة تقريبية.
          </p>
        )}

        {memorizeMode && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-[var(--color-separator)] text-xs">
            <label className="space-y-1">
              <span className="text-[var(--color-text-muted)] block">من الآية</span>
              <input
                type="number"
                min={1}
                max={activeMeta?.verses_count ?? 286}
                value={rangeStart}
                onChange={(e) => setRangeStart(Number(e.target.value) || 1)}
                className="w-full px-2.5 py-2 rounded-lg bg-[var(--color-surface)] border border-[var(--color-separator)] tabular-nums"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[var(--color-text-muted)] block">إلى الآية</span>
              <input
                type="number"
                min={1}
                max={activeMeta?.verses_count ?? 286}
                value={rangeEnd}
                onChange={(e) => setRangeEnd(Number(e.target.value) || 1)}
                className="w-full px-2.5 py-2 rounded-lg bg-[var(--color-surface)] border border-[var(--color-separator)] tabular-nums"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[var(--color-text-muted)] block">التكرار</span>
              <select
                value={repeatCount}
                onChange={(e) => setRepeatCount(Number(e.target.value))}
                className="w-full px-2.5 py-2 rounded-lg bg-[var(--color-surface)] border border-[var(--color-separator)]"
              >
                {REPEAT_OPTIONS.map((n) => (
                  <option key={n} value={n}>
                    {toArabicDigits(n)} مرات
                  </option>
                ))}
              </select>
            </label>
            <div className="space-y-1">
              <span className="text-[var(--color-text-muted)] block">وقفة / إخفاء</span>
              <div className="flex gap-1">
                <input
                  type="number"
                  min={0}
                  max={15}
                  value={pauseSec}
                  onChange={(e) => setPauseSec(Math.max(0, Number(e.target.value) || 0))}
                  aria-label="ثواني التوقف بين التكرار"
                  className="w-14 px-2 py-2 rounded-lg bg-[var(--color-surface)] border border-[var(--color-separator)] tabular-nums"
                />
                <button
                  type="button"
                  onClick={() => setHideText((v) => !v)}
                  aria-label={hideText ? 'إظهار الآيات' : 'إخفاء الآيات للاختبار'}
                  className="flex-1 rounded-lg border border-[var(--color-separator)] bg-[var(--color-surface)] flex items-center justify-center text-[var(--color-primary)]"
                >
                  {hideText ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Mushaf Page Content */}
      {loading ? (
        <div className="py-12 text-center text-sm text-[var(--color-text-muted)]" role="status">
          جاري تحميل صفحة {toArabicDigits(activePageNum)} بالرسم العثماني...
        </div>
      ) : error || !pageData ? (
        <div className="py-10 text-center text-sm text-[var(--color-error)]" role="alert">
          {error ?? 'تعذر عرض الصفحة'}
        </div>
      ) : (
        <div className="space-y-3">
          {/* Selected Ayah Action Bar (outside the printed Mushaf frame so the page stays pure) */}
          {selectedVerseObj && (
            <div className="max-w-[780px] 2xl:max-w-[840px] mx-auto flex items-center justify-between gap-2 flex-wrap px-3 py-2 rounded-xl bg-[var(--color-primary-dim)]/50 border border-[var(--color-separator)] text-xs">
              <span className="font-bold text-[var(--color-primary)]">
                {activeMeta ? `سورة ${activeMeta.name_arabic} · ` : ''}الآية{' '}
                {toArabicDigits(selectedVerseObj.verse_number)} · الجزء{' '}
                {toArabicDigits(selectedVerseObj.juz_number)} · صفحة {toArabicDigits(activePageNum)}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    toggleMushafBookmark({
                      verseKey: selectedVerseObj.verse_key,
                      chapterNumber: activeChapterNum,
                      verseNumber: selectedVerseObj.verse_number,
                      chapterName: activeMeta?.name_arabic ?? String(activeChapterNum),
                      snippet: selectedVerseObj.text_uthmani.slice(0, 60),
                    })
                  }
                  className="px-2.5 py-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-primary)] font-bold inline-flex items-center gap-1"
                >
                  <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
                  <span>{isBookmarked ? 'محفوظة' : 'حفظ موضع'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const url = buildAyahShareUrl(activeChapterNum, selectedVerseObj.verse_number);
                    void shareContent({
                      title: `سورة ${activeMeta?.name_arabic ?? ''} — آية ${selectedVerseObj.verse_number}`,
                      text: `﴿${selectedVerseObj.text_uthmani}﴾ [سورة ${activeMeta?.name_arabic ?? ''}: ${toArabicDigits(selectedVerseObj.verse_number)}]`,
                      url,
                    }).then((res) => {
                      if (res === 'copied') showToast('تم نسخ الآية مع المرجع والرابط');
                    });
                  }}
                  className="px-2.5 py-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-primary)] font-bold inline-flex items-center gap-1"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>مشاركة</span>
                </button>
              </div>
            </div>
          )}

          {/* Authentic Printed Madinah Mushaf Page (1..604) with swipe & auto-turn */}
          <article
            ref={pageFrameRef}
            className="mushaf-page"
            style={{ '--mushaf-user-scale': String(userFontScale) } as CSSProperties}
            aria-label={`صفحة ${toArabicDigits(activePageNum)} من المصحف الشريف`}
            onTouchStart={(e) => {
              const t = e.touches[0];
              if (t) touchStartRef.current = { x: t.clientX, y: t.clientY };
            }}
            onTouchEnd={(e) => {
              const start = touchStartRef.current;
              const t = e.changedTouches[0];
              touchStartRef.current = null;
              if (!start || !t) return;
              const dx = t.clientX - start.x;
              const dy = t.clientY - start.y;
              if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
              // RTL Arabic Mushaf: swipe right -> next page, swipe left -> previous page
              if (dx > 0 && activePageNum < TOTAL_MUSHAF_PAGES) {
                goToPage(activePageNum + 1, true);
              } else if (dx < 0 && activePageNum > 1) {
                goToPage(activePageNum - 1, true);
              }
            }}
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
              <span>صفحة {toArabicDigits(activePageNum)}</span>
            </div>

            {/* Render each Surah segment on this real Mushaf page */}
            <div className="space-y-4 pt-2">
              {pageSections.map((section) => {
                const secMeta = chaptersMeta.find((c) => c.id === section.chapterId) ?? null;
                const startsAtBeginning = section.verses[0]?.verse_number === 1;
                const isCenteredPage =
                  activePageNum <= 2 || (pageSections.length === 1 && section.verses.length <= 8);

                return (
                  <div key={`${activePageNum}-${section.chapterId}`} className="space-y-2">
                    {/* Show ornate Surah cartouche ONLY when the Surah starts on this page */}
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

                    {/* Continuous KFGQPC Uthmanic Script Hafs Verses */}
                    <div
                      className={`mushaf-text ${!isCenteredPage ? 'mushaf-text-justify' : ''} py-1 ${hideText ? 'blur-md select-none' : ''}`}
                      lang="ar"
                      data-testid="mushaf-text"
                    >
                      {section.verses.map((v) => {
                        const isSelected = v.verse_key === selectedAyahKey;
                        const isSynced = v.verse_key === activePlayingAyahKey;
                        const selectThis = () => {
                          setSelectedAyahKey(v.verse_key);
                          setMushafPosition(section.chapterId, v.verse_number, activePageNum);
                        };
                        return (
                          <span
                            key={v.verse_key}
                            role="button"
                            tabIndex={0}
                            data-testid="mushaf-ayah"
                            onClick={selectThis}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                selectThis();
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
                                      <span
                                        className="text-[var(--color-primary)]"
                                        aria-hidden="true"
                                      >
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
                            <span className="sr-only">
                              {' '}
                              (آية {toArabicDigits(v.verse_number)}){' '}
                            </span>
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
                {toArabicDigits(activePageNum)}
              </span>
            </footer>
          </article>

          {/* Bottom Page Turn Bar (natural RTL reading flow) */}
          <nav
            aria-label="التنقل بين صفحات المصحف"
            className="max-w-[780px] 2xl:max-w-[840px] mx-auto flex items-center justify-between gap-2 pt-1"
          >
            <button
              type="button"
              disabled={activePageNum <= 1}
              onClick={() => goToPage(activePageNum - 1, true)}
              className="touch-target px-4 py-2 rounded-full bg-[var(--color-bg-secondary)] border border-[var(--color-separator)] text-xs font-bold text-[var(--color-text-primary)] inline-flex items-center gap-1.5 disabled:opacity-40 hover:border-[var(--color-primary)]"
            >
              <ChevronRight className="w-4 h-4" />
              <span>الصفحة السابقة</span>
            </button>

            <span className="text-xs font-bold text-[var(--color-text-muted)] tabular-nums">
              صفحة {toArabicDigits(activePageNum)} من {toArabicDigits(TOTAL_MUSHAF_PAGES)}
            </span>

            <button
              type="button"
              disabled={activePageNum >= TOTAL_MUSHAF_PAGES}
              onClick={() => goToPage(activePageNum + 1, true)}
              className="touch-target px-4 py-2 rounded-full bg-[var(--color-primary)] text-[var(--color-primary-contrast)] text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-40"
            >
              <span>الصفحة التالية</span>
              <ChevronLeft className="w-4 h-4" />
            </button>
          </nav>
        </div>
      )}
    </section>
  );
}
