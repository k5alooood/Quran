import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import './mushafFont.css';
import {
  Bookmark,
  BookOpen,
  BookOpenCheck,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  Share2,
} from 'lucide-react';
import { GoldSelect } from '@/components/ui/GoldSelect';
import { audioEngine } from '@/core/audio/audioEngine';
import { MushafBookmarksDrawer } from '@/features/mushaf/MushafBookmarksDrawer';
import { MushafCardModal } from '@/features/mushaf/MushafCardModal';
import { MushafPageFrame } from '@/features/mushaf/MushafPageFrame';
import { MushafSyncToolbar } from '@/features/mushaf/MushafSyncToolbar';
import { MushafTafsirPanel } from '@/features/mushaf/MushafTafsirPanel';
import { groupVersesByChapter } from '@/features/mushaf/mushafUtils';
import { recordMushafPageRead } from '@/services/localStatsService';
import { isTafsirEnabled } from '@/services/tafsirService';
import {
  getPageForVerseKey,
  loadMushafIndex,
  migrateBookmarksWithIndex,
  resolveVerseToPage,
  type MushafPagesIndex,
} from '@/services/mushafIndex';
import {
  SYNCED_RECITERS,
  TOTAL_MUSHAF_PAGES,
  fetchMushafPage,
  fetchVerifiedChapterAudio,
  listOfflineMushafPages,
  loadChaptersMeta,
} from '@/services/mushafService';
import { useAppStore } from '@/stores/useAppStore';
import type { MushafChapterMeta, MushafPageData, VerifiedChapterAudio } from '@/types/domain';
import { toArabicDigits } from '@/utils/arabic';
import { buildAyahShareUrl, shareContent } from '@/utils/shareHelper';

export function MushafView() {
  const mushafPosition = useAppStore((s) => s.mushafPosition);
  const setMushafPosition = useAppStore((s) => s.setMushafPosition);
  const pendingMushafTarget = useAppStore((s) => s.pendingMushafTarget);
  const setPendingMushafTarget = useAppStore((s) => s.setPendingMushafTarget);
  const mushafBookmarks = useAppStore((s) => s.mushafBookmarks);
  const replaceMushafBookmarks = useAppStore((s) => s.replaceMushafBookmarks);
  const toggleMushafBookmark = useAppStore((s) => s.toggleMushafBookmark);
  const mushafFontSize = useAppStore((s) => s.mushafFontSize);
  const setMushafFontSize = useAppStore((s) => s.setMushafFontSize);
  const dataSaverEnabled = useAppStore((s) => s.dataSaverEnabled);
  const playback = useAppStore((s) => s.playback);
  const showToast = useAppStore((s) => s.showToast);

  const [mushafIndex, setMushafIndex] = useState<MushafPagesIndex | null>(null);
  const [indexError, setIndexError] = useState<string | null>(null);
  const [chaptersMeta, setChaptersMeta] = useState<MushafChapterMeta[]>([]);
  const [pageData, setPageData] = useState<MushafPageData | null>(null);
  const [offlinePages, setOfflinePages] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [targetError, setTargetError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [activePageNum, setActivePageNum] = useState<number | null>(() => {
    if (pendingMushafTarget) return null;
    return mushafPosition.pageNumber &&
      mushafPosition.pageNumber >= 1 &&
      mushafPosition.pageNumber <= TOTAL_MUSHAF_PAGES
      ? mushafPosition.pageNumber
      : null;
  });
  const [pageInput, setPageInput] = useState<string>(() =>
    activePageNum ? String(activePageNum) : '',
  );
  const [selectedAyahKey, setSelectedAyahKey] = useState<string>(
    `${mushafPosition.chapterNumber}:${mushafPosition.verseNumber}`,
  );
  const [fullscreen, setFullscreen] = useState(false);
  const [showBookmarks, setShowBookmarks] = useState(false);
  const [showTafsir, setShowTafsir] = useState(false);
  const [cardModalOpen, setCardModalOpen] = useState(false);
  const tafsirAvailable = isTafsirEnabled();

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
  const initialResolvedRef = useRef(false);
  const bookmarksMigratedRef = useRef(false);
  const resolvingTargetRef = useRef<{
    chapterNumber: number;
    verseNumber: number;
    verseKey: string;
    pageNumber: number;
    requestId?: number;
    shouldFocus: boolean;
  } | null>(null);
  const loadSeqRef = useRef(0);
  const lastAutoTurnFromRef = useRef<number | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const userFontScale = Math.max(0.75, Math.min(1.55, mushafFontSize / 28));
  const scalePercent = Math.round(userFontScale * 100);
  const currentPageNum = activePageNum ?? 1;

  useEffect(() => {
    let cancelled = false;
    void loadMushafIndex()
      .then((idx) => {
        if (cancelled) return;
        setMushafIndex(idx);
        setIndexError(null);
      })
      .catch(() => {
        if (!cancelled) setIndexError('تعذر تحميل فهرس صفحات المصحف المحلي.');
      });
    void loadChaptersMeta()
      .then((list) => {
        if (!cancelled) setChaptersMeta(list);
      })
      .catch(() => {
        if (!cancelled) setChaptersMeta([]);
      });
    void listOfflineMushafPages().then((pages) => {
      if (!cancelled) setOfflinePages(pages);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!mushafIndex || bookmarksMigratedRef.current) return;
    bookmarksMigratedRef.current = true;
    if (mushafBookmarks.length > 0) {
      const { migrated, changed } = migrateBookmarksWithIndex(mushafBookmarks, mushafIndex);
      if (changed) replaceMushafBookmarks(migrated);
    }
  }, [mushafBookmarks, mushafIndex, replaceMushafBookmarks]);

  const goToPage = useCallback((pageNum: number, scrollTop = false) => {
    const clamped = Math.min(TOTAL_MUSHAF_PAGES, Math.max(1, Math.round(pageNum)));
    setTargetError(null);
    resolvingTargetRef.current = null;
    setActivePageNum(clamped);
    setPageInput(String(clamped));
    if (scrollTop) {
      window.setTimeout(() => {
        pageFrameRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  }, []);

  // Precedence: explicit pending target > saved position > 1:1
  useEffect(() => {
    if (!mushafIndex) return;

    if (pendingMushafTarget) {
      initialResolvedRef.current = true;
      const res = resolveVerseToPage(
        pendingMushafTarget.chapterNumber,
        pendingMushafTarget.verseNumber,
        mushafIndex,
      );
      if (!res.ok) {
        setTargetError(
          `الآية المطلوبة (${toArabicDigits(pendingMushafTarget.chapterNumber)}:${toArabicDigits(pendingMushafTarget.verseNumber)}) غير موجودة في مصحف المدينة. لم يتم تغيير موضع القراءة الحالي.`,
        );
        setPendingMushafTarget(null);
        if (activePageNum === null) {
          const fallbackRes = resolveVerseToPage(
            mushafPosition.chapterNumber,
            mushafPosition.verseNumber,
            mushafIndex,
          );
          const safePage = fallbackRes.ok ? fallbackRes.pageNumber : 1;
          setActivePageNum(safePage);
          setPageInput(String(safePage));
        }
        return;
      }
      setTargetError(null);
      resolvingTargetRef.current = {
        chapterNumber: res.chapterNumber,
        verseNumber: res.verseNumber,
        verseKey: res.verseKey,
        pageNumber: res.pageNumber,
        ...(pendingMushafTarget.requestId !== undefined
          ? { requestId: pendingMushafTarget.requestId }
          : {}),
        shouldFocus: true,
      };
      setSelectedAyahKey(res.verseKey);
      setActivePageNum(res.pageNumber);
      setPageInput(String(res.pageNumber));
      return;
    }

    if (!initialResolvedRef.current) {
      initialResolvedRef.current = true;
      const savedRes = resolveVerseToPage(
        mushafPosition.chapterNumber,
        mushafPosition.verseNumber,
        mushafIndex,
      );
      const targetPage = savedRes.ok ? savedRes.pageNumber : 1;
      const targetKey = savedRes.ok ? savedRes.verseKey : '1:1';
      resolvingTargetRef.current = {
        chapterNumber: savedRes.ok ? savedRes.chapterNumber : 1,
        verseNumber: savedRes.ok ? savedRes.verseNumber : 1,
        verseKey: targetKey,
        pageNumber: targetPage,
        shouldFocus: false,
      };
      setSelectedAyahKey(targetKey);
      setActivePageNum(targetPage);
      setPageInput(String(targetPage));
    }
  }, [
    activePageNum,
    mushafIndex,
    mushafPosition.chapterNumber,
    mushafPosition.verseNumber,
    pendingMushafTarget,
    setPendingMushafTarget,
  ]);

  useEffect(() => {
    if (indexError && activePageNum === null) {
      const safePage =
        !pendingMushafTarget &&
        mushafPosition.pageNumber &&
        mushafPosition.pageNumber >= 1 &&
        mushafPosition.pageNumber <= TOTAL_MUSHAF_PAGES
          ? mushafPosition.pageNumber
          : 1;
      setActivePageNum(safePage);
      setPageInput(String(safePage));
    }
  }, [activePageNum, indexError, mushafPosition.pageNumber, pendingMushafTarget]);

  useEffect(() => {
    if (activePageNum === null) {
      setLoading(true);
      return;
    }
    const seq = ++loadSeqRef.current;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setChapterAudio(null);
    setSyncUnavailable(false);
    audioEngine.clearSegmentWatcher();

    void fetchMushafPage(activePageNum)
      .then((data) => {
        if (cancelled || seq !== loadSeqRef.current) return;
        setPageData(data);
        recordMushafPageRead(activePageNum);
        if (data.verifiedOffline !== false) {
          setOfflinePages((prev) =>
            prev.includes(activePageNum) ? prev : [...prev, activePageNum].sort((a, b) => a - b),
          );
        }

        const pending = resolvingTargetRef.current;
        if (pending && pending.pageNumber === activePageNum) {
          const matchedVerse = data.verses.find((v) => v.verse_key === pending.verseKey);
          resolvingTargetRef.current = null;
          setPendingMushafTarget(null);
          if (!matchedVerse) {
            setTargetError(
              `تعذر العثور على الآية (${toArabicDigits(pending.verseKey)}) في بيانات الصفحة المحمّلة.`,
            );
            return;
          }
          const chId =
            matchedVerse.chapter_id ?? (Number(String(matchedVerse.verse_key).split(':')[0]) || 1);
          setSelectedAyahKey(matchedVerse.verse_key);
          setMushafPosition(chId, matchedVerse.verse_number, activePageNum);
          setRangeStart(matchedVerse.verse_number);
          const sameCh = data.verses.filter(
            (v) => (v.chapter_id ?? Number(v.verse_key.split(':')[0])) === chId,
          );
          setRangeEnd(sameCh[sameCh.length - 1]?.verse_number ?? matchedVerse.verse_number);
          if (pending.shouldFocus) {
            window.setTimeout(() => {
              if (seq !== loadSeqRef.current) return;
              const el = document.querySelector<HTMLElement>(
                `[data-verse-key="${matchedVerse.verse_key}"]`,
              );
              if (el) {
                el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                el.focus({ preventScroll: true });
              }
            }, 80);
          }
          return;
        }
        if (pending && pending.pageNumber !== activePageNum) return;

        const firstVerse = data.verses[0];
        if (firstVerse) {
          const targetVerse =
            data.verses.find((v) => v.verse_key === selectedAyahKey) ?? firstVerse;
          const chId =
            targetVerse.chapter_id ?? (Number(String(targetVerse.verse_key).split(':')[0]) || 1);
          setSelectedAyahKey(targetVerse.verse_key);
          setMushafPosition(chId, targetVerse.verse_number, activePageNum);
          setRangeStart(targetVerse.verse_number);
          const sameCh = data.verses.filter(
            (v) => (v.chapter_id ?? Number(v.verse_key.split(':')[0])) === chId,
          );
          setRangeEnd(sameCh[sameCh.length - 1]?.verse_number ?? targetVerse.verse_number);
        }
      })
      .catch(() => {
        if (cancelled || seq !== loadSeqRef.current) return;
        setError('تعذر تحميل صفحة المصحف حاليًا. تأكد من اتصالك بالإنترنت أو اختر صفحة محفوظة.');
        setPageData(null);
      })
      .finally(() => {
        if (!cancelled && seq === loadSeqRef.current) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePageNum, reloadTick]);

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
      if (info && info.timingsStatus === 'verified' && info.timings.length > 0) {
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
      if (pauseTimeoutRef.current !== null) window.clearTimeout(pauseTimeoutRef.current);
    };
  }, []);

  // Skip speculative background prefetch when Data Saver is enabled
  useEffect(() => {
    if (dataSaverEnabled || !pageData || currentPageNum >= TOTAL_MUSHAF_PAGES) return;
    const timer = window.setTimeout(() => {
      void fetchMushafPage(currentPageNum + 1).catch(() => undefined);
    }, 600);
    return () => window.clearTimeout(timer);
  }, [currentPageNum, dataSaverEnabled, pageData]);

  useEffect(() => {
    lastAutoTurnFromRef.current = null;
  }, [currentPageNum]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (fullscreen && e.key === 'Escape') {
        setFullscreen(false);
        return;
      }
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }
      if (e.key === 'ArrowLeft' && currentPageNum < TOTAL_MUSHAF_PAGES) {
        goToPage(currentPageNum + 1, true);
      } else if (e.key === 'ArrowRight' && currentPageNum > 1) {
        goToPage(currentPageNum - 1, true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentPageNum, fullscreen, goToPage]);

  const activePlayingAyahKey = useMemo(() => {
    if (
      !chapterAudio ||
      chapterAudio.timingsStatus !== 'verified' ||
      chapterAudio.timings.length === 0 ||
      playback.mode !== 'recitation' ||
      playback.activeUrl !== chapterAudio.audioUrl
    ) {
      return null;
    }
    const ms = playback.currentTime * 1000;
    return chapterAudio.timings.find((t) => ms >= t.fromMs && ms < t.toMs)?.verseKey ?? null;
  }, [chapterAudio, playback.activeUrl, playback.currentTime, playback.mode]);

  useEffect(() => {
    if (
      !autoTurnPage ||
      !activePlayingAyahKey ||
      !pageData ||
      currentPageNum >= TOTAL_MUSHAF_PAGES ||
      lastAutoTurnFromRef.current === currentPageNum
    ) {
      return;
    }
    if (pageData.verses.some((v) => v.verse_key === activePlayingAyahKey)) return;

    const targetPageFromIndex = getPageForVerseKey(activePlayingAyahKey, mushafIndex);
    if (targetPageFromIndex && targetPageFromIndex !== currentPageNum) {
      lastAutoTurnFromRef.current = currentPageNum;
      goToPage(targetPageFromIndex, true);
    }
  }, [activePlayingAyahKey, autoTurnPage, currentPageNum, goToPage, mushafIndex, pageData]);

  const toggleAutoTurn = useCallback(() => {
    setAutoTurnPage((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('qr_mushaf_autoturn', next ? '1' : '0');
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const handlePlayVerse = useCallback(
    (verseNumber: number) => {
      const verseKey = `${activeChapterNum}:${verseNumber}`;
      setSelectedAyahKey(verseKey);
      setMushafPosition(activeChapterNum, verseNumber, currentPageNum);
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
        const startT = chapterAudio.timings.find(
          (t) => t.verseKey === `${activeChapterNum}:${Math.min(rangeStart, rangeEnd)}`,
        );
        const endT = chapterAudio.timings.find(
          (t) => t.verseKey === `${activeChapterNum}:${Math.max(rangeStart, rangeEnd)}`,
        );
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
      chapterAudio,
      currentPageNum,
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
    const names = [...new Set(pageSections.map((s) => s.chapterId))]
      .map((id) => chaptersMeta.find((c) => c.id === id)?.name_arabic)
      .filter((x): x is string => Boolean(x));
    return names.length > 0 ? names.join(' · ') : (activeMeta?.name_arabic ?? '');
  }, [activeMeta?.name_arabic, chaptersMeta, pageSections]);

  const handlePageInputSubmit = () => {
    const parsed = Number(pageInput);
    if (Number.isFinite(parsed) && parsed >= 1 && parsed <= TOTAL_MUSHAF_PAGES) {
      goToPage(parsed);
    } else {
      setPageInput(String(currentPageNum));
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
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="space-y-0.5">
          <h1 className="font-display font-bold text-xl sm:text-2xl text-[var(--color-primary)] flex items-center gap-2">
            <BookOpen className="w-5 h-5" />
            <span>المصحف الشريف</span>
          </h1>
          <p className="text-[11px] text-[var(--color-text-muted)]">
            خط مصحف المدينة العثماني — مجمع الملك فهد ({toArabicDigits(TOTAL_MUSHAF_PAGES)} صفحة)
            {activePageNum !== null &&
            offlinePages.includes(activePageNum) &&
            pageData?.verifiedOffline !== false
              ? ' · الصفحة محفوظة بدون إنترنت'
              : ''}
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
              setSelectedAyahKey(`${targetCh}:1`);
              goToPage(meta?.pages[0] ?? 1);
            }}
            className="min-w-[165px]"
          />

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={currentPageNum <= 1}
              onClick={() => goToPage(currentPageNum - 1)}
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
              disabled={currentPageNum >= TOTAL_MUSHAF_PAGES}
              onClick={() => goToPage(currentPageNum + 1)}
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

      {showBookmarks && (
        <MushafBookmarksDrawer
          bookmarks={mushafBookmarks}
          onSelectBookmark={(b) => {
            const resolved = resolveVerseToPage(b.chapterNumber, b.verseNumber, mushafIndex);
            if (!resolved.ok) {
              showToast('تعذر فتح الإشارة المرجعية: الآية غير موجودة في الفهرس.');
              return;
            }
            setTargetError(null);
            resolvingTargetRef.current = {
              chapterNumber: resolved.chapterNumber,
              verseNumber: resolved.verseNumber,
              verseKey: resolved.verseKey,
              pageNumber: resolved.pageNumber,
              shouldFocus: true,
            };
            setSelectedAyahKey(resolved.verseKey);
            setActivePageNum(resolved.pageNumber);
            setPageInput(String(resolved.pageNumber));
            setShowBookmarks(false);
          }}
        />
      )}

      <MushafSyncToolbar
        reciterId={reciterId}
        onReciterChange={(nextReciterId) => {
          if (nextReciterId === reciterId) return;
          audioEngine.clearSegmentWatcher();
          if (pauseTimeoutRef.current !== null) {
            window.clearTimeout(pauseTimeoutRef.current);
            pauseTimeoutRef.current = null;
          }
          if (playback.mode === 'recitation' && playback.activeUrl === chapterAudio?.audioUrl) {
            audioEngine.pause();
          }
          repeatDoneRef.current = 0;
          setReciterId(nextReciterId);
        }}
        playback={playback}
        chapterAudio={chapterAudio}
        selectedVerseNumber={selectedVerseObj?.verse_number ?? 1}
        onPlayOrPause={() => {
          if (playback.state === 'playing' && playback.activeUrl === chapterAudio?.audioUrl) {
            audioEngine.pause();
          } else {
            handlePlayVerse(selectedVerseObj?.verse_number ?? 1);
          }
        }}
        memorizeMode={memorizeMode}
        onToggleMemorize={() => setMemorizeMode((v) => !v)}
        autoTurnPage={autoTurnPage}
        onToggleAutoTurn={toggleAutoTurn}
        syncUnavailable={syncUnavailable}
        activeMeta={activeMeta}
        rangeStart={rangeStart}
        rangeEnd={rangeEnd}
        repeatCount={repeatCount}
        pauseSec={pauseSec}
        hideText={hideText}
        onRangeStartChange={setRangeStart}
        onRangeEndChange={setRangeEnd}
        onRepeatCountChange={setRepeatCount}
        onPauseSecChange={setPauseSec}
        onToggleHideText={() => setHideText((v) => !v)}
      />

      {targetError && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-[var(--color-error-dim)] border border-[var(--color-error)]/40 text-xs font-semibold text-[var(--color-error)]"
        >
          {targetError}
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-sm text-[var(--color-text-muted)]" role="status">
          جاري تحميل صفحة {toArabicDigits(currentPageNum)} بالرسم العثماني...
        </div>
      ) : error || !pageData ? (
        <div className="py-10 text-center space-y-3" role="alert">
          <p className="text-sm text-[var(--color-error)]">{error ?? 'تعذر عرض الصفحة'}</p>
          <button
            type="button"
            onClick={() => setReloadTick((n) => n + 1)}
            className="touch-target px-4 py-2 rounded-full bg-[var(--color-primary-dim)] border border-[var(--color-border)] text-xs font-bold text-[var(--color-primary)]"
          >
            إعادة المحاولة
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {selectedVerseObj && (
            <div className="max-w-[780px] 2xl:max-w-[840px] mx-auto flex items-center justify-between gap-2 flex-wrap px-3 py-2 rounded-xl bg-[var(--color-primary-dim)]/50 border border-[var(--color-separator)] text-xs">
              <span className="font-bold text-[var(--color-primary)]">
                {activeMeta ? `سورة ${activeMeta.name_arabic} · ` : ''}الآية{' '}
                {toArabicDigits(selectedVerseObj.verse_number)} · الجزء{' '}
                {toArabicDigits(selectedVerseObj.juz_number)} · صفحة{' '}
                {toArabicDigits(currentPageNum)}
              </span>
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() =>
                    toggleMushafBookmark({
                      verseKey: selectedVerseObj.verse_key,
                      chapterNumber: activeChapterNum,
                      verseNumber: selectedVerseObj.verse_number,
                      pageNumber: currentPageNum,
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
                {tafsirAvailable && (
                  <button
                    type="button"
                    aria-pressed={showTafsir}
                    onClick={() => setShowTafsir((v) => !v)}
                    className={`px-2.5 py-1.5 rounded-lg border font-bold inline-flex items-center gap-1 ${
                      showTafsir
                        ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-primary-contrast)]'
                        : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-primary)]'
                    }`}
                  >
                    <BookOpenCheck className="w-3.5 h-3.5" />
                    <span>التفسير</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setCardModalOpen(true)}
                  className="px-2.5 py-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-primary)] font-bold inline-flex items-center gap-1"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>بطاقة صورة</span>
                </button>
              </div>
            </div>
          )}

          {showTafsir && tafsirAvailable && selectedVerseObj && (
            <MushafTafsirPanel
              verseKey={selectedVerseObj.verse_key}
              surahName={activeMeta?.name_arabic ?? String(activeChapterNum)}
              verseNumber={selectedVerseObj.verse_number}
              verseTextUthmani={selectedVerseObj.text_uthmani}
              onClose={() => setShowTafsir(false)}
            />
          )}

          <MushafPageFrame
            pageFrameRef={pageFrameRef}
            currentPageNum={currentPageNum}
            currentJuz={currentJuz}
            headerSurahNames={headerSurahNames}
            pageSections={pageSections}
            chaptersMeta={chaptersMeta}
            selectedAyahKey={selectedAyahKey}
            activePlayingAyahKey={activePlayingAyahKey}
            hideText={hideText}
            userFontScale={userFontScale}
            onSelectVerse={(chId, v) => {
              setSelectedAyahKey(v.verse_key);
              setMushafPosition(chId, v.verse_number, currentPageNum);
            }}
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
              if (dx > 0 && currentPageNum < TOTAL_MUSHAF_PAGES) {
                goToPage(currentPageNum + 1, true);
              } else if (dx < 0 && currentPageNum > 1) {
                goToPage(currentPageNum - 1, true);
              }
            }}
          />

          <nav
            aria-label="التنقل بين صفحات المصحف"
            className="max-w-[780px] 2xl:max-w-[840px] mx-auto flex items-center justify-between gap-2 pt-1"
          >
            <button
              type="button"
              disabled={currentPageNum <= 1}
              onClick={() => goToPage(currentPageNum - 1, true)}
              className="touch-target px-4 py-2 rounded-full bg-[var(--color-bg-secondary)] border border-[var(--color-separator)] text-xs font-bold text-[var(--color-text-primary)] inline-flex items-center gap-1.5 disabled:opacity-40 hover:border-[var(--color-primary)]"
            >
              <ChevronRight className="w-4 h-4" />
              <span>الصفحة السابقة</span>
            </button>
            <span className="text-xs font-bold text-[var(--color-text-muted)] tabular-nums">
              صفحة {toArabicDigits(currentPageNum)} من {toArabicDigits(TOTAL_MUSHAF_PAGES)}
            </span>
            <button
              type="button"
              disabled={currentPageNum >= TOTAL_MUSHAF_PAGES}
              onClick={() => goToPage(currentPageNum + 1, true)}
              className="touch-target px-4 py-2 rounded-full bg-[var(--color-primary)] text-[var(--color-primary-contrast)] text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-40"
            >
              <span>الصفحة التالية</span>
              <ChevronLeft className="w-4 h-4" />
            </button>
          </nav>
        </div>
      )}

      {selectedVerseObj && (
        <MushafCardModal
          open={cardModalOpen}
          verseText={selectedVerseObj.text_uthmani}
          surahName={activeMeta?.name_arabic ?? String(activeChapterNum)}
          chapterNumber={activeChapterNum}
          verseNumber={selectedVerseObj.verse_number}
          onClose={() => setCardModalOpen(false)}
          onToast={showToast}
        />
      )}
    </section>
  );
}
