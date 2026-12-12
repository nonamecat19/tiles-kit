import type { MotionSettings } from '../settings';
import { touch } from './state';
import type { Drag, DragAction, MotionState } from './state';
import { FULL_SCALE, travelTo } from './travel';

const THRESHOLD = 4;
const REORDER_MS = 220;
const MAX_ROW_SPAN = 8;
const LEAST_CELL = 0.7;

export function pullDrag(state: MotionState): void {
  const drag = state.drag;
  const tile = drag ? state.tiles[drag.tileAt] : undefined;
  if (!drag || !tile || !drag.live) return;
  const { cw, ch } = state.grid;
  const dx = drag.px - drag.x;
  const dy = drag.py - drag.y;
  const l = drag.size ? drag.l : drag.l + dx;
  const t = drag.size ? drag.t : drag.t + dy;
  const W = drag.size ? Math.max(cw * LEAST_CELL, drag.W + dx) : drag.W;
  const H = drag.size ? Math.max(ch * LEAST_CELL, drag.H + dy) : drag.H;
  tile.next = null;
  tile.awake = true;
  tile.s.to = FULL_SCALE;
  tile.e[0]!.to = l;
  tile.e[1]!.to = t;
  tile.e[2]!.to = l + W;
  tile.e[3]!.to = t + H;
  for (const e of tile.e) e.k = 1;
}

export function pickUp(state: MotionState, id: string, x: number, y: number, grip = false): string | null {
  const hit = state.tiles.find((tile) => tile.id === id);
  if (!hit) return null;
  const tile = state.tiles[hit.hostAt] ?? hit;
  const l = tile.e[0]!.x;
  const t = tile.e[1]!.x;
  state.drag = {
    id: tile.id,
    tileAt: state.tiles.indexOf(tile),
    size: grip,
    live: false,
    startX: x,
    startY: y,
    x,
    y,
    px: x,
    py: y,
    l,
    t,
    W: tile.e[2]!.x - l,
    H: tile.e[3]!.x - t,
    at: null,
    asked: [tile.span[0], tile.span[1]],
  };
  touch(state, tile.id);
  return tile.id;
}

function askResize(state: MotionState, drag: Drag): DragAction | null {
  const { cw, ch, gap, cols } = state.grid;
  const W = Math.max(cw * LEAST_CELL, drag.W + drag.px - drag.x);
  const H = Math.max(ch * LEAST_CELL, drag.H + drag.py - drag.y);
  const w = Math.max(1, Math.min(cols, Math.round((W + gap) / (cw + gap))));
  const h = Math.max(1, Math.min(MAX_ROW_SPAN, Math.round((H + gap) / (ch + gap))));
  if (w === drag.asked[0] && h === drag.asked[1]) return null;
  drag.asked = [w, h];
  return { type: 'resize', id: drag.id, w, h };
}

function askReorder(state: MotionState, drag: Drag, now: number): DragAction | null {
  const { cw, ch, gap, cols, rows, owners } = state.grid;
  const x = Math.floor(drag.px / (cw + gap));
  const y = Math.floor(drag.py / (ch + gap));
  const to = x >= 0 && y >= 0 && x < cols && y < rows ? owners[y * cols + x] : null;
  if (!to || to === drag.id || (drag.at !== null && now - drag.at <= REORDER_MS)) return null;
  drag.at = now;
  return { type: 'reorder', id: drag.id, to };
}

export function dragTo(state: MotionState, x: number, y: number, now: number): DragAction | null {
  const drag = state.drag;
  if (!drag) return null;
  if (!drag.live && Math.hypot(x - drag.startX, y - drag.startY) < THRESHOLD) return null;
  drag.live = true;
  drag.px = x;
  drag.py = y;
  pullDrag(state);
  state.moving = true;
  return drag.size ? askResize(state, drag) : askReorder(state, drag, now);
}

export function drop(state: MotionState, motion: MotionSettings): string | null {
  const drag = state.drag;
  if (!drag) return null;
  state.drag = null;
  const tile = state.tiles[drag.tileAt];
  if (tile) travelTo(tile, tile.box, state.grid.cw, motion, false);
  touch(state, drag.id);
  state.moving = true;
  return drag.id;
}
