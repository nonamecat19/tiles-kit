import type { Frame } from '../../motion/index';
import type { Ledger } from '../../dom/ledger';
import { shiftPath } from '../../geometry/outline';

const NO_PATH = 'M0 0Z';
const GRIP_INSET = 18;
const LEAN_STEPS = 20;

export interface Painter {
  readonly painted: ReadonlyMap<string, Frame>;
  windows: ReadonlySet<string>;
  paint(frames: readonly Frame[], tiles: ReadonlyMap<string, HTMLElement>, all: boolean): void;
  placeGrip(grip: HTMLElement, id: string | null): void;
  forget(id: string): void;
}

const lean = (degrees: number) => Math.round(degrees * LEAN_STEPS) / LEAN_STEPS;
const leans = (f: Frame) => lean(f.rx) !== 0 || lean(f.ry) !== 0;

function transformOf(f: Frame): string {
  const turn = leans(f)
    ? ` perspective(900px) rotateX(${lean(f.rx).toFixed(2)}deg) rotateY(${lean(f.ry).toFixed(2)}deg)`
    : '';
  const scale = Math.abs(f.scale - 1) > 0.0005 ? ` scale(${f.scale.toFixed(4)})` : '';
  return `translate3d(${f.x.toFixed(2)}px,${f.y.toFixed(2)}px,0)${turn}${scale}`;
}

export function createPainter(el: HTMLElement, ledger: Ledger): Painter {
  const painted = new Map<string, Frame>();
  let windows: ReadonlySet<string> = new Set();
  let drawnWindows: ReadonlySet<string> = windows;

  const paintTile = (tile: HTMLElement, f: Frame, last: Frame | undefined) => {
    ledger.style(tile, 'transform', transformOf(f));
    if (last?.w !== f.w) ledger.style(tile, 'width', `${f.w.toFixed(2)}px`);
    if (last?.h !== f.h) ledger.style(tile, 'height', `${f.h.toFixed(2)}px`);
    if (last?.z !== f.z) ledger.style(tile, 'z-index', f.z ? String(f.z) : '');
    if (last?.path !== f.path) ledger.style(tile, '--tk-path', `path("${f.path}")`);
    if (last?.ring !== f.ring)
      ledger.style(tile, '--tk-ring-path', f.ring ? `path(evenodd,"${f.ring}")` : `path("${NO_PATH}")`);
  };

  const paintWindows = (frames: readonly Frame[]) => {
    const shapes = frames.filter((f) => windows.has(f.id)).map((f) => shiftPath(f.path, f.x, f.y));
    ledger.style(el, '--tk-windows', `path("${shapes.join('') || NO_PATH}")`);
    drawnWindows = windows;
  };

  return {
    painted,
    get windows() {
      return windows;
    },
    set windows(next) {
      windows = next;
    },
    paint(frames, tiles, all) {
      let cut = all || windows !== drawnWindows;
      for (const f of frames) {
        const tile = tiles.get(f.id);
        const last = painted.get(f.id);
        if (!tile || (!all && last === f)) continue;
        if (leans(f) !== (last !== undefined && leans(last))) ledger.attr(tile, 'data-lean', leans(f) ? '' : null);
        painted.set(f.id, f);
        paintTile(tile, f, all ? undefined : last);
        cut ||= windows.has(f.id);
      }
      if (cut && (windows.size || drawnWindows.size)) paintWindows(frames);
    },
    placeGrip(grip, id) {
      const f = id === null ? undefined : painted.get(id);
      ledger.style(grip, 'display', f ? '' : 'none');
      if (f) ledger.style(grip, 'transform', `translate3d(${f.x + f.w - GRIP_INSET}px,${f.y + f.h - GRIP_INSET}px,0)`);
    },
    forget(id) {
      painted.delete(id);
    },
  };
}
