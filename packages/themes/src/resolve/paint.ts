import type { BoxShadow, Color, DropShadow, Gradient, Num, Paint, PaintLayer, PlacedLayer, Stop } from '../theme/types';
import { num, point, resolveColor } from './color';
import type { Look } from './color';
import type {
  ResolvedBox,
  ResolvedDrop,
  ResolvedFill,
  ResolvedLayer,
  ResolvedLive,
  ResolvedNum,
  ResolvedPoint,
  ResolvedStop,
} from './types';

const KEYS = ['base', 'pct', 'mx', 'my', 'hue'] as const;
const wide = (n: ResolvedNum): ResolvedLive => (typeof n === 'number' ? { base: n } : n);
const add = (a: ResolvedLive, b: ResolvedLive, k: number): ResolvedLive => {
  const out: ResolvedLive = { base: 0 };
  for (const key of KEYS) out[key] = (a[key] ?? 0) + (b[key] ?? 0) * k;
  return out;
};

function resolveStops(list: readonly Stop[], look: Look): ResolvedStop[] {
  const raw = list.flatMap((stop): { color: ResolvedStop['color']; at: ResolvedNum | null }[] => {
    const [own, ...places] = (Array.isArray(stop) ? stop : [stop]) as readonly [Color, Num?, Num?];
    const color = resolveColor(own, look);
    const at = places.filter((n) => n !== undefined);
    return at.length ? at.map((n) => ({ color, at: num(n) })) : [{ color, at: null }];
  });
  raw[0]!.at ??= 0;
  raw.at(-1)!.at ??= { base: 0, pct: 100 };
  for (let i = 1; i < raw.length; i++) {
    if (raw[i]!.at !== null) continue;
    let next = i;
    while (raw[next]!.at === null) next++;
    const from = wide(raw[i - 1]!.at!);
    const gap = add(wide(raw[next]!.at!), from, -1);
    for (let k = i; k < next; k++) raw[k]!.at = num(add(from, gap, (k - i + 1) / (next - i + 1)));
  }
  return raw as ResolvedStop[];
}

const half: ResolvedNum = { base: 0, pct: 50 };

function resolveGradient(g: Gradient, look: Look): ResolvedFill {
  const stops = resolveStops(g.stops, look);
  const repeat = g.repeat ?? false;
  if (g.type === 'linear') return { type: 'linear', angle: num(g.angle ?? 180), stops, repeat };
  const at: [ResolvedPoint, ResolvedPoint] = g.at ? [point(g.at[0]), point(g.at[1])] : [half, half];
  if (g.type === 'conic') return { type: 'conic', from: num(g.from ?? 0), at, stops, repeat };
  return {
    type: 'radial',
    shape: g.shape ?? (g.size?.length === 1 ? 'circle' : 'ellipse'),
    size: g.size ? [num(g.size[0]), num(g.size[1] ?? g.size[0])] : 'farthest-corner',
    at,
    stops,
    repeat,
  };
}

const pair = ([a, b]: readonly [Num, Num]): [ResolvedNum, ResolvedNum] => [num(a), num(b)];

export function resolvePaint(paint: Paint, look: Look): ResolvedLayer[] {
  const list = (Array.isArray(paint) ? paint : [paint]) as readonly PaintLayer[];
  return list.map((layer) => {
    const placed: PlacedLayer = typeof layer === 'object' && 'paint' in layer ? layer : { paint: layer };
    const fill = placed.paint;
    const out: ResolvedLayer = {
      paint:
        typeof fill === 'object' && 'stops' in fill
          ? resolveGradient(fill, look)
          : { type: 'solid', color: resolveColor(fill, look) },
    };
    if (placed.position || placed.size) out.position = pair(placed.position ?? [0, 0]);
    if (placed.size) {
      out.size = pair(placed.size);
      out.tiled = placed.tiled ?? true;
    }
    return out;
  });
}

export const resolveDrop = (s: DropShadow, look: Look): ResolvedDrop => ({
  dx: num(s.dx ?? 0),
  dy: num(s.dy ?? 0),
  blur: s.blur ?? 0,
  color: resolveColor(s.color, look),
});

export const resolveBox = (s: BoxShadow, look: Look): ResolvedBox => ({
  dx: num(s.dx ?? 0),
  dy: num(s.dy ?? 0),
  blur: s.blur ?? 0,
  spread: s.spread ?? 0,
  inset: s.inset ?? false,
  color: resolveColor(s.color, look),
});
