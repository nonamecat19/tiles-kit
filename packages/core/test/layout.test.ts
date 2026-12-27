import { expect, test } from 'vitest';
import { CORNERS, layouts, pack, sizeFor } from '../src/engine';
import type { AreaGrid, Corner, Item, Size, TileSize } from '../src/engine';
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
  const run = (rows: AreaGrid, ids = ['a', 'b']) =>
    pack(
      ids.map((id) => ({ id, w: 1, h: 1, area: id[0]! })),
      3,
      { layout: 'areas', areas: { 3: rows } },
    );
  expect(() =>
    run([
      ['a', 'b', 'a'],
      ['a', 'a', 'a'],
    ]),
  ).toThrow(/area "a" must be a rectangle/);
  expect(() =>
    run([
      ['a', 'b'],
      ['b', 'a'],
    ]),
  ).toThrow(/area "a" must be a rectangle/);
  expect(() =>
    run([
      ['a', 'a', 'b'],
      ['a', 'a'],
    ]),
  ).toThrow(/areas row 2 has 2 cells, expected 3/);
  expect(() => run([['a', 'a', 'b']], ['a', 'a2'])).toThrow(/both claim the area "a"/);
  expect(() => run([])).toThrow(/needs a grid/);
  expect(run([['a', 'a']], ['a', 'b']).missing).toEqual(['b']);
});

test('areas picks the widest plan that fits', () => {
  const areas = {
    12: [
      ['a', 'a', 'b'],
      ['a', 'a', 'c'],
    ],
    4: [['a', 'a', 'a', 'a']],
  };
  const items = [{ id: 'a', w: 1, h: 1, area: 'a' }];
  expect(pack(items, 8, { layout: 'areas', areas }).cols).toBe(4);
  expect(pack(items, 12, { layout: 'areas', areas }).cols).toBe(3);
  expect(pack(items, 2, { layout: 'areas', areas }).cols).toBe(4);
});

test('the smallest limit that is at least the column count gives the size', () => {
  const size: TileSize = { w: 6, h: 3, upTo: { 8: { w: 5, h: 2 }, 4: { w: 4, h: 2 } } };
  expect([12, 9, 8, 5, 4, 3].map((cols) => sizeFor(size, cols))).toEqual([
    { w: 6, h: 3 },
    { w: 6, h: 3 },
    { w: 5, h: 2 },
    { w: 5, h: 2 },
    { w: 4, h: 2 },
    { w: 4, h: 2 },
  ]);
});

test('sizeFor never throws and falls back to 1 by 1', () => {
  const one = { w: 1, h: 1 };
  const wrong: unknown[] = [
    undefined,
    null,
    '3x2',
    5,
    [3, 2],
    { w: 2 },
    { w: 0, h: 1 },
    { w: 2.5, h: 2 },
    { w: NaN, h: 1 },
  ];
  for (const size of wrong) expect(sizeFor(size as TileSize, 4)).toEqual(one);
  const steps = { w: 3, h: 2, upTo: { 4: { w: 0, h: 1 }, x: { w: 9, h: 9 }, 6: { w: 2, h: 2 } } };
  expect(sizeFor(steps as TileSize, 4)).toEqual({ w: 2, h: 2 });
  expect(sizeFor({ w: 0, h: 0, upTo: { 4: { w: 2, h: 1 } } }, 4)).toEqual({ w: 2, h: 1 });
});

test('the key order of cuts does not decide which guest gets which corner', () => {
  const one = { w: 1, h: 1 };
  const place = (cut: Item['cut']) =>
    pack(
      [
        { id: 'h', w: 4, h: 3, cut },
        { id: 'a', w: 1, h: 1, slot: 'h' },
        { id: 'b', w: 1, h: 1, slot: 'h' },
      ],
      4,
    ).items.map(({ id, x, y }) => [id, x, y]);
  expect(place({ tl: one, br: one })).toEqual([
    ['h', 0, 0],
    ['a', 0, 0],
    ['b', 3, 2],
  ]);
  expect(place({ br: one, tl: one })).toEqual(place({ tl: one, br: one }));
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

test('areas go by area name or id, and null or an unknown name stays empty', () => {
  const areas = {
    3: [
      ['clock', 'clock', null],
      ['clock', 'clock', 'post'],
      ['ghost', null, 'post'],
    ],
  };
  const items: Item[] = [
    { id: 'clock', w: 1, h: 1 },
    { id: 'mail', w: 1, h: 1, area: 'post' },
    { id: 'post', w: 1, h: 1, area: 'elsewhere' },
  ];
  const board = pack(items, 3, { layout: 'areas', areas });
  expect(board.items.map(({ id, x, y, w, h }) => [id, x, y, w, h])).toEqual([
    ['clock', 0, 0, 2, 2],
    ['mail', 2, 1, 1, 2],
  ]);
  expect(board.missing).toEqual(['post']);
  expect([board.at(2, 0), board.at(0, 2), board.rows]).toEqual([undefined, undefined, 3]);
});

test('an area error names the tiles and a row given as text is refused', () => {
  const run = (rows: unknown, items: Item[]) => () =>
    pack(items, 3, { layout: 'areas', areas: { 3: rows as AreaGrid } });
  const a: Item = { id: 'a', w: 1, h: 1 };
  expect(run(['aab'], [a])).toThrow(
    'tiles-kit: areas row 1 must be an array of names, for example { 4: [["clock", "clock", "mail", null]] }',
  );
  expect(run('aab', [a])).toThrow(/needs a grid/);
  expect(run([['a', 'a'], 'aa'], [a])).toThrow(/areas row 2 must be an array/);
  expect(run([['a']], [a, { ...a, id: 'b', area: 'a' }])).toThrow(expect.objectContaining({ tiles: ['a', 'b'] }));
});
