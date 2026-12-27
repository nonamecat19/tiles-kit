import { expect, test } from 'vitest';
import { CORNERS, layouts, pack, sizeFor } from '../src/index';
import type { AreaGrid, Corner, Cuts, Item, Size, TileSize } from '../src/index';
import { LAYOUTS, check, letters, random } from './helpers';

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
    { id: 'a', w: 9, h: 3, cut: { br: { w: 8, h: 8 } } },
    { id: 'b', w: 1, h: 1, slot: 'a' },
  ]);
  for (const layout of LAYOUTS) check(pack(items, 4, { layout, fill: true, rows: 2 }), items);
});

test('rail trims cuts deeper than its rows', () => {
  const items: Item[] = [
    { id: 'a', w: 2, h: 5, cut: { br: { w: 1, h: 4 } } },
    { id: 's', w: 1, h: 1, slot: 'a' },
  ];
  const board = pack(items, 9, { layout: 'rail', rows: 2 });
  check(board, items);
  expect(board.items[1]).toMatchObject({ x: 1, y: 1, w: 1, h: 1, host: 'a' });
});

test('rows keeps guests that have no cut left', () => {
  const items: Item[] = [
    { id: 'a', w: 3, h: 2, cut: { br: { w: 1, h: 1 } } },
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
    { id: 'a', w: 2, h: 2, cut: { br: { w: 1, h: 1 } } },
    { id: 'y', w: 1, h: 1 },
    { id: 's', w: 1, h: 1, slot: 'a' },
  ];
  const board = pack(items, 3);
  check(board, items);
  const a = board.items[1]!;
  expect(board.at(a.x + 1, a.y + 1)).toBe('s');
});

test('areas rejects impossible plans with a clear message', () => {
  const run = (rows: string[], ids = ['a', 'b']) => runGrid(letters(rows), ids);
  const runGrid = (grid: AreaGrid, ids: string[]) =>
    pack(
      ids.map((id) => ({ id, w: 1, h: 1, area: id[0]! })),
      3,
      { layout: 'areas', areas: { 3: grid } },
    );
  expect(() => run(['aba', 'aaa'])).toThrow(/area "a" must be a rectangle/);
  expect(() => run(['ab', 'ba'])).toThrow(/area "a" must be a rectangle/);
  expect(() => run(['aab', 'aa'])).toThrow('tiles-kit: areas row 2 has 2 cells, expected 3');
  expect(() => run(['aab'], ['a', 'a2'])).toThrow(/both claim the area "a"/);
  expect(() => run([])).toThrow(
    'tiles-kit: layout "areas" needs a grid, for example { 4: [["clock", "clock", "mail", null]] }',
  );
  expect(run(['aa'], ['a', 'b']).missing).toEqual(['b']);
  const row = 'tiles-kit: areas row 1 must be an array of names, for example { 4: [["clock", "clock", "mail", null]] }';
  expect(() => runGrid(['aab'] as unknown as AreaGrid, ['a', 'b'])).toThrow(row);
  expect(() => runGrid('aab' as unknown as AreaGrid, ['a', 'b'])).toThrow(/needs a grid/);
});

test('areas picks the widest plan that fits', () => {
  const areas = { 12: letters(['aab', 'aac']), 4: letters(['aaaa']) };
  const items = [{ id: 'a', w: 1, h: 1, area: 'a' }];
  expect(pack(items, 8, { layout: 'areas', areas }).cols).toBe(4);
  expect(pack(items, 12, { layout: 'areas', areas }).cols).toBe(3);
  expect(pack(items, 2, { layout: 'areas', areas }).cols).toBe(4);
});

test('a cell names an area or, without one, the id of a tile, and null stays empty', () => {
  const items: Item[] = [
    { id: 'clock', w: 1, h: 1 },
    { id: 'mail', w: 1, h: 1, area: 'side' },
    { id: 'late', w: 1, h: 1 },
  ];
  const areas = {
    3: [
      ['clock', 'clock', 'side'],
      ['clock', null, 'nobody'],
    ],
  };
  const board = pack(items, 3, { layout: 'areas', areas });
  expect(board.items).toEqual([
    { id: 'clock', x: 0, y: 0, w: 2, h: 2, cut: { br: { w: 1, h: 1 } } },
    { id: 'mail', x: 2, y: 0, w: 1, h: 1, cut: {} },
  ]);
  expect(board.missing).toEqual(['late']);
  expect([board.at(1, 1), board.at(2, 1)]).toEqual([undefined, undefined]);
});

test('sizeFor takes the smallest limit that holds the columns', () => {
  const size = { w: 6, h: 3, upTo: { 8: { w: 5, h: 2 }, 4: { w: 4, h: 2 } } };
  expect(sizeFor(size, 12)).toEqual({ w: 6, h: 3 });
  expect(sizeFor(size, 8)).toEqual({ w: 5, h: 2 });
  expect(sizeFor(size, 3)).toEqual({ w: 4, h: 2 });
  expect(sizeFor({ w: 2, h: 1 }, 4)).toEqual({ w: 2, h: 1 });
  expect(sizeFor(undefined, 4)).toEqual({ w: 1, h: 1 });
});

test('sizeFor answers 1 by 1 for a wrong size and skips wrong steps', () => {
  for (const wrong of [null, '3x2', [3, 2], {}, { w: 3 }, { w: 2.5, h: 2 }, { w: 0, h: 1 }, { w: '3', h: 2 }])
    expect(sizeFor(wrong as unknown as TileSize, 4)).toEqual({ w: 1, h: 1 });
  const steps = { 4: '2x2', 6: { w: 3, h: 0 }, small: { w: 9, h: 9 }, 8: { w: 5, h: 2 } };
  expect(sizeFor({ w: 6, h: 3, upTo: steps } as unknown as TileSize, 3)).toEqual({ w: 5, h: 2 });
  expect(sizeFor({ w: 6, h: 3, upTo: steps } as unknown as TileSize, 9)).toEqual({ w: 6, h: 3 });
});

test('guests take the corners in the order tl, tr, br, bl, whatever the order of the keys', () => {
  const one = { w: 1, h: 1 };
  const place = (cut: Cuts) =>
    pack(
      [
        { id: 'a', w: 4, h: 4, cut },
        { id: 'first', ...one, slot: 'a' },
        { id: 'second', ...one, slot: 'a' },
      ],
      4,
    ).items.map(({ x, y }) => [x, y]);
  const corners = [
    [0, 0],
    [0, 0],
    [3, 3],
  ];
  expect(place({ br: one, tl: one })).toEqual(corners);
  expect(place({ tl: one, br: one })).toEqual(corners);
});

test.each([...LAYOUTS])('%s: 1500 random walls with any cuts and chained slots', (layout) => {
  const R = random(101 + LAYOUTS.indexOf(layout));
  let hosted = 0;
  for (let k = 0; k < 1500; k++) {
    const items = Array.from({ length: 3 + R(12) }, (_, i): Item => {
      const cut: { [C in Corner]?: Size } = {};
      for (let n = R(4); n > 0; n--) cut[CORNERS[R(4)]!] = { w: 1 + R(5), h: 1 + R(5) };
      return { id: `t${i}`, w: 1 + R(7), h: 1 + R(6), cut, slot: R(2) ? `t${R(8)}` : undefined };
    });
    const board = pack(items, 1 + R(12), { layout, rows: 1 + R(5), fill: !!R(2) });
    check(board, items);
    hosted += board.items.filter((i) => i.host).length;
  }
  expect(hosted).toBeGreaterThan(1000);
});
