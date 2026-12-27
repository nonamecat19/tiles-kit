import { expect, test } from 'vitest';
import type { Tiles } from '../src/index';
import { readTile } from '../src/wall/tiles';

const size = (w: number, h: number) => ({ w, h });

function read(data: Record<string, string>, tiles?: unknown) {
  const said: string[] = [];
  const tile = readTile({ tile: 'clock', ...data }, tiles as Tiles, ({ id, message }) =>
    said.push(`${id}: ${message}`),
  );
  return { ...tile, said: said.map((text) => text.replace('clock: tiles-kit: tile "clock" has ', '')) };
}

test('attributes give a size and one cut', () => {
  expect(read({ w: '3', h: '2' })).toMatchObject({ size: size(3, 2), cut: undefined, said: [] });
  expect(read({ h: '2' }).size).toEqual(size(1, 2));
  expect(read({}).size).toBeUndefined();
  expect(read({ cut: 'br', cutW: '2' }).cut).toEqual({ br: size(2, 1) });
  expect(read({ slot: 'mail', area: 'top' })).toMatchObject({ id: 'clock', slot: 'mail', area: 'top' });
});

test('wrong attributes fall back and are named', () => {
  expect(read({ w: '3x', h: '2' })).toMatchObject({
    size: size(1, 2),
    said: ['data-w="3x". Expected a whole number of at least 1.'],
  });
  expect(read({ cut: 'br:1x1' })).toMatchObject({
    cut: undefined,
    said: ['data-cut="br:1x1". Expected tl, tr, br or bl.'],
  });
  expect(read({ cut: 'br', cutW: '0', cutH: '1.5' })).toMatchObject({
    cut: { br: size(1, 1) },
    said: [
      'data-cut-w="0". Expected a whole number of at least 1.',
      'data-cut-h="1.5". Expected a whole number of at least 1.',
    ],
  });
});

test('a valid option wins and the attribute behind it is not even checked', () => {
  const tiles = { clock: { size: size(2, 2), cut: {} } };
  expect(read({ w: '3x', cut: 'nowhere' }, tiles)).toMatchObject({ size: size(2, 2), cut: {}, said: [] });
  expect(read({ w: '3', cut: 'tl' }, { clock: { size: undefined, cut: undefined } })).toMatchObject({
    size: size(3, 1),
    cut: { tl: size(1, 1) },
    said: [],
  });
});

test('a wrong option is named and the attribute is used', () => {
  expect(read({ w: '3' }, { clock: { size: size(2.5, 2) } })).toMatchObject({
    size: size(3, 1),
    said: ['size {"w":2.5,"h":2}. Expected { w, h } with whole numbers of at least 1.'],
  });
  expect(read({ cut: 'tl' }, { clock: { cut: 'br:1x1' } })).toMatchObject({
    cut: { tl: size(1, 1) },
    said: ['cut "br:1x1". Expected tl, tr, br or bl with { w, h }.'],
  });
  const partly = {
    clock: { size: { w: 3, h: 2, upTo: { 4: '2x2', 6: size(2, 2) } }, cut: { br: size(1, 1), top: 1 } },
  };
  expect(read({}, partly)).toMatchObject({
    size: { w: 3, h: 2, upTo: { 6: size(2, 2) } },
    cut: { br: size(1, 1) },
    said: [
      'size.upTo[4] "2x2". Expected { w, h } with whole numbers of at least 1.',
      'cut.top 1. Expected tl, tr, br or bl with { w, h }.',
    ],
  });
  for (const wrong of [null, '3x2', 3n, [3, 2], { w: 1n, h: 1 }, { ...size(1, 1), upTo: '4:2x2' }])
    expect(read({}, { clock: { size: wrong, sizePlain: wrong } }).said).toHaveLength(2);
});

test('a whole entry and a key of upTo that are wrong are named', () => {
  expect(read({ w: '3' }, { clock: '3x2' })).toMatchObject({
    size: size(3, 1),
    said: ['"3x2" in the tiles option. Expected { size, sizePlain, cut }.'],
  });
  for (const wrong of [null, [3, 2], 5]) expect(read({}, { clock: wrong }).said).toHaveLength(1);
  expect(read({}, { clock: undefined }).said).toEqual([]);
  expect(read({}, { clock: { size: { w: 1, h: 1, upTo: { x: size(1, 1), 4: size(2, 1) } } } })).toMatchObject({
    size: { w: 1, h: 1, upTo: { 4: size(2, 1) } },
    said: ['size.upTo with the key "x". Expected a number of columns, for example { 4: { w: 2, h: 1 } }.'],
  });
});

test('names of object members are ordinary ids', () => {
  expect(read({ tile: 'constructor' }, {}).size).toBeUndefined();
  expect(read({ tile: '__proto__' }, JSON.parse('{"__proto__":{"size":{"w":2,"h":1}}}')).size).toEqual(size(2, 1));
});
