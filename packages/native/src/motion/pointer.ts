import { isAwake } from '../spring';
import { touch } from './state';
import type { MotionState, MotionTile } from './state';

export const TILT_UNITS = 20;

function isInCut(tile: MotionTile, x: number, y: number): boolean {
  for (let i = 0; i < 4; i++) {
    const w = tile.c[i * 4]!.x;
    const h = tile.c[i * 4 + 1]!.x;
    const inX = i === 0 || i === 3 ? x < tile.e[0]!.x + w : x > tile.e[2]!.x - w;
    const inY = i < 2 ? y < tile.e[1]!.x + h : y > tile.e[3]!.x - h;
    if (inX && inY) return true;
  }
  return false;
}

export function hitTile(state: MotionState, x: number, y: number): string | null {
  let best: string | null = null;
  let top = -Infinity;
  for (const tile of state.tiles) {
    const z = tile.frame ? tile.frame.z : 0;
    if (z < top) continue;
    if (x < tile.e[0]!.x || x > tile.e[2]!.x || y < tile.e[1]!.x || y > tile.e[3]!.x) continue;
    if (isInCut(tile, x, y)) continue;
    best = tile.id;
    top = z;
  }
  return best;
}

export function tiltTo(state: MotionState, id: string | null, x: number, y: number, tilt: number): void {
  if (!tilt) return;
  for (const tile of state.tiles) {
    let rx = 0;
    let ry = 0;
    if (tile.id === id) {
      const l = tile.e[0]!.x;
      const t = tile.e[1]!.x;
      const w = tile.e[2]!.x - l || 1;
      const h = tile.e[3]!.x - t || 1;
      ry = ((x - l) / w - 0.5) * 2 * tilt * TILT_UNITS;
      rx = (0.5 - (y - t) / h) * 2 * tilt * TILT_UNITS;
    }
    tile.rx.to = rx;
    tile.ry.to = ry;
    if (isAwake(tile.rx) || isAwake(tile.ry)) {
      tile.awake = true;
      state.moving = true;
    }
  }
}

export function mark(state: MotionState, id: string | null): void {
  if (state.marked === id) return;
  if (state.marked !== null) touch(state, state.marked);
  state.marked = id;
  if (id !== null) touch(state, id);
}
