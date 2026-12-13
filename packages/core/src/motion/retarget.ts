import type { Plan, Target } from '../plan/types';
import type { MotionSettings } from '../settings';
import { pullDrag } from './drag';
import { carryTo, sendTo, spring } from './spring';
import type { Spring } from './spring';
import { findTile, indexOf } from './state';
import type { MotionState, MotionTile } from './state';
import { aim, follow, leans, travels } from './travel';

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

export interface RetargetOptions {
  jump?: boolean | undefined;
  shift?: number | undefined;
  ride?: boolean | undefined;
}

export function retarget(
  state: MotionState,
  plan: Plan,
  motion: MotionSettings,
  { jump = false, shift = 0, ride = false }: RetargetOptions = {},
): void {
  const old = indexOf(state.tiles);
  const fresh = new Set<string>();
  const riding = new Set<string>();
  state.grid = { cols: plan.cols, rows: plan.rows, cw: plan.cw, ch: plan.ch, gap: plan.gap, owners: plan.owners };
  state.opened = plan.opened;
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
    const move = rides ? carryTo : (s: Spring, to: number) => sendTo(s, to, now);
    if (rides) riding.add(tile.id);
    if (rides && !anchor && drag?.id !== tile.id) {
      const { next } = tile;
      tile.e.forEach((e, n) => carryTo(e, next ? e.to + target.box[n]! - next[n]! : target.box[n]!));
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
      tile.rel.forEach((rel, n) => carryTo(rel, to[n]!));
      follow(tile, host);
      return;
    }
    tile.rel.forEach((rel, n) => {
      const base = n % 2 ? ay : ax;
      const e = tile.e[n]!;
      rel.x = e.x - base.x;
      rel.v = e.v - base.v;
      rel.k = 1;
      sendTo(rel, to[n]!, now);
      if (Math.abs(rel.x - rel.to) < 1e-6 && Math.abs(rel.v) < 1e-6) sendTo(rel, to[n]!, true);
    });
    tile.next = null;
    sendTo(tile.s, 100, now);
    follow(tile, host);
  });

  if (jump) state.rest = 0;
  state.moving = state.tiles.some((tile) => travels(tile) || leans(tile));
}
