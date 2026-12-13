import { isAwake } from './spring';
import type { Spring } from './spring';
import { touch } from './state';
import type { MotionState, MotionTile } from './state';

export const TILT = 20;

export function hitTile(state: MotionState, x: number, y: number): string | null {
  let best: MotionTile | null = null;
  for (const tile of state.tiles) {
    const [l, t, r, b] = tile.e as [Spring, Spring, Spring, Spring];
    if (x < l.x || x > r.x || y < t.x || y > b.x) continue;
    const holed = tile.c.some((c, i) => {
      const inX = i === 0 || i === 3 ? x < l.x + c[0]!.x : x > r.x - c[0]!.x;
      const inY = i < 2 ? y < t.x + c[1]!.x : y > b.x - c[1]!.x;
      return inX && inY;
    });
    if (!holed && (!best || (tile.frame?.z ?? 0) >= (best.frame?.z ?? 0))) best = tile;
  }
  return best ? best.id : null;
}

export function tiltTo(state: MotionState, id: string | null, x: number, y: number, tilt: number): void {
  if (!tilt) return;
  for (const tile of state.tiles) {
    const on = tile.id === id;
    const w = tile.e[2]!.x - tile.e[0]!.x || 1;
    const h = tile.e[3]!.x - tile.e[1]!.x || 1;
    tile.ry.to = on ? ((x - tile.e[0]!.x) / w - 0.5) * 2 * tilt * TILT : 0;
    tile.rx.to = on ? (0.5 - (y - tile.e[1]!.x) / h) * 2 * tilt * TILT : 0;
    if (isAwake(tile.rx) || isAwake(tile.ry)) state.moving = true;
  }
}

export function mark(state: MotionState, id: string | null): void {
  if (state.marked === id) return;
  if (state.marked !== null) touch(state, state.marked);
  state.marked = id;
  if (id !== null) touch(state, id);
}
