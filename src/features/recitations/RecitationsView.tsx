import { useCallback, useEffect, useMemo, useState } from 'react';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  BookOpen,
  Check,
  Download,
  HardDrive,
  Play,
  Repeat,
  Search,
  Trash2,
} from 'lucide-react';
import { GoldSelect } from '@/components/ui/GoldSelect';
import {
  buildSurahAudioUrl,
  downloadSurahOffline,
  fetchReciters,
  fetchRiwayat,
  getMoshafSurahIds,
  reconcileOfflineDownloads,
  removeSurahOffline,
} from '@/services/recitationService';
import { findReciterBySlugOrId, getReciterSlugMapping } from '@/utils/reciterSlugs';
import { getSurahName } from '@/data/surahs';
import { useAppStore } from '@/stores/useAppStore';
import type { DownloadRecord } from '@/types/domain';
import { formatArabicNumber, normalizeArabic, toArabicDigits } from '@/utils/arabic';

const recitationsQueryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      refetchOnWindowFocus: false,
    },
  },
});

export function RecitationsView() {
  return (
    <QueryClientProvider client={recitationsQueryClient}>
      <RecitationsViewContent />
    </QueryClientProvider>
  );
}

function RecitationsViewContent() {
  const selectedRiwayahId = useAppStore((s) => s.selectedRiwayahId);
  const setSelectedRiwayahId = useAppStore((s) => s.setSelectedRiwayahId);
  const selectedReciter = useAppStore((s) => s.selectedReciter);
  const selectedMoshaf = useAppStore((s) => s.selectedMoshaf);
  const selectReciter = useAppStore((s) => s.selectReciter);
  const clearSelectedReciter = useAppStore((s) => s.clearSelectedReciter);
  const setSelectedMoshaf = useAppStore((s) => s.setSelectedMoshaf);
  const currentSurahNum = useAppStore((s) => s.currentSurahNum);
  const savedReciterId = useAppStore((s) => s.savedReciterId);
  const pendingReciterSlug = useAppStore((s) => s.pendingReciterSlug);
  const setPendingReciterSlug = useAppStore((s) => s.setPendingReciterSlug);
  const savedReciteTime = useAppStore((s) => s.savedReciteTime);
  const setOfflineDownloads = useAppStore((s) => s.setOfflineDownloads);
  const playSurah = useAppStore((s) => s.playSurah);
  const playOfflineDownload = useAppStore((s) => s.playOfflineDownload);
  const repeatMode = useAppStore((s) => s.repeatMode);
  const cycleRepeatMode = useAppStore((s) => s.cycleRepeatMode);
  const playback = useAppStore((s) => s.playback);

  const [viewMode, setViewMode] = useState<'browse' | 'offline'>('browse');
  const [reciterSearch, setReciterSearch] = useState('');
  const [reciterLimit, setReciterLimit] = useState(60);
  const [surahSearch, setSurahSearch] = useState('');
  const [downloads, setDownloads] = useState<DownloadRecord[]>([]);
  const [downloadingSurah, setDownloadingSurah] = useState<number | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [reciterLookupNotice, setReciterLookupNotice] = useState<string | null>(null);

  const riwayatQuery = useQuery({
    queryKey: ['riwayat'],
    queryFn: fetchRiwayat,
    staleTime: 1000 * 60 * 60,
  });

  const activeRiwayahId = selectedRiwayahId ?? riwayatQuery.data?.[0]?.id ?? 1;

  const recitersQuery = useQuery({
    queryKey: ['reciters', activeRiwayahId],
    queryFn: () => fetchReciters(activeRiwayahId),
    enabled: Boolean(activeRiwayahId),
    staleTime: 1000 * 60 * 30,
  });

  const refreshDownloads = useCallback(async () => {
    const records = await reconcileOfflineDownloads();
    setDownloads(records);
    setOfflineDownloads(records);
  }, [setOfflineDownloads]);

  useEffect(() => {
    void refreshDownloads();
  }, [refreshDownloads]);

  // Resolve /reciters/<slug>/ across the FULL reciters list (never truncated to first 60)
  useEffect(() => {
    if (!pendingReciterSlug || !recitersQuery.data) return;
    const found = findReciterBySlugOrId(recitersQuery.data, { slug: pendingReciterSlug });
    if (found) {
      selectReciter(found);
      setReciterLookupNotice(null);
      setPendingReciterSlug(null);
    } else {
      const mapping = getReciterSlugMapping(pendingReciterSlug);
      setReciterLookupNotice(
        `لم يُعثر على القارئ «${mapping?.nameAr ?? pendingReciterSlug}» في الرواية الحالية. يمكنك اختيار رواية أخرى أو البحث أدناه.`,
      );
      setPendingReciterSlug(null);
    }
  }, [pendingReciterSlug, recitersQuery.data, selectReciter, setPendingReciterSlug]);

  const offlineUrls = useMemo(() => new Set(downloads.map((d) => d.url)), [downloads]);

  const filteredRecitersAll = useMemo(() => {
    const list = recitersQuery.data ?? [];
    const normQ = normalizeArabic(reciterSearch);
    if (!normQ) return list;
    return list.filter((r) => normalizeArabic(r.name).includes(normQ));
  }, [recitersQuery.data, reciterSearch]);

  const filteredReciters = useMemo(
    () => filteredRecitersAll.slice(0, reciterLimit),
    [filteredRecitersAll, reciterLimit],
  );

  const availableSurahs = useMemo(() => {
    const ids = getMoshafSurahIds(selectedMoshaf);
    const normQ = normalizeArabic(surahSearch);
    return ids.filter((num) => {
      if (!normQ) return true;
      return normalizeArabic(getSurahName(num)).includes(normQ) || String(num) === normQ;
    });
  }, [selectedMoshaf, surahSearch]);

  const handleDownloadToggle = async (surahNum: number) => {
    if (!selectedReciter || !selectedMoshaf) return;
    const url = buildSurahAudioUrl(selectedMoshaf, surahNum);
    if (!url) return;
    setDownloadError(null);

    if (offlineUrls.has(url)) {
      await removeSurahOffline(url);
      await refreshDownloads();
      return;
    }

    setDownloadingSurah(surahNum);
    try {
      await downloadSurahOffline({
        url,
        reciterId: selectedReciter.id,
        reciterName: selectedReciter.name,
        surahNumber: surahNum,
      });
      await refreshDownloads();
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : 'تعذّر حفظ التلاوة في ذاكرة الجهاز.');
    } finally {
      setDownloadingSurah(null);
    }
  };

  const handleDeleteOfflineRecord = async (url: string) => {
    await removeSurahOffline(url);
    await refreshDownloads();
  };

  return (
    <section className="surface-card p-4 sm:p-6 space-y-4" aria-label="التلاوات القرآنية">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h1 className="font-display font-bold text-xl text-[var(--color-primary)] flex items-center gap-2">
          <BookOpen className="w-5 h-5" />
          <span>التلاوات الكاملة</span>
        </h1>

        <div className="flex items-center gap-2 flex-wrap">
          <div
            className="inline-flex rounded-full p-1 bg-[var(--color-bg-secondary)] border border-[var(--color-separator)]"
            role="tablist"
            aria-label="وضع عرض التلاوات"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'browse'}
              onClick={() => setViewMode('browse')}
              className={`px-3 py-1 rounded-full text-xs font-bold transition-colors ${
                viewMode === 'browse'
                  ? 'bg-[var(--color-primary)] text-[var(--color-primary-contrast)]'
                  : 'text-[var(--color-text-secondary)]'
              }`}
            >
              تصفح القرّاء
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'offline'}
              onClick={() => {
                setViewMode('offline');
                void refreshDownloads();
              }}
              className={`px-3 py-1 rounded-full text-xs font-bold transition-colors inline-flex items-center gap-1 ${
                viewMode === 'offline'
                  ? 'bg-[var(--color-primary)] text-[var(--color-primary-contrast)]'
                  : 'text-[var(--color-text-secondary)]'
              }`}
            >
              <HardDrive className="w-3.5 h-3.5" />
              <span>المحفوظة ({toArabicDigits(downloads.length)})</span>
            </button>
          </div>

          <button
            type="button"
            onClick={cycleRepeatMode}
            className="touch-target px-3 py-1.5 rounded-full bg-[var(--color-bg-secondary)] border border-[var(--color-separator)] text-xs font-bold text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] inline-flex items-center gap-1.5"
            aria-label={`${
              repeatMode === 'one'
                ? 'تكرار السورة'
                : repeatMode === 'all'
                  ? 'تشغيل متواصل'
                  : 'بدون تكرار'
            } — تغيير وضع التكرار`}
          >
            <Repeat className="w-3.5 h-3.5" />
            <span>
              {repeatMode === 'one'
                ? 'تكرار السورة'
                : repeatMode === 'all'
                  ? 'تشغيل متواصل'
                  : 'بدون تكرار'}
            </span>
          </button>
        </div>
      </div>

      {reciterLookupNotice && (
        <div
          role="status"
          className="p-3 rounded-xl bg-[var(--color-primary-dim)] border border-[var(--color-border)] text-xs font-semibold text-[var(--color-primary)]"
        >
          {reciterLookupNotice}
        </div>
      )}

      {downloadError && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-[var(--color-error-dim)] border border-[var(--color-error)]/40 text-xs font-semibold text-[var(--color-error)]"
        >
          {downloadError}
        </div>
      )}

      {/* Offline Downloads View (works 100% offline without remote reciter API) */}
      {viewMode === 'offline' && (
        <div className="space-y-3">
          {downloads.length === 0 ? (
            <div className="text-center py-10 space-y-2 text-sm text-[var(--color-text-muted)]">
              <p>لا توجد تلاوات محفوظة بدون إنترنت بعد.</p>
              <p className="text-xs">اختر قارئًا ثم اضغط على أيقونة التنزيل بجانب أي سورة لحفظها.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5" role="list">
              {downloads.map((rec) => {
                const isPlayingThis =
                  playback.mode === 'recitation' && playback.activeUrl === rec.url;
                const sizeMb = rec.sizeBytes ? rec.sizeBytes / (1024 * 1024) : null;
                return (
                  <div
                    key={rec.url}
                    role="listitem"
                    className={`flex items-center justify-between gap-2 p-3 rounded-xl border ${
                      isPlayingThis
                        ? 'bg-[var(--color-primary-dim)] border-[var(--color-primary)]'
                        : 'bg-[var(--color-bg-secondary)]/70 border-[var(--color-separator)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => playOfflineDownload(rec)}
                      className="flex items-center gap-2.5 min-w-0 flex-1 text-start"
                    >
                      <span className="w-8 h-8 rounded-full bg-[var(--color-primary-dim)] text-[var(--color-primary)] text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                        {toArabicDigits(rec.surahNumber)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-bold text-[var(--color-text-primary)] truncate">
                          سورة {rec.surahName}
                        </span>
                        <span className="block text-xs text-[var(--color-text-secondary)] truncate">
                          {rec.reciterName}
                          {sizeMb ? ` · ${formatArabicNumber(sizeMb, 1)} م.ب` : ''}
                        </span>
                      </span>
                      <Play className="w-3.5 h-3.5 text-[var(--color-primary)] shrink-0" />
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleDeleteOfflineRecord(rec.url)}
                      aria-label={`حذف سورة ${rec.surahName} من المحفوظات`}
                      className="touch-target flex items-center justify-center rounded-full text-[var(--color-text-muted)] hover:text-[var(--color-error)] shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Browse Reciters */}
      {viewMode === 'browse' && !selectedReciter && (
        <div className="space-y-3">
          {savedReciterId &&
            recitersQuery.data &&
            (() => {
              const savedReciter = recitersQuery.data.find((r) => r.id === savedReciterId);
              if (!savedReciter) return null;
              return (
                <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--color-primary-dim)] border border-[var(--color-border)]">
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-[var(--color-primary)]">
                      متابعة آخر تلاوة
                    </div>
                    <div className="text-sm font-bold text-[var(--color-text-primary)] truncate">
                      سورة {getSurahName(currentSurahNum)} — {savedReciter.name}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      selectReciter(savedReciter);
                      playSurah(currentSurahNum, savedReciteTime);
                    }}
                    className="touch-target px-4 py-2 rounded-full bg-[var(--color-primary)] text-[var(--color-primary-contrast)] text-xs font-bold shrink-0 inline-flex items-center gap-1.5"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>استئناف</span>
                  </button>
                </div>
              );
            })()}

          <GoldSelect
            id="riwayahSelect"
            label="الرواية"
            value={activeRiwayahId}
            options={(riwayatQuery.data ?? [{ id: 1, name: 'حفص عن عاصم' }]).map((rw) => ({
              value: rw.id,
              label: rw.name,
            }))}
            onChange={(id) => setSelectedRiwayahId(id)}
          />

          <div className="relative">
            <Search className="w-4 h-4 text-[var(--color-text-muted)] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
            <input
              type="search"
              value={reciterSearch}
              onChange={(e) => setReciterSearch(e.target.value)}
              placeholder="ابحث عن قارئ..."
              aria-label="ابحث عن قارئ"
              className="w-full ps-10 pe-4 py-2.5 rounded-xl bg-[var(--color-bg-secondary)] border border-[var(--color-separator)] text-sm text-[var(--color-text-primary)]"
            />
          </div>

          {recitersQuery.isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="h-16 rounded-2xl bg-[var(--color-primary-dim)] animate-pulse"
                />
              ))}
            </div>
          ) : recitersQuery.isError ? (
            <div className="text-center py-8 space-y-2">
              <p className="text-sm text-[var(--color-error)]">
                تعذّر تحميل قائمة القرّاء. تحقق من اتصالك بالإنترنت أو افتح تبويب المحفوظة.
              </p>
              <button
                type="button"
                onClick={() => void recitersQuery.refetch()}
                className="px-4 py-2 rounded-full bg-[var(--color-primary-dim)] border border-[var(--color-border)] text-xs font-bold text-[var(--color-primary)]"
              >
                إعادة المحاولة
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {filteredReciters.map((reciter) => {
                  const initial = reciter.name.trim().charAt(0) || 'ق';
                  return (
                    <button
                      key={reciter.id}
                      type="button"
                      onClick={() => selectReciter(reciter)}
                      className="flex items-center gap-3 p-3 rounded-2xl bg-[var(--color-bg-secondary)]/70 border border-[var(--color-separator)] hover:border-[var(--color-primary)] text-start transition-colors"
                    >
                      <span className="w-10 h-10 rounded-full bg-[var(--color-primary-dim)] border border-[var(--color-border)] flex items-center justify-center font-display font-bold text-lg text-[var(--color-primary)] shrink-0">
                        {initial}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-bold text-[var(--color-text-primary)] truncate">
                          {reciter.name}
                        </span>
                        <span className="block text-xs text-[var(--color-text-muted)]">
                          {toArabicDigits(reciter.moshaf[0]?.surah_total ?? 114)} سورة
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
              {filteredRecitersAll.length > filteredReciters.length && (
                <div className="flex flex-col items-center gap-2 pt-2">
                  <span className="text-xs text-[var(--color-text-muted)]">
                    يتم عرض {toArabicDigits(filteredReciters.length)} من أصل{' '}
                    {toArabicDigits(filteredRecitersAll.length)} قارئًا
                  </span>
                  <button
                    type="button"
                    onClick={() => setReciterLimit((n) => n + 60)}
                    className="touch-target px-5 py-2 rounded-full bg-[var(--color-primary-dim)] border border-[var(--color-border)] text-xs font-bold text-[var(--color-primary)] hover:bg-[var(--color-primary)] hover:text-[var(--color-primary-contrast)] transition-colors"
                  >
                    عرض المزيد من القرّاء
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Surah list for selected reciter */}
      {viewMode === 'browse' && selectedReciter && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--color-separator)]">
            <button
              type="button"
              onClick={clearSelectedReciter}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--color-primary)] hover:underline"
            >
              <ArrowRight className="w-4 h-4" />
              <span>كل القرّاء</span>
            </button>
            <div className="text-sm font-bold text-[var(--color-text-primary)] truncate">
              {selectedReciter.name}
            </div>
          </div>

          {selectedReciter.moshaf.length > 1 && selectedMoshaf && (
            <GoldSelect
              id="moshafSelect"
              label="المصحف / التلاوة"
              value={selectedMoshaf.id}
              options={selectedReciter.moshaf.map((m) => ({
                value: m.id,
                label: m.name,
              }))}
              onChange={(id) => {
                const found = selectedReciter.moshaf.find((m) => m.id === id);
                if (found) setSelectedMoshaf(found);
              }}
            />
          )}

          <div className="relative">
            <Search className="w-4 h-4 text-[var(--color-text-muted)] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
            <input
              type="search"
              value={surahSearch}
              onChange={(e) => setSurahSearch(e.target.value)}
              placeholder="ابحث باسم السورة أو رقمها..."
              aria-label="ابحث باسم السورة"
              className="w-full ps-10 pe-4 py-2.5 rounded-xl bg-[var(--color-bg-secondary)] border border-[var(--color-separator)] text-sm text-[var(--color-text-primary)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[540px] overflow-y-auto pe-1">
            {availableSurahs.map((surahNum) => {
              const name = getSurahName(surahNum);
              const url = buildSurahAudioUrl(selectedMoshaf, surahNum);
              const isSaved = offlineUrls.has(url);
              const isPlayingThis = playback.mode === 'recitation' && currentSurahNum === surahNum;

              return (
                <div
                  key={surahNum}
                  className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border ${
                    isPlayingThis
                      ? 'bg-[var(--color-primary-dim)] border-[var(--color-primary)]'
                      : 'bg-[var(--color-bg-secondary)]/70 border-[var(--color-separator)]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => playSurah(surahNum, 0)}
                    className="flex items-center gap-2.5 min-w-0 flex-1 text-start"
                  >
                    <span className="w-8 h-8 rounded-full bg-[var(--color-primary-dim)] text-[var(--color-primary)] text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                      {toArabicDigits(surahNum)}
                    </span>
                    <span className="text-sm font-bold text-[var(--color-text-primary)] truncate">
                      سورة {name}
                    </span>
                    <Play className="w-3.5 h-3.5 text-[var(--color-primary)] ms-auto shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleDownloadToggle(surahNum)}
                    disabled={downloadingSurah === surahNum}
                    aria-label={
                      isSaved ? `حذف سورة ${name} من المحفوظات` : `حفظ سورة ${name} بدون إنترنت`
                    }
                    className="touch-target flex items-center justify-center rounded-full text-[var(--color-text-muted)] hover:text-[var(--color-primary)] shrink-0"
                  >
                    {downloadingSurah === surahNum ? (
                      <span className="w-4 h-4 border-2 border-[var(--color-primary)] border-t-transparent rounded-full animate-spin" />
                    ) : isSaved ? (
                      <span className="flex items-center gap-0.5 text-[var(--color-primary)]">
                        <Check className="w-4 h-4" />
                        <Trash2 className="w-3.5 h-3.5 opacity-70" />
                      </span>
                    ) : (
                      <Download className="w-4 h-4" />
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
