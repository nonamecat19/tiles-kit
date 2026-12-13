import { contour, trace } from '../geometry/contour';
import type { Geometry } from '../geometry/contour';
import type { MotionSettings } from '../settings';
import { TILT_UNITS } from './pointer';
import type { Frame, FrameSet, MotionState, MotionTile } from './state';
import { FULL_SCALE } from './travel';

const MARK_RING = 4;
const HELD_SCALE = 1.03;
const NOISE = 1e-9;

function readGeometry(tile: MotionTile, w: number, h: number): Geometry {
  const out = [w, h, Math.max(0, tile.m.x)];
  for (const r of tile.r) out.push(Math.max(0, r.x));
  for (let i = 0; i < 16; i++) out.push(i % 4 === 3 ? Math.max(0, tile.c[i]!.x) : tile.c[i]!.x);
  return out;
}

function isSameGeometry(a: Geometry, b: Geometry, slack: number): boolean {
  for (let i = 0; i < a.length; i++) if (Math.abs(a[i]! - b[i]!) > slack) return false;
  return true;
}

function stackOrder(state: MotionState, tile: MotionTile, held: boolean, speed: number): number {
  if (tile.anchor) return state.drag !== null && state.drag.id === tile.host ? 6 : 3;
  if (held) return 5;
  if (state.opened === tile.id) return 4;
  return speed > 60 ? 2 : 0;
}

function draw(state: MotionState, tile: MotionTile, host: MotionTile | undefined, motion: MotionSettings): Frame {
  const l = tile.e[0]!;
  const t = tile.e[1]!;
  const r = tile.e[2]!;
  const b = tile.e[3]!;
  const q = tile.busy ? motion.quant : 0;
  const speed = Math.hypot(l.v + r.v, t.v + b.v) / 2;
  const held = state.drag !== null && state.drag.id === tile.id;
  let x = q ? Math.round(l.x / q) * q : l.x;
  let y = q ? Math.round(t.x / q) * q : t.x;
  let w = Math.max(1, (q ? Math.round(r.x / q) * q : r.x) - x);
  let h = Math.max(1, (q ? Math.round(b.x / q) * q : b.x) - y);
  let scale = tile.s.x / FULL_SCALE;
  if (motion.travel === 'lift') scale *= 1 - Math.min(0.1, speed / 14000);
  if (held) scale *= HELD_SCALE;

  if (host && host.frame && tile.anchor) {
    const f = host.frame;
    const left = tile.rel[0]!.x;
    const top = tile.rel[1]!.x;
    w = Math.max(1, tile.rel[2]!.x - left);
    h = Math.max(1, tile.rel[3]!.x - top);
    x = f.x + (tile.anchor[1] === 'l' ? 0 : f.w) + left;
    y = f.y + (tile.anchor[0] === 't' ? 0 : f.h) + top;
    scale = f.scale;
    x += (x + w / 2 - f.x - f.w / 2) * (scale - 1);
    y += (y + h / 2 - f.y - f.h / 2) * (scale - 1);
  }

  const { corner } = motion;
  const ring = state.marked === tile.id ? Math.max(MARK_RING, motion.ring) : motion.ring;
  const geometry = readGeometry(tile, w, h);
  const last = tile.drawn;
  let path = tile.frame ? tile.frame.path : '';
  let both = tile.frame ? tile.frame.ring : '';
  if (
    !last ||
    last.corner !== corner ||
    last.ring !== ring ||
    !isSameGeometry(last.geometry, geometry, tile.busy ? NOISE : 0)
  ) {
    const vertices = contour(geometry);
    path = trace(vertices, corner, 0, 0, 0);
    both = ring > 0 ? path + trace(vertices, corner, ring, 0, 0) : '';
    tile.drawn = { geometry, corner, ring };
  }

  return {
    id: tile.id,
    x,
    y,
    w,
    h,
    path,
    ring: both,
    scale,
    rx: tile.rx.x / TILT_UNITS,
    ry: tile.ry.x / TILT_UNITS,
    z: stackOrder(state, tile, held, speed),
    moving: tile.busy,
  };
}

function redraw(state: MotionState, tile: MotionTile, motion: MotionSettings, changed: string[]): void {
  if (!tile.dirty && tile.frame) return;
  tile.frame = draw(state, tile, state.tiles[tile.hostAt], motion);
  tile.dirty = false;
  changed.push(tile.id);
}

export function frames(state: MotionState, motion: MotionSettings): FrameSet {
  const changed: string[] = [];
  for (const tile of state.tiles) if (!tile.anchor) redraw(state, tile, motion, changed);
  for (const tile of state.tiles) if (tile.anchor) redraw(state, tile, motion, changed);
  const all: Frame[] = [];
  for (const tile of state.tiles) all.push(tile.frame!);
  return { frames: all, changed, moving: state.moving };
}
