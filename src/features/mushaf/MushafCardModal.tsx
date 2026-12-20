import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Copy, Download, Share2, X } from 'lucide-react';
import { useDialogFocusTrap } from '@/hooks/useDialogFocusTrap';
import {
  renderAyahCardToPngBlob,
  shareOrDownloadCard,
  splitAyahIntoCardSlides,
} from '@/utils/ayahCardGenerator';
import { toArabicDigits } from '@/utils/arabic';

interface MushafCardModalProps {
  open: boolean;
  verseText: string;
  surahName: string;
  chapterNumber: number;
  verseNumber: number;
  onClose: () => void;
  onToast: (msg: string) => void;
}

export function MushafCardModal({
  open,
  verseText,
  surahName,
  chapterNumber,
  verseNumber,
  onClose,
  onToast,
}: MushafCardModalProps) {
  const slides = useMemo(() => splitAyahIntoCardSlides(verseText, 240), [verseText]);
  const [slideIdx, setSlideIdx] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [busy, setBusy] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useDialogFocusTrap(open, dialogRef, onClose);

  useEffect(() => {
    setSlideIdx(0);
  }, [verseText]);

  useEffect(() => {
    if (!open || slides.length === 0) return;
    let active = true;
    let createdUrl: string | null = null;
    setBusy(true);
    const activeSlideText = slides[Math.min(slideIdx, slides.length - 1)] ?? verseText;
    void renderAyahCardToPngBlob({
      verseText: activeSlideText,
      surahName,
      verseNumber,
      slideIndex: Math.min(slideIdx, slides.length - 1),
      totalSlides: slides.length,
    })
      .then((b) => {
        if (!active) return;
        createdUrl = URL.createObjectURL(b);
        setBlob(b);
        setPreviewUrl(createdUrl);
      })
      .catch(() => {
        if (active) onToast('تعذر توليد بطاقة الآية');
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [onToast, open, slideIdx, slides, surahName, verseNumber, verseText]);

  if (!open) return null;

  const fileName = `qurankareem-${chapterNumber}-${verseNumber}-${slideIdx + 1}.png`;

  const handleDownload = () => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    onToast('تم تنزيل بطاقة الآية بصيغة PNG');
  };

  const handleShare = async () => {
    if (!blob) return;
    const res = await shareOrDownloadCard(
      blob,
      fileName,
      `سورة ${surahName} — آية ${verseNumber}`,
      `﴿${verseText}﴾ [سورة ${surahName}: ${toArabicDigits(verseNumber)}]`,
    );
    if (res === 'downloaded') onToast('تم تنزيل البطاقة (المشاركة غير مدعومة في هذا المتصفح)');
    else if (res === 'cancelled') onToast('تم إلغاء المشاركة');
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(
        `﴿${verseText}﴾ [سورة ${surahName}: ${toArabicDigits(verseNumber)}] — https://qurankareem.live/mushaf/?s=${chapterNumber}&ayah=${verseNumber}`,
      );
      onToast('تم نسخ الآية مع المرجع والرابط');
    } catch {
      onToast('تعذر النسخ إلى الحافظة');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[var(--z-modal)] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="بطاقة مشاركة الآية"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        className="w-full max-w-md surface-elevated p-4 space-y-3 max-h-[90dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-base text-[var(--color-primary)]">
            بطاقة صورة — {surahName} ({toArabicDigits(verseNumber)})
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="touch-target rounded-full flex items-center justify-center text-[var(--color-text-muted)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="rounded-xl overflow-hidden bg-[#0E0D0A] border border-[var(--color-border)] aspect-[4/5] flex items-center justify-center">
          {busy || !previewUrl ? (
            <span className="text-xs text-[var(--color-text-muted)]">جاري تجهيز البطاقة...</span>
          ) : (
            <img
              src={previewUrl}
              alt={`بطاقة سورة ${surahName} آية ${toArabicDigits(verseNumber)}`}
              className="w-full h-full object-contain"
            />
          )}
        </div>

        {slides.length > 1 && (
          <div className="flex items-center justify-between text-xs">
            <button
              type="button"
              disabled={slideIdx <= 0}
              onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
              className="touch-target px-3 rounded-full border border-[var(--color-separator)] inline-flex items-center gap-1 disabled:opacity-40"
            >
              <ChevronRight className="w-4 h-4" />
              <span>السابقة</span>
            </button>
            <span className="font-bold text-[var(--color-primary)] tabular-nums">
              بطاقة {toArabicDigits(slideIdx + 1)} من {toArabicDigits(slides.length)}
            </span>
            <button
              type="button"
              disabled={slideIdx >= slides.length - 1}
              onClick={() => setSlideIdx((i) => Math.min(slides.length - 1, i + 1))}
              className="touch-target px-3 rounded-full border border-[var(--color-separator)] inline-flex items-center gap-1 disabled:opacity-40"
            >
              <span>التالية</span>
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="grid grid-cols-3 gap-2 text-xs">
          <button
            type="button"
            disabled={!blob}
            onClick={() => void handleShare()}
            className="touch-target rounded-xl bg-[var(--color-primary)] text-[var(--color-primary-contrast)] font-bold inline-flex items-center justify-center gap-1 disabled:opacity-50"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>مشاركة</span>
          </button>
          <button
            type="button"
            disabled={!blob}
            onClick={handleDownload}
            className="touch-target rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-primary)] font-bold inline-flex items-center justify-center gap-1 disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>تنزيل</span>
          </button>
          <button
            type="button"
            onClick={() => void handleCopyText()}
            className="touch-target rounded-xl border border-[var(--color-separator)] bg-[var(--color-surface)] text-[var(--color-text-primary)] font-bold inline-flex items-center justify-center gap-1"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>نسخ النص</span>
          </button>
        </div>
      </div>
    </div>
  );
}
