import { advance, lead, spring } from '@tiles-kit/core/engine';
import type { Spring } from '@tiles-kit/core/engine';
import type { Motion } from '../../shared/motion';

export interface Shape {
  left: number;
  top: number;
  right: number;
  bottom: number;
  radius: number;
}

const FRAME = 1 / 60;
const LIMIT = 90;

export function grow(from: Shape, to: Shape, motion: Motion): Shape[] {
  const keys = ['left', 'top', 'right', 'bottom', 'radius'] as const;
  const springs = keys.map((key) => ({ ...spring(from[key]), to: to[key] }));
  lead(springs[0]!, springs[2]!, motion.stretch);
  lead(springs[1]!, springs[3]!, motion.stretch);
  const snap = (s: Spring) => (motion.quant ? s.to + Math.round((s.x - s.to) / motion.quant) * motion.quant : s.x);
  const frames: Shape[] = [{ ...from }];
  for (let i = 0, on = true; on && i < LIMIT; i++) {
    on = false;
    for (const s of springs) on = advance(s, FRAME, motion.stiff, motion.damp) || on;
    on = on && springs.some((s) => Math.abs(s.to - s.x) > 0.5 || Math.abs(s.v) > 30);
    const [left, top, right, bottom, radius] = springs.map(snap) as [number, number, number, number, number];
    frames.push({ left, top, right, bottom, radius: Math.max(0, radius) });
  }
  frames.push({ ...to });
  return frames;
}

export function flightProgress(shape: Shape, from: Shape, to: Shape): number {
  let along = 0;
  let whole = 0;
  for (const key of ['left', 'top', 'right', 'bottom'] as const) {
    const way = to[key] - from[key];
    along += (shape[key] - from[key]) * way;
    whole += way * way;
  }
  return whole ? Math.min(1, Math.max(0, along / whole)) : 1;
}
