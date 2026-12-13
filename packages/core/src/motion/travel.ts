import type { Box } from '../plan/types';
import type { MotionSettings } from '../settings';
import { isAwake, lead, sendTo } from './spring';
import type { Spring } from './spring';
import type { MotionState, MotionTile } from './state';

export const leans = (tile: MotionTile) => isAwake(tile.rx) || isAwake(tile.ry);

export const travels = (tile: MotionTile) =>
  tile.e.some(isAwake) ||
  tile.rel.some(isAwake) ||
  tile.r.some(isAwake) ||
  tile.c.some((cut) => cut.some(isAwake)) ||
  isAwake(tile.m) ||
  isAwake(tile.s);

export function movingTiles(state: MotionState): Set<string> {
  const held = state.drag?.live ? state.drag.id : null;
  const out = new Set<string>();
  if (!state.moving && held === null) return out;
  for (const tile of state.tiles) {
    if (travels(tile) || (held !== null && (tile.id === held || (tile.anchor && tile.host === held)))) out.add(tile.id);
  }
  return out;
}

export function follow(tile: MotionTile, host: MotionTile): void {
  const anchor = tile.anchor!;
  const ax = host.e[anchor[1] === 'l' ? 0 : 2]!;
  const ay = host.e[anchor[0] === 't' ? 1 : 3]!;
  tile.e.forEach((e, i) => {
    const base = i % 2 ? ay : ax;
    const rel = tile.rel[i]!;
    e.x = base.x + rel.x;
    e.to = base.to + rel.to;
    e.v = base.v + rel.v;
    e.k = 1;
  });
}

export function aim(tile: MotionTile, box: Box, cell: number, motion: MotionSettings, jump: boolean): void {
  const [l, t, r, b] = tile.e as [Spring, Spring, Spring, Spring];
  const far = Math.hypot((box[0] + box[2] - l.x - r.x) / 2, (box[1] + box[3] - t.x - b.x) / 2);
  if (!jump && motion.travel === 'fold' && far > cell * 1.2) {
    tile.next = [box[0], box[1], box[2], box[3]];
    tile.s.to = 0;
    return;
  }
  tile.next = null;
  tile.e.forEach((e, i) => sendTo(e, box[i]!, jump));
  lead(l, r, motion.stretch);
  lead(t, b, motion.stretch);
  sendTo(tile.s, 100, jump);
}
