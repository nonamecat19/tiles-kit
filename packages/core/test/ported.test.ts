import { expect, test } from 'vitest';
import { advance, offset, outline, pack, sizeFor, spring } from '../src/engine';
import type { Cuts, Item, TileSize } from '../src/engine';
import { LAYOUTS, check, random } from './helpers';
import plainSizes from './saved/plain-sizes.json';

const DEMO: [id: string, w: number, h: number, cut?: Cuts | undefined, slot?: string][] = [
  ['clock', 6, 3, { br: { w: 2, h: 1 } }],
  ['date', 2, 1, undefined, 'clock'],
  ['mail', 2, 3, { br: { w: 1, h: 1 } }],
  ['new', 1, 1, undefined, 'mail'],
  ['sky', 4, 3],
  ['music', 5, 2, { br: { w: 1, h: 1 } }],
  ['play', 1, 1, undefined, 'music'],
  ['cpu', 3, 2],
  ['tasks', 4, 3, { br: { w: 1, h: 1 } }],
  ['add', 1, 1, undefined, 'tasks'],
  ['theme', 3, 2],
  ['build', 5, 3],
  ['vol', 4, 2],
  ['edit', 3, 1],
];
const demo = (): Item[] => DEMO.map(([id, w, h, cut, slot]) => ({ id, w, h, cut, slot }));

for (const layout of LAYOUTS) {
  for (const cols of [4, 6, 8, 12, 16]) {
    test(`${layout} ${cols}: no overlap`, () => {
      const items = demo();
      check(pack(items, cols, { layout, rows: 4 }), items);
    });
  }
}

for (const cols of [4, 6, 8, 12]) {
  test(`fill ${cols}`, () => {
    const items = demo();
    check(pack(items, cols, { fill: true }), items);
  });
}

test('12 cols fills 8 rows exactly', () => {
  const items = demo();
  const board = pack(items, 12);
  expect(check(board, items).size).toBe(96);
  expect(board.rows).toBe(8);
});

test('areas derive cuts', () => {
  const items = [
    { id: 'a', area: 'a', w: 1, h: 1 },
    { id: 'b', area: 'b', w: 1, h: 1 },
  ];
  const board = pack(items, 3, {
    layout: 'areas',
    areas: {
      3: [
        ['a', 'a', 'a'],
        ['a', 'a', 'b'],
      ],
    },
  });
  expect(board.items[0]!.cut).toEqual({ br: { w: 1, h: 1 } });
});

test('concave arc is concentric with the neighbour', () => {
  const c = offset(30, 10, 'round');
  expect(c).toBe(40);
  const d = outline({ W: 210, H: 210, r: { tl: 30, tr: 30, br: 0, bl: 30 }, mouth: 30, cut: { br: [110, 110, c] } });
  expect(d).toMatch(/A40\.00 40\.00 0 0 0/);
  expect(100 + c).toBe(110 + 30);
});

test('radii never exceed the edge', () => {
  const d = outline({ W: 100, H: 20, r: { tl: 50, tr: 50, br: 50, bl: 50 } });
  expect(d).not.toMatch(/NaN/);
  expect(d).toMatch(/A10\.00/);
});

test('bevel keeps the perpendicular gap', () => {
  const b = 30;
  const g = 12;
  expect((g * 2 + b - offset(b, g, 'bevel')) / Math.SQRT2).toBeCloseTo(g, 9);
});

test('spring settles on target', () => {
  const s = spring(0);
  s.to = 100;
  let n = 0;
  while (advance(s, 0.016, 180, 0.82) && n < 400) n++;
  expect(s.x).toBe(100);
  expect(n).toBeLessThan(90);
});

test('random walls never overlap', () => {
  const R = random(7);
  for (let k = 0; k < 1500; k++) {
    const items: Item[] = [];
    const n = 4 + R(12);
    for (let i = 0; i < n; i++) {
      const w = 1 + R(5);
      const h = 1 + R(4);
      const item: Item = { id: `t${i}`, w, h, cut: {} };
      if (w > 1 && h > 1 && R(2)) {
        item.cut = { [['tl', 'tr', 'br', 'bl'][R(4)]!]: { w: 1 + R(w - 1), h: 1 + R(h - 1) } };
        if (R(2)) items.push({ id: `s${i}`, w: 1, h: 1, cut: {}, slot: `t${i}` });
      }
      items.push(item);
    }
    const cols = 2 + R(11);
    check(pack(items, cols, { layout: LAYOUTS[R(5)]!, rows: 3 + R(3), fill: !!R(2) }), items);
  }
});

test('plain sizes fill every breakpoint', () => {
  for (const cols of [4, 6, 8, 12]) {
    const items = Object.entries(plainSizes as Record<string, TileSize>).map(([id, size]): Item => ({
      id,
      ...sizeFor(size, cols),
    }));
    const board = pack(items, cols);
    expect(check(board, items).size, `cols ${cols}`).toBe(cols * board.rows);
  }
});
