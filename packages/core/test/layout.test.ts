import { expect, test } from 'vitest';
import { CORNERS, layouts, pack, parseAreas, parseBreaks, parseSize } from '../src/pure';
import type { Cuts, Item } from '../src/pure';
import { LAYOUTS, check, random } from './helpers';

test.each(LAYOUTS)('%s accepts a tile wider than the wall', (layout) => {
  const items = [
    { id: 'a', w: 9, h: 1 },
    { id: 'b', w: 2, h: 2 },
  ];
  check(layouts[layout](items, 4), items);
});

test.each(LAYOUTS)('%s survives broken numbers', (layout) => {
  const items = [
    { id: 'a', w: NaN, h: 0 },
    { id: 'b', w: Infinity, h: -2 },
    { id: 'c', w: 1.7, h: 1 },
  ];
  check(layouts[layout](items, 0), items);
});

test('pack leaves its input untouched', () => {
  const deep = <T>(v: T): T => {
    if (v && typeof v === 'object') Object.values(v).forEach(deep);
    return Object.freeze(v);
  };
  const items = deep<Item[]>([
    { id: 'a', w: 9, h: 3, cut: { br: [8, 8] } },
    { id: 'b', w: 1, h: 1, slot: 'a' },
  ]);
  for (const layout of LAYOUTS) check(pack(items, 4, { layout, fill: true, rows: 2 }), items);
});

test('rail trims cuts deeper than its rows', () => {
  const items: Item[] = [
    { id: 'a', w: 2, h: 5, cut: { br: [1, 4] } },
    { id: 's', w: 1, h: 1, slot: 'a' },
  ];
  const board = pack(items, 9, { layout: 'rail', rows: 2 });
  check(board, items);
  expect(board.items[1]).toMatchObject({ x: 1, y: 1, w: 1, h: 1, host: 'a' });
});

test('rows keeps guests that have no cut left', () => {
  const items: Item[] = [
    { id: 'a', w: 3, h: 2, cut: { br: [1, 1] } },
    { id: 's1', w: 1, h: 1, slot: 'a' },
    { id: 's2', w: 1, h: 1, slot: 'a' },
  ];
  const board = pack(items, 4, { layout: 'rows' });
  check(board, items);
  expect(board.items.map((i) => i.host)).toEqual([undefined, 'a', undefined]);
});

test('a reserved cut is never taken by a stranger', () => {
  const items: Item[] = [
    { id: 'x', w: 1, h: 1 },
    { id: 'a', w: 2, h: 2, cut: { br: [1, 1] } },
    { id: 'y', w: 1, h: 1 },
    { id: 's', w: 1, h: 1, slot: 'a' },
  ];
  const board = pack(items, 3);
  check(board, items);
  const a = board.items[1]!;
  expect(board.at(a.x + 1, a.y + 1)).toBe('s');
});

test('areas rejects impossible plans with a clear message', () => {
  const run = (rows: string[], ids = ['a', 'b']) =>
    pack(
      ids.map((id) => ({ id, w: 1, h: 1, area: id[0]! })),
      3,
      { layout: 'areas', areas: { 3: rows } },
    );
  expect(() => run(['aba', 'aaa'])).toThrow(/area "a" must be a rectangle/);
  expect(() => run(['ab', 'ba'])).toThrow(/area "a" must be a rectangle/);
  expect(() => run(['aab', 'aa'])).toThrow(/same length/);
  expect(() => run(['aab'], ['a', 'a2'])).toThrow(/both claim the area "a"/);
  expect(() => run([])).toThrow(/non-empty plan/);
  expect(run(['aa'], ['a', 'b']).missing).toEqual(['b']);
});

test('areas picks the widest plan that fits', () => {
  const areas = parseAreas('12:aab|aac;4:aaaa');
  const items = [{ id: 'a', w: 1, h: 1, area: 'a' }];
  expect(pack(items, 8, { layout: 'areas', areas }).cols).toBe(4);
  expect(pack(items, 12, { layout: 'areas', areas }).cols).toBe(3);
  expect(pack(items, 2, { layout: 'areas', areas }).cols).toBe(4);
});

test('parsers', () => {
  expect(parseSize('6x3 8:5x2 4:4x2', 12)).toEqual([6, 3]);
  expect(parseSize('6x3 8:5x2 4:4x2', 8)).toEqual([5, 2]);
  expect(parseSize('6x3 8:5x2 4:4x2', 3)).toEqual([4, 2]);
  expect(parseSize(undefined, 4)).toEqual([1, 1]);
  expect(parseBreaks('0:2, 600:4')).toEqual({ 0: 2, 600: 4 });
});

test.each([...LAYOUTS])('%s: 1500 random walls with any cuts and chained slots', (layout) => {
  const R = random(101 + LAYOUTS.indexOf(layout));
  let hosted = 0;
  for (let k = 0; k < 1500; k++) {
    const items = Array.from({ length: 3 + R(12) }, (_, i): Item => {
      const cut: Cuts = {};
      for (let n = R(4); n > 0; n--) cut[CORNERS[R(4)]!] = [1 + R(5), 1 + R(5)];
      return { id: `t${i}`, w: 1 + R(7), h: 1 + R(6), cut, slot: R(2) ? `t${R(8)}` : undefined };
    });
    const board = pack(items, 1 + R(12), { layout, rows: 1 + R(5), fill: !!R(2) });
    check(board, items);
    hosted += board.items.filter((i) => i.host).length;
  }
  expect(hosted).toBeGreaterThan(1000);
});
