import { expect, test } from 'vitest';
import { jointRadius, lead, offset, outline, seatRadius, spring } from '../src/engine';
import type { CornerStyle } from '../src/engine';

type P = [number, number];

function trace(d: string, steps = 400): P[] {
  const out: P[] = [];
  let at: P = [0, 0];
  for (const m of d.matchAll(/([MLCAZ])([^MLCAZ]*)/g)) {
    const n = m[2]!.trim().split(/\s+/).map(Number);
    if (m[1] === 'M' || m[1] === 'L') {
      const to: P = [n[0]!, n[1]!];
      if (m[1] === 'L')
        for (let i = 1; i <= steps; i++)
          out.push([at[0] + ((to[0] - at[0]) * i) / steps, at[1] + ((to[1] - at[1]) * i) / steps]);
      at = to;
    } else if (m[1] === 'C') {
      const [a, b, c, e, x, y] = n as [number, number, number, number, number, number];
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        const q = 1 - t;
        const f = (p0: number, p1: number, p2: number, p3: number) =>
          q ** 3 * p0 + 3 * q * q * t * p1 + 3 * q * t * t * p2 + t ** 3 * p3;
        out.push([f(at[0], a, c, x), f(at[1], b, e, y)]);
      }
      at = [x, y];
    } else if (m[1] === 'A') {
      const to: P = [n[5]!, n[6]!];
      const [cx, cy] = arcCentre(at, to, n[0]!, n[4]!);
      const a0 = Math.atan2(at[1] - cy, at[0] - cx);
      let sweep = Math.atan2(to[1] - cy, to[0] - cx) - a0;
      if (n[4] && sweep < 0) sweep += 2 * Math.PI;
      if (!n[4] && sweep > 0) sweep -= 2 * Math.PI;
      for (let i = 1; i <= steps; i++)
        out.push([cx + n[0]! * Math.cos(a0 + (sweep * i) / steps), cy + n[0]! * Math.sin(a0 + (sweep * i) / steps)]);
      at = to;
    }
  }
  return out;
}

function arcCentre(a: P, b: P, r: number, sweep: number): P {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const L = Math.hypot(dx, dy);
  const h = Math.sqrt(Math.max(0, r * r - (L * L) / 4)) * (sweep ? 1 : -1);
  return [(a[0] + b[0]) / 2 - (dy / L) * h, (a[1] + b[1]) / 2 + (dx / L) * h];
}

const nearest = (p: P, line: P[]) => Math.min(...line.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1])));

function seam(corner: CornerStyle, r: number, gap: number) {
  const size = 200;
  const legOut = offset(r, gap, corner);
  const host = outline({
    W: size,
    H: size,
    corner,
    mouth: r,
    r: { tl: r, tr: r, br: r, bl: r },
    cut: { br: [100 + gap, 100 + gap, legOut, gap] },
  });
  const guest = outline({ W: 200, H: 200, x: 100, y: 100, corner, r: { tl: r, tr: r, br: r, bl: r } });
  const hostLine = trace(host);
  const guestLine = trace(guest);
  const facing = guestLine.filter(([x, y]) => x < 160 && y < 160);
  expect(facing.length).toBeGreaterThan(100);
  return { host, guest, widths: facing.map((p) => nearest(p, hostLine)) };
}

for (const [r, gap] of [
  [30, 10],
  [24, 12],
  [34, 12],
  [38, 14],
  [5, 12],
  [0, 9],
] as const) {
  test.each<CornerStyle>(['round', 'bevel', 'squircle'])(
    `%s seam is ${gap}px along its whole length, r ${r}`,
    (corner) => {
      const { widths } = seam(corner, r, gap);
      expect(Math.min(...widths)).toBeGreaterThan(gap - 0.05);
      expect(Math.max(...widths)).toBeLessThan(gap + 0.05);
    },
  );
}

test('round arcs of host and guest share one centre', () => {
  const { host, guest } = seam('round', 30, 10);
  const centre = (d: string, sweep: 0 | 1, r: string) => {
    const m = new RegExp(`([\\d.-]+) ([\\d.-]+)A${r} ${r} 0 0 ${sweep} ([\\d.-]+) ([\\d.-]+)`).exec(d)!;
    const [x0, y0, x1, y1] = m.slice(1).map(Number) as [number, number, number, number];
    return arcCentre([x0, y0], [x1, y1], Number(r), sweep);
  };
  const a = centre(host, 0, '40.00');
  const b = centre(guest, 1, '30.00');
  expect(a[0]).toBeCloseTo(b[0], 2);
  expect(a[1]).toBeCloseTo(b[1], 2);
  expect(a).toEqual([expect.closeTo(130, 2), expect.closeTo(130, 2)]);
});

test.each<CornerStyle>(['round', 'bevel', 'squircle'])('%s ring has an even width around cuts', (corner) => {
  const ring = 3;
  const base = {
    W: 200,
    H: 200,
    corner,
    mouth: 34,
    r: { tl: 34, tr: 34, br: 34, bl: 34 },
    cut: { br: [90, 90, offset(34, 12, corner), 12] as const },
  };
  const outer = trace(outline(base));
  const widths = trace(outline({ ...base, inset: ring }), 60).map((p) => nearest(p, outer));
  expect(Math.min(...widths)).toBeGreaterThan(ring - 0.05);
  expect(Math.max(...widths)).toBeLessThan((corner === 'bevel' ? ring / Math.cos(Math.PI / 8) : ring) + 0.05);
});

test('squircle ring thicker than its corner stays inside and even', () => {
  const base = { W: 80, H: 80, corner: 'squircle' as const, r: { tl: 8, tr: 8, br: 8, bl: 8 } };
  const outer = trace(outline(base));
  for (const inset of [4, 6, 7.5, 10]) {
    const d = outline({ ...base, inset });
    expect(d).not.toMatch(/NaN/);
    const inner = trace(d, 60);
    for (const [x, y] of inner) expect(Math.min(x, y, 80 - x, 80 - y)).toBeGreaterThan(inset - 0.05);
    expect(Math.min(...inner.map((p) => nearest(p, outer)))).toBeGreaterThan(inset - 0.06);
  }
});

test('radius rules', () => {
  expect(jointRadius(24, 12, 'equal')).toBe(24);
  expect(jointRadius(24, 12, 'gap')).toBe(12);
  expect(jointRadius(24, 12, 4)).toBe(4);
  expect(seatRadius(42, 14, 'concentric', 80, 60)).toBe(28);
  expect(seatRadius(12, 10, 'concentric', 80, 60)).toBe(6);
  expect(seatRadius(26, 14, 'round', 80, 60)).toBe(30);
});

test('lead makes the front edge stiffer than the back', () => {
  const a = spring(0);
  const b = spring(100);
  a.to = 50;
  b.to = 150;
  lead(a, b, 0.6);
  expect(b.k).toBeCloseTo(1.78);
  expect(a.k).toBeCloseTo(0.7);
});
