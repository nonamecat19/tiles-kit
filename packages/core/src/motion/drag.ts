import type { MotionSettings } from '../settings';
import type { Spring } from './spring';
import { findTile, touch } from './state';
import type { DragAction, MotionState } from './state';
import { aim } from './travel';

const THRESHOLD = 4;

const REORDER_MS = 220;

const MAX_SPAN = 8;

export function pullDrag(state: MotionState): void {
  const d = state.drag;
  const tile = d && findTile(state, d.id);
  if (!d || !tile || !d.live) return;
  const { cw, ch } = state.grid;
  const dx = d.px - d.x;
  const dy = d.py - d.y;
  const l = d.size ? d.l : d.l + dx;
  const t = d.size ? d.t : d.t + dy;
  const W = d.size ? Math.max(cw * 0.7, d.W + dx) : d.W;
  const H = d.size ? Math.max(ch * 0.7, d.H + dy) : d.H;
  const to = [l, t, l + W, t + H];
  tile.next = null;
  tile.s.to = 100;
  tile.e.forEach((e, i) => {
    e.to = to[i]!;
    e.k = 1;
  });
}

export function pickUp(state: MotionState, id: string, x: number, y: number, grip = false): string | null {
  const hit = findTile(state, id);
  const tile = hit && (findTile(state, hit.host) ?? hit);
  if (!tile) return null;
  const [l, t, r, b] = tile.e as [Spring, Spring, Spring, Spring];
  state.drag = {
    id: tile.id,
    size: grip,
    live: false,
    startX: x,
    startY: y,
    x,
    y,
    px: x,
    py: y,
    l: l.x,
    t: t.x,
    W: r.x - l.x,
    H: b.x - t.x,
    at: null,
    asked: [tile.span[0], tile.span[1]],
  };
  touch(state, tile.id);
  return tile.id;
}

export function dragTo(state: MotionState, x: number, y: number, now: number): DragAction | null {
  const d = state.drag;
  if (!d) return null;
  if (!d.live && Math.hypot(x - d.startX, y - d.startY) < THRESHOLD) return null;
  d.live = true;
  d.px = x;
  d.py = y;
  pullDrag(state);
  state.moving = true;
  const { cw, ch, gap, cols, rows, owners } = state.grid;
  if (d.size) {
    const W = Math.max(cw * 0.7, d.W + x - d.x);
    const H = Math.max(ch * 0.7, d.H + y - d.y);
    const w = Math.max(1, Math.min(cols, Math.round((W + gap) / (cw + gap))));
    const h = Math.max(1, Math.min(MAX_SPAN, Math.round((H + gap) / (ch + gap))));
    if (w === d.asked[0] && h === d.asked[1]) return null;
    d.asked = [w, h];
    return { type: 'resize', id: d.id, w, h };
  }
  const cx = Math.floor(x / (cw + gap));
  const cy = Math.floor(y / (ch + gap));
  const to = cx >= 0 && cy >= 0 && cx < cols && cy < rows ? owners[cy * cols + cx] : null;
  if (!to || to === d.id || (d.at !== null && now - d.at <= REORDER_MS)) return null;
  d.at = now;
  return { type: 'reorder', id: d.id, to };
}

export function drop(state: MotionState, motion: MotionSettings): string | null {
  const d = state.drag;
  if (!d) return null;
  state.drag = null;
  const tile = findTile(state, d.id);
  if (tile) aim(tile, tile.box, state.grid.cw, motion, false);
  touch(state, d.id);
  state.moving = true;
  return d.id;
}
