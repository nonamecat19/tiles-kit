export interface BarsItem {
  label: string;
  value: number | null;
}

export type BarsFormat = Intl.NumberFormatOptions | ((value: number) => string);
export type BarsLabels = 'key' | 'all' | 'none';
export type BarsHighlight = number | 'last' | 'max' | null;

export interface BarsMark {
  label: string;
  value: number;
}

export interface BarSpan {
  from: number;
  to: number;
  isNegative: boolean;
}

export interface BarsScale {
  zero: number;
  spans: (BarSpan | null)[];
  ticks: { value: number; at: number }[];
  mark: number | null;
  top: number;
  hot: number;
}

export interface BarsInput {
  min?: number | undefined;
  max?: number | undefined;
  grid?: boolean | undefined;
  mark?: BarsMark | null | undefined;
  highlight?: BarsHighlight | undefined;
}

const SLACK = 1e-9;

export const isNumber = (value: number | null | undefined): value is number =>
  typeof value === 'number' && Number.isFinite(value);

export const writerOf = (format: BarsFormat | undefined, locale: string | undefined): ((value: number) => string) => {
  if (typeof format === 'function') return format;
  const numbers = new Intl.NumberFormat(locale, format);
  return (value) => numbers.format(value);
};

export function niceStep(span: number, parts: number): number {
  const raw = span / parts;
  const power = 10 ** Math.floor(Math.log10(raw));
  const unit = raw / power;
  return (unit <= 1 ? 1 : unit <= 2 ? 2 : unit <= 5 ? 5 : 10) * power;
}

export function scaleOf(data: readonly BarsItem[], input: BarsInput = {}): BarsScale {
  const { min, max, grid = false, mark = null, highlight = null } = input;
  const numbers = data.map(({ value }) => value).filter(isNumber);
  let low = min ?? Math.min(0, ...numbers, mark?.value ?? 0);
  let high = max ?? Math.max(0, ...numbers, mark?.value ?? 0);
  if (high <= low) high = low + 1;
  const marks: number[] = [];
  if (grid) {
    const step = niceStep(high - low, 4);
    if (min === undefined) low = Math.floor(low / step + SLACK) * step;
    if (max === undefined) high = Math.ceil(high / step - SLACK) * step;
    for (let i = Math.ceil(low / step - SLACK); i * step <= high + step * 1e-6; i++)
      marks.push(Number((i * step).toPrecision(12)));
  }
  const part = (value: number) => Math.min(1, Math.max(0, (value - low) / (high - low)));
  const zero = part(0);
  const top = numbers.length ? data.findIndex(({ value }) => value === Math.max(...numbers)) : -1;
  return {
    zero,
    spans: data.map(({ value }) => {
      if (!isNumber(value)) return null;
      const end = part(value);
      return { from: Math.min(zero, end), to: Math.max(zero, end), isNegative: end < zero };
    }),
    ticks: marks.map((value) => ({ value, at: part(value) })),
    mark: mark && part(mark.value),
    top,
    hot: highlight === 'last' ? data.length - 1 : highlight === 'max' ? top : (highlight ?? -1),
  };
}

export interface FitInput {
  names: readonly number[];
  values: readonly number[];
  known: readonly boolean[];
  step: number;
  room: number;
  mode: BarsLabels;
  top: number;
  hot: number;
}

export interface BarsFit {
  every: number;
  names: boolean[];
  cut: boolean[];
  values: boolean[];
}

const MANY = 12;
const SPACE = 14;
const APART = 4;

export const startOf = (middle: number, width: number, room: number): number =>
  Math.max(0, Math.min(middle - width / 2, room - width));

export function fitColumns({ names, values, known, step, room, mode, top, hot }: FitInput): BarsFit {
  const count = names.length;
  const every =
    count > MANY && names.some((width) => width > step) ? Math.ceil((Math.max(...names) + SPACE) / step) : 1;
  const first = Math.floor(((count - 1) % every) / 2);
  const shown = names.map((_, i) => every === 1 || i % every === first);
  const crowded = mode === 'all' && values.some((width, i) => known[i]! && width + APART > step);
  const isKey = (i: number) => known[i]! && (i === top || i === hot);
  const wanted = names.map((_, i) => mode !== 'none' && (mode === 'all' && !crowded ? known[i]! : isKey(i)));
  if (top >= 0 && hot >= 0 && top !== hot && mode !== 'none' && (mode === 'key' || crowded)) {
    const edges = (i: number) => {
      const from = startOf((i + 0.5) * step, values[i]!, room);
      return [from, from + values[i]!] as const;
    };
    const [a, b] = [edges(top), edges(hot)];
    if (a[0] < b[1] + APART && b[0] < a[1] + APART) wanted[top] = false;
  }
  return {
    every,
    names: shown,
    cut: names.map((width, i) => !shown[i] || (every === 1 && width > step)),
    values: wanted,
  };
}
