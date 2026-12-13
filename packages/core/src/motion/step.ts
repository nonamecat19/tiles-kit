import type { MotionSettings } from '../settings';
import { STEP, advance, isAwake, sendTo } from './spring';
import type { Spring } from './spring';
import { findTile } from './state';
import type { MotionState, MotionTile } from './state';
import { follow } from './travel';

const MAX_DT = 0.034;

function nudge(tile: MotionTile, s: Spring, stiff: number, damp: number): boolean {
  if (!isAwake(s)) return false;
  tile.dirty = true;
  return advance(s, STEP, stiff, damp);
}

function stepTile(tile: MotionTile, held: boolean, motion: MotionSettings): boolean {
  if (tile.wait > 0) {
    tile.wait -= STEP;
    return true;
  }
  let on = false;
  const stiff = held ? 900 : motion.stiff;
  const damp = held ? 1 : motion.damp;
  for (const s of tile.anchor ? tile.rel : tile.e) on = nudge(tile, s, stiff, damp) || on;
  for (const s of tile.r) on = nudge(tile, s, stiff, damp) || on;
  for (const c of tile.c) for (const s of c) on = nudge(tile, s, stiff, damp) || on;
  on = nudge(tile, tile.m, stiff, damp) || on;
  on = nudge(tile, tile.s, tile.next || (tile.s.x < 99 && tile.s.to === 100) ? 520 : 260, 1) || on;
  on = nudge(tile, tile.rx, 160, 0.8) || on;
  on = nudge(tile, tile.ry, 160, 0.8) || on;
  if (tile.next && tile.s.x < 6) {
    const next = tile.next;
    tile.e.forEach((e, i) => sendTo(e, next[i]!, true));
    tile.next = null;
    tile.s.to = 100;
    tile.dirty = true;
    on = true;
  }
  return on;
}

export function step(state: MotionState, dt: number, motion: MotionSettings): boolean {
  if (!state.moving) return false;
  state.rest += Math.max(0, Math.min(MAX_DT, dt));
  const held = state.drag ? state.drag.id : null;
  while (state.moving && state.rest >= STEP - 1e-6) {
    state.rest -= STEP;
    let on = false;
    for (const tile of state.tiles) {
      tile.busy = stepTile(tile, tile.id === held, motion);
      on = tile.busy || on;
    }
    state.moving = on;
  }
  for (const tile of state.tiles) {
    const host = tile.anchor && findTile(state, tile.host);
    if (!host) continue;
    if (host.dirty) tile.dirty = true;
    if (host.busy) tile.busy = true;
    follow(tile, host);
  }
  if (!state.moving) state.rest = 0;
  return state.moving;
}
