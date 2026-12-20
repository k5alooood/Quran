import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookText,
  Download,
  HardDrive,
  Headphones,
  Pause,
  Play,
  RefreshCw,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { SURAHS } from '@/data/surahs';
import {
  deleteOfflinePagesBatch,
  estimateDownloadBytes,
  getStorageQuotaInfo,
  loadDownloadQueueState,
  runMushafDownloadQueue,
  saveDownloadQueueState,
  type MushafDownloadQueueState,
} from '@/services/mushafDownloadService';
import {
  getPagesForChapter,
  getPagesForJuz,
  loadMushafIndex,
  type MushafPagesIndex,
} from '@/services/mushafIndex';
import { listOfflineMushafPages } from '@/services/mushafService';
import { reconcileOfflineDownloads, removeSurahOffline } from '@/services/recitationService';
import { useAppStore } from '@/stores/useAppStore';
import type { DownloadRecord } from '@/types/domain';
import { normalizeArabic, toArabicDigits } from '@/utils/arabic';

type DownloadTab = 'audio' | 'mushaf';
type MushafScope = 'page' | 'surah' | 'juz' | 'full';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${toArabicDigits(bytes)} ب`;
  if (bytes < 1024 * 1024) return `${toArabicDigits(Math.round(bytes / 1024))} ك.ب`;
  return `${toArabicDigits((bytes / (1024 * 1024)).toFixed(1))} م.ب`;
}

const ALL_PAGES = Array.from({ length: 604 }, (_, i) => i + 1);

export function DownloadsView() {
  const playOfflineDownload = useAppStore((s) => s.playOfflineDownload);
  const setOfflineDownloads = useAppStore((s) => s.setOfflineDownloads);
  const dataSaverEnabled = useAppStore((s) => s.dataSaverEnabled);
  const showToast = useAppStore((s) => s.showToast);

  const [tab, setTab] = useState<DownloadTab>('audio');
  const [downloads, setDownloads] = useState<DownloadRecord[]>([]);
  const [query, setQuery] = useState('');
  const [storageInfo, setStorageInfo] = useState<{ usage: number; quota: number } | null>(null);
  const [confirmClearAllAudio, setConfirmClearAllAudio] = useState(false);

  // Mushaf text offline state
  const [mushafIndex, setMushafIndex] = useState<MushafPagesIndex | null>(null);
  const [offlinePages, setOfflinePages] = useState<number[]>([]);
  const [scope, setScope] = useState<MushafScope>('juz');
  const [pageNum, setPageNum] = useState(1);
  const [surahNum, setSurahNum] = useState(1);
  const [juzNum, setJuzNum] = useState(30);
  const [queue, setQueue] = useState<MushafDownloadQueueState | null>(() =>
    loadDownloadQueueState(),
  );
  const [confirmDataSaverPages, setConfirmDataSaverPages] = useState<number[] | null>(null);
  const [confirmClearMushaf, setConfirmClearMushaf] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const refresh = useCallback(async () => {
    const [list, savedPages, quota] = await Promise.all([
      reconcileOfflineDownloads(),
      listOfflineMushafPages(),
      getStorageQuotaInfo(),
    ]);
    setDownloads(list);
    setOfflineDownloads(list);
    setOfflinePages(savedPages);
    setStorageInfo(quota ? { usage: quota.usageBytes, quota: quota.quotaBytes } : null);
  }, [setOfflineDownloads]);

  useEffect(() => {
    void refresh();
    void loadMushafIndex()
      .then(setMushafIndex)
      .catch(() => setMushafIndex(null));
    return () => {
      abortRef.current?.abort();
    };
  }, [refresh]);

  const offlineSet = useMemo(() => new Set(offlinePages), [offlinePages]);

  const targetPages = useMemo<number[]>(() => {
    if (scope === 'page') return [Math.max(1, Math.min(604, Math.round(pageNum)))];
    if (scope === 'full') return ALL_PAGES;
    if (!mushafIndex) return [];
    if (scope === 'surah') return getPagesForChapter(surahNum, mushafIndex);
    return getPagesForJuz(juzNum, mushafIndex);
  }, [juzNum, mushafIndex, pageNum, scope, surahNum]);

  const newPagesCount = useMemo(
    () => targetPages.filter((p) => !offlineSet.has(p)).length,
    [offlineSet, targetPages],
  );
  const alreadySavedInScope = targetPages.length - newPagesCount;
  const estNewBytes = estimateDownloadBytes(newPagesCount);

  const executeDownload = async (pagesToFetch: readonly number[]) => {
    if (pagesToFetch.length === 0) return;
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    const finalState = await runMushafDownloadQueue({
      pages: pagesToFetch,
      signal: ctrl.signal,
      onProgress: (snap) => {
        setQueue(snap);
        setOfflinePages((prev) => {
          const merged = new Set([...prev, ...snap.completedPages]);
          return [...merged].sort((a, b) => a - b);
        });
      },
    });
    if (abortRef.current === ctrl) abortRef.current = null;
    await refresh();
    if (finalState.quotaFailure) {
      showToast('توقف التنزيل بسبب امتلاء مساحة التخزين أو تعذر الحفظ المؤكد');
    } else if (finalState.status === 'completed') {
      showToast(
        `اكتمل حفظ ${toArabicDigits(finalState.completedPages.length)} صفحة للقراءة دون إنترنت`,
      );
    } else if (finalState.failedPages.length > 0) {
      showToast(
        `تعذر حفظ ${toArabicDigits(finalState.failedPages.length)} صفحة — يمكنك إعادة المحاولة`,
      );
    }
  };

  const handleStartMushafDownload = (pagesToFetch: readonly number[]) => {
    const missing = pagesToFetch.filter((p) => !offlineSet.has(p));
    if (missing.length === 0) {
      showToast('جميع الصفحات المختارة محفوظة مسبقًا على هذا الجهاز');
      return;
    }
    if (dataSaverEnabled && missing.length > 10) {
      setConfirmDataSaverPages([...pagesToFetch]);
      return;
    }
    void executeDownload(pagesToFetch);
  };

  const handlePauseQueue = () => {
    abortRef.current?.abort();
  };

  const handleCancelQueue = () => {
    abortRef.current?.abort();
    saveDownloadQueueState(null);
    setQueue(null);
    showToast('تم إلغاء طابور التنزيل دون حذف الصفحات المحفوظة سابقًا');
  };

  const handleDeleteScope = async () => {
    const toRemove = targetPages.filter((p) => offlineSet.has(p));
    if (toRemove.length === 0) {
      showToast('لا توجد صفحات محفوظة ضمن هذا النطاق');
      return;
    }
    await deleteOfflinePagesBatch(toRemove);
    showToast(`تم حذف ${toArabicDigits(toRemove.length)} صفحة من النطاق المحدد`);
    await refresh();
  };

  const handleClearAllMushaf = async () => {
    abortRef.current?.abort();
    await deleteOfflinePagesBatch(offlinePages);
    saveDownloadQueueState(null);
    setQueue(null);
    setConfirmClearMushaf(false);
    showToast('تم حذف جميع صفحات المصحف المحفوظة محليًا');
    await refresh();
  };

  const totalDownloadedBytes = downloads.reduce((sum, d) => sum + (d.sizeBytes ?? 0), 0);
  const filteredAudio = downloads.filter((d) => {
    const q = normalizeArabic(query);
    if (!q) return true;
    return normalizeArabic(d.surahName).includes(q) || normalizeArabic(d.reciterName).includes(q);
  });

  const handleRemoveOneAudio = async (url: string, surahName: string) => {
    await removeSurahOffline(url);
    showToast(`تم حذف سورة ${surahName} من التنزيلات`);
    await refresh();
  };

  const handleClearAllAudio = async () => {
    for (const d of downloads) {
      await removeSurahOffline(d.url);
    }
    setConfirmClearAllAudio(false);
    showToast('تم حذف جميع التلاوات الصوتية المحفوظة');
    await refresh();
  };

  const isQueueRunning = queue?.status === 'running';
  const queuePercent =
    queue && queue.requestedPages.length > 0
      ? Math.round((queue.completedPages.length / queue.requestedPages.length) * 100)
      : 0;

  return (
    <section className="surface-card p-4 sm:p-6 space-y-4" aria-label="التنزيلات">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h1 className="font-display font-bold text-xl text-[var(--color-primary)] flex items-center gap-2">
            <Download className="w-5 h-5" />
            <span>التنزيلات</span>
          </h1>
          <p className="text-xs text-[var(--color-text-muted)]">
            {toArabicDigits(downloads.length)} تلاوة · {toArabicDigits(offlinePages.length)}/٦٠٤
            صفحة مصحف محفوظة
          </p>
        </div>

        <div role="tablist" aria-label="نوع التنزيلات" className="flex items-center gap-1.5">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'audio'}
            onClick={() => setTab('audio')}
            className={`touch-target px-3.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 border ${
              tab === 'audio'
                ? 'bg-[var(--color-primary)] text-[var(--color-primary-contrast)] border-[var(--color-primary)]'
                : 'bg-[var(--color-surface)] text-[var(--color-text-secondary)] border-[var(--color-separator)]'
            }`}
          >
            <Headphones className="w-3.5 h-3.5" />
            <span>التلاوات الصوتية</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'mushaf'}
            onClick={() => setTab('mushaf')}
            className={`touch-target px-3.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 border ${
              tab === 'mushaf'
                ? 'bg-[var(--color-primary)] text-[var(--color-primary-contrast)] border-[var(--color-primary)]'
                : 'bg-[var(--color-surface)] text-[var(--color-text-secondary)] border-[var(--color-separator)]'
            }`}
          >
            <BookText className="w-3.5 h-3.5" />
            <span>صفحات المصحف الشريف</span>
          </button>
        </div>
      </div>

      {storageInfo && storageInfo.quota > 0 && (
        <div className="p-3 rounded-xl bg-[var(--color-bg-secondary)] border border-[var(--color-separator)] space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[var(--color-text-secondary)]">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <HardDrive className="w-3.5 h-3.5 text-[var(--color-primary)]" />
              <span>مساحة التخزين المستخدمة (تقدير المتصفح)</span>
            </span>
            <span className="tabular-nums">
              {formatBytes(storageInfo.usage)} / {formatBytes(storageInfo.quota)}
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-[var(--color-primary-dim)] overflow-hidden">
            <div
              className="h-full bg-[var(--color-primary)]"
              style={{ width: `${Math.min(100, (storageInfo.usage / storageInfo.quota) * 100)}%` }}
            />
          </div>
        </div>
      )}

      {tab === 'audio' ? (
        <div role="tabpanel" aria-label="التلاوات الصوتية" className="space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <p className="text-xs text-[var(--color-text-muted)]">
              إجمالي حجم التلاوات الصوتية: {formatBytes(totalDownloadedBytes)}
            </p>
            {downloads.length > 0 && (
              <button
                type="button"
                onClick={() => setConfirmClearAllAudio(true)}
                className="touch-target px-3.5 rounded-full border border-[var(--color-error)]/40 bg-[var(--color-error-dim)] text-xs font-bold text-[var(--color-error)] inline-flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>حذف كل التلاوات</span>
              </button>
            )}
          </div>

          {downloads.length > 0 && (
            <div className="relative">
              <Search className="w-4 h-4 text-[var(--color-text-muted)] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="تصفية التلاوات المحفوظة..."
                aria-label="تصفية التلاوات المحفوظة"
                className="w-full ps-10 pe-4 py-2.5 rounded-xl bg-[var(--color-bg-secondary)] border border-[var(--color-separator)] text-sm text-[var(--color-text-primary)]"
              />
            </div>
          )}

          {filteredAudio.length === 0 ? (
            <div className="py-10 text-center text-sm text-[var(--color-text-muted)]">
              {downloads.length === 0
                ? 'لا توجد تلاوات محفوظة بعد. يمكنك حفظ أي سورة من قسم التلاوات للاستماع بدون إنترنت.'
                : 'لا توجد نتائج مطابقة للبحث.'}
            </div>
          ) : (
            <div className="space-y-2">
              {filteredAudio.map((rec) => (
                <div
                  key={rec.url}
                  className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-[var(--color-bg-secondary)]/70 border border-[var(--color-separator)]"
                >
                  <button
                    type="button"
                    onClick={() => playOfflineDownload(rec)}
                    className="flex items-center gap-3 min-w-0 flex-1 text-start"
                  >
                    <span className="w-9 h-9 rounded-full bg-[var(--color-primary-dim)] text-[var(--color-primary)] flex items-center justify-center shrink-0">
                      <Play className="w-4 h-4 ms-0.5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold text-[var(--color-text-primary)] truncate">
                        سورة {rec.surahName}
                      </span>
                      <span className="block text-xs text-[var(--color-text-muted)] truncate">
                        {rec.reciterName}
                        {rec.sizeBytes ? ` · ${formatBytes(rec.sizeBytes)}` : ''}
                      </span>
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleRemoveOneAudio(rec.url, rec.surahName)}
                    aria-label={`حذف سورة ${rec.surahName}`}
                    className="touch-target rounded-full flex items-center justify-center text-[var(--color-text-muted)] hover:text-[var(--color-error)]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div role="tabpanel" aria-label="صفحات المصحف الشريف" className="space-y-4">
          <div className="p-4 rounded-2xl bg-[var(--color-bg-secondary)] border border-[var(--color-separator)] space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="text-xs font-bold text-[var(--color-primary)]">
                المحفوظ حاليًا: {toArabicDigits(offlinePages.length)} من ٦٠٤ صفحة
              </div>
              {offlinePages.length > 0 && (
                <button
                  type="button"
                  onClick={() => setConfirmClearMushaf(true)}
                  className="text-xs font-bold text-[var(--color-error)] hover:underline inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>حذف كل الصفحات</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  { id: 'page', label: 'صفحة واحدة' },
                  { id: 'surah', label: 'سورة كاملة' },
                  { id: 'juz', label: 'جزء كامل' },
                  { id: 'full', label: 'المصحف (٦٠٤)' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setScope(item.id)}
                  aria-pressed={scope === item.id}
                  className={`touch-target rounded-xl border text-xs font-bold ${
                    scope === item.id
                      ? 'bg-[var(--color-primary)] text-[var(--color-primary-contrast)] border-[var(--color-primary)]'
                      : 'bg-[var(--color-surface)] border-[var(--color-separator)] text-[var(--color-text-secondary)]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {scope === 'page' && (
              <label className="block text-xs space-y-1">
                <span className="font-bold text-[var(--color-text-primary)]">
                  رقم الصفحة (١–٦٠٤)
                </span>
                <input
                  type="number"
                  min={1}
                  max={604}
                  value={pageNum}
                  onChange={(e) =>
                    setPageNum(Math.max(1, Math.min(604, Number(e.target.value) || 1)))
                  }
                  className="w-full sm:w-44 px-3 py-2 rounded-xl bg-[var(--color-surface)] border border-[var(--color-separator)] tabular-nums text-[var(--color-text-primary)]"
                />
              </label>
            )}

            {scope === 'surah' && (
              <label className="block text-xs space-y-1">
                <span className="font-bold text-[var(--color-text-primary)]">اختر السورة</span>
                <select
                  value={surahNum}
                  onChange={(e) => setSurahNum(Number(e.target.value))}
                  className="w-full sm:w-64 px-3 py-2 rounded-xl bg-[var(--color-surface)] border border-[var(--color-separator)] text-[var(--color-text-primary)]"
                >
                  {SURAHS.map((s) => (
                    <option key={s.number} value={s.number}>
                      {toArabicDigits(s.number)}. سورة {s.name}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {scope === 'juz' && (
              <label className="block text-xs space-y-1">
                <span className="font-bold text-[var(--color-text-primary)]">اختر الجزء</span>
                <select
                  value={juzNum}
                  onChange={(e) => setJuzNum(Number(e.target.value))}
                  className="w-full sm:w-48 px-3 py-2 rounded-xl bg-[var(--color-surface)] border border-[var(--color-separator)] text-[var(--color-text-primary)]"
                >
                  {Array.from({ length: 30 }, (_, i) => i + 1).map((j) => (
                    <option key={j} value={j}>
                      الجزء {toArabicDigits(j)}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <div className="text-xs text-[var(--color-text-secondary)] space-y-1">
              <p>
                النطاق المختار: {toArabicDigits(targetPages.length)} صفحة · محفوظ مسبقًا:{' '}
                {toArabicDigits(alreadySavedInScope)} · للتنزيل الجديد:{' '}
                {toArabicDigits(newPagesCount)} صفحة (~{formatBytes(estNewBytes)})
              </p>
              <p className="text-[11px] text-[var(--color-text-muted)]">
                طابور قابل للاستئناف أثناء بقاء التطبيق مفتوحًا (لا يدعم التنزيل في الخلفية بعد إغلاق
                المتصفح).
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                disabled={isQueueRunning || targetPages.length === 0}
                onClick={() => handleStartMushafDownload(targetPages)}
                className="touch-target px-4 rounded-full bg-[var(--color-primary)] text-[var(--color-primary-contrast)] text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{newPagesCount === 0 ? 'محفوظ بالكامل' : 'تنزيل النطاق المختار'}</span>
              </button>
              {alreadySavedInScope > 0 && (
                <button
                  type="button"
                  disabled={isQueueRunning}
                  onClick={() => void handleDeleteScope()}
                  className="touch-target px-3.5 rounded-full border border-[var(--color-separator)] text-xs font-bold text-[var(--color-text-secondary)] hover:text-[var(--color-error)] inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>حذف صفحات النطاق</span>
                </button>
              )}
            </div>
          </div>

          {queue && (
            <div className="p-4 rounded-2xl bg-[var(--color-primary-dim)]/50 border border-[var(--color-primary)]/40 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="font-bold text-[var(--color-primary)]">
                  حالة الطابور:{' '}
                  {queue.status === 'running'
                    ? 'جاري التنزيل'
                    : queue.status === 'paused'
                      ? 'متوقف مؤقتًا (قابل للاستئناف)'
                      : queue.status === 'completed'
                        ? 'مكتمل'
                        : 'جاهز'}
                </span>
                <span className="tabular-nums font-bold text-[var(--color-text-primary)]">
                  {toArabicDigits(queue.completedPages.length)} /{' '}
                  {toArabicDigits(queue.requestedPages.length)} ({toArabicDigits(queuePercent)}٪)
                </span>
              </div>
              <div
                className="h-2 rounded-full bg-[var(--color-surface)] overflow-hidden"
                role="progressbar"
                aria-valuenow={queuePercent}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="h-full bg-[var(--color-primary)] transition-all"
                  style={{ width: `${queuePercent}%` }}
                />
              </div>
              {queue.failedPages.length > 0 && (
                <p className="text-[var(--color-error)] font-semibold">
                  تعذر حفظ {toArabicDigits(queue.failedPages.length)} صفحة (
                  {queue.quotaFailure ? 'تحقق من مساحة التخزين' : 'تحقق من الاتصال ثم أعد المحاولة'}
                  ).
                </p>
              )}
              <div className="flex items-center gap-2 flex-wrap">
                {isQueueRunning ? (
                  <button
                    type="button"
                    onClick={handlePauseQueue}
                    className="touch-target px-3.5 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] font-bold inline-flex items-center gap-1"
                  >
                    <Pause className="w-3.5 h-3.5" />
                    <span>إيقاف مؤقت</span>
                  </button>
                ) : (
                  queue.completedPages.length < queue.requestedPages.length && (
                    <button
                      type="button"
                      onClick={() => void executeDownload(queue.requestedPages)}
                      className="touch-target px-3.5 rounded-full bg-[var(--color-primary)] text-[var(--color-primary-contrast)] font-bold inline-flex items-center gap-1"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>{queue.failedPages.length > 0 ? 'إعادة المحاولة' : 'استئناف'}</span>
                    </button>
                  )
                )}
                <button
                  type="button"
                  onClick={handleCancelQueue}
                  className="touch-target px-3 rounded-full border border-[var(--color-separator)] text-[var(--color-text-secondary)] font-bold inline-flex items-center gap-1"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>إلغاء الطابور</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={confirmClearAllAudio}
        title="حذف جميع التلاوات الصوتية"
        message="سيتم حذف جميع السور الصوتية المحفوظة للاستماع بدون إنترنت من هذا الجهاز. هل تريد المتابعة؟"
        confirmLabel="نعم، حذف الكل"
        cancelLabel="إلغاء"
        variant="danger"
        onConfirm={() => void handleClearAllAudio()}
        onCancel={() => setConfirmClearAllAudio(false)}
      />

      <ConfirmDialog
        open={confirmClearMushaf}
        title="حذف صفحات المصحف المحفوظة"
        message="سيتم حذف جميع صفحات المصحف النصية المحفوظة محليًا (لن تتأثر التلاوات الصوتية). هل تريد المتابعة؟"
        confirmLabel="نعم، حذف الصفحات"
        cancelLabel="إلغاء"
        variant="danger"
        onConfirm={() => void handleClearAllMushaf()}
        onCancel={() => setConfirmClearMushaf(false)}
      />

      <ConfirmDialog
        open={confirmDataSaverPages !== null}
        title="تأكيد التنزيل في وضع توفير البيانات"
        message={`وضع توفير البيانات مفعّل. هل تريد متابعة تنزيل الصفحات (${toArabicDigits(
          confirmDataSaverPages?.filter((p) => !offlineSet.has(p)).length ?? 0,
        )} صفحة جديدة)؟`}
        confirmLabel="نعم، متابعة التنزيل"
        cancelLabel="إلغاء"
        onConfirm={() => {
          const pages = confirmDataSaverPages ?? [];
          setConfirmDataSaverPages(null);
          void executeDownload(pages);
        }}
        onCancel={() => setConfirmDataSaverPages(null)}
      />
    </section>
  );
}
