import { toArabicDigits } from '@/utils/arabic';

export interface AyahCardOptions {
  readonly verseText: string;
  readonly surahName: string;
  readonly verseNumber: number;
  readonly slideIndex: number;
  readonly totalSlides: number;
  readonly siteLabel?: string;
}

/**
 * Splits long ayahs (e.g., Ayat ad-Dayn 2:282) strictly at whitespace word boundaries.
 * ZERO words are dropped, altered, or truncated.
 */
export function splitAyahIntoCardSlides(verseText: string, maxCharsPerSlide = 260): string[] {
  const words = verseText.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const slides: string[] = [];
  let current: string[] = [];
  let currentLen = 0;

  for (const word of words) {
    const addedLen = current.length === 0 ? word.length : word.length + 1;
    if (current.length > 0 && currentLen + addedLen > maxCharsPerSlide) {
      slides.push(current.join(' '));
      current = [word];
      currentLen = word.length;
    } else {
      current.push(word);
      currentLen += addedLen;
    }
  }
  if (current.length > 0) {
    slides.push(current.join(' '));
  }
  return slides;
}

function wrapCanvasLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(candidate).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export async function renderAyahCardToPngBlob(options: AyahCardOptions): Promise<Blob> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Continue with fallback fonts
    }
  }

  const width = 1080;
  const height = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('تعذر إنشاء لوحة الرسم');

  // Warm obsidian background matching site dark palette
  const grad = ctx.createRadialGradient(width / 2, height * 0.4, 80, width / 2, height / 2, 860);
  grad.addColorStop(0, '#1B1710');
  grad.addColorStop(1, '#0E0D0A');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Double hairline gold frame
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(48, 48, width - 96, height - 96);
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(64, 64, width - 128, height - 128);

  // Corner diamonds
  const drawDiamond = (cx: number, cy: number) => {
    ctx.fillStyle = '#D4AF37';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 8);
    ctx.lineTo(cx + 8, cy);
    ctx.lineTo(cx, cy + 8);
    ctx.lineTo(cx - 8, cy);
    ctx.closePath();
    ctx.fill();
  };
  drawDiamond(48, 48);
  drawDiamond(width - 48, 48);
  drawDiamond(48, height - 48);
  drawDiamond(width - 48, height - 48);

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Header metadata
  ctx.fillStyle = '#D4AF37';
  ctx.font = 'bold 34px Cairo, Amiri, sans-serif';
  const slideBadge =
    options.totalSlides > 1
      ? `  ·  ${toArabicDigits(options.slideIndex + 1)}/${toArabicDigits(options.totalSlides)}`
      : '';
  ctx.fillText(
    `سورة ${options.surahName}  ·  آية ${toArabicDigits(options.verseNumber)}${slideBadge}`,
    width / 2,
    150,
  );

  // Quranic verse text (auto-fit font size so zero text overflows)
  const textToDraw =
    options.totalSlides === 1
      ? `﴿ ${options.verseText} ﴾`
      : `${options.slideIndex === 0 ? '﴿ ' : ''}${options.verseText}${
          options.slideIndex === options.totalSlides - 1 ? ' ﴾' : ' …'
        }`;
  const maxTextWidth = width - 200;
  let fontSize = 54;
  let lines: string[] = [];
  while (fontSize >= 28) {
    ctx.font = `${fontSize}px "KFGQPC Uthmanic Script HAFS", Amiri, serif`;
    lines = wrapCanvasLines(ctx, textToDraw, maxTextWidth);
    const totalH = lines.length * fontSize * 1.95;
    if (totalH <= height - 420) break;
    fontSize -= 3;
  }

  ctx.fillStyle = '#F4F0E6';
  const lineHeight = fontSize * 1.95;
  const blockH = lines.length * lineHeight;
  let y = height / 2 - blockH / 2 + lineHeight / 2;
  for (const line of lines) {
    ctx.fillText(line, width / 2, y);
    y += lineHeight;
  }

  // Footer
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(width * 0.3, height - 180);
  ctx.lineTo(width * 0.7, height - 180);
  ctx.stroke();

  ctx.fillStyle = '#D4AF37';
  ctx.font = 'bold 28px Cairo, sans-serif';
  ctx.fillText('القرآن الكريم مباشر', width / 2, height - 135);
  ctx.fillStyle = 'rgba(244, 240, 230, 0.65)';
  ctx.font = '24px Cairo, sans-serif';
  ctx.fillText(options.siteLabel ?? 'qurankareem.live', width / 2, height - 96);

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('تعذر تصدير الصورة PNG'));
    }, 'image/png');
  });
}

export async function shareOrDownloadCard(
  blob: Blob,
  fileName: string,
  title: string,
  text: string,
): Promise<'shared' | 'downloaded' | 'cancelled'> {
  try {
    const file = new File([blob], fileName, { type: 'image/png' });
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [file] })
    ) {
      await navigator.share({ title, text, files: [file] });
      return 'shared';
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return 'cancelled';
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  return 'downloaded';
}
