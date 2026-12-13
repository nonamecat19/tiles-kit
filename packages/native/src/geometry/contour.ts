import { offset } from './radii';
import type { CornerStyle } from '../settings';

export type Geometry = number[];

export const GEOMETRY_RADII = 3;
export const GEOMETRY_CUTS = 7;

export interface Vertex {
  x: number;
  y: number;
  leg: number;
  concave: boolean;
  seam: number;
  ux: number;
  uy: number;
  length: number;
  squeeze: number;
}

interface Knot {
  a: number;
  c: number;
  da: number;
  dc: number;
}

const HANDLE = 0.3;
const HALF_STEPS = 2;

function vertex(x: number, y: number, leg: number, concave: boolean, seam: number): Vertex {
  return { x, y, leg, concave, seam, ux: 0, uy: 0, length: 1, squeeze: 1 };
}

export function contour(geometry: Geometry): Vertex[] {
  const W = geometry[0]!;
  const H = geometry[1]!;
  const mouth = geometry[2]!;
  const out: Vertex[] = [];
  for (let i = 0; i < 4; i++) {
    const right = i === 1 || i === 2;
    const bottom = i > 1;
    const x = right ? W : 0;
    const y = bottom ? H : 0;
    const at = GEOMETRY_CUTS + i * 4;
    const w = geometry[at]!;
    const h = geometry[at + 1]!;
    if (w <= 0.5 || h <= 0.5) {
      out.push(vertex(x, y, geometry[GEOMETRY_RADII + i]!, false, 0));
      continue;
    }
    const ix = right ? W - w : w;
    const iy = bottom ? H - h : h;
    const inner = vertex(ix, iy, geometry[at + 2]!, true, geometry[at + 3]!);
    const beside = vertex(x, iy, mouth, false, 0);
    const across = vertex(ix, y, mouth, false, 0);
    if (i % 2) out.push(across, inner, beside);
    else out.push(beside, inner, across);
  }
  const n = out.length;
  for (let i = 0; i < n; i++) {
    const p = out[i]!;
    const q = out[(i + 1) % n]!;
    const dx = q.x - p.x;
    const dy = q.y - p.y;
    p.length = Math.hypot(dx, dy) || 1;
    p.ux = dx / p.length;
    p.uy = dy / p.length;
    const sum = p.leg + q.leg;
    if (sum <= p.length) continue;
    p.squeeze = Math.min(p.squeeze, p.length / sum);
    q.squeeze = Math.min(q.squeeze, p.length / sum);
  }
  return out;
}

function parallel(r: number, d: number, u: number): Knot {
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

function point(px: number, py: number, before: Vertex, after: Vertex, a: number, c: number): string {
  return `${(px - before.ux * a + after.ux * c).toFixed(2)} ${(py - before.uy * a + after.uy * c).toFixed(2)}`;
}

function softCorner(px: number, py: number, before: Vertex, after: Vertex, r: number, d: number): string {
  if (Math.abs(d) < 0.005) {
    const from = point(px, py, before, after, r * HANDLE, 0);
    const to = point(px, py, before, after, 0, r * HANDLE);
    return `C${from} ${to} ${point(px, py, before, after, 0, r)}`;
  }
  const h = meeting(r, d) / HALF_STEPS;
  const knots: Knot[] = [];
  for (let i = 0; i <= HALF_STEPS; i++) knots.push(parallel(r, d, i * h));
  let out = '';
  for (let i = 0; i < HALF_STEPS; i++) {
    const p = knots[i]!;
    const q = knots[i + 1]!;
    out += `C${point(px, py, before, after, p.a + (p.da * h) / 3, p.c + (p.dc * h) / 3)}`;
    out += ` ${point(px, py, before, after, q.a - (q.da * h) / 3, q.c - (q.dc * h) / 3)}`;
    out += ` ${point(px, py, before, after, q.a, q.c)}`;
  }
  for (let i = HALF_STEPS; i > 0; i--) {
    const p = knots[i]!;
    const q = knots[i - 1]!;
    out += `C${point(px, py, before, after, p.c - (p.dc * h) / 3, p.a - (p.da * h) / 3)}`;
    out += ` ${point(px, py, before, after, q.c + (q.dc * h) / 3, q.a + (q.da * h) / 3)}`;
    out += ` ${point(px, py, before, after, q.c, q.a)}`;
  }
  return out;
}

export function trace(vertices: readonly Vertex[], corner: CornerStyle, inset: number, x: number, y: number): string {
  const n = vertices.length;
  const shift = offset(0, inset, corner);
  let before = vertices[n - 1]!;
  let out = '';
  for (let i = 0; i < n; i++) {
    const p = vertices[i]!;
    const px = x + p.x + (-before.uy - p.uy) * inset;
    const py = y + p.y + (before.ux + p.ux) * inset;
    const full = p.leg * p.squeeze;
    const leg = Math.max(0, full + (p.concave ? shift : -shift));
    out += (i ? 'L' : 'M') + point(px, py, before, p, leg, 0);
    if (leg >= 0.05) {
      if (corner === 'bevel') {
        out += `L${point(px, py, before, p, 0, leg)}`;
      } else if (corner === 'squircle') {
        const seam = Math.min(p.seam, full);
        out += softCorner(px, py, before, p, full - seam, p.concave ? seam + inset : -inset);
      } else {
        const radius = leg.toFixed(2);
        out += `A${radius} ${radius} 0 0 ${p.concave ? 0 : 1} ${point(px, py, before, p, 0, leg)}`;
      }
    }
    before = p;
  }
  return `${out}Z`;
}
