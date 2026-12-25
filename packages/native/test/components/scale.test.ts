import { expect, test } from 'vitest';
import { fitColumns, niceStep, scaleOf, startOf, writerOf } from '../../src/components/data/scale';
import { spotOf } from '../../src/components/overlays/spot';
import { leaves, wayOf } from '../../src/components/overlays/way';

const items = (...values: (number | null)[]) => values.map((value, i) => ({ label: `v${i}`, value }));

test('bars start at zero, and wrong values have no bar', () => {
  const { zero, spans, top } = scaleOf(items(5, 10, null, NaN, -10));
  expect(zero).toBe(0.5);
  expect(spans).toEqual([
    { from: 0.5, to: 0.75, isNegative: false },
    { from: 0.5, to: 1, isNegative: false },
    null,
    null,
    { from: 0, to: 0.5, isNegative: true },
  ]);
  expect(top).toBe(1);
});

test('no data, only zeros and one value do not divide by zero', () => {
  expect(scaleOf([])).toMatchObject({ zero: 0, spans: [], top: -1, hot: -1 });
  expect(scaleOf(items(0, 0)).spans).toEqual([
    { from: 0, to: 0, isNegative: false },
    { from: 0, to: 0, isNegative: false },
  ]);
  expect(scaleOf(items(null), { highlight: 'max' }).hot).toBe(-1);
});

test('the grid has round steps and keeps the given limits', () => {
  expect(scaleOf(items(3, 87), { grid: true }).ticks).toEqual([
    { value: 0, at: 0 },
    { value: 50, at: 0.5 },
    { value: 100, at: 1 },
  ]);
  const { ticks } = scaleOf(items(3, 87), { grid: true, min: 0, max: 90 });
  expect(ticks.map(({ value }) => value)).toEqual([0, 50]);
  expect(scaleOf(items(0.1, 0.3), { grid: true }).ticks.map(({ value }) => value)).toEqual([0, 0.1, 0.2, 0.3]);
  expect([niceStep(4, 4), niceStep(7, 4), niceStep(18, 4), niceStep(30, 4)]).toEqual([1, 2, 5, 10]);
});

test('a mark makes the scale higher, and a highlight is found', () => {
  expect(scaleOf(items(5), { mark: { label: 'Limit', value: 10 } })).toMatchObject({ mark: 1, hot: -1 });
  expect(scaleOf(items(5, 9, 1), { highlight: 'last' }).hot).toBe(2);
  expect(scaleOf(items(5, 9, 1), { highlight: 'max' }).hot).toBe(1);
  expect(scaleOf(items(5, 9, 1), { highlight: 0 }).hot).toBe(0);
});

test('a format is a function or options', () => {
  expect(writerOf((value) => `${value} km`, undefined)(3)).toBe('3 km');
  expect(writerOf({ style: 'percent' }, 'en')(0.5)).toBe('50%');
});

const fit = { names: [20, 20, 20], values: [20, 20, 20], known: [true, true, true], step: 40, room: 130 };

test('key labels are the highest and the chosen bar, and two close ones do not cover each other', () => {
  expect(fitColumns({ ...fit, mode: 'key', top: 0, hot: 2 }).values).toEqual([true, false, true]);
  expect(fitColumns({ ...fit, values: [70, 20, 70], mode: 'key', top: 0, hot: 2 }).values).toEqual([
    false,
    false,
    true,
  ]);
  expect(fitColumns({ ...fit, mode: 'none', top: 0, hot: 2 }).values).toEqual([false, false, false]);
  expect(fitColumns({ ...fit, mode: 'all', top: 0, hot: -1 }).values).toEqual([true, true, true]);
  expect(fitColumns({ ...fit, values: [38, 20, 20], mode: 'all', top: 0, hot: -1 }).values).toEqual([
    true,
    false,
    false,
  ]);
});

test('names that do not fit are cut, and many of them are thinned out', () => {
  expect(fitColumns({ ...fit, names: [20, 90, 20], mode: 'key', top: 0, hot: -1 })).toMatchObject({
    every: 1,
    cut: [false, true, false],
  });
  const many = Array.from({ length: 30 }, () => 30);
  const known = many.map(() => true);
  const thin = fitColumns({ names: many, values: many, known, step: 11, room: 330, mode: 'key', top: 0, hot: -1 });
  expect(thin.every).toBe(4);
  expect(thin.names.filter(Boolean)).toHaveLength(8);
});

test('a text stays in its room', () => {
  expect([startOf(10, 40, 100), startOf(50, 40, 100), startOf(95, 40, 100)]).toEqual([0, 30, 60]);
});

const frame = { left: 8, top: 8, right: 392, bottom: 792 };
const at = (x: number, y: number, rtl = false) => ({ x, y, w: 100, h: 40, rtl });
const size = { w: 200, h: 120 };

test('a float takes the asked side, then the opposite one, then above or below', () => {
  const place = (x: number, y: number, side: 'top' | 'bottom' | 'start' | 'end', rtl = false) =>
    spotOf(at(x, y, rtl), size, { side, align: 'center', gap: 8 }, frame).side;
  expect(place(150, 300, 'bottom')).toBe('bottom');
  expect(place(150, 740, 'bottom')).toBe('top');
  expect(place(280, 300, 'end')).toBe('left');
  expect(place(280, 300, 'start', true)).toBe('left');
  expect(place(150, 300, 'end')).toBe('top');
});

test('a float is aligned in the reading direction and stays on the screen', () => {
  const left = (x: number, align: 'start' | 'center' | 'end', rtl = false) =>
    spotOf(at(x, 300, rtl), size, { side: 'bottom', align, gap: 8 }, frame).left;
  expect([left(100, 'start'), left(100, 'center')]).toEqual([100, 50]);
  expect([left(150, 'end'), left(150, 'start', true)]).toEqual([50, 50]);
  expect([left(0, 'end'), left(300, 'start')]).toEqual([8, 192]);
});

test('a float that fits nowhere takes the larger side and says how much room it has', () => {
  const spot = spotOf(at(100, 300), { w: 200, h: 900 }, { side: 'top', align: 'start', gap: 8 }, frame);
  expect(spot).toMatchObject({ side: 'bottom', room: 444 });
});

test('a swipe leaves when it is long or fast, and not when it goes back', () => {
  expect(leaves(200, 0, 400)).toBe(true);
  expect(leaves(60, 0, 400)).toBe(false);
  expect(leaves(60, 0.8, 400)).toBe(true);
  expect(leaves(200, -0.6, 400)).toBe(false);
  expect(leaves(-200, 0, 400)).toBe(false);
  expect([wayOf('end', false), wayOf('start', false), wayOf('end', true), wayOf('start', true)]).toEqual([
    1, -1, -1, 1,
  ]);
});
