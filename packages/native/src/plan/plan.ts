import { syncOrder } from '../arrangement/model';
import { jointRadius, offset, seatRadius } from '../geometry/radii';
import { isLeft, isTop, whole } from '../layout/cuts';
import { seatGuests } from '../layout/guests';
import type { Seating } from '../layout/guests';
import { pack } from '../layout/pack';
import { sizeFor } from '../layout/size';
import { CORNERS } from '../layout/types';
import type { Board, Corner, Item, PackOptions, Placed } from '../layout/types';
import { columnsFor } from '../settings';
import type { Settings } from '../settings';
import type { Box, CutTarget, Plan, PlanInput, Target, TileSpec } from './types';

interface Metrics {
  cw: number;
  ch: number;
  gap: number;
  R: number;
  J: number;
  concave: number;
  outer: Box;
}

interface Cover {
  full: boolean;
  away: boolean;
}

const spanX = (m: Metrics, cells: number): number => cells * (m.cw + m.gap);
const spanY = (m: Metrics, cells: number): number => cells * (m.ch + m.gap);
const noCut = (): CutTarget => [0, 0, 0, 0];

function measure(board: Board, width: number, settings: Settings): Metrics {
  const { gap, corner } = settings;
  const cw = settings.layout === 'rail' ? settings.cell || 60 : (width - (board.cols - 1) * gap) / board.cols;
  const ch = cw * settings.aspect;
  const R = Math.max(0, Math.min(settings.r, cw / 2, ch / 2));
  const J = jointRadius(R, gap, settings.joint);
  const right = board.cols * (cw + gap) - gap;
  const bottom = Math.max(0, board.rows * (ch + gap) - gap);
  return { cw, ch, gap, R, J, concave: offset(J, gap, corner), outer: [0, 0, right, bottom] };
}

function aimCorner(board: Board, m: Metrics, tile: Placed, corner: Corner): { r: number; cut: CutTarget } {
  const left = isLeft(corner);
  const top = isTop(corner);
  const hasNeighbour = (x: number, y: number) => {
    const owner = board.at(x, y);
    return owner !== undefined && owner !== tile.id;
  };
  const x = left ? tile.x : tile.x + tile.w - 1;
  const y = top ? tile.y : tile.y + tile.h - 1;
  const r = hasNeighbour(x + (left ? -1 : 1), y) || hasNeighbour(x, y + (top ? -1 : 1)) ? m.J : m.R;
  const size = tile.cut[corner];
  if (!size) return { r, cut: noCut() };
  const { w, h } = size;
  const joined = hasNeighbour(left ? tile.x + w - 1 : tile.x + tile.w - w, top ? tile.y + h - 1 : tile.y + tile.h - h);
  return { r, cut: [spanX(m, w), spanY(m, h), joined ? m.concave : m.R, joined ? m.gap : 0] };
}

function aimPlaced(board: Board, m: Metrics, tile: Placed, cover: Cover, stagger: number): Target {
  const { x, y, w, h } = tile;
  const corners = CORNERS.map((corner) => (cover.full ? { r: m.R, cut: noCut() } : aimCorner(board, m, tile, corner)));
  return {
    id: tile.id,
    host: tile.host ?? null,
    cell: [x, y],
    span: [w, h],
    box: cover.full ? m.outer : [spanX(m, x), spanY(m, y), spanX(m, x + w) - m.gap, spanY(m, y + h) - m.gap],
    r: corners.map((c) => c.r) as Target['r'],
    cut: corners.map((c) => c.cut) as Target['cut'],
    mouth: m.J,
    inside: null,
    wait: ((x + y * 1.4) * stagger) / 1000,
    ...cover,
  };
}

function aimInside(m: Metrics, seating: Seating<Item>, host: Placed, cover: Cover, settings: Settings): Target {
  const { corner, size } = seating;
  const { inset } = settings;
  const { gap } = m;
  const left = isLeft(corner);
  const top = isTop(corner);
  const w = Math.min(whole(size.w, 1), Math.max(1, host.w - 1));
  const h = Math.min(whole(size.h, 1), host.h);
  const W = Math.max(1, spanX(m, w) - gap - inset);
  const H = Math.max(1, Math.min(spanY(m, h) - gap, spanY(m, host.h) - gap - inset) - inset);
  const l = left ? spanX(m, host.x) + inset : spanX(m, host.x + host.w) - gap - inset - W;
  const t = top ? spanY(m, host.y) + inset : spanY(m, host.y + host.h) - gap - inset - H;
  const r = cover.full ? m.R : seatRadius(m.R, inset, settings.seat, W, H);
  return {
    id: seating.guest.id,
    host: host.id,
    cell: [host.x + (left ? 0 : host.w - w), host.y + (top ? 0 : host.h - h)],
    span: [w, h],
    box: cover.full ? m.outer : [l, t, l + W, t + H],
    r: [r, r, r, r],
    cut: [noCut(), noCut(), noCut(), noCut()],
    mouth: m.J,
    inside: cover.full ? null : { host: host.id, corner, inset, W, H },
    wait: 0,
    ...cover,
  };
}

function findOwners(board: Board, placed: ReadonlyMap<string, Placed>): (string | null)[] {
  const owners: (string | null)[] = [];
  for (let y = 0; y < board.rows; y++) {
    for (let x = 0; x < board.cols; x++) {
      const id = board.at(x, y);
      owners.push(id === undefined ? null : (placed.get(id)?.host ?? id));
    }
  }
  return owners;
}

function toItem(spec: TileSpec, { settings, model }: PlanInput, cols: number): Item {
  const plain = settings.nest === 'plain';
  const chosen = Object.hasOwn(model.sizes, spec.id) ? model.sizes[spec.id] : undefined;
  const { w, h } = chosen ?? sizeFor((plain && spec.sizePlain) || spec.size, cols);
  if (plain) return { id: spec.id, w, h, area: spec.area };
  return { id: spec.id, w, h, cut: spec.cut, slot: spec.slot, area: spec.area };
}

export function plan(input: PlanInput): Plan {
  const { specs, width, settings, model } = input;
  const wanted = input.cols || columnsFor(width, input.breaks);
  const byId = new Map(specs.map((spec) => [spec.id, spec]));
  const order = syncOrder(
    model,
    specs.map((spec) => spec.id),
  );
  const items = order.map((id) => toItem(byId.get(id)!, input, wanted));

  const inside = new Map<string, Seating<Item>>();
  if (settings.nest === 'inset') for (const s of seatGuests(items).seatings) inside.set(s.guest.id, s);
  const packed =
    settings.nest === 'inset'
      ? items.filter((item) => !inside.has(item.id)).map(({ id, w, h, area }): Item => ({ id, w, h, area }))
      : items;
  const options: PackOptions = {
    layout: settings.layout,
    fill: settings.fill,
    rows: settings.rows,
    areas: input.areas,
  };
  const board = pack(packed, wanted, options);

  const m = measure(board, width, settings);
  const placed = new Map(board.items.map((tile) => [tile.id, tile]));
  const opened = model.opened !== null && byId.has(model.opened) ? model.opened : null;
  const targets: Target[] = [];
  for (const id of order) {
    const cover = { full: opened === id, away: opened !== null && opened !== id };
    const tile = placed.get(id);
    if (tile) {
      targets.push(aimPlaced(board, m, tile, cover, settings.stagger));
      continue;
    }
    const seating = inside.get(id);
    const host = seating && placed.get(seating.host.id);
    if (seating && host) targets.push(aimInside(m, seating, host, cover, settings));
  }

  return {
    cols: board.cols,
    rows: board.rows,
    cw: m.cw,
    ch: m.ch,
    gap: m.gap,
    owners: findOwners(board, placed),
    width: Math.max(0, m.outer[2]),
    height: m.outer[3],
    R: m.R,
    J: m.J,
    concave: m.concave,
    order,
    targets,
    missing: board.missing,
    opened,
  };
}
