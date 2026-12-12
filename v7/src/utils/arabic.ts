const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'] as const;

export function toArabicDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => ARABIC_DIGITS[Number(d)] ?? d);
}

export function formatArabicNumber(value: number, fractionDigits = 0): string {
  const fixed =
    fractionDigits > 0
      ? value.toFixed(fractionDigits).replace('.', '٫')
      : String(Math.round(value));
  return toArabicDigits(fixed);
}

export function formatDurationAr(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) {
    return toArabicDigits('0:00');
  }
  const m = Math.floor(totalSeconds / 60);
  const s = Math.floor(totalSeconds % 60);
  return toArabicDigits(`${m}:${String(s).padStart(2, '0')}`);
}

export function formatCountdownClockAr(ms: number): string {
  const clamped = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(clamped / 3600);
  const m = Math.floor((clamped % 3600) / 60);
  const s = clamped % 60;
  return toArabicDigits(
    `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`,
  );
}

export function formatCountdownWordsAr(ms: number): string {
  const clamped = Math.max(0, Math.floor(ms / 1000));
  if (clamped === 0) return 'الآن';
  const h = Math.floor(clamped / 3600);
  const m = Math.floor((clamped % 3600) / 60);
  const s = clamped % 60;
  if (h > 0) {
    return m > 0
      ? `بعد ${toArabicDigits(h)} س و${toArabicDigits(m)} د`
      : `بعد ${toArabicDigits(h)} ساعة`;
  }
  if (m > 0) {
    return `بعد ${toArabicDigits(m)} د و${toArabicDigits(s)} ث`;
  }
  return `بعد ${toArabicDigits(s)} ث`;
}

export function normalizeArabic(input: string, normalizeYaAlefMaqsura = true): string {
  let out = String(input || '')
    .normalize('NFKC')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه');
  if (normalizeYaAlefMaqsura) {
    out = out.replace(/ى/g, 'ي');
  }
  return out.trim().toLowerCase();
}
