import type { Frame } from '../motion/index';
import type { Ledger } from '../dom/ledger';

const LIGHT_REACH = 320;
const FAR = '54321px';
const TURNS = 3;
const LIT_BY = [
  '--tk-rim',
  '--tk-body',
  '--tk-body-alt',
  '--tk-shadow',
  '--tk-move-rim',
  '--tk-move-body',
  '--tk-move-shadow',
];

export interface PointerLight {
  needs(under: HTMLElement | null): boolean;
  move(x: number, y: number, under: HTMLElement | null): void;
  reset(): void;
  forget(tile: HTMLElement): void;
  stop(): void;
}

const readLook = (tile: HTMLElement): string => {
  const css = getComputedStyle(tile);
  return ['--tk-light', ...LIT_BY].map((name) => css.getPropertyValue(name)).join('\n');
};

const isLit = (look: string): boolean => look.includes(FAR) || look.split('\n', 1)[0]!.trim() === '1';

const probe = <T>(on: HTMLElement, read: () => T): T => {
  const before = on.style.getPropertyValue('--tk-px');
  on.style.setProperty('--tk-px', FAR);
  const result = read();
  if (before) on.style.setProperty('--tk-px', before);
  else on.style.removeProperty('--tk-px');
  return result;
};

const distance = (f: Frame, x: number, y: number) =>
  Math.hypot(Math.max(f.x - x, 0, x - f.x - f.w), Math.max(f.y - y, 0, y - f.y - f.h));

export function createPointerLight(
  el: HTMLElement,
  ledger: Ledger,
  tiles: () => ReadonlyMap<string, HTMLElement>,
  painted: ReadonlyMap<string, Frame>,
): PointerLight {
  const near = new Set<HTMLElement>();
  const far = new Set<HTMLElement>();
  const plain = new Map<HTMLElement, string>();
  let users: Set<HTMLElement> | null = null;
  let hovered: HTMLElement | null = null;
  let pointer: { x: number; y: number } | null = null;
  let frame = 0;
  let turn = 0;
  let left = 0;

  const write = (tile: HTMLElement, x: string, y: string) => {
    ledger.style(tile, '--tk-px', x);
    ledger.style(tile, '--tk-py', y);
  };

  const darken = (tile: HTMLElement) => {
    if (far.has(tile)) return;
    near.delete(tile);
    far.add(tile);
    write(tile, FAR, FAR);
  };

  const clear = (tile: HTMLElement) => {
    near.delete(tile);
    far.delete(tile);
    write(tile, '', '');
  };

  const findUsers = () => {
    for (const tile of [...near]) clear(tile);
    plain.clear();
    const found = new Set<HTMLElement>();
    probe(el, () => {
      for (const tile of tiles().values()) {
        const look = readLook(tile);
        if (isLit(look)) found.add(tile);
        else plain.set(tile, look);
      }
    });
    for (const tile of [...far]) if (!found.has(tile)) clear(tile);
    return found;
  };

  const checkHovered = (known: Set<HTMLElement>) => {
    if (!hovered || !plain.has(hovered)) return;
    const tile = hovered;
    if (readLook(tile) === plain.get(tile)) return;
    const look = probe(tile, () => readLook(tile));
    if (!isLit(look)) {
      plain.set(tile, look);
      return;
    }
    plain.delete(tile);
    known.add(tile);
  };

  const shine = () => {
    frame = 0;
    if (!pointer) return;
    if (users) checkHovered(users);
    else users = findUsers();
    turn = (turn + 1) % TURNS;
    let place = 0;
    for (const [id, tile] of tiles()) {
      const f = users.has(tile) ? painted.get(id) : undefined;
      if (!f) continue;
      if (distance(f, pointer.x, pointer.y) > LIGHT_REACH) {
        darken(tile);
        continue;
      }
      if (near.has(tile) && tile !== hovered && place++ % TURNS !== turn) continue;
      far.delete(tile);
      near.add(tile);
      write(tile, `${(pointer.x - f.x).toFixed(0)}px`, `${(pointer.y - f.y).toFixed(0)}px`);
    }
    if (--left > 0) frame = requestAnimationFrame(shine);
  };

  return {
    needs: (under) => users === null || users.size > 0 || (under !== null && under !== hovered),
    move(x, y, under) {
      pointer = { x, y };
      hovered = under;
      left = TURNS;
      frame ||= requestAnimationFrame(shine);
    },
    reset() {
      users = null;
    },
    forget(tile) {
      near.delete(tile);
      far.delete(tile);
      plain.delete(tile);
      users?.delete(tile);
      if (hovered === tile) hovered = null;
    },
    stop() {
      cancelAnimationFrame(frame);
      frame = 0;
      pointer = null;
      near.clear();
      far.clear();
      plain.clear();
      users = null;
      hovered = null;
    },
  };
}
