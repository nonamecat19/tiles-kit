import { pack } from '../layout';
import { parseCuts, parseSize } from '../parse';
import { jointRadius, offset, seatRadius } from '../shape';
import { CORNERS } from '../types';
import type { Board, Corner, Item, PackOptions, Placed, Size } from '../types';
import { syncOrder } from './model';
import type { Model } from './model';
import { columnsFor } from './settings';
import type { Settings } from './settings';

export interface TileSpec {
  id: string;
  size?: string | undefined;
  sizePlain?: string | undefined;
  cut?: string | undefined;
  slot?: string | undefined;
  area?: string | undefined;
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
  focused: string | null;
}

export interface PlanInput {
  specs: readonly TileSpec[];
  width: number;
  settings: Settings;
  model: Model;
  cols?: number | undefined;
  breaks?: Readonly<Record<number, number>> | undefined;
  areas?: PackOptions['areas'] | undefined;
}

interface Seat {
  guest: string;
  host: string;
  corner: Corner;
  size: Size;
}

interface CornerFit {
  touches: boolean;
  cut: Size | undefined;
  joined: boolean;
}

interface Fit {
  place: Placed;
  corners: CornerFit[];
}

interface Arrangement {
  board: Board;
  order: string[];
  known: ReadonlySet<string>;
  fits: ReadonlyMap<string, Fit>;
  seats: ReadonlyMap<string, Seat>;
  owners: (string | null)[];
}

const isLeft = (corner: Corner) => corner[1] === 'l';
const isTop = (corner: Corner) => corner[0] === 't';
const blank = (): CutTarget => [0, 0, 0, 0];

function insetSeats(items: readonly Item[]): Map<string, Seat> {
  const seats = new Map<string, Seat>();
  const cuts = new Map(items.map((item) => [item.id, Object.entries(item.cut ?? {}) as [Corner, Size][]]));
  const wants = (item: Item) =>
    item.slot !== undefined && item.slot !== item.id && (cuts.get(item.slot)?.length ?? 0) > 0;
  const done = new Set<string>();
  for (const host of [...items.filter((i) => !wants(i)), ...items.filter(wants)]) {
    if (seats.has(host.id)) continue;
    done.add(host.id);
    const free = [...cuts.get(host.id)!];
    for (const guest of items) {
      if (guest.slot !== host.id || seats.has(guest.id) || done.has(guest.id)) continue;
      const spot = free.shift();
      if (!spot) break;
      seats.set(guest.id, { guest: guest.id, host: host.id, corner: spot[0], size: spot[1] });
    }
  }
  return seats;
}

function fitCorners(board: Board, it: Placed): CornerFit[] {
  const near = (x: number, y: number) => {
    const other = board.at(x, y);
    return other !== undefined && other !== it.id;
  };
  return CORNERS.map((corner) => {
    const left = isLeft(corner);
    const top = isTop(corner);
    const x = left ? it.x : it.x + it.w - 1;
    const y = top ? it.y : it.y + it.h - 1;
    const cut = it.cut[corner];
    return {
      touches: near(x + (left ? -1 : 1), y) || near(x, y + (top ? -1 : 1)),
      cut,
      joined:
        !!cut && near(left ? it.x + cut[0] - 1 : it.x + it.w - cut[0], top ? it.y + cut[1] - 1 : it.y + it.h - cut[1]),
    };
  });
}

const columnsOf = (input: PlanInput) => input.cols || columnsFor(input.width, input.breaks);

function arrange(input: PlanInput): Arrangement {
  const { specs, settings: t, model } = input;
  const flat = t.nest === 'plain';
  const inset = t.nest === 'inset';
  const wanted = columnsOf(input);
  const byId = new Map(specs.map((s) => [s.id, s]));
  const order = syncOrder(
    model,
    specs.map((s) => s.id),
  );
  const items = order.map((id): Item => {
    const s = byId.get(id)!;
    const [w, h] = model.sizes[id] ?? parseSize((flat && s.sizePlain) || s.size, wanted);
    return { id, w, h, cut: flat ? {} : parseCuts(s.cut), slot: flat ? undefined : s.slot, area: s.area };
  });

  const seats = inset ? insetSeats(items) : new Map<string, Seat>();
  const packed = inset
    ? items.filter((i) => !seats.has(i.id)).map((i): Item => ({ ...i, cut: {}, slot: undefined }))
    : items;
  const options: PackOptions = { layout: t.layout, fill: t.fill, rows: t.rows };
  if (input.areas) options.areas = input.areas;
  const board = pack(packed, wanted, options);
  const { cols, rows } = board;
  const fits = new Map(
    board.items.map((place): [string, Fit] => [place.id, { place, corners: fitCorners(board, place) }]),
  );
  const owners = Array.from({ length: cols * rows }, (_, i) => {
    const id = board.at(i % cols, Math.floor(i / cols));
    return id === undefined ? null : (fits.get(id)?.place.host ?? id);
  });
  return { board, order, known: new Set(byId.keys()), fits, seats, owners };
}

function place(arranged: Arrangement, { width, settings: t, model }: PlanInput): Plan {
  const { board, order, known, fits, seats, owners } = arranged;
  const { cols, rows } = board;
  const g = t.gap;
  const cw = t.layout === 'rail' ? t.cell || 60 : (width - (cols - 1) * g) / cols;
  const ch = cw * t.aspect;
  const px = (n: number) => n * (cw + g);
  const py = (n: number) => n * (ch + g);
  const R = Math.max(0, Math.min(t.r, cw / 2, ch / 2));
  const J = jointRadius(R, g, t.joint);
  const concave = offset(J, g, t.corner);
  const height = Math.max(0, py(rows) - g);
  const outer: Box = [0, 0, px(cols) - g, height];
  const focused = model.focused !== null && known.has(model.focused) ? model.focused : null;

  const placeOwn = (id: string, { place: it, corners }: Fit): Target => {
    const full = focused === id;
    const cutTarget = ({ cut, joined }: CornerFit): CutTarget =>
      full || !cut ? blank() : [px(cut[0]), py(cut[1]), joined ? concave : R, joined ? g : 0];
    return {
      id,
      host: it.host ?? null,
      cell: [it.x, it.y],
      span: [it.w, it.h],
      box: full ? outer : [px(it.x), py(it.y), px(it.x + it.w) - g, py(it.y + it.h) - g],
      r: corners.map((c) => (!full && c.touches ? J : R)) as Target['r'],
      cut: corners.map(cutTarget) as Target['cut'],
      mouth: J,
      inside: null,
      wait: ((it.x + it.y * 1.4) * t.stagger) / 1000,
      full,
      away: focused !== null && !full,
    };
  };

  const placeGuest = (id: string, { corner, size }: Seat, host: Placed): Target => {
    const full = focused === id;
    const left = isLeft(corner);
    const top = isTop(corner);
    const w = Math.min(size[0], Math.max(1, host.w - 1));
    const h = Math.min(size[1], host.h);
    const W = Math.max(1, px(w) - g - t.inset);
    const H = Math.max(1, Math.min(py(h) - g, py(host.h) - g - t.inset) - t.inset);
    const l = left ? px(host.x) + t.inset : px(host.x + host.w) - g - t.inset - W;
    const u = top ? py(host.y) + t.inset : py(host.y + host.h) - g - t.inset - H;
    const r = full ? R : seatRadius(R, t.inset, t.seat, W, H);
    return {
      id,
      host: host.id,
      cell: [host.x + (left ? 0 : host.w - w), host.y + (top ? 0 : host.h - h)],
      span: [w, h],
      box: full ? outer : [l, u, l + W, u + H],
      r: [r, r, r, r],
      cut: [blank(), blank(), blank(), blank()],
      mouth: J,
      inside: full ? null : { host: host.id, corner, inset: t.inset, W, H },
      wait: 0,
      full,
      away: focused !== null && !full,
    };
  };

  const targets: Target[] = [];
  for (const id of order) {
    const own = fits.get(id);
    const seat = seats.get(id);
    const host = seat && fits.get(seat.host);
    if (own) targets.push(placeOwn(id, own));
    else if (seat && host) targets.push(placeGuest(id, seat, host.place));
  }

  return {
    cols,
    rows,
    cw,
    ch,
    gap: g,
    owners: [...owners],
    width: Math.max(0, outer[2]),
    height,
    R,
    J,
    concave,
    order: [...order],
    targets,
    missing: [...board.missing],
    focused,
  };
}

export const plan = (input: PlanInput): Plan => place(arrange(input), input);

const SPEC_KEYS = ['id', 'size', 'sizePlain', 'cut', 'slot', 'area'] as const;

const arrangementKey = (input: PlanInput): string => {
  const { specs, settings: t, model, areas } = input;
  return JSON.stringify([
    [columnsOf(input), t.nest, t.layout, t.fill, t.rows],
    specs.map((spec) => SPEC_KEYS.map((key) => spec[key])),
    model.order,
    model.sizes,
    areas,
  ]);
};

export function createPlanner(): (input: PlanInput) => Plan {
  let last: { key: string; arranged: Arrangement } | null = null;
  return (input) => {
    const key = arrangementKey(input);
    if (last?.key !== key) last = { key, arranged: arrange(input) };
    return place(last.arranged, input);
  };
}
