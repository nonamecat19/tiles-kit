import type { Size, TileSize } from './types';

const ONE: Size = { w: 1, h: 1 };

export const isCount = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 1;

export const isSize = (size: unknown): size is Size =>
  typeof size === 'object' && size !== null && isCount((size as Size).w) && isCount((size as Size).h);

export function sizeFor(size: TileSize | undefined, cols: number): Size {
  let best: Size | undefined = size;
  let limit = Infinity;
  for (const [text, step] of Object.entries(size?.upTo ?? {})) {
    const at = Number(text);
    if (cols <= at && at < limit && isSize(step)) {
      limit = at;
      best = step;
    }
  }
  return isSize(best) ? { w: best.w, h: best.h } : ONE;
}
