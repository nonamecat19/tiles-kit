import { expect, test } from 'vitest';
import { CORNERS, advance, offset, outline, pack, spring } from '../src/pure';
import type { Cuts, Item, OutlineCut } from '../src/pure';
import { CORNER_STYLES, LAYOUTS, loadReference, random } from './helpers';

const K = loadReference();
const plain = <T>(v: T): T => JSON.parse(JSON.stringify(v));
const tidy = (d: string) => d.replaceAll('-0.00', '0.00');

test('5000 walls land exactly where the prototype puts them', () => {
  const R = random(11);
  for (let k = 0; k < 5000; k++) {
    const layout = LAYOUTS[k % 5]!;
    const rows = 5 + R(2);
    const items: Item[] = [];
    for (let i = 0, n = 3 + R(12); i < n; i++) {
      const w = 1 + R(5);
      const h = 1 + R(5);
      const cut: Cuts = {};
      if (w > 1 && h > 1 && R(2)) {
        cut[CORNERS[R(4)]!] = [1 + R(w - 1), 1 + R(h - 1)];
        if (R(2)) items.push({ id: `s${i}`, w: 1, h: 1, cut: {}, slot: `t${i}` });
      }
      items.push({ id: `t${i}`, w, h, cut });
    }
    const cols = 1 + R(12);
    const fill = !!R(2);
    const old = plain(items) as any[];
    const oldBoard = K.pack(old, cols, { layout, rows, fill });
    const now = pack(items, cols, { layout, rows, fill });
    const pick = (i: any) => ({ id: i.id, x: i.x, y: i.y, w: i.w, h: i.h, cut: plain(i.cut) });
    expect(now.items.map(pick), `${layout} ${cols}`).toEqual(old.map(pick));
    expect([now.cols, now.rows]).toEqual([oldBoard.cols, oldBoard.rows]);
  }
});

test('outlines match the prototype wherever the squircle seam is not involved', () => {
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
    expect(tidy(outline(spec))).toBe(tidy(K.outline(spec)));
  }
});

test('springs move exactly like the prototype', () => {
  const a = spring(0);
  const b = K.spring(0);
  a.to = b.to = 320;
  for (let i = 0; i < 120; i++) {
    expect(advance(a, 1 / 60, 170, 0.76)).toBe(K.advance(b, 1 / 60, 170, 0.76));
    expect(a.x).toBe(b.x);
  }
});
