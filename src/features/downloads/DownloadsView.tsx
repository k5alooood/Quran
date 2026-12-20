import { useCallback, useEffect, useState } from 'react';
import { Download, HardDrive, Play, Search, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { reconcileOfflineDownloads, removeSurahOffline } from '@/services/recitationService';
import { useAppStore } from '@/stores/useAppStore';
import type { DownloadRecord } from '@/types/domain';
import { normalizeArabic, toArabicDigits } from '@/utils/arabic';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${toArabicDigits(bytes)} ب`;
  if (bytes < 1024 * 1024) return `${toArabicDigits(Math.round(bytes / 1024))} ك.ب`;
  return `${toArabicDigits((bytes / (1024 * 1024)).toFixed(1))} م.ب`;
}

export function DownloadsView() {
  const playOfflineDownload = useAppStore((s) => s.playOfflineDownload);
  const setOfflineDownloads = useAppStore((s) => s.setOfflineDownloads);
  const showToast = useAppStore((s) => s.showToast);

  const [downloads, setDownloads] = useState<DownloadRecord[]>([]);
  const [query, setQuery] = useState('');
  const [storageInfo, setStorageInfo] = useState<{ usage: number; quota: number } | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const refresh = useCallback(async () => {
    const list = await reconcileOfflineDownloads();
    setDownloads(list);
    setOfflineDownloads(list);
    if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
      try {
        const est = await navigator.storage.estimate();
        setStorageInfo({
          usage: est.usage ?? 0,
          quota: est.quota ?? 0,
        });
      } catch {
        setStorageInfo(null);
      }
    }
  }, [setOfflineDownloads]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const totalDownloadedBytes = downloads.reduce((sum, d) => sum + (d.sizeBytes ?? 0), 0);
  const filtered = downloads.filter((d) => {
    const q = normalizeArabic(query);
    if (!q) return true;
    return normalizeArabic(d.surahName).includes(q) || normalizeArabic(d.reciterName).includes(q);
  });

  const handleRemoveOne = async (url: string, surahName: string) => {
    await removeSurahOffline(url);
    showToast(`تم حذف سورة ${surahName} من التنزيلات`);
    await refresh();
  };

  const handleClearAll = async () => {
    for (const d of downloads) {
      await removeSurahOffline(d.url);
    }
    setConfirmClearAll(false);
    showToast('تم حذف جميع التنزيلات');
    await refresh();
  };

  return (
    <section className="surface-card p-4 sm:p-6 space-y-4" aria-label="التنزيلات">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h1 className="font-display font-bold text-xl text-[var(--color-primary)] flex items-center gap-2">
            <Download className="w-5 h-5" />
            <span>التنزيلات</span>
          </h1>
          <p className="text-xs text-[var(--color-text-muted)]">
            {toArabicDigits(downloads.length)} سورة محفوظة · {formatBytes(totalDownloadedBytes)}
          </p>
        </div>

        {downloads.length > 0 && (
          <button
            type="button"
            onClick={() => setConfirmClearAll(true)}
            className="touch-target px-3.5 rounded-full border border-[var(--color-error)]/40 bg-[var(--color-error-dim)] text-xs font-bold text-[var(--color-error)] inline-flex items-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>حذف الكل</span>
          </button>
        )}
      </div>

      {storageInfo && storageInfo.quota > 0 && (
        <div className="p-3 rounded-xl bg-[var(--color-bg-secondary)] border border-[var(--color-separator)] space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[var(--color-text-secondary)]">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <HardDrive className="w-3.5 h-3.5 text-[var(--color-primary)]" />
              <span>مساحة التخزين المستخدمة</span>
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

      {filtered.length === 0 ? (
        <div className="py-10 text-center text-sm text-[var(--color-text-muted)]">
          {downloads.length === 0
            ? 'لا توجد تلاوات محفوظة بعد. يمكنك حفظ أي سورة من قسم التلاوات للاستماع بدون إنترنت.'
            : 'لا توجد نتائج مطابقة للبحث.'}
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((rec) => (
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
                onClick={() => void handleRemoveOne(rec.url, rec.surahName)}
                aria-label={`حذف سورة ${rec.surahName}`}
                className="touch-target rounded-full flex items-center justify-center text-[var(--color-text-muted)] hover:text-[var(--color-error)]"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={confirmClearAll}
        title="حذف جميع التنزيلات"
        message="سيتم حذف جميع السور المحفوظة للاستماع بدون إنترنت من هذا الجهاز. هل تريد المتابعة؟"
        confirmLabel="نعم، حذف الكل"
        cancelLabel="إلغاء"
        variant="danger"
        onConfirm={() => void handleClearAll()}
        onCancel={() => setConfirmClearAll(false)}
      />
    </section>
  );
}
