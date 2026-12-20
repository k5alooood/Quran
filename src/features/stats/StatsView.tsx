import { useMemo, useState } from 'react';
import { BarChart3, Download, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import {
  clearLocalStats,
  exportLocalStatsJson,
  isLocalStatsEnabled,
  loadLocalStats,
  setLocalStatsEnabled,
  summarizeLocalStats,
} from '@/services/localStatsService';
import { useAppStore } from '@/stores/useAppStore';
import { toArabicDigits } from '@/utils/arabic';

function formatListeningAr(seconds: number): string {
  if (seconds < 60) return `${toArabicDigits(seconds)} ث`;
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h > 0) return `${toArabicDigits(h)} س ${toArabicDigits(m)} د`;
  return `${toArabicDigits(m)} د`;
}

export function StatsView() {
  const showToast = useAppStore((s) => s.showToast);
  const [enabled, setEnabled] = useState(() => isLocalStatsEnabled());
  const [store, setStore] = useState(() => loadLocalStats());
  const [confirmClear, setConfirmClear] = useState(false);

  const summary = useMemo(() => summarizeLocalStats(store), [store]);

  const handleToggle = () => {
    const next = !enabled;
    setEnabled(next);
    setLocalStatsEnabled(next);
    showToast(next ? 'تم تفعيل الإحصاءات المحلية' : 'تم إيقاف الإحصاءات المحلية');
  };

  const handleExport = () => {
    const json = exportLocalStatsJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `qurankareem-stats-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('تم تصدير ملف الإحصاءات المحلية');
  };

  const handleClear = () => {
    clearLocalStats();
    setStore(loadLocalStats());
    setConfirmClear(false);
    showToast('تم مسح الإحصاءات المحلية');
  };

  return (
    <section className="surface-card p-4 sm:p-6 space-y-5" aria-label="إحصاءاتي المحلية">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h1 className="font-display font-bold text-xl sm:text-2xl text-[var(--color-primary)] flex items-center gap-2">
            <BarChart3 className="w-5 h-5" />
            <span>إحصاءاتي المحلية</span>
          </h1>
          <p className="text-xs text-[var(--color-text-muted)]">
            بيانات محفوظة على جهازك فقط ولا تُرسل إلى أي خادم. لا يُحتسب التوقف المؤقت أو التحميل.
          </p>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-bold text-[var(--color-text-primary)] cursor-pointer">
          <input
            type="checkbox"
            checked={enabled}
            onChange={handleToggle}
            className="w-4 h-4 accent-[var(--color-primary)]"
          />
          <span>{enabled ? 'مفعّل' : 'متوقف'}</span>
        </label>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div className="p-4 rounded-2xl bg-[var(--color-bg-secondary)] border border-[var(--color-separator)] text-center space-y-1">
          <div className="text-xs text-[var(--color-text-muted)]">استماع اليوم</div>
          <div className="font-display font-bold text-xl text-[var(--color-primary)] tabular-nums">
            {formatListeningAr(summary.todayListeningSec)}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--color-bg-secondary)] border border-[var(--color-separator)] text-center space-y-1">
          <div className="text-xs text-[var(--color-text-muted)]">آخر ٧ أيام</div>
          <div className="font-display font-bold text-xl text-[var(--color-primary)] tabular-nums">
            {formatListeningAr(summary.weekListeningSec)}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--color-bg-secondary)] border border-[var(--color-separator)] text-center space-y-1">
          <div className="text-xs text-[var(--color-text-muted)]">آخر ٣٠ يومًا</div>
          <div className="font-display font-bold text-xl text-[var(--color-primary)] tabular-nums">
            {formatListeningAr(summary.monthListeningSec)}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--color-bg-secondary)] border border-[var(--color-separator)] text-center space-y-1">
          <div className="text-xs text-[var(--color-text-muted)]">صفحات (٧ أيام)</div>
          <div className="font-display font-bold text-xl text-[var(--color-text-primary)] tabular-nums">
            {toArabicDigits(summary.weekPages)}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--color-bg-secondary)] border border-[var(--color-separator)] text-center space-y-1">
          <div className="text-xs text-[var(--color-text-muted)]">صفحات (٣٠ يومًا)</div>
          <div className="font-display font-bold text-xl text-[var(--color-text-primary)] tabular-nums">
            {toArabicDigits(summary.monthPages)}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--color-bg-secondary)] border border-[var(--color-separator)] text-center space-y-1">
          <div className="text-xs text-[var(--color-text-muted)]">الختمات المكتملة</div>
          <div className="font-display font-bold text-xl text-[var(--color-primary)] tabular-nums">
            {toArabicDigits(summary.totalKhatmas)}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-[var(--color-separator)]">
        <button
          type="button"
          onClick={handleExport}
          className="touch-target px-4 rounded-full border border-[var(--color-border)] text-xs font-bold text-[var(--color-primary)] inline-flex items-center gap-1.5"
        >
          <Download className="w-3.5 h-3.5" />
          <span>تصدير JSON</span>
        </button>
        <button
          type="button"
          onClick={() => setConfirmClear(true)}
          className="touch-target px-4 rounded-full border border-[var(--color-error)]/40 text-xs font-bold text-[var(--color-error)] inline-flex items-center gap-1.5"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>مسح الإحصاءات</span>
        </button>
      </div>

      <ConfirmDialog
        open={confirmClear}
        title="مسح الإحصاءات المحلية"
        message="هل تريد مسح سجل ساعات الاستماع والصفحات المقروءة من هذا الجهاز؟"
        confirmLabel="نعم، مسح"
        cancelLabel="إلغاء"
        variant="danger"
        onConfirm={handleClear}
        onCancel={() => setConfirmClear(false)}
      />
    </section>
  );
}
