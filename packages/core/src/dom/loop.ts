export const calm = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

export interface Loop {
  run(): void;
  stop(): void;
}

export function loop(tick: (dt: number) => boolean): Loop {
  let id = 0;
  let last = 0;
  const frame = (now: number) => {
    const dt = last ? (now - last) / 1000 : 1 / 60;
    last = now;
    id = 0;
    if (tick(dt)) id ||= requestAnimationFrame(frame);
    else if (!id) last = 0;
  };
  return {
    run() {
      id ||= requestAnimationFrame(frame);
    },
    stop() {
      cancelAnimationFrame(id);
      id = 0;
      last = 0;
    },
  };
}
