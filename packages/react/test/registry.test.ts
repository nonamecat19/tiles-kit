import { expect, test } from 'vitest';
import { same } from '../src/binding/same';
import { createTileRegistry } from '../src/wall/registry';

const settle = async () => {
  await null;
  await null;
};

const setup = () => {
  const calls = { n: 0 };
  return { calls, registry: createTileRegistry(() => calls.n++) };
};
const size = (w: number) => ({ size: { w, h: 1 } });

test('an entry removed and added again unchanged asks for nothing', async () => {
  const { calls, registry } = setup();
  const one = size(2);
  const off = registry.add('a', one);
  registry.clean();
  await settle();
  expect(calls.n).toBe(0);
  off();
  registry.add('a', one);
  registry.flush();
  await settle();
  expect(calls.n).toBe(0);
});

test('a change asks once, by flush or by the microtask', async () => {
  const { calls, registry } = setup();
  const off = registry.add('a', size(2));
  registry.clean();
  await settle();
  off();
  const next = size(4);
  const drop = registry.add('a', next);
  expect(registry.tiles['a']).toBe(next);
  registry.flush();
  await settle();
  expect(calls.n).toBe(1);
  drop();
  await settle();
  expect(calls.n).toBe(2);
  expect('a' in registry.tiles).toBe(false);
});

test('the first remaining entry of a repeated id counts', () => {
  const { registry } = setup();
  const [one, two] = [size(1), size(2)];
  const off = registry.add('a', one);
  const drop = registry.add('a', two);
  expect(registry.tiles['a']).toBe(one);
  off();
  expect(registry.tiles['a']).toBe(two);
  drop();
  expect('a' in registry.tiles).toBe(false);
});

test('ids that are names of Object.prototype are plain ids', async () => {
  const { calls, registry } = setup();
  expect(registry.tiles['constructor']).toBe(undefined);
  for (const id of ['constructor', '__proto__']) {
    const one = size(3);
    registry.add(id, one);
    expect(Object.hasOwn(registry.tiles, id)).toBe(true);
    expect(registry.tiles[id]).toBe(one);
  }
  registry.flush();
  await settle();
  expect(calls.n).toBe(1);
});

test('options are compared by content, functions and class instances by identity', () => {
  expect(same({ a: [1, { b: NaN }] }, { a: [1, { b: NaN }] })).toBe(true);
  expect(same({ a: undefined }, {})).toBe(false);
  expect(same({ constructor: 1 }, { toString: 1 })).toBe(false);
  expect(same([1], { 0: 1 })).toBe(false);
  expect(same({ a: () => 1 }, { a: () => 1 })).toBe(false);
  expect(same(new Date(0), new Date(1))).toBe(false);
});
