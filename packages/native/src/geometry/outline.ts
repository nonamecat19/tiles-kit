import { contour, trace } from './contour';
import type { Geometry } from './contour';
import type { Corner } from '../layout/types';
import type { CornerStyle } from '../settings';

export type OutlineCut = readonly [w: number, h: number, leg: number, seam?: number];

export interface OutlineSpec {
  W: number;
  H: number;
  r: Record<Corner, number>;
  cut?: Partial<Record<Corner, OutlineCut>>;
  mouth?: number;
  corner?: CornerStyle;
  inset?: number;
  x?: number;
  y?: number;
}

function pushCut(geometry: Geometry, cut: OutlineCut | undefined): void {
  if (cut) geometry.push(cut[0], cut[1], cut[2], cut[3] ?? 0);
  else geometry.push(0, 0, 0, 0);
}

export function outline(spec: OutlineSpec): string {
  const { W, H, r, cut = {}, mouth = 0, corner = 'round', inset = 0, x = 0, y = 0 } = spec;
  const geometry: Geometry = [W, H, mouth, r.tl, r.tr, r.br, r.bl];
  pushCut(geometry, cut.tl);
  pushCut(geometry, cut.tr);
  pushCut(geometry, cut.br);
  pushCut(geometry, cut.bl);
  return trace(contour(geometry), corner, inset, x, y);
}
