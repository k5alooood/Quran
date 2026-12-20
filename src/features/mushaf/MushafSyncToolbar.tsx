import { Eye, EyeOff, Pause, Play, Repeat } from 'lucide-react';
import { GoldSelect } from '@/components/ui/GoldSelect';
import { REPEAT_OPTIONS } from '@/features/mushaf/mushafUtils';
import { SYNCED_RECITERS } from '@/services/mushafService';
import type { MushafChapterMeta, PlaybackSession, VerifiedChapterAudio } from '@/types/domain';
import { toArabicDigits } from '@/utils/arabic';

interface MushafSyncToolbarProps {
  reciterId: number;
  onReciterChange: (nextId: number) => void;
  playback: PlaybackSession;
  chapterAudio: VerifiedChapterAudio | null;
  selectedVerseNumber: number;
  onPlayOrPause: () => void;
  memorizeMode: boolean;
  onToggleMemorize: () => void;
  autoTurnPage: boolean;
  onToggleAutoTurn: () => void;
  syncUnavailable: boolean;
  activeMeta: MushafChapterMeta | null;
  rangeStart: number;
  rangeEnd: number;
  repeatCount: number;
  pauseSec: number;
  hideText: boolean;
  onRangeStartChange: (n: number) => void;
  onRangeEndChange: (n: number) => void;
  onRepeatCountChange: (n: number) => void;
  onPauseSecChange: (n: number) => void;
  onToggleHideText: () => void;
}

export function MushafSyncToolbar({
  reciterId,
  onReciterChange,
  playback,
  chapterAudio,
  selectedVerseNumber,
  onPlayOrPause,
  memorizeMode,
  onToggleMemorize,
  autoTurnPage,
  onToggleAutoTurn,
  syncUnavailable,
  activeMeta,
  rangeStart,
  rangeEnd,
  repeatCount,
  pauseSec,
  hideText,
  onRangeStartChange,
  onRangeEndChange,
  onRepeatCountChange,
  onPauseSecChange,
  onToggleHideText,
}: MushafSyncToolbarProps) {
  const isPlayingChapter =
    playback.state === 'playing' &&
    Boolean(chapterAudio) &&
    playback.activeUrl === chapterAudio?.audioUrl;

  return (
    <div className="p-3 rounded-2xl bg-[var(--color-bg-secondary)]/80 border border-[var(--color-separator)] space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <GoldSelect
          ariaLabel="اختيار قارئ التزامن"
          value={String(reciterId)}
          options={SYNCED_RECITERS.map((r) => ({
            value: String(r.id),
            label: `${r.nameAr} (${r.styleAr})`,
          }))}
          onChange={(val) => onReciterChange(Number(val))}
          className="min-w-[180px]"
        />
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={onPlayOrPause}
            className="touch-target px-3.5 rounded-full bg-[var(--color-primary)] text-[var(--color-primary-contrast)] text-xs font-bold inline-flex items-center gap-1.5"
          >
            {isPlayingChapter ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                <span>إيقاف مؤقت</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                <span>تشغيل من آية {toArabicDigits(selectedVerseNumber)}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleMemorize}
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
            onClick={onToggleAutoTurn}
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
              onChange={(e) => onRangeStartChange(Number(e.target.value) || 1)}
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
              onChange={(e) => onRangeEndChange(Number(e.target.value) || 1)}
              className="w-full px-2.5 py-2 rounded-lg bg-[var(--color-surface)] border border-[var(--color-separator)] tabular-nums"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[var(--color-text-muted)] block">التكرار</span>
            <select
              value={repeatCount}
              onChange={(e) => onRepeatCountChange(Number(e.target.value))}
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
                onChange={(e) => onPauseSecChange(Math.max(0, Number(e.target.value) || 0))}
                aria-label="ثواني التوقف بين التكرار"
                className="w-14 px-2 py-2 rounded-lg bg-[var(--color-surface)] border border-[var(--color-separator)] tabular-nums"
              />
              <button
                type="button"
                onClick={onToggleHideText}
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
  );
}
