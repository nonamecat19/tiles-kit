import type { Box } from '../plan/types';
import type { MotionSettings } from '../settings';
import { lead, sendTo } from '../spring';
import type { MotionTile } from './state';

export const FULL_SCALE = 100;

const FOLD_CELLS = 1.2;

export function travelTo(tile: MotionTile, box: Box, cell: number, motion: MotionSettings, jump: boolean): void {
  const l = tile.e[0]!;
  const t = tile.e[1]!;
  const r = tile.e[2]!;
  const b = tile.e[3]!;
  tile.awake = true;
  if (!jump && motion.travel === 'fold') {
    const far = Math.hypot((box[0] + box[2] - l.x - r.x) / 2, (box[1] + box[3] - t.x - b.x) / 2);
    if (far > cell * FOLD_CELLS) {
      tile.next = [box[0], box[1], box[2], box[3]];
      tile.s.to = 0;
      return;
    }
  }
  tile.next = null;
  for (let i = 0; i < 4; i++) sendTo(tile.e[i]!, box[i]!, jump);
  lead(l, r, motion.stretch);
  lead(t, b, motion.stretch);
  sendTo(tile.s, FULL_SCALE, jump);
}

export function followHost(tile: MotionTile, host: MotionTile): void {
  const baseX = host.e[tile.anchor![1] === 'l' ? 0 : 2]!;
  const baseY = host.e[tile.anchor![0] === 't' ? 1 : 3]!;
  for (let i = 0; i < 4; i++) {
    const base = i % 2 ? baseY : baseX;
    const e = tile.e[i]!;
    const rel = tile.rel[i]!;
    e.x = base.x + rel.x;
    e.to = base.to + rel.to;
    e.v = base.v + rel.v;
    e.k = 1;
  }
}
