import type { Color, Num, Pointer } from '../theme/types';
import type { ResolvedColor, ResolvedNum, ResolvedPoint } from './types';

export type Look = (name: string) => unknown;

const round = (n: number) => Number(n.toFixed(6));

export function num(n: Num): ResolvedNum {
  if (typeof n === 'number') return n;
  if (typeof n === 'string') {
    const pct = Number.parseFloat(n);
    return pct ? { base: 0, pct } : 0;
  }
  const live = (['pct', 'mx', 'my', 'hue'] as const).filter((key) => n[key]);
  const base = round(n.base ?? 0);
  return live.length ? { base, ...Object.fromEntries(live.map((key) => [key, round(n[key]!)])) } : base;
}

export const point = (n: Num | Pointer): ResolvedPoint =>
  typeof n === 'object' && 'pointer' in n ? { pointer: n.pointer, rest: num(n.rest) } : num(n);

const hex = (n: number) =>
  Math.round(Math.min(255, Math.max(0, n)))
    .toString(16)
    .padStart(2, '0');

const NAMES: ReadonlyMap<string, ResolvedColor> = new Map<string, ResolvedColor>([
  ['transparent', '#00000000'],
  ['currentcolor', { ink: 1 }],
  ['white', '#ffffff'],
  ['black', '#000000'],
]);
const NUMBER = String.raw`-?(?:\d+\.?\d*|\.\d+)`;
const RGB = new RegExp(
  `^rgba?\\(\\s*(${NUMBER})[\\s,]+(${NUMBER})[\\s,]+(${NUMBER})(?:[\\s,/]+(${NUMBER})(%?))?\\s*\\)$`,
);
const OKLCH = new RegExp(`^oklch\\(\\s*(${NUMBER})\\s+(${NUMBER})\\s+(${NUMBER})(?:\\s*/\\s*(${NUMBER}))?\\s*\\)$`);
const REFERENCE = /^var\((--tk-[a-z0-9-]+)\)$/;

function parseColor(text: string): ResolvedColor {
  const t = text.trim().toLowerCase();
  const named = NAMES.get(t);
  if (named) return named;
  if (/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.test(t))
    return t.length < 6 ? `#${[...t.slice(1)].map((c) => c + c).join('')}` : t;
  const rgb = RGB.exec(t);
  if (rgb) {
    const a = rgb[4] === undefined ? 1 : Number(rgb[4]) / (rgb[5] ? 100 : 1);
    return `#${hex(Number(rgb[1]))}${hex(Number(rgb[2]))}${hex(Number(rgb[3]))}${a === 1 ? '' : hex(a * 255)}`;
  }
  const ok = OKLCH.exec(t);
  if (ok) return { oklch: [Number(ok[1]), Number(ok[2]), Number(ok[3]), ok[4] === undefined ? 1 : Number(ok[4])] };
  throw new Error(`cannot read color "${text}"`);
}

const isColor = (value: unknown): value is ResolvedColor =>
  typeof value === 'string' || (typeof value === 'object' && value !== null && ('ink' in value || 'oklch' in value));

export function resolveColor(color: Color, look: Look): ResolvedColor {
  if (typeof color === 'string') {
    const name = REFERENCE.exec(color.trim())?.[1];
    if (!name) return parseColor(color);
    const found = look(name);
    if (found === undefined) throw new Error(`variable ${name} is not defined`);
    if (!isColor(found)) throw new Error(`${name} is not a color`);
    return found;
  }
  if ('ink' in color) return { ink: color.ink };
  const [l, c, h, alpha = 1] = color.oklch;
  return { oklch: [num(l), num(c), num(h), alpha] };
}
