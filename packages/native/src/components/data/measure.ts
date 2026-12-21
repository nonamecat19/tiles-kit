export type ProgressFormat = Intl.NumberFormatOptions | ((value: number, max: number) => string);

export interface ProgressOptions {
  max?: number | undefined;
  format?: ProgressFormat | undefined;
  locale?: string | undefined;
  waiting?: string | undefined;
}

export interface ProgressView {
  value: number | null;
  max: number;
  share: number | null;
  text: string;
}

const PERCENT: Intl.NumberFormatOptions = { style: 'percent', maximumFractionDigits: 0 };

export function progressView(
  value: number | null,
  { max = 100, format = PERCENT, locale, waiting = '' }: ProgressOptions,
): ProgressView {
  const top = max > 0 ? max : 1;
  if (value === null || !Number.isFinite(value)) return { value: null, max: top, share: null, text: waiting };
  const now = Math.min(top, Math.max(0, value));
  const write = () => {
    if (typeof format === 'function') return format(now, top);
    return new Intl.NumberFormat(locale, format).format(format.style === 'percent' ? now / top : now);
  };
  return { value: now, max: top, share: now / top, text: write() };
}
