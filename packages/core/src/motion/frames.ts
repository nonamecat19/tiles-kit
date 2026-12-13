import { outlineWithRing } from '../geometry/outline';
import type { OutlineCut } from '../geometry/outline';
import type { CornerStyle, MotionSettings } from '../settings';
import { TILT } from './pointer';
import type { Spring } from './spring';
import { findTile } from './state';
import type { Frame, FrameSet, MotionState, MotionTile } from './state';

const MARK = 4;

interface Drawing {
  corner: CornerStyle;
  inputs: number[];
  path: string;
  ring: string;
}

const drawings = new WeakMap<MotionTile, Drawing>();

function drawOutline(tile: MotionTile, W: number, H: number, corner: CornerStyle, ring: number): Drawing {
  const mouth = Math.max(0, tile.m.x);
  const [tl, tr, br, bl] = tile.r.map((s) => Math.max(0, s.x)) as [number, number, number, number];
  const [ctl, ctr, cbr, cbl] = tile.c.map(([w, h, leg, seam]): OutlineCut => [
    w!.x,
    h!.x,
    leg!.x,
    Math.max(0, seam!.x),
  ]) as [OutlineCut, OutlineCut, OutlineCut, OutlineCut];
  const inputs = [W, H, ring, mouth, tl, tr, br, bl, ...ctl, ...ctr, ...cbr, ...cbl] as number[];
  const last = drawings.get(tile);
  if (last?.corner === corner && last.inputs.every((v, i) => v === inputs[i])) return last;
  const spec = { W, H, corner, mouth, r: { tl, tr, br, bl }, cut: { tl: ctl, tr: ctr, br: cbr, bl: cbl } };
  const drawing = { corner, inputs, ...outlineWithRing(spec, ring) };
  drawings.set(tile, drawing);
  return drawing;
}

function draw(state: MotionState, tile: MotionTile, host: MotionTile | undefined, motion: MotionSettings): Frame {
  const q = motion.quant;
  const snap = (v: number) => (q && tile.busy ? Math.round(v / q) * q : v);
  const [l, t, r, b] = tile.e as [Spring, Spring, Spring, Spring];
  const speed = Math.hypot(l.v + r.v, t.v + b.v) / 2;
  const held = state.drag !== null && state.drag.id === tile.id;
  let x = snap(l.x);
  let y = snap(t.x);
  let w = Math.max(1, snap(r.x) - x);
  let h = Math.max(1, snap(b.x) - y);
  let scale = tile.s.x / 100;
  if (motion.travel === 'lift') scale *= 1 - Math.min(0.1, speed / 14000);
  if (held) scale *= 1.03;

  if (host && host.frame && tile.anchor) {
    const f = host.frame;
    const [rl, rt, rr, rb] = tile.rel as [Spring, Spring, Spring, Spring];
    w = Math.max(1, rr.x - rl.x);
    h = Math.max(1, rb.x - rt.x);
    x = f.x + (tile.anchor[1] === 'l' ? 0 : f.w) + rl.x;
    y = f.y + (tile.anchor[0] === 't' ? 0 : f.h) + rt.x;
    scale = f.scale;
    x += (x + w / 2 - f.x - f.w / 2) * (scale - 1);
    y += (y + h / 2 - f.y - f.h / 2) * (scale - 1);
  }

  const width = state.marked === tile.id ? Math.max(MARK, motion.ring) : motion.ring;
  const { path, ring } = drawOutline(tile, w, h, motion.corner, width);
  let z = speed > 60 ? 2 : 0;
  if (tile.anchor) z = state.drag !== null && state.drag.id === tile.host ? 6 : 3;
  else if (held) z = 5;
  else if (state.opened === tile.id) z = 4;

  return {
    id: tile.id,
    x,
    y,
    w,
    h,
    path,
    ring,
    scale,
    rx: tile.rx.x / TILT,
    ry: tile.ry.x / TILT,
    z,
    moving: tile.busy,
  };
}

export function frames(state: MotionState, motion: MotionSettings): FrameSet {
  const changed: string[] = [];
  for (const guests of [false, true]) {
    for (const tile of state.tiles) {
      if ((tile.anchor !== null) !== guests || (!tile.dirty && tile.frame)) continue;
      tile.frame = draw(state, tile, guests ? findTile(state, tile.host) : undefined, motion);
      tile.dirty = false;
      changed.push(tile.id);
    }
  }
  return { frames: state.tiles.map((t) => t.frame!), changed, moving: state.moving };
}
