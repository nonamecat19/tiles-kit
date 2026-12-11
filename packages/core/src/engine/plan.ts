import { pack } from '../layout';
import { parseCuts, parseSize } from '../parse';
import { jointRadius, offset, seatRadius } from '../shape';
import { CORNERS } from '../types';
import type { Corner, Item, PackOptions, Size } from '../types';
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

function insetSeats(items: readonly Item[]): Seat[] {
  const seats: Seat[] = [];
  const cutsOf = (item: Item) => Object.entries(item.cut ?? {}) as [Corner, Size][];
  const wants = (item: Item) => item.slot !== item.id && items.some((h) => h.id === item.slot && cutsOf(h).length > 0);
  const done = new Set<string>();
  const seated = new Set<string>();
  for (const host of [...items.filter((i) => !wants(i)), ...items.filter(wants)]) {
    if (seated.has(host.id)) continue;
    done.add(host.id);
    const free = cutsOf(host);
    for (const guest of items) {
      if (guest.slot !== host.id || seated.has(guest.id) || done.has(guest.id)) continue;
      const spot = free.shift();
      if (!spot) break;
      seated.add(guest.id);
      seats.push({ guest: guest.id, host: host.id, corner: spot[0], size: spot[1] });
    }
  }
  return seats;
}

export function plan(input: PlanInput): Plan {
  const { specs, width, settings: t, model } = input;
  const flat = t.nest === 'plain';
  const wanted = input.cols || columnsFor(width, input.breaks);
  const order = syncOrder(
    model,
    specs.map((s) => s.id),
  );
  const byId = new Map(specs.map((s) => [s.id, s]));
  const items = order.map((id): Item => {
    const s = byId.get(id)!;
    const [w, h] = model.sizes[id] ?? parseSize((flat && s.sizePlain) || s.size, wanted);
    return { id, w, h, cut: flat ? {} : parseCuts(s.cut), slot: flat ? undefined : s.slot, area: s.area };
  });

  const seats = t.nest === 'inset' ? insetSeats(items) : [];
  const packed =
    t.nest === 'inset'
      ? items.filter((i) => !seats.some((s) => s.guest === i.id)).map((i): Item => ({ ...i, cut: {}, slot: undefined }))
      : items;
  const options: PackOptions = { layout: t.layout, fill: t.fill, rows: t.rows };
  if (input.areas) options.areas = input.areas;
  const board = pack(packed, wanted, options);

  const { cols, rows } = board;
  const g = t.gap;
  const cw = t.layout === 'rail' ? t.cell || 60 : (width - (cols - 1) * g) / cols;
  const ch = cw * t.aspect;
  const px = (n: number) => n * (cw + g);
  const py = (n: number) => n * (ch + g);
  const R = Math.max(0, Math.min(t.r, cw / 2, ch / 2));
  const J = jointRadius(R, g, t.joint);
  const height = Math.max(0, py(rows) - g);
  const outer: Box = [0, 0, px(cols) - g, height];
  const focused = model.focused !== null && byId.has(model.focused) ? model.focused : null;
  const blank = (): CutTarget => [0, 0, 0, 0];

  const placed = new Map(board.items.map((it) => [it.id, it]));
  const targets: Target[] = [];
  for (const id of order) {
    const full = focused === id;
    const away = focused !== null && !full;
    const it = placed.get(id);
    if (it) {
      const near = (x: number, y: number) => {
        const o = board.at(x, y);
        return o !== undefined && o !== id;
      };
      const corners = CORNERS.map((k) => {
        const left = k[1] === 'l';
        const top = k[0] === 't';
        const x = left ? it.x : it.x + it.w - 1;
        const y = top ? it.y : it.y + it.h - 1;
        const c = full ? undefined : it.cut[k];
        const joined =
          !!c && near(left ? it.x + c[0] - 1 : it.x + it.w - c[0], top ? it.y + c[1] - 1 : it.y + it.h - c[1]);
        return {
          r: !full && (near(x + (left ? -1 : 1), y) || near(x, y + (top ? -1 : 1))) ? J : R,
          cut: c ? ([px(c[0]), py(c[1]), joined ? offset(J, g, t.corner) : R, joined ? g : 0] as CutTarget) : blank(),
        };
      });
      targets.push({
        id,
        host: it.host ?? null,
        cell: [it.x, it.y],
        span: [it.w, it.h],
        box: full ? outer : [px(it.x), py(it.y), px(it.x + it.w) - g, py(it.y + it.h) - g],
        r: corners.map((c) => c.r) as Target['r'],
        cut: corners.map((c) => c.cut) as Target['cut'],
        mouth: J,
        inside: null,
        wait: ((it.x + it.y * 1.4) * t.stagger) / 1000,
        full,
        away,
      });
      continue;
    }
    const seat = seats.find((s) => s.guest === id);
    const host = seat && placed.get(seat.host);
    if (!seat || !host) continue;
    const left = seat.corner[1] === 'l';
    const top = seat.corner[0] === 't';
    const w = Math.min(seat.size[0], Math.max(1, host.w - 1));
    const h = Math.min(seat.size[1], host.h);
    const W = Math.max(1, px(w) - g - t.inset);
    const H = Math.max(1, Math.min(py(h) - g, py(host.h) - g - t.inset) - t.inset);
    const l = left ? px(host.x) + t.inset : px(host.x + host.w) - g - t.inset - W;
    const u = top ? py(host.y) + t.inset : py(host.y + host.h) - g - t.inset - H;
    const r = full ? R : seatRadius(R, t.inset, t.seat, W, H);
    targets.push({
      id,
      host: seat.host,
      cell: [host.x + (left ? 0 : host.w - w), host.y + (top ? 0 : host.h - h)],
      span: [w, h],
      box: full ? outer : [l, u, l + W, u + H],
      r: [r, r, r, r],
      cut: [blank(), blank(), blank(), blank()],
      mouth: J,
      inside: full ? null : { host: seat.host, corner: seat.corner, inset: t.inset, W, H },
      wait: 0,
      full,
      away,
    });
  }

  const owners = Array.from({ length: cols * rows }, (_, i) => {
    const id = board.at(i % cols, Math.floor(i / cols));
    return id === undefined ? null : (placed.get(id)?.host ?? id);
  });

  return {
    cols,
    rows,
    cw,
    ch,
    gap: g,
    owners,
    width: Math.max(0, outer[2]),
    height,
    R,
    J,
    concave: offset(J, g, t.corner),
    order,
    targets,
    missing: board.missing,
    focused,
  };
}
