import { createHash } from 'node:crypto';
import { expect, test } from 'vitest';
import { CORNERS, advance, offset, outline, pack, spring } from '../src/index';
import type { Corner, Cuts, Item, OutlineCut, Size } from '../src/index';
import { CORNER_STYLES, LAYOUTS, random } from './helpers';
import saved from './saved/parity.json';

const mark = (v: string) => createHash('sha256').update(v).digest('hex').slice(0, 8);
const tuples = (cut: Cuts) =>
  CORNERS.map((corner) => {
    const size = cut[corner];
    return size ? [size.w, size.h] : null;
  });
const tidy = (d: string) => d.replaceAll('-0.00', '0.00');

test('5000 walls land exactly in their saved places', () => {
  const R = random(11);
  for (let k = 0; k < 5000; k++) {
    const layout = LAYOUTS[k % 5]!;
    const rows = 5 + R(2);
    const items: Item[] = [];
    for (let i = 0, n = 3 + R(12); i < n; i++) {
      const w = 1 + R(5);
      const h = 1 + R(5);
      const cut: { [C in Corner]?: Size } = {};
      if (w > 1 && h > 1 && R(2)) {
        cut[CORNERS[R(4)]!] = { w: 1 + R(w - 1), h: 1 + R(h - 1) };
        if (R(2)) items.push({ id: `s${i}`, w: 1, h: 1, cut: {}, slot: `t${i}` });
      }
      items.push({ id: `t${i}`, w, h, cut });
    }
    const cols = 1 + R(12);
    const fill = !!R(2);
    const now = pack(items, cols, { layout, rows, fill });
    const places = now.items.map((i) => [i.id, i.x, i.y, i.w, i.h, tuples(i.cut)]);
    const wall = JSON.stringify([now.cols, now.rows, places]);
    expect(mark(wall), `wall ${k}, ${layout}, ${cols} columns: ${wall}`).toBe(saved.walls[k]);
  }
});

test('outlines match the saved ones wherever the squircle seam is not involved', () => {
  const R = random(23);
  for (let k = 0; k < 3000; k++) {
    const corner = CORNER_STYLES[k % 3]!;
    const W = 60 + R(300);
    const H = 60 + R(300);
    const r = { tl: R(50), tr: R(50), br: R(50), bl: R(50) };
    const cut = R(2)
      ? { [CORNERS[R(4)]!]: [20 + R(W - 40), 20 + R(H - 40), offset(R(30), 12, corner)] as OutlineCut }
      : {};
    const spec = { W, H, r, cut, mouth: R(30), corner, inset: corner === 'squircle' ? 0 : R(4), x: R(10), y: R(10) };
    const d = tidy(outline(spec));
    expect(mark(d), `outline ${k}: ${d}`).toBe(saved.outlines[k]);
  }
});

test('springs move exactly as saved', () => {
  const a = spring(0);
  a.to = 320;
  for (const [moving, x] of saved.spring) {
    expect(advance(a, 1 / 60, 170, 0.76)).toBe(moving);
    expect(a.x).toBeCloseTo(x as number, 9);
  }
});
