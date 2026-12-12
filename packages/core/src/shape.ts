import type { Corner, CornerStyle, Joint, Seat } from './types';

export type OutlineCut = readonly [w: number, h: number, leg: number, seam?: number];

export interface OutlineSpec {
  W: number;
  H: number;
  r: Record<Corner, number>;
  cut?: Partial<Record<Corner, OutlineCut>>;
  mouth?: number;
  corner?: CornerStyle;
  inset?: number;
  x?: number;
  y?: number;
}

interface Vertex {
  x: number;
  y: number;
  leg: number;
  concave: boolean;
  seam: number;
}

const BEVEL = 2 - Math.SQRT2;
const HANDLE = 0.3;
const HALF_STEPS = 2;

export const offset = (r: number, gap: number, corner: CornerStyle = 'round'): number =>
  r + (corner === 'bevel' ? gap * BEVEL : gap);

export function jointRadius(R: number, gap: number, joint: Joint): number {
  if (joint === 'gap') return Math.min(R, gap);
  return typeof joint === 'number' ? Math.min(R, joint) : R;
}

export const seatRadius = (R: number, inset: number, seat: Seat, W: number, H: number): number =>
  seat === 'round' ? Math.min(W, H) / 2 : Math.max(R - inset, Math.min(R, 6));

function vertices(s: OutlineSpec): Vertex[] {
  const { W, H, r, cut = {}, mouth = 0 } = s;
  const convex = (x: number, y: number, leg: number): Vertex => ({ x, y, leg, concave: false, seam: 0 });
  const corner = (
    key: Corner,
    x: number,
    y: number,
    build: (w: number, h: number) => [Vertex, [number, number], Vertex],
  ) => {
    const c = cut[key];
    if (!c || c[0] <= 0.5 || c[1] <= 0.5) return [convex(x, y, r[key])];
    const [before, [ix, iy], after] = build(c[0], c[1]);
    return [before, { x: ix, y: iy, leg: c[2], concave: true, seam: c[3] ?? 0 }, after];
  };
  return [
    ...corner('tl', 0, 0, (w, h) => [convex(0, h, mouth), [w, h], convex(w, 0, mouth)]),
    ...corner('tr', W, 0, (w, h) => [convex(W - w, 0, mouth), [W - w, h], convex(W, h, mouth)]),
    ...corner('br', W, H, (w, h) => [convex(W, H - h, mouth), [W - w, H - h], convex(W - w, H, mouth)]),
    ...corner('bl', 0, H, (w, h) => [convex(w, H, mouth), [w, H - h], convex(0, H - h, mouth)]),
  ];
}

interface Curve {
  a: number;
  c: number;
  da: number;
  dc: number;
}

function parallel(r: number, d: number, u: number): Curve {
  const q = 1 - u;
  const a = q * q * q + 3 * q * q * u * HANDLE;
  const c = u * u * u + 3 * u * u * q * HANDLE;
  const da = 3 * (q * q * (HANDLE - 1) - 2 * q * u * HANDLE);
  const dc = 3 * (u * u * (1 - HANDLE) + 2 * q * u * HANDLE);
  const dda = 6 * (q * (1 - 2 * HANDLE) + u * HANDLE);
  const ddc = 6 * (u * (1 - 2 * HANDLE) + q * HANDLE);
  const speed = Math.hypot(da, dc);
  const turn = Math.abs(da * ddc - dc * dda) / (speed * speed);
  const scale = r + (d * turn) / speed;
  return { a: r * a + d - (d * dc) / speed, c: r * c + d + (d * da) / speed, da: da * scale, dc: dc * scale };
}

function meeting(r: number, d: number): number {
  if (d >= 0) return 0.5;
  let last = 0;
  for (let i = 1; i <= 32; i++) {
    const u = i / 64;
    const p = parallel(r, d, u);
    if (p.a < p.c - 1e-9) {
      let lo = last;
      let hi = u;
      for (let n = 0; n < 24; n++) {
        const mid = (lo + hi) / 2;
        const m = parallel(r, d, mid);
        if (m.a < m.c) hi = mid;
        else lo = mid;
      }
      return lo;
    }
    last = u;
  }
  return 0.5;
}

interface Knots {
  r: number;
  d: number;
  h: number;
  at: Curve[];
}

let lastKnots: Knots | undefined;

function knotsFor(r: number, d: number): Knots {
  if (lastKnots?.r === r && lastKnots.d === d) return lastKnots;
  const h = meeting(r, d) / HALF_STEPS;
  lastKnots = { r, d, h, at: Array.from({ length: HALF_STEPS + 1 }, (_, i) => parallel(r, d, i * h)) };
  return lastKnots;
}

function softCorner(r: number, d: number, at: (a: number, c: number) => string): string {
  if (Math.abs(d) < 0.005) return `C${at(r * HANDLE, 0)} ${at(0, r * HANDLE)} ${at(0, r)}`;
  const { h, at: knots } = knotsFor(r, d);
  let out = '';
  for (let i = 0; i < HALF_STEPS; i++) {
    const p = knots[i]!;
    const q = knots[i + 1]!;
    out += `C${at(p.a + (p.da * h) / 3, p.c + (p.dc * h) / 3)} ${at(q.a - (q.da * h) / 3, q.c - (q.dc * h) / 3)} ${at(q.a, q.c)}`;
  }
  for (let i = HALF_STEPS; i > 0; i--) {
    const p = knots[i]!;
    const q = knots[i - 1]!;
    out += `C${at(p.c - (p.dc * h) / 3, p.a - (p.da * h) / 3)} ${at(q.c + (q.dc * h) / 3, q.a + (q.da * h) / 3)} ${at(q.c, q.a)}`;
  }
  return out;
}

interface Side {
  x: number;
  y: number;
  length: number;
}

interface Skeleton {
  points: Vertex[];
  sides: Side[];
  legs: number[];
}

function skeleton(s: OutlineSpec): Skeleton {
  const points = vertices(s);
  const n = points.length;
  const sides = points.map((p, i): Side => {
    const q = points[(i + 1) % n]!;
    const dx = q.x - p.x;
    const dy = q.y - p.y;
    const length = Math.hypot(dx, dy) || 1;
    return { x: dx / length, y: dy / length, length };
  });
  const squeeze = new Array<number>(n).fill(1);
  sides.forEach((side, i) => {
    const j = (i + 1) % n;
    const sum = points[i]!.leg + points[j]!.leg;
    if (sum <= side.length) return;
    squeeze[i] = Math.min(squeeze[i]!, side.length / sum);
    squeeze[j] = Math.min(squeeze[j]!, side.length / sum);
  });
  return { points, sides, legs: points.map((p, i) => p.leg * squeeze[i]!) };
}

function write({ points, sides, legs }: Skeleton, corner: CornerStyle, inset: number, x: number, y: number): string {
  const shift = corner === 'bevel' ? inset * BEVEL : inset;
  let out = '';
  points.forEach((p, i) => {
    const e = sides[(i || sides.length) - 1]!;
    const b = sides[i]!;
    const px = x + p.x + (-e.y - b.y) * inset;
    const py = y + p.y + (e.x + b.x) * inset;
    const at = (a: number, c: number) =>
      `${(px - e.x * a + b.x * c).toFixed(2)} ${(py - e.y * a + b.y * c).toFixed(2)}`;
    const full = legs[i]!;
    const leg = Math.max(0, full + (p.concave ? shift : -shift));
    out += (i ? 'L' : 'M') + at(leg, 0);
    if (leg < 0.05) return;
    if (corner === 'bevel') {
      out += `L${at(0, leg)}`;
    } else if (corner === 'squircle') {
      const seam = Math.min(p.seam, full);
      out += softCorner(full - seam, p.concave ? seam + inset : -inset, at);
    } else {
      out += `A${leg.toFixed(2)} ${leg.toFixed(2)} 0 0 ${p.concave ? 0 : 1} ${at(0, leg)}`;
    }
  });
  return `${out}Z`;
}

export const outline = (s: OutlineSpec): string =>
  write(skeleton(s), s.corner ?? 'round', s.inset ?? 0, s.x ?? 0, s.y ?? 0);

export function outlineWithRing(s: OutlineSpec, ring: number): { path: string; ring: string } {
  const { corner = 'round', inset = 0, x = 0, y = 0 } = s;
  const bones = skeleton(s);
  const path = write(bones, corner, inset, x, y);
  return { path, ring: ring > 0 ? path + write(bones, corner, inset + ring, x, y) : '' };
}
