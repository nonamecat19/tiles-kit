import { advance, lead, spring } from '@tiles-kit/core/pure';
import type { Spring } from '@tiles-kit/core/pure';

export interface Shape {
  left: number;
  top: number;
  right: number;
  bottom: number;
  radius: number;
}

export interface Motion {
  stiff: number;
  damp: number;
  stretch: number;
  quant: number;
}

const FRAME = 1 / 60;
const LIMIT = 90;

export function readMotion(css: CSSStyleDeclaration): Motion {
  const read = (name: string, fallback: number) => {
    const n = parseFloat(css.getPropertyValue(`--tk-${name}`));
    return Number.isFinite(n) ? n : fallback;
  };
  return {
    stiff: read('stiff', 180),
    damp: read('damp', 0.82),
    stretch: read('stretch', 0.6),
    quant: read('quant', 0),
  };
}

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

export function progress(shape: Shape, from: Shape, to: Shape): number {
  let along = 0;
  let whole = 0;
  for (const key of ['left', 'top', 'right', 'bottom'] as const) {
    const way = to[key] - from[key];
    along += (shape[key] - from[key]) * way;
    whole += way * way;
  }
  return whole ? Math.min(1, Math.max(0, along / whole)) : 1;
}
