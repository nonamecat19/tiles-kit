import { CORNERS } from './types';
import type { Corner, Cuts, Shape, Size } from './types';

export const isLeft = (c: Corner): boolean => c[1] === 'l';
export const isTop = (c: Corner): boolean => c[0] === 't';

export function cutList(cut: Cuts | undefined): [Corner, Size][] {
  const out: [Corner, Size][] = [];
  for (const corner of CORNERS) {
    const size = cut?.[corner];
    if (size) out.push([corner, size]);
  }
  return out;
}

export function whole(n: number | undefined, min: number): number {
  return n !== undefined && Number.isFinite(n) ? Math.max(min, Math.floor(n)) : min;
}

export function cells(shape: Shape): [x: number, y: number][] {
  const cuts = cutList(shape.cut);
  const out: [number, number][] = [];
  for (let y = 0; y < shape.h; y++) {
    for (let x = 0; x < shape.w; x++) {
      const removed = cuts.some(
        ([c, { w, h }]) => (isLeft(c) ? x < w : x >= shape.w - w) && (isTop(c) ? y < h : y >= shape.h - h),
      );
      if (!removed) out.push([x, y]);
    }
  }
  return out;
}

function clash(a: Corner, sizeA: Size, b: Corner, sizeB: Size, w: number, h: number): boolean {
  const across = sizeA.w + sizeB.w >= w;
  const down = sizeA.h + sizeB.h >= h;
  if (isTop(a) === isTop(b)) return across;
  if (isLeft(a) === isLeft(b)) return down;
  return across && down;
}

export function cleanCuts(cut: Cuts | undefined, w: number, h: number): Cuts {
  const out: { [C in Corner]?: Size } = {};
  for (const [corner, size] of cutList(cut)) {
    const next: Size = { w: Math.min(whole(size.w, 0), w - 1), h: Math.min(whole(size.h, 0), h - 1) };
    if (next.w < 1 || next.h < 1) continue;
    if (cutList(out).some(([other, taken]) => clash(corner, next, other, taken, w, h))) continue;
    out[corner] = next;
  }
  return out;
}
