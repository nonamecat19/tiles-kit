import { evalNum } from '../src/index';
import type {
  Inputs,
  ResolvedBox,
  ResolvedColor,
  ResolvedDrop,
  ResolvedFill,
  ResolvedLayer,
  ResolvedPoint,
} from '../src/index';

export const num = (n: ResolvedPoint, i: Inputs, unit = 'px'): string => {
  if (typeof n === 'object' && 'pointer' in n) {
    const at = n.pointer === 'x' ? i.px : i.py;
    return at === undefined ? num(n.rest, i, unit) : `${at}px`;
  }
  const pct = typeof n === 'object' ? (n.pct ?? 0) : 0;
  const base = evalNum(n, i);
  if (!pct) return `${base}${unit}`;
  return base ? `calc(${base}${unit} + ${pct}%)` : `${pct}%`;
};

export const color = (c: ResolvedColor, i: Inputs): string => {
  if (typeof c === 'string') return c;
  if ('ink' in c) return c.ink === 1 ? 'currentColor' : `color-mix(in srgb,currentColor ${c.ink * 100}%,transparent)`;
  const [l, k, h, a] = c.oklch;
  return `oklch(${evalNum(l, i)} ${evalNum(k, i)} ${evalNum(h, i)} / ${a})`;
};

function paint(p: ResolvedFill, i: Inputs): string {
  if (p.type === 'solid') return `linear-gradient(${color(p.color, i)},${color(p.color, i)})`;
  const unit = 'px';
  const stops = p.stops.map((s) => `${color(s.color, i)} ${num(s.at, i, unit)}`).join(',');
  const name = `${p.repeat ? 'repeating-' : ''}${p.type}-gradient`;
  if (p.type === 'linear') return `${name}(${num(p.angle, i, 'deg')},${stops})`;
  const at = `at ${num(p.at[0], i)} ${num(p.at[1], i)}`;
  if (p.type === 'conic')
    return `${name}(from ${num(p.from, i, 'deg')} ${at},${stops.replaceAll('px', '%')})`.replace(/at .*?,/, `${at},`);
  const size =
    p.size === 'farthest-corner'
      ? p.size
      : p.shape === 'circle'
        ? num(p.size[0], i)
        : p.size.map((s) => num(s, i)).join(' ');
  return `${name}(${p.shape} ${size} ${at},${stops})`;
}

export const fill = (layers: ResolvedLayer[], i: Inputs): string =>
  layers
    .map((l, n) => {
      if (l.paint.type === 'solid' && n === layers.length - 1 && !l.size) return color(l.paint.color, i);
      const place = (l.position ?? [0, 0]).map((n) => num(n, i)).join(' ');
      const size = l.size ? l.size.map((n) => num(n, i)).join(' ') : 'auto';
      return `${paint(l.paint, i)} ${place}/${size} ${l.tiled === false ? 'no-repeat' : 'repeat'}`;
    })
    .join(',') || 'none';

export const drops = (list: ResolvedDrop[], i: Inputs): string =>
  list.map((s) => `drop-shadow(${num(s.dx, i)} ${num(s.dy, i)} ${s.blur}px ${color(s.color, i)})`).join(' ') || 'none';

export const boxes = (list: ResolvedBox[], i: Inputs): string =>
  list
    .map(
      (s) => `${s.inset ? 'inset ' : ''}${num(s.dx, i)} ${num(s.dy, i)} ${s.blur}px ${s.spread}px ${color(s.color, i)}`,
    )
    .join(',') || 'none';
