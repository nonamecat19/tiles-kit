import type { Tone } from '@tiles-kit/themes';

export interface DonutItem {
  label: string;
  value: number | null;
  tone?: Tone | undefined;
}

export type DonutFormat = Intl.NumberFormatOptions | ((value: number) => string);

export interface Slice {
  slot: number;
  text: string;
  percent: string;
  name: string;
  from: number;
  to: number;
}

export const TURN = Math.PI * 2;
export const HOLE = 0.295;
const OUTER = 0.47;
const LIFTED = 0.5;
const GAP = 0.009;
const SLOTS = 8;
const LEAST = 0.01;

const isNumber = (value: number | null | undefined): value is number =>
  typeof value === 'number' && Number.isFinite(value);

function drawnShares(shares: readonly number[]): number[] {
  const shown = shares.filter((share) => share > 0);
  const least = Math.min(LEAST, 0.5 / Math.max(1, shown.length));
  const small = shown.filter((share) => share < least);
  const rest = 1 - small.reduce((sum, share) => sum + share, 0);
  const scale = small.length < shown.length ? (1 - small.length * least) / rest : 1;
  return shares.map((share) => (share <= 0 ? 0 : share < least ? least : share * scale));
}

function slotsOf(shares: readonly number[]): number[] {
  const slots = shares.map((_, i) => i % SLOTS);
  const shown = shares.flatMap((share, i) => (share > 0 ? [i] : []));
  shown.forEach((index, n) => {
    if (!n) return;
    const near = [slots[shown[n - 1]!], n === shown.length - 1 ? slots[shown[0]!] : undefined];
    while (near.includes(slots[index]!)) slots[index] = (slots[index]! + 1) % SLOTS;
  });
  return slots;
}

export function slicesOf(
  data: readonly DonutItem[],
  { format, locale, empty }: { format?: DonutFormat | undefined; locale?: string | undefined; empty: string },
): Slice[] {
  const numbers = typeof format === 'function' ? null : new Intl.NumberFormat(locale, format);
  const write = typeof format === 'function' ? format : (value: number) => numbers!.format(value);
  const percents = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 });
  const values = data.map(({ value }) => (isNumber(value) && value > 0 ? value : 0));
  const top = Math.max(0, ...values);
  const parts = values.map((value) => (top ? value / top : 0));
  const sum = parts.reduce((all, part) => all + part, 0);
  const shares = parts.map((part) => (sum ? part / sum : 0));
  const slots = slotsOf(shares);
  const drawn = drawnShares(shares);
  const part = (share: number) =>
    share > 0 && share < 0.01
      ? `<${percents.format(0.01)}`
      : share > 0.99 && share < 1
        ? `>${percents.format(0.99)}`
        : percents.format(share);
  let from = 0;
  return data.map(({ label, value }, i) => {
    const known = isNumber(value);
    const text = known ? write(value) : empty;
    const percent = known && value >= 0 && sum ? part(shares[i]!) : '';
    const start = from;
    from = Math.min(1, from + drawn[i]!);
    return {
      slot: slots[i]!,
      text,
      percent,
      name: `${label}: ${text}${percent && `, ${percent}`}`,
      from: start,
      to: from,
    };
  });
}

export function slicePath(
  size: number,
  { from, to }: Pick<Slice, 'from' | 'to'>,
  { pie, lift, line }: { pie: boolean; lift: boolean; line: number },
): string {
  if (to <= from) return '';
  const outer = (lift ? LIFTED : OUTER) * size - line / 2;
  const inner = pie ? 0 : HOLE * size + line / 2;
  const point = (radius: number, angle: number) =>
    `${(size / 2 + radius * Math.sin(angle)).toFixed(2)} ${(size / 2 - radius * Math.cos(angle)).toFixed(2)}`;
  const arc = (radius: number, start: number, end: number) =>
    `A${radius.toFixed(2)} ${radius.toFixed(2)} 0 ${Math.abs(end - start) > Math.PI ? 1 : 0} ${end > start ? 1 : 0} ${point(radius, end)}`;
  if (to - from > 0.9999) {
    const circle = (radius: number) => `M${point(radius, 0)}${arc(radius, 0, Math.PI)}${arc(radius, Math.PI, TURN)}Z`;
    return circle(outer) + (inner ? circle(inner) : '');
  }
  const [start, end] = [from * TURN, to * TURN];
  const inset = GAP * size + line / 2;
  const side = Math.asin(inset / outer);
  if (end - start <= side * 2) return '';
  const near = inner ? Math.asin(inset / inner) : Infinity;
  const tip = Math.min(inset / Math.sin((end - start) / 2), end - start > Math.PI ? inset * 3 : outer);
  const back =
    end - start > near * 2
      ? `L${point(inner, end - near)}${arc(inner, end - near, start + near)}`
      : `L${point(Math.max(tip, inner), (start + end) / 2)}`;
  return `M${point(outer, start + side)}${arc(outer, start + side, end - side)}${back}Z`;
}
