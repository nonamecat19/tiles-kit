import type { Model } from '../arrangement/model';
import type { Areas, Corner, Cuts, TileSize } from '../layout/types';
import type { Breaks, Settings } from '../settings';

export interface TileOptions {
  readonly size?: TileSize | undefined;
  readonly sizePlain?: TileSize | undefined;
  readonly cut?: Cuts | undefined;
}

export interface TileSpec extends TileOptions {
  readonly id: string;
  readonly slot?: string | undefined;
  readonly area?: string | undefined;
}

export type Box = [left: number, top: number, right: number, bottom: number];

export type CutTarget = [w: number, h: number, leg: number, seam: number];

export interface Inside {
  host: string;
  corner: Corner;
  inset: number;
  W: number;
  H: number;
}

export interface Target {
  id: string;
  host: string | null;
  cell: [x: number, y: number];
  span: [w: number, h: number];
  box: Box;
  r: [number, number, number, number];
  cut: [CutTarget, CutTarget, CutTarget, CutTarget];
  mouth: number;
  inside: Inside | null;
  wait: number;
  full: boolean;
  away: boolean;
}

export interface GridInfo {
  cols: number;
  rows: number;
  cw: number;
  ch: number;
  gap: number;
  owners: (string | null)[];
}

export interface Plan extends GridInfo {
  width: number;
  height: number;
  R: number;
  J: number;
  concave: number;
  order: string[];
  targets: Target[];
  missing: string[];
  opened: string | null;
}

export interface PlanInput {
  specs: readonly TileSpec[];
  width: number;
  settings: Settings;
  model: Model;
  cols?: number | undefined;
  breaks?: Breaks | undefined;
  areas?: Areas | undefined;
}
