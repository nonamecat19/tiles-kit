import type { Tone } from '@tiles-kit/components';
import type { Corner, Cuts, Material, Size, TileOptions, TileSize } from '@tiles-kit/core';

export interface TileLook {
  id: string;
  size?: TileSize | undefined;
  sizePlain?: TileSize | undefined;
  tone?: Tone | undefined;
  cut?: Cuts | undefined;
  slot?: string | undefined;
  area?: string | undefined;
  material?: Material | undefined;
  label?: string | undefined;
}

const CORNERS: readonly Corner[] = ['tl', 'tr', 'br', 'bl'];

function onlyCut(cut: Cuts | undefined): (Size & { corner: Corner }) | undefined {
  const corners = CORNERS.filter((corner) => cut?.[corner]);
  const corner = corners[0];
  return corner && corners.length === 1 ? { corner, ...cut![corner]! } : undefined;
}

export const tileOptions = ({ size, sizePlain, cut }: TileLook): TileOptions => ({ size, sizePlain, cut });

export function tileMarks({ id, size, tone, cut, slot, area, material, label }: TileLook) {
  const one = onlyCut(cut);
  return {
    'data-tile': id,
    'data-w': size?.w,
    'data-h': size?.h,
    'data-cut': one?.corner,
    'data-cut-w': one?.w,
    'data-cut-h': one?.h,
    'data-tone': tone,
    'data-slot': slot,
    'data-area': area,
    'data-mat': material,
    'data-label': label,
  };
}
