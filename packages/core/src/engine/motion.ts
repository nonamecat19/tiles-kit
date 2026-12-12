import { outlineWithRing } from '../shape';
import type { OutlineCut } from '../shape';
import { advance, lead, spring } from '../spring';
import type { Spring } from '../spring';
import type { Corner, CornerStyle } from '../types';
import type { Box, GridInfo, Plan, Target } from './plan';
import type { MotionSettings } from './settings';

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
  focused: string | null;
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

const STEP = 1 / 240;
const MAX_DT = 0.034;
const THRESHOLD = 4;
const REORDER_MS = 220;
const TILT = 20;
const MAX_SPAN = 8;
const MARK = 4;

export function createMotion(): MotionState {
  return {
    tiles: [],
    grid: { cols: 1, rows: 0, cw: 1, ch: 1, gap: 0, owners: [] },
    focused: null,
    drag: null,
    marked: null,
    rest: 0,
    moving: false,
  };
}

function awake(s: Spring): boolean {
  return s.x !== s.to || s.v !== 0;
}

function go(s: Spring, to: number, jump: boolean): void {
  s.to = to;
  if (jump) {
    s.x = to;
    s.v = 0;
  }
}

function carry(s: Spring, to: number): void {
  if (awake(s)) {
    s.x += to - s.to;
    s.to = to;
  } else go(s, to, true);
}

const indexes = new WeakMap<readonly MotionTile[], Map<string, MotionTile>>();

function indexOf(tiles: readonly MotionTile[]): Map<string, MotionTile> {
  let index = indexes.get(tiles);
  if (!index) {
    index = new Map();
    for (const tile of tiles) if (!index.has(tile.id)) index.set(tile.id, tile);
    indexes.set(tiles, index);
  }
  return index;
}

function findTile(state: MotionState, id: string | null): MotionTile | undefined {
  return id === null ? undefined : indexOf(state.tiles).get(id);
}

const leans = (tile: MotionTile) => awake(tile.rx) || awake(tile.ry);

const travels = (tile: MotionTile) =>
  tile.e.some(awake) ||
  tile.rel.some(awake) ||
  tile.r.some(awake) ||
  tile.c.some((cut) => cut.some(awake)) ||
  awake(tile.m) ||
  awake(tile.s);

export function movingTiles(state: MotionState): Set<string> {
  const held = state.drag?.live ? state.drag.id : null;
  const out = new Set<string>();
  if (!state.moving && held === null) return out;
  for (const tile of state.tiles) {
    if (travels(tile) || (held !== null && (tile.id === held || (tile.anchor && tile.host === held)))) out.add(tile.id);
  }
  return out;
}

function follow(tile: MotionTile, host: MotionTile): void {
  const anchor = tile.anchor!;
  const ax = host.e[anchor[1] === 'l' ? 0 : 2]!;
  const ay = host.e[anchor[0] === 't' ? 1 : 3]!;
  tile.e.forEach((e, i) => {
    const base = i % 2 ? ay : ax;
    const rel = tile.rel[i]!;
    e.x = base.x + rel.x;
    e.to = base.to + rel.to;
    e.v = base.v + rel.v;
    e.k = 1;
  });
}

function aim(tile: MotionTile, box: Box, cell: number, motion: MotionSettings, jump: boolean): void {
  const [l, t, r, b] = tile.e as [Spring, Spring, Spring, Spring];
  const far = Math.hypot((box[0] + box[2] - l.x - r.x) / 2, (box[1] + box[3] - t.x - b.x) / 2);
  if (!jump && motion.travel === 'fold' && far > cell * 1.2) {
    tile.next = [box[0], box[1], box[2], box[3]];
    tile.s.to = 0;
    return;
  }
  tile.next = null;
  tile.e.forEach((e, i) => go(e, box[i]!, jump));
  lead(l, r, motion.stretch);
  lead(t, b, motion.stretch);
  go(tile.s, 100, jump);
}

function pullDrag(state: MotionState): void {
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

function createTile(target: Target): MotionTile {
  return {
    id: target.id,
    host: target.host,
    anchor: null,
    e: target.box.map((v) => spring(v)),
    rel: target.box.map(() => spring(0)),
    r: target.r.map((v) => spring(v)),
    c: target.cut.map((c) => c.map((v) => spring(v))),
    m: spring(target.mouth),
    s: spring(100),
    rx: spring(0),
    ry: spring(0),
    wait: 0,
    next: null,
    box: target.box,
    span: target.span,
    busy: false,
    dirty: true,
    frame: null,
  };
}

export function retarget(
  state: MotionState,
  plan: Plan,
  motion: MotionSettings,
  jump = false,
  shift = 0,
  ride = false,
): void {
  const old = indexOf(state.tiles);
  const fresh = new Set<string>();
  const riding = new Set<string>();
  state.grid = { cols: plan.cols, rows: plan.rows, cw: plan.cw, ch: plan.ch, gap: plan.gap, owners: plan.owners };
  state.focused = plan.focused;
  state.tiles = plan.targets.map((target) => {
    const known = old.get(target.id);
    if (known) return known;
    fresh.add(target.id);
    return createTile(target);
  });
  if (state.drag && !findTile(state, state.drag.id)) state.drag = null;
  const drag = state.drag;

  state.tiles.forEach((tile, i) => {
    const target = plan.targets[i]!;
    const now = jump || fresh.has(tile.id);
    const anchor = target.inside ? target.inside.corner : null;
    const same = tile.host === target.host && tile.anchor === anchor && tile.span.every((v, n) => v === target.span[n]);
    const rides = ride && !now && same;
    const move = rides ? carry : (s: Spring, to: number) => go(s, to, now);
    if (rides) riding.add(tile.id);
    if (rides && !anchor && drag?.id !== tile.id) {
      const { next } = tile;
      tile.e.forEach((e, n) => carry(e, next ? e.to + target.box[n]! - next[n]! : target.box[n]!));
      if (next) tile.next = [...target.box];
    }
    if (shift && !now && !rides) {
      tile.e[0]!.x += shift;
      tile.e[2]!.x += shift;
    }
    tile.host = target.host;
    tile.box = target.box;
    tile.span = target.span;
    if (now) tile.busy = false;
    tile.dirty = true;
    tile.anchor = anchor;
    target.r.forEach((v, n) => move(tile.r[n]!, v));
    target.cut.forEach((c, n) => c.forEach((v, m) => move(tile.c[n]![m]!, v)));
    move(tile.m, target.mouth);
    if (rides) return;
    tile.wait = now || drag || target.inside ? 0 : target.wait;
    if (!target.inside && drag?.id !== tile.id) aim(tile, target.box, plan.cw, motion, now);
  });

  if (drag?.size) {
    const tile = findTile(state, drag.id)!;
    drag.x += tile.box[0] - drag.l;
    drag.y += tile.box[1] - drag.t;
    drag.l = tile.box[0];
    drag.t = tile.box[1];
    drag.asked = [tile.span[0], tile.span[1]];
  }
  pullDrag(state);

  state.tiles.forEach((tile, i) => {
    const inside = plan.targets[i]!.inside;
    const host = inside && findTile(state, inside.host);
    if (!inside || !host) return;
    const now = jump || fresh.has(tile.id);
    const left = inside.corner[1] === 'l';
    const top = inside.corner[0] === 't';
    const l = left ? inside.inset : -inside.inset - inside.W;
    const t = top ? inside.inset : -inside.inset - inside.H;
    const ax = host.e[left ? 0 : 2]!;
    const ay = host.e[top ? 1 : 3]!;
    const to = [l, t, l + inside.W, t + inside.H];
    if (riding.has(tile.id)) {
      tile.rel.forEach((rel, n) => carry(rel, to[n]!));
      follow(tile, host);
      return;
    }
    tile.rel.forEach((rel, n) => {
      const base = n % 2 ? ay : ax;
      const e = tile.e[n]!;
      rel.x = e.x - base.x;
      rel.v = e.v - base.v;
      rel.k = 1;
      go(rel, to[n]!, now);
      if (Math.abs(rel.x - rel.to) < 1e-6 && Math.abs(rel.v) < 1e-6) go(rel, to[n]!, true);
    });
    tile.next = null;
    go(tile.s, 100, now);
    follow(tile, host);
  });

  if (jump) state.rest = 0;
  state.moving = state.tiles.some((tile) => travels(tile) || leans(tile));
}

function nudge(tile: MotionTile, s: Spring, stiff: number, damp: number): boolean {
  if (!awake(s)) return false;
  tile.dirty = true;
  return advance(s, STEP, stiff, damp);
}

function stepTile(tile: MotionTile, held: boolean, motion: MotionSettings): boolean {
  if (tile.wait > 0) {
    tile.wait -= STEP;
    return true;
  }
  let on = false;
  const stiff = held ? 900 : motion.stiff;
  const damp = held ? 1 : motion.damp;
  for (const s of tile.anchor ? tile.rel : tile.e) on = nudge(tile, s, stiff, damp) || on;
  for (const s of tile.r) on = nudge(tile, s, stiff, damp) || on;
  for (const c of tile.c) for (const s of c) on = nudge(tile, s, stiff, damp) || on;
  on = nudge(tile, tile.m, stiff, damp) || on;
  on = nudge(tile, tile.s, tile.next || (tile.s.x < 99 && tile.s.to === 100) ? 520 : 260, 1) || on;
  on = nudge(tile, tile.rx, 160, 0.8) || on;
  on = nudge(tile, tile.ry, 160, 0.8) || on;
  if (tile.next && tile.s.x < 6) {
    const next = tile.next;
    tile.e.forEach((e, i) => go(e, next[i]!, true));
    tile.next = null;
    tile.s.to = 100;
    tile.dirty = true;
    on = true;
  }
  return on;
}

export function step(state: MotionState, dt: number, motion: MotionSettings): boolean {
  if (!state.moving) return false;
  state.rest += Math.max(0, Math.min(MAX_DT, dt));
  const held = state.drag ? state.drag.id : null;
  while (state.moving && state.rest >= STEP - 1e-6) {
    state.rest -= STEP;
    let on = false;
    for (const tile of state.tiles) {
      tile.busy = stepTile(tile, tile.id === held, motion);
      on = tile.busy || on;
    }
    state.moving = on;
  }
  for (const tile of state.tiles) {
    const host = tile.anchor && findTile(state, tile.host);
    if (!host) continue;
    if (host.dirty) tile.dirty = true;
    if (host.busy) tile.busy = true;
    follow(tile, host);
  }
  if (!state.moving) state.rest = 0;
  return state.moving;
}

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
  else if (state.focused === tile.id) z = 4;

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

export function hitTile(state: MotionState, x: number, y: number): string | null {
  let best: MotionTile | null = null;
  for (const tile of state.tiles) {
    const [l, t, r, b] = tile.e as [Spring, Spring, Spring, Spring];
    if (x < l.x || x > r.x || y < t.x || y > b.x) continue;
    const holed = tile.c.some((c, i) => {
      const inX = i === 0 || i === 3 ? x < l.x + c[0]!.x : x > r.x - c[0]!.x;
      const inY = i < 2 ? y < t.x + c[1]!.x : y > b.x - c[1]!.x;
      return inX && inY;
    });
    if (!holed && (!best || (tile.frame?.z ?? 0) >= (best.frame?.z ?? 0))) best = tile;
  }
  return best ? best.id : null;
}

export function tiltTo(state: MotionState, id: string | null, x: number, y: number, tilt: number): void {
  if (!tilt) return;
  for (const tile of state.tiles) {
    const on = tile.id === id;
    const w = tile.e[2]!.x - tile.e[0]!.x || 1;
    const h = tile.e[3]!.x - tile.e[1]!.x || 1;
    tile.ry.to = on ? ((x - tile.e[0]!.x) / w - 0.5) * 2 * tilt * TILT : 0;
    tile.rx.to = on ? (0.5 - (y - tile.e[1]!.x) / h) * 2 * tilt * TILT : 0;
    if (awake(tile.rx) || awake(tile.ry)) state.moving = true;
  }
}

function touch(state: MotionState, id: string): void {
  for (const tile of state.tiles) if (tile.id === id || (tile.anchor && tile.host === id)) tile.dirty = true;
}

export function mark(state: MotionState, id: string | null): void {
  if (state.marked === id) return;
  if (state.marked !== null) touch(state, state.marked);
  state.marked = id;
  if (id !== null) touch(state, id);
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
