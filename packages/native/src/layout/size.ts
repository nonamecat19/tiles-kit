import type { Size, TileSize } from './types';

const ONE: Size = { w: 1, h: 1 };

const isCount = (n: unknown): boolean => Number.isInteger(n) && (n as number) >= 1;

export const isSize = (value: unknown): value is Size =>
  typeof value === 'object' && value !== null && isCount((value as Size).w) && isCount((value as Size).h);

export function sizeFor(size: TileSize | undefined, cols: number): Size {
  let best: Size = size ?? ONE;
  let limit = Infinity;
  for (const [key, step] of Object.entries(size?.upTo ?? {})) {
    const at = Number(key);
    if (cols <= at && at < limit && isSize(step)) {
      limit = at;
      best = step;
    }
  }
  return isSize(best) ? { w: best.w, h: best.h } : ONE;
}
