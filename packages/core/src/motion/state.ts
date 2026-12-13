import type { Corner } from '../layout/types';
import type { Box, GridInfo } from '../plan/types';
import type { Spring } from './spring';

export interface Frame {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  path: string;
  ring: string;
  scale: number;
  rx: number;
  ry: number;
  z: number;
  moving: boolean;
}

export interface MotionTile {
  id: string;
  host: string | null;
  anchor: Corner | null;
  e: Spring[];
  rel: Spring[];
  r: Spring[];
  c: Spring[][];
  m: Spring;
  s: Spring;
  rx: Spring;
  ry: Spring;
  wait: number;
  next: Box | null;
  box: Box;
  span: [number, number];
  busy: boolean;
  dirty: boolean;
  frame: Frame | null;
}

export interface Drag {
  id: string;
  size: boolean;
  live: boolean;
  startX: number;
  startY: number;
  x: number;
  y: number;
  px: number;
  py: number;
  l: number;
  t: number;
  W: number;
  H: number;
  at: number | null;
  asked: [number, number];
}

export interface MotionState {
  tiles: MotionTile[];
  grid: GridInfo;
  opened: string | null;
  drag: Drag | null;
  marked: string | null;
  rest: number;
  moving: boolean;
}

export type DragAction =
  { type: 'resize'; id: string; w: number; h: number } | { type: 'reorder'; id: string; to: string };

export interface FrameSet {
  frames: Frame[];
  changed: string[];
  moving: boolean;
}

export function createMotion(): MotionState {
  return {
    tiles: [],
    grid: { cols: 1, rows: 0, cw: 1, ch: 1, gap: 0, owners: [] },
    opened: null,
    drag: null,
    marked: null,
    rest: 0,
    moving: false,
  };
}

const indexes = new WeakMap<readonly MotionTile[], Map<string, MotionTile>>();

export function indexOf(tiles: readonly MotionTile[]): Map<string, MotionTile> {
  let index = indexes.get(tiles);
  if (!index) {
    index = new Map();
    for (const tile of tiles) if (!index.has(tile.id)) index.set(tile.id, tile);
    indexes.set(tiles, index);
  }
  return index;
}

export function findTile(state: MotionState, id: string | null): MotionTile | undefined {
  return id === null ? undefined : indexOf(state.tiles).get(id);
}

export function touch(state: MotionState, id: string): void {
  for (const tile of state.tiles) if (tile.id === id || (tile.anchor && tile.host === id)) tile.dirty = true;
}
