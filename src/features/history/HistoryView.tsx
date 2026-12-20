import { useState } from 'react';
import { History, Play, Radio, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { audioEngine } from '@/core/audio/audioEngine';
import { useAppStore } from '@/stores/useAppStore';
import { formatDurationAr } from '@/utils/arabic';

export function HistoryView() {
  const history = useAppStore((s) => s.history);
  const historyEnabled = useAppStore((s) => s.historyEnabled);
  const setHistoryEnabled = useAppStore((s) => s.setHistoryEnabled);
  const removeHistoryItem = useAppStore((s) => s.removeHistoryItem);
  const clearHistory = useAppStore((s) => s.clearHistory);
  const stations = useAppStore((s) => s.stations);
  const worldwideStations = useAppStore((s) => s.worldwideStations);
  const playStation = useAppStore((s) => s.playStation);

  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <section className="surface-card p-4 sm:p-6 space-y-4" aria-label="سجل الاستماع">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h1 className="font-display font-bold text-xl text-[var(--color-primary)] flex items-center gap-2">
          <History className="w-5 h-5" />
          <span>سجل الاستماع</span>
        </h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setHistoryEnabled(!historyEnabled)}
            aria-pressed={historyEnabled}
            className={`touch-target px-3 rounded-full border text-xs font-bold ${
              historyEnabled
                ? 'bg-[var(--color-primary-dim)] border-[var(--color-primary)] text-[var(--color-primary)]'
                : 'border-[var(--color-separator)] text-[var(--color-text-muted)]'
            }`}
          >
            {historyEnabled ? 'الحفظ مفعّل' : 'الحفظ متوقف'}
          </button>
          {history.length > 0 && (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="touch-target px-3 rounded-full border border-[var(--color-error)]/40 bg-[var(--color-error-dim)] text-xs font-bold text-[var(--color-error)]"
            >
              مسح السجل
            </button>
          )}
        </div>
      </div>

      {history.length === 0 ? (
        <div className="py-10 text-center text-sm text-[var(--color-text-muted)]">
          سجل الاستماع فارغ حاليًا. يتم حفظ السجل محليًا على جهازك فقط.
        </div>
      ) : (
        <div className="space-y-2">
          {history.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-[var(--color-bg-secondary)]/70 border border-[var(--color-separator)]"
            >
              <button
                type="button"
                onClick={() => {
                  if (item.type === 'radio' && item.stationId) {
                    const st =
                      stations.find((x) => x.id === item.stationId) ??
                      worldwideStations.find((x) => x.id === item.stationId);
                    if (st) playStation(st);
                  } else if (item.type === 'recitation' && item.audioUrl && item.surahNumber) {
                    void audioEngine.playRecitation(
                      {
                        reciterId: item.reciterId ?? 0,
                        reciterName: item.reciterName ?? item.subtitle,
                        riwayahId: item.riwayahId ?? 1,
                        moshafId: item.moshafId ?? 0,
                        surahNumber: item.surahNumber,
                        surahName: item.title.replace(/^سورة\s+/, ''),
                        audioUrl: item.audioUrl,
                      },
                      item.positionSec ?? 0,
                    );
                  }
                }}
                className="flex items-center gap-3 min-w-0 flex-1 text-start"
              >
                <span className="w-9 h-9 rounded-full bg-[var(--color-primary-dim)] text-[var(--color-primary)] flex items-center justify-center shrink-0">
                  {item.type === 'radio' ? (
                    <Radio className="w-4 h-4" />
                  ) : (
                    <Play className="w-4 h-4 ms-0.5" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-[var(--color-text-primary)] truncate">
                    {item.title}
                  </span>
                  <span className="block text-xs text-[var(--color-text-muted)] truncate">
                    {item.subtitle}
                    {item.type === 'recitation' && item.positionSec && item.positionSec > 5
                      ? ` · متابعة من ${formatDurationAr(item.positionSec)}`
                      : ''}
                  </span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => removeHistoryItem(item.id)}
                aria-label={`إزالة ${item.title} من السجل`}
                className="touch-target rounded-full flex items-center justify-center text-[var(--color-text-muted)] hover:text-[var(--color-error)]"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={confirmClear}
        title="مسح سجل الاستماع"
        message="سيتم حذف جميع عناصر سجل الاستماع المحفوظة على هذا الجهاز. هل تريد المتابعة؟"
        confirmLabel="نعم، مسح السجل"
        cancelLabel="إلغاء"
        variant="danger"
        onConfirm={() => {
          setConfirmClear(false);
          clearHistory();
        }}
        onCancel={() => setConfirmClear(false)}
      />
    </section>
  );
}
