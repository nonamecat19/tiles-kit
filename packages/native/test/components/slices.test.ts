import { expect, test } from 'vitest';
import { slicePath, slicesOf } from '../../src/components/data/slices';

const read = (values: (number | null)[], locale = 'en') =>
  slicesOf(
    values.map((value, i) => ({ label: `v${i}`, value })),
    { empty: 'No data', locale },
  );
const RING = { pie: false, lift: false, line: 2 };

test('negative, null, NaN, infinite and zero values take no arc', () => {
  const slices = read([30, 0, -10, null, NaN, Infinity, 10]);
  expect(slices.map(({ from, to }) => to > from)).toEqual([true, false, false, false, false, false, true]);
  expect(slices.map(({ percent }) => percent)).toEqual(['75%', '0%', '', '', '', '', '25%']);
  expect(slices[3]!.name).toBe('v3: No data');
  expect(slices.at(-1)!.to).toBeCloseTo(1);
});

test('nothing to share gives no arcs', () => {
  for (const values of [[], [0, 0], [-1, null]]) expect(read(values).every(({ from, to }) => from === to)).toBe(true);
});

test('one value fills the circle and has two rims in a ring, one in a pie', () => {
  const [slice] = read([5]);
  expect(slice).toMatchObject({ from: 0, to: 1, percent: '100%' });
  expect(slicePath(200, slice!, RING).match(/M/g)).toHaveLength(2);
  expect(slicePath(200, slice!, { ...RING, pie: true }).match(/M/g)).toHaveLength(1);
});

test('a tiny share is still seen and is not rounded to nothing', () => {
  const slices = read([100000, 1]);
  expect(slices.map(({ percent }) => percent)).toEqual(['>99%', '<1%']);
  expect(slices[1]!.to - slices[1]!.from).toBeCloseTo(0.01);
  expect(slicePath(200, slices[1]!, RING)).not.toBe('');
});

test('huge values do not overflow', () => {
  expect(read([1e308, 1e308]).map(({ percent }) => percent)).toEqual(['50%', '50%']);
});

test('neighbors never share a pattern, also over the start', () => {
  for (const count of [2, 3, 8, 9, 10, 16, 17]) {
    const slots = read(Array.from({ length: count }, () => 1)).map(({ slot }) => slot);
    slots.forEach((slot, i) => expect(slot, `${count} at ${i}`).not.toBe(slots[(i + 1) % count]));
  }
});
