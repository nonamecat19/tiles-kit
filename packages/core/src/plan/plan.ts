import { syncOrder } from '../arrangement/model';
import { jointRadius, offset, seatRadius } from '../geometry/radii';
import { isLeft, isTop } from '../layout/cuts';
import { seatGuests } from '../layout/guests';
import type { Seating } from '../layout/guests';
import { pack } from '../layout/pack';
import { sizeFor } from '../layout/size';
import { CORNERS } from '../layout/types';
import type { Board, Item, Placed, Size } from '../layout/types';
import { columnsFor } from '../settings';
import type { Box, CutTarget, Plan, PlanInput, Target } from './types';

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
  seats: ReadonlyMap<string, Seating<Item>>;
  owners: (string | null)[];
}

const blank = (): CutTarget => [0, 0, 0, 0];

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
        !!cut && near(left ? it.x + cut.w - 1 : it.x + it.w - cut.w, top ? it.y + cut.h - 1 : it.y + it.h - cut.h),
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
    const own = Object.hasOwn(model.sizes, id) ? model.sizes[id] : undefined;
    const { w, h } = own ?? sizeFor((flat && s.sizePlain) || s.size, wanted);
    return { id, w, h, cut: flat ? {} : s.cut, slot: flat ? undefined : s.slot, area: s.area };
  });

  const seats = new Map(inset ? seatGuests(items).seatings.map((seating) => [seating.guest.id, seating]) : []);
  const packed = inset
    ? items.filter((i) => !seats.has(i.id)).map((i): Item => ({ ...i, cut: {}, slot: undefined }))
    : items;
  const board = pack(packed, wanted, { layout: t.layout, fill: t.fill, rows: t.rows, areas: input.areas });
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
  const opened = model.opened !== null && known.has(model.opened) ? model.opened : null;

  const placeOwn = (id: string, { place: it, corners }: Fit): Target => {
    const full = opened === id;
    const cutTarget = ({ cut, joined }: CornerFit): CutTarget =>
      full || !cut ? blank() : [px(cut.w), py(cut.h), joined ? concave : R, joined ? g : 0];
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
      away: opened !== null && !full,
    };
  };

  const placeGuest = (id: string, { corner, size }: Seating<Item>, host: Placed): Target => {
    const full = opened === id;
    const left = isLeft(corner);
    const top = isTop(corner);
    const w = Math.min(size.w, Math.max(1, host.w - 1));
    const h = Math.min(size.h, host.h);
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
      away: opened !== null && !full,
    };
  };

  const targets: Target[] = [];
  for (const id of order) {
    const own = fits.get(id);
    const seat = seats.get(id);
    const host = seat && fits.get(seat.host.id);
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
    opened,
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
