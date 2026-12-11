import { advance, spring } from '../spring';
import { createLedger } from './ledger';
import { calm, loop } from './loop';

export interface SceneOptions {
  stiff?: number;
}

export interface Scene {
  destroy(): void;
}

const UNIT = 60;

export function scene(el: HTMLElement, options: SceneOptions = {}): Scene {
  const stiff = options.stiff ?? 60;
  const mx = spring(0);
  const my = spring(0);
  const sy = spring(0);
  const ledger = createLedger();
  const off = new AbortController();

  const paint = () => {
    ledger.style(el, '--tk-mx', (mx.x / UNIT).toFixed(4));
    ledger.style(el, '--tk-my', (my.x / UNIT).toFixed(4));
    ledger.style(el, '--tk-sy', sy.x.toFixed(1));
  };
  const motion = loop((dt) => {
    const step = Math.min(0.034, Math.max(0, dt));
    let on = false;
    for (const s of [mx, my, sy]) on = advance(s, step, stiff, 1) || on;
    paint();
    return on;
  });
  const rest = () => {
    mx.to = my.to = 0;
    motion.run();
  };

  el.addEventListener(
    'pointermove',
    (e) => {
      if (calm()) return;
      const box = el.getBoundingClientRect();
      mx.to = (((e.clientX - box.left) / box.width) * 2 - 1) * UNIT;
      my.to = (((e.clientY - box.top) / box.height) * 2 - 1) * UNIT;
      motion.run();
    },
    { signal: off.signal },
  );
  el.addEventListener('pointerleave', rest, { signal: off.signal });
  el.addEventListener('pointercancel', rest, { signal: off.signal });
  addEventListener(
    'scroll',
    () => {
      if (calm()) return;
      sy.to = -el.getBoundingClientRect().top;
      motion.run();
    },
    { passive: true, capture: true, signal: off.signal },
  );
  paint();

  return {
    destroy() {
      off.abort();
      motion.stop();
      ledger.restore();
    },
  };
}
