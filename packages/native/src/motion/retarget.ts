import type { Inside, Plan, Target } from '../plan/types';
import type { MotionSettings } from '../settings';
import { carryTo, isAwake, sendTo, spring } from './spring';
import type { Spring } from './spring';
import { pullDrag } from './drag';
import type { MotionState, MotionTile } from './state';
import { FULL_SCALE, followHost, travelTo } from './travel';

const FRESH = 0;
const RIDES = 1;
const TRAVELS = 2;

function createTile(target: Target): MotionTile {
  const c: Spring[] = [];
  for (const cut of target.cut) for (const v of cut) c.push(spring(v));
  return {
    id: target.id,
    host: target.host,
    hostAt: -1,
    anchor: null,
    e: target.box.map((v) => spring(v)),
    rel: target.box.map(() => spring(0)),
    r: target.r.map((v) => spring(v)),
    c,
    m: spring(target.mouth),
    s: spring(FULL_SCALE),
    rx: spring(0),
    ry: spring(0),
    wait: 0,
    next: null,
    box: target.box,
    span: target.span,
    awake: false,
    busy: false,
    dirty: true,
    drawn: null,
    frame: null,
  };
}

function hasAwake(springs: Spring[]): boolean {
  for (const s of springs) if (isAwake(s)) return true;
  return false;
}

function isTileAwake(tile: MotionTile): boolean {
  if (hasAwake(tile.e) || hasAwake(tile.rel) || hasAwake(tile.r) || hasAwake(tile.c)) return true;
  return isAwake(tile.m) || isAwake(tile.s) || isAwake(tile.rx) || isAwake(tile.ry);
}

function keepsPlace(tile: MotionTile, target: Target): boolean {
  if (tile.host !== target.host || tile.anchor !== (target.inside ? target.inside.corner : null)) return false;
  return tile.span[0] === target.span[0] && tile.span[1] === target.span[1];
}

function reshape(tile: MotionTile, target: Target, how: number): void {
  const move = (s: Spring, to: number) => {
    if (how === RIDES) carryTo(s, to);
    else sendTo(s, to, how === FRESH);
  };
  for (let i = 0; i < 4; i++) {
    move(tile.r[i]!, target.r[i]!);
    for (let n = 0; n < 4; n++) move(tile.c[i * 4 + n]!, target.cut[i]![n]!);
  }
  move(tile.m, target.mouth);
}

function rideBox(tile: MotionTile, target: Target): void {
  const { next } = tile;
  const { box } = target;
  for (let i = 0; i < 4; i++) {
    const e = tile.e[i]!;
    carryTo(e, next ? e.to + box[i]! - next[i]! : box[i]!);
  }
  if (next) tile.next = [box[0], box[1], box[2], box[3]];
}

function seatInside(tile: MotionTile, host: MotionTile, inside: Inside, how: number): void {
  const left = inside.corner[1] === 'l';
  const top = inside.corner[0] === 't';
  const l = left ? inside.inset : -inside.inset - inside.W;
  const t = top ? inside.inset : -inside.inset - inside.H;
  const to = [l, t, l + inside.W, t + inside.H];
  const baseX = host.e[left ? 0 : 2]!;
  const baseY = host.e[top ? 1 : 3]!;
  for (let i = 0; i < 4; i++) {
    const rel = tile.rel[i]!;
    if (how === RIDES) {
      carryTo(rel, to[i]!);
      continue;
    }
    const base = i % 2 ? baseY : baseX;
    const e = tile.e[i]!;
    rel.x = e.x - base.x;
    rel.v = e.v - base.v;
    rel.k = 1;
    const isThere = Math.abs(rel.x - to[i]!) < 1e-6 && Math.abs(rel.v) < 1e-6;
    sendTo(rel, to[i]!, how === FRESH || isThere);
  }
  if (how !== RIDES) {
    tile.next = null;
    sendTo(tile.s, FULL_SCALE, how === FRESH);
  }
  followHost(tile, host);
}

export interface RetargetOptions {
  jump?: boolean | undefined;
  shift?: number | undefined;
  ride?: boolean | undefined;
}

export function retarget(state: MotionState, plan: Plan, motion: MotionSettings, options: RetargetOptions = {}): void {
  const { jump = false, shift = 0, ride = false } = options;
  const { targets } = plan;
  const known = new Map(state.tiles.map((tile) => [tile.id, tile]));
  const places = new Map<string, number>();
  const hows: number[] = [];
  state.grid = { cols: plan.cols, rows: plan.rows, cw: plan.cw, ch: plan.ch, gap: plan.gap, owners: plan.owners };
  state.opened = plan.opened;
  state.tiles = targets.map((target, i) => {
    const old = known.get(target.id);
    places.set(target.id, i);
    hows.push(!old || jump ? FRESH : ride && keepsPlace(old, target) ? RIDES : TRAVELS);
    return old ?? createTile(target);
  });

  const dragAt = state.drag ? places.get(state.drag.id) : undefined;
  if (dragAt === undefined) state.drag = null;
  else state.drag!.tileAt = dragAt;
  const { drag, tiles } = state;

  for (let i = 0; i < tiles.length; i++) {
    const tile = tiles[i]!;
    const target = targets[i]!;
    const how = hows[i]!;
    const isLoose = !target.inside && i !== dragAt;
    if (shift && how === TRAVELS) {
      tile.e[0]!.x += shift;
      tile.e[2]!.x += shift;
    }
    tile.host = target.host;
    tile.hostAt = target.host === null ? -1 : (places.get(target.host) ?? -1);
    tile.anchor = target.inside ? target.inside.corner : null;
    tile.box = target.box;
    tile.span = target.span;
    tile.dirty = true;
    if (how === FRESH) tile.busy = false;
    reshape(tile, target, how);
    if (how === RIDES) {
      if (isLoose) rideBox(tile, target);
      continue;
    }
    tile.wait = how === FRESH || drag || target.inside ? 0 : target.wait;
    if (isLoose) travelTo(tile, target.box, plan.cw, motion, how === FRESH);
  }

  if (drag?.size) {
    const tile = tiles[drag.tileAt]!;
    drag.x += tile.box[0] - drag.l;
    drag.y += tile.box[1] - drag.t;
    drag.l = tile.box[0];
    drag.t = tile.box[1];
    drag.asked = [tile.span[0], tile.span[1]];
  }
  pullDrag(state);

  for (let i = 0; i < tiles.length; i++) {
    const tile = tiles[i]!;
    const { inside } = targets[i]!;
    const host = inside ? tiles[tile.hostAt] : undefined;
    if (inside && host) seatInside(tile, host, inside, hows[i]!);
  }

  if (jump) state.rest = 0;
  state.moving = false;
  for (const tile of tiles) {
    const isMoving = isTileAwake(tile);
    if (isMoving) state.moving = true;
    tile.awake = isMoving || tile.wait > 0;
  }
}
