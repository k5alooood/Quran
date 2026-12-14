import { useRef } from 'react';
import { AlertTriangle, RotateCcw, X } from 'lucide-react';
import { useDialogFocusTrap } from '@/hooks/useDialogFocusTrap';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'gold' | 'danger';
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'تأكيد',
  cancelLabel = 'إلغاء',
  variant = 'gold',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const cancelBtnRef = useRef<HTMLButtonElement | null>(null);

  useDialogFocusTrap(open, dialogRef, onCancel, cancelBtnRef);

  if (!open) return null;

  const isDanger = variant === 'danger';

  return (
    <div
      className="fixed inset-0 z-[var(--z-modal)] bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirmDialogTitle"
      aria-describedby="confirmDialogDesc"
      onClick={onCancel}
    >
      <div
        ref={dialogRef}
        className="w-full max-w-sm surface-elevated p-5 space-y-4 text-start"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 border ${
                isDanger
                  ? 'bg-[var(--color-error-dim)] border-[var(--color-error)]/30 text-[var(--color-error)]'
                  : 'bg-[var(--color-primary-dim)] border-[var(--color-border)] text-[var(--color-primary)]'
              }`}
            >
              {isDanger ? <AlertTriangle className="w-5 h-5" /> : <RotateCcw className="w-5 h-5" />}
            </span>
            <h2
              id="confirmDialogTitle"
              className="font-display font-bold text-lg text-[var(--color-text-primary)]"
            >
              {title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onCancel}
            aria-label="إغلاق"
            className="touch-target rounded-full flex items-center justify-center text-[var(--color-text-muted)] hover:text-[var(--color-primary)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p
          id="confirmDialogDesc"
          className="text-sm text-[var(--color-text-secondary)] leading-relaxed"
        >
          {message}
        </p>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            ref={cancelBtnRef}
            type="button"
            onClick={onCancel}
            className="touch-target px-4 py-2 rounded-full border border-[var(--color-separator)] bg-[var(--color-bg-secondary)] text-xs font-bold text-[var(--color-text-secondary)] hover:border-[var(--color-border)] hover:text-[var(--color-text-primary)] transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`touch-target px-5 py-2 rounded-full text-xs font-bold transition-opacity hover:opacity-95 ${
              isDanger
                ? 'bg-[var(--color-error)] text-white'
                : 'bg-[var(--color-primary)] text-[var(--color-primary-contrast)]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
