import type { MotionSettings } from '../settings';
import { STEP, advance, sendTo } from '../spring';
import type { Spring } from '../spring';
import type { MotionState, MotionTile } from './state';
import { FULL_SCALE, followHost } from './travel';

const MAX_DT = 0.034;
const HELD_STIFF = 900;
const FOLD_STIFF = 520;
const SCALE_STIFF = 260;
const TILT_STIFF = 160;
const TILT_DAMP = 0.8;
const FOLDED = 6;

function advanceOne(tile: MotionTile, s: Spring, stiff: number, damp: number): boolean {
  if (s.x === s.to && s.v === 0) return false;
  tile.dirty = true;
  return advance(s, STEP, stiff, damp);
}

function advanceAll(tile: MotionTile, springs: Spring[], stiff: number, damp: number): boolean {
  let on = false;
  for (const s of springs) {
    if (s.x === s.to && s.v === 0) continue;
    tile.dirty = true;
    if (advance(s, STEP, stiff, damp)) on = true;
  }
  return on;
}

function stepTile(tile: MotionTile, held: boolean, motion: MotionSettings): boolean {
  if (tile.wait > 0) {
    tile.wait -= STEP;
    return true;
  }
  const stiff = held ? HELD_STIFF : motion.stiff;
  const damp = held ? 1 : motion.damp;
  const isFolding = tile.next !== null || (tile.s.x < 99 && tile.s.to === FULL_SCALE);
  let on = advanceAll(tile, tile.anchor ? tile.rel : tile.e, stiff, damp);
  on = advanceAll(tile, tile.r, stiff, damp) || on;
  on = advanceAll(tile, tile.c, stiff, damp) || on;
  on = advanceOne(tile, tile.m, stiff, damp) || on;
  on = advanceOne(tile, tile.s, isFolding ? FOLD_STIFF : SCALE_STIFF, 1) || on;
  on = advanceOne(tile, tile.rx, TILT_STIFF, TILT_DAMP) || on;
  on = advanceOne(tile, tile.ry, TILT_STIFF, TILT_DAMP) || on;
  if (tile.next && tile.s.x < FOLDED) {
    for (let i = 0; i < 4; i++) sendTo(tile.e[i]!, tile.next[i]!, true);
    tile.next = null;
    tile.s.to = FULL_SCALE;
    tile.dirty = true;
    return true;
  }
  return on;
}

export function step(state: MotionState, dt: number, motion: MotionSettings): boolean {
  if (!state.moving) return false;
  const { tiles } = state;
  const heldAt = state.drag ? state.drag.tileAt : -1;
  state.rest += Math.max(0, Math.min(MAX_DT, dt));
  while (state.moving && state.rest >= STEP - 1e-6) {
    state.rest -= STEP;
    state.moving = false;
    for (let i = 0; i < tiles.length; i++) {
      const tile = tiles[i]!;
      if (tile.awake) tile.awake = stepTile(tile, i === heldAt, motion);
      tile.busy = tile.awake;
      if (tile.awake) state.moving = true;
    }
  }
  for (const tile of tiles) {
    const host = tile.anchor ? tiles[tile.hostAt] : undefined;
    if (!host) continue;
    if (host.dirty) tile.dirty = true;
    if (host.busy) tile.busy = true;
    followHost(tile, host);
  }
  if (!state.moving) state.rest = 0;
  return state.moving;
}
