import { evalColor, evalNum } from '@tiles-kit/themes';
import type { Inputs, ResolvedFill, ResolvedLayer, ResolvedStop, Rgba } from '@tiles-kit/themes';
import { toRgba, toText } from '../theme/color';

export interface BrushStop {
  at: number;
  color: string;
}
export type Brush =
  | { type: 'solid'; color: string }
  | { type: 'linear'; x1: number; y1: number; x2: number; y2: number; stops: BrushStop[] }
  | { type: 'radial'; cx: number; cy: number; r: number; stretch: number; stops: BrushStop[] }
  | { type: 'conic'; wedges: { d: string; color: string }[] };
export interface Region {
  x: number;
  y: number;
  w: number;
  h: number;
  tiled: boolean;
}

interface RawStop {
  at: number;
  rgba: Rgba;
}

const MOST_REPEATS = 200;
const WEDGES = 60;
const rad = (degrees: number) => (degrees * Math.PI) / 180;

function ramp(list: readonly ResolvedStop[], length: number, repeat: boolean, inputs: Inputs, ink: Rgba): RawStop[] {
  let last = -Infinity;
  const stops = list.map(({ color, at }) => {
    last = Math.max(last, evalNum(at, inputs, length) / (length || 1));
    return { at: last, rgba: evalColor(color, inputs, ink) };
  });
  const first = stops[0]!.at;
  const period = last - first;
  if (!repeat || period <= 0) return stops;
  const from = Math.floor(-first / period);
  const count = Math.min(MOST_REPEATS, Math.ceil((1 - first) / period) - from);
  return Array.from({ length: count }, (_, i) =>
    stops.map((stop) => ({ ...stop, at: stop.at + (from + i) * period })),
  ).flat();
}

const clear = (stop: RawStop, like: RawStop | undefined): RawStop[] =>
  like ? [{ at: stop.at, rgba: [like.rgba[0], like.rgba[1], like.rgba[2], 0] }] : [];

function finish(stops: RawStop[], lo: number, hi: number): BrushStop[] {
  return stops
    .flatMap((stop, i) => {
      if (stop.rgba[3] > 0) return [stop];
      const around = [...clear(stop, stops[i - 1]), ...clear(stop, stops[i + 1])];
      return around.length ? around : [stop];
    })
    .map(({ at, rgba }) => ({ at: Math.min(1, Math.max(0, (at - lo) / (hi - lo))), color: toText(rgba) }));
}

function colorAt(stops: RawStop[], at: number): Rgba {
  const next = stops.findIndex((stop) => stop.at >= at);
  if (next < 0) return stops.at(-1)!.rgba;
  if (next === 0) return stops[0]!.rgba;
  const [a, b] = [stops[next - 1]!, stops[next]!];
  const t = (at - a.at) / (b.at - a.at || 1);
  return a.rgba.map((v, i) => v + (b.rgba[i]! - v) * t) as Rgba;
}

export function brushOf(fill: ResolvedFill, w: number, h: number, inputs: Inputs, ink: string): Brush {
  const current = toRgba(ink);
  if (fill.type === 'solid') return { type: 'solid', color: toText(evalColor(fill.color, inputs, current)) };
  if (fill.type === 'linear') {
    const angle = rad(evalNum(fill.angle, inputs));
    const [dx, dy] = [Math.sin(angle), -Math.cos(angle)];
    const length = Math.abs(w * dx) + Math.abs(h * dy);
    const stops = ramp(fill.stops, length, fill.repeat, inputs, current);
    const [lo, hi] = [Math.min(0, stops[0]!.at), Math.max(1, stops.at(-1)!.at)];
    const point = (at: number) => [w / 2 + dx * length * (at - 0.5), h / 2 + dy * length * (at - 0.5)] as const;
    const [[x1, y1], [x2, y2]] = [point(lo), point(hi)];
    return { type: 'linear', x1, y1, x2, y2, stops: finish(stops, lo, hi) };
  }
  const cx = evalNum(fill.at[0], inputs, w);
  const cy = evalNum(fill.at[1], inputs, h);
  if (fill.type === 'conic') {
    const stops = ramp(fill.stops, 360, fill.repeat, inputs, current);
    const from = evalNum(fill.from, inputs);
    const reach = Math.hypot(Math.max(Math.abs(cx), Math.abs(w - cx)), Math.max(Math.abs(cy), Math.abs(h - cy))) * 1.1;
    const edge = (at: number) => {
      const angle = rad(from + at * 360);
      return `${(cx + Math.sin(angle) * reach).toFixed(2)} ${(cy - Math.cos(angle) * reach).toFixed(2)}`;
    };
    const wedges = Array.from({ length: WEDGES }, (_, i) => ({
      d: `M${cx} ${cy}L${edge(i / WEDGES)}L${edge((i + 1.4) / WEDGES)}Z`,
      color: toText(colorAt(stops, (i + 0.5) / WEDGES)),
    }));
    return { type: 'conic', wedges };
  }
  const far = [Math.max(Math.abs(cx), Math.abs(w - cx)), Math.max(Math.abs(cy), Math.abs(h - cy))] as const;
  const round = fill.shape === 'circle';
  const rx =
    fill.size !== 'farthest-corner'
      ? evalNum(fill.size[0], inputs, w)
      : round
        ? Math.hypot(...far)
        : far[0] * Math.SQRT2;
  const ry = round ? rx : fill.size === 'farthest-corner' ? far[1] * Math.SQRT2 : evalNum(fill.size[1], inputs, h);
  const stops = ramp(fill.stops, rx, fill.repeat, inputs, current);
  const hi = Math.max(1, stops.at(-1)!.at);
  return { type: 'radial', cx, cy, r: rx * hi, stretch: ry / (rx || 1), stops: finish(stops, 0, hi) };
}

export function regionOf(layer: ResolvedLayer, w: number, h: number, inputs: Inputs): Region | null {
  if (!layer.position && !layer.size) return null;
  const wide = layer.size ? evalNum(layer.size[0], inputs, w) : w;
  const high = layer.size ? evalNum(layer.size[1], inputs, h) : h;
  return {
    x: layer.position ? evalNum(layer.position[0], inputs, w - wide) : 0,
    y: layer.position ? evalNum(layer.position[1], inputs, h - high) : 0,
    w: wide,
    h: high,
    tiled: layer.tiled ?? true,
  };
}

export function solidOf(layers: readonly ResolvedLayer[], inputs: Inputs, ink: string): string | null {
  if (!layers.length) return 'rgba(0, 0, 0, 0)';
  const [only] = layers;
  if (layers.length > 1 || only!.position || only!.size || only!.paint.type !== 'solid') return null;
  return toText(evalColor(only!.paint.color, inputs, toRgba(ink)));
}

export function meanOf(layers: readonly ResolvedLayer[], inputs: Inputs, ink: string): string {
  const fill = layers.at(-1)?.paint;
  if (!fill) return 'rgba(0, 0, 0, 0)';
  const colors = (fill.type === 'solid' ? [fill.color] : fill.stops.map((stop) => stop.color)).map((color) =>
    evalColor(color, inputs, toRgba(ink)),
  );
  return toText([0, 1, 2, 3].map((i) => colors.reduce((sum, color) => sum + color[i]!, 0) / colors.length) as Rgba);
}
