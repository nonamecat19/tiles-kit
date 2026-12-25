import { advance, lead, spring } from '../../motion/spring';
import type { Spring } from '../../motion/spring';

export interface Box {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

export interface FlightMotion {
  readonly stiff: number;
  readonly damp: number;
  readonly stretch: number;
  readonly quant: number;
}

export interface Pose {
  readonly x: number;
  readonly y: number;
  readonly wide: number;
  readonly high: number;
  readonly skin: number;
  readonly fit: number;
  readonly see: number;
  readonly veil: number;
}

export interface Course {
  readonly start: Box;
  readonly aim: Box;
  readonly rest: Box;
  readonly full: Box;
  readonly screen: { readonly width: number; readonly height: number };
}

const SIDES = ['left', 'top', 'right', 'bottom'] as const;
const FRAME = 1 / 60;
const LIMIT = 90;
const EDGE = 6;
const INSET = 24;

export const FRAME_MS = 1000 * FRAME;
export const FULL: Pose = { x: 0, y: 0, wide: 1, high: 1, skin: 1, fit: 1, see: 1, veil: 1 };
export const GONE: Pose = { ...FULL, skin: 0, see: 0, veil: 0 };

const ramp = (v: number, from: number, to: number) => Math.min(1, Math.max(0, (v - from) / (to - from)));

export const closing = (motion: FlightMotion): FlightMotion => ({ ...motion, stiff: motion.stiff * 2, damp: 1 });

export const inside = ({ left, top, right, bottom }: Box): Box => {
  const [x, y] = [Math.min(INSET, (right - left) / 4), Math.min(INSET, (bottom - top) / 4)];
  return { left: left + x, top: top + y, right: right - x, bottom: bottom - y };
};

export const moved = ({ left, top, right, bottom }: Box, x: number, y: number): Box => ({
  left: left + x,
  top: top + y,
  right: right + x,
  bottom: bottom + y,
});

export const isSeen = ({ left, top, right, bottom }: Box, { width, height }: Course['screen']): boolean =>
  right > left && bottom > top && right > 0 && bottom > 0 && left < width && top < height;

export function boxesOf({ start, aim, screen }: Course, motion: FlightMotion): Box[] {
  const springs = SIDES.map((side) => ({ ...spring(start[side]), to: aim[side] }));
  const [left, top, right, bottom] = springs as [Spring, Spring, Spring, Spring];
  lead(left, right, motion.stretch);
  lead(top, bottom, motion.stretch);
  const snap = ({ x, to }: Spring) => (motion.quant ? to + Math.round((x - to) / motion.quant) * motion.quant : x);
  const least = (at: number, side: 'left' | 'top') => Math.max(at, Math.min(EDGE, start[side], aim[side]));
  const most = (at: number, side: 'right' | 'bottom', end: number) =>
    Math.min(at, Math.max(end - EDGE, start[side], aim[side]));
  const boxes: Box[] = [start];
  for (let i = 0, on = true; on && i < LIMIT; i++) {
    on = false;
    for (const s of springs) on = advance(s, FRAME, motion.stiff, motion.damp) || on;
    on &&= springs.some((s) => Math.abs(s.to - s.x) > 0.5 || Math.abs(s.v) > 30);
    boxes.push({
      left: least(snap(left), 'left'),
      top: least(snap(top), 'top'),
      right: most(snap(right), 'right', screen.width),
      bottom: most(snap(bottom), 'bottom', screen.height),
    });
  }
  boxes.push(aim);
  return boxes;
}

export function progressOf(box: Box, rest: Box, full: Box): number {
  let along = 0;
  let whole = 0;
  for (const side of SIDES) {
    const way = full[side] - rest[side];
    along += (box[side] - rest[side]) * way;
    whole += way * way;
  }
  return whole ? ramp(along / whole, 0, 1) : 1;
}

export function poseOf(box: Box, rest: Box, full: Box): Pose {
  const p = progressOf(box, rest, full);
  const wide = Math.max(1, box.right - box.left) / Math.max(1, full.right - full.left);
  const high = Math.max(1, box.bottom - box.top) / Math.max(1, full.bottom - full.top);
  return {
    x: (box.left + box.right - full.left - full.right) / 2,
    y: (box.top + box.bottom - full.top - full.bottom) / 2,
    wide,
    high,
    skin: ramp(p, 0, 0.42),
    fit: Math.min(1, wide * 1.02, high * 1.02),
    see: ramp(p, 0.45, 0.85),
    veil: ramp(p, 0, 0.9),
  };
}
