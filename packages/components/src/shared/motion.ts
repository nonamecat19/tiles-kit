import { DEFAULTS, advance, lead, spring } from '@tiles-kit/core/engine';

export interface Motion {
  stiff: number;
  damp: number;
  stretch: number;
  quant: number;
}

export interface Glide {
  to(values: number[], from?: number[]): void;
  jump(values: number[]): void;
  stop(): void;
}

export function readMotion(css: CSSStyleDeclaration): Motion {
  const read = (name: keyof Motion) => {
    const n = parseFloat(css.getPropertyValue(`--tk-${name}`));
    return Number.isFinite(n) ? n : DEFAULTS[name];
  };
  return { stiff: read('stiff'), damp: read('damp'), stretch: read('stretch'), quant: read('quant') };
}

export const calm = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function glide(el: Element, start: number[], draw: (values: number[]) => void): Glide {
  const springs = start.map(spring);
  let motion: Motion | undefined;
  let frame = 0;
  let last = 0;

  const step = (time: number) => {
    const dt = Math.min(Math.max(0, time - last), 50) / 1000;
    last = time;
    const { stiff, damp, quant } = motion!;
    let on = false;
    for (const s of springs) on = advance(s, dt, stiff, damp) || on;
    draw(springs.map((s) => (on && quant ? Math.round(s.x / quant) * quant : s.x)));
    frame = on ? requestAnimationFrame(step) : 0;
  };
  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };
  const jump = (values: number[]) => {
    stop();
    springs.forEach((s, i) => Object.assign(s, spring(values[i]!)));
    draw(values);
  };

  return {
    to(values, from) {
      if (calm()) return jump(values);
      motion = readMotion(getComputedStyle(el));
      springs.forEach((s, i) => {
        if (from) s.x = from[i]!;
        s.to = values[i]!;
      });
      for (let i = 0; i + 1 < springs.length; i += 2) lead(springs[i]!, springs[i + 1]!, motion.stretch);
      if (from) draw(from);
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(step);
    },
    jump,
    stop,
  };
}
