import { expect, test } from 'vitest';
import {
  barShares,
  buttonMarks,
  describedBy,
  headerScale,
  initialsOf,
  progressLook,
  splitWall,
  tileMarks,
  tileOptions,
} from '../src/index';

const given = (marks: object) => Object.fromEntries(Object.entries(marks).filter(([, value]) => value !== undefined));

test('a tile writes its size and one cut as attributes, several cuts only as options', () => {
  const cut = { br: { w: 1, h: 1 } };
  const look = { id: 'a', size: { w: 4, h: 2 }, cut, tone: 'b', material: 'glass' } as const;
  expect(given(tileMarks(look))).toEqual({
    'data-tile': 'a',
    'data-w': 4,
    'data-h': 2,
    'data-cut': 'br',
    'data-cut-w': 1,
    'data-cut-h': 1,
    'data-tone': 'b',
    'data-mat': 'glass',
  });
  const two = { id: 'a', cut: { ...cut, tl: { w: 1, h: 1 } } };
  expect(given(tileMarks(two))).toEqual({ 'data-tile': 'a' });
  expect(tileOptions(two)).toEqual({ cut: two.cut });
});

test('wall settings are taken from the other props, and absent ones are undefined', () => {
  const [settings, rest] = splitWall({ gap: 1, title: 'x' });
  expect(rest).toEqual({ title: 'x' });
  expect(settings.gap).toBe(1);
  expect(Object.hasOwn(settings, 'cols')).toBe(true);
  expect(Object.hasOwn(settings, 'tiles')).toBe(false);
});

test('a kind replaces the tone of a button', () => {
  expect(given(buttonMarks({ kind: 'error', tone: 'b', icon: true }))).toEqual({
    'data-tk': 'button',
    'data-kind': 'error',
    'data-icon': '',
  });
  expect(given(buttonMarks({ tone: 'b', icon: false }))).toEqual({ 'data-tk': 'button', 'data-tone': 'b' });
});

test('ids are joined once each', () => {
  expect(describedBy('a  b', undefined, 'b c', '')).toBe('a b c');
  expect(describedBy(undefined, false)).toBe(undefined);
});

test('small views', () => {
  expect([initialsOf(' ada  king lovelace '), initialsOf('ada'), initialsOf('')]).toEqual(['AL', 'A', '']);
  expect([1, 2, 3, 6].map((level) => headerScale(level as 1))).toEqual(['l', 'm', 's', 's']);
  expect(
    barShares(
      [
        { label: 'a', value: 5 },
        { label: 'b', value: null },
      ],
      10,
    ),
  ).toEqual([0.5, 0]);
  expect(barShares([])).toEqual([]);
  expect(progressLook({ value: 5, max: 10 })).toEqual({ value: 5, max: 10, share: 0.5, text: undefined });
  expect(progressLook({ value: null, format: () => 'x' }).value).toBe(undefined);
  expect(progressLook({ value: 5, max: 10, locale: 'en' }).text).toBe('50%');
});
