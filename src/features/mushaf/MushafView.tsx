import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import '@fontsource/amiri-quran/arabic-400.css';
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
  fetchMushafChapter,
  fetchVerifiedChapterAudio,
  listOfflineMushafChapters,
  loadChaptersMeta,
} from '@/services/mushafService';
import { useAppStore } from '@/stores/useAppStore';
import type { MushafChapterData, MushafChapterMeta, VerifiedChapterAudio } from '@/types/domain';
import { toArabicDigits } from '@/utils/arabic';
import { buildAyahShareUrl, shareContent } from '@/utils/shareHelper';

const BISMILLAH_UTHMANI = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ';
const REPEAT_OPTIONS = [1, 3, 5, 7, 10] as const;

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
  const [chapterData, setChapterData] = useState<MushafChapterData | null>(null);
  const [offlineChapters, setOfflineChapters] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedAyah, setSelectedAyah] = useState<number>(mushafPosition.verseNumber);
  const [fullscreen, setFullscreen] = useState(false);
  const [showBookmarks, setShowBookmarks] = useState(false);

  // Memorization & verified audio sync state
  const [reciterId, setReciterId] = useState<number>(SYNCED_RECITERS[0]!.id);
  const [chapterAudio, setChapterAudio] = useState<VerifiedChapterAudio | null>(null);
  const [syncUnavailable, setSyncUnavailable] = useState(false);
  const [memorizeMode, setMemorizeMode] = useState(false);
  const [hideText, setHideText] = useState(false);
  const [rangeStart, setRangeStart] = useState(1);
  const [rangeEnd, setRangeEnd] = useState(1);
  const [repeatCount, setRepeatCount] = useState<number>(3);
  const [pauseSec, setPauseSec] = useState<number>(0);
  const repeatDoneRef = useRef(0);
  const pauseTimeoutRef = useRef<number | null>(null);

  const activeChapterNum = mushafPosition.chapterNumber;
  const activeMeta = chaptersMeta.find((c) => c.id === activeChapterNum) ?? null;

  useEffect(() => {
    void loadChaptersMeta()
      .then(setChaptersMeta)
      .catch(() => setChaptersMeta([]));
    void listOfflineMushafChapters().then(setOfflineChapters);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setChapterAudio(null);
    setSyncUnavailable(false);
    audioEngine.clearSegmentWatcher();

    void fetchMushafChapter(activeChapterNum)
      .then((data) => {
        if (cancelled) return;
        setChapterData(data);
        setOfflineChapters((prev) =>
          prev.includes(activeChapterNum)
            ? prev
            : [...prev, activeChapterNum].sort((a, b) => a - b),
        );
        const maxV = data.verses.length;
        setSelectedAyah((v) => Math.min(Math.max(1, v), maxV));
        setRangeStart(1);
        setRangeEnd(Math.min(3, maxV));
      })
      .catch(() => {
        if (cancelled) return;
        setError('تعذر تحميل نص السورة حاليًا. تأكد من اتصالك بالإنترنت أو اختر سورة محفوظة.');
        setChapterData(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeChapterNum]);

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

  const handlePlayVerse = useCallback(
    (verseNumber: number) => {
      setSelectedAyah(verseNumber);
      setMushafPosition(activeChapterNum, verseNumber);
      if (!chapterAudio) {
        showToast('التلاوة المتزامنة غير متاحة حاليًا لهذه السورة');
        return;
      }
      const verseKey = `${activeChapterNum}:${verseNumber}`;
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

  const selectedVerseObj =
    chapterData?.verses.find((v) => v.verse_number === selectedAyah) ?? chapterData?.verses[0];

  const isBookmarked = Boolean(
    selectedVerseObj && mushafBookmarks.some((b) => b.verseKey === selectedVerseObj.verse_key),
  );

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
            النص العثماني الموثق — مجمع الملك فهد
            {offlineChapters.includes(activeChapterNum) ? ' · متاح بدون إنترنت' : ''}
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

      {/* Navigation Bar: Surah, Prev/Next, Font Size */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={activeChapterNum <= 1}
            onClick={() => setMushafPosition(activeChapterNum - 1, 1)}
            aria-label="السورة السابقة"
            className="touch-target rounded-full border border-[var(--color-separator)] flex items-center justify-center text-[var(--color-text-secondary)] disabled:opacity-40"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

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
            onChange={(val) => setMushafPosition(Number(val), 1)}
            className="min-w-[165px]"
          />

          <button
            type="button"
            disabled={activeChapterNum >= 114}
            onClick={() => setMushafPosition(activeChapterNum + 1, 1)}
            aria-label="السورة التالية"
            className="touch-target rounded-full border border-[var(--color-separator)] flex items-center justify-center text-[var(--color-text-secondary)] disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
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
          <span className="text-xs font-bold text-[var(--color-text-muted)] w-8 text-center tabular-nums">
            {toArabicDigits(mushafFontSize)}
          </span>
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
                    setMushafPosition(b.chapterNumber, b.verseNumber);
                    setSelectedAyah(b.verseNumber);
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
                  handlePlayVerse(selectedAyah);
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
                  <span>تشغيل من آية {toArabicDigits(selectedAyah)}</span>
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
                max={chapterData?.verses.length ?? 286}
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
                max={chapterData?.verses.length ?? 286}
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

      {/* Chapter Content */}
      {loading ? (
        <div className="py-12 text-center text-sm text-[var(--color-text-muted)]" role="status">
          جاري تحميل النص العثماني للسورة...
        </div>
      ) : error || !chapterData ? (
        <div className="py-10 text-center text-sm text-[var(--color-error)]" role="alert">
          {error ?? 'تعذر عرض السورة'}
        </div>
      ) : (
        <div className="rounded-2xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] p-4 sm:p-6 space-y-5">
          {activeMeta && (
            <div className="text-center border-b border-[var(--color-separator)] pb-3 space-y-1">
              <h2 className="font-display font-bold text-2xl text-[var(--color-primary)]">
                سورة {activeMeta.name_arabic}
              </h2>
              <p className="text-xs text-[var(--color-text-muted)]">
                {activeMeta.revelation_place === 'makkah' ? 'مكية' : 'مدنية'} ·{' '}
                {toArabicDigits(activeMeta.verses_count)} آية · الصفحات{' '}
                {toArabicDigits(activeMeta.pages[0])}–{toArabicDigits(activeMeta.pages[1])}
              </p>
              {activeMeta.bismillah_pre && (
                <p
                  className="pt-2 text-2xl text-[var(--color-text-primary)] leading-loose"
                  style={{ fontFamily: 'var(--font-quran)' }}
                >
                  {BISMILLAH_UTHMANI}
                </p>
              )}
            </div>
          )}

          {/* Selected Ayah Action Bar */}
          {selectedVerseObj && (
            <div className="flex items-center justify-between gap-2 flex-wrap px-3 py-2 rounded-xl bg-[var(--color-primary-dim)]/50 border border-[var(--color-separator)] text-xs">
              <span className="font-bold text-[var(--color-primary)]">
                الآية {toArabicDigits(selectedVerseObj.verse_number)} · الجزء{' '}
                {toArabicDigits(selectedVerseObj.juz_number)} · صفحة{' '}
                {toArabicDigits(selectedVerseObj.page_number)}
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

          {/* Uthmani Verses Flow */}
          <div
            className={`leading-[2.35] text-justify text-[var(--color-text-primary)] ${
              hideText ? 'blur-md select-none' : ''
            }`}
            style={{ fontFamily: 'var(--font-quran)', fontSize: `${mushafFontSize}px` }}
            lang="ar"
          >
            {chapterData.verses.map((v) => {
              const isSelected = v.verse_number === selectedAyah;
              const isSynced = v.verse_key === activePlayingAyahKey;
              return (
                <button
                  key={v.verse_key}
                  type="button"
                  onClick={() => {
                    setSelectedAyah(v.verse_number);
                    setMushafPosition(activeChapterNum, v.verse_number);
                  }}
                  className={`inline text-start rounded-lg px-1 transition-colors ${
                    isSynced
                      ? 'bg-[var(--color-primary)]/25 text-[var(--color-text-primary)]'
                      : isSelected
                        ? 'bg-[var(--color-primary-dim)]'
                        : 'hover:bg-[var(--color-primary-dim)]/50'
                  }`}
                >
                  {v.text_uthmani}{' '}
                  <span className="text-[var(--color-primary)] text-[0.7em] font-bold px-0.5">
                    ﴿{toArabicDigits(v.verse_number)}﴾
                  </span>{' '}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
