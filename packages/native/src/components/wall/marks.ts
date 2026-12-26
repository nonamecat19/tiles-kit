import { isAwake } from '../../motion/spring';
import type { MotionState, MotionTile } from '../../motion/state';
import { leanOf } from './host';

export type Mark = '' | 'lean' | 'moving';

export interface Marks {
  readonly moving: boolean;
  of(id: string): Mark;
  subscribe(listener: () => void): () => void;
  sync(motion: MotionState): void;
}

const travels = ({ e, rel, r, c, m, s }: MotionTile) =>
  isAwake(m) || isAwake(s) || [e, rel, r, c].some((springs) => springs.some(isAwake));

function movingTiles({ tiles, moving, drag }: MotionState): Set<string> {
  const held = drag?.live ? drag.id : null;
  if (!moving && held === null) return new Set();
  const isHeld = ({ id, anchor, host }: MotionTile) => held !== null && (id === held || (anchor && host === held));
  return new Set(tiles.filter((tile) => isHeld(tile) || travels(tile)).map(({ id }) => id));
}

export function createMarks(): Marks {
  const listeners = new Set<() => void>();
  let marks = new Map<string, Mark>();
  let isMoving = false;
  return {
    get moving() {
      return isMoving;
    },
    of: (id) => marks.get(id) ?? '',
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    sync(motion) {
      if (!listeners.size) return;
      const moving = movingTiles(motion);
      const next = new Map<string, Mark>();
      for (const { id, frame } of motion.tiles) {
        if (moving.has(id) || (moving.size > 0 && marks.get(id) === 'moving')) next.set(id, 'moving');
        else if (frame && (leanOf(frame.rx) || leanOf(frame.ry))) next.set(id, 'lean');
      }
      const isSame = next.size === marks.size && [...next].every(([id, mark]) => marks.get(id) === mark);
      marks = next;
      isMoving = [...next.values()].includes('moving');
      if (!isSame) for (const listener of [...listeners]) listener();
    },
  };
}
