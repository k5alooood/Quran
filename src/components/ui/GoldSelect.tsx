import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface GoldSelectOption<T extends string | number> {
  value: T;
  label: string;
}

interface GoldSelectProps<T extends string | number> {
  id?: string;
  label?: string;
  ariaLabel?: string;
  value: T | '';
  placeholder?: string;
  options: readonly GoldSelectOption<T>[];
  onChange: (value: T) => void;
  className?: string;
}

export function GoldSelect<T extends string | number>({
  id,
  label,
  ariaLabel,
  value,
  placeholder = 'اختر...',
  options,
  onChange,
  className = '',
}: GoldSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const listboxId = `${controlId}-listbox`;

  const selectedOption = options.find((opt) => opt.value === value);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const displayValue = selectedOption ? selectedOption.label : placeholder;
  const baseLabel = ariaLabel ?? label;
  const triggerAriaLabel = baseLabel
    ? displayValue
      ? `${baseLabel}: ${displayValue}`
      : baseLabel
    : undefined;

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {label && (
        <label
          htmlFor={controlId}
          className="block text-xs font-bold text-[var(--color-text-secondary)] mb-1.5"
        >
          {label}
        </label>
      )}

      <button
        ref={triggerRef}
        id={controlId}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-label={triggerAriaLabel}
        onClick={() => setOpen((prev) => !prev)}
        className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[var(--color-bg-secondary)] border border-[var(--color-separator)] hover:border-[var(--color-border)] focus-visible:border-[var(--color-primary)] flex items-center justify-between gap-2 text-sm font-semibold text-[var(--color-text-primary)] transition-colors"
      >
        <span className="truncate">{displayValue}</span>
        <ChevronDown
          className={`w-4 h-4 text-[var(--color-primary)] shrink-0 transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label={ariaLabel ?? label ?? 'خيارات'}
          className="absolute z-[var(--z-menu)] mt-1.5 w-full min-w-[200px] max-h-64 overflow-y-auto p-1.5 surface-elevated space-y-0.5"
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <li key={String(opt.value)} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                    triggerRef.current?.focus();
                  }}
                  className={`w-full min-h-[40px] px-3 py-2 rounded-lg text-start text-sm font-semibold flex items-center justify-between gap-2 transition-colors ${
                    isSelected
                      ? 'bg-[var(--color-primary-dim)] text-[var(--color-primary)]'
                      : 'text-[var(--color-text-primary)] hover:bg-[var(--color-primary-dim)]/60'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && <Check className="w-4 h-4 text-[var(--color-primary)] shrink-0" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
