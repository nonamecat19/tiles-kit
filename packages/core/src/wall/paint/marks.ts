import type { Ledger } from '../../dom/ledger';

const QUIET_MS = 120;
const MOVING = 'data-moving';

export interface MovingMarks {
  readonly resizing: boolean;
  readonly active: boolean;
  resized(): void;
  sync(tiles: ReadonlyMap<string, HTMLElement>, moving: ReadonlySet<string>): void;
  forget(tile: HTMLElement): void;
  stop(): void;
}

export function createMovingMarks(el: HTMLElement, ledger: Ledger, onQuiet: () => void): MovingMarks {
  const marked = new Set<HTMLElement>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let wallMarked = false;

  const markWall = (on: boolean) => {
    if (on === wallMarked) return;
    if (!on) void el.offsetWidth;
    wallMarked = on;
    ledger.attr(el, MOVING, on ? '' : null);
  };

  return {
    get resizing() {
      return timer !== undefined;
    },
    get active() {
      return timer !== undefined || wallMarked;
    },
    resized() {
      clearTimeout(timer);
      timer = setTimeout(() => {
        timer = undefined;
        onQuiet();
      }, QUIET_MS);
    },
    sync(tiles, moving) {
      for (const [id, tile] of tiles) {
        const isMarked = marked.has(tile);
        const on = timer !== undefined || moving.has(id) || (isMarked && moving.size > 0);
        if (on === isMarked) continue;
        ledger.attr(tile, MOVING, on ? '' : null);
        if (on) marked.add(tile);
        else marked.delete(tile);
      }
      markWall(marked.size > 0);
    },
    forget(tile) {
      marked.delete(tile);
    },
    stop() {
      clearTimeout(timer);
      timer = undefined;
      marked.clear();
      wallMarked = false;
    },
  };
}
