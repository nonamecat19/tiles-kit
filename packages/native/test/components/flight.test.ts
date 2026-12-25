import { expect, test } from 'vitest';
import { FULL, GONE, boxesOf, closing, inside, isSeen, moved, poseOf } from '../../src/components/overlays/flight';
import type { Box, Course } from '../../src/components/overlays/flight';

const screen = { width: 400, height: 800 };
const rest: Box = { left: 20, top: 700, right: 120, bottom: 744 };
const full: Box = { left: 16, top: 250, right: 384, bottom: 550 };
const motion = { stiff: 300, damp: 0.8, stretch: 0.3, quant: 0 };
const course: Course = { start: rest, aim: full, rest, full, screen };

test('a flight starts at its source, ends at the dialog and stays on the screen', () => {
  const boxes = boxesOf(course, motion);
  expect(boxes[0]).toEqual(rest);
  expect(boxes.at(-1)).toEqual(full);
  expect(boxes.length).toBeGreaterThan(5);
  expect(boxes.length).toBeLessThanOrEqual(92);
  for (const { left, top, right, bottom } of boxes) {
    expect(Math.min(left, top)).toBeGreaterThanOrEqual(6);
    expect(right).toBeLessThanOrEqual(394);
    expect(bottom).toBeLessThanOrEqual(794);
  }
});

test('the way back is shorter and does not swing', () => {
  const back = { ...course, start: full, aim: rest };
  const boxes = boxesOf(back, closing(motion));
  expect(boxes.length).toBeLessThan(boxesOf(back, motion).length);
  for (const { top } of boxes) expect(top).toBeLessThanOrEqual(rest.top + 0.5);
});

test('a stepped theme moves in its steps', () => {
  const boxes = boxesOf(course, { ...motion, quant: 10 }).slice(1, -1);
  for (const { top } of boxes) expect((top - full.top) % 10).toBeCloseTo(0, 6);
});

test('a pose covers the source at first and is whole at the end', () => {
  const first = poseOf(rest, rest, full);
  expect([first.x, first.y]).toEqual([-130, 322]);
  expect([first.wide, first.high]).toEqual([100 / 368, 44 / 300]);
  expect([first.skin, first.see, first.veil]).toEqual([0, 0, 0]);
  expect(poseOf(full, rest, full)).toEqual(FULL);
  expect(GONE).toMatchObject({ skin: 0, see: 0, veil: 0, wide: 1, high: 1 });
});

test('without a source the dialog grows out of itself', () => {
  expect(inside(full)).toEqual({ left: 40, top: 274, right: 360, bottom: 526 });
  expect(inside({ left: 0, top: 0, right: 40, bottom: 20 })).toEqual({ left: 10, top: 5, right: 30, bottom: 15 });
  expect(isSeen(rest, screen)).toBe(true);
  for (const box of [moved(rest, -120, 0), moved(rest, 0, 100), { ...rest, right: 20 }])
    expect(isSeen(box, screen)).toBe(false);
});
