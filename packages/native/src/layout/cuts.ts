import type { Corner, Cuts, Size } from '../types';

export interface Shape {
  w: number;
  h: number;
  cut?: Cuts | undefined;
}

export const isLeft = (c: Corner): boolean => c[1] === 'l';
export const isTop = (c: Corner): boolean => c[0] === 't';

export const cutList = (cut: Cuts | undefined): [Corner, Size][] => Object.entries(cut ?? {}) as [Corner, Size][];

export function whole(n: number | undefined, min: number): number {
  return n !== undefined && Number.isFinite(n) ? Math.max(min, Math.floor(n)) : min;
}

export function cells(shape: Shape): [x: number, y: number][] {
  const cuts = cutList(shape.cut);
  const out: [number, number][] = [];
  for (let y = 0; y < shape.h; y++) {
    for (let x = 0; x < shape.w; x++) {
      const removed = cuts.some(
        ([c, [w, h]]) => (isLeft(c) ? x < w : x >= shape.w - w) && (isTop(c) ? y < h : y >= shape.h - h),
      );
      if (!removed) out.push([x, y]);
    }
  }
  return out;
}

function clash(a: Corner, [aw, ah]: Size, b: Corner, [bw, bh]: Size, w: number, h: number): boolean {
  const across = aw + bw >= w;
  const down = ah + bh >= h;
  if (isTop(a) === isTop(b)) return across;
  if (isLeft(a) === isLeft(b)) return down;
  return across && down;
}

export function cleanCuts(cut: Cuts | undefined, w: number, h: number): Cuts {
  const out: Cuts = {};
  for (const [corner, size] of cutList(cut)) {
    const next: Size = [Math.min(whole(size[0], 0), w - 1), Math.min(whole(size[1], 0), h - 1)];
    if (next[0] < 1 || next[1] < 1) continue;
    if (cutList(out).some(([other, taken]) => clash(corner, next, other, taken, w, h))) continue;
    out[corner] = next;
  }
  return out;
}
