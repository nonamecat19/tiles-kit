type Point = readonly [x: number, y: number];

export interface ArcStyle {
  lift?: boolean | undefined;
  thick?: boolean | undefined;
  width?: number | undefined;
}

export interface ArcShape {
  fill: string;
  edge: string;
}

export const TURN = Math.PI * 2;
export const HOLE = 29.5;
const OUTER = 47;
const LIFTED = 50;
const GAP = 0.9;
const FULL = 160;
const LINE = 0.9;
const THICK = 2.2;
const STEP = Math.PI / 45;

const at = (radius: number, angle: number): Point => [50 + radius * Math.sin(angle), 50 - radius * Math.cos(angle)];

const curve = (radius: number, from: number, to: number): Point[] => {
  const count = Math.max(1, Math.ceil(Math.abs(to - from) / STEP));
  return Array.from({ length: count + 1 }, (_, i) => at(radius, from + ((to - from) * i) / count));
};

const trace = (outer: number, inner: number, from: number, to: number, inset: number, whole: boolean): Point[] => {
  if (whole) return [...curve(outer, 0, TURN), ...(inner ? curve(inner, TURN, 0) : [])];
  const side = Math.asin(inset / outer);
  if (to - from <= side * 2) return [];
  const near = inner ? Math.asin(inset / inner) : Infinity;
  const tip = Math.min(inset / Math.sin((to - from) / 2), to - from > Math.PI ? inset * 3 : outer);
  return [
    ...curve(outer, from + side, to - side),
    ...(to - from > near * 2 ? curve(inner, to - near, from + near) : [at(Math.max(tip, inner), (from + to) / 2)]),
  ];
};

const polygon = (points: readonly Point[]): string =>
  points.length ? `polygon(evenodd,${points.map(([x, y]) => `${+x.toFixed(2)}% ${+y.toFixed(2)}%`).join(',')})` : '';

export function arcShape(
  isPie: boolean,
  from: number,
  to: number,
  { lift, thick, width = FULL }: ArcStyle = {},
): ArcShape {
  const whole = to - from > 0.9999;
  const outer = lift ? LIFTED : OUTER;
  const inner = isPie ? 0 : HOLE;
  const line = (thick ? THICK : LINE) * Math.min(2, Math.max(1, FULL / width));
  const [start, end] = [from * TURN, to * TURN];
  const inset = (by: number) => trace(outer - by, inner && inner + by, start, end, GAP + by, whole);
  const [border, middle, body] = [inset(0), inset(line / 2), inset(line)];
  const ring = border.length && body.length ? [...border, border[0]!, ...body, body[0]!] : border;
  return { fill: polygon(middle), edge: polygon(ring) };
}
